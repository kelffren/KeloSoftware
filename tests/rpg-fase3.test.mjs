// Tests KELO RPG fase 3 · node --test tests/rpg-fase3.test.mjs
// Cooperativo: especialización, equipos 2v2/3v3, mazmorras, QTE de grupo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createProfile, specialization, equipItem, createItem, RpgError,
} from '../src/rpg/engine.mjs';
import {
  createRoom, joinRoom, fillBots, startRoom, chooseAction, answerAction,
  roomPublic, coopCatalog,
} from '../src/rpg/coop.mjs';
import { mountRpg } from '../src/rpg/http.mjs';
import { RPG_CONFIG as C } from '../src/rpg/config.mjs';
import WORDS from '../src/rpg/words.json' with { type: 'json' };

function seeded(seed = 7) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
const NOW = Date.UTC(2026, 11, 11, 19, 0, 0);
const prof = (id, name, seed = 7) => createProfile({ id, name, rng: seeded(seed), now: NOW });

/** Responde bien la acción pendiente del miembro (lee la respuesta interna). */
function answerRight(room, memberId, profiles, rng) {
  const me = room.members.find((m) => m.id === memberId);
  return answerAction(room, memberId, me.pending.exercise.answer, profiles, { rng, now: NOW });
}

test('especialización: derivada del equipo, cambia al equipar otra pieza', () => {
  const p = prof('rpg_a', 'Ana');
  const before = specialization(p);
  assert.ok(C.specialization.roles.includes(before.role));
  // Espada mítica + armadura de curación: debe empujar a atacante/curador.
  const sword = createItem({ slot: 'espada', quality: 'mitico', special: 'contraataque', rng: seeded(3), now: NOW });
  p.items.push(sword);
  equipItem(p, sword.id);
  const after = specialization(p);
  assert.equal(after.role, 'atacante');
  assert.ok(after.scores.atacante > before.scores.atacante);
  const armor = createItem({ slot: 'armadura', quality: 'mitico', special: 'curacion', rng: seeded(4), now: NOW });
  const helm = createItem({ slot: 'casco', quality: 'mitico', special: 'curacion', rng: seeded(5), now: NOW });
  const boots = createItem({ slot: 'botas', quality: 'mitico', special: 'regeneracion', rng: seeded(6), now: NOW });
  p.items.push(armor, helm, boots);
  equipItem(p, armor.id); equipItem(p, helm.id); equipItem(p, boots.id);
  assert.equal(specialization(p).role, 'curador');
});

test('equipo 2v2 normal: igualdad, objetivo elegido y daño solo al acertar', () => {
  const rng = seeded(21);
  const ana = prof('rpg_a', 'Ana', 1);
  const beto = prof('rpg_b', 'Beto', 2);
  const room = createRoom({ code: 'ABC234', kind: 'equipo', format: 2, variant: 'normal', host: ana, now: NOW, rng });
  joinRoom(room, beto); // balanceo: entra al equipo vacío
  assert.equal(room.members[1].team, 'B');
  fillBots(room, { rng });
  assert.equal(room.members.length, 4);
  const profiles = new Map([[ana.id, ana], [beto.id, beto]]);
  startRoom(room, profiles, { now: NOW });
  // Igualdad: todos 1000 HP, ventaja 0.
  for (const m of room.members) { assert.equal(m.maxHp, 1000); assert.equal(m.mods, null); }
  const enemy = room.members.find((m) => m.team === 'B');
  const hpBefore = enemy.hp;
  const chosen = chooseAction(room, ana.id, { action: 'atacar', targetId: enemy.id }, WORDS, ana, { rng });
  assert.ok(chosen.exercise.prompt);
  assert.equal(chosen.exercise.answer, undefined, 'la respuesta no viaja al cliente');
  const res = answerRight(room, ana.id, profiles, rng);
  assert.equal(res.correct, true);
  assert.ok(enemy.hp < hpBefore, 'el objetivo elegido recibió el golpe');
  // Fallar no hace daño al rival y duele un poco.
  const enemy2 = room.members.find((m) => m.team === 'B' && m.alive);
  const hp2 = enemy2.hp;
  chooseAction(room, ana.id, { action: 'atacar', targetId: enemy2.id }, WORDS, ana, { rng });
  const miss = answerAction(room, ana.id, 'respuesta mala seguro', profiles, { rng, now: NOW });
  assert.equal(miss.correct, false);
  assert.ok(miss.reteach, 'teach-first al fallar');
  assert.ok(enemy2.hp <= hp2);
});

