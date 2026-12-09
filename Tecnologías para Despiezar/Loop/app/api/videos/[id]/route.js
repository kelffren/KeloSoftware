import { SHORTS } from "@/lib/catalog";
import { getCounters } from "@/lib/server-store";

export async function GET(_request, { params }) {
  const { id } = await params;
  const video = SHORTS.find((s) => s.id === id);
  if (!video) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ ...video, ...getCounters(id) });
}
