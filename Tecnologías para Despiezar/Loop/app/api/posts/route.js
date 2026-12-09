import { store, nextId } from "@/lib/server-store";

// The video bytes never leave the browser in this demo (object URL, session-only).
// The server only records post metadata, as a real upload-complete callback would.
export async function GET(request) {
  const owner = new URL(request.url).searchParams.get("owner") || "you";
  return Response.json({ posts: store.posts.filter((p) => p.owner === owner) });
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const caption = String(body.caption || "").slice(0, 2200);
  const durationSec = Math.max(0, Math.min(600, Number(body.durationSec) || 0));
  const post = {
    id: nextId("p"),
    owner: "you",
    caption,
    hashtags: [...caption.matchAll(/#([\p{L}\d_]+)/gu)].map((m) => m[1].toLowerCase()),
    durationSec,
    source: body.source === "camera" ? "camera" : "upload",
    sizeBytes: Number(body.sizeBytes) || 0,
    status: "ready", // production: uploading -> processing -> moderation -> ready
    createdAt: new Date().toISOString(),
  };
  store.posts.unshift(post);
  return Response.json(post, { status: 201 });
}
