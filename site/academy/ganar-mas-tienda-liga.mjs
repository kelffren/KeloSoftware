/**
 * ============================================================================
 * KELO ACADEMY — TIENDA DE MONEDAS Y LIGA SEMANAL («Inglés para Ganar Más»)
 * ============================================================================
 * PR 3:
 *  - Tienda de monedas (sin pagos reales): escudos de racha, fondos para la app
 *    y accesorios SVG superpuestos al busto de Kelffren 3D (gorra, gafas,
 *    bufanda, marco dorado). Confirmación con botón 3D.
 *  - Liga semanal (lunes a domingo) con 12 jugadores, avatares en SVG plano
 *    con la paleta KELO y zonas de ascenso/descenso. Usa el adaptador real a
 *    https://academy-api.85-155-181-64.sslip.io/api/community/leaderboard y,
 *    cuando aún no hay suficientes alumnos en vivo, muestra «Liga de práctica»
 *    determinista marcada con honestidad.
 * ============================================================================
 */

import { readGamif, writeGamif, spendCoins, coinIconSvg, syncHudCounters } from './ganar-mas-gamif.mjs?v=gamif-fix-1';
import { readRetention, writeRetention, MAX_SHIELDS } from './ganar-mas-retencion.mjs?v=habito-1';
import { LONDON_API_BASE } from './ganar-mas-london.mjs';

const PLAN_KEY = 'kelo-ganar-mas-v2';

export const SHOP_ITEMS = Object.freeze([
  // Escudo de racha
  { id: 'escudo-racha', cat: 'escudos', name: 'Escudo de racha', price: 50, consumable: true, sub: 'Protege 1 día sin práctica' },
  // Fondos para mapa / perfil
  { id: 'bg-amanecer', cat: 'fondos', name: 'Amanecer NY', price: 0, sub: 'Fondo clásico KELO' },
  { id: 'bg-bronx', cat: 'fondos', name: 'Atardecer Bronx', price: 80, sub: 'Cielo cálido dorado' },
  { id: 'bg-times', cat: 'fondos', name: 'Noche Times Sq', price: 120, sub: 'Azul profundo nocturno' },
  { id: 'bg-oro', cat: 'fondos', name: 'Oro KELO', price: 160, sub: 'Acabado crema y oro' },
  // Accesorios SVG superpuestos al busto de Kelffren (cero stills 3D inventados)
  { id: 'acc-gorra', cat: 'ropa', name: 'Gorra NY', price: 60, sub: 'Gorra azul marino KELO' },
  { id: 'acc-gafas', cat: 'ropa', name: 'Gafas Pro', price: 80, sub: 'Gafas oscuras de sol' },
  { id: 'acc-bufanda', cat: 'ropa', name: 'Bufanda KELO', price: 70, sub: 'Bufanda naranja de invierno' },
  { id: 'frame-oro', cat: 'ropa', name: 'Marco Dorado', price: 100, sub: 'Halo dorado en tu avatar' },
]);

