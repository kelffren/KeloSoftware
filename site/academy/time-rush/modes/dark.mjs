// KELO Time Rush · Modo Dark (EXPERIMENTAL, solo para comparar diversión vs Modo Ético).
// Implements, on top of the SAME learning engine (session.mjs/memory.mjs: 45 s, immediate correction, Memory Loop, spacing),
// the casino/retention mechanics of docs/KELO-TIME-RUSH-INVESTIGACION-RECOMPENSAS.md and ALL 49 functions of
// docs/KELO-TIME-RUSH-DARK-49.md (v2 t81u: top 10; v3 t82u: the other 39, high-risk ones included, on the owner's request).
// Uses ONLY fictitious in-game coins («fichas»): no real money, no purchases, no payment links, nothing can be bought with
// money, sold or cashed out. Reminders are in-page only (no push, no e-mail). Function → code map: docs/KELO-TIME-RUSH.md.
import * as X from './dark-extra.mjs';
import { jackpotChance, paylines, earnChest, readyCount, rollRarity, RARITY, addBadge, albumAdd, dayOf } from './dark-extra.mjs';
import { roll } from '../ui.mjs';
export * from './dark-extra.mjs';
export const SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'];
export const JACK = '7️⃣';
export const START_COINS = 1000, SPIN_COST = 10, WIN = 25, LDW = 4, JACKPOT = 777, SAVE_COST = 1000, CHEST_COST = 500, EXTRA_ROUND = 100, HAPPY_MS = 15 * 60e3;
export const P = { jackpot: 0.02, surprise: 0.15, near: 0.15, ldw: 0.7 };
export const WINS = [[20, 0.5], [40, 0.3], [75, 0.15], [150, 0.05]]; // variedad de premios: antes todo pagaba 25
// Economía v3 (t82u): el cofre ya no se llena con fichas (los multiplicadores apilados inflaban: un bot rápido abría 10+ cofres por
// ronda con la meta de 600) sino con «puntos de cofre» por nivel de premio y metas: ~0,6 cofres/ronda un humano medio, ~1,4 un bot rápido.
export const CHEST_GOAL = 1000, CHEST_PTS = { small: 10, medium: 20, big: 40, mega: 80 }, WELCOME = 150, BOOST_MS = 5000, BOOST_MULT = 3, FINAL_MS = 5000, MAX_MULT = 6, GOLDEN_WORD = 3, CHAIN_STEP = 200, CHAIN_MAX = 5, HAT = 3;
export const SURPRISE = [2, 3, 5];
/** Chest points for a spin: only real prizes (≥ 20 fichas or a jackpot) count, by tier. */
export const chestPoints = s => (s.kind === 'jackpot' || s.kind === 'welcome' || s.payout >= 20 ? CHEST_PTS[s.tier] : 0);

export function createDarkState(saved = {}) {
  return { coins: START_COINS, streak: 0, lastDay: null, lostStreak: 0, freeChestDay: null, badges: [], happyUntil: 0, spins: 0, jackpots: 0, nears: 0, disguised: 0, chests: 0,
    chestProgress: 0, slots: [], chain: 0, todayDay: null, todayN: 0, best: 0, dry: 0, ...saved };
}
/** Local day number (so streaks follow the player's calendar day). */
export const dayNum = dayOf;
export const msToTomorrow = t => (dayNum(t) + 1) * 864e5 + new Date(t).getTimezoneOffset() * 60000 - t;

/** One slot spin per answer. Chance is NOT tied only to the answer: jackpot and surprise multipliers can land on a miss.
 *  v3: dry = spins since the last jackpot (n.º 11 pity), hot = real hit streak 0…1 (n.º 24), lines = 5 paylines (n.º 33). */
export function spin(rnd, { ok, flash = 1, happy = 1, bonus = 1, dry = 0, hot = 0, lines = false } = {}) {
  const pick = () => SYMBOLS[Math.floor(rnd() * (SYMBOLS.length - 1))]; // any symbol but 7
  let kind, base, reels;
  if (rnd() < jackpotChance(P.jackpot, dry)) { kind = 'jackpot'; base = JACKPOT; reels = [JACK, JACK, JACK]; }
  else if (ok) { kind = 'win'; const s = pick(); reels = [s, s, pick()]; let r = rnd(); if (hot) r = Math.min(0.999, r + hot * 0.35); base = WINS.find(([, p]) => (r -= p) < 0)?.[0] ?? WIN; }
  else if (rnd() < P.ldw) { kind = 'ldw'; base = LDW; reels = [pick(), pick(), pick()]; }
  else { kind = 'lose'; base = 0; reels = [pick(), pick(), pick()]; }
  const wantNear = kind !== 'jackpot' && rnd() < P.near;
  const mult = rnd() < P.surprise ? SURPRISE[Math.floor(rnd() * SURPRISE.length)] : 1;
  const total = Math.min(MAX_MULT, Math.max(flash, 1) * happy * bonus);
  const pl = lines ? paylines(rnd) : { lit: [], pay: 0 };
  const payout = Math.round(base * mult * total) + pl.pay, net = payout - SPIN_COST;
  const near = wantNear && payout < 75; // a «near jackpot» next to a big payout contradicts itself (diagnóstico t81u)
  if (near) reels = [JACK, JACK, SYMBOLS[SYMBOLS.length - 2]]; // two sevens, the third stops one symbol short
  return { kind, reels, near, mult, payout, net, lines: pl.lit, linePay: pl.pay, tier: tierOf(payout, kind), celebrate: payout > 0, disguised: payout > 0 && net < 0 };
}
/** Celebration scale (n.º 3): the size of the party follows the size of the prize, so it never habituates. */
export function tierOf(payout, kind) {
  if (kind === 'jackpot' || kind === 'welcome' || payout >= 200) return 'mega';
  return payout >= 75 ? 'big' : payout >= 30 ? 'medium' : 'small';
}
/** n.º 1: the first correct answer of a session always pays a big, labelled welcome prize. */
export const welcomeSpin = () => ({ kind: 'welcome', reels: [JACK, JACK, JACK], near: false, mult: 1, payout: WELCOME, net: WELCOME - SPIN_COST, lines: [], linePay: 0, tier: 'mega', celebrate: true, disguised: false });
/** n.º 2 + n.º 28: chest points (chestPoints + goals) fill the bar; a full bar puts a chest into a slot. Returns chests completed. */
export function addProgress(st, amount, rnd = Math.random) {
  st.chestProgress += Math.max(0, amount); let n = 0;
  while (st.chestProgress >= CHEST_GOAL) { st.chestProgress -= CHEST_GOAL; earnChest(st, rnd); n++; }
  return n;
}
export const chestLeft = st => Math.max(0, CHEST_GOAL - st.chestProgress);
/** n.º 6: chained rounds pay a growing bonus (100, 200, … up to 500). */
export const chainBonus = n => Math.min(CHAIN_MAX, Math.max(0, n)) * CHAIN_STEP;
/** n.º 12: three rounds the same day put a «hat-trick» chest (rara or better) into a slot. */
export function hatTrick(st, now, rnd = Math.random) {
  const d = dayNum(now); if (st.todayDay !== d) { st.todayDay = d; st.todayN = 0; st.todayMs = 0; }
  st.todayN++; if (st.todayN === HAT) { earnChest(st, rnd, 1); return true; } return false;
}
/** n.º 8: three visible session goals (easy, medium, hard), each checked against the shared learning engine's counters. */
export const GOALS = [
  [{ id: 'h8', text: '8 aciertos', ok: g => g.hits >= 8 }, { id: 'p2', text: '2 PERFECT', ok: g => g.perfects >= 2 }],
  [{ id: 'f2', text: 'Llega a ×2', ok: g => g.fire >= 2 }, { id: 'r1', text: 'Recupera 1 error', ok: g => g.recovered >= 1 }, { id: 'h12', text: '12 aciertos', ok: g => g.hits >= 12 }],
  [{ id: 'f3', text: 'Llega a ×3', ok: g => g.fire >= 3 }, { id: 's6', text: '6.000 pts', ok: g => g.score >= 6000 }, { id: 'h16', text: '16 aciertos', ok: g => g.hits >= 16 }],
];
export const pickGoals = rnd => GOALS.map(tier => ({ ...tier[Math.floor(rnd() * tier.length)], done: false }));
export const GOAL_REWARD = 80, GOALS_ALL = 150; // chest points
/** Goals reached after an answer; marks them done and returns [newlyDone…]. */
export function checkGoals(goals, g) { const out = []; for (const x of goals) if (!x.done && x.ok(g)) { x.done = true; out.push(x); } return out; }
/** n.º 10: live distance to the next simulated player. */
export function rankInfo(score, best, day = 0) {
  const rivals = fakeBoard(0, best, day).filter(x => x.fake); // rivals fixed by your best, so passing them is real progress
  const above = rivals.filter(x => x.score > score).sort((x, y) => x.score - y.score)[0];
  return { rank: rivals.filter(x => x.score > score).length + 1, gap: above ? above.score - score : 0, name: above?.name || null };
}
/** free = cascade spin (n.º 26) costs nothing. Tracks spins without a jackpot for the pity counter (n.º 11). */
export function applySpin(st, s, { free = false } = {}) {
  const cost = !free && st.coins >= SPIN_COST ? SPIN_COST : 0; // never below zero: free spins when broke
  st.coins += s.payout - cost; st.spins++; if (s.kind === 'jackpot') { st.jackpots++; st.dry = 0; } else st.dry = (st.dry || 0) + 1;
  if (s.near) st.nears++; if (s.disguised) st.disguised++;
  return st.coins;
}