test('equipo 3v3 Coliseo: atributos dentro del techo y curación a aliado', () => {
  const rng = seeded(33);
  const ana = prof('rpg_a', 'Ana', 1);
  const sword = createItem({ slot: 'espada', quality: 'mitico', special: 'contraataque', rng: seeded(3), now: NOW });
  sword.forgeLevel = 15;
  ana.items.push(sword); equipItem(ana, sword.id);
  const room = createRoom({ code: 'XYZ789', kind: 'equipo', format: 3, variant: 'coliseo', host: ana, now: NOW, rng });
  fillBots(room, { rng });
  assert.equal(room.members.length, 6);
  const profiles = new Map([[ana.id, ana]]);
  startRoom(room, profiles, { now: NOW });
  const me = room.members[0];
  assert.ok(me.mods.advantage <= C.coliseo.maxAdvantage + 1e-9, 'techo +40% también en equipo');
  assert.ok(me.maxHp >= 1000);
  const ally = room.members.find((m) => m.team === 'A' && m.id !== ana.id);
  ally.hp = 400;
  chooseAction(room, ana.id, { action: 'curar', targetId: ally.id }, WORDS, ana, { rng });
  const res = answerRight(room, ana.id, profiles, rng);
  assert.equal(res.correct, true);
  assert.ok(res.effect.healed > 0, 'curó al aliado elegido (los bots responden después)');
  // Objetivo inválido: atacar a un aliado.
  assert.throws(
    () => chooseAction(room, ana.id, { action: 'atacar', targetId: ally.id }, WORDS, ana, { rng }),
    (e) => e instanceof RpgError && e.code === 'objetivo_invalido',
  );
});

test('mazmorra: jefe con fases, QTE devastador y recompensas con ledger', () => {
  const rng = seeded(45);
  const ana = prof('rpg_a', 'Ana', 1);
  const goldBefore = ana.gold;
  const room = createRoom({
    code: 'DUN123', kind: 'mazmorra', variant: 'coliseo', dungeonId: 'subway',
    host: ana, now: NOW, rng,
  });
  fillBots(room, { rng });
  assert.equal(room.members.length, 3);
  const profiles = new Map([[ana.id, ana]]);
  startRoom(room, profiles, { now: NOW });
  assert.ok(room.boss.hp > 1600, 'jefe escalado al grupo');
  assert.equal(roomPublic(room, ana.id).entryCost.gold, 0, 'gancho Parte 2: entrada gratis hoy');

  // Baja al jefe hasta cruzar la fase 2: debe cargar el devastador.
  room.boss.hp = Math.floor(room.boss.maxHp * 0.7);
  chooseAction(room, ana.id, { action: 'atacar' }, WORDS, ana, { rng });
  answerRight(room, ana.id, profiles, rng);
  // Puede que los bots ya lo cruzaran; fuerza el cruce si aún no.
  if (!room.event && room.boss.phase === 1) {
    room.boss.hp = Math.floor(room.boss.maxHp * 0.6);
    chooseAction(room, ana.id, { action: 'atacar' }, WORDS, ana, { rng });
    answerRight(room, ana.id, profiles, rng);
  }
  assert.ok(room.boss.phase >= 2, 'el jefe cambió de fase');
  if (room.event) {
    assert.equal(room.event.type, 'devastador');
    // Durante el evento no hay acciones normales.
    assert.throws(
      () => chooseAction(room, ana.id, { action: 'atacar' }, WORDS, ana, { rng }),
      (e) => e.code === 'evento_activo',
    );
    chooseAction(room, ana.id, { action: 'evento' }, WORDS, ana, { rng });
    answerRight(room, ana.id, profiles, rng);
    assert.equal(room.event, null, 'el grupo interrumpió el devastador');
  }
  // Remata al jefe: victoria, oro y ledger.
  room.boss.hp = 10;
  if (room.event) { room.event = null; }
  chooseAction(room, ana.id, { action: 'atacar' }, WORDS, ana, { rng });
  const fin = answerRight(room, ana.id, profiles, rng);
  assert.equal(room.state, 'finished');
  assert.equal(room.winner, 'party');
  assert.ok(ana.gold > goldBefore, 'oro de mazmorra');
  assert.ok(fin.state.rewards.gold > 0);
  assert.equal(ana.rewardsLedger.length, 1);
  assert.match(ana.rewardsLedger[0].source, /^mazmorra:/);
  assert.equal(ana.stats.dungeonWon, 1);
});