function readPlanSafe(storage) {
  try {
    const raw = storage?.getItem?.(PLAN_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function accessoryOverlaySvg(accId) {
  if (accId === 'acc-gorra') {
    return (
      '<svg class="kgm-acc-svg kgm-acc--gorra" viewBox="0 0 120 120" aria-hidden="true">' +
      '<path d="M30 34c4-16 16-24 30-24s26 8 30 24H30z" fill="#102a4a" stroke="#071527" stroke-width="3"/>' +
      '<path d="M24 34h76c4 0 6 4 2 7-12 4-28 5-42 5s-30-1-40-5c-3-2-1-7 4-7z" fill="#2563eb" stroke="#102a4a" stroke-width="2.6"/>' +
      '<circle cx="60" cy="22" r="5" fill="#fde047"/>' +
      '</svg>'
    );
  }
  if (accId === 'acc-gafas') {
    return (
      '<svg class="kgm-acc-svg kgm-acc--gafas" viewBox="0 0 120 120" aria-hidden="true">' +
      '<rect x="33" y="42" width="22" height="13" rx="4" fill="#0f172a" stroke="#fde047" stroke-width="2.5"/>' +
      '<rect x="65" y="42" width="22" height="13" rx="4" fill="#0f172a" stroke="#fde047" stroke-width="2.5"/>' +
      '<path d="M55 47h10M27 46l6 2M93 46l-6 2" stroke="#fde047" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M37 45l8 7M69 45l8 7" stroke="#38bdf8" stroke-width="1.8" opacity="0.65" stroke-linecap="round"/>' +
      '</svg>'
    );
  }
  if (accId === 'acc-bufanda') {
    return (
      '<svg class="kgm-acc-svg kgm-acc--bufanda" viewBox="0 0 120 120" aria-hidden="true">' +
      '<path d="M34 80c16 8 36 8 52 0l4 12c-18 9-42 9-60 0l4-12z" fill="#f97316" stroke="#c2410c" stroke-width="2.6"/>' +
      '<path d="M68 88h14l3 24-9-4-9 4 1-24z" fill="#fb923c" stroke="#c2410c" stroke-width="2.4"/>' +
      '<line x1="38" y1="86" x2="82" y2="86" stroke="#fde047" stroke-width="2.5" stroke-dasharray="6 5"/>' +
      '</svg>'
    );
  }
  return '';
}

// La gorra comprada cubre el gorro amarillo que trae el busto original.
const BUST_ACCESSORIES = {
  'acc-gorra':
    '<path d="M211 241C207 190 211 137 235 91C260 43 299 17 342 17C389 17 425 45 450 91C474 137 477 194 471 241L438 229C436 190 430 166 414 153C371 139 310 139 266 154C249 168 243 195 242 230Z" fill="#102a4a" stroke="#071527" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="M342 20C307 57 294 103 293 143M342 20C380 57 393 102 394 143" fill="none" stroke="#31527d" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="342" cy="94" r="23" fill="#fde047"/>' +
    '<path d="M333 82v24m0-12 16-12m-10 9 12 15" fill="none" stroke="#102a4a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M252 153C302 134 388 134 435 151C472 157 499 169 494 181C483 196 429 188 388 177C337 165 287 169 249 173C233 172 233 160 252 153Z" fill="#2563eb" stroke="#102a4a" stroke-width="5" stroke-linejoin="round"/>',
  'acc-gafas':
    '<path d="M232 197h89l-5 37c-3 15-15 22-34 22-25 0-39-12-43-29zM365 197h89l-6 30c-5 17-20 29-43 29-20 0-31-7-34-22z" fill="#0f172a" stroke="#fde047" stroke-width="6" stroke-linejoin="round"/>' +
    '<path d="M321 210c13-9 31-9 44 0M232 204l-19-3m241 3 19-3" fill="none" stroke="#fde047" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M249 211l22 28m110-28 22 28" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" opacity=".65"/>',
  'acc-bufanda':
    '<path d="M263 323c48 48 111 48 158 0l20 38c-60 66-143 66-198 0z" fill="#f97316" stroke="#c2410c" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="M368 377h58l10 104-34-17-31 19z" fill="#fb923c" stroke="#c2410c" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="M265 350c48 40 108 40 153 0" fill="none" stroke="#fde047" stroke-width="6" stroke-dasharray="15 16" stroke-linecap="round"/>',
};
function shopItemIconSvg(item) {
  if (item.id === 'escudo-racha') {
    return '<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="M24 5L9 11v12c0 10 6.4 18.8 15 21.4 8.6-2.6 15-11.4 15-21.4V11L24 5z" fill="#2563eb" stroke="#1e3a8a" stroke-width="2.6"/><path d="M24 12l9 3.6v7.4c0 6.4-3.9 12.1-9 14.1V12z" fill="#60a5fa"/></svg>';
  }
  if (item.cat === 'fondos') {
    const fills = {
      'bg-amanecer': ['#fffdf7', '#fde68a'],
      'bg-bronx': ['#ffedd5', '#fb923c'],
      'bg-times': ['#1e3a8a', '#38bdf8'],
      'bg-oro': ['#fef3c7', '#eab308'],
    }[item.id] || ['#fffdf7', '#fde68a'];
    return '<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="' + fills[0] + '" stroke="#102a4a" stroke-width="2.5"/><path d="M6 30c6-6 14-6 18 0s12 6 18 0a20 20 0 0 1-36 0z" fill="' + fills[1] + '"/></svg>';
  }
  if (item.id === 'frame-oro') {
    return '<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#102a4a" stroke="#f59e0b" stroke-width="4.5"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="4 4"/></svg>';
  }
  if (item.id === 'acc-gafas') {
    return '<svg viewBox="0 0 52 52" width="52" height="52" class="kgm-shop-item-svg" aria-hidden="true"><path d="M2 16h21l-1 16c-1 7-5 10-10 10C6 42 3 37 3 31zM29 16h21l-1 15c0 6-3 11-9 11-5 0-9-3-10-10z" fill="#0f172a" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/><path d="M23 21c2-3 4-3 6 0M2 17L0 15m50 2 2-2" fill="none" stroke="#b45309" stroke-width="2" stroke-linecap="round"/><path d="M7 22l9 12M34 22l9 12" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/></svg>';
  }
  if (item.id === 'acc-bufanda') {
    return '<svg viewBox="0 0 52 52" width="52" height="52" class="kgm-shop-item-svg" aria-hidden="true"><path d="M31 25h14l2 24-8-5-8 5z" fill="#fb923c" stroke="#c2410c" stroke-width="2" stroke-linejoin="round"/><path d="M3 12c14 12 32 12 46 0v16C35 41 17 41 3 28z" fill="#f97316" stroke="#c2410c" stroke-width="2" stroke-linejoin="round"/><path d="M5 21c14 10 28 10 42 0" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="5 6"/></svg>';
  }
  if (item.id === 'acc-gorra') {
    return '<svg viewBox="200 -12 304 304" width="52" height="52" class="kgm-shop-item-svg" aria-hidden="true">' + BUST_ACCESSORIES[item.id] + '</svg>';
  }
  return accessoryOverlaySvg(item.id);
}

export function applyEquippedTheme(page, storage) {
  if (!page) return;
  const g = readGamif(storage);
  page.classList.remove('kgm-bg-amanecer', 'kgm-bg-bronx', 'kgm-bg-times', 'kgm-bg-oro');
  const bg = g.equippedBg || 'bg-amanecer';
  page.classList.add('kgm-' + bg);
}

export function syncEquippedMascotOverlay(host, storage) {
  if (!host) return;
  const g = readGamif(storage);
  host.classList.toggle('kgm-frame-oro', g.equippedFrame === 'frame-oro');
  const old = host.querySelector('.kgm-acc-layer');
  if (old) old.remove();
  if (g.equippedAccessory) {
    const layer = document.createElement('span');
    layer.className = 'kgm-acc-layer';
    // Mismo sistema de coordenadas que la imagen 680×618 del busto.
    layer.innerHTML = '<svg class="kgm-acc-svg" viewBox="0 0 680 618" aria-hidden="true">' +
      (BUST_ACCESSORIES[g.equippedAccessory] || '') + '</svg>';
    const stage = host.querySelector('.kfm-stage');
    if (stage) stage.append(layer);
    else host.append(layer);
  }
}

/**
 * Abre la escena de Tienda de Monedas (escudos, fondos, ropa SVG de Kelffren) con confirmación 3D.
 */
export function openShopModal({ storage, page }) {
  if (typeof document === 'undefined') return null;
  const old = document.querySelector('.kgm-shop-modal');
  if (old) old.remove();

  let activeCat = 'ropa';
  let pendingItem = null;

  const overlay = document.createElement('div');
  overlay.className = 'kgm-shop-modal';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Tienda de monedas KELO');

  const top = document.createElement('div');
  top.className = 'kgm-shop-top';
  const title = document.createElement('strong');
  title.textContent = 'Tienda KELO';
  const coinPill = document.createElement('span');
  coinPill.className = 'kgm-shop-coins';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'kgm-diploma-close';
  closeBtn.setAttribute('aria-label', 'Cerrar tienda');
  closeBtn.textContent = '✕';
  top.append(title, coinPill, closeBtn);

  // Vista previa en vivo de Kelffren 3D + accesorio SVG superpuesto
  const preview = document.createElement('div');
  preview.className = 'kgm-shop-preview';
  const mascotHost = document.createElement('div');
  mascotHost.className = 'kgm-shop-mascot';
  import('./kelffren-mascota.mjs?v=mascota-4b').then((m) => {
    if (!mascotHost.isConnected) return;
    m.ponerKelffren(mascotHost, { tamano: 'bust', estado: 'happy', etiqueta: 'Kelffren en la tienda', eager: true });
    syncEquippedMascotOverlay(mascotHost, storage);
  }).catch(() => {});
  const previewCap = document.createElement('span');
  previewCap.className = 'kgm-shop-cap';
  previewCap.textContent = 'Canjea tus monedas · Sin pagos reales';
  preview.append(mascotHost, previewCap);

  const tabs = document.createElement('div');
  tabs.className = 'kgm-shop-tabs';
  const catDefs = [
    ['ropa', 'Ropa'],
    ['escudos', 'Escudos'],
    ['fondos', 'Fondos'],
  ];

  const listWrap = document.createElement('div');
  listWrap.className = 'kgm-shop-list';

  const confirmBar = document.createElement('div');
  confirmBar.className = 'kgm-shop-confirm';
  confirmBar.hidden = true;

  const paint = () => {
    const g = readGamif(storage);
    const ret = readRetention(storage);
    coinPill.innerHTML = coinIconSvg(19) + ' <span data-coins-val>' + g.coins + '</span>';
    syncEquippedMascotOverlay(mascotHost, storage);
    applyEquippedTheme(page, storage);

    tabs.replaceChildren();
    for (const [cid, label] of catDefs) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'kgm-shop-tab' + (activeCat === cid ? ' is-on' : '');
      b.textContent = label;
      b.addEventListener('click', () => { activeCat = cid; pendingItem = null; paint(); });
      tabs.append(b);
    }

    listWrap.replaceChildren();
    const items = SHOP_ITEMS.filter(x => x.cat === activeCat);
    for (const item of items) {
      const owned = !item.consumable && g.ownedItems.includes(item.id);
      const equipped =
        (item.cat === 'fondos' && g.equippedBg === item.id) ||
        (item.id === 'frame-oro' && g.equippedFrame === 'frame-oro') ||
        (item.cat === 'ropa' && item.id !== 'frame-oro' && g.equippedAccessory === item.id);
      const maxShieldsReached = item.id === 'escudo-racha' && (ret.shields || 0) >= MAX_SHIELDS;
      const canAfford = g.coins >= item.price;

      const row = document.createElement('div');
      row.className = 'kgm-shop-row' + (equipped ? ' is-equipped' : '');
      row.innerHTML =
        '<span class="kgm-shop-ico">' + shopItemIconSvg(item) + '</span>' +
        '<span class="kgm-shop-info"><strong>' + item.name + '</strong></span>';

      const actBtn = document.createElement('button');
      actBtn.type = 'button';
      actBtn.className = 'kgm-btn3d kgm-btn3d--sm ' + (equipped ? 'kgm-btn3d--navy' : owned ? 'kgm-btn3d--green' : 'kgm-btn3d--gold');

      if (maxShieldsReached) {
        actBtn.textContent = 'Lleno (' + ret.shields + '/' + MAX_SHIELDS + ')';
        actBtn.disabled = true;
      } else if (equipped) {
        actBtn.textContent = item.cat === 'ropa' ? 'Quitar' : 'Activo';
        actBtn.disabled = item.cat === 'fondos';
        if (item.cat === 'ropa') {
          actBtn.addEventListener('click', () => {
            const cur = readGamif(storage);
            if (item.id === 'frame-oro') cur.equippedFrame = '';
            else cur.equippedAccessory = '';
            writeGamif(storage, cur);
            paint();
          });
        }
      } else if (owned) {
        actBtn.textContent = 'Usar';
        actBtn.addEventListener('click', () => {
          const cur = readGamif(storage);
          if (item.cat === 'fondos') cur.equippedBg = item.id;
          else if (item.id === 'frame-oro') cur.equippedFrame = 'frame-oro';
          else cur.equippedAccessory = item.id;
          writeGamif(storage, cur);
          paint();
        });
      } else {
        actBtn.innerHTML = item.price + ' ' + coinIconSvg(16);
        actBtn.disabled = !canAfford;
        actBtn.addEventListener('click', () => {
          pendingItem = item;
          paint();
        });
      }
      row.append(actBtn);
      listWrap.append(row);
    }

    if (pendingItem) {
      confirmBar.hidden = false;
      confirmBar.replaceChildren();
      const q = document.createElement('strong');
      q.textContent = '¿Canjear ' + pendingItem.name + ' por ' + pendingItem.price + ' monedas?';
      const btns = document.createElement('div');
      btns.className = 'kgm-shop-confirm-btns';
      const yes = document.createElement('button');
      yes.type = 'button';
      yes.className = 'kgm-btn3d kgm-btn3d--green';
      yes.textContent = 'Confirmar';
      yes.addEventListener('click', () => {
        const spent = spendCoins(storage, pendingItem.price);
        if (!spent.ok) { pendingItem = null; paint(); return; }
        if (pendingItem.id === 'escudo-racha') {
          const r = readRetention(storage);
          r.shields = Math.min(MAX_SHIELDS, (r.shields || 0) + 1);
          writeRetention(storage, r);
          for (const el of document.querySelectorAll('.gmj-stat--shield span')) el.textContent = String(r.shields);
        } else {
          const cur = readGamif(storage);
          if (!cur.ownedItems.includes(pendingItem.id)) cur.ownedItems.push(pendingItem.id);
          if (pendingItem.cat === 'fondos') cur.equippedBg = pendingItem.id;
          else if (pendingItem.id === 'frame-oro') cur.equippedFrame = 'frame-oro';
          else cur.equippedAccessory = pendingItem.id;
          writeGamif(storage, cur);
        }
        try { if (typeof window !== 'undefined') window.kgmSfx?.('buy'); } catch {}
        syncHudCounters(storage);
        pendingItem = null;
        paint();
      });
      const no = document.createElement('button');
      no.type = 'button';
      no.className = 'kgm-btn3d kgm-btn3d--navy';
      no.textContent = 'Cancelar';
      no.addEventListener('click', () => { pendingItem = null; paint(); });
      btns.append(yes, no);
      confirmBar.append(q, btns);
    } else {
      confirmBar.hidden = true;
    }
  };

  const close = () => {
    overlay.remove();
    window.removeEventListener('keydown', onKey);
  };
  const onKey = (ev) => { if (ev.key === 'Escape') close(); };
  closeBtn.addEventListener('click', close);
  window.addEventListener('keydown', onKey);

  overlay.append(top, preview, tabs, confirmBar, listWrap);
  document.body.append(overlay);
  window.dispatchEvent(new CustomEvent('kelo:modal-open'));
  paint();
  return overlay;
}

/* ============================================================================
 * LIGA SEMANAL CON AVATARES (LUNES A DOMINGO · ADAPTADOR LONDON + PRÁCTICA)
 * ============================================================================ */

function getWeekBounds(now = new Date()) {
  const d = new Date(now);
  const day = (d.getDay() + 6) % 7; // 0 = lunes, 6 = domingo
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day, 0, 0, 0, 0);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 23, 59, 59, 999);
  const progress = Math.max(0.08, Math.min(1, (d.getTime() - mon.getTime()) / (7 * 86400000)));
  const weekSeed = mon.getFullYear() * 100 + Math.ceil(((mon - new Date(mon.getFullYear(), 0, 1)) / 86400000 + 1) / 7);
  const fmt = (dt) => dt.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return { mon, sun, progress, weekSeed, label: fmt(mon) + ' – ' + fmt(sun) };
}

