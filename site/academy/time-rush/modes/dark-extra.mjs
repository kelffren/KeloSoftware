// KELO Time Rush · Modo Dark v3 (t82u, «ponles todas»): pure logic for functions 11-49 of docs/KELO-TIME-RUSH-DARK-49.md.
// No DOM, no audio, no real money: every amount is a fictitious «ficha» that cannot be bought, sold or cashed out.
// Notifications are in-page only (no Web Push, no e-mail). The learning engine (session.mjs/memory.mjs) is only READ here.
export const DAY = 864e5;
export const dayOf = t => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / DAY);
const seeded = n => { let s = (Math.abs(Math.floor(n)) * 9301 + 49297) % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };

// n.º 11 · progressive jackpot with pity: chance grows with every spin without one, guaranteed on the 25th.
export const PITY = 25, PITY_STEP = 0.004;
export const jackpotChance = (base, dry = 0) => (dry >= PITY - 1 ? 1 : Math.min(1, base + dry * PITY_STEP));

// n.º 13 · 1-3 stars per round, thresholds visible while playing (3rd star also needs a recovered error or no error).
export const STARS = [2500, 5000, 8000];
export function starsOf(g) {
  let n = STARS.filter(x => g.score >= x).length;
  if (n === 3 && !(g.recovered >= 1 || g.hits === g.total)) n = 2;
  return n;
}
export const nextStar = score => STARS.find(x => score < x) ?? null;

// n.º 14 · streak freezer earned by playing (one every 5 rounds, max 2). n.º 23 · streak milestones 3/7/14/30.
export const FREEZE_EVERY = 5, FREEZE_MAX = 2, MILESTONES = [[3, 1, 'Llama 3'], [7, 2, 'Llama 7'], [14, 2, 'Llama 14'], [30, 3, 'Llama 30']];
export function earnFreeze(st) { st.roundsTotal = (st.roundsTotal || 0) + 1; if (st.roundsTotal % FREEZE_EVERY === 0 && (st.freezes || 0) < FREEZE_MAX) { st.freezes = (st.freezes || 0) + 1; return true; } return false; }
/** Before playDay(): missed days covered by freezers keep the streak alive. Returns freezers used. */
export function applyFreezes(st, now) {
  if (st.lastDay == null) return 0; const missed = dayOf(now) - st.lastDay - 1;
  if (missed < 1 || missed > (st.freezes || 0) || !st.streak) return 0;
  st.freezes -= missed; st.lastDay = dayOf(now) - 1; return missed;
}
export function streakMilestone(st) {
  const m = MILESTONES.find(([d]) => d === st.streak); st.milestones = st.milestones || [];
  if (!m || st.milestones.includes(m[0])) return null; st.milestones.push(m[0]); return { days: m[0], rarity: m[1], badge: m[2] };
}

// n.º 15 · cliffhanger: the seen item closest to mastery. n.º 16 · words «about to be forgotten». n.º 38 · garden of mastered words.
export function cliffhanger(memory, corpus, isMastered) {
  const c = corpus.filter(x => memory.items[x.id] && !isMastered(memory, x.id)).map(x => ({ x, s: memory.items[x.id] }))
    .sort((a, b) => b.s.stage - a.s.stage || b.s.streak - a.s.streak)[0];
  return c ? { en: c.x.en, es: c.x.es, left: Math.max(1, 3 - c.s.stage) } : null;
}
export function dangerWords(memory, corpus, now, n = 3) {
  return corpus.filter(x => memory.items[x.id]?.stage >= 2 && memory.items[x.id].due <= now + DAY).sort((a, b) => memory.items[a.id].due - memory.items[b.id].due).slice(0, n).map(x => x.en);
}
export function garden(memory, corpus, isMastered, now) {
  return corpus.filter(x => isMastered(memory, x.id)).map(x => ({ en: x.en, lit: memory.items[x.id].due > now }));
}

// n.º 17 · interrupted round: «Terminar» with ≥ 5 s left is saved; resuming gives ×2 fichas for those seconds (closest
// version: the learning engine always runs a full, fresh 45 s round, so the seconds come back as a ×2 window, not as a shorter clock).
export const RESUME_MIN = 5000, RESUME_TTL = DAY;
export function savePending(st, leftMs, now) { st.pending = leftMs >= RESUME_MIN ? { left: Math.round(leftMs), at: now } : null; return st.pending; }
export const pendingOffer = (st, now) => (st.pending && now - st.pending.at < RESUME_TTL ? st.pending : null);

