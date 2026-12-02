/** Copyright 2026 KELO. Apache-2.0. */
import Fastify from "fastify";
import type { IncomingMessage } from "node:http";
import { describe, expect, it, vi } from "vitest";

import { mintInvite } from "../auth/invite";
import { createBroker, tokenFromProtocolHeader, WS_SUBPROTOCOL, WS_TOKEN_PREFIX } from "./broker";
import { readEmbedConfig, type EmbedConfig } from "./config";
import { installEgressGuard } from "./egress-guard";
import { createIdleReaper } from "./idle";
import { createTabLimiter } from "./limits";
import { resetSharedBrowser } from "./reset";

const SECRET = "s".repeat(40);
const KEY = Buffer.from("k".repeat(32));
const config = (over: Partial<EmbedConfig> = {}): EmbedConfig => ({
  brokerSecret: SECRET, maxViewers: 2, maxTabs: 2, idleNoViewersMs: 1000, idleNoInputMs: 5000, tokenTtlSeconds: 60, allowPrivateNetwork: false, ...over,
});
const upgrade = (protocol: string | undefined): IncomingMessage =>
  ({ headers: protocol === undefined ? {} : { "sec-websocket-protocol": protocol } }) as unknown as IncomingMessage;

describe("readEmbedConfig", () => {
  it("is off without a broker secret and rejects weak secrets", () => {
    expect(readEmbedConfig({})).toBeNull();
    expect(() => readEmbedConfig({ KELO_EMBED_BROKER_SECRET: "short" })).toThrow(/at least 32/);
  });
  it("applies the free-plan defaults and validates overrides", () => {
    const cfg = readEmbedConfig({ KELO_EMBED_BROKER_SECRET: SECRET })!;
    expect(cfg).toMatchObject({ maxViewers: 5, maxTabs: 4, idleNoViewersMs: 45_000, idleNoInputMs: 180_000, tokenTtlSeconds: 600, allowPrivateNetwork: false });
    expect(() => readEmbedConfig({ KELO_EMBED_BROKER_SECRET: SECRET, KELO_MAX_TABS: "0" })).toThrow(/KELO_MAX_TABS/);
    expect(() => readEmbedConfig({ KELO_EMBED_BROKER_SECRET: SECRET, KELO_MAX_VIEWERS: "abc" })).toThrow(/KELO_MAX_VIEWERS/);
  });
  it("refuses the private-network test switch in production", () => {
    expect(() => readEmbedConfig({ KELO_EMBED_BROKER_SECRET: SECRET, KELO_UNSAFE_ALLOW_PRIVATE_NETWORK: "1", NODE_ENV: "production" })).toThrow(/refused in production/);
    expect(readEmbedConfig({ KELO_EMBED_BROKER_SECRET: SECRET, KELO_UNSAFE_ALLOW_PRIVATE_NETWORK: "1" })!.allowPrivateNetwork).toBe(true);
  });
});

