"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SHORTS, compact, findUser, OWNER } from "@/lib/catalog";
import { useStore, store, sessionMedia } from "@/lib/store";
import { GridIcon, HeartOutline, BookmarkOutline, PlayIcon, CloseIcon, MenuIcon, ExternalIcon, BackIcon, LinkIcon } from "./icons";
import { Avatar, PageHeader, Sheet, StatusSpacer, showToast } from "./ui";
import { FollowButton } from "./Suggested";

const TABS = [
  ["posts", GridIcon, "Posts"],
  ["liked", HeartOutline, "Liked"],
  ["saved", BookmarkOutline, "Favourites"],
];

export default function Profile() {
  const sp = useSearchParams();
  const router = useRouter();
  const tab = TABS.some(([k]) => k === sp.get("tab")) ? sp.get("tab") : "posts";
  const postId = sp.get("post");
  const s = useStore();
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState(false);

  const liked = SHORTS.filter((v) => s.liked.includes(v.id));
  const saved = SHORTS.filter((v) => s.saved.includes(v.id));
  const openPost = s.posts.find((p) => p.id === postId);

  const setParam = (k, v) => {
    const p = new URLSearchParams(sp.toString());
    if (v == null) p.delete(k);
    else p.set(k, v);
    router.replace(`/profile${p.size ? `?${p}` : ""}`, { scroll: false });
  };

  return (
    <div className="absolute inset-0 bg-black">
      <div className="absolute inset-0 bottom-16 flex flex-col">
        <StatusSpacer />
        <PageHeader
          title={s.profile.name}
          right={
            <button onClick={() => setMenu(true)} aria-label="Settings" className="grid h-11 w-11 place-items-center">
              <MenuIcon size={22} />
            </button>
          }
        />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col items-center px-6 pt-5 text-center">
            <Avatar name={s.profile.name} size={96} />
            <p className="mt-3 text-[17px] font-semibold">@{s.profile.handle}</p>
            <div className="mt-4 flex items-center gap-6">
              <Stat value={s.following.length} label="Following" href="/friends" />
              <Stat value={128} label="Followers" />
              <Stat value={0} label="Likes" />
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={() => setEditing(true)} className="h-10 rounded-[4px] bg-[#2A2A2A] px-6 text-[15px] font-semibold">
                Edit profile
              </button>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${window.location.origin}/profile`);
                    showToast("Profile link copied");
                  } catch {
                    showToast("Couldn't copy link");
                  }
                }}
                className="h-10 rounded-[4px] bg-[#2A2A2A] px-4 text-[15px] font-semibold"
              >
                Share profile
              </button>
            </div>
            <p className="mt-3 text-[14px] text-white/90">{s.profile.bio}</p>
          </div>
          <div className="sticky top-0 z-10 mt-4 flex border-b border-[#1F1F1F] bg-black">
            {TABS.map(([k, Icon, label]) => (
              <button
                key={k}
                onClick={() => setParam("tab", k === "posts" ? null : k)}
                aria-label={label}
                aria-pressed={tab === k}
                className={`flex flex-1 justify-center py-2.5 ${tab === k ? "border-b-2 border-white text-white" : "text-[#8A8A8A]"}`}
              >
                <Icon size={22} />
              </button>
            ))}
          </div>
          {tab === "posts" &&
            (s.posts.length ? (
              <ul className="grid grid-cols-3 gap-[2px]">
                {s.posts.map((p) => (
                  <li key={p.id}>
                    <button onClick={() => setParam("post", p.id)} className="relative block aspect-[3/4] w-full overflow-hidden bg-[#1F1F1F]" aria-label={p.caption || "Your video"}>
                      {p.poster ? <img src={p.poster} alt="" className="h-full w-full object-cover" /> : null}
                      <span className="absolute bottom-1 left-1.5 flex items-center gap-1 text-[12px] font-semibold drop-shadow">
                        <PlayIcon size={12} /> {p.durationSec ? `${p.durationSec}s` : "0"}
                      </span>
                      {!sessionMedia.has(p.id) && <span className="absolute right-1 top-1 rounded bg-black/60 px-1 text-[10px] text-white/80">expired</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="Share your first video" text="Record with your camera or upload a clip." cta={<Link href="/create" className="mt-4 inline-block rounded-[4px] bg-[#FE2C55] px-6 py-2.5 text-[15px] font-semibold text-white no-underline hover:text-white">Create</Link>} />
            ))}
          {tab === "liked" && (liked.length ? <ShortGrid videos={liked} /> : <Empty title="No liked videos yet" text="Videos you like appear here. Double-tap a video to like it." />)}
          {tab === "saved" && (saved.length ? <ShortGrid videos={saved} /> : <Empty title="No favourites yet" text="Tap the bookmark on a video to save it here." />)}
        </div>
      </div>

      {openPost && <PostPlayer post={openPost} onClose={() => setParam("post", null)} onDelete={() => {
        store.set((st) => ({ posts: st.posts.filter((p) => p.id !== openPost.id) }));
        setParam("post", null);
        showToast("Video deleted");
      }} />}

      <EditProfile open={editing} onClose={() => setEditing(false)} profile={s.profile} />
      <Sheet open={menu} onClose={() => setMenu(false)} title="Settings" height="auto">
        <ul className="p-2 pb-5 text-[15px]">
          <li>
            <button
              onClick={() => {
                store.set({ notInterested: [] });
                showToast("Hidden videos restored");
                setMenu(false);
              }}
              className="w-full rounded-lg px-3 py-3 text-left hover:bg-[#1F1F1F]"
            >
              Restore &ldquo;Not interested&rdquo; videos ({s.notInterested.length})
            </button>
          </li>
          <li>
            <button
              onClick={() => {
                store.set({ recentSearches: [] });
                showToast("Search history cleared");
                setMenu(false);
              }}
              className="w-full rounded-lg px-3 py-3 text-left hover:bg-[#1F1F1F]"
            >
              Clear search history
            </button>
          </li>
          <li>
            <button
              onClick={() => {
                if (!window.confirm("Reset all Loop data on this device?")) return;
                try {
                  window.localStorage.removeItem("loop:v1");
                } catch {}
                window.location.replace(new URL("/", window.location.origin));
              }}
              className="w-full rounded-lg px-3 py-3 text-left text-[#FE2C55] hover:bg-[#1F1F1F]"
            >
              Reset demo data on this device
            </button>
          </li>
        </ul>
      </Sheet>
    </div>
  );
}

function Stat({ value, label, href }) {
  const inner = (
    <>
      <span className="block text-[17px] font-bold text-white">{compact(value)}</span>
      <span className="block text-[13px] text-[#8A8A8A]">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className="text-center no-underline">
      {inner}
    </Link>
  ) : (
    <div className="text-center">{inner}</div>
  );
}

function Empty({ title, text, cta }) {
  return (
    <div className="px-10 py-14 text-center">
      <p className="text-[16px] font-semibold">{title}</p>
      <p className="mt-1.5 text-[14px] text-[#8A8A8A]">{text}</p>
      {cta}
    </div>
  );
}

export function ShortGrid({ videos }) {
  return (
    <ul className="grid grid-cols-3 gap-[2px]">
      {videos.map((v) => (
        <li key={v.id}>
          <Link href={`/video/${v.id}`} className="relative block aspect-[3/4] overflow-hidden bg-[#1F1F1F]" aria-label={v.caption}>
            <img src={v.thumbnail} alt="" loading="lazy" className="h-full w-full scale-[1.6] object-cover" />
            <span className="absolute bottom-1 left-1.5 flex items-center gap-1 text-[12px] font-semibold text-white drop-shadow">
              <PlayIcon size={12} /> {compact(v.views)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function PostPlayer({ post, onClose, onDelete }) {
  const url = sessionMedia.get(post.id);
  return (
    <div className="absolute inset-0 z-50 bg-black">
      {url ? (
        <video src={url} autoPlay loop playsInline controls className="absolute inset-0 h-full w-full object-contain" />
      ) : (
        <div className="absolute inset-0">
          {post.poster && <img src={post.poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40 blur-sm" />}
          <div className="absolute inset-0 grid place-items-center px-10 text-center">
            <div>
              <p className="text-[16px] font-semibold">This clip was session-only</p>
              <p className="mt-2 text-[14px] text-white/70">Videos are kept as an object URL in this browser tab and are gone after a reload. A production app would upload them (see README).</p>
            </div>
          </div>
        </div>
      )}
      <div className="absolute inset-x-0 top-12 flex items-center justify-between px-3">
        <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full bg-black/40">
          <CloseIcon size={20} />
        </button>
        <button onClick={onDelete} className="h-9 rounded-full bg-black/40 px-4 text-[13px] font-semibold">Delete</button>
      </div>
      <div className="pointer-events-none absolute inset-x-3 bottom-20 flex flex-col gap-1">
        <p className="text-[16px] font-bold">@you</p>
        <p className="text-[14px]">{post.caption || "No caption"}</p>
        <p className="text-[12px] text-white/60">Posted {new Date(post.createdAt).toLocaleString()}</p>
      </div>
    </div>
  );
}

function EditProfile({ open, onClose, profile }) {
  const [form, setForm] = useState(profile);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setForm(profile);
  }
  return (
    <Sheet open={open} onClose={onClose} title="Edit profile" height="auto">
      <form
        className="flex flex-col gap-3 p-4 pb-6"
        onSubmit={(e) => {
          e.preventDefault();
          const handle = form.handle.toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 24) || "you";
          store.set({ profile: { name: form.name.trim().slice(0, 30) || "You", handle, bio: form.bio.slice(0, 80) } });
          showToast("Profile updated");
          onClose();
        }}
      >
        {[
          ["name", "Name", 30],
          ["handle", "Username", 24],
          ["bio", "Bio", 80],
        ].map(([k, label, max]) => (
          <label key={k} className="block">
            <span className="text-[12px] font-semibold text-[#8A8A8A]">{label}</span>
            <input
              value={form[k]}
              maxLength={max}
              onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))}
              className="mt-1 h-11 w-full rounded-[6px] bg-[#1F1F1F] px-3 text-[15px] text-white outline-none focus:ring-1 focus:ring-white/30"
            />
          </label>
        ))}
        <button type="submit" className="mt-2 h-11 rounded-[4px] bg-[#FE2C55] text-[15px] font-semibold">
          Save
        </button>
      </form>
    </Sheet>
  );
}

export function CreatorProfile({ handle }) {
  const user = findUser(handle);
  const s = useStore();
  if (!user)
    return (
      <div className="absolute inset-0 bottom-16 grid place-items-center bg-black text-[14px] text-[#8A8A8A]">
        Account not found
      </div>
    );
  const isOwner = handle === OWNER.handle;
  const videos = isOwner ? SHORTS : [];
  const likes = videos.reduce((a, v) => a + v.likes, 0) + (isOwner ? s.liked.length : 0);
  const followers = user.followers + (s.following.includes(handle) ? 1 : 0);
  return (
    <div className="absolute inset-0 bottom-16 flex flex-col bg-black">
      <StatusSpacer />
      <PageHeader
        title={user.name}
        left={
          <Link href="/" aria-label="Back" className="grid h-11 w-11 place-items-center text-white">
            <BackIcon size={22} />
          </Link>
        }
        right={
          <button
            aria-label="Copy profile link"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                showToast("Profile link copied");
              } catch {
                showToast("Couldn't copy link");
              }
            }}
            className="grid h-11 w-11 place-items-center"
          >
            <LinkIcon size={20} />
          </button>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col items-center px-6 pt-5 text-center">
          <Avatar src={user.avatar} name={user.name} size={96} />
          <p className="mt-3 text-[17px] font-semibold">@{user.handle}</p>
          <div className="mt-4 flex items-center gap-6">
            <Stat value={isOwner ? 12 : 40 + (followers % 300)} label="Following" />
            <Stat value={followers} label="Followers" />
            <Stat value={likes} label="Likes" />
          </div>
          <div className="mt-4 flex gap-2">
            <FollowButton handle={user.handle} />
            {isOwner ? (
              <a href={OWNER.youtube} target="_blank" rel="noopener noreferrer" className="flex h-10 items-center gap-1.5 rounded-[4px] bg-[#2A2A2A] px-4 text-[15px] font-semibold text-white no-underline hover:text-white">
                <ExternalIcon size={16} /> YouTube
              </a>
            ) : ["priya", "leo", "hana", "marco"].includes(handle.split(".")[0]) && (
              <Link href={`/inbox/${handle.split(".")[0]}`} className="flex h-10 items-center rounded-[4px] bg-[#2A2A2A] px-5 text-[15px] font-semibold text-white no-underline hover:text-white">
                Message
              </Link>
            )}
          </div>
          <p className="mt-3 text-[14px] text-white/90">{user.bio}</p>
          {isOwner && <p className="mt-1 text-[13px] text-[#8A8A8A]">Host of {OWNER.show}</p>}
        </div>
        <div className="mt-4 flex border-b border-[#1F1F1F]">
          <span className="flex flex-1 justify-center border-b-2 border-white py-2.5">
            <GridIcon size={22} />
          </span>
        </div>
        {videos.length ? <ShortGrid videos={videos} /> : <Empty title="No videos yet" text={`@${user.handle} hasn't posted any videos.`} />}
      </div>
    </div>
  );
}
