// «Inglés para Ganar Más» (t66u): the single English course. Real data only: every item must match a real lesson file
// (title + minutes), every English lesson must be in the course, progress is read from the old state without changing it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {MODULES,COVER,CHECKOUT_URL,allItems,pathItems,itemDone,courseProgress,moduleProgress,nextItem,plan30,planDay,readCourseMeta,writeCourseMeta,checkoutTarget,COURSE_KEY} from '../site/academy/ganar-mas-model.mjs';
import {original} from '../site/academy/original.mjs';

const dir = new URL('../site/academy/learn/lessons/', import.meta.url);
const lesson = id => JSON.parse(readFileSync(new URL(id + '.json', dir), 'utf8'));
const index = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8')).lessons;

test('every item is a real lesson with the same title and minutes', () => {
  for (const i of allItems()) {
    if (i.kind === 'learn') { const l = lesson(i.lesson); assert.equal(l.title, i.title, i.id); assert.equal(l.minutes, i.minutes, i.id); assert.ok(index.includes(i.lesson), i.id); }
    if (i.kind === 'academy') { const c = original.find(x => x.id === i.course), l = c?.lessons.find(x => x.id === i.lesson); assert.ok(l, i.id); assert.equal(l.title, i.title); assert.equal(l.minutes, i.minutes); }
    if (i.kind === 'episode') { const e = JSON.parse(readFileSync(new URL('../site/academy/cinematic-english/episodio-01.json', import.meta.url), 'utf8')); assert.equal(e.id, i.episode); assert.equal(e.duracion_min, i.minutes); assert.ok(i.title.includes(e.titulo)); }
    if (i.kind === 'video') assert.ok(readdirSync(new URL('../site/academy/' + i.href.slice(2), import.meta.url)).some(f => f.endsWith('.mp4')), i.id);
  }
  const ids = allItems().map(i => i.id); assert.equal(new Set(ids).size, ids.length, 'no duplicates');
});

test('all English lessons are in the course path; Spanish sales lessons only in the extra module', () => {
  const inPath = new Set(pathItems().filter(i => i.kind === 'learn').map(i => i.lesson));
  for (const id of index) {
    const l = lesson(id);
    if (l.course === 'KELO English') assert.ok(inPath.has(id), id + ' missing from the course');
    else { assert.ok(!inPath.has(id), id); assert.ok(MODULES.find(m => m.extra).items.some(i => i.lesson === id), id + ' not in extra'); assert.match(l.lang, /^es/); }
  }
  for (const l of original.find(c => c.id === 'english-sales').lessons) assert.ok(pathItems().some(i => i.lesson === l.id), l.id);
  assert.deepEqual(pathItems().slice(0, 3).map(i => i.title), ['Saludar y preguntar', 'Precio y entrega', 'Hola, me llamo…']);
});

test('one progress bar from progress saved before the course existed, without changing it', () => {
  const old = {version: 1, lessons: {'english-sales/greeting': {mastered: true}}, episodes: {t1e01: {passed: true}},
    learn: {lessons: {'en-cap-01': {mastered: true, bestXp: 120}, 'en-cap-02': {mastered: false}, 'ventas-objecion-precio': {mastered: true}}}};
  const copy = structuredClone(old), tracked = pathItems().filter(i => i.tracked !== false).length;
  const p = courseProgress(old);
  assert.equal(p.done, 3, 'Spanish sales lesson does not count'); assert.equal(p.total, tracked); assert.equal(p.percent, Math.round(300 / tracked)); assert.ok(p.started);
  assert.deepEqual(old, copy, 'state untouched');
  assert.equal(nextItem(old).title, 'Precio y entrega');
  assert.deepEqual(moduleProgress(old, MODULES[0]), {done: 1, total: 2});
  assert.equal(itemDone(old, pathItems().find(i => i.kind === 'video')), null, 'videos are not tracked');
  assert.deepEqual(courseProgress({}), {done: 0, total: tracked, percent: 0, started: false});
  assert.deepEqual(courseProgress(null).percent, 0);
});

test('30-day plan uses every English item once, in order, with review days', () => {
  const {days, totalMinutes, averageMinutes} = plan30();
  assert.equal(days.length, 30);
  assert.deepEqual(days.flatMap(d => d.items.map(i => i.id)), pathItems().map(i => i.id));
  assert.ok(days.every(d => d.review === !d.items.length));
  assert.equal(totalMinutes, days.reduce((n, d) => n + d.minutes, 0)); assert.equal(averageMinutes, Math.round(totalMinutes / 30));
  assert.equal(planDay(null), 1); const now = Date.now();
  assert.equal(planDay(now - 3 * 86400000 - 1000, now), 4); assert.equal(planDay(now - 90 * 86400000, now), 30);
});

test('cover keeps the owner text verbatim and $1 never charges without a real checkout', () => {
  assert.equal(COVER.eyebrow, 'KELO ACADEMY PRESENTA'); assert.equal(COVER.title, 'INGLÉS PARA GANAR MÁS');
  assert.equal(COVER.cta, 'Comienza hoy por solo $1.'); assert.equal(COVER.closing, 'Tu esfuerzo merece un mejor futuro.');
  assert.equal(COVER.story.length, 10); assert.equal(COVER.story[0], '¿Cuántos años más vas a vivir así?');
  assert.equal(CHECKOUT_URL, ''); assert.equal(checkoutTarget(), null); assert.equal(checkoutTarget('javascript:alert(1)'), null);
  assert.equal(checkoutTarget(' https://pay.example/x '), 'https://pay.example/x');
});

test('course memory lives in its own key and survives corrupt data', () => {
  const mem = {}; const storage = {getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }};
  assert.deepEqual(readCourseMeta(storage), {introSeen: false, startedAt: null});
  assert.ok(writeCourseMeta(storage, {introSeen: true, startedAt: 5})); assert.deepEqual(readCourseMeta(storage), {introSeen: true, startedAt: 5});
  mem[COURSE_KEY] = '{bad'; assert.deepEqual(readCourseMeta(storage), {introSeen: false, startedAt: null});
  assert.equal(writeCourseMeta({setItem() { throw Error(); }}, {}), false);
});
