"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { compact, timeAgo } from "@/lib/catalog";
import { useStore, store } from "@/lib/store";
import { FilledIcon, PATHS, HeartOutline } from "../icons";
import { Avatar, Sheet, api, showToast } from "../ui";

export default function CommentsSheet({ open, video, onClose, onCount }) {
  const s = useStore();
  const [sort, setSort] = useState("top");
  const [data, setData] = useState({ key: null, comments: [] });
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const key = `${video.id}|${sort}`;
  const onCountRef = useRef(onCount);
  useEffect(() => {
    onCountRef.current = onCount;
  });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api(`/api/comments?videoId=${encodeURIComponent(video.id)}&sort=${sort}`)
      .then((d) => {
        if (cancelled) return;
        setData({ key, comments: d.comments });
        onCountRef.current(d.total);
      })
      .catch(() => !cancelled && setData({ key, comments: [], error: true }));
    return () => {
      cancelled = true;
    };
  }, [open, key, video.id, sort]);

  const loading = data.key !== key;

  const submit = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || posting) return;
    setPosting(true);
    try {
      const c = await api("/api/comments", { method: "POST", body: { videoId: video.id, text: t, name: s.profile.name } });
      setData((d) => ({ ...d, comments: [c, ...d.comments] }));
      onCount(data.comments.length + 1);
      setText("");
    } catch {
      showToast("Couldn't post comment. Try again.");
    } finally {
      setPosting(false);
    }
  };

  const toggleCommentLike = (c) => {
    const liked = store.toggleIn("likedComments", c.id);
    setData((d) => ({ ...d, comments: d.comments.map((x) => (x.id === c.id ? { ...x, likes: Math.max(0, x.likes + (liked ? 1 : -1)) } : x)) }));
    api("/api/comments", { method: "PATCH", body: { videoId: video.id, id: c.id, liked } }).catch(() => {});
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${compact(loading ? video.comments : data.comments.length)} comments`}
      footer={
        <form onSubmit={submit} className="flex shrink-0 items-center gap-2 border-t border-[#1F1F1F] px-3 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))]">
          <Avatar name={s.profile.name} size={32} />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add comment..."
            maxLength={300}
            aria-label="Add comment"
            className="h-10 min-w-0 flex-1 rounded-full bg-[#2A2A2A] px-4 text-[14px] text-white outline-none placeholder:text-[#8A8A8A] focus:ring-1 focus:ring-white/30"
          />
          <button
            type="submit"
            disabled={!text.trim() || posting}
            className="h-10 rounded-full px-3 text-[14px] font-bold text-[#FE2C55] disabled:text-[#6B6B6B]"
          >
            Post
          </button>
        </form>
      }
    >
      <div className="flex gap-2 px-4 pt-3">
        {["top", "new"].map((k) => (
          <button
            key={k}
            onClick={() => setSort(k)}
            className={`rounded-full px-3 py-1 text-[12px] font-semibold ${sort === k ? "bg-white text-black" : "bg-[#2A2A2A] text-white/80"}`}
          >
            {k === "top" ? "Top" : "Newest"}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="grid h-40 place-items-center">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#FE2C55]" />
        </div>
      ) : data.comments.length === 0 ? (
        <p className="px-6 py-16 text-center text-[14px] text-[#8A8A8A]">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="px-4 py-2">
          {data.comments.map((c) => {
            const liked = s.likedComments.includes(c.id);
            return (
              <li key={c.id} className="flex gap-3 py-3">
                {c.author === "you" ? (
                  <Avatar name={c.name} size={36} />
                ) : (
                  <Link href={`/u/${c.author}`} aria-label={c.name}>
                    <Avatar src={c.avatar} name={c.name} size={36} />
                  </Link>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-[#8A8A8A]">
                    {c.name}
                    {c.mine && <span className="ml-1.5 rounded bg-[#FE2C55]/20 px-1 text-[10px] text-[#FE2C55]">You</span>}
                  </p>
                  <p className="mt-0.5 break-words text-[14px] leading-5">{c.text}</p>
                  <p className="mt-1 flex gap-4 text-[12px] text-[#8A8A8A]">
                    <span>{timeAgo(c.createdAt)}</span>
                    <button onClick={() => setText(`@${c.name} `)} className="font-semibold hover:text-white">
                      Reply
                    </button>
                  </p>
                </div>
                <button onClick={() => toggleCommentLike(c)} aria-label="Like comment" aria-pressed={liked} className="flex w-8 flex-col items-center gap-0.5 pt-1 text-[11px] text-[#8A8A8A]">
                  {liked ? <FilledIcon path={PATHS.heart} size={18} fill="#FE2C55" /> : <HeartOutline size={18} />}
                  {compact(c.likes)}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
