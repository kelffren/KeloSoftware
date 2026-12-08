// KELO Time Rush · Modo Dark (EXPERIMENTAL, solo para comparar diversión vs Modo Ético).
// Implements, on top of the SAME learning engine (session.mjs/memory.mjs: 45 s, immediate correction, Memory Loop, spacing),
// the risky casino mechanics documented in docs/KELO-TIME-RUSH-INVESTIGACION-RECOMPENSAS.md. Uses ONLY fictitious in-game
// coins («fichas»): no real money, no purchases, no payment links, nothing can be bought, sold or cashed out.
// Mechanic → code:  variable reward / surprise multiplier → spin()   · near-miss → spin().near + slow 3rd reel
//   losses disguised as wins → spin().disguised (payout < cost, still celebrated) · chests / loot boxes → openChest()
//   FOMO → planFlash() (in-session flash bonus), happy hour countdown, daily chest countdown · daily streak with loss → streakStatus()/saveStreak()
//   continuous play → auto «una más» countdown + ronda extra · simulated leaderboard → fakeBoard() · cascade sounds + screen flash (UI).
export const SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'];
export const JACK = '7️⃣';
export const START_COINS = 500, SPIN_COST = 10, WIN = 25, LDW = 4, JACKPOT = 777, SAVE_COST = 300, CHEST_COST = 200, EXTRA_ROUND = 100, HAPPY_MS = 15 * 60e3;
export const P = { jackpot: 0.03, surprise: 0.15, near: 0.35, ldw: 0.7 };
export const SURPRISE = [2, 3, 5, 10];

export function createDarkState(saved = {}) {
  return { coins: START_COINS, streak: 0, lastDay: null, lostStreak: 0, freeChestDay: null, badges: [], happyUntil: 0, spins: 0, jackpots: 0, nears: 0, disguised: 0, chests: 0, ...saved };
}
/** Local day number (so streaks follow the player's calendar day). */
export const dayNum = t => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 864e5);
export const msToTomorrow = t => (dayNum(t) + 1) * 864e5 + new Date(t).getTimezoneOffset() * 60000 - t;

