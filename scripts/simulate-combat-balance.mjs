// KELO Time Rush · Simulación de balance Combat Engine V4.1
// ============================================================================
// GUÍA RÁPIDA: `node scripts/simulate-combat-balance.mjs [batallas]`
// Simula batallas PvP completas de 75 s con tres perfiles de jugador
// (precisión + segundos por acción según mecánica) sobre el motor REAL y el
// contenido REAL. Sirve para calibrar vida/daño con números: % de K.O.,
// daño medio, alcance del Choque y fases vistas. No escribe nada.
// Perfiles = hipótesis de diseño (sin telemetría aún): ajustar aquí cuando
// haya datos de partidas reales y volver a correr antes de tocar HP/daño.
// ============================================================================
import { createCombatBattle, applyCombatAction, combatBotAction, combatRng }
  from '../src/pvp/combat-engine.mjs';
import COMBAT_CONTENT from '../src/pvp/combat-content.json' with { type: 'json' };

const PROFILES = {
  novato: { acc: 0.55, secs: { ContinuousMatchCombat: 3.6, ComboConstructorCombat: 2.2, TranslationStrikeCombat: 2.6, PowerClashCombat: 3.6 } },
  medio: { acc: 0.75, secs: { ContinuousMatchCombat: 2.8, ComboConstructorCombat: 1.7, TranslationStrikeCombat: 2.0, PowerClashCombat: 2.8 } },
  experto: { acc: 0.90, secs: { ContinuousMatchCombat: 2.0, ComboConstructorCombat: 1.2, TranslationStrikeCombat: 1.4, PowerClashCombat: 2.0 } },
};
const DURATION_MS = 75_000;

function simulate(profile, seed) {
  const battle = createCombatBattle(COMBAT_CONTENT, { seed, config: { ...(process.argv[3] ? { maxHp: Number(process.argv[3]) } : {}), ...(process.argv[4] ? { clashAtBlock: Number(process.argv[4]) } : {}) } });
  const rng = combatRng(seed ^ 0xba1a);
  const nextAt = { host: 0, guest: 0 };
  const seen = new Set();
  let clashAt = null;
  for (;;) {
    const role = nextAt.host <= nextAt.guest ? 'host' : 'guest';
    const t = nextAt[role];
    if (t > DURATION_MS || battle.finished) break;
    const me = battle.players[role];
    seen.add(me.mechanic);
    if (me.mechanic === 'PowerClashCombat' && clashAt === null) clashAt = t / 1000;
    const knows = rng() < profile.acc;
    const action = combatBotAction(battle, role, knows, rng);
    if (!action) break;
    applyCombatAction(battle, role, action, 1_000_000 + t);
    const base = profile.secs[me.mechanic] ?? 2.5;
    nextAt[role] = t + base * 1000 * (0.8 + rng() * 0.4);
  }
  return {
    ko: battle.finished,
    endSecs: battle.finished ? Math.min(nextAt.host, nextAt.guest) / 1000 : 75,
    damage: (battle.players.host.damageDealt + battle.players.guest.damageDealt) / 2,
    clashAt, phases: seen.size,
    winnerHp: battle.finished
      ? Math.max(battle.players.host.hp, battle.players.guest.hp) : null,
  };
}

const battles = Number(process.argv[2]) || 2000;
for (const [name, profile] of Object.entries(PROFILES)) {
  const rs = Array.from({ length: battles }, (_, i) => simulate(profile, 10_000 + i));
  const pct = (f) => `${(100 * rs.filter(f).length / battles).toFixed(1)}%`;
  const avg = (f) => (rs.reduce((a, r) => a + f(r), 0) / battles).toFixed(1);
  const koTimes = rs.filter((r) => r.ko).map((r) => r.endSecs).sort((a, b) => a - b);
  const median = koTimes.length ? koTimes[Math.floor(koTimes.length / 2)].toFixed(1) : '—';
  console.log(
    `${name.padEnd(8)} acc=${profile.acc} · K.O. ${pct((r) => r.ko)}`
    + ` · K.O. mediano ${median}s · daño medio/jugador ${avg((r) => r.damage)}`
    + ` · Choque alcanzado ${pct((r) => r.clashAt !== null)}`
    + ` · fases vistas ${avg((r) => r.phases)}`);
}