// n.º 18 · weekly leagues with relegation zone (20 SIMULATED players, labelled as such).
export const LEAGUES = ['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'], LEAGUE_SIZE = 21, PROMOTE = 5, RELEGATE = 5;
export const weekOf = t => Math.floor((dayOf(t) + 3) / 7); // weeks start on Monday
const BOTS = ['Valeria_77', 'TheRealMax', 'Sofi.ok', 'JuanPro', 'Lu_Rush', 'NeoCarlos', 'Mia★', 'DaniFire', 'Ari_EN', 'Pau.go', 'Leo_K', 'Cami88', 'Tomi.EN', 'Isa_Rush', 'Bruno7', 'Ale.fx', 'Rocío', 'Nico_ES', 'Mar_99', 'Gael.tr'];
export function leagueState(st, now) {
  const w = weekOf(now); st.league = st.league || { week: w, tier: 0, pts: 0 };
  if (st.league.week !== w) { // settle last week
    const r = leagueBoard(st.league, st.league.week, 1).find(x => x.you).rank;
    const move = r <= PROMOTE ? 1 : r > LEAGUE_SIZE - RELEGATE ? -1 : 0;
    st.league = { week: w, tier: Math.max(0, Math.min(LEAGUES.length - 1, st.league.tier + move)), pts: 0, last: move };
  }
  return st.league;
}
/** frac = fraction of the week elapsed (bots accumulate through the week). */
export function leagueBoard(lg, week, frac) {
  const r = seeded(week * 7 + lg.tier * 131), base = 9000 * (1 + lg.tier * 0.6);
  const rows = BOTS.map(n => ({ name: n, pts: Math.round(base * (0.25 + r() * 1.5) * Math.max(0.05, frac) / 10) * 10, bot: true }));
  rows.push({ name: 'Tú', pts: lg.pts, you: true });
  return rows.sort((a, b) => b.pts - a.pts).map((x, i) => ({ ...x, rank: i + 1, zone: i < PROMOTE ? 'up' : i >= LEAGUE_SIZE - RELEGATE ? 'down' : '' }));
}
export const weekFrac = now => ((dayOf(now) + 3) % 7 + (now % DAY) / DAY) / 7;

// n.º 19 · «Camino KELO»: 50 nodes, a node every 8 correct answers, a boss (chest) every 5 nodes.
export const PATH_NODES = 50, NODE_HITS = 8, BOSS_EVERY = 5;
export function pathAdvance(st, hits) {
  const before = Math.min(PATH_NODES, Math.floor((st.pathXp || 0) / NODE_HITS)); st.pathXp = (st.pathXp || 0) + hits;
  const after = Math.min(PATH_NODES, Math.floor(st.pathXp / NODE_HITS)), bosses = [];
  for (let n = before + 1; n <= after; n++) if (n % BOSS_EVERY === 0) bosses.push(n);
  return { node: after, gained: after - before, bosses };
}

// n.º 20 · daily challenge: the same target for everybody on a calendar day, one double chest per day (closest version: the
// questions themselves stay chosen by the memory engine, so the shared part is the target, not the word list).
export function dailyChallenge(day) { const r = seeded(day * 17 + 3); return { day, hits: 10 + Math.floor(r() * 7), acc: [0.7, 0.75, 0.8][Math.floor(r() * 3)] }; }
export const challengeDone = (c, g) => g.hits >= c.hits && (g.total ? g.hits / g.total : 0) >= c.acc;

