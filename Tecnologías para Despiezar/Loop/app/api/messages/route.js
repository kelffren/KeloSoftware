const REPLIES = [
  "Ha, totally.",
  "Sending you a short on this later",
  "Makes sense. Let's talk tomorrow?",
  "Just watched it, so good",
  "Agreed!",
  "Can you send me the link?",
];

// POST /api/messages { threadId, text, clientId } -> { message, reply }
// clientId makes the send idempotent from the client's point of view (retries are safe).
const seen = globalThis.__loopMsgIds || (globalThis.__loopMsgIds = new Set());
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || "").trim().slice(0, 1000);
  if (!body.threadId || !text) return Response.json({ error: "threadId and text required" }, { status: 400 });
  const duplicate = body.clientId && seen.has(body.clientId);
  if (body.clientId) seen.add(body.clientId);
  const at = Date.now();
  const message = { id: body.clientId || `m${at}`, from: "me", text, at: new Date(at).toISOString() };
  const reply = duplicate
    ? null
    : { id: `r${at}`, from: "them", text: REPLIES[(text.length + at) % REPLIES.length], at: new Date(at + 1500).toISOString() };
  return Response.json({ message, reply, duplicate: !!duplicate }, { status: duplicate ? 200 : 201 });
}
