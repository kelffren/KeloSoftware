// Own-drawn KELO illustrations (SVG strings, theme-aware through CSS variables with safe fallbacks).
// They re-create the *look* of the reference empty/achievement screens (soft tile, dashed frame, floating object)
// in KELO code; no upstream artwork is copied. Static markup only: no scripts, no external references.
const wrap = (label, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" role="img" aria-label="${label}" class="kelo-illustration">${body}</svg>`;
const brand = 'var(--brand,#087f69)', soft = 'var(--brand-soft,#d9f0e8)', line = 'var(--line,#dbe3e7)', gold = 'var(--gold,#f2b035)';

export const ILLUSTRATIONS = Object.freeze({
  'empty-library': wrap('Biblioteca vacía', `<rect x="20" y="20" width="120" height="84" rx="16" fill="${soft}" opacity=".55"/><rect x="28" y="28" width="104" height="68" rx="12" fill="none" stroke="${line}" stroke-width="2" stroke-dasharray="5 5"/><g class="kelo-motion-float" style="transform-origin:80px 62px"><path d="M52 66l8-22h40l8 22v20H52z" fill="var(--surface,#fff)" stroke="${brand}" stroke-width="3" stroke-linejoin="round"/><path d="M52 66h18l4 8h12l4-8h18" fill="none" stroke="${brand}" stroke-width="3" stroke-linejoin="round"/></g>`),
  'trophy': wrap('Trofeo', `<ellipse cx="80" cy="104" rx="38" ry="7" fill="${line}" opacity=".7"/><g class="kelo-motion-float" style="transform-origin:80px 60px"><path d="M56 22h48v28a24 24 0 0 1-48 0z" fill="${gold}"/><path d="M56 30H38v6a18 18 0 0 0 18 18M104 30h18v6a18 18 0 0 1-18 18" fill="none" stroke="${gold}" stroke-width="5" stroke-linecap="round"/><path d="M80 74v14M62 96h36" stroke="${brand}" stroke-width="7" stroke-linecap="round"/><path d="M68 30v16" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/></g>`),
  'lesson-done': wrap('Lección completada', `<circle cx="80" cy="60" r="38" fill="${soft}"/><circle cx="80" cy="60" r="28" fill="${brand}"/><path d="M66 61l10 10 19-21" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g stroke="${gold}" stroke-width="4" stroke-linecap="round"><path d="M80 10v10M122 24l-7 7M38 24l7 7M140 62h-10M30 62H20"/></g>`),
  'tutor': wrap('Tutor', `<rect x="26" y="26" width="88" height="56" rx="16" fill="${soft}"/><path d="M48 82l-8 16 22-12" fill="${soft}"/><circle cx="52" cy="54" r="5" fill="${brand}"/><circle cx="70" cy="54" r="5" fill="${brand}" opacity=".7"/><circle cx="88" cy="54" r="5" fill="${brand}" opacity=".45"/><path d="M122 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="${gold}" class="kelo-motion-float" style="transform-origin:122px 40px"/>`),
});
export const illustrationNames = () => Object.keys(ILLUSTRATIONS);
export function illustration(name) {
  if (!Object.hasOwn(ILLUSTRATIONS, name)) throw new RangeError(`Unknown KELO illustration: ${name}`);
  return ILLUSTRATIONS[name];
}
/** Mounts an illustration as a DOM element. */
export function illustrationElement(name, doc = globalThis.document) {
  const holder = doc.createElement('span');
  holder.className = 'kelo-illustration-wrap';
  holder.innerHTML = illustration(name);
  return holder;
}
