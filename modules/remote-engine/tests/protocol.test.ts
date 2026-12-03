import assert from "node:assert/strict";
import test from "node:test";
import { createDesktop, applyCommand } from "../desktop/model.ts";
import { buildIceServers } from "../protocol/ice.ts";
import { createInputGate, parseInput } from "../protocol/input.ts";
import { formatPairCode, isPairCodeShape } from "../protocol/pairing.ts";
import { adaptProfile } from "../protocol/quality.ts";
import { createBroker } from "../signaling-dev/broker.ts";
import { listen } from "../signaling-dev/server.ts";
import { createGesture, reduceGesture } from "../viewer/gestures.ts";
import { qrSvg } from "../viewer/qr.ts";

test("pair code shape and ice config never invent turn secrets", () => {
  assert.equal(isPairCodeShape("ab23-cd45"), true);
  assert.equal(formatPairCode("ab23cd45"), "AB23-CD45");
  const servers = buildIceServers({});
  assert.equal(servers.length, 1);
  assert.equal(servers[0]?.urls[0], "stun:stun.l.google.com:19302");
  const partial = buildIceServers({ turnUrls: "turn:example.com:3478", turnUsername: "only-user" });
  assert.equal(partial.length, 1);
});

test("input gate rejects malformed commands and limits bursts", () => {
  assert.equal(parseInput({ t: "move", x: 2, y: 0.2, seq: 1 }), null);
  assert.equal(parseInput({ t: "key", code: "DropTable", down: true, seq: 1 }), null);
  assert.equal(parseInput({ t: "tap", x: 0.2, y: 0.3, seq: 4 })?.t, "tap");
  let time = 0;
  const gate = createInputGate({ now: () => time, maxPerSecond: 2 });
  assert.ok(gate.accept({ t: "move", x: 0.1, y: 0.1, seq: 1 }));
  assert.ok(gate.accept({ t: "move", x: 0.2, y: 0.1, seq: 2 }));
  assert.equal(gate.accept({ t: "move", x: 0.3, y: 0.1, seq: 3 }), null);
  time = 1000;
  assert.ok(gate.accept({ t: "move", x: 0.3, y: 0.1, seq: 4 }));
});

test("desktop accepts notes, scroll and immediate cut", () => {
  let desk = createDesktop();
  desk = applyCommand(desk, { t: "tap", x: 0.2, y: 0.4, seq: 1 });
  assert.equal(desk.focused, "notes");
  desk = applyCommand(desk, { t: "key", code: "a", down: true, seq: 2 });
  desk = applyCommand(desk, { t: "key", code: "a", down: false, seq: 3 });
  assert.equal(desk.notes.endsWith("a"), true);
  desk = applyCommand(desk, { t: "move", x: 0.7, y: 0.4, seq: 4 });
  desk = applyCommand(desk, { t: "wheel", dx: 0, dy: 40, seq: 5 });
  assert.equal(desk.orderScroll, 1);
  desk = applyCommand(desk, { t: "tap", x: 0.8, y: 0.94, seq: 6 });
  assert.equal(desk.cutRequested, true);
  const frozen = applyCommand(desk, { t: "key", code: "z", down: true, seq: 7 });
  assert.equal(frozen.notes.endsWith("z"), false);
});

test("gestures map tap, drag, long press, pinch and scroll", () => {
  let state = createGesture("absolute");
  let out = reduceGesture(state, { type: "down", id: 1, x: 0.2, y: 0.3, t: 0 });
  out = reduceGesture(out.state, { type: "up", id: 1, x: 0.2, y: 0.3, t: 40 });
  assert.equal(out.commands[0]?.t, "tap");

  state = createGesture("absolute");
  out = reduceGesture(state, { type: "down", id: 1, x: 0.2, y: 0.3, t: 0 });
  const moved = reduceGesture(out.state, { type: "move", id: 1, x: 0.4, y: 0.5, t: 30 });
  assert.equal(moved.commands.some((command) => command.t === "button" && command.down), true);
  const released = reduceGesture(moved.state, { type: "up", id: 1, x: 0.4, y: 0.5, t: 50 });
  assert.equal(released.commands.at(-1)?.t, "button");

  state = createGesture("absolute");
  out = reduceGesture(state, { type: "down", id: 1, x: 0.2, y: 0.3, t: 0 });
  out = reduceGesture(out.state, { type: "up", id: 1, x: 0.2, y: 0.3, t: 500 });
  assert.equal(out.commands[0]?.t === "button" && out.commands[0].button === "right", true);

  state = createGesture();
  out = reduceGesture(state, { type: "down", id: 1, x: 0.4, y: 0.4, t: 0 });
  out = reduceGesture(out.state, { type: "down", id: 2, x: 0.5, y: 0.4, t: 10 });
  out = reduceGesture(out.state, { type: "move", id: 2, x: 0.8, y: 0.4, t: 20 });
  assert.ok(out.zoom > 1);

  state = createGesture();
  out = reduceGesture(state, { type: "down", id: 1, x: 0.4, y: 0.4, t: 0 });
  out = reduceGesture(out.state, { type: "down", id: 2, x: 0.6, y: 0.4, t: 10 });
  out = reduceGesture(out.state, { type: "move", id: 2, x: 0.6, y: 0.36, t: 20 });
  assert.equal(out.commands.some((command) => command.t === "wheel"), true);
});

