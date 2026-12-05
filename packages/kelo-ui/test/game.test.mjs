import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeDoc as doc } from './fake-dom.mjs';
import * as ui from '../src/index.js';

test('path offset follows the 8-step zig-zag of the reference', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(ui.pathOffset), [0, 1, 2, 1, 0, -1, -2, -1, 0]);
});
test('lesson node states: locked disabled, current with ring and Start bubble, done with check', () => {
  const locked = ui.lessonNode({ index: 2, state: 'locked', doc });
  const lockedBtn = locked.find(n => n.className === 'ku-node-btn')[0];
  assert.equal(lockedBtn.disabled, true);
  assert.equal(locked.style['--ku-node-shift'], '80px');
  const current = ui.lessonNode({ index: 0, state: 'current', percent: 50, label: 'Saludos', doc });
  assert.ok(current.find(n => /ku-node-bubble/.test(n.className)).length);
  assert.ok(current.find(n => /ku-node-ring/.test(n.className)).length);
  assert.equal(current.find(n => n.className === 'ku-node-btn')[0].getAttribute('aria-current'), 'step');
});
test('option card reflects selection and result, with shortcut', () => {
  let picked = 0;
  const card = ui.optionCard({ text: 'el hombre', shortcut: 1, selected: true, status: 'wrong', onSelect: () => picked++, doc });
  assert.match(card.className, /is-selected/); assert.match(card.className, /is-wrong/);
  assert.equal(card.getAttribute('aria-pressed'), 'true');
  card.onclick(); assert.equal(picked, 1);
  assert.match(card.textContent, /el hombre1/);
});
test('hearts, xp, quests and leaderboard rows', () => {
  assert.equal(ui.heartsMeter(0, { doc }).getAttribute('aria-label'), '0 de 5 vidas');
  assert.match(ui.heartsMeter(3, { unlimited: true, doc }).textContent, /∞/);
  assert.match(ui.xpChip(40, { doc }).textContent, /40/);
  const q = ui.questCard({ title: 'Gana 20 XP', value: 20, current: 30, doc });
  assert.match(q.className, /is-done/);
  const r = ui.leaderboardRow({ rank: 1, name: 'Tú', xp: 30, me: true, doc });
  assert.match(r.className, /is-me/); assert.match(r.textContent, /30 XP/);
});
test('celebrate is a no-op under reduced motion', () => {
  const host = doc.createElement('div');
  assert.equal(ui.celebrate(host, { win: { matchMedia: () => ({ matches: true }) }, doc }), null);
  const layer = ui.celebrate(host, { pieces: 5, win: { matchMedia: () => ({ matches: false }), setTimeout: () => 0 }, doc });
  assert.equal(layer.children.length, 5);
});
