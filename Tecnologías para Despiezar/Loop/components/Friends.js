"use client";
import Link from "next/link";
import { findUser, SHORTS } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { SearchIcon, ChevronRight } from "./icons";
import { Avatar, PageHeader, StatusSpacer } from "./ui";
import { SuggestedList, FollowButton } from "./Suggested";

export default function Friends() {
  const { following } = useStore();
  const followed = following.map(findUser).filter(Boolean);
  return (
    <div className="absolute inset-0 bottom-16 flex flex-col bg-black">
      <StatusSpacer />
      <PageHeader
        title="Friends"
        right={
          <Link href="/search" aria-label="Find friends" className="grid h-11 w-11 place-items-center text-white">
            <SearchIcon size={22} />
          </Link>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        {followed.length > 0 && (
          <section className="pt-4">
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Following · {followed.length}</h2>
            <ul className="mt-2 flex gap-4 overflow-x-auto pb-2">
              {followed.map((u) => (
                <li key={u.handle}>
                  <Link href={`/u/${u.handle}`} className="flex w-16 flex-col items-center gap-1.5 text-[12px] text-white no-underline">
                    <span className="rounded-full p-[2px] bg-gradient-to-tr from-[#25F4EE] to-[#FE2C55]">
                      <Avatar src={u.avatar} name={u.name} size={56} className="border-2 border-black" />
                    </span>
                    <span className="w-full truncate text-center">{u.name.split(" ")[0]}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {following.includes("suhasbhairav") && (
              <Link href="/?tab=following" className="mt-2 flex items-center gap-3 rounded-xl bg-[#1F1F1F] p-3 text-white no-underline hover:text-white">
                <Avatar name="Suhas Bhairav" size={40} />
                <span className="min-w-0 flex-1 text-[14px]">
                  <span className="font-semibold">Suhas Bhairav</span> has {SHORTS.length} shorts in your Following feed
                </span>
                <ChevronRight size={18} />
              </Link>
            )}
          </section>
        )}
        <section className="pt-5">
          <h2 className="text-[16px] font-bold">Suggested accounts</h2>
          <p className="mt-1 text-[13px] text-[#8A8A8A]">People and creators you might know</p>
          <div className="mt-1">
            <SuggestedList />
          </div>
        </section>
        {followed.length === 0 && (
          <div className="mt-6 rounded-xl border border-[#1F1F1F] p-4 text-center">
            <p className="text-[15px] font-semibold">Find your friends</p>
            <p className="mt-1 text-[13px] text-[#8A8A8A]">Follow accounts and their posts show up in your Following tab.</p>
            <div className="mt-3 flex justify-center">
              <FollowButton handle="suhasbhairav" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
