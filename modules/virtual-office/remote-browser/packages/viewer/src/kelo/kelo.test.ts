/** Copyright 2026 KELO. Apache-2.0. */
import { describe, expect, it, vi } from "vitest";

import { absolutizeAssetUrls, rewriteDownMessage } from "./asset-rewrite";
import { createEmbedSocketFactory, IDLE_CLOSE_CODE, MAX_FAILED_CONNECTS } from "./embed-options";
import { parseInit } from "./init";

const BASE = "https://office.example/rb";

describe("asset URL rewriting", () => {
  it("makes sealed URLs absolute in attributes, srcset and CSS url()", () => {
    expect(absolutizeAssetUrls("/s/dev/a/AbC_-123", BASE)).toBe(`${BASE}/s/dev/a/AbC_-123`);
    expect(absolutizeAssetUrls('background:url(/s/dev/a/tok1);x:url("/s/dev/a/tok2")', BASE)).toBe(
      `background:url(${BASE}/s/dev/a/tok1);x:url("${BASE}/s/dev/a/tok2")`,
    );
    expect(absolutizeAssetUrls("/s/dev/a/one 1x, /s/dev/a/two 2x", BASE)).toBe(`${BASE}/s/dev/a/one 1x, ${BASE}/s/dev/a/two 2x`);
  });
  it("leaves lookalikes and foreign URLs alone", () => {
    for (const text of ["https://example.com/s/dev/a/x", "/static/s/dev/a/x", "/s/dev/b/x", "plain text"]) {
      expect(absolutizeAssetUrls(text, BASE)).toBe(text);
    }
  });
  it("walks snapshot/delta/tabs/chrome messages but never px frames", () => {
    const snapshot = { t: "snapshot", data: [{ data: { node: { attributes: { src: "/s/dev/a/t1" }, childNodes: [{ textContent: "x" }] } } }] };
    rewriteDownMessage(snapshot as never, BASE);
    expect(JSON.stringify(snapshot)).toContain(`${BASE}/s/dev/a/t1`);
    const tabs = { t: "tabs", tabs: [{ favicon: "/s/dev/a/f" }] };
    expect((rewriteDownMessage(tabs as never, BASE) as never as typeof tabs).tabs[0]!.favicon).toBe(`${BASE}/s/dev/a/f`);
    const px = { t: "px", data: "AAAA /s/dev/a/zzz BBBB" };
    rewriteDownMessage(px as never, BASE);
    expect(px.data).toBe("AAAA /s/dev/a/zzz BBBB");
  });
  it("survives pathological nesting", () => {
    let node: Record<string, unknown> = { v: "/s/dev/a/x" };
    for (let i = 0; i < 1000; i++) node = { child: node };
    expect(() => rewriteDownMessage({ t: "delta", data: node } as never, BASE)).not.toThrow();
  });
});

describe("embed socket factory", () => {
  const fakeSocket = () => {
    const listeners: Record<string, ((e: { code: number }) => void)[]> = {};
    return {
      socket: { addEventListener: (n: string, cb: (e: { code: number }) => void) => void (listeners[n] ??= []).push(cb) } as unknown as WebSocket,
      fire: (name: string, code = 1006) => listeners[name]?.forEach((cb) => cb({ code })),
    };
  };
  it("passes the token as subprotocol, not in the URL", () => {
    const made: [string, string[]][] = [];
    const factory = createEmbedSocketFactory(
      { socketUrl: "wss://o/rb/ws", protocols: ["kelo-rb.v1", "kelo-rb.token.T"], assetBase: BASE },
      (url, protocols) => { made.push([url, protocols]); return fakeSocket().socket; },
    );
    factory("ignored");
    expect(made).toEqual([["wss://o/rb/ws", ["kelo-rb.v1", "kelo-rb.token.T"]]]);
    expect(made[0]![0]).not.toContain("T");
  });
  it("reports idle kicks and repeated connects that never open, once", () => {
    const onFatal = vi.fn();
    const sockets: ReturnType<typeof fakeSocket>[] = [];
    const factory = createEmbedSocketFactory({ socketUrl: "wss://o/ws", protocols: ["p"], assetBase: BASE, onFatal }, () => {
      const s = fakeSocket();
      sockets.push(s);
      return s.socket;
    });
    for (let i = 0; i < MAX_FAILED_CONNECTS - 1; i++) { factory("x"); sockets.at(-1)!.fire("close"); }
    expect(onFatal).not.toHaveBeenCalled();
    factory("x"); sockets.at(-1)!.fire("close");
    expect(onFatal).toHaveBeenCalledWith("unreachable");
    factory("x"); sockets.at(-1)!.fire("close", IDLE_CLOSE_CODE);
    expect(onFatal).toHaveBeenCalledTimes(1);
  });
  it("an opened connection resets the failure streak; 4408 means idle", () => {
    const onFatal = vi.fn();
    const sockets: ReturnType<typeof fakeSocket>[] = [];
    const factory = createEmbedSocketFactory({ socketUrl: "wss://o/ws", protocols: ["p"], assetBase: BASE, onFatal }, () => { const s = fakeSocket(); sockets.push(s); return s.socket; });
    factory("x"); sockets.at(-1)!.fire("close");
    factory("x"); sockets.at(-1)!.fire("close");
    factory("x"); sockets.at(-1)!.fire("open"); sockets.at(-1)!.fire("close");
    expect(onFatal).not.toHaveBeenCalled();
    factory("x"); sockets.at(-1)!.fire("open"); sockets.at(-1)!.fire("close", IDLE_CLOSE_CODE);
    expect(onFatal).toHaveBeenCalledWith("idle");
  });
});

describe("parseInit", () => {
  const good = { type: "kelo-rb:init", socketUrl: "wss://o/rb/ws", protocols: ["kelo-rb.v1", "kelo-rb.token.a.b-c_d"], assetBase: BASE };
  it("accepts a well-formed init", () => expect(parseInit(good)).toEqual(good));
  it.each([
    ["wrong type", { ...good, type: "x" }],
    ["http ws url", { ...good, socketUrl: "https://o/ws" }],
    ["javascript url", { ...good, socketUrl: "javascript:1" }],
    ["trailing slash base", { ...good, assetBase: BASE + "/" }],
    ["file base", { ...good, assetBase: "file:///x" }],
    ["no protocols", { ...good, protocols: [] }],
    ["bad protocol chars", { ...good, protocols: ["a b"] }],
    ["non-string protocol", { ...good, protocols: [1] }],
    ["null", null],
  ])("rejects %s", (_n, value) => expect(parseInit(value)).toBeNull());
});
