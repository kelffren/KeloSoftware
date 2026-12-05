// KeloLingo characters and course badges: own KELO drawings (the reference's public/*.svg were not imported:
// their visual rights are unreviewed, so nothing was copied). Static inline SVG, no scripts or external refs.
const face = (skin, hair, body, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img"><circle cx="50" cy="50" r="48" fill="#eef7f4"/><path d="M18 96c4-20 16-28 32-28s28 8 32 28z" fill="${body}"/><circle cx="50" cy="42" r="20" fill="${skin}"/>${hair}<circle cx="43" cy="42" r="2.6" fill="#17212b"/><circle cx="57" cy="42" r="2.6" fill="#17212b"/><path d="M44 51q6 5 12 0" stroke="#17212b" stroke-width="2.4" fill="none" stroke-linecap="round"/>${extra}</svg>`;
export const ART = {
  man: face('#e9b38a', '<path d="M30 40q2-20 20-20t20 20q-6-10-20-10t-20 10z" fill="#3b2a20"/>', '#087f69'),
  woman: face('#f1c29c', '<path d="M28 58q-4-36 22-38t22 38q-4-22-8-26-6 4-28 4-6 6-8 22z" fill="#7a3e1d"/>', '#6366f1'),
  boy: face('#d9a37a', '<path d="M32 38q4-16 18-16t18 16q-8-6-18-6t-18 6z" fill="#1f2937"/>', '#f59e0b', '<circle cx="38" cy="50" r="3" fill="#f6a6a6" opacity=".6"/><circle cx="62" cy="50" r="3" fill="#f6a6a6" opacity=".6"/>'),
  girl: face('#f3c9a5', '<path d="M30 44q0-22 20-22t20 22q-6-12-20-12t-20 12z" fill="#b45309"/><circle cx="28" cy="40" r="7" fill="#b45309"/><circle cx="72" cy="40" r="7" fill="#b45309"/>', '#ec4899'),
  robot: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img"><circle cx="50" cy="50" r="48" fill="#eef7f4"/><path d="M50 12v10" stroke="#64748b" stroke-width="3"/><circle cx="50" cy="11" r="4" fill="#f2b035"/><rect x="28" y="22" width="44" height="38" rx="10" fill="#94a3b8"/><circle cx="41" cy="40" r="6" fill="#2dd4a8"/><circle cx="59" cy="40" r="6" fill="#2dd4a8"/><rect x="40" y="51" width="20" height="4" rx="2" fill="#475569"/><rect x="24" y="64" width="52" height="30" rx="10" fill="#64748b"/></svg>`,
  zombie: face('#9fc79b', '<path d="M32 36q6-14 18-14t18 14l-6-4-4 5-6-6-6 6-4-5z" fill="#3f4f3a"/>', '#78716c', '<path d="M40 48l-3 3M60 48l3 3" stroke="#3f4f3a" stroke-width="2"/>'),
};
export const FLAGS = {
  us: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40" role="img"><rect width="60" height="40" rx="6" fill="#fff"/><g fill="#d33">${[0, 1, 2, 3].map(i => `<rect y="${i * 10}" width="60" height="5"/>`).join('')}</g><rect width="26" height="20" rx="3" fill="#2a4aa8"/><g fill="#fff">${[5, 13, 21].map(x => `<circle cx="${x}" cy="6" r="1.6"/><circle cx="${x}" cy="14" r="1.6"/>`).join('')}</g></svg>`,
  kelo: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40" role="img"><rect width="60" height="40" rx="6" fill="#087f69"/><text x="30" y="27" text-anchor="middle" font-family="DM Sans,system-ui,sans-serif" font-weight="800" font-size="16" fill="#fff">KELO</text></svg>`,
};
/** Build an inline SVG element from trusted, static markup above. */
export function artElement(key, label, doc = document, table = ART) {
  const markup = table[key]; if (!markup) return null;
  const tpl = doc.createElement('template'); tpl.innerHTML = markup.trim();
  const svg = tpl.content.firstElementChild; svg.setAttribute('aria-label', label || key); return svg;
}
