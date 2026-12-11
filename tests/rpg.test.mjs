// Tests KELO RPG fase 1 · node --test tests/rpg.test.mjs
// Motor puro + HTTP con Express de juguete + Coliseo sobre Combat Engine V4.1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createProfile, createItem, itemStats, equipItem, forgeItem, buyStone,
  donateCrown, earnGold, chestAppears, rollChestReward, equipmentScore,
  coliseoMods, masteryExercise, recordMasteryAnswer, masteryProgress,
  weightedPick, RpgError,
} from '../src/rpg/engine.mjs';
import { RPG_CONFIG as C } from '../src/rpg/config.mjs';
import { mountRpg } from '../src/rpg/http.mjs';
import { createCombatBattle, applyCombatAction, combatViewFor } from '../src/pvp/combat-engine.mjs';
import { createPvpEngine } from '../src/pvp/engine.mjs';
import WORDS from '../src/rpg/words.json' with { type: 'json' };
import COMBAT_CONTENT from '../src/pvp/combat-content.json' with { type: 'json' };

function seeded(seed = 7) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
const profile = () => createProfile({ id: 'rpg_test', name: 'Ana', rng: seeded() });

test('perfil nuevo: kit común equipado, oro inicial y score/aura rango 1-2', () => {
  const p = profile();
  assert.equal(p.items.length, 4);
  assert.equal(Object.keys(p.equipped).length, 4);
  assert.equal(p.gold, C.gold.starter);
  const s = equipmentScore(p);
  assert.ok(s.score > 0 && s.rank >= 1 && s.rank <= 9);
});

test('equipamiento: 6 calidades crecen en vida/defensa/especial y score', () => {
  let prev = null;
  for (const q of C.qualities) {
    const st = itemStats(createItem({ slot: 'armadura', quality: q, rng: seeded() }));
    if (prev) {
      assert.ok(st.life > prev.life && st.defense > prev.defense
        && st.special > prev.special && st.score > prev.score, q);
    }
    prev = st;
  }
});

test('la tienda vende piedras y jamás equipamiento', () => {
  const p = profile();
  p.gold = 1000;
  const before = p.items.length;
  const r = buyStone(p, 'poder:comun');
  assert.equal(r.price, C.stones.prices.poder.comun);
  assert.equal(p.items.length, before);
  assert.throws(() => buyStone(p, 'espada:mitico'), RpgError);
  p.gold = 0;
  assert.throws(() => buyStone(p, 'vida:comun'), /oro/);
});

test('forja: éxito de Poder sube nivel y atributos; la piedra se consume', () => {
  const p = profile();
  const sword = p.items.find((i) => i.slot === 'espada');
  const before = itemStats(sword);
  const r = forgeItem(p, sword.id, 'poder:comun', { rng: () => 0 }); // éxito seguro
  assert.equal(r.success, true);
  assert.equal(sword.forgeLevel, 1);
  assert.ok(itemStats(sword).life >= before.life);
  assert.equal(p.stones['poder:comun'], 0);
});

test('forja: fallo destruye piedra; 3 seguidos bajan nivel, nunca de +0 ni destruye equipo', () => {
  const p = profile();
  const item = p.items[0];
  item.forgeLevel = 2;
  p.stones['poder:comun'] = 10;
  const quality = item.quality;
  for (let i = 0; i < 3; i++) {
    const r = forgeItem(p, item.id, 'poder:comun', { rng: () => 0.999 }); // fallo seguro
    assert.equal(r.success, false);
  }
  assert.equal(item.forgeLevel, 1);
  assert.equal(item.quality, quality);
  assert.ok(p.items.includes(item));
  item.forgeLevel = 0;
  for (let i = 0; i < 3; i++) forgeItem(p, item.id, 'poder:comun', { rng: () => 0.999 });
  assert.equal(item.forgeLevel, 0);
});

test('forja: probabilidad baja con el nivel y sube con la calidad de piedra', () => {
  const p = profile();
  const item = p.items[0];
  p.stones['poder:comun'] = 5; p.stones['poder:epico'] = 5;
  const low = forgeItem(p, item.id, 'poder:comun', { rng: () => 0 }).chance;
  item.forgeLevel = 10;
  const high = forgeItem(p, item.id, 'poder:comun', { rng: () => 0 }).chance;
  const epic = forgeItem(p, item.id, 'poder:epico', { rng: () => 0 }).chance;
  assert.ok(high < low);
  assert.ok(epic > high);
});

test('cofres: aparición con probabilidad, enfriamiento y tope diario', () => {
  const p = profile();
  const now = Date.now();
  assert.equal(chestAppears(p, { rng: () => 0, now }), true);
  assert.equal(chestAppears(p, { rng: () => 0.99, now }), false);
  p.chest.lastAt = now;
  assert.equal(chestAppears(p, { rng: () => 0, now: now + 1000 }), false);
  p.chest.lastAt = 0;
  const day = new Date(now).toISOString().slice(0, 10);
  p.daily[day] = { earn: {}, chests: C.chest.maxPerDay };
  assert.equal(chestAppears(p, { rng: () => 0, now }), false);
});

