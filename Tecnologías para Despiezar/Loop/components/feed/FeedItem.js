"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { memo, useEffect, useRef, useState } from "react";
import { compact, timeAgo } from "@/lib/catalog";
import { FilledIcon, PATHS, NoteIcon, PlusIcon, CheckIcon, PlayIcon, ExternalIcon } from "../icons";
import { Avatar } from "../ui";

function ytCommand(iframe, func, args = []) {
  try {
    iframe?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
  } catch {
    /* cross-origin frame not ready */
  }
}

function ActivePlayer({ item, muted, onDoubleTap, onPausedChange }) {
  const iframeRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [paused, setPaused] = useState(false);
  const tapTimer = useRef(null);
  const lastTap = useRef(0);

  useEffect(() => {
    if (!loaded) return;
    ytCommand(iframeRef.current, muted ? "mute" : "unMute");
    if (!muted) ytCommand(iframeRef.current, "setVolume", [100]);
  }, [muted, loaded]);

  useEffect(() => {
    onPausedChange(false);
    return () => clearTimeout(tapTimer.current);
  }, [onPausedChange]);

  const onPointerUp = (e) => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      clearTimeout(tapTimer.current);
      lastTap.current = 0;
      onDoubleTap(e);
      return;
    }
    lastTap.current = now;
    tapTimer.current = setTimeout(() => {
      const next = !paused;
      ytCommand(iframeRef.current, next ? "pauseVideo" : "playVideo");
      setPaused(next);
      onPausedChange(next);
    }, 280);
  };

  const src = `https://www.youtube-nocookie.com/embed/${item.id}?autoplay=1&mute=1&loop=1&playlist=${item.id}&playsinline=1&controls=0&rel=0&modestbranding=1&iv_load_policy=3&cc_load_policy=0&enablejsapi=1`;
  return (
    <>
      <iframe
        ref={iframeRef}
        src={src}
        title={item.caption}
        allow="autoplay; encrypted-media; picture-in-picture"
        onLoad={() => {
          setLoaded(true);
          iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: item.id }), "*");
        }}
        className={`pointer-events-none absolute inset-0 h-full w-full border-0 transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
      />
      <div className="absolute inset-0 z-[1]" onPointerUp={onPointerUp} />
      {paused && (
        <div className="pointer-events-none absolute inset-0 z-[2] grid place-items-center">
          <PlayIcon size={72} className="text-white/70 drop-shadow" />
        </div>
      )}
    </>
  );
}

function FeedItem({ item, index, active, near, muted, liked, saved, following, onLike, onSave, onComments, onShare, onFollow, onView }) {
  const [hearts, setHearts] = useState([]);
  const [paused, setPaused] = useState(false);

  const onViewRef = useRef(onView);
  useEffect(() => {
    onViewRef.current = onView;
  });
  // Count a view after 2s of the item being active (a real client batches these).
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => onViewRef.current(), 2000);
    return () => clearTimeout(t);
  }, [active]);

  const onDoubleTap = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now();
    const heart = { id, x: e.clientX - rect.left, y: e.clientY - rect.top, r: Math.round(Math.random() * 30 - 15) };
    setHearts((h) => [...h, heart]);
    setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 900);
    onLike(item, true);
  };

  return (
    <section
      data-index={index}
      aria-label={item.caption}
      className="relative h-full w-full snap-start snap-always overflow-hidden bg-[#1F1F1F]"
    >
      {/* Thumbnail first: blurred backdrop + center-cropped frame. */}
      <img src={item.thumbnail} alt="" aria-hidden="true" loading={near ? "eager" : "lazy"} className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl" />
      <img src={item.thumbnail} alt={item.caption} loading={near ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" />

      {active ? (
        <ActivePlayer item={item} muted={muted} onDoubleTap={onDoubleTap} onPausedChange={setPaused} />
      ) : (
        <div className="absolute inset-0 z-[1]" onDoubleClick={onDoubleTap} />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-56 bg-gradient-to-t from-black/60 to-transparent" />

      {hearts.map((h) => (
        <span key={h.id} className="pointer-events-none absolute z-[3]" style={{ left: h.x - 48, top: h.y - 48, ["--r"]: `${h.r}deg` }}>
          <FilledIcon path={PATHS.heart} size={96} fill="#FE2C55" className="animate-[pop_.9s_ease-out_forwards] drop-shadow-lg" />
        </span>
      ))}

      {/* Right action rail (design: right 8px, bottom 140px of the 844 frame). */}
      <div className="absolute right-2 bottom-[76px] z-[4] flex flex-col items-center gap-[18px]">
        <div className="relative h-14 w-12">
          <Link href={`/u/${item.author}`} aria-label={`@${item.author} profile`}>
            <Avatar name={item.authorName} size={48} ring />
          </Link>
          <button
            onClick={onFollow}
            aria-label={following ? "Unfollow" : "Follow"}
            aria-pressed={following}
            className={`absolute bottom-0 left-[14px] grid h-5 w-5 place-items-center rounded-full transition ${following ? "bg-white text-[#FE2C55]" : "bg-[#FE2C55] text-white"}`}
          >
            {following ? <CheckIcon size={12} /> : <PlusIcon size={12} />}
          </button>
        </div>
        <RailButton label="Like" pressed={liked} onClick={() => onLike(item)} count={compact(item.likes)}>
          <FilledIcon path={PATHS.heart} fill={liked ? "#FE2C55" : "#FFFFFF"} className={liked ? "animate-[beat_.35s_ease]" : ""} />
        </RailButton>
        <RailButton label="Comments" onClick={onComments} count={compact(item.comments)}>
          <FilledIcon path={PATHS.comment} />
        </RailButton>
        <RailButton label="Save" pressed={saved} onClick={() => onSave(item)} count={compact(item.saves)}>
          <FilledIcon path={PATHS.save} fill={saved ? "#FACE15" : "#FFFFFF"} />
        </RailButton>
        <RailButton label="Share" onClick={onShare} count={compact(item.shares)}>
          <FilledIcon path={PATHS.share} />
        </RailButton>
        <Link
          href={`/search?q=${encodeURIComponent(item.author)}`}
          aria-label={`Sound: ${item.sound}`}
          className={`grid h-11 w-11 place-items-center rounded-full border-[8px] border-[#161616] bg-[#333333] ${active && !paused ? "animate-[spin_5s_linear_infinite]" : ""}`}
        >
          <Avatar name={item.authorName} size={22} />
        </Link>
      </div>

      {/* Caption block (design: left 12, right 80, bottom 80). */}
      <div className="absolute left-3 right-20 bottom-4 z-[4] flex flex-col gap-1.5">
        <Link href={`/u/${item.author}`} className="w-fit text-[16px] font-bold text-white no-underline hover:text-[#25F4EE]">
          @{item.author} <span className="text-[12px] font-normal text-white/70">· {timeAgo(item.published)}</span>
        </Link>
        <p className="line-clamp-3 text-[14px] leading-[19px]">
          {item.caption}{" "}
          {item.hashtags.map((t) => (
            <Link key={t} href={`/search?q=${encodeURIComponent("#" + t)}`} className="font-semibold text-white no-underline hover:text-[#25F4EE]">
              #{t}{" "}
            </Link>
          ))}
        </p>
        <div className="flex items-center gap-1.5 overflow-hidden text-[13px]">
          <NoteIcon />
          <span className="marquee whitespace-nowrap">
            <span className={active ? "animate-[marquee_8s_linear_infinite]" : ""}>{item.sound}&nbsp;&nbsp;&nbsp;&nbsp;{item.sound}</span>
          </span>
        </div>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-0.5 flex w-fit items-center gap-1.5 rounded-[4px] bg-white/15 px-2 py-1 text-[12px] font-semibold text-white no-underline backdrop-blur hover:bg-white/25 hover:text-white"
        >
          <ExternalIcon size={13} /> Watch on YouTube
        </a>
      </div>
    </section>
  );
}

function RailButton({ label, onClick, count, pressed, children }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className="flex flex-col items-center gap-1 text-[12px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,.4)] active:scale-90 transition-transform"
    >
      {children}
      {count}
    </button>
  );
}

export default memo(FeedItem);
