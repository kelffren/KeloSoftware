// KeloLingo · league-art.mjs — recursos visuales ORIGINALES de la liga KELO.
// Dibujados en SVG para KELO (madera/oro, barrios NYC): escudos por liga,
// copa, medallas 1/2/3, avatares con marco por puesto y cofre de recompensa.
// Nada copiado de Duolingo ni de terceros; ligeros, sin imágenes que cargar.
export const LEAGUE_ART = [
  { name: 'Bronx', main: '#b45a32', dark: '#7a3a1e', light: '#e8a06a' },
  { name: 'Harlem', main: '#0b7f7b', dark: '#075a57', light: '#4fc4bd' },
  { name: 'Queens', main: '#2e7d4f', dark: '#1c5233', light: '#6fbf8f' },
  { name: 'Brooklyn', main: '#4f6579', dark: '#33465a', light: '#8aa5ba' },
  { name: 'Manhattan', main: '#f2b01e', dark: '#b87a00', light: '#ffd76a' },
];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Escudo de liga: madera oscura, banda del barrio y estrella KELO. */
export function shieldSVG(level = 0, size = 54) {
  const a = LEAGUE_ART[Math.max(0, Math.min(4, level))];
  return `<svg class="kl-shield" width="${size}" height="${Math.round(size * 1.12)}" viewBox="0 0 60 68" role="img" aria-label="Escudo Liga ${a.name}">
    <path d="M30 3 54 10v22c0 16-10 27-24 33C16 59 6 48 6 32V10Z" fill="${a.dark}"/>
    <path d="M30 7.5 50 13.5V32c0 13.5-8.4 23-20 28.4C18.4 55 10 45.5 10 32V13.5Z" fill="${a.main}"/>
    <path d="M10 24h40v7H10z" fill="${a.light}" opacity=".85"/>
    <path d="m30 15 2.5 5.2 5.7.7-4.2 4 1.1 5.6L30 27.8l-5.1 2.7 1.1-5.6-4.2-4 5.7-.7Z" fill="#fff7e6"/>
    <text x="30" y="50" text-anchor="middle" font-size="10.5" font-weight="900" fill="#fff7e6" font-family="inherit">${a.name.slice(0, 4).toUpperCase()}</text></svg>`;
}

/** Copa KELO madera/oro con asas y base. */
export function trophySVG(size = 64) {
  return `<svg class="kl-trophy-art" width="${size}" height="${size}" viewBox="0 0 72 72" role="img" aria-label="Copa de la liga KELO">
    <path d="M18 10h36v14c0 11-8 19-18 19S18 35 18 24Z" fill="#f2b01e"/>
    <path d="M18 14H9a9 9 0 0 0 10 12M54 14h9a9 9 0 0 1-10 12" fill="none" stroke="#b87a00" stroke-width="5" stroke-linecap="round"/>
    <path d="M23 14h26v9c0 8-5.8 14-13 14S23 31 23 23Z" fill="#ffd76a"/>
    <path d="m36 18 2.2 4.6 5 .6-3.7 3.5 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.5 5-.6Z" fill="#8a5a00"/>
    <rect x="32" y="43" width="8" height="8" fill="#b87a00"/><rect x="24" y="51" width="24" height="6" rx="2" fill="#7a4b2a"/>
    <rect x="20" y="57" width="32" height="7" rx="2.5" fill="#5d3a20"/><rect x="24" y="59.5" width="24" height="2" rx="1" fill="#e8a06a"/></svg>`;
}

/** Medalla 1/2/3 oro/plata/bronce con cintas. */
export function medalSVG(rank, size = 30) {
  const c = { 1: ['#f2b01e', '#b87a00', '#ffd76a'], 2: ['#c9d2d9', '#7d8b96', '#eef3f6'], 3: ['#c47b45', '#8a5228', '#e8a06a'] }[rank];
  if (!c) return `<span class="kl-rank-num">${rank}</span>`;
  return `<svg class="kl-medal" width="${size}" height="${Math.round(size * 1.15)}" viewBox="0 0 34 40" role="img" aria-label="Medalla puesto ${rank}">
    <path d="M11 2h6l-2 12h-6Z" fill="#0b7f7b"/><path d="M23 2h-6l2 12h6Z" fill="#b45a32"/>
    <circle cx="17" cy="26" r="12" fill="${c[0]}" stroke="${c[1]}" stroke-width="2.5"/>
    <circle cx="17" cy="26" r="8.6" fill="${c[2]}"/>
    <text x="17" y="30.5" text-anchor="middle" font-size="12" font-weight="900" fill="#5d3a20" font-family="inherit">${rank}</text></svg>`;
}

const AV_COLORS = ['#b45a32', '#0b7f7b', '#2e7d4f', '#4f6579', '#8f5e00', '#7a4b2a', '#9c5a18', '#075a57', '#33465a', '#b87a00'];
/** Avatar de iniciales con marco por puesto (oro top3, rojo descenso, dorado tú). */
export function avatarHTML(name, rank = 5, me = false) {
  const ini = esc(String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?');
  const bg = me ? '#1f1a14' : AV_COLORS[(rank + ini.charCodeAt(0)) % AV_COLORS.length];
  const frame = me ? 'is-me' : rank <= 3 ? 'is-top' : rank >= 9 ? 'is-danger' : '';
  return `<span class="kl-avatar ${frame}" style="--av:${bg}" aria-hidden="true">${me ? '★' : ini}</span>`;
}

/** Cofre de recompensa madera/oro. */
export function chestRewardSVG(size = 44) {
  return `<svg class="kl-chest-reward" width="${size}" height="${Math.round(size * .82)}" viewBox="0 0 64 52" role="img" aria-label="Cofre de recompensa">
    <path d="M6 22C6 10 18 4 32 4s26 6 26 18Z" fill="#7a4b2a"/><path d="M6 22h52v20a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6Z" fill="#9c5a18"/>
    <rect x="4" y="20" width="56" height="7" rx="3" fill="#5d3a20"/><rect x="27" y="16" width="10" height="16" rx="3" fill="#f2b01e" stroke="#b87a00" stroke-width="2"/>
    <circle cx="32" cy="24" r="2.6" fill="#5d3a20"/><path d="M12 34h40" stroke="#e8a06a" stroke-width="3" stroke-linecap="round"/></svg>`;
}
