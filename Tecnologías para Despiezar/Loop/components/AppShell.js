"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, FriendsIcon, InboxIcon, ProfileIcon } from "./icons";
import { Toaster } from "./ui";
import { useStore } from "@/lib/store";

const HIDE_NAV = [/^\/live/, /^\/create/, /^\/inbox\/.+/];

export default function AppShell({ children }) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#0E0E10] sm:py-6">
      <aside className="mr-16 hidden w-64 text-[#8A8A8A] lg:block">
        <p className="text-[28px] font-bold tracking-tight text-white">
          Loop<span className="text-[#FE2C55]">.</span>
        </p>
        <p className="mt-2 text-[14px] leading-6">
          A short-video app demo. Shorts by Suhas Bhairav, played from YouTube.
        </p>
        <ul className="mt-6 space-y-2 text-[13px]">
          <li><Kbd>↑</Kbd> <Kbd>↓</Kbd> previous / next video</li>
          <li><Kbd>M</Kbd> mute or unmute</li>
          <li><Kbd>L</Kbd> like · <Kbd>C</Kbd> comments</li>
          <li>Double-tap the video to like</li>
        </ul>
      </aside>
      <div
        id="phone"
        className="relative isolate h-dvh w-full max-w-[390px] overflow-hidden bg-black text-white sm:h-[844px] sm:rounded-[36px] sm:shadow-[0_0_0_10px_#1b1b1d,0_30px_80px_rgba(0,0,0,.6)]"
      >
        <StatusBar />
        <main className="absolute inset-0">{children}</main>
        <BottomNav />
        <Toaster />
      </div>
    </div>
  );
}

function Kbd({ children }) {
  return <kbd className="mr-1 inline-grid h-6 min-w-6 place-items-center rounded border border-[#333] px-1.5 text-[12px] text-white">{children}</kbd>;
}

function StatusBar() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex h-11 items-center justify-between px-7 text-[15px] font-semibold text-white">
      <span>9:41</span>
      <span className="flex items-center gap-1.5" aria-hidden="true">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="#fff"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 4.5a9.5 9.5 0 0113 0M4 7.2a6 6 0 018 0" /><circle cx="8" cy="10" r="1" fill="#fff" /></svg>
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x=".5" y=".5" width="22" height="11" rx="3" stroke="#fff" opacity=".5" /><rect x="2" y="2" width="17" height="8" rx="2" fill="#fff" /><rect x="24" y="4" width="1.5" height="4" rx=".75" fill="#fff" opacity=".5" /></svg>
      </span>
    </div>
  );
}

function BottomNav() {
  const pathname = usePathname() || "/";
  const { readThreads } = useStore();
  if (HIDE_NAV.some((re) => re.test(pathname))) return null;
  const isHome = pathname === "/" || pathname.startsWith("/video");
  const unread = ["priya", "leo"].filter((t) => !readThreads.includes(t)).length;
  const item = (href, label, Icon, active, badge) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative flex flex-col items-center gap-0.5 text-[10px] no-underline ${active ? "font-semibold text-white" : "text-white/75"} hover:text-white`}
    >
      <Icon active={active} size={24} />
      {label}
      {badge ? (
        <span className="absolute -top-1 left-1/2 ml-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#FE2C55] px-1 text-[10px] font-bold text-white">
          {badge}
        </span>
      ) : null}
    </Link>
  );
  return (
    <nav
      aria-label="Main"
      className="absolute inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 items-center border-t border-[#1F1F1F] bg-black"
    >
      {item("/", "Home", HomeIcon, isHome)}
      {item("/friends", "Friends", FriendsIcon, pathname.startsWith("/friends"))}
      <Link href="/create" aria-label="Create" className="flex justify-center">
        <span className="relative h-[30px] w-[46px]">
          <span className="absolute left-0 top-0 h-[30px] w-10 rounded-[9px] bg-[#25F4EE]" />
          <span className="absolute right-0 top-0 h-[30px] w-10 rounded-[9px] bg-[#FE2C55]" />
          <span className="absolute left-[3px] top-0 grid h-[30px] w-10 place-items-center rounded-[9px] bg-white text-black">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </span>
        </span>
      </Link>
      {item("/inbox", "Inbox", InboxIcon, pathname.startsWith("/inbox"), unread || null)}
      {item("/profile", "Profile", ProfileIcon, pathname.startsWith("/profile"))}
    </nav>
  );
}