describe("broker", () => {
  const make = (over: Partial<Parameters<typeof createBroker>[0]> = {}, cfg = config()) => {
    let now = 1_700_000_000_000;
    const deps = {
      config: cfg, key: KEY, sessionId: "dev", viewerCount: () => 0,
      ensureReady: vi.fn(async () => undefined), noteActivity: vi.fn(), now: () => now, ...over,
    };
    return { broker: createBroker(deps), deps, advance: (ms: number) => (now += ms) };
  };

  it("extracts the token only from the kelo subprotocol entry", () => {
    expect(tokenFromProtocolHeader(`${WS_SUBPROTOCOL}, ${WS_TOKEN_PREFIX}abc.def`)).toBe("abc.def");
    expect(tokenFromProtocolHeader([`x`, `${WS_TOKEN_PREFIX}t`])).toBe("t");
    expect(tokenFromProtocolHeader(WS_SUBPROTOCOL)).toBeUndefined();
    expect(tokenFromProtocolHeader(WS_TOKEN_PREFIX)).toBeUndefined();
    expect(tokenFromProtocolHeader(undefined)).toBeUndefined();
  });

  it("issues a signed, expiring token only for the right Bearer secret", async () => {
    const { broker, deps } = make();
    expect((await broker.issue(undefined)).status).toBe(401);
    expect((await broker.issue("Bearer wrong")).status).toBe(401);
    expect((await broker.issue(SECRET)).status).toBe(401); // missing the Bearer scheme
    expect(deps.ensureReady).not.toHaveBeenCalled();
    const ok = await broker.issue(`Bearer ${SECRET}`);
    expect(ok.status).toBe(200);
    if (ok.status !== 200) return;
    expect(ok.body).toMatchObject({ role: "driver", sessionId: "dev", subprotocol: WS_SUBPROTOCOL, expiresAt: 1_700_000_060 });
    expect(deps.noteActivity).toHaveBeenCalledOnce();
    // The token authorizes the upgrade; a forged or truncated one does not.
    expect(broker.authorizeUpgrade(upgrade(`${WS_SUBPROTOCOL}, ${WS_TOKEN_PREFIX}${ok.body.token}`))).toBe(true);
    expect(broker.authorizeUpgrade(upgrade(`${WS_SUBPROTOCOL}, ${WS_TOKEN_PREFIX}${ok.body.token}x`))).toBe(false);
    expect(broker.authorizeUpgrade(upgrade(WS_SUBPROTOCOL))).toBe(false);
    expect(broker.authorizeUpgrade(upgrade(undefined))).toBe(false);
  });

  it("rejects an expired token and a token for another session or signed with another key", async () => {
    const { broker, advance } = make();
    const ok = await broker.issue(`Bearer ${SECRET}`);
    if (ok.status !== 200) throw new Error("expected token");
    const header = `${WS_SUBPROTOCOL}, ${WS_TOKEN_PREFIX}${ok.body.token}`;
    expect(broker.inviteFor(upgrade(header))).not.toBeNull();
    advance(61_000);
    expect(broker.inviteFor(upgrade(header))).toBeNull();
    const other = mintInvite({ sid: "other", role: "driver", exp: 1_800_000_000 }, KEY);
    expect(broker.inviteFor(upgrade(`${WS_SUBPROTOCOL}, ${WS_TOKEN_PREFIX}${other}`))).toBeNull();
    const foreign = mintInvite({ sid: "dev", role: "driver", exp: 1_800_000_000 }, Buffer.from("z".repeat(32)));
    expect(broker.inviteFor(upgrade(`${WS_SUBPROTOCOL}, ${WS_TOKEN_PREFIX}${foreign}`))).toBeNull();
  });

  it("enforces the concurrent viewer cap at issue time and at the upgrade", async () => {
    let viewers = 2;
    const { broker } = make({ viewerCount: () => viewers });
    expect(await broker.issue(`Bearer ${SECRET}`)).toEqual({ status: 429, body: { error: "full" } });
    viewers = 1;
    const ok = await broker.issue(`Bearer ${SECRET}`);
    if (ok.status !== 200) throw new Error("expected token");
    const header = `${WS_SUBPROTOCOL}, ${WS_TOKEN_PREFIX}${ok.body.token}`;
    expect(broker.authorizeUpgrade(upgrade(header))).toBe(true);
    viewers = 2;
    expect(broker.authorizeUpgrade(upgrade(header))).toBe(false);
  });

  it("answers 503 when the browser cannot be raised, and rate limits bursts", async () => {
    const down = make({ ensureReady: async () => { throw new Error("chromium down"); } });
    expect((await down.broker.issue(`Bearer ${SECRET}`)).status).toBe(503);
    const { broker } = make();
    const statuses: number[] = [];
    for (let i = 0; i < 25; i++) statuses.push((await broker.issue(`Bearer ${SECRET}`)).status);
    expect(statuses.filter((s) => s === 200)).toHaveLength(20);
    expect(statuses.at(-1)).toBe(429);
  });

  it("serves POST /kelo/v1/session over HTTP, never caches, and never echoes the secret", async () => {
    const app = Fastify({ logger: false });
    make().broker.registerRoutes(app);
    const denied = await app.inject({ method: "POST", url: "/kelo/v1/session", headers: { authorization: "Bearer nope" } });
    expect(denied.statusCode).toBe(401);
    expect(denied.body).not.toContain(SECRET);
    const ok = await app.inject({ method: "POST", url: "/kelo/v1/session", headers: { authorization: `Bearer ${SECRET}` } });
    expect(ok.statusCode).toBe(200);
    expect(ok.headers["cache-control"]).toBe("no-store");
    expect(ok.body).not.toContain(SECRET);
    expect((await app.inject({ method: "GET", url: "/kelo/v1/session" })).statusCode).toBe(404);
    await app.close();
  });
});

