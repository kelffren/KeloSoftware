import { SHORTS } from "@/lib/catalog";
import { store, getCounters } from "@/lib/server-store";

const FIELDS = { view: "views", like: "likes", save: "saves", share: "shares" };

// POST /api/videos/:id/stats  { action: "view"|"like"|"save"|"share", delta: 1|-1 }
// Production would append to an event log and aggregate (see README); here we bump counters.
export async function POST(request, { params }) {
  const { id } = await params;
  if (!SHORTS.some((s) => s.id === id)) return Response.json({ error: "not_found" }, { status: 404 });
  const body = await request.json().catch(() => ({}));
  const field = FIELDS[body.action];
  if (!field) return Response.json({ error: "bad_action" }, { status: 400 });
  const delta = body.delta === -1 ? -1 : 1;
  if (field === "views" && delta < 0) return Response.json({ error: "bad_delta" }, { status: 400 });
  const c = store.counters.get(id);
  c[field] = Math.max(0, c[field] + delta);
  return Response.json(getCounters(id));
}
