// Avatar helpers ported from Euron Open LMS packages/ui/src/lib/avatar.ts @ 612cbe22461c58b99e44ddf8413eb7b49fe7f5c6 (MIT):
// initials from a display name, and a stable colour from a seed so the same person gets the same colour everywhere.
// Hues re-chosen around KELO's teal so white initials stay readable on the brand palette.

/** Up to two initials: first letter of the first and last words. */
export function initials(name) {
  const words = String(name ?? '').trim().split(/[\s._-]+/).filter(Boolean);
  if (!words.length) return '?';
  const first = Array.from(words[0])[0] ?? '';
  if (words.length === 1) return first.toUpperCase();
  return (first + (Array.from(words.at(-1))[0] ?? '')).toUpperCase();
}
export const AVATAR_HUES = Object.freeze([160, 174, 190, 205, 226, 248, 268, 290, 330, 350, 14, 28]);
/** FNV-1a 32-bit hash: tiny, fast and stable across runtimes (same as upstream). */
export function hashString(input) {
  let hash = 0x811c9dc5;
  const text = String(input);
  for (let i = 0; i < text.length; i += 1) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 0x01000193); }
  return hash >>> 0;
}
export const avatarHue = seed => AVATAR_HUES[hashString(seed) % AVATAR_HUES.length];
/** CSS background for the fallback avatar. */
export const avatarColor = seed => `hsl(${avatarHue(seed)} 52% 36%)`;