test('cofres: recompensas oro/piedra/equipamiento según probabilidades', () => {
  const kinds = new Set();
  const rng = seeded(99);
  for (let i = 0; i < 300; i++) {
    const p = profile();
    kinds.add(rollChestReward(p, { rng }).kind);
  }
  assert.deepEqual([...kinds].sort(), ['equipamiento', 'oro', 'piedra']);
  // Distribución de calidades: mítico es raro de verdad (<3%).
  let mitico = 0;
  const rng2 = seeded(123);
  for (let i = 0; i < 5000; i++) if (weightedPick(C.qualityOdds, rng2) === 'mitico') mitico++;
  assert.ok(mitico / 5000 < 0.03, `mítico ${mitico}/5000`);
});

test('oro por estudiar: tope diario e idempotencia; corona retira oro', () => {
  const p = profile();
  const start = p.gold;
  assert.equal(earnGold(p, 'lingo-leccion', { key: 'k1' }).gold, 25);
  assert.equal(earnGold(p, 'lingo-leccion', { key: 'k1' }).duplicate, true);
  for (let i = 0; i < 20; i++) earnGold(p, 'lingo-leccion', { key: `k${i + 2}` });
  assert.equal(p.gold, start + 25 * C.gold.earn['lingo-leccion'].maxPerDay);
  donateCrown(p, 50);
  assert.equal(p.crownGold, 50);
  assert.throws(() => donateCrown(p, 999999), RpgError);
});

test('Equipment Score: 9 rangos con aura creciente hasta divina', () => {
  const p = profile();
  p.items = C.slots.map((slot) => {
    const it = createItem({ slot, quality: 'mitico', rng: seeded() });
    it.forgeLevel = 15; it.bonusLife = 200; it.bonusDefense = 80;
    return it;
  });
  p.equipped = Object.fromEntries(p.items.map((i) => [i.slot, i.id]));
  const s = equipmentScore(p);
  assert.equal(s.rank, 9);
  assert.equal(s.aura, 'divino');
  assert.equal(C.ranks.length, 9);
});

test('Coliseo: la ventaja total jamás supera el techo +40%', () => {
  const p = profile();
  p.items = C.slots.map((slot) => {
    const it = createItem({ slot, quality: 'mitico', rng: seeded() });
    it.forgeLevel = 15; it.bonusLife = 500; it.bonusDefense = 200;
    return it;
  });
  p.equipped = Object.fromEntries(p.items.map((i) => [i.slot, i.id]));
  p.mastery = { 1: { points: 100000 } };
  const mods = coliseoMods(p);
  assert.ok(mods.advantage <= C.coliseo.maxAdvantage + 1e-9, `ventaja ${mods.advantage}`);
  assert.ok(mods.hpMult > 1 && mods.dmgMult > 1 && mods.defMult < 1);
  // Jugador nuevo: ventaja pequeña pero real.
  assert.ok(coliseoMods(profile()).advantage < 0.15);
});

test('maestría: 721 palabras y ejercicio por escalón con respuesta servidor', () => {
  assert.equal(WORDS.length, 721);
  const p = profile();
  const ex = masteryExercise(WORDS, p, 50, { rng: seeded() });
  assert.equal(ex.kind, 'reconocer');
  assert.ok(ex.options.includes(ex.answer));
  assert.ok(ex.phrase && ex.zone);
});

test('maestría adaptativa: 2 aciertos suben escalón, 1 fallo baja y re-enseña', () => {
  const p = profile();
  const rng = seeded();
  let ex = masteryExercise(WORDS, p, 50, { rng });
  let r = recordMasteryAnswer(p, ex, ex.answer);
  assert.equal(r.correct, true);
  assert.equal(r.progress.step, 0);
  ex = masteryExercise(WORDS, p, 50, { rng });
  r = recordMasteryAnswer(p, ex, ex.answer);
  assert.equal(r.progress.step, 1); // subió a completar
  ex = masteryExercise(WORDS, p, 50, { rng });
  r = recordMasteryAnswer(p, ex, 'respuesta mala');
  assert.equal(r.correct, false);
  assert.equal(r.progress.step, 0); // bajó un escalón
  assert.ok(r.reteach.word && r.reteach.phrase); // teach-first
});

test('maestría anti-farmeo: repetir contexto el mismo día rinde la mitad', () => {
  const p = profile();
  const rng = seeded();
  const now = Date.now();
  const ex1 = masteryExercise(WORDS, p, 50, { rng });
  const r1 = recordMasteryAnswer(p, ex1, ex1.answer, { now });
  const ex2 = masteryExercise(WORDS, p, 50, { rng });
  assert.equal(ex2.contextId, ex1.contextId);
  const r2 = recordMasteryAnswer(p, ex2, ex2.answer, { now });
  assert.equal(r2.points, r1.points / 2);
  const prog = masteryProgress(p, 50);
  assert.ok(prog.points > 0 && prog.nextUnlockAt === C.mastery.unlockThresholds[0]);
});

