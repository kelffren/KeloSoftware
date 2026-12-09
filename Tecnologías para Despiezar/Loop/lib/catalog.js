// Shared catalog: turns channel-videos.json into feed items, demo users and hashtags.
// Pure functions only, safe to import from route handlers and client components.
import raw from "@/data/channel-videos.json";

export const CHANNEL = raw.channel;
export const OWNER = {
  handle: "suhasbhairav",
  name: "Suhas Bhairav",
  show: "The Bhairav Show",
  bio: "AI agents, production AI systems and The Bhairav Show podcast.",
  youtube: raw.channel.url,
  initials: "SB",
  verified: true,
};

// Deterministic hash so seeded counters are stable between server and client.
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const KEYWORD_TAGS = [
  [/compliance/i, "compliance"],
  [/hiring|recruit|applicant|interview/i, "hiring"],
  [/\bHR\b/, "hr"],
  [/rag/i, "rag"],
  [/agent|employee/i, "aiagents"],
  [/adopt/i, "aiadoption"],
  [/sme/i, "smallbusiness"],
  [/model/i, "llm"],
  [/order|enquir/i, "automation"],
];

export function parseTitle(title) {
  const tags = [...title.matchAll(/#([\p{L}\d_]+)/gu)].map((m) => m[1].toLowerCase());
  let text = title
    .replace(/#[\p{L}\d_]+/gu, "")
    .replace(/\|\s*Shorts/i, "")
    .replace(/\s{2,}/g, " — ")
    .replace(/\s+—\s*$/, "")
    .trim();
  text = text.replace(/\s+-\s+/g, " — ");
  for (const [re, tag] of KEYWORD_TAGS) if (re.test(title) && !tags.includes(tag)) tags.push(tag);
  if (!tags.includes("ai")) tags.push("ai");
  return { text, tags: tags.filter((t) => t !== "shorts").slice(0, 4) };
}

export const SHORTS = raw.shorts.map((s, i) => {
  const { text, tags } = parseTitle(s.title);
  const h = hash(s.id);
  return {
    id: s.id,
    rank: i,
    title: s.title,
    caption: text,
    hashtags: tags,
    author: OWNER.handle,
    authorName: OWNER.name,
    sound: `original sound · ${OWNER.handle}`,
    views: Number(s.views) || 0,
    published: s.published,
    url: s.url,
    thumbnail: `https://i.ytimg.com/vi/${s.id}/hqdefault.jpg`,
    description: s.description || "",
    // Seeded demo engagement counters (the real YouTube numbers are only `views`).
    likes: 120 + (h % 4800),
    comments: 0, // filled by the comments store
    saves: 15 + (h % 900),
    shares: 6 + (h % 420),
  };
});

export const LONG_VIDEOS = raw.videos.map((v) => ({
  id: v.id,
  title: v.title,
  duration: v.duration,
  views: Number(v.views) || 0,
  url: v.url,
  thumbnail: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
}));

// The LIVE screen replays the most-watched long-form episode as a simulated broadcast.
export const LIVE_VIDEO =
  LONG_VIDEOS.find((v) => v.id === "pDFmumkX5k4") || LONG_VIDEOS[0];

// Demo accounts (no videos of their own; they comment, like and DM).
export const DEMO_USERS = [
  { handle: "priya.codes", name: "Priya", bio: "Frontend dev · building with LLMs", seed: "loop-priya" },
  { handle: "leo.builds", name: "Leo", bio: "Indie hacker shipping AI tools", seed: "loop-leo" },
  { handle: "hana.designs", name: "Hana", bio: "Product designer · UX for AI", seed: "loop-hana" },
  { handle: "trailnotes", name: "Trail Notes", bio: "Sunrise hikes and slow mornings", seed: "loop-trail" },
  { handle: "marco.ops", name: "Marco", bio: "Platform engineer · k8s and coffee", seed: "loop-marco" },
  { handle: "aisha.data", name: "Aisha", bio: "Data scientist, RAG enthusiast", seed: "loop-aisha" },
  { handle: "noah.pm", name: "Noah", bio: "PM at a Series A startup", seed: "loop-noah" },
  { handle: "mei.ml", name: "Mei", bio: "ML engineer · evals all day", seed: "loop-mei" },
].map((u) => ({ ...u, avatar: `https://picsum.photos/seed/${u.seed}/96/96`, followers: 400 + (hash(u.handle) % 52000) }));

export function findUser(handle) {
  if (handle === OWNER.handle) return { ...OWNER, avatar: null, followers: 1280 };
  return DEMO_USERS.find((u) => u.handle === handle) || null;
}

export function trendingHashtags() {
  const counts = new Map();
  for (const s of SHORTS) for (const t of s.hashtags) counts.set(t, (counts.get(t) || 0) + 1);
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count, views: SHORTS.filter((s) => s.hashtags.includes(tag)).reduce((a, s) => a + s.views, 0) }))
    .sort((a, b) => b.count - a.count || b.views - a.views);
}

export function searchCatalog(q) {
  const query = (q || "").trim().toLowerCase();
  if (!query) return { videos: [], users: [], hashtags: [] };
  const tagQuery = query.replace(/^#/, "");
  const terms = query.replace(/#/g, "").split(/\s+/).filter(Boolean);
  const score = (s) => {
    const hay = `${s.caption} ${s.hashtags.join(" ")} ${s.author}`.toLowerCase();
    let sc = 0;
    for (const t of terms) if (hay.includes(t)) sc += 1;
    if (query.startsWith("#") && s.hashtags.includes(tagQuery)) sc += 3;
    return sc;
  };
  const videos = SHORTS.map((s) => ({ s, sc: score(s) }))
    .filter((x) => x.sc > 0 && (!query.startsWith("#") || x.s.hashtags.includes(tagQuery)))
    .sort((a, b) => b.sc - a.sc || a.s.rank - b.s.rank)
    .map((x) => x.s);
  const allUsers = [{ ...OWNER, avatar: null, followers: 1280 }, ...DEMO_USERS];
  const users = allUsers.filter((u) => `${u.handle} ${u.name} ${u.bio}`.toLowerCase().includes(tagQuery));
  const hashtags = trendingHashtags().filter((h) => h.tag.includes(tagQuery));
  return { videos, users, hashtags };
}

export function compact(n) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 1e4) return `${(n / 1e3).toFixed(0)}K`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

export function timeAgo(iso) {
  const s = Math.max(1, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