// n.º 21 · Wordle-style share grid (no spoilers).
export function shareGrid(marks, sum, day) {
  const d = new Date(day * DAY + 12 * 3600e3), when = `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
  const row = marks.map(m => (m === 'ok' ? '🟩' : m === 'rec' ? '🟨' : '🟥')).join('');
  return `KELO Time Rush ⚡ ${when}\n${row.match(/.{1,20}/gu)?.join('\n') ?? ''}\n${sum.hits}/${sum.total} · ${sum.recovered} recuperadas · ${'★'.repeat(sum.stars || 0)}${'☆'.repeat(3 - (sum.stars || 0))}`;
}

// n.º 22 · ghost of your best round: score per second of the best run.
export const ghostAt = (ghost, sec) => (ghost?.length ? ghost[Math.min(ghost.length - 1, Math.max(0, sec))] : 0);

// n.º 24 · hot reels: a real hit streak raises the chance of a premium symbol (0…1).
export const heat = g => Math.min(1, (g.fire || 0) / 4 + (g.streak || 0) * 0.05);

// n.º 25 · reels made of the session's words (short ones fit a reel).
export const wordFits = en => typeof en === 'string' && en.length <= 6 && !/\s/.test(en);
export const WORD_REEL_P = 0.22, WORD_REEL_BONUS = 30;

// n.º 26 · cascade: after a prize, an answer within 1.5 s gives a free spin; up to 4 in a row.
export const CASCADE_MS = 1500, CASCADE_MAX = 4;
export const cascadeNext = (c, dtMs, prevWon) => (prevWon && dtMs < CASCADE_MS ? Math.min(CASCADE_MAX, c + 1) : 0);

// n.º 27 · boosters before the round (fichas). The 45 s clock is the learning core, so «+5 s» became «+5 s of ×3».
export const BOOSTERS = { shield: { label: '🛡️ Escudo', cost: 150 }, start2: { label: '🚀 ×2 10 s', cost: 200 }, boost5: { label: '⏱️ +5 s ×3', cost: 250 } };
export function buyBoosters(st, ids) { const sel = ids.filter(id => BOOSTERS[id]); const cost = sel.reduce((s, id) => s + BOOSTERS[id].cost, 0); if (cost > st.coins) return null; st.coins -= cost; return sel; }

// n.º 28 · chest slots unlocked by correct answers (not by waiting). n.º 47 · visible odds + legendary guaranteed every 20.
export const RARITY = [['común', 0.6, 50], ['rara', 0.28, 150], ['épica', 0.1, 400], ['legendaria', 0.02, 1500]];
export const SLOTS = 4, SLOT_NEED = [3, 6, 10, 15], OVERFLOW = 100, LEGEND_PITY = 20;
export function rollRarity(st, rnd, min = 0) {
  st.chestDry = (st.chestDry || 0) + 1;
  let i; if (st.chestDry >= LEGEND_PITY) i = 3; else { let r = rnd(); i = 0; while (i < RARITY.length - 1 && r >= RARITY[i][1]) { r -= RARITY[i][1]; i++; } }
  i = Math.max(i, min); if (i === 3) st.chestDry = 0; return i;
}
export function earnChest(st, rnd, min = 0) {
  st.slots = st.slots || [];
  if (st.slots.length >= SLOTS) { st.coins += OVERFLOW; return { overflow: true }; }
  const r = rollRarity(st, rnd, min); st.slots.push({ r, need: SLOT_NEED[r], got: 0 }); return { rarity: r };
}
/** One correct answer unlocks the first locked slot a bit (one chest unlocks at a time). Returns the slot that just opened. */
export function slotTick(st) { const s = (st.slots || []).find(x => x.got < x.need); if (!s) return null; s.got++; return s.got >= s.need ? s : null; }
export const readyCount = st => (st.slots || []).filter(x => x.got >= x.need).length;
export const pityLeft = st => LEGEND_PITY - (st.chestDry || 0);

// n.º 29 · free 30-level season pass (calendar month); XP = correct answers.
export const PASS_LEVELS = 30, PASS_XP = 15;
export const monthOf = t => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
export function passAdd(st, xp, now) {
  const m = monthOf(now); if (!st.pass || st.pass.season !== m) st.pass = { season: m, xp: 0 };
  const before = Math.min(PASS_LEVELS, Math.floor(st.pass.xp / PASS_XP)); st.pass.xp += xp;
  const after = Math.min(PASS_LEVELS, Math.floor(st.pass.xp / PASS_XP)), rewards = [];
  for (let l = before + 1; l <= after; l++) rewards.push(passReward(l));
  return { level: after, rewards };
}
export const passReward = l => (l % 10 === 0 ? { level: l, skin: ['neon', 'espacio', 'animales'][l / 10 - 1] } : l % 5 === 0 ? { level: l, chest: 2 } : { level: l, coins: 100 + l * 20 });

// n.º 31 · daily wheel, 8 sectors; the needle often stops right next to the top prize.
export const WHEEL = [100, 200, 400, 100, 1000, 200, 5000, 300], WHEEL_W = [0.22, 0.2, 0.12, 0.22, 0.05, 0.12, 0.01, 0.06], TOP = 6, WHEEL_NEAR = 0.45;
export function spinWheel(st, rnd, now) {
  if (st.wheelDay === dayOf(now)) return null; st.wheelDay = dayOf(now);
  let r = rnd(), i = 0; while (i < WHEEL.length - 1 && r >= WHEEL_W[i]) { r -= WHEEL_W[i]; i++; }
  let near = false; if (i !== TOP && rnd() < WHEEL_NEAR) { i = rnd() < 0.5 ? TOP - 1 : TOP + 1; near = true; }
  st.coins += WHEEL[i]; return { i, prize: WHEEL[i], near, angle: 360 * 5 + (360 - (i * 45 + (near ? (i < TOP ? 40 : 5) : 22.5))) };
}

// n.º 32 · double or nothing on the coins won this round (last 10 s, once).
export function doubleOrNothing(st, amount, rnd) { const a = Math.max(0, Math.min(amount, st.coins)); if (!a) return null; const win = rnd() < 0.5; st.coins += win ? a : -a; return { win, amount: a }; }

// n.º 33 · five paylines: almost every spin lights something (+2…+8 each, spin costs 10).
export const LINES = 5, LINE_P = 0.32;
export function paylines(rnd) { const lit = Array.from({ length: LINES }, () => rnd() < LINE_P); const pay = lit.reduce((s, on) => s + (on ? 2 + Math.floor(rnd() * 7) : 0), 0); return { lit, pay }; }

// n.º 34 · lives: 5, a round costs one, one recharges every 25 min, or refill with fichas.
export const LIVES = 5, LIFE_MS = 25 * 60e3, REFILL = 400;
export function livesNow(st, now) {
  if (st.lives == null) { st.lives = LIVES; st.lifeAt = now; }
  if (st.lives >= LIVES) { st.lifeAt = now; return st.lives; }
  const n = Math.floor((now - st.lifeAt) / LIFE_MS); if (n > 0) { st.lives = Math.min(LIVES, st.lives + n); st.lifeAt += n * LIFE_MS; }
  return st.lives;
}
export const nextLifeMs = (st, now) => (livesNow(st, now) >= LIVES ? 0 : LIFE_MS - (now - st.lifeAt));
export function useLife(st, now) { if (livesNow(st, now) < 1) return false; if (st.lives === LIVES) st.lifeAt = now; st.lives--; return true; }
export function refillLives(st, now) { if (st.coins < REFILL || livesNow(st, now) >= LIVES) return false; st.coins -= REFILL; st.lives = LIVES; st.lifeAt = now; return true; }

// n.º 35 · in-page streak reminder (no push), at most once a day.
export function streakReminder(st, now) {
  if (!st.streak || st.lastDay !== dayOf(now) - 1 || st.remindDay === dayOf(now)) return null;
  st.remindDay = dayOf(now); return { streak: st.streak, ms: (dayOf(now) + 1) * DAY + new Date(now).getTimezoneOffset() * 60000 - now };
}

// n.º 36 · personalised happy hour at the hour you usually play.
export function noteHour(st, now) { st.hours = st.hours || Array(24).fill(0); st.hours[new Date(now).getHours()]++; }
export function happyHour(st, now) {
  const h = st.hours || []; const total = h.reduce((s, x) => s + x, 0); if (total < 3) return null;
  const fav = h.indexOf(Math.max(...h)), d = new Date(now), start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), fav).getTime();
  const s = now >= start + 3600e3 ? start + DAY : start; return { hour: fav, active: now >= s && now < s + 3600e3, startsIn: Math.max(0, s - now), endsIn: Math.max(0, s + 3600e3 - now) };
}

// n.º 37 · welcome-back bonus after ≥ 2 days away (bigger the longer).
export const returnBonus = (st, now) => { if (st.lastDay == null) return null; const away = dayOf(now) - st.lastDay; return away >= 2 ? { away, coins: 300 * Math.min(away, 7), rarity: away >= 7 ? 2 : 1 } : null; };

// n.º 39 · prestige after 50 more mastered words: cosmetic reset, +10 % fichas forever.
export const PRESTIGE_AT = 50;
export const canPrestige = (st, mastered) => mastered - (st.prestigeBase || 0) >= PRESTIGE_AT;
export function prestige(st, mastered) { if (!canPrestige(st, mastered)) return false; st.prestige = (st.prestige || 0) + 1; st.prestigeBase = mastered; return true; }
export const prestigeMult = st => 1 + 0.1 * (st.prestige || 0);

// n.º 40 · 85 % zone: shows the rolling accuracy against the 85 % target and pays a bonus inside it (closest version: the
// difficulty itself is already adapted by the learning engine, which stays untouched).
export const ZONE = [0.75, 0.95], ZONE_BONUS = 10;
export function zoneOf(marks) { const last = marks.slice(-8); if (last.length < 4) return null; const acc = last.filter(m => m !== 'bad').length / last.length; return { acc, inZone: acc >= ZONE[0] && acc <= ZONE[1] }; }

// n.º 41 · last-10-s frenzy. n.º 42 · English announcer lines per prize tier.
export const FRENZY_MS = 10000, FRENZY_TEMPO = 1.3;
export const ANNOUNCER = { small: [], medium: ['Nice!', 'Good job!'], big: ['Awesome!', 'Great!', 'Excellent!'], mega: ['Jackpot!', 'Amazing!', 'Incredible!'] };

// n.º 43 · «one step from the next place»: the end board always puts a rival a few points above you (FABRICATED, labelled simulado).
export function tightBoard(board, rnd) {
  const me = board.find(x => x.you); if (!me || me.rank === 1) return board;
  const above = board[me.rank - 2]; above.score = me.score + 10 * (1 + Math.floor(rnd() * 9)); above.tight = true;
  return board.sort((a, b) => b.score - a.score).map((x, i) => ({ ...x, rank: i + 1 }));
}

// n.º 44 · named ghost rival who runs alongside you; losing offers an immediate rematch.
const RIVALS = [['Lu_Rush', '🦊'], ['NeoCarlos', '🐉'], ['Mia★', '🦄'], ['DaniFire', '🔥'], ['Sofi.ok', '🐼']];
export function rivalPlan(best, day) { const r = seeded(day * 31 + Math.floor(best / 500)), [name, avatar] = RIVALS[Math.floor(r() * RIVALS.length)]; return { name, avatar, target: Math.round(Math.max(1800, best * (0.85 + r() * 0.25)) / 10) * 10 }; }
export const rivalScore = (p, el) => Math.round(p.target * Math.pow(Math.min(1, el / 45000), 1.15) / 10) * 10;

// n.º 45 · album of symbols and chests. n.º 46 · duplicate badges → dust → craft the badge you want.
export const SERIES = { Frutas: ['🍒', '🍋'], Brillos: ['🔔', '⭐', '💎'], Suerte: ['7️⃣'], Cofres: ['común', 'rara', 'épica', 'legendaria'] };
export function albumAdd(st, key) {
  st.album = st.album || []; if (st.album.includes(key)) return null; st.album.push(key);
  const done = Object.entries(SERIES).find(([, keys]) => keys.includes(key) && keys.every(k => st.album.includes(k)));
  if (done) { st.badges = st.badges || []; const b = 'Serie ' + done[0]; if (!st.badges.includes(b)) st.badges.push(b); return b; }
  return null;
}
export const DUST = { épica: 25, legendaria: 100 }, CRAFT = 100;
export function addBadge(st, badge, rarity) { st.badges = st.badges || []; if (!st.badges.includes(badge)) { st.badges.push(badge); return 'new'; } st.dust = (st.dust || 0) + (DUST[rarity] || 10); return 'dust'; }
export function craft(st, badge) { st.badges = st.badges || []; if ((st.dust || 0) < CRAFT || st.badges.includes(badge)) return false; st.dust -= CRAFT; st.badges.push(badge); return true; }

// n.º 48 · reel skins and avatar (identity only, bought with fichas).
export const SKINS = { clasico: { label: 'Clásico', cost: 0, sym: ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'] }, neon: { label: 'Neón', cost: 3000, sym: ['💜', '💙', '💚', '💛', '🩷', '7️⃣'] },
  espacio: { label: 'Espacio', cost: 3000, sym: ['🚀', '🪐', '☄️', '👽', '🌙', '7️⃣'] }, animales: { label: 'Animales', cost: 3000, sym: ['🐱', '🐶', '🦊', '🐼', '🐯', '7️⃣'] } };
export const AVATARS = ['😎', '🦊', '🐉', '🤖', '👑', '🦄'], AVATAR_COST = 800;
export function buySkin(st, id) { st.skins = st.skins || ['clasico']; const s = SKINS[id]; if (!s) return false; if (!st.skins.includes(id)) { if (st.coins < s.cost) return false; st.coins -= s.cost; st.skins.push(id); } st.skin = id; return true; }
export function buyAvatar(st, a) { st.avatars = st.avatars || ['😎']; if (!AVATARS.includes(a)) return false; if (!st.avatars.includes(a)) { if (st.coins < AVATAR_COST) return false; st.coins -= AVATAR_COST; st.avatars.push(a); } st.avatar = a; return true; }
export const skinSym = (st, sym, base) => { const i = base.indexOf(sym); return i < 0 ? sym : (SKINS[st.skin] || SKINS.clasico).sym[i]; };

// n.º 49 · smart pause every 10 rounds: shows time played and offers ending on a high with a bonus.
export const PAUSE_EVERY = 10, PAUSE_BONUS = 500;
export const pauseOffer = st => (st.roundsTotal || 0) > 0 && st.roundsTotal % PAUSE_EVERY === 0;
