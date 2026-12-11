// KELO Time Rush · Audio táctil del combate (orden del fundador 2026-12-11):
// todo elemento tocado suena en inglés. Aquí se prueba el índice ES→EN+clip
// que usa combat.mjs y su cobertura sobre el contenido real servido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSpeakIndex, resolveSpeakText } from '../site/academy/time-rush/combat.mjs';
import {
  createCombatBattle, combatViewFor, forceMechanic, LAB_MECHANICS,
} from '../src/pvp/combat-engine.mjs';

const content = JSON.parse(readFileSync(
  new URL('../site/academy/time-rush/combat-content.json', import.meta.url), 'utf8'));
const index = buildSpeakIndex(content);

test('audio táctil: ES suena su inglés, EN suena él mismo, con clip si existe', () => {
  assert.equal(resolveSpeakText(index, 'joven', 'es'), 'young');
  assert.equal(resolveSpeakText(index, 'young', 'en'), 'young');
  assert.equal(index.enToClip.get('young'), 'en/young.mp3');
  // Frase ES de misión Combo → oración inglesa completa.
  const build = content.curated.builds[0];
  assert.equal(resolveSpeakText(index, build.es, 'es'), build.en);
  // Sin idioma (Lab): español conocido → equivalente; inglés → él mismo.
  assert.equal(resolveSpeakText(index, 'joven'), 'young');
  assert.equal(resolveSpeakText(index, 'went'), 'went');
});

test('audio táctil: cobertura 100% de elementos en todas las mecánicas', () => {
  let total = 0; let missing = 0; let clips = 0;
  const check = (text, lang) => {
    total++;
    const en = resolveSpeakText(index, text, lang);
    if (!en) { missing++; return; }
    if (index.enToClip.has(en.trim().toLowerCase())) clips++;
  };
  for (let seed = 1; seed <= 40; seed++) {
    for (const mech of [...LAB_MECHANICS, 'PowerClashCombat']) {
      const battle = createCombatBattle(content, { seed: seed * 97 + mech.length });
      forceMechanic(battle, 'host', mech);
      const b = combatViewFor(battle, 'host').board;
      if (!b) continue;
      for (const c of b.cards ?? []) check(c.text, c.lang);
      for (const w of b.words ?? []) check(w.text, 'en');
      for (const o of b.card?.options ?? []) check(o.text, 'es');
      if (b.card?.en) check(b.card.en, 'en');
      if (b.card?.text) check(b.card.text);
      if (b.card?.a) { check(b.card.a); check(b.card.b); }
      for (const m of b.missions ?? []) check(m.prompt, 'es');
    }
  }
  assert.ok(total > 3000, `elementos revisados: ${total}`);
  assert.equal(missing, 0, 'ningún elemento sin inglés que sonar');
  assert.ok(clips / total > 0.5, `mayoría con clip real: ${clips}/${total}`);
});
