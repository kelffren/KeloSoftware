import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fakeDoc as doc } from './fake-dom.mjs';
import * as ui from '../src/index.js';

test('greeting by hour', () => {
  assert.equal(ui.greeting(new Date(2026, 0, 1, 8)), 'Buenos días');
  assert.equal(ui.greeting(new Date(2026, 0, 1, 15)), 'Buenas tardes');
  assert.equal(ui.greeting(new Date(2026, 0, 1, 22)), 'Buenas noches');
});
test('avatar stack: real names only, +N overflow, null when empty', () => {
  assert.equal(ui.avatarStack([], { doc }), null);
  assert.equal(ui.avatarStack(['  ', null], { doc }), null);
  const s = ui.avatarStack(['Ana', 'Luis', 'Eva'], { max: 2, doc });
  assert.equal(s.children.length, 3);
  assert.equal(s.children[2].textContent, '+1');
  assert.match(s.getAttribute('aria-label'), /Ana, Luis y 1 más/);
});
test('countUp shows the final value at once without animation support or with reduced motion', () => {
  const n = { textContent: '' };
  ui.countUp(n, 42, { win: undefined });
  assert.equal(n.textContent, '42');
  const reduced = { requestAnimationFrame() { throw new Error('should not animate'); }, matchMedia: () => ({ matches: true }) };
  ui.countUp(n, 7, { win: reduced });
  assert.equal(n.textContent, '7');
  let frames = 0; const win = { performance: { now: () => 0 }, matchMedia: () => ({ matches: false }), requestAnimationFrame(fn) { frames += 1; fn(frames > 3 ? 10000 : frames * 100); } };
  ui.countUp(n, 10, { win });
  assert.equal(n.textContent, '10');
});
test('activity feed renders real items with datetime and returns null when empty', () => {
  assert.equal(ui.activityFeed([], { doc }), null);
  const f = ui.activityFeed([{ text: 'Chat asignado', at: '2026-12-05T17:10:00Z' }, { text: '' }, { text: 'Sin fecha' }], { doc });
  assert.equal(f.children.length, 2);
  assert.equal(f.find(n => n.tag === 'time')[0].getAttribute('datetime'), '2026-12-05T17:10:00.000Z');
});
test('backdrop is decorative, brand panel and tool card render content', () => {
  const b = ui.backdrop({ doc });
  assert.equal(b.getAttribute('aria-hidden'), 'true');
  assert.ok(b.children.every(c => /kelo-motion-/.test(c.className)));
  const p = ui.brandPanel({ headline: 'H', subcopy: 'S', rows: [{ icon: 'learning', text: 'Academia' }], doc });
  assert.match(p.textContent, /H.*S.*Academia/);
  const c = ui.toolCard({ icon: 'learning', title: 'T', description: 'D', doc });
  assert.match(c.className, /ku-tool/);
  assert.match(ui.presencePill('3 activos', doc).textContent, /3 activos/);
  assert.match(ui.liveCounter(0, 'x', { doc }).textContent, /0x/);
});
test('scope.css carries exactly the tokens of tokens.css under .ku-scope', () => {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').trim();
  const tokens = strip(readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8')).replace('@media(prefers-color-scheme:dark){:root{', '@media(prefers-color-scheme:dark){.ku-scope:not(.ku-light){').replaceAll(':root{', '.ku-scope{');
  assert.equal(strip(readFileSync(new URL('../src/scope.css', import.meta.url), 'utf8')), tokens);
});