describe("idle reaper", () => {
  const harness = () => {
    let id = 0;
    const timers = new Map<number, { fn: () => void; at: number }>();
    let clock = 0;
    const reset = vi.fn(async () => undefined);
    const dropViewers = vi.fn();
    const reaper = createIdleReaper({
      noViewersMs: 1000, noInputMs: 5000, dropViewers, reset,
      setTimer: (fn, ms) => { timers.set(++id, { fn, at: clock + ms }); return id; },
      clearTimer: (h) => { timers.delete(h as number); },
    });
    const advance = (ms: number) => {
      clock += ms;
      for (const [key, t] of [...timers]) if (t.at <= clock) { timers.delete(key); t.fn(); }
    };
    return { reaper, advance, reset, dropViewers };
  };

  it("wipes the browser after the no-viewer timeout, also right after boot", () => {
    const { advance, reset } = harness();
    advance(999);
    expect(reset).not.toHaveBeenCalled();
    advance(2);
    expect(reset).toHaveBeenCalledOnce();
  });

  it("drops viewers after the no-input timeout, and driver activity postpones it", () => {
    const { reaper, advance, dropViewers, reset } = harness();
    reaper.viewerConnected();
    advance(4000);
    reaper.noteActivity();
    advance(4000);
    expect(dropViewers).not.toHaveBeenCalled();
    advance(1001);
    expect(dropViewers).toHaveBeenCalledOnce();
    expect(reset).not.toHaveBeenCalled(); // reset follows the disconnects, not the kick
    reaper.viewerDisconnected(0);
    advance(1001);
    expect(reset).toHaveBeenCalledOnce();
  });

  it("does not wipe while someone is connected and cancels the empty timer on connect", () => {
    const { reaper, advance, reset } = harness();
    advance(500);
    reaper.viewerConnected();
    advance(2000);
    expect(reset).not.toHaveBeenCalled();
  });

  it("dispose stops everything", () => {
    const { reaper, advance, reset } = harness();
    reaper.dispose();
    advance(10_000);
    expect(reset).not.toHaveBeenCalled();
  });
});

describe("tab limiter", () => {
  it("closes tabs beyond the cap, whoever opened them, and frees slots on detach", async () => {
    const attached: ((t: { targetId: string; sessionId: string; type: "page" | "iframe" }) => void)[] = [];
    const detached: typeof attached = [];
    const closed: string[] = [];
    const limiter = createTabLimiter(
      {
        sendBrowser: async (method, params) => { if (method === "Target.closeTarget") closed.push(String(params?.targetId)); },
        onAttached: (cb) => void attached.push(cb),
        onDetached: (cb) => void detached.push(cb),
      },
      2,
    );
    const tab = (n: number) => ({ targetId: `t${n}`, sessionId: `s${n}`, type: "page" as const });
    attached[0]!(tab(1));
    attached[0]!(tab(2));
    expect(limiter.canOpen()).toBe(false);
    attached[0]!(tab(3)); // popup
    attached[0]!({ targetId: "f1", sessionId: "sf", type: "iframe" }); // iframes do not count
    expect(closed).toEqual(["t3"]);
    expect(limiter.count).toBe(2);
    detached[0]!(tab(1));
    expect(limiter.canOpen()).toBe(true);
    expect(() => createTabLimiter({ onAttached() {}, onDetached() {} }, 0)).toThrow();
  });
});

