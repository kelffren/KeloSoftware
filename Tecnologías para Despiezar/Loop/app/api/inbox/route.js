import { DEMO_USERS, SHORTS } from "@/lib/catalog";

// GET /api/inbox?since=ISO -> activity notifications + message threads (seeded demo data)
export async function GET(request) {
  void request.url; // read request so the handler stays dynamic
  const now = Date.now();
  const u = (i) => DEMO_USERS[i % DEMO_USERS.length];
  const v = (i) => SHORTS[i % SHORTS.length];
  const activity = [
    { type: "like", user: u(0), video: v(2), at: now - 4 * 60e3 },
    { type: "follow", user: u(1), at: now - 22 * 60e3 },
    { type: "comment", user: u(2), video: v(4), text: "RAG is not magic, but good retrieval is close.", at: now - 55 * 60e3 },
    { type: "like", user: u(5), video: v(0), at: now - 3 * 3600e3 },
    { type: "mention", user: u(4), video: v(3), text: "@you this is the one I mentioned", at: now - 6 * 3600e3 },
    { type: "follow", user: u(7), at: now - 9 * 3600e3 },
    { type: "comment", user: u(6), video: v(7), text: "Humans for the high-stakes calls, 100%.", at: now - 26 * 3600e3 },
    { type: "like", user: u(3), video: v(9), at: now - 50 * 3600e3 },
  ].map((a, i) => ({
    id: `a${i}`,
    type: a.type,
    actor: { handle: a.user.handle, name: a.user.name, avatar: a.user.avatar },
    video: a.video ? { id: a.video.id, thumbnail: a.video.thumbnail, caption: a.video.caption } : null,
    text: a.text || null,
    createdAt: new Date(a.at).toISOString(),
  }));
  const threads = [
    { id: "priya", user: u(0), messages: [
      { from: "them", text: "Did you see the new RAG short?", at: now - 30 * 60e3 },
      { from: "me", text: "Yes! Sharing it with the team.", at: now - 28 * 60e3 },
      { from: "them", text: "Same. Coffee tomorrow?", at: now - 20 * 60e3 },
    ] },
    { id: "leo", user: u(1), messages: [{ from: "them", text: "Shipped the waitlist page today", at: now - 5 * 3600e3 }] },
    { id: "hana", user: u(2), messages: [{ from: "them", text: "Sent you the Figma link for the onboarding flow", at: now - 30 * 3600e3 }] },
    { id: "marco", user: u(4), messages: [{ from: "me", text: "k3s or Nomad for the side project?", at: now - 72 * 3600e3 }, { from: "them", text: "k3s, no question", at: now - 71 * 3600e3 }] },
  ].map((t) => ({
    id: t.id,
    user: { handle: t.user.handle, name: t.user.name, avatar: t.user.avatar },
    messages: t.messages.map((m, i) => ({ id: `${t.id}-${i}`, ...m, at: new Date(m.at).toISOString() })),
  }));
  return Response.json({ activity, threads });
}
