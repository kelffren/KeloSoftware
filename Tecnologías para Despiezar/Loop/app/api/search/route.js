import { searchCatalog, trendingHashtags } from "@/lib/catalog";
import { getCounters } from "@/lib/server-store";

// GET /api/search?q=rag  |  ?q=%23aiagents  (empty q returns trending hashtags only)
export async function GET(request) {
  const q = new URL(request.url).searchParams.get("q") || "";
  const r = searchCatalog(q);
  return Response.json({
    q,
    videos: r.videos.map((s) => ({ ...s, ...getCounters(s.id) })),
    users: r.users,
    hashtags: r.hashtags,
    trending: trendingHashtags().slice(0, 10),
  });
}
