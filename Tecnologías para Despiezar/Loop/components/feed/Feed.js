"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore, store } from "@/lib/store";
import { SearchIcon, MutedIcon, SoundIcon } from "../icons";
import { api, showToast } from "../ui";
import FeedItem from "./FeedItem";
import CommentsSheet from "./CommentsSheet";
import ShareSheet from "./ShareSheet";
import { SuggestedList } from "../Suggested";

function setQuery(updates, pathname) {
  const url = new URL(window.location.href);
  if (pathname) url.pathname = pathname;
  for (const [k, v] of Object.entries(updates)) {
    if (v == null) url.searchParams.delete(k);
    else url.searchParams.set(k, v);
  }
  window.history.replaceState(null, "", url.pathname + url.search);
}

export default function Feed({ initialId }) {
  const sp = useSearchParams();
  const tab = sp.get("tab") === "following" ? "following" : "foryou";
  const commentsOpen = sp.get("comments") === "1";
  const shareOpen = sp.get("share") === "1";
  const s = useStore();
  const followingKey = tab === "following" ? s.following.join(",") : "";
  const [result, setResult] = useState({ key: null, items: [] });
  const [active, setActive] = useState(0);
  const containerRef = useRef(null);
  const likedTagsRef = useRef("");

  const key = `${tab}|${followingKey}|${initialId || ""}|${s.session}`;

  useEffect(() => {
    if (!s.session) return; // wait for client store
    let cancelled = false;
    const params = new URLSearchParams({ tab, session: s.session, limit: "30" });
    if (tab === "following") params.set("following", followingKey);
    else params.set("likedTags", likedTagsRef.current);
    api(`/api/feed?${params}`)
      .then((d) => {
        if (cancelled) return;
        let items = d.items;
        if (initialId) {
          const i = items.findIndex((x) => x.id === initialId);
          if (i > 0) items = [items[i], ...items.slice(0, i), ...items.slice(i + 1)];
        }
        if (containerRef.current) containerRef.current.scrollTop = 0;
        setActive(0);
        setResult({ key, items });
      })
      .catch(() => !cancelled && setResult({ key, items: [], error: true }));
    return () => {
      cancelled = true;
    };
  }, [key, tab, followingKey, initialId, s.session]);

  const loading = result.key !== key;
  const items = useMemo(
    () => result.items.filter((x) => !s.notInterested.includes(x.id) || x.id === initialId),
    [result.items, s.notInterested, initialId]
  );
  const [overrides, setOverrides] = useState({});
  const getItem = useCallback((it) => ({ ...it, ...(overrides[it.id] || {}) }), [overrides]);
  const current = items[Math.min(active, items.length - 1)];

  // Remember tag affinity from likes for the next feed request (toy personalisation).
  useEffect(() => {
    likedTagsRef.current = [...new Set(result.items.filter((x) => s.liked.includes(x.id)).flatMap((x) => x.hashtags))].join(",");
  }, [s.liked, result.items]);

  // Active item tracking: whichever section is >= 60% visible.
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !items.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number(e.target.dataset.index));
      },
      { root, threshold: 0.6 }
    );
    root.querySelectorAll("[data-index]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  // Keep /video/:id in sync with the visible item.
  useEffect(() => {
    if (!initialId || !current) return;
    if (!window.location.pathname.endsWith(`/video/${current.id}`)) setQuery({}, `/video/${current.id}`);
  }, [current, initialId]);

  const scrollTo = useCallback((i) => {
    const root = containerRef.current;
    if (!root) return;
    const clamped = Math.max(0, Math.min(items.length - 1, i));
    root.scrollTo({ top: clamped * root.clientHeight, behavior: "smooth" });
  }, [items.length]);

  const patchItem = useCallback((id, patch) => setOverrides((o) => ({ ...o, [id]: { ...(o[id] || {}), ...patch } })), []);

  const toggleLike = useCallback(
    (item, forceOn = false) => {
      const isLiked = store.get().liked.includes(item.id);
      if (forceOn && isLiked) return;
      store.toggleIn("liked", item.id);
      const delta = isLiked ? -1 : 1;
      const it = getItem(item);
      patchItem(item.id, { likes: Math.max(0, it.likes + delta) });
      api(`/api/videos/${item.id}/stats`, { method: "POST", body: { action: "like", delta } })
        .then((c) => patchItem(item.id, { likes: c.likes }))
        .catch(() => {});
    },
    [getItem, patchItem]
  );

  const toggleSave = useCallback(
    (item) => {
      const added = store.toggleIn("saved", item.id);
      const it = getItem(item);
      patchItem(item.id, { saves: Math.max(0, it.saves + (added ? 1 : -1)) });
      showToast(added ? "Added to Favourites" : "Removed from Favourites");
      api(`/api/videos/${item.id}/stats`, { method: "POST", body: { action: "save", delta: added ? 1 : -1 } }).catch(() => {});
    },
    [getItem, patchItem]
  );

  const toggleMute = useCallback(() => store.set((st) => ({ muted: !st.muted })), []);

  const commentsOpenRef = useRef(commentsOpen);
  useEffect(() => {
    commentsOpenRef.current = commentsOpen || shareOpen;
  }, [commentsOpen, shareOpen]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || commentsOpenRef.current) return;
      if (e.key === "ArrowDown" || e.key === "j" || e.key === "PageDown") {
        e.preventDefault();
        scrollTo(active + 1);
      } else if (e.key === "ArrowUp" || e.key === "k" || e.key === "PageUp") {
        e.preventDefault();
        scrollTo(active - 1);
      } else if (e.key === "m") toggleMute();
      else if (e.key === "l" && current) toggleLike(current);
      else if (e.key === "c" && current) setQuery({ comments: "1" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, scrollTo, toggleMute, toggleLike, current]);

  const tabLink = (t, label) => (
    <Link
      href={t === "following" ? "/?tab=following" : "/"}
      className={`text-[17px] no-underline ${
        tab === t ? "border-b-2 border-white pb-1.5 font-bold text-white" : "pb-2 font-semibold text-white/70 hover:text-white"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="absolute inset-0 bg-black">
      <div
        ref={containerRef}
        className="no-scrollbar absolute inset-x-0 top-0 bottom-16 snap-y snap-mandatory overflow-y-scroll overscroll-contain bg-[#1F1F1F]"
        tabIndex={-1}
      >
        {items.map((it, i) => (
          <FeedItem
            key={it.id}
            index={i}
            item={getItem(it)}
            active={i === active && !loading}
            near={Math.abs(i - active) <= 1}
            muted={s.muted}
            liked={s.liked.includes(it.id)}
            saved={s.saved.includes(it.id)}
            following={s.following.includes(it.author)}
            onLike={toggleLike}
            onSave={toggleSave}
            onComments={() => setQuery({ comments: "1" })}
            onShare={() => setQuery({ share: "1" })}
            onFollow={() => {
              const added = store.toggleIn("following", it.author);
              showToast(added ? `Following @${it.author}` : `Unfollowed @${it.author}`);
            }}
            onView={() => api(`/api/videos/${it.id}/stats`, { method: "POST", body: { action: "view" } }).catch(() => {})}
          />
        ))}
        {!loading && !items.length && tab === "following" && <FollowingEmpty />}
        {!loading && !items.length && tab === "foryou" && (
          <div className="grid h-full place-items-center px-10 text-center text-[14px] text-[#8A8A8A]">
            {result.error ? "Could not load the feed. Check your connection." : "You have hidden every video. Clear 'Not interested' from your profile."}
          </div>
        )}
        {loading && <FeedSkeleton />}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[15] h-36 bg-gradient-to-b from-black/50 to-transparent" />
      {/* Top bar, positioned as in the design (top: 44px). */}
      <div className="pointer-events-none absolute inset-x-0 top-11 z-20 flex h-11 items-center justify-center gap-5">
        <Link href="/live" aria-label="Live" className="pointer-events-auto absolute left-4 flex items-center gap-1 text-[13px] font-bold text-white no-underline">
          <span className="rounded-[4px] border border-white/90 px-1 py-[1px] leading-none">LIVE</span>
        </Link>
        <div className="pointer-events-auto flex items-center gap-5">
          {tabLink("following", "Following")}
          {tabLink("foryou", "For You")}
        </div>
        <Link href="/search" aria-label="Search" className="pointer-events-auto absolute right-3 grid h-11 w-11 place-items-center text-white">
          <SearchIcon size={24} />
        </Link>
      </div>
      {items.length > 0 && <button
        onClick={toggleMute}
        aria-label={s.muted ? "Unmute" : "Mute"}
        className="absolute right-4 top-[100px] z-20 flex h-8 items-center gap-1.5 rounded-full bg-black/45 px-3 text-[12px] font-semibold text-white backdrop-blur hover:bg-black/60"
      >
        {s.muted ? <MutedIcon size={16} /> : <SoundIcon size={16} />}
        {s.muted ? "Tap to unmute" : "Sound on"}
      </button>}

      {current && (
        <CommentsSheet
          open={commentsOpen}
          video={getItem(current)}
          onClose={() => setQuery({ comments: null })}
          onCount={(n) => patchItem(current.id, { comments: n })}
        />
      )}
      {current && (
        <ShareSheet
          open={shareOpen}
          video={getItem(current)}
          onClose={() => setQuery({ share: null })}
          onShared={() => {
            patchItem(current.id, { shares: getItem(current).shares + 1 });
            api(`/api/videos/${current.id}/stats`, { method: "POST", body: { action: "share" } }).catch(() => {});
          }}
          onNotInterested={() => {
            store.toggleIn("notInterested", current.id);
            setQuery({ share: null });
            showToast("We'll show fewer videos like this");
          }}
        />
      )}
    </div>
  );
}

function FollowingEmpty() {
  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 pt-28 pb-6">
      <h2 className="text-center text-[18px] font-bold">No videos from accounts you follow</h2>
      <p className="mt-2 text-center text-[14px] text-[#8A8A8A]">Follow creators to see their latest posts here, newest first.</p>
      <div className="mt-6">
        <SuggestedList compact />
      </div>
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div className="grid h-full place-items-center bg-[#1F1F1F]">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-[#FE2C55]" aria-label="Loading" />
    </div>
  );
}