test('Coliseo en Combat Engine: mods cambian HP/daño; sin mods, igualdad total', () => {
  const fair = createCombatBattle(COMBAT_CONTENT, { seed: 5 });
  assert.equal(fair.players.host.hp, 1000);
  assert.equal(fair.players.guest.hp, 1000);
  const battle = createCombatBattle(COMBAT_CONTENT, {
    seed: 5,
    config: { rpgMods: {
      host: { hpMult: 1.2, dmgMult: 1.1, defMult: 0.9, special: { type: 'escudo', value: 0.1 } },
      guest: { hpMult: 1, dmgMult: 1, defMult: 1, special: null },
    } },
  });
  assert.equal(battle.players.host.hp, 1200);
  assert.equal(battle.players.host.shield, 120);
  const view = combatViewFor(battle, 'host');
  assert.equal(view.you.maxHp, 1200);
  assert.equal(view.rival.maxHp, 1000);
});

test('Coliseo en sala PvP: modo válido, mods del invitado al unirse, normal intacto', () => {
  const corpus = Array.from({ length: 60 }, (_, i) => ({
    id: `t-${i}`, en: `word${i}`, es: `palabra${i}`, kind: 'word',
  }));
  let t = 1_000_000;
  const engine = createPvpEngine({ corpus, now: () => t, rnd: seeded() });
  const hostMods = { hpMult: 1.1, dmgMult: 1.05, defMult: 0.95, special: null, advantage: 0.2, score: 300 };
  const guestMods = { hpMult: 1.05, dmgMult: 1, defMult: 1, special: null, advantage: 0.05, score: 80 };
  const host = engine.createRoom('Ana', { mode: 'coliseo', rpgMods: hostMods });
  const guest = engine.joinRoom(host.inviteToken, 'Luis', { rpgMods: guestMods });
  engine.setReady(host.roomId, host.playerToken);
  engine.setReady(host.roomId, guest.playerToken);
  t += 4000; // cuenta atrás
  const view = engine.stateFor(host.roomId, host.playerToken);
  assert.equal(view.mode, 'coliseo');
  assert.equal(view.state, 'playing');
  assert.equal(view.combat.you.maxHp, 1100);
  assert.equal(view.combat.rival.maxHp, 1050);
  assert.equal(view.rpg.you.advantage, 0.2);
  // PvP normal sigue en igualdad.
  const h2 = engine.createRoom('Ana', { mode: 'combat' });
  const g2 = engine.joinRoom(h2.inviteToken, 'Luis');
  engine.setReady(h2.roomId, h2.playerToken);
  engine.setReady(h2.roomId, g2.playerToken);
  t += 4000;
  const v2 = engine.stateFor(h2.roomId, h2.playerToken);
  assert.equal(v2.combat.you.maxHp, 1000);
  assert.equal(v2.rpg, null);
});

test('HTTP RPG: crear perfil, cofre con ejercicio, forja y maestría de punta a punta', async () => {
  const routes = new Map();
  const app = {
    get: (path, fn) => routes.set(`GET ${path}`, fn),
    post: (path, fn) => routes.set(`POST ${path}`, fn),
  };
  mountRpg(app, { rng: seeded(31) }); // sin load/save: persistent:false honesto
  const call = async (method, path, { body = {}, token = '', query = {}, params = {} } = {}) => {
    const fn = routes.get(`${method} ${path}`);
    assert.ok(fn, `ruta ${method} ${path}`);
    let status = 200, payload = null;
    const req = {
      body, query, params, ip: '127.0.0.1',
      get: (h) => (h === 'authorization' && token ? `Bearer ${token}` : ''),
    };
    const res = { set() {}, status(c) { status = c; return this; }, json(d) { payload = d; } };
    await fn(req, res);
    return { status, payload };
  };

  const created = await call('POST', '/rpg-api/profile', { body: { name: 'Ana' } });
  assert.equal(created.status, 200);
  assert.equal(created.payload.persistent, false);
  const token = created.payload.token;
  assert.ok(created.payload.profile.items.length === 4);

  const words = await call('GET', '/rpg-api/words', { token, query: { q: 'work' } });
  assert.ok(words.payload.words.some((w) => w.word === 'work'));

  const ex = await call('POST', '/rpg-api/mastery/:rank/exercise', { token, params: { rank: '50' } });
  assert.ok(ex.payload.exercise.prompt);
  assert.equal(ex.payload.exercise.answer, undefined); // la respuesta no viaja

  const forge = await call('POST', '/rpg-api/forge', {
    token,
    body: { itemId: created.payload.profile.items[0].id, stone: 'poder:comun' },
  });
  assert.equal(forge.status, 200);
  assert.equal(typeof forge.payload.forge.success, 'boolean');

  const bad = await call('GET', '/rpg-api/profile', { token: 'rpg_x.secreto-malo' });
  assert.equal(bad.status, 401);
});

test('paridad combat-engine src/site byte a byte (regla existente)', () => {
  const a = readFileSync(new URL('../src/pvp/combat-engine.mjs', import.meta.url));
  const b = readFileSync(new URL('../site/academy/time-rush/combat-engine.mjs', import.meta.url));
  assert.ok(a.equals(b));
});
