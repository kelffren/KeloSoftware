import { SHORTS, hash } from "@/lib/catalog";
import { getCounters } from "@/lib/server-store";

// GET /api/feed?tab=foryou|following&following=a,b&likedTags=x,y&cursor=0&limit=15
// "For You" is a toy version of a ranking stage: candidate set = all shorts, score =
// freshness + tag affinity from the viewer's likes + a little seeded exploration noise.
// "Following" is strictly chronological and only includes followed creators.
export async function GET(request) {
  const url = new URL(request.url);
  const tab = url.searchParams.get("tab") === "following" ? "following" : "foryou";
  const following = (url.searchParams.get("following") || "").split(",").filter(Boolean);
  const likedTags = (url.searchParams.get("likedTags") || "").split(",").filter(Boolean);
  const cursor = Math.max(0, Number(url.searchParams.get("cursor")) || 0);
  const limit = Math.min(30, Math.max(1, Number(url.searchParams.get("limit")) || 15));
  const session = url.searchParams.get("session") || "anon";

  let items;
  if (tab === "following") {
    items = SHORTS.filter((s) => following.includes(s.author)).sort(
      (a, b) => new Date(b.published) - new Date(a.published)
    );
  } else {
    const newest = Math.max(...SHORTS.map((s) => new Date(s.published).getTime()));
    items = SHORTS.map((s) => {
      const ageDays = (newest - new Date(s.published).getTime()) / 86400000;
      const freshness = Math.exp(-ageDays / 14);
      const affinity = s.hashtags.filter((t) => likedTags.includes(t)).length * 0.25;
      const popularity = Math.log10(1 + s.views) * 0.2;
      const explore = (hash(session + s.id) % 1000) / 1000 * 0.35;
      return { s, score: freshness + affinity + popularity + explore };
    })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.s);
  }

  const page = items.slice(cursor, cursor + limit).map((s) => ({ ...s, ...getCounters(s.id) }));
  const nextCursor = cursor + limit < items.length ? cursor + limit : null;
  return Response.json({ tab, items: page, nextCursor, total: items.length });
}
