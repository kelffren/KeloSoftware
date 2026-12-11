// KELO Time Rush · Estrategia e Impacto (prototipo Lab, orden 2026-12-11):
// cada decisión trascendental — daño por velocidad/combo/táctico, guardia
// que se rompe, energía guardable, rival que telegrafía. Sin dominante.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStrategyBattle, applyStrategyHit, applyStrategyMiss, tickStrategy,
  speedFactor, comboMultiplier, damageBreakdown, simulateStrategyMatrix,
} from '../site/academy/time-rush/strategy-engine.mjs';

test('fórmula: velocidad relativa amortiguada y combo con techo ×1,8', () => {
  assert.equal(speedFactor(100, 1600), 1.3);
  assert.equal(speedFactor(9000, 1600), 0.85);
  assert.ok(speedFactor(2000, 2800) > speedFactor(2000, 1100),
    'difícil en 2s vale más que fácil en 2s');
  assert.equal(comboMultiplier(0), 1);
  assert.equal(comboMultiplier(30), 1.8);
  const normal = damageBreakdown({ base: 30, type: 'normal', responseMs: 1700, combo: 0, tactical: 1 });
  assert.equal(normal.damage, 30);
});

test('guardia parte el daño, 🛡 la rompe y abre ventana ×1,4', () => {
  const s = createStrategyBattle({ seed: 5 });
  const intoGuard = applyStrategyHit(s, { base: 30, type: 'fast', responseMs: 1100, now: 1000 });
  assert.equal(intoGuard.breakdown.tactical, 0.5);
  const brk = applyStrategyHit(s, { base: 30, type: 'breaker', responseMs: 1900, now: 3000 });
  assert.ok(brk.guardDamage >= 29, 'rompeguardia castiga la guardia');
  assert.equal(brk.guardBroken, true, 'tras astillar, un 🛡 rompe la guardia');
  const window = applyStrategyHit(s, { base: 30, type: 'heavy', responseMs: 1500, now: 6000 });
  assert.equal(window.breakdown.tactical, 1.4);
  assert.ok(window.damage >= 70, `ventana pesada pega de verdad: ${window.damage}`);
  assert.match(window.explain, /táctico/);
});

test('interrumpir la carga y contraatacar expuesto multiplican', () => {
  const s = createStrategyBattle({ seed: 9 });
  s.rivalState = 'charging'; s.chargeEndsAt = 10000;
  const hit = applyStrategyHit(s, { base: 30, type: 'fast', responseMs: 900, now: 2000 });
  assert.equal(hit.breakdown.tactical, 1.25);
  assert.equal(hit.interrupted, true);
  assert.equal(s.rivalState, 'exposed');
  const counter = applyStrategyHit(s, { base: 30, type: 'normal', responseMs: 1200, now: 2600 });
  assert.equal(counter.breakdown.tactical, 1.5);
});

test('energía: se guarda con ⚡ y se gasta en 💥; fallar enfría y acelera carga', () => {
  const s = createStrategyBattle({ seed: 3 });
  s.player.energy = 100; s.rival.guard = 0; s.guardBrokenUntil = 999999;
  const saved = applyStrategyHit(s, { base: 30, type: 'fast', responseMs: 1000, now: 1000 });
  assert.equal(saved.energySpent, false);
  assert.equal(s.player.energy, 100, 'guardada para la ventana');
  const spent = applyStrategyHit(s, { base: 64, type: 'heavy', finisher: true, responseMs: 2000, now: 3000 });
  assert.equal(spent.energySpent, true);
  assert.equal(s.player.energy, 0);
  s.rivalState = 'charging'; s.chargeEndsAt = 20000;
  const miss = applyStrategyMiss(s, { now: 5000 });
  assert.equal(s.player.combo, 0);
  assert.equal(miss.chargeHastened, true);
  assert.ok(s.chargeEndsAt < 20000);
});

test('rival IA telegrafía: carga con energía y el remate entra si no interrumpes', () => {
  const s = createStrategyBattle({ seed: 11 });
  s.rival.energy = 90; s.nextRivalAt = 1000;
  tickStrategy(s, 1000);
  assert.equal(s.rivalState, 'charging');
  const hpBefore = s.player.hp;
  tickStrategy(s, s.chargeEndsAt + 10);
  assert.ok(s.player.hp < hpBefore, 'la carga no interrumpida cuesta vida');
});

test('determinismo: misma semilla, misma batalla', () => {
  const run = () => {
    const s = createStrategyBattle({ seed: 77 });
    for (let i = 0; i < 30; i++) {
      tickStrategy(s, i * 700);
      applyStrategyHit(s, { base: 30, type: ['fast', 'breaker', 'heavy'][i % 3],
        responseMs: 1200, now: i * 700 + 300 });
    }
    return [s.player.hp, s.rival.hp, s.rivalState, s.events.length];
  };
  assert.deepEqual(run(), run());
});

