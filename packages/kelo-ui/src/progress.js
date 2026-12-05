// Progress maths and status mapping.
// - clampPercent / ringBackground: Headless LMS primitives/progress-bar.tsx and progress-ring.tsx @ 9c484435 (MIT).
// - segments: Mentingo apps/web/app/components/CourseProgress.tsx @ e09759f02 (MIT): one slim segment per lesson.
// - STATUS: Mentingo Badges/ProgressBadge.tsx status → badge mapping + Headless status-pill.tsx @ 9c484435 (MIT).

/** Whole percent between 0 and 100 (NaN → 0). */
export const clampPercent = value => Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
export const percentOf = (done, total) => (total > 0 ? clampPercent((done / total) * 100) : 0);
/** Conic gradient for the ring: brand fill over the track. */
export const ringBackground = percent => `conic-gradient(var(--brand) ${clampPercent(percent)}%, var(--ring-track) 0)`;
/** Lesson segments: [{ on }] with `completed` painting all of them as done. */
export function segments(done, total, completed = false) {
  const count = Math.max(0, Math.min(60, Math.floor(total) || 0));
  return Array.from({ length: count }, (_, i) => ({ on: completed || i < done }));
}
export const STATUS = Object.freeze({
  completed: { label: 'Completado', tone: 'success', icon: 'done' },
  'in-progress': { label: 'En curso', tone: 'info', icon: 'play' },
  'not-started': { label: 'Sin empezar', tone: 'neutral', icon: 'compass' },
  blocked: { label: 'Bloqueado', tone: 'neutral', icon: 'locked' },
  failed: { label: 'Repetir', tone: 'danger', icon: 'alert' },
});
/** Maps a done/total pair to a status key. */
export const statusFor = (done, total) => (total > 0 && done >= total ? 'completed' : done > 0 ? 'in-progress' : 'not-started');
