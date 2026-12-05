// Course covers: deep tonal gradients with a faint giant initial, from Headless LMS apps/student/src/lib/covers.ts
// and components/primitives/course-cover.tsx @ 9c484435e6b9d2a854eff91b0a6f740de3bf662b (MIT). Re-themed to KELO hues.
import { hashString } from './avatar.js';

export const COVER_TONES = Object.freeze({
  teal: 'linear-gradient(150deg,#0c3b34,#127a66)',
  indigo: 'linear-gradient(150deg,#211d44,#3d3a8f)',
  slate: 'linear-gradient(150deg,#1b2734,#34506b)',
  plum: 'linear-gradient(150deg,#2a1a35,#6a3a86)',
  amber: 'linear-gradient(150deg,#3a2a12,#a8691a)',
  ink: 'linear-gradient(150deg,#1d1e22,#3a3d49)',
});
export const toneNames = () => Object.keys(COVER_TONES);
export const coverGradient = tone => COVER_TONES[tone] ?? COVER_TONES.teal;
/** Same category → same tone, on every device. */
export const toneForSeed = seed => toneNames()[hashString(seed ?? '') % toneNames().length];
/** Faint cover initial: the title's first letter, ignoring a leading article (Spanish and English). */
export function coverLetter(title) {
  const stripped = String(title ?? '').replace(/^(the|a|an|el|la|los|las|un|una)\s+/i, '');
  return (Array.from(stripped)[0] ?? Array.from(String(title ?? ''))[0] ?? '').toUpperCase();
}