function flatAvatarSvg(seed) {
  const palettes = [
    ['#102a4a', '#f59e0b', '#fcd34d'],
    ['#15803d', '#fde047', '#f1c27d'],
    ['#1d4ed8', '#38bdf8', '#e0ac69'],
    ['#b45309', '#fb923c', '#c68642'],
    ['#0f172a', '#22c55e', '#f1c27d'],
    ['#1e3a8a', '#f97316', '#8d5524'],
  ];
  const [bg, shirt, skin] = palettes[Math.abs(seed) % palettes.length];
  return (
    '<svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">' +
    '<circle cx="20" cy="20" r="19" fill="' + bg + '"/>' +
    '<path d="M8 36c2-7 7-10 12-10s10 3 12 10" fill="' + shirt + '"/>' +
    '<circle cx="20" cy="16" r="7.5" fill="' + skin + '"/>' +
    '<circle cx="17.5" cy="15.5" r="1.1" fill="#0f172a"/>' +
    '<circle cx="22.5" cy="15.5" r="1.1" fill="#0f172a"/>' +
    '<path d="M17.5 19c1.5 1.3 3.5 1.3 5 0" fill="none" stroke="#0f172a" stroke-width="1.3" stroke-linecap="round"/>' +
    '</svg>'
  );
}

