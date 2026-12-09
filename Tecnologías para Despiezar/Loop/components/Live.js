"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { compact, LIVE_VIDEO, OWNER } from "@/lib/catalog";
import { useStore, store } from "@/lib/store";
import { CloseIcon, EyeIcon, GiftIcon, FilledIcon, PATHS, ExternalIcon, FlowerIcon, SparkIcon, BulbIcon, RocketIcon, SendIcon } from "./icons";
import { Avatar, Sheet, showToast } from "./ui";
import { FollowButton } from "./Suggested";

const GIFTS = [
  { name: "Rose", cost: 1, Icon: FlowerIcon, color: "#FE2C55" },
  { name: "Spark", cost: 5, Icon: SparkIcon, color: "#FACE15" },
  { name: "Lightbulb", cost: 20, Icon: BulbIcon, color: "#25F4EE" },
  { name: "Rocket", cost: 99, Icon: RocketIcon, color: "#B98CFF" },
];
const giftMeta = (name) => GIFTS.find((g) => g.name === name) || GIFTS[0];

export default function Live() {
  const s = useStore();
  const [chat, setChat] = useState([]);
  const [viewers, setViewers] = useState(null);
  const [gifts, setGifts] = useState([]);
  const [hearts, setHearts] = useState([]);
  const [likes, setLikes] = useState(0);
  const [text, setText] = useState("");
  const [tray, setTray] = useState(false);
  const [status, setStatus] = useState("connecting");
  const chatEnd = useRef(null);

  const pushGift = (g) => {
    const id = `${Date.now()}-${Math.random()}`;
    setGifts((x) => [...x.slice(-2), { ...g, id }]);
    setTimeout(() => setGifts((x) => x.filter((y) => y.id !== id)), 3200);
  };

  useEffect(() => {
    // Server-Sent Events: the browser reconnects automatically and sends Last-Event-ID.
    const es = new EventSource("/api/live");
    es.onopen = () => setStatus("live");
    es.onerror = () => setStatus("reconnecting");
    es.addEventListener("chat", (e) => {
      const m = JSON.parse(e.data);
      setChat((c) => [...c.slice(-30), { ...m, id: e.lastEventId }]);
    });
    es.addEventListener("gift", (e) => {
      const g = JSON.parse(e.data);
      setChat((c) => [...c.slice(-30), { user: g.user, avatar: g.avatar, text: `sent a ${g.gift}`, gift: g.gift, id: e.lastEventId }]);
      pushGift(g);
    });
    es.addEventListener("viewers", (e) => setViewers(JSON.parse(e.data).count));
    return () => es.close();
  }, []);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ block: "end" });
  }, [chat]);

  const tapLike = () => {
    const id = Date.now() + Math.random();
    setLikes((l) => l + 1);
    setHearts((h) => [...h.slice(-12), { id, dx: Math.round(Math.random() * 60 - 30) }]);
    setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 1600);
  };

  const send = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setChat((c) => [...c.slice(-30), { user: s.profile.name, text: t, id: `me-${Date.now()}`, me: true }]);
    setText("");
  };

  const sendGift = (g) => {
    if (s.coins < g.cost) {
      showToast("Not enough coins");
      return;
    }
    store.set((st) => ({ coins: st.coins - g.cost }));
    pushGift({ user: s.profile.name, gift: g.name });
    setChat((c) => [...c.slice(-30), { user: s.profile.name, text: `sent a ${g.name}`, gift: g.name, id: `g-${Date.now()}`, me: true }]);
    setTray(false);
  };

  const v = LIVE_VIDEO;
  const src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&controls=0&cc_load_policy=0&iv_load_policy=3&start=240`;

  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <img src={v.thumbnail} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-50 blur-2xl" />
      <div className="absolute inset-x-0 top-[22%] aspect-video">
        <img src={v.thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <iframe src={src} title={v.title} allow="autoplay; encrypted-media" className="pointer-events-none absolute inset-0 h-full w-full border-0" />
      </div>
      <button aria-label="Tap to like" onClick={tapLike} className="absolute inset-0 z-[1] cursor-default" />

      {/* Top bar */}
      <div className="absolute inset-x-0 top-12 z-10 flex items-center gap-2 px-3">
        <div className="flex min-w-0 items-center gap-2 rounded-full bg-black/40 py-1 pl-1 pr-1.5 backdrop-blur">
          <Link href={`/u/${OWNER.handle}`} aria-label="Host profile">
            <Avatar name={OWNER.name} size={34} />
          </Link>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-semibold">{OWNER.name}</p>
            <p className="text-[11px] text-white/70">{compact(1280 + likes)} likes</p>
          </div>
          <FollowButton handle={OWNER.handle} small />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-full bg-black/40 px-2 py-1 text-[12px] font-semibold backdrop-blur">
            <EyeIcon size={14} /> {viewers == null ? "--" : compact(viewers)}
          </span>
          <Link href="/" aria-label="Close live" className="grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur">
            <CloseIcon size={18} />
          </Link>
        </div>
      </div>
      <div className="absolute left-3 top-[100px] z-10 flex items-center gap-2">
        <span className={`rounded-[4px] px-1.5 py-0.5 text-[11px] font-bold ${status === "live" ? "bg-[#FE2C55] animate-[pulse-ring_1.4s_infinite]" : "bg-[#6B6B6B]"}`}>
          {status === "live" ? "LIVE" : status === "connecting" ? "CONNECTING" : "RECONNECTING"}
        </span>
        <span className="rounded-[4px] bg-black/40 px-1.5 py-0.5 text-[11px] text-white/80 backdrop-blur">Simulated: replaying an episode</span>
      </div>

      {/* Gift banners */}
      <div className="pointer-events-none absolute left-3 top-[48%] z-10 flex flex-col gap-2">
        {gifts.map((g) => {
          const meta = giftMeta(g.gift);
          return (
            <div key={g.id} className="flex items-center gap-2 rounded-full bg-gradient-to-r from-black/70 to-transparent py-1 pl-1 pr-6 animate-[slidein_.3s_ease]">
              <Avatar src={g.avatar} name={g.user} size={28} />
              <div className="leading-tight">
                <p className="text-[12px] font-semibold">{g.user}</p>
                <p className="text-[11px] text-white/70">sent {g.gift}</p>
              </div>
              <meta.Icon size={26} style={{ color: meta.color }} />
            </div>
          );
        })}
      </div>

      {/* Floating hearts */}
      <div className="pointer-events-none absolute bottom-24 right-6 z-10">
        {hearts.map((h) => (
          <span key={h.id} className="absolute bottom-0 right-0 animate-[floatup_1.6s_ease-out_forwards]" style={{ ["--dx"]: `${h.dx}px` }}>
            <FilledIcon path={PATHS.heart} size={30} fill="#FE2C55" />
          </span>
        ))}
      </div>

      {/* Chat */}
      <div className="absolute inset-x-0 bottom-[68px] z-10 h-[210px] px-3 [mask-image:linear-gradient(to_bottom,transparent,black_30%)]">
        <ul className="no-scrollbar flex h-full flex-col justify-end overflow-y-auto pr-16">
          {chat.map((m) => (
            <li key={m.id} className="flex items-start gap-2 py-1">
              <Avatar src={m.avatar} name={m.user} size={24} />
              <p className="text-[13px] leading-[18px]">
                <span className={`mr-1.5 font-semibold ${m.me ? "text-[#25F4EE]" : "text-white/60"}`}>{m.user}</span>
                <span className={m.gift ? "text-[#FACE15]" : ""}>{m.text}</span>
              </p>
            </li>
          ))}
          <li ref={chatEnd} />
        </ul>
      </div>

      {/* Composer */}
      <form onSubmit={send} className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-2 px-3 pb-4 pt-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add comment..."
          aria-label="Chat message"
          maxLength={150}
          className="h-10 min-w-0 flex-1 rounded-full bg-black/45 px-4 text-[14px] text-white outline-none backdrop-blur placeholder:text-white/60"
        />
        {text.trim() ? (
          <button type="submit" aria-label="Send" className="grid h-10 w-10 place-items-center rounded-full bg-[#FE2C55]">
            <SendIcon size={18} />
          </button>
        ) : (
          <a href={v.url} target="_blank" rel="noopener noreferrer" aria-label="Watch on YouTube" className="grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur">
            <ExternalIcon size={18} />
          </a>
        )}
        <button type="button" onClick={() => setTray(true)} aria-label="Send a gift" className="grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur">
          <GiftIcon size={20} />
        </button>
        <button type="button" onClick={tapLike} aria-label="Like" className="grid h-10 w-10 place-items-center rounded-full bg-black/45 backdrop-blur">
          <FilledIcon path={PATHS.heart} size={20} fill="#FE2C55" />
        </button>
      </form>

      <Sheet open={tray} onClose={() => setTray(false)} title={`Gifts · ${s.coins} coins`} height="auto">
        <div className="grid grid-cols-4 gap-2 p-4 pb-6">
          {GIFTS.map((g) => (
            <button key={g.name} onClick={() => sendGift(g)} className="flex flex-col items-center gap-1 rounded-xl p-2 text-[12px] hover:bg-[#1F1F1F]">
              <g.Icon size={34} style={{ color: g.color }} />
              <span className="font-semibold">{g.name}</span>
              <span className="text-[11px] text-[#8A8A8A]">{g.cost} coin{g.cost > 1 ? "s" : ""}</span>
            </button>
          ))}
        </div>
        <p className="px-4 pb-5 text-[12px] text-[#8A8A8A]">Demo coins only. Nothing is charged. Balance is stored on this device.</p>
      </Sheet>
    </div>
  );
}
