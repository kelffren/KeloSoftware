"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { timeAgo } from "@/lib/catalog";
import { useStore, store } from "@/lib/store";
import { BackIcon, FilledIcon, PATHS, AtIcon, BellIcon, FriendsIcon, MessageIcon, SendIcon } from "./icons";
import { Avatar, PageHeader, StatusSpacer, api } from "./ui";
import { FollowButton } from "./Suggested";

let inboxCache = null;
function useInbox() {
  const [data, setData] = useState(inboxCache);
  useEffect(() => {
    if (inboxCache) return;
    let c = false;
    api("/api/inbox")
      .then((d) => {
        inboxCache = d;
        if (!c) setData(d);
      })
      .catch(() => !c && setData({ activity: [], threads: [] }));
    return () => {
      c = true;
    };
  }, []);
  return data;
}

function mergedMessages(thread, extras) {
  return [...thread.messages, ...(extras[thread.id] || [])];
}

const FILTERS = [
  ["all", "All activity"],
  ["like", "Likes"],
  ["comment", "Comments"],
  ["follow", "Followers"],
  ["mention", "Mentions"],
];

export default function Inbox() {
  const sp = useSearchParams();
  const router = useRouter();
  const tab = sp.get("tab") === "messages" ? "messages" : "activity";
  const filter = FILTERS.some(([k]) => k === sp.get("filter")) ? sp.get("filter") : "all";
  const data = useInbox();
  const s = useStore();

  const own = s.posts.map((p) => ({
    id: `own-${p.id}`,
    type: "system",
    text: `Your video "${p.caption || "Untitled"}" is ready.`,
    poster: p.poster,
    createdAt: p.createdAt,
  }));
  const activity = data ? [...own, ...data.activity].filter((a) => filter === "all" || a.type === filter).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) : null;

  const setTab = (t) => router.replace(t === "messages" ? "/inbox?tab=messages" : "/inbox", { scroll: false });

  return (
    <div className="absolute inset-0 bottom-16 flex flex-col bg-black">
      <StatusSpacer />
      <PageHeader title="Inbox" />
      <div className="flex shrink-0 border-b border-[#1F1F1F]">
        {[
          ["activity", "Activity"],
          ["messages", "Messages"],
        ].map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex-1 py-2.5 text-[14px] font-semibold ${tab === k ? "border-b-2 border-white" : "text-[#8A8A8A]"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!data ? (
          <div className="grid h-40 place-items-center">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#FE2C55]" />
          </div>
        ) : tab === "activity" ? (
          <>
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3">
              {FILTERS.map(([k, label]) => (
                <Link
                  key={k}
                  href={k === "all" ? "/inbox" : `/inbox?filter=${k}`}
                  replace
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold no-underline ${filter === k ? "bg-white text-black hover:text-black" : "bg-[#1F1F1F] text-white"}`}
                >
                  {label}
                </Link>
              ))}
            </div>
            <ul className="px-4">
              {activity.map((a) => (
                <ActivityRow key={a.id} a={a} />
              ))}
              {!activity.length && <li className="py-12 text-center text-[14px] text-[#8A8A8A]">Nothing here yet</li>}
            </ul>
          </>
        ) : (
          <ul>
            {data.threads.map((t) => {
              const msgs = mergedMessages(t, s.threadExtras);
              const last = msgs[msgs.length - 1];
              const unread = ["priya", "leo"].includes(t.id) && !s.readThreads.includes(t.id);
              return (
                <li key={t.id}>
                  <Link href={`/inbox/${t.id}`} className="flex items-center gap-3 px-4 py-3 text-white no-underline hover:bg-[#121212] hover:text-white">
                    <Avatar src={t.user.avatar} name={t.user.name} size={52} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">{t.user.name}</span>
                      <span className={`block truncate text-[13px] ${unread ? "font-semibold text-white" : "text-[#8A8A8A]"}`}>
                        {last.from === "me" ? "You: " : ""}
                        {last.videoId ? "Shared a video" : last.text} · {timeAgo(last.at)}
                      </span>
                    </span>
                    {unread && <span className="h-2.5 w-2.5 rounded-full bg-[#FE2C55]" aria-label="Unread" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function ActivityRow({ a }) {
  const icon = {
    like: <FilledIcon path={PATHS.heart} size={12} fill="#fff" />,
    comment: <MessageIcon size={12} />,
    follow: <FriendsIcon size={12} />,
    mention: <AtIcon size={12} />,
    system: <BellIcon size={12} />,
  }[a.type];
  const color = { like: "#FE2C55", comment: "#25F4EE", follow: "#B98CFF", mention: "#FACE15", system: "#6B6B6B" }[a.type];
  const verb = {
    like: "liked your comment.",
    comment: "replied to your comment:",
    follow: "started following you.",
    mention: "mentioned you in a comment:",
  }[a.type];
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="relative">
        {a.actor ? (
          <Link href={`/u/${a.actor.handle}`} aria-label={a.actor.name}>
            <Avatar src={a.actor.avatar} name={a.actor.name} size={48} />
          </Link>
        ) : (
          <Avatar name="Loop" size={48} />
        )}
        <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full border-2 border-black text-black" style={{ background: color }}>
          {icon}
        </span>
      </span>
      <p className="min-w-0 flex-1 text-[14px] leading-5">
        {a.actor && <span className="font-semibold">{a.actor.name} </span>}
        <span className="text-white/90">{a.type === "system" ? a.text : verb}</span>
        {a.text && a.type !== "system" && <span className="text-white/90"> {a.text}</span>}
        <span className="text-[#8A8A8A]"> {timeAgo(a.createdAt)}</span>
      </p>
      {a.type === "follow" ? (
        <FollowButton handle={a.actor.handle} small />
      ) : a.video ? (
        <Link href={`/video/${a.video.id}`} aria-label="Open video" className="h-14 w-11 shrink-0 overflow-hidden rounded bg-[#1F1F1F]">
          <img src={a.video.thumbnail} alt="" className="h-full w-full scale-150 object-cover" />
        </Link>
      ) : a.poster ? (
        <Link href="/profile?tab=posts" className="h-14 w-11 shrink-0 overflow-hidden rounded bg-[#1F1F1F]">
          <img src={a.poster} alt="" className="h-full w-full object-cover" />
        </Link>
      ) : null}
    </li>
  );
}

export function Thread({ id }) {
  const data = useInbox();
  const s = useStore();
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef(null);
  const thread = data?.threads.find((t) => t.id === id);
  const msgs = thread ? mergedMessages(thread, s.threadExtras) : [];

  useEffect(() => {
    if (thread && !store.get().readThreads.includes(id)) store.set((st) => ({ readThreads: [...st.readThreads, id] }));
  }, [thread, id]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs.length, typing]);

  const append = (m) => store.set((st) => ({ threadExtras: { ...st.threadExtras, [id]: [...(st.threadExtras[id] || []), m] } }));

  const send = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    const clientId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setText("");
    append({ id: clientId, from: "me", text: t, at: new Date().toISOString() });
    try {
      const r = await api("/api/messages", { method: "POST", body: { threadId: id, text: t, clientId } });
      if (r.reply) {
        setTyping(true);
        setTimeout(() => {
          setTyping(false);
          append({ ...r.reply, at: new Date().toISOString() });
        }, 1500);
      }
    } catch {
      append({ id: `${clientId}-err`, from: "system", text: "Message not delivered. Check your connection.", at: new Date().toISOString() });
    }
  };

  if (data && !thread)
    return (
      <div className="absolute inset-0 grid place-items-center bg-black text-[14px] text-[#8A8A8A]">
        <div className="text-center">
          Conversation not found.{" "}
          <Link href="/inbox?tab=messages" className="text-[#FE2C55]">
            Back to messages
          </Link>
        </div>
      </div>
    );

  return (
    <div className="absolute inset-0 flex flex-col bg-black">
      <StatusSpacer />
      <PageHeader
        title={thread ? thread.user.name : ""}
        left={
          <Link href="/inbox?tab=messages" aria-label="Back" className="grid h-11 w-11 place-items-center text-white">
            <BackIcon size={22} />
          </Link>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {thread && (
          <div className="mb-6 flex flex-col items-center gap-1 text-center">
            <Avatar src={thread.user.avatar} name={thread.user.name} size={72} />
            <p className="mt-1 text-[16px] font-semibold">{thread.user.name}</p>
            <Link href={`/u/${thread.user.handle}`} className="text-[13px] text-[#8A8A8A]">
              @{thread.user.handle}
            </Link>
          </div>
        )}
        <ul className="flex flex-col gap-1.5">
          {msgs.map((m) =>
            m.from === "system" ? (
              <li key={m.id} className="py-1 text-center text-[12px] text-[#FE2C55]">{m.text}</li>
            ) : (
              <li key={m.id} className={`flex items-end gap-2 ${m.from === "me" ? "justify-end" : ""}`}>
                {m.from !== "me" && <Avatar src={thread.user.avatar} name={thread.user.name} size={28} />}
                {m.videoId ? (
                  <Link href={`/video/${m.videoId}`} className="block w-36 overflow-hidden rounded-2xl bg-[#2A2A2A] text-white no-underline">
                    <img src={`https://i.ytimg.com/vi/${m.videoId}/hqdefault.jpg`} alt="Shared video" className="aspect-[3/4] w-full scale-[1.6] object-cover" />
                    <span className="block px-2.5 py-1.5 text-[12px] font-semibold">Shared a video</span>
                  </Link>
                ) : (
                  <p className={`max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[15px] leading-5 ${m.from === "me" ? "rounded-br-md bg-[#FE2C55]" : "rounded-bl-md bg-[#2A2A2A]"}`}>{m.text}</p>
                )}
              </li>
            )
          )}
          {typing && (
            <li className="flex items-end gap-2">
              <Avatar src={thread.user.avatar} name={thread.user.name} size={28} />
              <span className="flex gap-1 rounded-2xl rounded-bl-md bg-[#2A2A2A] px-3.5 py-3" aria-label="Typing">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/70" style={{ animationDelay: `${i * 120}ms` }} />
                ))}
              </span>
            </li>
          )}
          <li ref={endRef} />
        </ul>
      </div>
      <form onSubmit={send} className="flex shrink-0 items-center gap-2 border-t border-[#1F1F1F] px-3 py-2.5 pb-4">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Send a message..."
          aria-label="Message"
          className="h-10 min-w-0 flex-1 rounded-full bg-[#1F1F1F] px-4 text-[15px] text-white outline-none placeholder:text-[#8A8A8A]"
        />
        <button type="submit" disabled={!text.trim()} aria-label="Send" className="grid h-10 w-10 place-items-center rounded-full bg-[#FE2C55] disabled:bg-[#2A2A2A] disabled:text-[#6B6B6B]">
          <SendIcon size={18} />
        </button>
      </form>
    </div>
  );
}