describe("egress guard", () => {
  const harness = (opts: Parameters<typeof installEgressGuard>[1] = {}) => {
    const sent: { sessionId: string; method: string; params?: Record<string, unknown> }[] = [];
    let paused: ((sessionId: string, e: never) => void) | undefined;
    const attached: ((t: { targetId: string; sessionId: string; type: "page" }) => void)[] = [];
    const blocked: { host: string; reason: string }[] = [];
    const guard = installEgressGuard(
      {
        send: async (sessionId, method, params) => { sent.push({ sessionId, method, ...(params ? { params } : {}) }); },
        onAttached: (cb) => void attached.push(cb as never),
        onSessionEvent: (_m, cb) => { paused = cb as never; return () => { paused = undefined; }; },
      },
      { lookup: async () => [{ address: "93.184.216.34", family: 4 }], onBlocked: (i) => blocked.push(i), ...opts },
    );
    const request = (url: string, resourceType = "Image") => {
      paused!("S1", { requestId: `r-${sent.length}`, resourceType, request: { url } } as never);
      return new Promise((r) => setTimeout(r, 10));
    };
    return { guard, sent, attached, blocked, request };
  };

  it("enables interception on every attached target before it resumes", () => {
    const { sent, attached } = harness();
    attached[0]!({ targetId: "t", sessionId: "S9", type: "page" });
    expect(sent[0]).toMatchObject({ sessionId: "S9", method: "Fetch.enable" });
  });

  it("continues public requests and fails internal ones with AccessDenied, logging host+reason only", async () => {
    const { sent, blocked, request, guard } = harness();
    await request("https://cdn.example.com/a.png?token=SECRET");
    await request("http://169.254.169.254/latest/meta-data/");
    await request("file:///etc/passwd", "Document");
    await request("http://localhost:3001/api", "XHR");
    expect(sent.filter((s) => s.method === "Fetch.continueRequest")).toHaveLength(1);
    expect(sent.filter((s) => s.method === "Fetch.failRequest").every((s) => s.params?.errorReason === "AccessDenied")).toBe(true);
    expect(guard.blockedCount).toBe(3);
    expect(blocked.map((b) => b.reason)).toEqual(["private-address", "scheme", "private-name"]);
    expect(JSON.stringify(blocked)).not.toContain("SECRET");
  });

  it("blocks a redirect hop to a private address and caches DNS answers briefly", async () => {
    let lookups = 0;
    const { sent, request } = harness({ lookup: async (h) => { lookups++; return [{ address: h === "rebind.example.com" ? "10.0.0.7" : "93.184.216.34", family: 4 }]; } });
    await request("https://a.example.com/1");
    await request("https://a.example.com/2");
    expect(lookups).toBe(1);
    await request("https://rebind.example.com/", "Document");
    expect(sent.at(-1)?.method).toBe("Fetch.failRequest");
  });
});

describe("resetSharedBrowser", () => {
  it("keeps one tab, closes the rest, wipes state and blanks the page, tolerating failures", async () => {
    const calls: string[] = [];
    const errors: string[] = [];
    await resetSharedBrowser(
      {
        send: async (_s, method) => { calls.push(method); if (method === "Storage.clearDataForOrigin") throw new Error("unsupported"); },
        sendBrowser: async (method, params) => { calls.push(`${method}:${String(params?.targetId)}`); },
      },
      { pages: () => [{ targetId: "a", sessionId: "A" }, { targetId: "b", sessionId: "B" }, { targetId: "c", sessionId: "C" }] },
      (step) => errors.push(step),
    );
    expect(calls).toEqual([
      "Target.closeTarget:b", "Target.closeTarget:c", "Network.clearBrowserCookies", "Network.clearBrowserCache",
      "Storage.clearDataForOrigin", "Page.navigate",
    ]);
    expect(errors).toEqual(["clear-storage"]);
    await expect(resetSharedBrowser({ send: async () => undefined }, { pages: () => [] })).resolves.toBeUndefined();
  });
});
