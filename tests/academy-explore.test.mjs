import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {original} from '../site/academy/original.mjs';
import {validateCatalog,emptyProgress,recordAnswer} from '../site/academy/engine.mjs';
import {groupOf,chipsFor,artFor,filterCourses,academyContinue,lingoContinue,continuePercent,lessonsLabel} from '../site/academy/explore-model.mjs';
import {profileFromUser,loadProfile} from '../site/academy/profile.mjs';
import {artNames} from '../packages/kelo-assets/src/index.js';
import {COURSE} from '../site/lingo/content.mjs';
import * as lingo from '../site/lingo/engine.mjs';
const imported=JSON.parse(await fs.readFile(new URL('../site/academy/imported.json',import.meta.url),'utf8'));
const courses=validateCatalog([...original,...imported]);

test('chips: only groups with real courses, in mockup order, every category covered', () => {
  const chips = chipsFor(courses);
  assert.deepEqual(chips.slice(0, 4), ['Todos', 'Idiomas', 'Ventas', 'Tecnología']);
  for (const c of courses) assert.ok(chips.includes(groupOf(c.category)), c.category);
  assert.deepEqual(chipsFor([]), ['Todos']);
});
test('every course maps to an existing illustration', () => {
  for (const c of courses) assert.ok(artNames().includes(artFor(c)), c.id);
  assert.equal(artFor(courses.find(c => c.id === 'ventas-practicas')), 'megaphone');
  assert.equal(artFor(courses.find(c => c.id === 'ai-basics')), 'robot');
});
test('filtering: accent-insensitive search, chip group, only started, sort', () => {
  assert.equal(filterCourses(courses, {query: 'ingles'}).length, 1);
  assert.ok(filterCourses(courses, {group: 'Ventas'}).every(c => groupOf(c.category) === 'Ventas'));
  assert.equal(filterCourses(courses, {query: 'zzzz'}).length, 0);
  const state = emptyProgress();
  assert.equal(filterCourses(courses, {onlyStarted: true, state}).length, 0);
  const c = courses[0], l = c.lessons[0];
  const s = recordAnswer(state, c, l, l.quiz.answer ?? 0).state;
  assert.deepEqual(filterCourses(courses, {onlyStarted: true, state: s}).map(x => x.id), [c.id]);
  const az = filterCourses(courses, {sort: 'az'}).map(x => x.title);
  assert.deepEqual(az, [...az].sort((a, b) => a.localeCompare(b, 'es')));
  assert.equal(lessonsLabel(1), '1 lección'); assert.equal(lessonsLabel(6), '6 lecciones');
});
test('continue card: real Academy progress, honest label, null without progress', () => {
  assert.equal(academyContinue(emptyProgress(), courses), null);
  const c = courses.find(x => x.id === 'english-sales'), l = c.lessons[0];
  const s = {...emptyProgress(), last: c.id + '/' + l.id};
  const m = academyContinue(s, courses);
  assert.equal(m.label, 'INGLÉS'); assert.equal(m.title, c.title); assert.equal(m.subtitle, l.title); assert.equal(m.percent, 25);
  assert.equal(continuePercent({...s, lessons: {[c.id + '/' + c.lessons[0].id]: {mastered: true}}}, c, c.lessons[1]), 75);
  assert.equal(academyContinue({...emptyProgress(), last: 'nope/x'}, courses), null);
});
test('continue card: KeloLingo progress is the only KELOLINGO label', () => {
  const course=COURSE, state=lingo.freshState();
  assert.equal(lingoContinue(state,course,lingo),null);
  const [first,second]=course.units[0].lessons;
  lingo.recordAnswer(state,first.exercises[0],true);
  const m=lingoContinue(state,course,lingo);
  assert.equal(m.lesson.id,first.id);
  assert.equal(m.percent,Math.round(100/first.exercises.length));
  lingo.completeLesson(state,first);
  assert.equal(lingoContinue(state,course,lingo).lesson.id,second.id);
  assert.equal(m.label, 'KELOLINGO'); assert.equal(m.source, 'lingo'); assert.equal(m.title, course.title);
  assert.ok(m.percent >= 0 && m.percent <= 100);
});
test('profile: real account fields only, https avatars only, no token needed offline', async () => {
  assert.equal(profileFromUser(null), null);
  assert.deepEqual(profileFromUser({email: 'ana@kelo.test', user_metadata: {avatar_url: 'https://x.test/a.png'}}), {name: 'ana', avatar: 'https://x.test/a.png'});
  assert.equal(profileFromUser({user_metadata: {name: 'Ana', avatar_url: 'javascript:alert(1)'}}).avatar, '');
  assert.equal(await loadProfile({session: {getItem: () => ''}, fetchImpl: () => { throw Error('no'); }}), null);
  assert.deepEqual(await loadProfile({session: {getItem: () => 't'}, fetchImpl: async () => ({ok: true, json: async () => ({user_metadata: {full_name: 'Ana Real'}})})}), {name: 'Ana Real', avatar: ''});
  assert.equal(await loadProfile({session: {getItem: () => 't'}, fetchImpl: async () => ({ok: false})}), null);
});
