// KELO Time Rush · Combat Lab completo (orden del fundador 2026-12-11):
// «faltan más mecánicas para el combatlab, te di 3» — las 3 oficiales son
// la base PvP y el Lab expone TODAS una a una: completo + 3 base + Choque
// + legacy fase 1/2, cada una jugable en solitario sin agotarse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAB_CATALOG, MECHANIC_LABELS } from '../site/academy/time-rush/combat.mjs';
import {
  createCombatBattle, applyCombatAction, combatViewFor, combatBotAction,
  forceMechanic, LAB_MECHANICS, COMBAT_MECHANICS, CLASH_MECHANIC,
} from '../src/pvp/combat-engine.mjs';

const content = JSON.parse(readFileSync(
  new URL('../site/academy/time-rush/combat-content.json', import.meta.url), 'utf8'));
const items = LAB_CATALOG.flatMap((g) => g.items);

test('catálogo Lab: completo + 3 oficiales + Choque + todas las legacy, sin duplicar', () => {
  const ids = items.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length, 'sin mecánicas duplicadas');
  assert.deepEqual(ids.slice(0, 6), ['', ...LAB_MECHANICS.slice(0, 3), CLASH_MECHANIC,
    'strategy'], 'orden: completo, base oficial, Choque, estrategia');
  assert.deepEqual(ids.filter((i) => i.startsWith('exp-')).length, 10,
    'top-10 experimentos en el Lab');
  assert.deepEqual(ids.slice(-8), LAB_MECHANICS.slice(3), 'legacy al final');
  assert.deepEqual(LAB_MECHANICS.slice(0, 3), [...COMBAT_MECHANICS], 'base = rotación PvP');
  for (const i of items) {
    assert.ok(i.name && i.trains && i.desc && i.speak, `${i.id || 'full'}: nombre/entrena/desc/voz`);
    if (i.id && i.id !== 'strategy' && !i.id.startsWith('exp-')) assert.ok(MECHANIC_LABELS[i.id], `${i.id}: etiqueta de jugador`);
  }
  const groups = LAB_CATALOG.map((g) => g.group);
  assert.ok(groups.some((g) => g.includes('Base oficial')));
  assert.ok(groups.some((g) => g.includes('Evento especial')));
});

test('cada mecánica del Lab se juega sola 60 golpes sin agotarse ni invalidar', () => {
  for (const item of items.filter((i) => i.id !== 'strategy' && !i.id.startsWith('exp-'))) {
    const battle = createCombatBattle(content, { seed: 42, config: { maxHp: 100000 } });
    if (item.id) {
      assert.equal(forceMechanic(battle, 'host', item.id), true, item.id);
      assert.equal(forceMechanic(battle, 'guest', item.id), true, item.id);
    }
    let hits = 0;
    for (let i = 0; i < 60; i++) {
      const action = combatBotAction(battle, 'host', true, () => 0.42);
      assert.ok(action, `${item.id || 'full'}: siempre hay jugada (i=${i})`);
      action.actionId = `lab-${item.id}-${i}`;
      const r = applyCombatAction(battle, 'host', action, 1000000 + i * 1000);
      assert.ok(!r.invalid, `${item.id || 'full'}: acción válida i=${i}`);
      if (r.correct) hits++;
    }
    assert.equal(hits, 60, `${item.id || 'full'}: 60 aciertos seguidos en solitario`);
    assert.ok(combatViewFor(battle, 'host').rival.hp < 100000, `${item.id}: daño visible`);
  }
});

test('Objetivos en solitario: al destruir todos entra tablero nuevo', () => {
  const battle = createCombatBattle(content, { seed: 7, config: { maxHp: 100000 } });
  forceMechanic(battle, 'host', 'TargetEliminationCombat');
  const firstGoal = combatViewFor(battle, 'host').board.goal;
  for (let i = 0; i < firstGoal + 3; i++) {
    const action = combatBotAction(battle, 'host', true, () => 0.42);
    action.actionId = `tgt-${i}`;
    const r = applyCombatAction(battle, 'host', action, 2000000 + i * 1000);
    assert.equal(r.correct, true, `golpe ${i} sigue acertando tras renovar`);
  }
  assert.ok(combatViewFor(battle, 'host').board.targetsLeft > 0, 'tablero renovado con blancos');
});