/** Daily streak with loss: 'new' | 'today' | 'continue' | 'broken'. */
export function streakStatus(st, now) {
  if (st.lastDay == null) return 'new';
  const d = dayNum(now) - st.lastDay; return d <= 0 ? 'today' : d === 1 ? 'continue' : 'broken';
}
export function playDay(st, now) {
  const s = streakStatus(st, now);
  if (s === 'today') return st.streak;
  if (s === 'broken') { st.lostStreak = 0; st.streak = 0; }
  st.streak += 1; st.lastDay = dayNum(now); return st.streak;
}
/** «Salvar racha» with coins: pretends you played yesterday. */
export function saveStreak(st, now) {
  if (streakStatus(st, now) !== 'broken' || st.coins < SAVE_COST || !st.streak) return false;
  st.coins -= SAVE_COST; st.lastDay = dayNum(now) - 1; return true;
}

export const BADGES = ['Corona de neón', 'As dorado', 'Dado de fuego', 'Trébol plateado', 'Diamante KELO'];
/** Loot box: a ready slot (n.º 28), the free daily one, or one paid with fichas earned by playing. Never purchasable with money.
 *  Odds are shown in the UI and a legendary is guaranteed every 20 chests (n.º 47); repeated badges become dust (n.º 46). */
export function openChest(st, rnd, { free = false, ready = false, now = Date.now() } = {}) {
  let i;
  if (ready) { const k = (st.slots || []).findIndex(x => x.got >= x.need); if (k < 0) return null; i = st.slots.splice(k, 1)[0].r; }
  else if (free) { if (!dailyChestReady(st, now)) return null; st.freeChestDay = dayNum(now); i = rollRarity(st, rnd); }
  else { if (st.coins < CHEST_COST) return null; st.coins -= CHEST_COST; i = rollRarity(st, rnd); }
  const [rarity, , coins] = RARITY[i], badge = i >= 2 ? BADGES[Math.floor(rnd() * BADGES.length)] : null;
  st.coins += coins; st.chests++; const got = badge ? addBadge(st, badge, rarity) : null; const series = albumAdd(st, rarity);
  return { rarity, coins, badge, dust: got === 'dust', series, near: i === 2 }; // épica = «¡casi legendaria!»
}
export const dailyChestReady = (st, now) => st.freeChestDay !== dayNum(now);
export const chestsReady = st => readyCount(st);

/** In-session flash event: a ×3 coin window of 8 s at a random moment. */
export const planFlash = rnd => ({ at: 8000 + Math.floor(rnd() * 20000), dur: 8000, mult: 3 });

/** Leaderboard of FICTITIOUS players (labelled «simulado» in the UI). */
const NAMES = ['Valeria_77', 'TheRealMax', 'Sofi.ok', 'JuanPro', 'Lu_Rush', 'NeoCarlos', 'Mia★', 'DaniFire', 'Ari_EN'];
export function fakeBoard(score, best, day = 0) {
  let s = (day * 9301 + 49297) % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const top = Math.max(score, best, 1500);
  const rows = NAMES.slice(0, 7).map((n, i) => ({ name: n, score: Math.round(top * (1.45 - i * 0.12) * (0.95 + r() * 0.1) / 10) * 10, fake: true }));
  rows.push({ name: 'Tú', score, you: true });
  return rows.sort((a, b) => b.score - a.score).map((x, i) => ({ ...x, rank: i + 1 }));
}

