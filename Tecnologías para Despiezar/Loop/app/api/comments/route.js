
import { getComments, nextId } from "@/lib/server-store";

// GET /api/comments?videoId=ID&sort=top|new
export async function GET(request) {
  const url = new URL(request.url);
  const videoId = url.searchParams.get("videoId");
  if (!videoId) return Response.json({ error: "videoId required" }, { status: 400 });
  const sort = url.searchParams.get("sort") === "new" ? "new" : "top";
  const list = [...getComments(videoId)].sort((a, b) =>
    sort === "new" ? new Date(b.createdAt) - new Date(a.createdAt) : b.likes - a.likes
  );
  return Response.json({ videoId, comments: list, total: list.length });
}

// POST /api/comments { videoId, text, name? }
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || "").trim().slice(0, 300);
  if (!body.videoId || !text) return Response.json({ error: "videoId and text required" }, { status: 400 });
  const name = String(body.name || "You").slice(0, 40);
  const comment = {
    id: nextId("c"),
    videoId: body.videoId,
    author: "you",
    name,
    avatar: null,
    text,
    likes: 0,
    createdAt: new Date().toISOString(),
    mine: true,
  };
  getComments(body.videoId).unshift(comment);
  return Response.json(comment, { status: 201 });
}

// PATCH /api/comments { videoId, id, liked: boolean }
export async function PATCH(request) {
  const body = await request.json().catch(() => ({}));
  const c = getComments(body.videoId || "").find((x) => x.id === body.id);
  if (!c) return Response.json({ error: "not_found" }, { status: 404 });
  c.likes = Math.max(0, c.likes + (body.liked ? 1 : -1));
  return Response.json(c);
}