test('QTE rescate: el atrapado no actúa y el grupo lo libera acertando', () => {
  const rng = seeded(58);
  const ana = prof('rpg_a', 'Ana', 1);
  const beto = prof('rpg_b', 'Beto', 2);
  const room = createRoom({
    code: 'RES123', kind: 'mazmorra', variant: 'normal', dungeonId: 'bodega',
    host: ana, now: NOW, rng,
  });
  joinRoom(room, beto);
  fillBots(room, { rng });
  const profiles = new Map([[ana.id, ana], [beto.id, beto]]);
  startRoom(room, profiles, { now: NOW });
  // Simula la trampa del jefe sobre Beto.
  const betoM = room.members.find((m) => m.id === beto.id);
  betoM.trapped = true;
  room.event = { type: 'rescate', trappedId: beto.id, needed: 2, progress: 0, attemptsLeft: 4 };
  assert.throws(
    () => chooseAction(room, beto.id, { action: 'atacar' }, WORDS, beto, { rng }),
    (e) => e.code === 'atrapado',
  );
  chooseAction(room, ana.id, { action: 'evento' }, WORDS, ana, { rng });
  answerRight(room, ana.id, profiles, rng); // Ana + bots ayudan
  assert.equal(room.event, null, 'rescate resuelto por el grupo');
  assert.equal(betoM.trapped, false);
});

test('catálogo coop y sala llena / código inválido', () => {
  const cat = coopCatalog();
  assert.deepEqual(cat.formats, [2, 3]);
  assert.equal(cat.dungeons.length, 3);
  assert.equal(cat.entryCost.gold, 0);
  const rng = seeded(9);
  const room = createRoom({ code: 'FUL123', kind: 'mazmorra', host: prof('rpg_1', 'Uno', 1), now: NOW, rng });
  joinRoom(room, prof('rpg_2', 'Dos', 2));
  joinRoom(room, prof('rpg_3', 'Tres', 3));
  assert.throws(() => joinRoom(room, prof('rpg_4', 'Cuatro', 4)), (e) => e.code === 'sala_llena');
});

test('HTTP coop: crear, bots, empezar, acción y respuesta sin filtrar respuesta', async () => {
  const routes = new Map();
  const app = {
    get: (path, fn) => routes.set(`GET ${path}`, fn),
    post: (path, fn) => routes.set(`POST ${path}`, fn),
  };
  mountRpg(app, { rng: seeded(77), now: () => NOW });
  const call = async (method, path, { body = {}, token = '', query = {} } = {}) => {
    const fn = routes.get(`${method} ${path}`);
    assert.ok(fn, `ruta ${method} ${path}`);
    let status = 200, payload = null;
    const req = {
      body, query, params: {}, ip: '127.0.0.1',
      get: (h) => (h === 'authorization' && token ? `Bearer ${token}` : ''),
    };
    const res = { set() {}, status(c) { status = c; return this; }, json(d) { payload = d; } };
    await fn(req, res);
    return { status, payload };
  };

  const created = (await call('POST', '/rpg-api/profile', { body: { name: 'Ana' } })).payload;
  assert.ok(created.profile.specialization.role, 'el perfil declara especialización');
  const token = created.token;
  const roomRes = (await call('POST', '/rpg-api/coop/create', {
    token, body: { kind: 'equipo', format: 2, variant: 'normal' },
  })).payload;
  const code = roomRes.state.code;
  assert.equal(code.length, 6);
  await call('POST', '/rpg-api/coop/bots', { token, body: { code } });
  const started = (await call('POST', '/rpg-api/coop/start', { token, body: { code } })).payload;
  assert.equal(started.state.state, 'battle');
  assert.equal(started.state.members.length, 4);
  const enemy = started.state.members.find((m) => m.team === 'B');
  const action = (await call('POST', '/rpg-api/coop/action', {
    token, body: { code, action: 'atacar', targetId: enemy.id },
  })).payload;
  assert.ok(action.chosen.exercise.options.length >= 2);
  assert.equal(action.chosen.exercise.answer, undefined);
  const answer = (await call('POST', '/rpg-api/coop/answer', {
    token, body: { code, answer: action.chosen.exercise.options[0] },
  })).payload;
  assert.equal(typeof answer.result.correct, 'boolean');
  const state = (await call('GET', '/rpg-api/coop/state', { token, query: { code } })).payload;
  assert.equal(state.state.code, code);
  assert.equal(state.persistent, false, 'persistencia honesta sin migración');
});
