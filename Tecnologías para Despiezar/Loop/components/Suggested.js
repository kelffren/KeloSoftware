"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { compact } from "@/lib/catalog";
import { useStore, store } from "@/lib/store";
import { Avatar, api, showToast } from "./ui";

export function FollowButton({ handle, small = false }) {
  const { following } = useStore();
  const on = following.includes(handle);
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        const added = store.toggleIn("following", handle);
        showToast(added ? `Following @${handle}` : `Unfollowed @${handle}`);
      }}
      aria-pressed={on}
      className={`shrink-0 rounded-[4px] font-semibold transition ${small ? "h-8 px-4 text-[13px]" : "h-10 px-8 text-[15px]"} ${
        on ? "bg-[#2A2A2A] text-white" : "bg-[#FE2C55] text-white hover:bg-[#e4264c]"
      }`}
    >
      {on ? "Following" : "Follow"}
    </button>
  );
}

export function SuggestedList({ compact: isCompact = false }) {
  const [users, setUsers] = useState(null);
  useEffect(() => {
    let c = false;
    api("/api/users")
      .then((d) => !c && setUsers(d.users))
      .catch(() => !c && setUsers([]));
    return () => {
      c = true;
    };
  }, []);
  if (!users)
    return (
      <div className="grid h-24 place-items-center">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#FE2C55]" />
      </div>
    );
  return (
    <ul className="divide-y divide-[#1F1F1F]">
      {users.slice(0, isCompact ? 5 : undefined).map((u) => (
        <li key={u.handle}>
          <Link href={`/u/${u.handle}`} className="flex items-center gap-3 py-3 text-white no-underline hover:text-white">
            <Avatar src={u.avatar} name={u.name} size={48} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{u.name}</span>
              <span className="block truncate text-[13px] text-[#8A8A8A]">
                @{u.handle} · {compact(u.followers)} followers
              </span>
              {!isCompact && <span className="block truncate text-[12px] text-[#8A8A8A]">{u.reason}</span>}
            </span>
            <FollowButton handle={u.handle} small />
          </Link>
        </li>
      ))}
    </ul>
  );
}