test('balance: ninguna política pura domina >55% vs equilibrado', () => {
  for (const skill of [0.85, 1, 1.12]) {
    const matrix = simulateStrategyMatrix({ battles: 1000, skill });
    for (const policy of ['fast', 'heavy', 'breaker', 'random', 'synergy', 'counter']) {
      assert.ok(matrix[policy].vsBalancedWinPct <= 55,
        `${policy} skill ${skill}: ${matrix[policy].vsBalancedWinPct}%`);
    }
    assert.ok(matrix.balanced.vsBalancedWinPct >= 40
      && matrix.balanced.vsBalancedWinPct <= 60, 'espejo equilibrado ~50%');
  }
});

test('capas: sinergia por zona, potencial visible, remontada y decisivos', async () => {
  const { potentialDamage } = await import('../site/academy/time-rush/strategy-engine.mjs');
  const s = createStrategyBattle({ seed: 21 });
  s.rival.guard = 0; s.guardBrokenUntil = 999999;
  const p1 = potentialDamage(s, { base: 30, type: 'heavy', synergyKey: 'Trabajo' }, 1000);
  assert.ok(p1 > 60, `potencial pesado en ventana visible: ${p1}`);
  let ev;
  for (let i = 0; i < 3; i++) {
    ev = applyStrategyHit(s, { base: 30, type: 'fast', responseMs: 1000,
      synergyKey: 'Trabajo', now: 1000 + i * 1500 });
  }
  assert.equal(ev.synergyCount, 3);
  assert.ok(ev.synergyMult > 1, 'sinergia Trabajo construye multiplicador');
  applyStrategyMiss(s, { now: 9000 });
  assert.equal(s.synergy.count, 0, 'fallar corta la sinergia');
  // Remontada: contra y remate valen más perdiendo por 250+.
  s.player.hp = 500; s.rival.hp = 900; s.player.energy = 100;
  s.rivalState = 'exposed'; s.stateUntil = 999999;
  const counter = applyStrategyHit(s, { base: 30, type: 'normal', responseMs: 1200, now: 10000 });
  assert.equal(counter.breakdown.tactical, 1.65);
  const fin = applyStrategyHit(s, { base: 64, type: 'heavy', finisher: true,
    responseMs: 2000, now: 12000 });
  assert.equal(fin.energyMult, 1.85);
  assert.ok(s.decisive.length >= 1, 'momento decisivo registrado');
});

test('IA adaptativa: si siempre vas rápido, el rival se guarda y lo telegrafía', () => {
  const s = createStrategyBattle({ seed: 31 });
  for (let i = 0; i < 7; i++) {
    applyStrategyHit(s, { base: 30, type: 'fast', responseMs: 900, now: 1000 + i * 1200 });
  }
  s.rival.guard = 10; s.nextRivalAt = 20000; s.rivalState = 'open';
  const events = tickStrategy(s, 20000);
  assert.equal(s.rivalState, 'guarding');
  assert.ok(events.some((e) => e.kind === 'rival-adapts'));
  assert.match(s.adaptLabel, /leyó tu ritmo/);
});

test('habilidad por primera palabra: 🛡 escudo propio absorbe, ❤️ cura, 🔥 quema', () => {
  const s = createStrategyBattle({ seed: 7 });
  assert.equal(s.player.guard, 0, 'tu escudo no viene de serie: se gana con 🛡');
  const sh = applyStrategyHit(s, { base: 30, type: 'breaker', now: 1000 });
  assert.equal(sh.shieldGained, 45);
  assert.equal(s.player.guard, 45);
  assert.ok(sh.guardDamage > 0, 'el escudazo también agrieta el escudo rival');
  s.player.hp = 500;
  const heal = applyStrategyHit(s, { base: 30, type: 'heal', now: 2000 });
  assert.equal(heal.healed, 60);
  assert.equal(s.player.hp, 560);
  const crit = applyStrategyHit(s, { base: 30, type: 'heavy', now: 3000 });
  assert.ok(crit.damage >= 60, '💥 crítico pega grande');
  applyStrategyHit(s, { base: 30, type: 'burn', now: 4000 });
  const hpBefore = s.rival.hp;
  tickStrategy(s, 6000); tickStrategy(s, 8000);
  assert.ok(s.rival.hp < hpBefore, '🔥 quema hace daño en el tiempo');
  // El escudo absorbe el golpe rival punto por punto.
  const s2 = createStrategyBattle({ seed: 11 });
  applyStrategyHit(s2, { base: 30, type: 'breaker', now: 1000 });
  s2.rivalState = 'charging'; s2.chargeEndsAt = 2000;
  const events = tickStrategy(s2, 2000);
  const hitEv = events.find((e) => e.kind === 'rival-charge-hit');
  assert.ok(hitEv.absorbed > 0, 'escudo absorbe parte del remate');
  assert.equal(s2.player.hp, 1000 - hitEv.damage);
  assert.ok(hitEv.damage < 92, 'con escudo entra menos que el remate entero');
});
