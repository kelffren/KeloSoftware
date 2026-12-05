import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../site/lingo/engine.mjs';
import { COURSES, LEGACY_CHALLENGES } from '../site/lingo/content.mjs';

const mem = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
const english = COURSES.find(c => c.id === 'english');
const first = E.lessonsOf(english)[0];

test('seed courses are valid, real content, every challenge has one correct option', () => {
  E.validateCourses(COURSES);
  assert.ok(COURSES.length >= 3);
  assert.ok(COURSES.flatMap(E.lessonsOf).length >= 12);
  assert.throws(() => E.validateCourses([{ id: 'x', title: 'X', units: [{ id: 'u', title: 'U', lessons: [{ id: 'l', title: 'L', challenges: [{ id: 'c', type: 'SELECT', question: 'Q', options: [{ text: 'a', correct: true }, { text: 'b', correct: true }] }] }] }] }]), /exactamente una/);
});
test('path: first lesson current, rest locked; finishing a lesson unlocks the next', () => {
  const s = E.freshState();
  let p = E.coursePath(english, s);
  assert.equal(p.units[0].lessons[0].state, 'current');
  assert.equal(p.units[0].lessons[1].state, 'locked');
  for (const ch of first.challenges) assert.ok(E.answerCorrect(s, ch, new Date(2026, 11, 5)).ok);
  p = E.coursePath(english, s);
  assert.equal(p.units[0].lessons[0].state, 'done');
  assert.equal(p.units[0].lessons[1].state, 'current');
  assert.equal(s.points, first.challenges.length * E.POINTS_PER_CHALLENGE);
});
test('hearts: wrong answers cost a heart, never below zero; zero hearts blocks new lessons but not practice', () => {
  const s = E.freshState(), ch = first.challenges[0];
  for (let i = 0; i < 5; i++) assert.ok(E.answerWrong(s, ch).ok);
  assert.equal(s.hearts, 0);
  assert.equal(E.answerWrong(s, ch).error, 'hearts');
  assert.equal(E.answerCorrect(s, ch).error, 'hearts');
  assert.equal(E.canStart(first, s), false);
  s.pro = true; assert.equal(E.canStart(first, s), true); assert.equal(E.answerWrong(s, ch).error, 'pro');
});
test('practice: no heart loss on a wrong answer, +1 heart and +10 XP on a correct one', () => {
  const s = E.freshState(), ch = first.challenges[0];
  E.answerCorrect(s, ch); s.hearts = 3;
  assert.equal(E.answerWrong(s, ch).error, 'practice'); assert.equal(s.hearts, 3);
  const r = E.answerCorrect(s, ch); assert.ok(r.practice); assert.equal(s.hearts, 4); assert.equal(s.points, 20);
});
test('shop refill costs 10 XP and requires missing hearts', () => {
  const s = E.freshState();
  assert.equal(E.refillHearts(s).error, 'full');
  s.hearts = 1; assert.equal(E.refillHearts(s).error, 'points');
  s.points = 15; assert.ok(E.refillHearts(s).ok); assert.equal(s.hearts, 5); assert.equal(s.points, 5);
});
test('quests and leaderboard use only real data', () => {
  const s = E.freshState(); s.points = 60;
  assert.deepEqual(E.questProgress(s).map(q => q.done), [true, true, false, false, false, false]);
  const board = E.leaderboard(s);
  assert.equal(board.length, 1); assert.equal(board[0].me, true); assert.equal(board[0].xp, 60);
  assert.equal(E.leaderboard(s, { others: [{ name: '', xp: 9 }, { xp: 1 }] }).length, 1);
});
test('streak counts consecutive days', () => {
  const s = E.freshState();
  E.markDay(s, new Date(2026, 11, 4)); E.markDay(s, new Date(2026, 11, 5)); E.markDay(s, new Date(2026, 11, 5));
  assert.equal(s.streak, 2);
  E.markDay(s, new Date(2026, 11, 9)); assert.equal(s.streak, 1);
});
test('state persists and v1 KeloLingo progress migrates into the phonetics course', () => {
  const store = mem({ 'kelo-lingo-v1': JSON.stringify({ done: [0, 2], xp: 20, hearts: 3, streak: 4, lastDay: '2026-12-5' }) });
  const s = E.loadState(store, LEGACY_CHALLENGES);
  assert.equal(s.completed['ph-1'], true); assert.equal(s.completed['ph-3'], true);
  assert.equal(s.points, 20); assert.equal(s.hearts, 3); assert.equal(s.streak, 4); assert.equal(s.activeCourse, 'phonetics');
  assert.ok(E.saveState(store, s));
  assert.equal(E.loadState(store, LEGACY_CHALLENGES).points, 20);
  const junk = E.loadState(mem({ 'kelo-lingo-v2': JSON.stringify({ v: 2, hearts: 99, points: -4 }) }));
  assert.equal(junk.hearts, 5); assert.equal(junk.points, 0);
});
test('atribución, sin pagos y sin audio de licencia desconocida', () => {
  const notice = readFileSync(new URL('../site/lingo/NOTICE.md', import.meta.url), 'utf8');
  assert.match(notice, /d55da9588f92f08b3c704bd7efbf0bf131c0e5ca/);
  assert.match(readFileSync(new URL('../site/lingo/LICENSE-DUOLINGO-CLONE-MIT.txt', import.meta.url), 'utf8'), /MIT License/);
  const ui = readFileSync(new URL('../site/lingo/ui.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /stripe|checkout|card number|\.wav|\.mp3|github\.svg/i);
  assert.match(ui, /preloadArt/);
  assert.match(readFileSync(new URL('../site/lingo/art.mjs', import.meta.url), 'utf8'), /lingo\.character\.man/);
  assert.match(readFileSync(new URL('../site/kelo-phone.js', import.meta.url), 'utf8'), /register\('lingo','KeloLingo'/);
});
