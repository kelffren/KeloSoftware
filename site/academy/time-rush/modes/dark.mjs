// KELO Time Rush · Modo Dark (EXPERIMENTAL, solo para comparar diversión vs Modo Ético).
// Implements, on top of the SAME learning engine (session.mjs/memory.mjs: 45 s, immediate correction, Memory Loop, spacing),
// the risky casino mechanics documented in docs/KELO-TIME-RUSH-INVESTIGACION-RECOMPENSAS.md. Uses ONLY fictitious in-game
// coins («fichas»): no real money, no purchases, no payment links, nothing can be bought, sold or cashed out.
// v2 (t81u, tras el diagnóstico «se aburre en 10-30 s»): premio de bienvenida, barra de cofre en vivo, metas de sesión, celebración en
// 4 niveles, ritmo de máquina, ronda final dorada, ranking en vivo, hat-trick y cadena de «una más». Ver docs/KELO-TIME-RUSH-DARK-49.md.
// Mechanic → code:  variable reward / surprise multiplier → spin()   · near-miss → spin().near + slow 3rd reel
//   losses disguised as wins → spin().disguised (payout < cost, still celebrated) · chests / loot boxes → openChest()
//   FOMO → planFlash() (in-session flash bonus), happy hour countdown, daily chest countdown · daily streak with loss → streakStatus()/saveStreak()
//   continuous play → auto «una más» countdown + ronda extra · simulated leaderboard → fakeBoard() · cascade sounds + screen flash (UI).
export const SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'];
export const JACK = '7️⃣';
export const START_COINS = 500, SPIN_COST = 10, WIN = 25, LDW = 4, JACKPOT = 777, SAVE_COST = 300, CHEST_COST = 200, EXTRA_ROUND = 100, HAPPY_MS = 15 * 60e3;
export const P = { jackpot: 0.03, surprise: 0.15, near: 0.15, ldw: 0.7 };
export const WINS = [[20, 0.5], [40, 0.3], [75, 0.15], [150, 0.05]]; // variedad de premios: antes todo pagaba 25
export const CHEST_GOAL = 600, WELCOME = 150, BOOST_MS = 5000, BOOST_MULT = 3, FINAL_MS = 5000, MAX_MULT = 10, GOLDEN_WORD = 5, CHAIN_STEP = 100, CHAIN_MAX = 5, HAT = 3;
export const SURPRISE = [2, 3, 5, 10];

export function createDarkState(saved = {}) {
  return { coins: START_COINS, streak: 0, lastDay: null, lostStreak: 0, freeChestDay: null, badges: [], happyUntil: 0, spins: 0, jackpots: 0, nears: 0, disguised: 0, chests: 0,
    chestProgress: 0, chestsReady: 0, chain: 0, todayDay: null, todayN: 0, best: 0, ...saved };
}
/** Local day number (so streaks follow the player's calendar day). */
export const dayNum = t => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 864e5);
export const msToTomorrow = t => (dayNum(t) + 1) * 864e5 + new Date(t).getTimezoneOffset() * 60000 - t;

