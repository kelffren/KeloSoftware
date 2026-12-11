// KELO Time Rush · Estrategia e Impacto (prototipo Lab, orden 2026-12-11):
// cada decisión trascendental — daño por velocidad/combo/táctico, guardia
// que se rompe, energía guardable, rival que telegrafía. Sin dominante.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStrategyBattle, applyStrategyHit, applyStrategyMiss, tickStrategy,
  speedFactor, comboMultiplier, damageBreakdown, simulateStrategyMatrix, strategyView,
  startAbilityWindow, abilityWindowProgress, clearAbilityWindow, expireAbilityWindow,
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
  s.rivalState = 'charging'; s.chargeStartedAt = 0; s.chargeEndsAt = 10000;
  // Básico: frena la carga (medidor retrocede), no la para de una.
  const chip = applyStrategyHit(s, { base: 30, type: 'fast', responseMs: 900, now: 2000 });
  assert.equal(chip.breakdown.tactical, 1.25);
  assert.equal(chip.chargeChipped, true);
  assert.equal(chip.interrupted, false);
  assert.ok(s.chargeEndsAt > 10000, 'el medidor retrocede: ganaste tiempo');
  // Segundo básico: la para y queda expuesto.
  const hit = applyStrategyHit(s, { base: 30, type: 'fast', responseMs: 900, now: 2600 });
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
    for (const policy of ['fast', 'heavy', 'breaker', 'berserker', 'random', 'synergy', 'counter']) {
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

test('habilidad por primera palabra: 🛡 invulnerable, ❤️ cura, 🩸 berserker sacrifica vida', async () => {
  const s = createStrategyBattle({ seed: 7 });
  assert.equal(s.player.invulnerable, false, 'no vienes invulnerable: se gana con 🛡');
  const sh = applyStrategyHit(s, { base: 30, type: 'breaker', now: 1000 });
  assert.equal(sh.shieldUp, true);
  assert.equal(s.player.invulnerable, true);
  assert.ok(sh.guardDamage > 0, 'el escudazo también agrieta el escudo rival');
  s.player.hp = 500;
  const heal = applyStrategyHit(s, { base: 30, type: 'heal', now: 2000 });
  assert.equal(heal.healed, 60);
  assert.equal(s.player.hp, 560);
  const crit = applyStrategyHit(s, { base: 30, type: 'heavy', now: 3000 });
  assert.ok(crit.damage >= 60, '💥 crítico pega grande');
  // 🩸 Berserker: -8% de vida máxima (80) por el golpe más fuerte,
  // claramente por encima del crítico en las mismas condiciones.
  const { berserkerCost } = await import('../site/academy/time-rush/strategy-engine.mjs');
  assert.equal(berserkerCost(1000, 1000), 80);
  assert.equal(berserkerCost(100, 1000), 50, 'con poca vida el coste se ajusta');
  assert.equal(berserkerCost(2, 1000), 1, 'nunca te mata');
  const sB = createStrategyBattle({ seed: 7 });
  sB.rival.guard = 0; sB.guardBrokenUntil = 999999;
  const critOpen = applyStrategyHit(sB, { base: 30, type: 'heavy', responseMs: 1700, now: 1000 });
  const sB2 = createStrategyBattle({ seed: 7 });
  sB2.rival.guard = 0; sB2.guardBrokenUntil = 999999;
  const berserk = applyStrategyHit(sB2, { base: 30, type: 'berserker', responseMs: 1700, now: 1000 });
  assert.equal(berserk.selfDamage, 80);
  assert.equal(sB2.player.hp, 920);
  assert.ok(berserk.damage > critOpen.damage,
    `🩸 ${berserk.damage} > 💥 ${critOpen.damage}`);
  // Atraviesa la guardia: no se parte a la mitad como el crítico.
  const sG = createStrategyBattle({ seed: 7 });
  const berserkGuard = applyStrategyHit(sG, { base: 30, type: 'berserker', responseMs: 1700, now: 1000 });
  assert.equal(berserkGuard.breakdown.tactical, 1, '🩸 atraviesa la guardia');
  assert.ok(berserkGuard.damage > 100, 'contra guardia sigue brutal');
  // Con 30 HP el sacrificio se ajusta y quedas vivo.
  const sLow = createStrategyBattle({ seed: 7 });
  sLow.player.hp = 30;
  const low = applyStrategyHit(sLow, { base: 30, type: 'berserker', now: 1000 });
  assert.equal(low.selfDamage, 15);
  assert.equal(sLow.player.hp, 15);
  // 🛡 INVULNERABLE: el golpe grande cargado entero se anula (daño 0).
  const s2 = createStrategyBattle({ seed: 11 });
  applyStrategyHit(s2, { base: 30, type: 'breaker', now: 1000 });
  s2.rivalState = 'charging'; s2.chargeEndsAt = 2000;
  const events = tickStrategy(s2, 2000);
  const hitEv = events.find((e) => e.kind === 'rival-charge-hit');
  assert.equal(hitEv.blocked, true);
  assert.equal(hitEv.damage, 0, 'invulnerable: daño 0');
  assert.equal(hitEv.absorbed, 92, 'bloqueó el remate entero');
  assert.equal(s2.player.hp, 1000);
  assert.equal(s2.player.invulnerable, false, 'la burbuja se consume al bloquear');
  // No se acumula y caduca tras 5 golpes tuyos sin que te ataquen.
  const s3 = createStrategyBattle({ seed: 11 });
  applyStrategyHit(s3, { base: 30, type: 'breaker', now: 1000 });
  const again = applyStrategyHit(s3, { base: 30, type: 'breaker', now: 2000 });
  assert.equal(again.shieldAlready, true, 'reactivar no acumula');
  let expired = null;
  for (let i = 0; i < 5; i++) {
    expired = applyStrategyHit(s3, { base: 30, type: 'normal', now: 3000 + i * 1000 });
  }
  assert.equal(expired.shieldExpired, true);
  assert.equal(s3.player.invulnerable, false, 'caducó tras 5 golpes tuyos');
});

test('medidor de carga: progreso, evento RIVAL_CHARGING y cooldowns rival', () => {
  const s = createStrategyBattle({ seed: 11 });
  s.rival.energy = 90; s.nextRivalAt = 1000;
  const evs = tickStrategy(s, 1000);
  const charging = evs.find((e) => e.kind === 'rival-charging');
  assert.equal(charging.type, 'RIVAL_CHARGING');
  assert.equal(charging.durationMs, 3600, 'ventana real para reaccionar');
  assert.equal(s.rivalCooldowns.heavy, 3, 'su 💥 entra en cooldown');
  const mid = strategyView(s, 1000 + 1800);
  assert.ok(mid.chargeProgress > 0.45 && mid.chargeProgress < 0.55,
    `a mitad de carga el medidor va a la mitad: ${mid.chargeProgress}`);
  assert.equal(mid.chargeKind, 'heavy');
  // 💥 Crítico interrumpe de una.
  const stop = applyStrategyHit(s, { base: 30, type: 'heavy', responseMs: 1500, now: 3000 });
  assert.equal(stop.interrupted, true);
  assert.equal(strategyView(s, 3000).chargeProgress, 0);
});

test('rival usa habilidades: ❤️ se cura tocado y su fila lo muestra', () => {
  const s = createStrategyBattle({ seed: 4 });
  s.rival.hp = 200; s.nextRivalAt = 1000;
  let healed = null;
  for (let i = 0; i < 12 && !healed; i++) {
    const evs = tickStrategy(s, 1000 + i * 3000);
    healed = evs.find((e) => e.kind === 'rival-heal');
    if (!healed) { s.nextRivalAt = 1000 + (i + 1) * 3000; s.rivalState = 'open'; }
  }
  assert.ok(healed && healed.healed > 0, 'el rival se curó');
  assert.equal(s.rivalCooldowns.heal, 2, 'su ❤️ en cooldown 2');
});

test('⏱ ventana de activación: 3 s exactos, timeout = miss, a tiempo no expira', () => {
  const s = createStrategyBattle({ seed: 7 });
  s.player.combo = 4;
  const ev = startAbilityWindow(s, { type: 'berserker', now: 10000 });
  assert.equal(ev.type, 'ABILITY_WINDOW');
  assert.equal(ev.durationMs, 3000, 'exactamente 3 segundos');
  assert.equal(ev.endsAt - ev.startedAt, 3000);
  assert.equal(abilityWindowProgress(s.abilityWindow, 11500), 0.5);
  assert.equal(expireAbilityWindow(s, 12999), null, 'aún dentro de la ventana');
  const out = expireAbilityWindow(s, 13000);
  assert.equal(out.type, 'ABILITY_TIMEOUT');
  assert.equal(out.ability, 'berserker');
  assert.equal(s.abilityWindow, null, 'ventana cerrada tras el miss');
  assert.equal(s.player.combo, 0, 'timeout rompe el combo como un fallo');
  assert.equal(s.player.misses, 1, 'cuenta como miss');
  // Completar dentro de la ventana: se cierra sin miss.
  startAbilityWindow(s, { type: 'breaker', now: 20000 });
  clearAbilityWindow(s);
  assert.equal(expireAbilityWindow(s, 99999), null, 'completada a tiempo no expira');
  assert.equal(s.player.misses, 1, 'sin miss extra');
});