const PRACTICE_RIVALS = [
  { name: 'Rival · Bronx A', pace: 340 },
  { name: 'Rival · Queens B', pace: 295 },
  { name: 'Rival · Brooklyn C', pace: 255 },
  { name: 'Rival · Harlem D', pace: 215 },
  { name: 'Rival · Heights E', pace: 185 },
  { name: 'Rival · Astoria F', pace: 155 },
  { name: 'Rival · Sunset G', pace: 130 },
  { name: 'Rival · Midtown H', pace: 105 },
  { name: 'Rival · Jersey I', pace: 82 },
  { name: 'Rival · Corona J', pace: 60 },
  { name: 'Rival · Staten K', pace: 38 },
];

export function buildPracticeLeagueRows(storage, now = new Date()) {
  const wb = getWeekBounds(now);
  const plan = readPlanSafe(storage);
  const myName = (plan?.profile?.name || '').trim() || 'Tú';
  const myXp = Math.max(0, Math.floor(Number(plan?.xp) || 0));

  const rows = PRACTICE_RIVALS.map((r, idx) => {
    const jitter = ((wb.weekSeed * (idx + 3) * 17) % 29) - 14;
    const xp = Math.max(10, Math.round(r.pace * wb.progress + jitter));
    return { id: 'p-' + idx, name: r.name, xp, isMe: false, seed: idx + wb.weekSeed };
  });
  rows.push({ id: 'me', name: myName + ' (Tú)', xp: myXp, isMe: true, seed: 0 });
  rows.sort((a, b) => b.xp - a.xp || (a.isMe ? -1 : 1));
  return { mode: 'practice', weekLabel: wb.label, rows };
}

