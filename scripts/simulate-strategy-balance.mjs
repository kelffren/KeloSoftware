// Balance Estrategia e Impacto: ninguna política >55% vs equilibrado ni
// contra el campo; % de remontadas (ganar tras ir 250+ abajo).
// Uso: node scripts/simulate-strategy-balance.mjs [batallas]
import { simulateStrategyMatrix, simulateStrategyField, STRATEGY_POLICIES }
  from '../site/academy/time-rush/strategy-engine.mjs';
const battles = Number(process.argv[2]) || 600;
for (const [label, skill] of [['novato', 0.85], ['medio', 1], ['experto', 1.12]]) {
  const matrix = simulateStrategyMatrix({ battles, skill });
  const field = simulateStrategyField({ battles: Math.ceil(battles / 2), skill });
  console.log(`\nPerfil ${label} (${battles} batallas/política vs equilibrado):`);
  for (const p of STRATEGY_POLICIES) {
    console.log(`  ${p.padEnd(9)} vsEquilibrado ${matrix[p].vsBalancedWinPct}%`
      + ` · campo ${field[p].fieldWinPct}%`
      + ` · remontadas ${field[p].comebackWinPct}% de sus victorias`);
  }
}
