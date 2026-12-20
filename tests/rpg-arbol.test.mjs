import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import words from '../src/rpg/words.json' with { type: 'json' };
import { resolved, seen } from '../site/rpg/progreso.mjs';
import { battleHub, treeLink } from '../site/rpg/batalla.mjs';

test('las 721 fichas del Árbol abren el rango correcto en Maestría', () => {
  const window = {};
  runInNewContext(readFileSync(new URL('../site/kelo-arbol-bus.js', import.meta.url), 'utf8'), { window });
  for (const { rank, word } of words) assert.equal(window.KeloArbolBus.rango(word), rank);
  assert.equal(window.KeloArbolBus.rango(''), 0);
  assert.match(treeLink('help'), /arbol-palabras\/\?palabra=help/);
});

test('solo puntúa la respuesta inglesa validada, nunca la pista española ni un turno expirado', t => {
  const events = [];
  globalThis.KeloArbolBus = {
    registrarVista: word => events.push(['vista', word]),
    registrarFallo: word => events.push(['fallo', word]),
    registrarAcierto: (word, source, points) => events.push([source, word, points]),
  };
  t.after(() => delete globalThis.KeloArbolBus);
  const inverse = { prompt: 'casa', speak: null };
  seen(inverse);
  seen({ word: 'house', speak: 'my house' });
  resolved(inverse, { correct: true }, 'house');
  resolved(inverse, { correct: false, reteach: { en: 'house' } }, 'home');
  resolved(inverse, { correct: false, expired: true }, 'house');
  resolved(inverse, {}, 'house');
  assert.deepEqual(events, [['vista', 'house'], ['KELO RPG', 'house', 15], ['fallo', 'house']]);
});

test('Batalla ofrece ambas variantes de cada tamaño de equipo y rutas de duelo', () => {
  const html = battleHub();
  for (const n of [2, 3]) for (const v of ['normal', 'coliseo']) {
    assert.ok(html.includes(`[data-format='${n}'][data-variant='${v}']`));
  }
  for (const route of ['modo=combat', 'modo=battle', 'modo=race', 'coliseo=1', 'parejas=1', 'berserker=1']) {
    assert.ok(html.includes('time-rush/?' + route));
  }
});