export async function fetchWeeklyLeague(storage) {
  const wb = getWeekBounds();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    const res = await fetch(LONDON_API_BASE + '/api/community/leaderboard', { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.ok && Array.isArray(data.topLearners) && data.topLearners.length >= 3) {
        const rows = data.topLearners.slice(0, 15).map((u, idx) => ({
          id: 'live-' + idx,
          name: u.displayName || u.name || ('Alumno #' + (idx + 1)),
          xp: Math.max(0, Math.floor(Number(u.points ?? u.xp) || 0)),
          isMe: Boolean(u.isMe),
          seed: idx + 1,
        }));
        return { mode: 'live', weekLabel: wb.label, rows };
      }
    }
  } catch {}
  return buildPracticeLeagueRows(storage);
}

/**
 * Renderiza la Liga Semanal abierta (sin tarjetas) con avatares SVG y zonas de ascenso/descenso.
 */
export function renderWeeklyLeagueSection({ storage }) {
  const wrap = document.createElement('section');
  wrap.className = 'kgm-league';
  wrap.setAttribute('aria-label', 'Liga semanal');

  const head = document.createElement('div');
  head.className = 'kgm-sec-head';
  const title = document.createElement('h3');
  title.className = 'kgm-sec-h';
  title.textContent = 'Liga semanal';
  const badge = document.createElement('span');
  badge.className = 'kgm-league-badge';
  badge.textContent = 'Liga de práctica';
  head.append(title, badge);

  const sub = document.createElement('p');
  sub.className = 'kgm-league-sub';
  sub.textContent = getWeekBounds().label;

  const list = document.createElement('ol');
  list.className = 'kgm-league-list';

  const paintRows = (league) => {
    badge.textContent = league.mode === 'live' ? 'Liga en vivo' : 'Liga de práctica';
    badge.classList.toggle('is-live', league.mode === 'live');
    sub.textContent = league.weekLabel;
    list.replaceChildren();

    const total = league.rows.length;
    league.rows.forEach((r, idx) => {
      const rank = idx + 1;
      const zone = rank <= 3 ? 'up' : (rank > total - 3 ? 'down' : 'safe');
      if (rank === 1) {
        const z = document.createElement('li');
        z.className = 'kgm-league-zone is-up';
        z.textContent = '▲ Zona de ascenso';
        list.append(z);
      }
      if (rank === total - 2 && total >= 6) {
        const z = document.createElement('li');
        z.className = 'kgm-league-zone is-down';
        z.textContent = '▼ Zona de descenso';
        list.append(z);
      }
      const li = document.createElement('li');
      li.className = 'kgm-league-row is-' + zone + (r.isMe ? ' is-me' : '');
      li.innerHTML =
        '<span class="kgm-lg-rank">' + rank + '</span>' +
        '<span class="kgm-lg-ava">' + flatAvatarSvg(r.seed) + '</span>' +
        '<span class="kgm-lg-name">' + r.name + '</span>' +
        '<strong class="kgm-lg-xp">' + r.xp + ' XP</strong>';
      list.append(li);
    });
  };

  paintRows(buildPracticeLeagueRows(storage));
  fetchWeeklyLeague(storage).then((live) => {
    if (wrap.isConnected && live.mode === 'live') paintRows(live);
  }).catch(() => {});

  wrap.append(head, sub, list);
  return wrap;
}

if (typeof window !== 'undefined') {
  window.kgmOpenShop = () => openShopModal({ storage: localStorage, page: document.querySelector('.gm-juego') });
}
