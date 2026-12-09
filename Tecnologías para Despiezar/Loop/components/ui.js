"use client";
import { useEffect, useSyncExternalStore } from "react";
import { CloseIcon } from "./icons";

export function Avatar({ src, name = "", size = 40, ring = false, className = "" }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const style = { width: size, height: size };
  const ringCls = ring ? "border-2 border-white" : "";
  if (src)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" width={size} height={size} style={style} className={`shrink-0 rounded-full object-cover bg-[#333] ${ringCls} ${className}`} />
    );
  return (
    <span
      style={{ ...style, fontSize: Math.max(10, size * 0.36) }}
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#25F4EE] via-[#6B6B6B] to-[#FE2C55] font-bold text-white ${ringCls} ${className}`}
    >
      {initials || "?"}
    </span>
  );
}

// Bottom sheet that covers the whole phone column (including the nav).
export function Sheet({ open, onClose, title, children, height = "70%", footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" className="absolute inset-0 bg-black/50 animate-[fade_.2s_ease]" onClick={onClose} />
      <div
        style={{ height }}
        className="relative flex flex-col rounded-t-2xl bg-[#121212] text-white animate-[sheet_.25s_cubic-bezier(.2,.8,.2,1)]"
      >
        <div className="relative flex h-12 shrink-0 items-center justify-center border-b border-[#1F1F1F] text-[13px] font-semibold">
          {title}
          <button onClick={onClose} aria-label="Close" className="absolute right-2 grid h-10 w-10 place-items-center text-white/80 hover:text-white">
            <CloseIcon size={20} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer}
      </div>
    </div>
  );
}

// Minimal toast bus.
let toast = null;
let toastTimer;
const toastListeners = new Set();
export function showToast(text) {
  toast = { text, id: Date.now() };
  toastListeners.forEach((l) => l());
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast = null;
    toastListeners.forEach((l) => l());
  }, 2200);
}
const subToast = (l) => {
  toastListeners.add(l);
  return () => toastListeners.delete(l);
};
export function Toaster() {
  const t = useSyncExternalStore(subToast, () => toast, () => null);
  if (!t) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[40%] z-[70] flex justify-center px-6">
      <div key={t.id} className="rounded-lg bg-[#2A2A2A]/95 px-4 py-2.5 text-center text-[14px] font-semibold text-white shadow-lg animate-[fade_.2s_ease]">
        {t.text}
      </div>
    </div>
  );
}

export async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    body: opts.body && typeof opts.body !== "string" ? JSON.stringify(opts.body) : opts.body,
  });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
}

export function PageHeader({ title, left, right }) {
  return (
    <header className="relative flex h-12 shrink-0 items-center justify-center border-b border-[#1F1F1F] px-12 text-[17px] font-semibold">
      <div className="absolute left-1 flex">{left}</div>
      <h1 className="truncate">{title}</h1>
      <div className="absolute right-1 flex">{right}</div>
    </header>
  );
}

export function StatusSpacer() {
  // The design reserves ~44px at the top for the device status bar.
  return <div className="h-11 shrink-0" aria-hidden="true" />;
}
