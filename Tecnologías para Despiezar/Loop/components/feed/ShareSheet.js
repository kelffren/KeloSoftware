"use client";
import { DEMO_USERS } from "@/lib/catalog";
import { store } from "@/lib/store";
import { LinkIcon, SendIcon, ExternalIcon, BanIcon, FilledIcon, PATHS } from "../icons";
import { Avatar, Sheet, showToast } from "../ui";

const FRIENDS = DEMO_USERS.filter((u) => ["priya.codes", "leo.builds", "hana.designs", "marco.ops"].includes(u.handle));
const THREAD_ID = { "priya.codes": "priya", "leo.builds": "leo", "hana.designs": "hana", "marco.ops": "marco" };

export default function ShareSheet({ open, video, onClose, onShared, onNotInterested }) {
  const link = typeof window !== "undefined" ? `${window.location.origin}/video/${video.id}` : `/video/${video.id}`;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      showToast("Link copied");
    } catch {
      window.prompt("Copy this link", link);
    }
    onShared();
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: video.caption, text: `${video.caption} on Loop`, url: link });
      onShared();
    } catch {
      /* user cancelled */
    }
  };

  const sendTo = (u) => {
    const id = THREAD_ID[u.handle];
    store.set((s) => ({
      threadExtras: {
        ...s.threadExtras,
        [id]: [...(s.threadExtras[id] || []), { id: `share-${Date.now()}`, from: "me", text: link, videoId: video.id, at: new Date().toISOString() }],
      },
    }));
    showToast(`Sent to ${u.name}`);
    onShared();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Share to" height="auto">
      <div className="px-4 pb-6 pt-4">
        <p className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Send to</p>
        <div className="flex gap-4 overflow-x-auto pb-2">
          {FRIENDS.map((u) => (
            <button key={u.handle} onClick={() => sendTo(u)} className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-[12px] text-white/90">
              <Avatar src={u.avatar} name={u.name} size={52} />
              {u.name}
            </button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-3 border-t border-[#1F1F1F] pt-4">
          <ShareAction label="Copy link" onClick={copy} bg="#25F4EE" fg="#000">
            <LinkIcon size={22} />
          </ShareAction>
          <ShareAction label={canShare ? "Share..." : "Share (n/a)"} onClick={canShare ? nativeShare : copy} bg="#FE2C55">
            <SendIcon size={22} />
          </ShareAction>
          <ShareAction
            label="YouTube"
            onClick={() => {
              window.open(video.url, "_blank", "noopener,noreferrer");
            }}
            bg="#2A2A2A"
          >
            <ExternalIcon size={22} />
          </ShareAction>
          <ShareAction label="Not interested" onClick={onNotInterested} bg="#2A2A2A">
            <BanIcon size={22} />
          </ShareAction>
        </div>
        <p className="mt-4 flex items-center gap-2 rounded-lg bg-[#1F1F1F] px-3 py-2 text-[12px] text-[#8A8A8A]">
          <FilledIcon path={PATHS.share} size={14} fill="#8A8A8A" />
          <span className="truncate">{link}</span>
        </p>
      </div>
    </Sheet>
  );
}

function ShareAction({ label, onClick, bg, fg = "#fff", children }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5 text-[11px] text-white/85">
      <span className="grid h-12 w-12 place-items-center rounded-full" style={{ background: bg, color: fg }}>
        {children}
      </span>
      {label}
    </button>
  );
}
