// Phase 2: editor building blocks: valid templates for every type, drafts storage, import/export, admin rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { listExercises, exerciseTemplate, templateTypes, blankLesson, validateLesson, createRunner } from '../packages/kelo-learn/src/index.js';
import { loadDrafts, saveDraft, deleteDraft, playableDrafts, parseImport, exportText, isAdminUser, loadUser } from '../site/academy/learn/drafts.mjs';

const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) }; };

test('every registered type has a template that is valid and playable', () => {
  const types = listExercises().map(t => t.type);
  assert.deepEqual([...types].sort(), [...templateTypes()].sort());
  for (const type of types) {
    const l = { ...blankLesson(), exercises: [exerciseTemplate(type)] };
    assert.deepEqual(validateLesson(l), [], type);
    assert.ok(createRunner(l).state().exercise);
  }
  assert.equal(exerciseTemplate('choice', ['choice-1', 'choice-2']).id, 'choice-3');
  assert.deepEqual(validateLesson(blankLesson()), []);
});

test('drafts: saved even with errors, only valid ones are playable, delete works', () => {
  const s = mem();
  const ok = blankLesson('mi-leccion'), bad = { ...blankLesson('rota'), exercises: [] };
  saveDraft(ok, s); saveDraft(bad, s);
  assert.equal(Object.keys(loadDrafts(s)).length, 2);
  assert.equal(loadDrafts(s).rota.valid, false);
  assert.deepEqual(playableDrafts(s).map(l => l.id), ['mi-leccion']);
  assert.equal(playableDrafts(s)[0].draft, true);
  deleteDraft('rota', s); assert.deepEqual(Object.keys(loadDrafts(s)), ['mi-leccion']);
  assert.deepEqual(loadDrafts({ getItem: () => '[oops' }), {});
});

test('import/export round trip and readable import errors', () => {
  const l = blankLesson('exportada');
  assert.deepEqual(parseImport(exportText(l)).lessons, [l]);
  assert.equal(parseImport(JSON.stringify({ lessons: [l, blankLesson('otra')] })).lessons.length, 2);
  assert.match(parseImport('no json').errors[0], /JSON/);
  assert.match(parseImport(JSON.stringify({ ...l, exercises: [] })).errors[0], /exportada: .*ejercicios/);
});

test('admin rule matches the office (app_metadata.kelo_admin === true)', async () => {
  assert.equal(isAdminUser({ app_metadata: { kelo_admin: true } }), true);
  assert.equal(isAdminUser({ app_metadata: { kelo_seller: true } }), false);
  assert.equal(isAdminUser({ user_metadata: { kelo_admin: true } }), false, 'user-editable metadata never grants admin');
  assert.equal(await loadUser({ session: { getItem: () => '' } }), null);
  const user = await loadUser({ session: { getItem: () => 'tok' }, fetchImpl: async (url, o) => ({ ok: o.headers.Authorization === 'Bearer tok' && url.endsWith('/auth/v1/user'), json: async () => ({ id: 'u1' }) }) });
  assert.deepEqual(user, { id: 'u1' });
});
