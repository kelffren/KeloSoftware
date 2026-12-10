import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { SCENE_CLIPS, SCENE_POSTER, sceneStateFor, reactionAllowed } from '../site/assets/kelffren-escena/scene-player.mjs';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');

test('activos escena v1 existen y pesan lo esperado', () => {
  for (const clip of Object.values(SCENE_CLIPS)) {
    const p = `site/assets/kelffren-escena/${clip.file}`;
    assert.ok(existsSync(new URL(p, root)), p);
    assert.ok(statSync(new URL(p, root)).size > 300_000, p);
  }
  assert.ok(existsSync(new URL(`site/assets/kelffren-escena/${SCENE_POSTER}`, root)));
});

test('mapeo de estados lógicos a 4 clips', () => {
  assert.equal(sceneStateFor('saludo'), 'saluda');
  assert.equal(sceneStateFor('wrong'), 'piensa');
  assert.equal(sceneStateFor('campeon'), 'celebra');
  assert.equal(sceneStateFor('idle'), 'idle');
  assert.equal(reactionAllowed(0, 1000, 8000), true);
  assert.equal(reactionAllowed(1000, 4000, 8000), false);
  assert.equal(reactionAllowed(1000, 9000, 8000), true);
});

test('las tres apps consumen la escena y login/PvP no se referencian', () => {
  assert.match(read('site/lingo/companion.mjs'), /kelffren-escena/);
  assert.match(read('site/word-rush/index.html'), /kelffren-escena/);
  assert.match(read('site/academy/time-rush/kelffren.mjs'), /kelffren-escena/);
  assert.doesNotMatch(read('site/academy/time-rush/kelffren.mjs'), /pvp-kelffren.*escena|escena.*pvp-kelffren/);
});
