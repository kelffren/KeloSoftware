import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { Broker, SignalType } from "./broker.ts";

const TYPES = new Set<SignalType>(["offer", "answer", "ice", "bye", "quality", "hello"]);

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 100_000) throw new Error("too-large");
    chunks.push(buffer);
  }
  if (size === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
}

function send(res: ServerResponse, status: number, body: unknown) {
  const raw = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type",
    "access-control-allow-methods": "GET,POST,OPTIONS",
  });
  res.end(raw);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function listen(broker: Broker, options: { port: number; host?: string }): Promise<{ url: string; close: () => Promise<void> }> {
  const host = options.host ?? "127.0.0.1";
  const server = createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        send(res, 204, {});
        return;
      }
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      if (req.method === "GET" && url.pathname === "/health") {
        send(res, 200, { ok: true, service: "kelo-remote-signal-dev" });
        return;
      }
      if (req.method === "GET" && url.pathname === "/v1/turn") {
        send(res, 501, { error: "turn-ephemeral-not-configured" });
        return;
      }
      if (req.method === "GET" && url.pathname === "/v1/availability") {
        const sessionId = url.searchParams.get("sessionId") ?? "";
        const availability = await broker.availability(sessionId);
        send(res, availability ? 200 : 404, availability ?? { error: "missing" });
        return;
      }
      if (req.method !== "POST") {
        send(res, 404, { error: "not-found" });
        return;
      }
      const body = asRecord(await readJson(req));
      if (url.pathname === "/v1/sessions") {
        const mode = body.mode === "real" ? "real" : body.mode === "demo" ? "demo" : null;
        if (!mode) {
          send(res, 400, { error: "mode" });
          return;
        }
        const created = await broker.createSession({
          mode,
          ownerKey: typeof body.ownerKey === "string" ? body.ownerKey : undefined,
        });
        send(res, "error" in created ? 429 : 201, created);
        return;
      }
      if (url.pathname === "/v1/sessions/authorize") {
        if (typeof body.sessionId !== "string" || typeof body.code !== "string") {
          send(res, 400, { error: "payload" });
          return;
        }
        const authorized = await broker.authorizeViewer({ sessionId: body.sessionId, code: body.code });
        send(res, authorized ? 200 : 401, authorized ?? { error: "unauthorized" });
        return;
      }
      if (url.pathname === "/v1/signals") {
        if (typeof body.token !== "string" || typeof body.type !== "string" || !TYPES.has(body.type as SignalType)) {
          send(res, 400, { error: "payload" });
          return;
        }
        const posted = await broker.postSignal({ token: body.token, type: body.type as SignalType, payload: body.payload });
        send(res, posted.ok ? 202 : posted.error === "unauthorized" ? 401 : 409, posted);
        return;
      }
      if (url.pathname === "/v1/signals/pull") {
        if (typeof body.token !== "string") {
          send(res, 400, { error: "payload" });
          return;
        }
        const since = typeof body.since === "number" ? body.since : 0;
        const pulled = await broker.pull({ token: body.token, since });
        send(res, pulled.ok ? 200 : 401, pulled);
        return;
      }
      if (url.pathname === "/v1/revoke") {
        if (typeof body.hostToken !== "string") {
          send(res, 400, { error: "payload" });
          return;
        }
        send(res, 200, { ok: await broker.revoke({ hostToken: body.hostToken }) });
        return;
      }
      if (url.pathname === "/v1/end") {
        if (typeof body.token !== "string") {
          send(res, 400, { error: "payload" });
          return;
        }
        send(res, 200, { ok: await broker.end({ token: body.token }) });
        return;
      }
      send(res, 404, { error: "not-found" });
    } catch {
      send(res, 400, { error: "bad-request" });
    }
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port, host, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : options.port;
      resolve({
        url: `http://${host}:${port}`,
        close: () =>
          new Promise((done, fail) => {
            server.close((error) => (error ? fail(error) : done()));
          }),
      });
    });
  });
}
