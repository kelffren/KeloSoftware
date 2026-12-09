// In-memory server state for the demo. Lives in module scope (pinned to globalThis so
// dev hot-reloads keep it). Resets on every server restart; a real deployment would use
// PostgreSQL + Valkey as described in the README.
import { SHORTS, DEMO_USERS, hash } from "@/lib/catalog";

const COMMENT_POOL = [
  "This is exactly the conversation teams need to have before buying another tool.",
  "Saving this for our next leadership sync.",
  "The human-in-the-loop point is so underrated.",
  "Can you do a longer episode on this?",
  "We tried this last quarter, the evaluation step made all the difference.",
  "Short and to the point. More of these please.",
  "Which stack would you use for a first pilot?",
  "Sending this to my CTO right now.",
  "Love the clarity here. No hype, just the trade-offs.",
  "Agree, boring and reliable beats flashy every time.",
  "What about data privacy for EU companies?",
  "The podcast clips are getting better every week.",
];

function seedComments(videoId) {
  const h = hash(videoId);
  const n = 4 + (h % 5);
  const now = Date.now();
  return Array.from({ length: n }, (_, i) => {
    const user = DEMO_USERS[(h + i * 3) % DEMO_USERS.length];
    return {
      id: `${videoId}-c${i}`,
      videoId,
      author: user.handle,
      name: user.name,
      avatar: user.avatar,
      text: COMMENT_POOL[(h + i * 5) % COMMENT_POOL.length],
      likes: (h >> (i % 16)) % 240,
      createdAt: new Date(now - (i + 1) * (3600_000 * (1 + ((h >> i) % 30)))).toISOString(),
    };
  });
}

function init() {
  const comments = new Map();
  const counters = new Map();
  for (const s of SHORTS) {
    comments.set(s.id, seedComments(s.id));
    counters.set(s.id, { views: s.views, likes: s.likes, saves: s.saves, shares: s.shares });
  }
  return { comments, counters, posts: [], seq: 1 };
}

const g = globalThis;
if (!g.__loopStore) g.__loopStore = init();
export const store = g.__loopStore;

export function getComments(videoId) {
  if (!store.comments.has(videoId)) store.comments.set(videoId, []);
  return store.comments.get(videoId);
}

export function commentCount(videoId) {
  return getComments(videoId).length;
}

export function getCounters(videoId) {
  if (!store.counters.has(videoId)) store.counters.set(videoId, { views: 0, likes: 0, saves: 0, shares: 0 });
  const c = store.counters.get(videoId);
  return { ...c, comments: commentCount(videoId) };
}

export function nextId(prefix) {
  store.seq += 1;
  return `${prefix}${Date.now().toString(36)}${store.seq}`;
}
