"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { compact } from "@/lib/catalog";
import { useStore, store } from "@/lib/store";
import { BackIcon, SearchIcon, CloseIcon, HashIcon, TrendIcon, ClockIcon, FilledIcon, PATHS, PlayIcon } from "./icons";
import { Avatar, StatusSpacer, api } from "./ui";
import { FollowButton } from "./Suggested";

const TABS = ["Top", "Videos", "Users", "Hashtags"];

export default function Search() {
  const sp = useSearchParams();
  const router = useRouter();
  const q = sp.get("q") || "";
  const tab = TABS.includes(sp.get("t")) ? sp.get("t") : "Top";
  const [input, setInput] = useState(q);
  const [data, setData] = useState({ q: null });
  const { recentSearches } = useStore();

  // Keep the input in sync when q changes via navigation (hashtag links, back button).
  const [prevQ, setPrevQ] = useState(q);
  if (prevQ !== q) {
    setPrevQ(q);
    setInput(q);
  }

  useEffect(() => {
    let c = false;
    api(`/api/search?q=${encodeURIComponent(q)}`)
      .then((d) => !c && setData(d))
      .catch(() => !c && setData({ q, videos: [], users: [], hashtags: [], trending: [] }));
    return () => {
      c = true;
    };
  }, [q]);

  const go = (value, t) => {
    const v = value.trim();
    if (v) store.set((s) => ({ recentSearches: [v, ...s.recentSearches.filter((x) => x !== v)].slice(0, 8) }));
    const p = new URLSearchParams();
    if (v) p.set("q", v);
    if (t && t !== "Top") p.set("t", t);
    router.replace(`/search${p.size ? `?${p}` : ""}`, { scroll: false });
  };

  const loading = data.q !== q;

  return (
    <div className="absolute inset-0 bottom-16 flex flex-col bg-black">
      <StatusSpacer />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(input, tab);
        }}
        className="flex h-12 shrink-0 items-center gap-2 px-2"
        role="search"
      >
        <Link href="/" aria-label="Back" className="grid h-10 w-9 place-items-center text-white">
          <BackIcon size={22} />
        </Link>
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[6px] bg-[#1F1F1F] px-3">
          <SearchIcon size={18} className="shrink-0 text-[#8A8A8A]" />
          <input
            autoFocus={!q}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search shorts, #hashtags, accounts"
            aria-label="Search"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-[#8A8A8A]"
          />
          {input && (
            <button type="button" aria-label="Clear" onClick={() => setInput("")} className="text-[#8A8A8A]">
              <CloseIcon size={16} />
            </button>
          )}
        </label>
        <button type="submit" className="px-2 text-[15px] font-semibold text-[#FE2C55]">
          Search
        </button>
      </form>

      {!q ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
          {recentSearches.length > 0 && (
            <section className="mt-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-semibold text-[#8A8A8A]">Recent</h2>
                <button onClick={() => store.set({ recentSearches: [] })} className="text-[12px] text-[#8A8A8A] hover:text-white">
                  Clear all
                </button>
              </div>
              <ul className="mt-1">
                {recentSearches.map((r) => (
                  <li key={r}>
                    <button onClick={() => go(r)} className="flex w-full items-center gap-3 py-2.5 text-left text-[15px]">
                      <ClockIcon size={18} className="text-[#8A8A8A]" /> {r}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="mt-4">
            <h2 className="flex items-center gap-2 text-[16px] font-bold">
              <TrendIcon size={18} className="text-[#FE2C55]" /> Trending hashtags
            </h2>
            <ul className="mt-2">
              {(data.trending || []).map((h, i) => (
                <li key={h.tag}>
                  <button onClick={() => go(`#${h.tag}`)} className="flex w-full items-center gap-3 py-2.5 text-left">
                    <span className={`w-5 text-[15px] font-bold ${i < 3 ? "text-[#FE2C55]" : "text-[#8A8A8A]"}`}>{i + 1}</span>
                    <span className="grid h-9 w-9 place-items-center rounded-full border border-[#2A2A2A]">
                      <HashIcon size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">#{h.tag}</span>
                      <span className="block text-[12px] text-[#8A8A8A]">
                        {h.count} videos · {compact(h.views)} views
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : (
        <>
          <div className="flex shrink-0 border-b border-[#1F1F1F] px-2">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => go(q, t)}
                className={`flex-1 py-2.5 text-[14px] font-semibold ${t === tab ? "border-b-2 border-white text-white" : "text-[#8A8A8A]"}`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <div className="grid h-40 place-items-center">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#FE2C55]" />
              </div>
            ) : (
              <Results data={data} tab={tab} go={go} />
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Results({ data, tab, go }) {
  const empty = !data.videos.length && !data.users.length && !data.hashtags.length;
  if (empty) return <p className="px-8 py-16 text-center text-[14px] text-[#8A8A8A]">No results for &ldquo;{data.q}&rdquo;. Try #aiagents or #compliance.</p>;
  const showUsers = tab === "Top" || tab === "Users";
  const showTags = tab === "Top" || tab === "Hashtags";
  const showVideos = tab === "Top" || tab === "Videos";
  return (
    <div className="pb-6">
      {showUsers && data.users.length > 0 && (
        <ul className="px-4 pt-2">
          {data.users.slice(0, tab === "Top" ? 2 : undefined).map((u) => (
            <li key={u.handle}>
              <Link href={`/u/${u.handle}`} className="flex items-center gap-3 py-2.5 text-white no-underline hover:text-white">
                <Avatar src={u.avatar} name={u.name} size={48} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{u.name}</span>
                  <span className="block truncate text-[13px] text-[#8A8A8A]">@{u.handle} · {compact(u.followers)} followers</span>
                </span>
                <FollowButton handle={u.handle} small />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {showTags && data.hashtags.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 pt-3">
          {data.hashtags.map((h) => (
            <button key={h.tag} onClick={() => go(`#${h.tag}`, "Videos")} className="flex items-center gap-1.5 rounded-full bg-[#1F1F1F] px-3 py-1.5 text-[13px] font-semibold hover:bg-[#2A2A2A]">
              <HashIcon size={14} /> {h.tag} <span className="font-normal text-[#8A8A8A]">{h.count}</span>
            </button>
          ))}
        </div>
      )}
      {showVideos && data.videos.length > 0 && <VideoGrid videos={data.videos} />}
      {showVideos && !data.videos.length && <p className="px-8 py-10 text-center text-[14px] text-[#8A8A8A]">No videos match.</p>}
    </div>
  );
}

export function VideoGrid({ videos }) {
  return (
    <ul className="grid grid-cols-2 gap-2 px-2 pt-3">
      {videos.map((v) => (
        <li key={v.id}>
          <Link href={`/video/${v.id}`} className="block text-white no-underline hover:text-white">
            <div className="relative aspect-[3/4] overflow-hidden rounded-[6px] bg-[#1F1F1F]">
              <img src={v.thumbnail} alt={v.caption} loading="lazy" className="h-full w-full scale-[1.6] object-cover" />
              <span className="absolute bottom-1.5 left-2 flex items-center gap-1 text-[12px] font-semibold drop-shadow">
                <PlayIcon size={12} /> {compact(v.views)}
              </span>
            </div>
            <p className="mt-1.5 line-clamp-2 text-[13px] leading-[17px]">{v.caption}</p>
            <p className="mt-1 flex items-center justify-between text-[12px] text-[#8A8A8A]">
              <span className="flex items-center gap-1">
                <Avatar name="Suhas Bhairav" size={16} /> {v.author}
              </span>
              <span className="flex items-center gap-1">
                <FilledIcon path={PATHS.heart} size={12} fill="#8A8A8A" /> {compact(v.likes)}
              </span>
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