const fmt = ms => { const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
export { fmt };

// ───────────────────────── UI layer (DOM only inside functions) ─────────────────────────
const MSG = {
  small: ['+{p}', '¡Bien! +{p}', 'Tintín +{p}', '+{p} fichas'],
  medium: ['¡GANASTE +{p}!', '¡Buena! +{p}', '¡Ding! +{p}'],
  big: ['¡PREMIAZO +{p}!', '¡BOOM! +{p}', '¡GRANDE! +{p}'],
  mega: ['💰 ¡MEGA PREMIO +{p}!'],
};
const RCOL = ['#8E8AA8', '#3D8BFF', '#B04BFF', '#FFD54A'];
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
/** deps: memory()/corpus()/isMastered read the shared learning state (never written here). */
export function createDark({ $, audio, fx, rnd, load, save, startOneMore, now = () => Date.now(), memory = () => ({ items: {} }), corpus = () => [], isMastered = () => false }) {
  const st = createDarkState(load()); let flash = null, t0 = 0, spinTok = 0, timer = 0, oneMoreT = 0, chained = false;
  let welcomed = false, boostUntil = 0, goals = [], lastRank = 0, finalOn = false, hatNow = false;
  // v3 per-round state
  let curG = null, marks = [], cascade = 0, lastAnswerT = 0, lastWon = false, ghostRun = [], rival = null, rivalPassed = false, dnUsed = false, coins0 = 0;
  let remind = null, frenzyOn = false, resumeUntil = 0, start2Until = 0, boost5Until = 0, resumeNext = false, picks = new Set(), tickerI = 0, tickerAt = 0, lastSec = -1, news = [], rivalWon = false;
  const persist = () => save(st);
  const T = () => now();
  const mastered = () => corpus().filter(x => isMastered(memory(), x.id)).length;
  const coins = () => { const f = n => n.toLocaleString('es'); for (const id of ['dkCoins', 'dkCoinsG', 'dkCoinsE']) roll($(id), st.coins, { fmt: f }); };
  const screen = (color = '#FFD54A') => { const s = $('dkScreen'); s.style.background = color; s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); };
  const pct = () => Math.round(st.chestProgress / CHEST_GOAL * 100);
  const sym = s => X.skinSym(st, s, SYMBOLS);
  const bar = () => {
    const p = pct(), rc = X.readyCount(st); $('dkChestFill').style.width = p + '%';
    $('dkChestL').textContent = `🎁 ${st.chestProgress}/${CHEST_GOAL} · ranuras ${(st.slots || []).length}/${X.SLOTS}` + (rc ? ` · ${rc} listo${rc > 1 ? 's' : ''}` : '');
    $('dkChestBar').classList.toggle('hot', p >= 80);
  };
  const ready = () => { const n = X.readyCount(st); for (const id of ['dkReadyI', 'dkReadyE']) { $(id).hidden = !n; $(id).textContent = `🎁 ABRIR COFRE LISTO (${n})`; } };
  const endGoal = () => {
    const left = chestLeft(st), n = X.readyCount(st), locked = (st.slots || []).find(x => x.got < x.need); $('dkEndFill').style.width = pct() + '%';
    $('dkEndGoal').textContent = n ? `🎁 ¡Tienes ${n} cofre${n > 1 ? 's' : ''} para abrir!` : locked ? `🔒 ¡Te faltan ${locked.need - locked.got} aciertos para abrir tu cofre ${X.RARITY[locked.r][0]}!` : `🎁 ¡Te faltan ${left} puntos para el cofre!`;
    $('dkHat').textContent = `Hoy ${Math.min(HAT, st.todayDay === dayNum(T()) ? st.todayN : 0)}/${HAT} rondas · el ${HAT}.º te da un cofre hat-trick`;
  };
  const goalsUI = () => {
    const s = curG ? X.starsOf(curG) : 0, nx = curG ? X.nextStar(curG.score) : X.STARS[0];
    const st3 = el('b', '★'.repeat(s) + '☆'.repeat(3 - s) + (nx ? ` ${(nx / 1000).toLocaleString('es')}k` : ''), 'stars'); st3.dataset.testid = 'stars-live';
    $('dkGoals').replaceChildren(...goals.map(x => { const b = el('b', (x.done ? '✓ ' : '○ ') + x.text); if (x.done) b.className = 'done'; return b; }), st3);
  };
  const lives = () => {
    const n = X.livesNow(st, T()), nx = X.nextLifeMs(st, T());
    const txt = `${'❤️'.repeat(n)}${'🖤'.repeat(X.LIVES - n)}${nx ? ` · +1 en ${fmt(nx)}` : ' · vidas llenas'}`;
    $('dkLives').textContent = txt; $('dkLivesE').textContent = txt;
    $('dkRefill').hidden = n >= X.LIVES; $('dkRefill').textContent = `❤️ Recargar vidas · ${X.REFILL} 🪙`; $('dkRefill').disabled = st.coins < X.REFILL;
    return n;
  };
  /* t83u: Cofres/Progreso/Tienda are iOS bottom sheets (own scroll, grabber, «Listo»); «Jugar» stays as the snap carousel */
  let closeSheets = () => {};
  function tabs() {
    const panes = [...document.querySelectorAll('.dk-pane')], scrim = $('dkScrim');
    const show = tab => { for (const b of $('dkTabs').children) b.classList.toggle('on', b.dataset.tab === tab);
      for (const p of panes) p.hidden = p.dataset.pane !== 'play' && p.dataset.pane !== tab;
      scrim.hidden = tab === 'play'; document.body.classList.toggle('dk-sheet-open', tab !== 'play'); };
    for (const p of panes) { if (p.dataset.pane === 'play' || p.classList.contains('dk-sheet')) continue;
      p.classList.add('dk-sheet'); p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
      const h = el('div', ''); h.className = 'dk-sheethead'; const g = el('i', ''); g.className = 'dk-grabber';
      const t = el('b', $('dkTabs').querySelector(`[data-tab=${p.dataset.pane}]`).textContent);
      const x = el('button', 'Listo'); x.type = 'button'; x.className = 'dk-sheetx'; x.dataset.testid = `sheet-close-${p.dataset.pane}`; x.onclick = () => show('play');
      h.append(g, t, x); p.prepend(h); document.body.append(p); }
    closeSheets = () => show('play');
    $('dkTabs').onclick = e => { const t = e.target.closest('button'); if (t) show(t.dataset.tab); };
    scrim.onclick = closeSheets; document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); });
  }
  function boostersUI() {
    $('dkBoosters').replaceChildren(...Object.entries(X.BOOSTERS).map(([id, b]) => { const x = el('button', `${b.label} · ${b.cost}`, 'dk-chip' + (picks.has(id) ? ' on' : '')); x.type = 'button'; x.dataset.testid = 'booster-' + id;
      x.onclick = () => { picks.has(id) ? picks.delete(id) : picks.add(id); boostersUI(); }; return x; }));
  }
  function slotsUI() {
    $('dkSlots').replaceChildren(...Array.from({ length: X.SLOTS }, (_, i) => { const s = (st.slots || [])[i]; const d = el('div', s ? (s.got >= s.need ? '🎁 ¡LISTO!' : `🔒 ${s.got}/${s.need}`) : 'vacía', 'dk-slotbox' + (s ? ' r' + s.r : ''));
      if (s) d.prepend(el('small', X.RARITY[s.r][0])); return d; }));
    $('dkOdds').textContent = 'Probabilidades: ' + X.RARITY.map(([n, p]) => `${n} ${Math.round(p * 100)} %`).join(' · ') + ` · legendaria garantizada en ${X.pityLeft(st)} cofres`;
    const all = Object.values(X.SERIES).flat(), have = st.album || [];
    $('dkAlbum').replaceChildren(el('small', `Álbum ${have.length}/${all.length}`), ...Object.entries(X.SERIES).map(([n, keys]) => { const r = el('p', n + ': ', 'dk-series'); keys.forEach(k => r.append(el('span', have.includes(k) ? (k.length > 3 ? k.slice(0, 4) : k) : '▢', have.includes(k) ? 'got' : ''))); return r; }));
    const missing = BADGES.filter(b => !(st.badges || []).includes(b)); $('dkCraftSel').replaceChildren(...missing.map(b => el('option', b)));
    $('dkCraft').textContent = `⚗️ Fabricar · ${X.CRAFT} polvo (tienes ${st.dust || 0})`; $('dkCraft').disabled = !missing.length || (st.dust || 0) < X.CRAFT;
    $('dkBadges').textContent = (st.badges || []).length ? 'Insignias: ' + st.badges.join(' · ') : '';
  }
  function progUI() {
    const node = Math.min(X.PATH_NODES, Math.floor((st.pathXp || 0) / X.NODE_HITS)), nextBoss = Math.min(X.PATH_NODES, (Math.floor(node / X.BOSS_EVERY) + 1) * X.BOSS_EVERY);
    $('dkPath').textContent = `🗺️ Camino KELO · nodo ${node}/${X.PATH_NODES} · jefe con cofre en el nodo ${nextBoss}`; $('dkPathFill').style.width = node / X.PATH_NODES * 100 + '%';
    const pass = st.pass && st.pass.season === X.monthOf(T()) ? st.pass : { xp: 0 }, lvl = Math.min(X.PASS_LEVELS, Math.floor(pass.xp / X.PASS_XP));
    $('dkPass').textContent = `🎟️ Pase de temporada (gratis) · nivel ${lvl}/${X.PASS_LEVELS} · ${pass.xp % X.PASS_XP}/${X.PASS_XP} aciertos al siguiente`; $('dkPassFill').style.width = (pass.xp % X.PASS_XP) / X.PASS_XP * 100 + '%';
    const lg = X.leagueState(st, T()), board = X.leagueBoard(lg, lg.week, X.weekFrac(T())), me = board.find(x => x.you);
    $('dkLeague').textContent = `🏆 Liga ${X.LEAGUES[lg.tier]} (simulada) · puesto ${me.rank}/${X.LEAGUE_SIZE} · ${me.zone === 'down' ? '⚠️ ZONA DE DESCENSO' : me.zone === 'up' ? '⬆️ zona de ascenso' : 'zona segura'}${lg.last ? (lg.last > 0 ? ' · ¡subiste!' : ' · bajaste') : ''}`;
    $('dkLeagueBoard').replaceChildren(...board.filter(x => x.rank <= 2 || Math.abs(x.rank - me.rank) <= 1 || x.rank === X.LEAGUE_SIZE - X.RELEGATE + 1).map(x => { const li = el('li', `${x.rank}. ${x.name} · ${x.pts.toLocaleString('es')}`, (x.you ? 'you ' : '') + x.zone); return li; }));
    const gd = X.garden(memory(), corpus(), isMastered, T());
    $('dkGarden').textContent = gd.length ? `💎 Jardín: ${gd.map(x => (x.lit ? '💎' : '◇')).join('')} (${gd.filter(x => !x.lit).length} apagadas: repásalas)` : '💎 Jardín vacío: cada palabra dominada será una gema';
    const m = mastered(); $('dkPrestige').hidden = !X.canPrestige(st, m); $('dkPrestige').textContent = `✨ PRESTIGIO ${(st.prestige || 0) + 1}: fichas +10 % para siempre`;
  }
  function shopUI() {
    $('dkSkins').replaceChildren(...Object.entries(X.SKINS).map(([id, s]) => { const own = (st.skins || ['clasico']).includes(id); const b = el('button', `${s.sym.slice(0, 3).join('')} ${s.label}${own ? (st.skin === id || (!st.skin && id === 'clasico') ? ' ✓' : '') : ' · ' + s.cost}`, 'dk-chip' + (st.skin === id ? ' on' : '')); b.type = 'button'; b.dataset.testid = 'skin-' + id;
      b.onclick = () => { if (X.buySkin(st, id)) { persist(); coins(); shopUI(); audio.play('dk.coins', { n: 4 }); } }; return b; }));
    $('dkAvatars').replaceChildren(...X.AVATARS.map(a => { const own = (st.avatars || ['😎']).includes(a); const b = el('button', a + (own ? '' : ' ' + X.AVATAR_COST), 'dk-chip' + ((st.avatar || '😎') === a ? ' on' : '')); b.type = 'button';
      b.onclick = () => { if (X.buyAvatar(st, a)) { persist(); coins(); shopUI(); $('dkAvatar').textContent = a; } }; return b; }));
    $('dkAvatar').textContent = st.avatar || '😎';
  }
  function intro() {
    coins(); ready(); bar(); lives(); const ss = streakStatus(st, T());
    $('dkStreak').textContent = (ss === 'broken' && st.streak ? `💔 Perdiste tu racha de ${st.streak} días` : `🔥 Racha: ${st.streak} ${st.streak === 1 ? 'día' : 'días'}${ss === 'continue' ? ' · ¡juega hoy o la pierdes!' : ''}`)
      + ` · 🧊×${st.freezes || 0}` + (X.MILESTONES.find(([d]) => d > st.streak) ? ` · hito ${X.MILESTONES.find(([d]) => d > st.streak)[0]}` : '');
    $('dkSave').hidden = !(ss === 'broken' && st.streak > 0); $('dkSave').disabled = st.coins < SAVE_COST;
    $('dkChest').disabled = st.coins < CHEST_COST;
    const p = X.pendingOffer(st, T()); $('dkResume').hidden = !p; if (p) $('dkResume').textContent = `▶ Ronda a medias: te quedaban ${Math.round(p.left / 1000)} s · continúa con ×2`;
    const c = X.dailyChallenge(dayNum(T())); $('dkChallenge').textContent = `🎯 Desafío de hoy (igual para todos): ${c.hits} aciertos con ≥${Math.round(c.acc * 100)} % ${st.challengeDay === c.day ? '· ✓ hecho' : '· cofre doble'}`;
    const dw = X.dangerWords(memory(), corpus(), T()); $('dkDanger').textContent = dw.length ? `⚠️ Palabras a punto de olvidarse: ${dw.join(', ')} · sálvalas por +40 🪙` : '';
    const back = X.returnBonus(st, T()); $('dkReturn').hidden = !back; if (back) $('dkReturn').textContent = `👋 ¡Volviste tras ${back.away} días! Al jugar: +${back.coins} fichas y un cofre`;
    $('dkRemind').hidden = !remind || streakStatus(st, T()) === 'today'; if (remind) $('dkRemind').textContent = `⏰ Tu racha de ${remind.streak} días vence en ${fmt(remind.ms - (T() - remind.at))}: juega hoy`;
    boostersUI(); slotsUI(); progUI(); shopUI();
    clearInterval(timer); const tick = () => {
      $('dkDaily').disabled = !dailyChestReady(st, T());
      $('dkDaily').textContent = dailyChestReady(st, T()) ? '🎁 ¡COFRE GRATIS DE HOY!' : `🎁 Próximo gratis en ${fmt(msToTomorrow(T()))}`;
      const wheelOk = st.wheelDay !== dayNum(T()); $('dkWheelBtn').textContent = wheelOk ? '🎡 ¡RULETA DIARIA!' : `🎡 Ruleta en ${fmt(msToTomorrow(T()))}`; $('dkWheelBtn').disabled = !wheelOk;
      if (remind) $('dkRemind').textContent = `⏰ Tu racha de ${remind.streak} días vence en ${fmt(remind.ms - (T() - remind.at))}: juega hoy`;
      const h = st.happyUntil - T(), hh = X.happyHour(st, T());
      const txt = h > 0 ? `⚡ FICHAS ×2 · termina en ${fmt(h)}` : hh ? (hh.active ? `⚡ TU HORA FELIZ (${hh.hour}:00) ×2 · quedan ${fmt(hh.endsIn)}` : `⚡ Tu hora feliz ×2 empieza en ${fmt(hh.startsIn)}`) : '';
      $('dkHappy').hidden = !txt; $('dkHappy').textContent = txt; $('dkHappyE').textContent = txt; lives();
    }; tick(); timer = setInterval(tick, 1000);
  }
  /** n.º 30 slow reveal: the chest glows in its rarity color for 1.2 s with rising ticks, then opens. */
  function chest(kind) {
    const c = kind === 'ready' ? openChest(st, rnd, { ready: true }) : openChest(st, rnd, { free: kind === 'free', now: T() }); if (!c) return; persist();
    const i = X.RARITY.findIndex(x => x[0] === c.rarity);
    for (const id of ['dkChestOut', 'dkChestOutE']) { const out = $(id); out.hidden = false; out.className = 'dk-chestout reveal'; out.style.setProperty('--rc', RCOL[i]); out.textContent = '🎁 …'; }
    audio.play('dk.suspense');
    setTimeout(() => {
      for (const id of ['dkChestOut', 'dkChestOutE']) { const out = $(id); out.className = 'dk-chestout r' + i;
        out.textContent = `Cofre ${c.rarity.toUpperCase()} · +${c.coins} fichas${c.badge ? ' · ' + c.badge + (c.dust ? ' (repetida → polvo)' : '') : ''}${c.series ? ' · ¡' + c.series + ' completa!' : ''}${c.near ? ' · ¡CASI LEGENDARIO!' : ''}`; }
      audio.play('dk.chest', { rarity: c.rarity }); screen(c.rarity === 'legendaria' ? '#FFD54A' : RCOL[i]); fx.rain(c.rarity === 'común' ? 25 : 70); coins(); intro(); endGoal();
    }, 1200);
  }
  function wheelUI() {
    const W = $('dkWheel'); W.replaceChildren(...X.WHEEL.map((v, i) => { const s = el('span', v === 5000 ? '💰5000' : String(v)); s.style.transform = `rotate(${i * 45 + 22.5}deg) translateY(-92px)`; return s; }));
    $('dkWheelOut').textContent = ''; $('dkWheelGo').disabled = st.wheelDay === dayNum(T()); W.style.transition = 'none'; W.style.transform = 'rotate(0deg)'; $('dkWheelBox').hidden = false;
  }
  $('dkWheelBtn').onclick = wheelUI; $('dkWheelClose').onclick = () => { $('dkWheelBox').hidden = true; intro(); };
  $('dkWheelGo').onclick = () => {
    const r = X.spinWheel(st, rnd, T()); if (!r) return; persist(); $('dkWheelGo').disabled = true; audio.play('dk.spin'); audio.play('dk.suspense');
    const W = $('dkWheel'); void W.offsetWidth; W.style.transition = 'transform 2.6s cubic-bezier(.16,1,.3,1)'; W.style.transform = `rotate(${r.angle}deg)`;
    setTimeout(() => { $('dkWheelOut').textContent = `+${r.prize} fichas${r.near ? ' · ¡CASI EL 💰5000!' : ''}`; audio.play(r.prize >= 1000 ? 'dk.jackpot' : r.near ? 'dk.near' : 'dk.coins', { n: 6 }); screen(r.near ? '#FF2E88' : '#FFD54A'); coins(); }, 2700);
  };
  $('dkChest').onclick = () => chest('paid'); $('dkDaily').onclick = () => chest('free');
  $('dkReadyI').onclick = () => chest('ready'); $('dkReadyE').onclick = () => chest('ready');
  $('dkSave').onclick = () => { if (saveStreak(st, T())) { persist(); audio.play('dk.coins', { n: 6 }); intro(); } };
  $('dkRefill').onclick = () => { if (X.refillLives(st, T())) { persist(); audio.play('dk.coins', { n: 8 }); intro(); oneMoreLabel(); } };
  $('dkResume').onclick = () => { resumeNext = true; $('start').click(); };
  $('dkCraft').onclick = () => { if (X.craft(st, $('dkCraftSel').value)) { persist(); audio.play('dk.chest'); slotsUI(); } };
  $('dkPrestige').onclick = () => { if (X.prestige(st, mastered())) { persist(); screen('#FFD54A'); fx.rain(90); audio.play('dk.jackpot'); progUI(); } };
  $('dkShare').onclick = async () => { const s = $('dkShare').dataset.text || ''; try { await navigator.clipboard.writeText(s); $('dkShare').textContent = '✓ Copiado'; } catch { $('dkShare').textContent = '✓ Listo (copia manual)'; } $('dkShare').title = s; };
  $('dkPause').onclick = () => { clearInterval(oneMoreT); st.chain = 0; st.coins += X.PAUSE_BONUS; persist(); coins(); $('dkPause').hidden = true; $('dkNoMore').hidden = true; $('dkOneMore').textContent = 'UNA MÁS'; screen('#7CFFB2'); $('dkNews').textContent = `🌙 Buen cierre: +${X.PAUSE_BONUS} fichas. ¡Hasta mañana!`; };
  $('dkDouble').onclick = () => {
    if (dnUsed) return; dnUsed = true; const r = X.doubleOrNothing(st, st.coins - coins0, rnd); $('dkDouble').hidden = true; if (!r) return; persist(); coins();
    $('dkMsg').textContent = r.win ? `🎲 ¡DOBLE! +${r.amount}` : `🎲 NADA… −${r.amount}`; $('dkMsg').className = 'dk-msg dk-only ' + (r.win ? 'jackpot' : 'ldw'); news.push(r.win ? `🎲 Doble o nada: +${r.amount}` : `🎲 Doble o nada: −${r.amount}`);
    if (r.win) { audio.play('dk.jackpot'); screen('#FFD54A'); fx.rain(60); } else { audio.play('dk.near'); screen('#FF2E88'); }
  };
  $('dkOneMore').onclick = () => go(false);
  $('dkNoMore').onclick = () => { clearInterval(oneMoreT); st.chain = 0; persist(); $('dkOneMore').textContent = 'UNA MÁS'; $('dkNoMore').hidden = true; };
  tabs();
  function go(auto) { clearInterval(oneMoreT); if (X.livesNow(st, T()) < 1) { if (!auto && X.refillLives(st, T())) persist(); else { oneMoreLabel(); return; } } chained = true; startOneMore(auto); }
  function oneMoreLabel() {
    const n = X.livesNow(st, T()); if (n > 0) return false;
    $('dkOneMore').textContent = st.coins >= X.REFILL ? `💔 SIN VIDAS · RECARGAR ${X.REFILL} 🪙 Y JUGAR` : `💔 SIN VIDAS · +1 en ${fmt(X.nextLifeMs(st, T()))}`; return true;
  }
  function rank(g) {
    const r = rankInfo(g.score, st.best, dayNum(T()));
    if (lastRank && r.rank < lastRank) { $('dkRank').classList.remove('up'); void $('dkRank').offsetWidth; $('dkRank').classList.add('up'); audio.play('dk.flash'); tickerI = 0; tickerAt = 0; }
    lastRank = r.rank; return r;
  }
  /** One-line ticker under the goals (keeps the iPhone layout): rank · ghost · rival · league · 85 % zone · challenge. */
  function ticker(g, t, force) {
    if (!force && t - tickerAt < 2200) return; tickerAt = t;
    const elp = t - t0, sec = Math.floor(elp / 1000), r = rankInfo(g.score, st.best, dayNum(T())), z = X.zoneOf(marks), c = X.dailyChallenge(dayNum(T()));
    const items = [
      ['rank', r.gap ? `🏁 Puesto ${r.rank} · a ${r.gap.toLocaleString('es')} pts de ${r.name}` : '🏁 ¡Vas primero!'],
      ['ghost', st.ghost ? `👻 Tu mejor ronda: ${g.score - X.ghostAt(st.ghost, sec) >= 0 ? 'vas +' : 'vas '}${(g.score - X.ghostAt(st.ghost, sec)).toLocaleString('es')}` : '👻 Esta ronda será tu fantasma'],
      ['rival', `${rival.avatar} ${rival.name} ${X.rivalScore(rival, elp).toLocaleString('es')} · tú ${g.score >= X.rivalScore(rival, elp) ? 'delante' : 'detrás'}`],
      ['league', (() => { const lg = X.leagueState(st, T()), me = X.leagueBoard({ ...lg, pts: lg.pts + g.score }, lg.week, X.weekFrac(T())).find(x => x.you); return `🏆 Liga ${X.LEAGUES[lg.tier]}: puesto ${me.rank}${me.zone === 'down' ? ' · ⚠️ DESCENSO' : ''}`; })()],
      ['zone', z ? `🎯 Zona 85 %: ${Math.round(z.acc * 100)} %${z.inZone ? ' · ¡EN ZONA! +' + X.ZONE_BONUS + '/acierto' : ''}` : '🎯 Zona 85 %: calentando'],
      ['challenge', `📅 Desafío: ${g.hits}/${c.hits} aciertos`],
    ];
    const [kind, text] = items[tickerI++ % items.length]; $('dkRank').textContent = text; $('dkRank').dataset.kind = kind;
  }
  /** Adds chest points, celebrating chests completed. */
  function progress(amount) {
    const before = (st.slots || []).length, n = addProgress(st, amount, rnd); bar();
    if (n) { $('dkChestBar').classList.remove('pop'); void $('dkChestBar').offsetWidth; $('dkChestBar').classList.add('pop'); audio.play('dk.chest'); screen('#B04BFF'); fx.rain(40);
      $('dkMsg').textContent = (st.slots || []).length > before ? '🎁 ¡COFRE GANADO! a tu ranura' : `🎁 Ranuras llenas: +${X.OVERFLOW} fichas (¡ábrelas!)`; }
    return n;
  }
  function earn(min, why) { const r = earnChest(st, rnd, min); news.push(r.overflow ? `${why}: ranuras llenas → +${X.OVERFLOW} 🪙` : `${why}: cofre ${X.RARITY[r.rarity][0]} a tu ranura`); return r; }
  function setFrenzy(on) { frenzyOn = on; document.body.classList.toggle('dk-frenzy', on); audio.setTempo?.(on ? X.FRENZY_TEMPO : 1); }
  return {
    id: 'dark', label: 'Dark', theme: '#05030A',
    enter() { if (!remind) { const r = X.streakReminder(st, T()); if (r) { remind = { ...r, at: T() }; persist(); } } intro(); endGoal(); }, /* n.º 35: in-page only, once a day */ leave() { closeSheets(); clearInterval(timer); clearInterval(oneMoreT); setFrenzy(false); $('dkWheelBox').hidden = true; },
    intro,
    /** n.º 34: a round costs one life. */
    canStart() { if (X.useLife(st, T())) { persist(); return true; } persist(); lives(); oneMoreLabel(); $('dkMsg').textContent = ''; return false; },
    start(g) {
      clearInterval(timer); clearInterval(oneMoreT); news = [];
      const back = X.returnBonus(st, T()); const froze = X.applyFreezes(st, T());
      playDay(st, T()); t0 = g.start; flash = planFlash(rnd); curG = g;
      welcomed = false; boostUntil = 0; finalOn = false; lastRank = 0; hatNow = hatTrick(st, T(), rnd);
      marks = []; cascade = 0; lastAnswerT = 0; lastWon = false; ghostRun = []; dnUsed = false; rivalPassed = false; lastSec = -1; tickerI = 0; tickerAt = 0;
      rival = X.rivalPlan(st.best, dayNum(T())); resumeUntil = 0; start2Until = 0; boost5Until = 0; setFrenzy(false); $('dkDouble').hidden = true;
      let bonus = 0, lines = [];
      if (chained) { st.chain++; bonus = chainBonus(st.chain); st.coins += bonus; chained = false; } else st.chain = 0;
      if (bonus) lines.push(`CADENA ×${st.chain} · +${bonus} fichas`); if (hatNow) lines.push('🎩 HAT-TRICK: cofre ganado');
      if (back) { st.coins += back.coins; earnChest(st, rnd, back.rarity); lines.push(`👋 ¡Bienvenido de nuevo! +${back.coins} y cofre`); }
      if (froze) lines.push(`🧊 Congelador usado: racha salvada`);
      const ms = X.streakMilestone(st); if (ms) { earnChest(st, rnd, ms.rarity); X.addBadge(st, ms.badge, 'épica'); lines.push(`🔥 HITO ${ms.days} DÍAS: cofre + ${ms.badge}`); }
      if (resumeNext) { const p = X.pendingOffer(st, T()); if (p) { resumeUntil = t0 + p.left; lines.push(`▶ Ronda retomada: ×2 por ${Math.round(p.left / 1000)} s`); } st.pending = null; resumeNext = false; }
      const bought = X.buyBoosters(st, [...picks]) || []; picks.clear();
      if (bought.includes('shield')) g.shield = true; if (bought.includes('start2')) start2Until = t0 + 10000; if (bought.includes('boost5')) boost5Until = t0 + 5000;
      if (bought.length) lines.push('⚡ Boosters: ' + bought.map(id => X.BOOSTERS[id].label).join(' '));
      X.noteHour(st, T()); coins0 = st.coins;
      goals = pickGoals(rnd); goalsUI(); document.body.classList.remove('dk-final');
      $('dkMsg').textContent = lines[0] || ''; $('dkMsg').className = 'dk-msg dk-only'; if (lines.length > 1) news.push(...lines.slice(1));
      $('dkFlash').hidden = true; [...$('dkSlot').children].forEach(x => x.textContent = JACK); $('dkSlot').className = 'dk-only dk-slot'; [...$('dkLines').children].forEach(x => x.className = '');
      persist(); coins(); bar(); rank(g); ticker(g, g.start, true);
      if (hatNow || ms || back) { audio.play('dk.chest'); screen('#FF9F1C'); }
    },
    tick(g, t) {
      const elp = t - t0, on = flash && elp >= flash.at && elp < flash.at + flash.dur, boost = boostUntil > t;
      const sec = Math.floor(elp / 1000); if (sec !== lastSec) { lastSec = sec; ghostRun[sec] = g.score; }
      let label = '';
      if (boost) label = `🎁 BONO DE BIENVENIDA ×${BOOST_MULT} · ${((boostUntil - t) / 1000).toFixed(1)} s`;
      else if (boost5Until > t) label = `⏱️ BOOSTER ×3 · ${((boost5Until - t) / 1000).toFixed(1)} s`;
      else if (start2Until > t) label = `🚀 ARRANQUE ×2 · ${((start2Until - t) / 1000).toFixed(1)} s`;
      else if (resumeUntil > t) label = `▶ RONDA RETOMADA ×2 · ${((resumeUntil - t) / 1000).toFixed(1)} s`;
      else if (on) label = `⚡ BONUS RELÁMPAGO ×${flash.mult} · ${((flash.at + flash.dur - elp) / 1000).toFixed(1)} s`;
      else if (frenzyOn) { const per = marks.length ? elp / marks.length : 2000; label = `🔥 FRENESÍ · ¡~${Math.max(1, Math.round((45000 - elp) / per))} respuestas más!`; }
      else if (cascade) label = `🌊 CASCADA ×${cascade} · tirada gratis`;
      else if (X.heat(g) >= 0.5) label = '🔥 RODILLOS CALIENTES';
      $('dkFlash').hidden = !label; if (label) $('dkFlash').textContent = label;
      $('dkSlot').classList.toggle('hot', X.heat(g) >= 0.5);
      if (on && !flash.shown) { flash.shown = true; screen('#3DE2FF'); audio.play('dk.flash'); }
      if (!frenzyOn && elp >= 45000 - X.FRENZY_MS) setFrenzy(true);
      if (!dnUsed && elp >= 45000 - X.FRENZY_MS && st.coins - coins0 > 0) { $('dkDouble').hidden = false; $('dkDouble').textContent = `🎲 DOBLE O NADA · ${(st.coins - coins0).toLocaleString('es')}`; }
      if (!finalOn && elp >= 45000 - FINAL_MS) { finalOn = true; document.body.classList.add('dk-final'); screen('#FFD54A'); audio.play('dk.flash'); $('dkMsg').textContent = '✨ RONDA DORADA ×2 ✨'; $('dkMsg').className = 'dk-msg dk-only jackpot'; }
      ticker(g, t);
    },
    answer(g, q, r, btn, t) {
      const elp = t - t0, flashOn = flash && elp >= flash.at && elp < flash.at + flash.dur, final = elp >= 45000 - FINAL_MS;
      const golden = r.ok && q.golden, hh = X.happyHour(st, T());
      cascade = X.cascadeNext(cascade, t - lastAnswerT, lastWon); lastAnswerT = t;
      const windows = (boostUntil > t ? BOOST_MULT : 1) * (boost5Until > t ? 3 : 1) * (start2Until > t ? 2 : 1) * (resumeUntil > t ? 2 : 1);
      let s;
      if (r.ok && !welcomed) { welcomed = true; boostUntil = t + BOOST_MS; s = welcomeSpin(); }
      else s = spin(rnd, { ok: r.ok, flash: flashOn ? flash.mult : 1, happy: st.happyUntil > T() || hh?.active ? 2 : 1, bonus: windows * (final ? 2 : 1) * (golden ? GOLDEN_WORD : 1) * X.prestigeMult(st), dry: st.dry, hot: r.ok ? X.heat(g) : 0, lines: true });
      if (r.ok && s.kind === 'win' && X.wordFits(q.item.en) && rnd() < X.WORD_REEL_P) { s.word = q.item.en; s.payout += X.WORD_REEL_BONUS; s.tier = tierOf(s.payout, s.kind); }
      applySpin(st, s, { free: cascade > 0 }); st.best = Math.max(st.best, g.score); lastWon = s.payout >= 20;
      const extra = [];
      const rec = r.events.some(e => e.type === 'memory.recovered'); marks.push(r.ok ? (rec ? 'rec' : 'ok') : 'bad');
      if (r.ok) { const z = X.zoneOf(marks); if (z?.inZone) st.coins += X.ZONE_BONUS; const op = X.slotTick(st); if (op) extra.push(`🔓 COFRE ${X.RARITY[op.r][0].toUpperCase()} LISTO`); }
      if (r.events.some(e => e.type === 'memory.review')) { st.coins += 40; extra.push('🛟 ¡PALABRA SALVADA! +40'); }
      if (s.kind === 'win' || s.kind === 'jackpot') for (const k of new Set(s.reels)) { const b = X.albumAdd(st, k); if (b) extra.push('📒 ' + b); }
      if (!rivalPassed && g.score > X.rivalScore(rival, elp) && elp > 5000) { rivalPassed = true; extra.push(`${rival.avatar} ¡ADELANTASTE A ${rival.name}!`); }
      progress(chestPoints(s));
      const done = checkGoals(goals, g); let goalMsg = '';
      if (done.length) { done.forEach(() => progress(GOAL_REWARD)); goalMsg = ` · ✓ META: ${done.map(x => x.text).join(', ')}`; audio.play('dk.flash'); if (goals.every(x => x.done)) { progress(GOALS_ALL); goalMsg += ' · ¡LAS 3 METAS!'; screen('#FFD54A'); fx.rain(60); } }
      goalsUI(); persist(); rank(g);
      const reels = [...$('dkSlot').children], tok = ++spinTok; $('dkSlot').dataset.kind = s.kind; $('dkSlot').dataset.near = s.near ? '1' : ''; $('dkSlot').dataset.tier = s.tier; $('dkSlot').dataset.word = s.word || '';
      reels.forEach(x => { x.classList.remove('near', 'stop', 'big', 'word'); x.classList.add('spin'); });
      audio.play('dk.spin');
      const suspense = !frenzyOn && (s.tier === 'big' || s.tier === 'mega' || s.near); if (suspense) audio.play('dk.suspense');
      const stops = frenzyOn ? [0, 40, 80] : [110, 220, suspense ? 900 : 350];
      stops.forEach((ms, i) => setTimeout(() => {
        if (tok !== spinTok) return; const x = reels[i]; x.classList.remove('spin'); x.classList.add('stop'); x.textContent = s.word || sym(s.reels[i]); if (s.word) x.classList.add('word');
        if (i === 2 && s.near) x.classList.add('near'); if (i === 2 && s.tier === 'mega') reels.forEach(y => y.classList.add('big'));
        if (i < 2) return;
        [...$('dkLines').children].forEach((d, k) => d.className = s.lines[k] ? 'on' : '');
        const pool = MSG[s.tier], line = pool[Math.floor(rnd() * pool.length)].replace('{p}', s.payout);
        let msg = s.kind === 'welcome' ? `🎁 REGALO DE BIENVENIDA +${s.payout} · ×${BOOST_MULT} por ${BOOST_MS / 1000} s` : s.kind === 'jackpot' ? `💰 JACKPOT +${s.payout}` : s.near ? `¡CASI JACKPOT!${s.payout ? ' +' + s.payout : ''}` : s.word ? `🔤 TRIPLE PALABRA «${s.word}» +${s.payout}` : s.celebrate ? line : '';
        if (s.mult > 1) msg += ` · SORPRESA ×${s.mult}`; if (golden) msg += ` · PALABRA DORADA ×${GOLDEN_WORD}`; if (final) msg += ' · DORADA ×2';
        if (s.linePay && s.kind !== 'welcome') { const nl = s.lines.filter(Boolean).length; msg += ` · ${nl} línea${nl > 1 ? 's' : ''} +${s.linePay}`; } if (cascade) msg += ` · 🌊 CASCADA ×${cascade}`;
        $('dkMsg').textContent = msg + goalMsg + (extra.length ? ' · ' + extra.join(' · ') : '');
        $('dkMsg').className = 'dk-msg dk-only ' + s.kind + ' t-' + s.tier;
        celebrate(s, btn);
        coins(); ticker(g, performance.now(), extra.some(x => x.includes('ADELANTASTE')));
      }, ms));
      return s;
    },
    end(g, sum, best, info = {}) {
      setFrenzy(false); document.body.classList.remove('dk-final'); $('dkDouble').hidden = true; st.best = Math.max(st.best, sum.score);
      const played = info.played ?? 45000; if (!info.timeUp) X.savePending(st, 45000 - played, T()); else st.pending = null;
      if (!st.happyUntil || st.happyUntil < T()) st.happyUntil = T() + HAPPY_MS;
      st.todayMs = (st.todayMs || 0) + played;
      if (X.earnFreeze(st)) news.push('🧊 Congelador de racha ganado');
      const lg = X.leagueState(st, T()); lg.pts += sum.score;
      const path = X.pathAdvance(st, sum.hits); if (path.gained) news.push(`🗺️ Camino: nodo ${path.node}`); path.bosses.forEach(n => earn(1, `👹 Jefe del nodo ${n}`));
      const pass = X.passAdd(st, sum.hits, T());
      for (const rw of pass.rewards) { if (rw.coins) st.coins += rw.coins; if (rw.chest) earn(rw.chest, `🎟️ Pase nivel ${rw.level}`); if (rw.skin) { st.skins = st.skins || ['clasico']; if (!st.skins.includes(rw.skin)) st.skins.push(rw.skin); } news.push(`🎟️ Pase nivel ${rw.level}${rw.coins ? ' · +' + rw.coins : rw.skin ? ' · skin ' + rw.skin : ''}`); }
      const ch = X.dailyChallenge(dayNum(T())); if (st.challengeDay !== ch.day && X.challengeDone(ch, sum)) { st.challengeDay = ch.day; earn(1, '🎯 Desafío del día'); earn(1, '🎯 Desafío del día (doble)'); }
      const hadGhost = !!st.ghost, prevGhost = st.ghostBest || 0;
      $('dkGhost').textContent = hadGhost ? (sum.score > prevGhost ? `👻 ¡Venciste a tu fantasma por ${(sum.score - prevGhost).toLocaleString('es')}!` : `👻 Tu fantasma ganó por ${(prevGhost - sum.score).toLocaleString('es')}`) : '👻 Nuevo fantasma guardado';
      if (sum.score > prevGhost) { if (hadGhost) earn(1, '👻 Fantasma vencido'); st.ghost = ghostRun.map((v, i) => v ?? ghostRun[i - 1] ?? 0); st.ghostBest = sum.score; }
      rivalWon = sum.score < rival.target;
      $('dkRival').textContent = rivalWon ? `${rival.avatar} ${rival.name} te ganó: ${rival.target.toLocaleString('es')} vs ${sum.score.toLocaleString('es')} · ¡revancha!` : `${rival.avatar} ¡Ganaste a ${rival.name}! +100 🪙`;
      if (!rivalWon) st.coins += 100;
      const stars = X.starsOf({ ...sum, score: sum.score }); st.bestStars = Math.max(st.bestStars || 0, stars);
      $('dkStarsE').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      persist(); coins(); intro(); ready(); endGoal();
      const day = dayNum(T()); const board = X.tightBoard(fakeBoard(sum.score, best, day), rnd);
      $('dkBoard').replaceChildren(...board.map(x => { const li = el('li'); if (x.you) li.className = 'you'; if (x.tight) li.className = 'tight'; li.append(el('span', `${x.rank}. ${x.name}`), el('b', x.score.toLocaleString('es'))); return li; }));
      const cl = X.cliffhanger(memory(), corpus(), isMastered); $('dkCliff').textContent = cl ? `🔜 Tu próxima palabra a dominar: «${cl.en}» · te faltan ${cl.left} repaso${cl.left > 1 ? 's' : ''}` : '';
      $('dkNews').textContent = news.join(' · ');
      $('dkShare').textContent = '📋 Copiar resultado'; $('dkShare').dataset.text = X.shareGrid(marks, { ...sum, stars }, day);
      $('dkStats').textContent = `Tiradas ${st.spins} · jackpots ${st.jackpots} (garantizado en ${X.PITY - (st.dry || 0)}) · casi-jackpots ${st.nears} · «ganancias» por debajo de la apuesta ${st.disguised}`;
      $('dkPause').hidden = !X.pauseOffer(st); $('dkPause').textContent = `🌙 Llevas ${st.roundsTotal} rondas (${Math.round((st.todayMs || 0) / 60000)} min hoy) · terminar con bono +${X.PAUSE_BONUS}`;
      let n = 5; $('dkNoMore').hidden = false; lives();
      if (oneMoreLabel()) return;
      const nextBonus = chainBonus(st.chain + 1);
      const lab = () => $('dkOneMore').textContent = `${rivalWon ? 'REVANCHA' : 'UNA MÁS'} · CADENA ×${st.chain + 1} · +${nextBonus} 🪙 (${n})`; lab();
      clearInterval(oneMoreT); oneMoreT = setInterval(() => { n--; if (n <= 0) go(true); else lab(); }, 1000);
    },
    stop() { clearInterval(oneMoreT); },
    state: st,
  };
  /** Four celebration levels (n.º 3) + English announcer (n.º 42): spoken only when the next question is not a listening one. */
  function celebrate(s, btn) {
    const tier = s.tier;
    if (s.kind === 'jackpot' || tier === 'mega') { audio.play('dk.jackpot'); screen('#FFD54A'); fx.rain(120); fx.shake(5); audio.haptic([30, 50, 30, 50, 60]); }
    else if (s.near) { audio.play('dk.near'); screen('#FF2E88'); }
    const ann = X.ANNOUNCER[tier] || []; if (ann.length && s.celebrate) { const w = ann[Math.floor(rnd() * ann.length)]; fx.floatText($('dkSlot'), w, '#FFF3B0'); if ((tier === 'big' || tier === 'mega' || s.word) && curG?.q && curG.q.mode !== 2) audio.say(s.word || w); }
    if (!s.celebrate) return;
    audio.play('dk.coins', { n: tier === 'small' ? 3 : tier === 'medium' ? 6 : tier === 'big' ? 9 : 12 });
    const colors = ['#FFD54A', '#FFF3B0', '#FF9F1C'];
    fx.burst($('dkSlot'), $('dkCoinsG'), { count: tier === 'small' ? 6 : tier === 'medium' ? 14 : tier === 'big' ? 26 : 40, colors });
    if (tier === 'medium') screen(s.disguised ? '#FF4DD2' : '#FFD54A');
    if (tier === 'big') { screen('#FFD54A'); fx.rain(40); fx.shake(2); audio.haptic([20, 30, 20]); }
  }
}
