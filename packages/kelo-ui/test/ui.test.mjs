import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fakeDoc as doc } from './fake-dom.mjs';
import * as ui from '../src/index.js';

test('initials and stable avatar colour', () => {
  assert.equal(ui.initials('Ada Lovelace'), 'AL');
  assert.equal(ui.initials('  kelo  '), 'K');
  assert.equal(ui.initials(''), '?');
  assert.equal(ui.avatarColor('ana'), ui.avatarColor('ana'));
  assert.ok(ui.AVATAR_HUES.includes(ui.avatarHue('x')));
  assert.equal(ui.hashString('a'), ui.hashString('a'));
});

test('covers: stable tone per seed, leading article skipped', () => {
  assert.equal(ui.toneForSeed('Python'), ui.toneForSeed('Python'));
  assert.ok(ui.toneNames().includes(ui.toneForSeed('Python')));
  assert.equal(ui.coverLetter('La ruta del dato'), 'R');
  assert.equal(ui.coverLetter('The Art'), 'A');
  assert.equal(ui.coverLetter(''), '');
  assert.match(ui.coverGradient('nope'), /linear-gradient/);
});

test('progress maths', () => {
  assert.equal(ui.clampPercent(140), 100);
  assert.equal(ui.clampPercent(-3), 0);
  assert.equal(ui.clampPercent('x'), 0);
  assert.equal(ui.percentOf(1, 4), 25);
  assert.equal(ui.percentOf(1, 0), 0);
  assert.match(ui.ringBackground(40), /40%/);
  assert.deepEqual(ui.segments(2, 3), [{ on: true }, { on: true }, { on: false }]);
  assert.ok(ui.segments(0, 3, true).every(s => s.on));
  assert.equal(ui.segments(0, 500).length, 60);
  assert.equal(ui.statusFor(0, 3), 'not-started');
  assert.equal(ui.statusFor(1, 3), 'in-progress');
  assert.equal(ui.statusFor(3, 3), 'completed');
});

test('text sequence advances and stops', () => {
  const calls = [], shown = [];
  const stop = ui.runTextSequence([{ time: 10, text: 'a' }, { time: 20, text: 'b' }, { time: 0, text: 'c' }], t => shown.push(t), { setTimer: (fn, ms) => { calls.push({ fn, ms }); return calls.length; }, clearTimer: () => {} });
  assert.deepEqual(shown, ['a']);
  calls.shift().fn();
  assert.deepEqual(shown, ['a', 'b']);
  stop();
  calls.shift().fn();
  assert.deepEqual(shown, ['a', 'b']);
});

test('progress components carry accessible semantics', () => {
  const bar = ui.progressBar(150, { label: 'X', doc });
  assert.equal(bar.getAttribute('role'), 'progressbar');
  assert.equal(bar.getAttribute('aria-valuenow'), '100');
  const ring = ui.progressRing(30, { label: 'Nivel', doc });
  assert.equal(ring.getAttribute('aria-label'), 'Nivel: 30%');
  assert.equal(ui.segmentedProgress(1, 4, { doc }).children.length, 4);
});

test('segmented control: pressed state, callbacks, count bubble', () => {
  let got;
  const tabs = ui.segmentedControl([{ value: 'a', label: 'A', icon: 'explore' }, { value: 'b', label: 'B', count: 3 }], { value: 'a', onChange: v => { got = v; }, doc });
  const [a, b] = tabs.element.children;
  assert.equal(a.getAttribute('aria-pressed'), 'true');
  b.onclick();
  assert.equal(got, 'b');
  assert.equal(a.getAttribute('aria-pressed'), 'false');
  assert.equal(b.getAttribute('aria-pressed'), 'true');
  assert.equal(ui.countBadge(0, undefined, doc), null);
  assert.equal(ui.countBadge(120, undefined, doc).textContent, '99+');
});

test('course card, hero, medal and empty state render their content and wire actions', () => {
  let clicks = 0;
  const card = ui.courseCard({ title: 'Python', category: 'Datos', description: 'd', meta: ['3 lecciones'], percent: 50, done: 1, total: 2, actionLabel: 'Continuar', onAction: () => { clicks += 1; } }, doc);
  const action = card.find(n => n.tag === 'button')[0];
  assert.equal(action.textContent, 'Continuar');
  action.onclick();
  assert.equal(clicks, 1);
  assert.ok(card.find(n => n.attrs.role === 'progressbar').length === 1);
  const hero = ui.continueHero({ title: 'T', actionLabel: 'Seguir', onAction() {}, percent: 10, doc });
  assert.match(hero.textContent, /Retoma donde lo dejaste/);
  const earned = ui.medal({ title: 'M', earned: true, doc });
  assert.match(earned.className, /earned/);
  assert.match(ui.medal({ title: 'M', earned: false, doc }).textContent, /Pendiente/);
  const empty = ui.emptyState({ icon: 'inbox', title: 'Nada', description: 'Aún no', doc });
  assert.match(empty.textContent, /Nada.*Aún no/);
  assert.equal(ui.footerNav({ onNext() {}, doc }).children[0].disabled, true);
});

test('every ku- class used by the builders has a style rule', () => {
  const css = readFileSync(new URL('../src/ui.css', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../src/components.js', import.meta.url), 'utf8');
  const used = new Set([...js.matchAll(/'((?:ku-[a-z-]+ ?)+)/g)].flatMap(m => m[1].trim().split(' ')));
  for (const cls of used) assert.ok(css.includes(`.${cls}`), `missing css for .${cls}`);
});

test('tokens define every var the component css reads (besides motion and per-component sizes)', () => {
  const css = readFileSync(new URL('../src/ui.css', import.meta.url), 'utf8');
  const tokens = readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8');
  const defined = new Set([...tokens.matchAll(/(--[a-z0-9-]+):/g)].map(m => m[1]));
  for (const m of css.matchAll(/var\((--[a-z0-9-]+)/g)) assert.ok(defined.has(m[1]) || m[1] === '--ku-size' || m[1] === '--kelo-ease-out' || /^--ku-(node-shift|c[a-z]{1,2})$/.test(m[1]), `undefined token ${m[1]}`);
  assert.ok(readdirSync(new URL('../licenses', import.meta.url)).length >= 5);
});