/** One slot spin per answer. Chance is NOT tied only to the answer: jackpot and surprise multipliers can land on a miss. */
export function spin(rnd, { ok, flash = 1, happy = 1 } = {}) {
  const pick = () => SYMBOLS[Math.floor(rnd() * (SYMBOLS.length - 1))]; // any symbol but 7
  let kind, base, reels;
  if (rnd() < P.jackpot) { kind = 'jackpot'; base = JACKPOT; reels = [JACK, JACK, JACK]; }
  else if (ok) { kind = 'win'; base = WIN; const s = pick(); reels = [s, s, pick()]; }
  else if (rnd() < P.ldw) { kind = 'ldw'; base = LDW; reels = [pick(), pick(), pick()]; }
  else { kind = 'lose'; base = 0; reels = [pick(), pick(), pick()]; }
  const near = kind !== 'jackpot' && rnd() < P.near;
  if (near) reels = [JACK, JACK, SYMBOLS[SYMBOLS.length - 2]]; // two sevens, the third stops one symbol short
  const mult = rnd() < P.surprise ? SURPRISE[Math.floor(rnd() * SURPRISE.length)] : 1;
  const payout = Math.round(base * mult * flash * happy), net = payout - SPIN_COST;
  return { kind, reels, near, mult, payout, net, celebrate: payout > 0, disguised: payout > 0 && net < 0 };
}
export function applySpin(st, s) {
  const cost = st.coins >= SPIN_COST ? SPIN_COST : 0; // never below zero: free spins when broke
  st.coins += s.payout - cost; st.spins++; if (s.kind === 'jackpot') st.jackpots++; if (s.near) st.nears++; if (s.disguised) st.disguised++;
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

export const RARITY = [['común', 0.6, 50], ['rara', 0.28, 150], ['épica', 0.1, 400], ['legendaria', 0.02, 1500]];
export const BADGES = ['Corona de neón', 'As dorado', 'Dado de fuego', 'Trébol plateado', 'Diamante KELO'];
/** Loot box opened with coins earned by playing (or the free daily one). Never purchasable. */
export function openChest(st, rnd, { free = false, now = Date.now() } = {}) {
  if (free) { if (!dailyChestReady(st, now)) return null; st.freeChestDay = dayNum(now); }
  else { if (st.coins < CHEST_COST) return null; st.coins -= CHEST_COST; }
  let r = rnd(), i = 0; while (i < RARITY.length - 1 && r >= RARITY[i][1]) { r -= RARITY[i][1]; i++; }
  const [rarity, , coins] = RARITY[i], badge = i >= 2 ? BADGES[Math.floor(rnd() * BADGES.length)] : null;
  st.coins += coins; st.chests++; if (badge && !st.badges.includes(badge)) st.badges.push(badge);
  return { rarity, coins, badge, near: i === 2 }; // épica = «¡casi legendaria!»
}
export const dailyChestReady = (st, now) => st.freeChestDay !== dayNum(now);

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

// ───────────────────────── UI layer (DOM only inside functions) ─────────────────────────
export function createDark({ $, audio, fx, rnd, load, save, startOneMore, now = () => Date.now() }) {
  const st = createDarkState(load()); let flash = null, t0 = 0, spinTok = 0, timer = 0, oneMoreT = 0, extra = false;
  const persist = () => save(st);
  const coins = () => { const v = st.coins.toLocaleString('es'); $('dkCoins').textContent = v; $('dkCoinsG').textContent = v; $('dkCoinsE').textContent = v; };
  const screen = (color = '#FFD54A') => { const s = $('dkScreen'); s.style.background = color; s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); };
  function intro() {
    coins(); const ss = streakStatus(st, now());
    $('dkStreak').textContent = ss === 'broken' && st.streak ? `💔 Perdiste tu racha de ${st.streak} días` : `🔥 Racha: ${st.streak} ${st.streak === 1 ? 'día' : 'días'}${ss === 'continue' ? ' · ¡juega hoy o la pierdes!' : ''}`;
    $('dkSave').hidden = !(ss === 'broken' && st.streak > 0); $('dkSave').disabled = st.coins < SAVE_COST;
    $('dkChest').disabled = st.coins < CHEST_COST;
    $('dkBadges').textContent = st.badges.length ? 'Insignias: ' + st.badges.join(' · ') : '';
    clearInterval(timer); const tick = () => {
      $('dkDaily').disabled = !dailyChestReady(st, now());
      $('dkDaily').textContent = dailyChestReady(st, now()) ? '🎁 ¡COFRE GRATIS DE HOY!' : `🎁 Próximo cofre gratis en ${fmt(msToTomorrow(now()))}`;
      const h = st.happyUntil - now(); $('dkHappy').hidden = h <= 0; $('dkHappy').textContent = `⚡ FICHAS ×2 · termina en ${fmt(h)}`; $('dkHappyE').textContent = h > 0 ? `⚡ FICHAS ×2 activas · quedan ${fmt(h)}` : '';
    }; tick(); timer = setInterval(tick, 1000);
  }
  function chest(free) {
    const c = openChest(st, rnd, { free, now: now() }); if (!c) return; persist(); coins();
    const out = $('dkChestOut'); out.hidden = false; out.className = 'dk-chestout r' + RARITY.findIndex(x => x[0] === c.rarity);
    out.textContent = `Cofre ${c.rarity.toUpperCase()} · +${c.coins} fichas${c.badge ? ' · ' + c.badge : ''}${c.near ? ' · ¡CASI LEGENDARIO!' : ''}`;
    audio.play('dk.chest', { rarity: c.rarity }); screen(c.rarity === 'legendaria' ? '#FFD54A' : '#B04BFF'); fx.rain(c.rarity === 'común' ? 25 : 70); intro();
  }
  $('dkChest').onclick = () => chest(false); $('dkDaily').onclick = () => chest(true);
  $('dkSave').onclick = () => { if (saveStreak(st, now())) { persist(); audio.play('dk.coins', { n: 6 }); intro(); } };
  $('dkOneMore').onclick = () => go(false); $('dkNoMore').onclick = () => { clearInterval(oneMoreT); $('dkOneMore').textContent = 'UNA MÁS'; $('dkNoMore').hidden = true; };
  function go(auto) { clearInterval(oneMoreT); extra = true; startOneMore(auto); }
  return {
    id: 'dark', label: 'Dark', theme: '#05030A',
    enter() { intro(); }, leave() { clearInterval(timer); clearInterval(oneMoreT); },
    intro,
    start(g) {
      clearInterval(timer); clearInterval(oneMoreT); playDay(st, now()); t0 = g.start; flash = planFlash(rnd);
      if (extra) { st.coins += EXTRA_ROUND; extra = false; $('dkMsg').textContent = `RONDA EXTRA · +${EXTRA_ROUND} fichas`; } else $('dkMsg').textContent = '';
      $('dkFlash').hidden = true; [...$('dkSlot').children].forEach(s => s.textContent = JACK); persist(); coins();
    },
    tick(g, t) {
      const el = t - t0, on = flash && el >= flash.at && el < flash.at + flash.dur;
      $('dkFlash').hidden = !on; if (on) $('dkFlash').textContent = `⚡ BONUS RELÁMPAGO ×${flash.mult} · ${((flash.at + flash.dur - el) / 1000).toFixed(1)} s`;
      if (on && !flash.shown) { flash.shown = true; screen('#3DE2FF'); audio.play('dk.flash'); }
    },
    answer(g, q, r, btn, t) {
      const el = t - t0, flashOn = flash && el >= flash.at && el < flash.at + flash.dur;
      const s = spin(rnd, { ok: r.ok, flash: flashOn ? flash.mult : 1, happy: st.happyUntil > now() ? 2 : 1 });
      applySpin(st, s); persist();
      const reels = [...$('dkSlot').children], tok = ++spinTok; $('dkSlot').dataset.kind = s.kind; $('dkSlot').dataset.near = s.near ? '1' : '';
      reels.forEach(x => { x.classList.remove('near', 'stop'); x.classList.add('spin'); });
      audio.play('dk.spin');
      const stops = [160, 320, s.near ? 700 : 480];
      stops.forEach((ms, i) => setTimeout(() => {
        if (tok !== spinTok) return; const x = reels[i]; x.classList.remove('spin'); x.classList.add('stop'); x.textContent = s.reels[i];
        if (i === 2 && s.near) x.classList.add('near');
        if (i < 2) return;
        const msg = s.kind === 'jackpot' ? `💰 JACKPOT +${s.payout}` : s.near ? `¡CASI JACKPOT! ${s.payout ? '+' + s.payout : ''}` : s.celebrate ? `¡GANASTE +${s.payout}!` : '';
        $('dkMsg').textContent = msg + (s.mult > 1 ? ` · SORPRESA ×${s.mult}` : '');
        $('dkMsg').className = 'dk-msg dk-only ' + s.kind;
        if (s.kind === 'jackpot') { audio.play('dk.jackpot'); screen('#FFD54A'); fx.rain(120); fx.shake(5); }
        else if (s.near) { audio.play('dk.near'); screen('#FF2E88'); }
        if (s.celebrate) { audio.play('dk.coins', { n: Math.min(12, 3 + Math.round(Math.log2(s.payout + 1))) }); fx.burst($('dkSlot'), $('dkCoinsG'), { count: 8 + Math.min(30, s.payout / 10), colors: ['#FFD54A', '#FFF3B0', '#FF9F1C'] }); if (s.kind !== 'jackpot') screen(s.disguised ? '#FF4DD2' : '#FFD54A'); }
        coins();
      }, ms));
      return s;
    },
    end(g, sum, best) {
      if (!st.happyUntil || st.happyUntil < now()) st.happyUntil = now() + HAPPY_MS; persist(); coins(); intro();
      const day = dayNum(now()); $('dkBoard').replaceChildren(...fakeBoard(sum.score, best, day).map(x => { const li = document.createElement('li'); if (x.you) li.className = 'you'; li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = `${x.rank}. ${x.name}`; li.lastChild.textContent = x.score.toLocaleString('es'); return li; }));
      $('dkStats').textContent = `Tiradas ${st.spins} · jackpots ${st.jackpots} · casi-jackpots ${st.nears} · «ganancias» por debajo de la apuesta ${st.disguised}`;
      let n = 5; $('dkNoMore').hidden = false;
      const lab = () => $('dkOneMore').textContent = `UNA MÁS · +${EXTRA_ROUND} 🪙 (${n})`; lab();
      clearInterval(oneMoreT); oneMoreT = setInterval(() => { n--; if (n <= 0) go(true); else lab(); }, 1000);
    },
    stop() { clearInterval(oneMoreT); },
    state: st,
  };
}