test("quality steps down immediately and up only after stable samples", () => {
  assert.equal(adaptProfile("hd", { rttMs: 400, loss: 0.2 }, 2).profile, "mvp");
  assert.equal(adaptProfile("mvp", { rttMs: 40, loss: 0 }, 2).profile, "hd");
  assert.equal(adaptProfile("mvp", { rttMs: 40, loss: 0 }, 1).profile, "mvp");
  assert.equal(adaptProfile("hd", { rttMs: 40, loss: 0 }, 1, { allowUpgrade: false }).profile, "hd");
});

test("broker burns one-time codes and rejects real mode without an owner gate", async () => {
  let time = 1_000;
  const broker = createBroker({ now: () => time, ttlMs: 500 });
  const blocked = await broker.createSession({ mode: "real", ownerKey: "owner" });
  assert.deepEqual(blocked, { error: "real-gate" });
  const created = await broker.createSession({ mode: "demo", ownerKey: "owner" });
  assert.ok(!("error" in created));
  if ("error" in created) return;
  assert.equal(await broker.authorizeViewer({ sessionId: created.sessionId, code: "ZZZZZZZZ" }), null);
  const viewer = await broker.authorizeViewer({ sessionId: created.sessionId, code: created.code });
  assert.ok(viewer);
  assert.equal(await broker.authorizeViewer({ sessionId: created.sessionId, code: created.code }), null);
  const offer = await broker.postSignal({
    token: created.hostToken,
    type: "offer",
    payload: { type: "offer", sdp: "v=0" },
  });
  assert.equal(offer.ok, true);
  assert.equal((await broker.availability(created.sessionId))?.state, "connecting");
  const stranger = await broker.postSignal({ token: "nope", type: "answer", payload: { type: "answer", sdp: "v=0" } });
  assert.equal(stranger.ok, false);
  if (!viewer) return;
  const answer = await broker.postSignal({
    token: viewer.viewerToken,
    type: "answer",
    payload: { type: "answer", sdp: "v=0" },
  });
  assert.equal(answer.ok, true);
  const pulled = await broker.pull({ token: created.hostToken, since: 0 });
  assert.equal(pulled.ok && pulled.messages.some((message) => message.type === "answer"), true);
  time += 130_000;
  assert.equal((await broker.availability(created.sessionId))?.state, "expired");
  const qr = qrSvg(`krc:v1:${created.sessionId}:${created.code}`);
  assert.match(qr, /^<svg/);
  assert.match(qr, /rect/);
});

test("bad codes revoke the session and the dev signal server speaks the contract", async () => {
  const broker = createBroker();
  const created = await broker.createSession({ mode: "demo" });
  if ("error" in created) throw new Error(created.error);
  for (let i = 0; i < 6; i += 1) {
    assert.equal(await broker.authorizeViewer({ sessionId: created.sessionId, code: "AAAAAAAA" }), null);
  }
  assert.equal(await broker.authorizeViewer({ sessionId: created.sessionId, code: created.code }), null);
  assert.equal((await broker.availability(created.sessionId))?.state, "revoked");

  const serverBroker = createBroker();
  const server = await listen(serverBroker, { port: 0 });
  try {
    const health = await fetch(`${server.url}/health`);
    assert.equal((await health.json()).service, "kelo-remote-signal-dev");
    const turn = await fetch(`${server.url}/v1/turn`);
    assert.equal(turn.status, 501);
    const opened = await fetch(`${server.url}/v1/sessions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode: "demo", ownerKey: "lab" }),
    });
    const ticket = (await opened.json()) as { sessionId: string; code: string; hostToken: string };
    const denied = await fetch(`${server.url}/v1/sessions/authorize`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: ticket.sessionId, code: "BBBBBBBB" }),
    });
    assert.equal(denied.status, 401);
    const ok = await fetch(`${server.url}/v1/sessions/authorize`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: ticket.sessionId, code: ticket.code }),
    });
    assert.equal(ok.status, 200);
    const ended = await fetch(`${server.url}/v1/end`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: ticket.hostToken }),
    });
    assert.equal((await ended.json()).ok, true);
  } finally {
    await server.close();
  }
});