/** One slot spin per answer. Chance is NOT tied only to the answer: jackpot and surprise multipliers can land on a miss. */
export function spin(rnd, { ok, flash = 1, happy = 1, bonus = 1 } = {}) {
  const pick = () => SYMBOLS[Math.floor(rnd() * (SYMBOLS.length - 1))]; // any symbol but 7
  let kind, base, reels;
  if (rnd() < P.jackpot) { kind = 'jackpot'; base = JACKPOT; reels = [JACK, JACK, JACK]; }
  else if (ok) { kind = 'win'; const s = pick(); reels = [s, s, pick()]; let r = rnd(); base = WINS.find(([, p]) => (r -= p) < 0)?.[0] ?? WIN; }
  else if (rnd() < P.ldw) { kind = 'ldw'; base = LDW; reels = [pick(), pick(), pick()]; }
  else { kind = 'lose'; base = 0; reels = [pick(), pick(), pick()]; }
  const wantNear = kind !== 'jackpot' && rnd() < P.near;
  const mult = rnd() < P.surprise ? SURPRISE[Math.floor(rnd() * SURPRISE.length)] : 1;
  const total = Math.min(MAX_MULT, Math.max(flash, 1) * happy * bonus);
  const payout = Math.round(base * mult * total), net = payout - SPIN_COST;
  const near = wantNear && payout < 75; // a «near jackpot» next to a big payout contradicts itself (diagnóstico t81u)
  if (near) reels = [JACK, JACK, SYMBOLS[SYMBOLS.length - 2]]; // two sevens, the third stops one symbol short
  return { kind, reels, near, mult, payout, net, tier: tierOf(payout, kind), celebrate: payout > 0, disguised: payout > 0 && net < 0 };
}
/** Celebration scale (n.º 9 del listado): the size of the party follows the size of the prize, so it never habituates. */
export function tierOf(payout, kind) {
  if (kind === 'jackpot' || kind === 'welcome' || payout >= 200) return 'mega';
  return payout >= 75 ? 'big' : payout >= 30 ? 'medium' : 'small';
}
/** n.º 1: the first correct answer of a session always pays a big, labelled welcome prize. */
export const welcomeSpin = () => ({ kind: 'welcome', reels: [JACK, JACK, JACK], near: false, mult: 1, payout: WELCOME, net: WELCOME - SPIN_COST, tier: 'mega', celebrate: true, disguised: false });
/** n.º 2: chest progress comes from what you win while playing; returns how many chests were completed. */
export function addProgress(st, amount) {
  st.chestProgress += Math.max(0, amount); let n = 0;
  while (st.chestProgress >= CHEST_GOAL) { st.chestProgress -= CHEST_GOAL; st.chestsReady++; n++; }
  return n;
}
export const chestLeft = st => Math.max(0, CHEST_GOAL - st.chestProgress);
/** n.º 6: chained rounds pay a growing bonus (100, 200, … up to 500). */
export const chainBonus = n => Math.min(CHAIN_MAX, Math.max(0, n)) * CHAIN_STEP;
/** n.º 8: three rounds the same day open a «hat-trick» chest. Returns true when the third round starts. */
export function hatTrick(st, now) {
  const d = dayNum(now); if (st.todayDay !== d) { st.todayDay = d; st.todayN = 0; }
  st.todayN++; if (st.todayN === HAT) { st.chestsReady++; return true; } return false;
}
/** n.º 10: three visible session goals (easy, medium, hard), each checked against the shared learning engine's counters. */
export const GOALS = [
  [{ id: 'h8', text: '8 aciertos', ok: g => g.hits >= 8 }, { id: 'p2', text: '2 PERFECT', ok: g => g.perfects >= 2 }],
  [{ id: 'f2', text: 'Llega a ×2', ok: g => g.fire >= 2 }, { id: 'r1', text: 'Recupera 1 error', ok: g => g.recovered >= 1 }, { id: 'h12', text: '12 aciertos', ok: g => g.hits >= 12 }],
  [{ id: 'f3', text: 'Llega a ×3', ok: g => g.fire >= 3 }, { id: 's6', text: '6.000 pts', ok: g => g.score >= 6000 }, { id: 'h16', text: '16 aciertos', ok: g => g.hits >= 16 }],
];
export const pickGoals = rnd => GOALS.map(tier => ({ ...tier[Math.floor(rnd() * tier.length)], done: false }));
export const GOAL_REWARD = 60, GOALS_ALL = 100;
/** Goals reached after an answer; marks them done and returns [newlyDone…]. */
export function checkGoals(goals, g) { const out = []; for (const x of goals) if (!x.done && x.ok(g)) { x.done = true; out.push(x); } return out; }
/** n.º 7: live distance to the next simulated player. */
export function rankInfo(score, best, day = 0) {
  const rivals = fakeBoard(0, best, day).filter(x => x.fake); // rivals fixed by your best, so passing them is real progress
  const above = rivals.filter(x => x.score > score).sort((x, y) => x.score - y.score)[0];
  return { rank: rivals.filter(x => x.score > score).length + 1, gap: above ? above.score - score : 0, name: above?.name || null };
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
export function openChest(st, rnd, { free = false, ready = false, now = Date.now() } = {}) {
  if (ready) { if (st.chestsReady < 1) return null; st.chestsReady--; }
  else if (free) { if (!dailyChestReady(st, now)) return null; st.freeChestDay = dayNum(now); }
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
const MSG = {
  small: ['+{p}', '¡Bien! +{p}', 'Tintín +{p}', '+{p} fichas'],
  medium: ['¡GANASTE +{p}!', '¡Buena! +{p}', '¡Ding! +{p}'],
  big: ['¡PREMIAZO +{p}!', '¡BOOM! +{p}', '¡GRANDE! +{p}'],
  mega: ['💰 ¡MEGA PREMIO +{p}!'],
};
export function createDark({ $, audio, fx, rnd, load, save, startOneMore, now = () => Date.now() }) {
  const st = createDarkState(load()); let flash = null, t0 = 0, spinTok = 0, timer = 0, oneMoreT = 0, chained = false;
  let welcomed = false, boostUntil = 0, goals = [], lastRank = 0, finalOn = false, hatNow = false, startedScore = 0;
  const persist = () => save(st);
  const coins = () => { const v = st.coins.toLocaleString('es'); $('dkCoins').textContent = v; $('dkCoinsG').textContent = v; $('dkCoinsE').textContent = v; };
  const screen = (color = '#FFD54A') => { const s = $('dkScreen'); s.style.background = color; s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); };
  const pct = () => Math.round(st.chestProgress / CHEST_GOAL * 100);
  const bar = () => {
    const p = pct(); $('dkChestFill').style.width = p + '%'; $('dkChestL').textContent = `🎁 Cofre ${st.chestProgress}/${CHEST_GOAL}` + (st.chestsReady ? ` · ${st.chestsReady} listo${st.chestsReady > 1 ? 's' : ''}` : '');
    $('dkChestBar').classList.toggle('hot', p >= 80);
  };
  const ready = () => { for (const id of ['dkReadyI', 'dkReadyE']) { $(id).hidden = !st.chestsReady; $(id).textContent = `🎁 ABRIR COFRE GANADO (${st.chestsReady})`; } };
  const endGoal = () => {
    const left = chestLeft(st); $('dkEndFill').style.width = pct() + '%';
    $('dkEndGoal').textContent = st.chestsReady ? `🎁 ¡Tienes ${st.chestsReady} cofre${st.chestsReady > 1 ? 's' : ''} para abrir!` : `🎁 ¡Te faltan ${left} fichas para el cofre!`;
    $('dkHat').textContent = `Hoy ${Math.min(HAT, st.todayDay === dayNum(now()) ? st.todayN : 0)}/${HAT} rondas · el ${HAT}.º te da un cofre hat-trick`;
  };
  const goalsUI = () => $('dkGoals').replaceChildren(...goals.map(x => { const b = document.createElement('b'); b.textContent = (x.done ? '✓ ' : '○ ') + x.text; if (x.done) b.className = 'done'; return b; }));
  function intro() {
    coins(); ready(); bar(); const ss = streakStatus(st, now());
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
  function chest(kind) {
    const c = kind === 'ready' ? openChest(st, rnd, { ready: true }) : openChest(st, rnd, { free: kind === 'free', now: now() }); if (!c) return; persist(); coins();
    for (const id of ['dkChestOut', 'dkChestOutE']) { const out = $(id); out.hidden = false; out.className = 'dk-chestout r' + RARITY.findIndex(x => x[0] === c.rarity);
      out.textContent = `Cofre ${c.rarity.toUpperCase()} · +${c.coins} fichas${c.badge ? ' · ' + c.badge : ''}${c.near ? ' · ¡CASI LEGENDARIO!' : ''}`; }
    audio.play('dk.chest', { rarity: c.rarity }); screen(c.rarity === 'legendaria' ? '#FFD54A' : '#B04BFF'); fx.rain(c.rarity === 'común' ? 25 : 70); intro(); endGoal();
  }
  $('dkChest').onclick = () => chest('paid'); $('dkDaily').onclick = () => chest('free');
  $('dkReadyI').onclick = () => chest('ready'); $('dkReadyE').onclick = () => { chest('ready'); };
  $('dkSave').onclick = () => { if (saveStreak(st, now())) { persist(); audio.play('dk.coins', { n: 6 }); intro(); } };
  $('dkOneMore').onclick = () => go(false);
  $('dkNoMore').onclick = () => { clearInterval(oneMoreT); st.chain = 0; persist(); $('dkOneMore').textContent = 'UNA MÁS'; $('dkNoMore').hidden = true; };
  function go(auto) { clearInterval(oneMoreT); chained = true; startOneMore(auto); }
  function rank(g) {
    const r = rankInfo(g.score, st.best, dayNum(now()));
    if (lastRank && r.rank < lastRank) { $('dkRank').classList.remove('up'); void $('dkRank').offsetWidth; $('dkRank').classList.add('up'); audio.play('dk.flash'); }
    lastRank = r.rank; $('dkRank').textContent = r.gap ? `🏁 Puesto ${r.rank} · a ${r.gap.toLocaleString('es')} pts de ${r.name}` : `🏁 ¡Vas primero!`;
  }
  /** Adds chest progress, celebrating chests completed. */
  function progress(amount) {
    const n = addProgress(st, amount); bar();
    if (n) { $('dkChestBar').classList.remove('pop'); void $('dkChestBar').offsetWidth; $('dkChestBar').classList.add('pop'); audio.play('dk.chest'); screen('#B04BFF'); fx.rain(40); $('dkMsg').textContent = `🎁 ¡COFRE GANADO! (${st.chestsReady} listo${st.chestsReady > 1 ? 's' : ''})`; }
    return n;
  }
  return {
    id: 'dark', label: 'Dark', theme: '#05030A',
    enter() { intro(); endGoal(); }, leave() { clearInterval(timer); clearInterval(oneMoreT); },
    intro,
    start(g) {
      clearInterval(timer); clearInterval(oneMoreT); playDay(st, now()); t0 = g.start; flash = planFlash(rnd);
      welcomed = false; boostUntil = 0; finalOn = false; lastRank = 0; hatNow = hatTrick(st, now()); startedScore = 0;
      let bonus = 0;
      if (chained) { st.chain++; bonus = chainBonus(st.chain); st.coins += bonus; chained = false; } else st.chain = 0;
      goals = pickGoals(rnd); goalsUI(); document.body.classList.remove('dk-final');
      $('dkMsg').textContent = bonus ? `CADENA ×${st.chain} · +${bonus} fichas` : hatNow ? '🎩 HAT-TRICK: cofre ganado' : '';
      $('dkMsg').className = 'dk-msg dk-only';
      $('dkFlash').hidden = true; [...$('dkSlot').children].forEach(x => x.textContent = JACK); persist(); coins(); bar(); rank(g);
      if (hatNow) { audio.play('dk.chest'); screen('#FF9F1C'); }
    },
    tick(g, t) {
      const el = t - t0, on = flash && el >= flash.at && el < flash.at + flash.dur, boost = boostUntil > t;
      const show = on || boost; $('dkFlash').hidden = !show;
      if (boost && !on) $('dkFlash').textContent = `🎁 BONO DE BIENVENIDA ×${BOOST_MULT} · ${((boostUntil - t) / 1000).toFixed(1)} s`;
      else if (on) $('dkFlash').textContent = `⚡ BONUS RELÁMPAGO ×${flash.mult} · ${((flash.at + flash.dur - el) / 1000).toFixed(1)} s`;
      if (on && !flash.shown) { flash.shown = true; screen('#3DE2FF'); audio.play('dk.flash'); }
      if (!finalOn && el >= 45000 - FINAL_MS) { finalOn = true; document.body.classList.add('dk-final'); screen('#FFD54A'); audio.play('dk.flash'); $('dkMsg').textContent = '✨ RONDA DORADA ×2 ✨'; $('dkMsg').className = 'dk-msg dk-only jackpot'; }
    },
    answer(g, q, r, btn, t) {
      const el = t - t0, flashOn = flash && el >= flash.at && el < flash.at + flash.dur, final = el >= 45000 - FINAL_MS;
      const golden = r.ok && q.golden;
      let s;
      if (r.ok && !welcomed) { welcomed = true; boostUntil = t + BOOST_MS; s = welcomeSpin(); }
      else s = spin(rnd, { ok: r.ok, flash: flashOn ? flash.mult : 1, happy: st.happyUntil > now() ? 2 : 1, bonus: (boostUntil > t ? BOOST_MULT : 1) * (final ? 2 : 1) * (golden ? GOLDEN_WORD : 1) });
      applySpin(st, s); st.best = Math.max(st.best, g.score);
      const earned = progress(s.payout) ;
      const done = checkGoals(goals, g); let goalMsg = '';
      if (done.length) { goalsUI(); done.forEach(x => progress(GOAL_REWARD)); goalMsg = ` · ✓ META: ${x0(done)} +${GOAL_REWARD * done.length}`; audio.play('dk.flash'); if (goals.every(x => x.done)) { progress(GOALS_ALL); goalMsg += ` · ¡LAS 3 METAS! +${GOALS_ALL}`; screen('#FFD54A'); fx.rain(60); } }
      persist(); rank(g);
      const reels = [...$('dkSlot').children], tok = ++spinTok; $('dkSlot').dataset.kind = s.kind; $('dkSlot').dataset.near = s.near ? '1' : ''; $('dkSlot').dataset.tier = s.tier;
      reels.forEach(x => { x.classList.remove('near', 'stop', 'big'); x.classList.add('spin'); });
      audio.play('dk.spin');
      const suspense = s.tier === 'big' || s.tier === 'mega' || s.near; if (suspense) audio.play('dk.suspense');
      const stops = [110, 220, suspense ? 900 : 350];
      stops.forEach((ms, i) => setTimeout(() => {
        if (tok !== spinTok) return; const x = reels[i]; x.classList.remove('spin'); x.classList.add('stop'); x.textContent = s.reels[i];
        if (i === 2 && s.near) x.classList.add('near'); if (i === 2 && s.tier === 'mega') reels.forEach(y => y.classList.add('big'));
        if (i < 2) return;
        const pool = MSG[s.tier], line = pool[Math.floor(rnd() * pool.length)].replace('{p}', s.payout);
        let msg = s.kind === 'welcome' ? `🎁 REGALO DE BIENVENIDA +${s.payout} · ×${BOOST_MULT} por ${BOOST_MS / 1000} s` : s.kind === 'jackpot' ? `💰 JACKPOT +${s.payout}` : s.near ? `¡CASI JACKPOT!${s.payout ? ' +' + s.payout : ''}` : s.celebrate ? line : '';
        if (s.mult > 1) msg += ` · SORPRESA ×${s.mult}`; if (golden) msg += ` · PALABRA DORADA ×${GOLDEN_WORD}`; if (final) msg += ' · DORADA ×2';
        $('dkMsg').textContent = msg + goalMsg + (earned ? ' · 🎁 ¡COFRE!' : '');
        $('dkMsg').className = 'dk-msg dk-only ' + s.kind + ' t-' + s.tier;
        celebrate(s, btn);
        coins();
      }, ms));
      return s;
    },
    end(g, sum, best) {
      document.body.classList.remove('dk-final'); st.best = Math.max(st.best, sum.score);
      if (!st.happyUntil || st.happyUntil < now()) st.happyUntil = now() + HAPPY_MS; persist(); coins(); intro(); ready(); endGoal();
      const day = dayNum(now()); $('dkBoard').replaceChildren(...fakeBoard(sum.score, best, day).map(x => { const li = document.createElement('li'); if (x.you) li.className = 'you'; li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = `${x.rank}. ${x.name}`; li.lastChild.textContent = x.score.toLocaleString('es'); return li; }));
      $('dkStats').textContent = `Tiradas ${st.spins} · jackpots ${st.jackpots} · casi-jackpots ${st.nears} · «ganancias» por debajo de la apuesta ${st.disguised}`;
      let n = 5; $('dkNoMore').hidden = false;
      const nextBonus = chainBonus(st.chain + 1);
      const lab = () => $('dkOneMore').textContent = `UNA MÁS · CADENA ×${st.chain + 1} · +${nextBonus} 🪙 (${n})`; lab();
      clearInterval(oneMoreT); oneMoreT = setInterval(() => { n--; if (n <= 0) go(true); else lab(); }, 1000);
    },
    stop() { clearInterval(oneMoreT); },
    state: st,
  };
  function x0(done) { return done.map(x => x.text).join(', '); }
  /** Four celebration levels: the party grows with the prize (n.º 9). */
  function celebrate(s, btn) {
    const tier = s.tier;
    if (s.kind === 'jackpot' || tier === 'mega') { audio.play('dk.jackpot'); screen('#FFD54A'); fx.rain(120); fx.shake(5); audio.haptic([30, 50, 30, 50, 60]); }
    else if (s.near) { audio.play('dk.near'); screen('#FF2E88'); }
    if (!s.celebrate) return;
    audio.play('dk.coins', { n: tier === 'small' ? 3 : tier === 'medium' ? 6 : tier === 'big' ? 9 : 12 });
    const colors = ['#FFD54A', '#FFF3B0', '#FF9F1C'];
    fx.burst($('dkSlot'), $('dkCoinsG'), { count: tier === 'small' ? 6 : tier === 'medium' ? 14 : tier === 'big' ? 26 : 40, colors });
    if (tier === 'medium') screen(s.disguised ? '#FF4DD2' : '#FFD54A');
    if (tier === 'big') { screen('#FFD54A'); fx.rain(40); fx.shake(2); audio.haptic([20, 30, 20]); }
  }
}
