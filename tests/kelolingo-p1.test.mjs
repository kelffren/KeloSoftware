// Pruebas del lote P1 de KeloLingo: node --test tests/kelolingo-p1.test.mjs
// Bienvenida + meta diaria + prueba de nivel, oferta «Inglés para Ganar Más» con medición, error amable, modo invitado y exportar/importar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../site/lingo/engine.mjs';
import * as R from '../site/lingo/render.mjs';
import { COURSE, ALL_EXERCISES, checkAnswer } from '../site/lingo/content.mjs';
import { placementQuestions, placementResult, PLACEMENT_UNITS } from '../site/lingo/onboarding.mjs';
import { OFFER, offerHref, offerCardHTML, track } from '../site/lingo/offer.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const now = new Date('2026-12-14T12:00:00Z');

test('bienvenida: solo en la primera visita y nunca más una vez hecha o si ya hay progreso', () => {
  const s = E.freshState(now);
  assert.equal(E.needsOnboarding(s), true);
  E.completeOnboarding(s, { goalMin: 15, now });
  assert.equal(E.needsOnboarding(s), false);
  const old = E.freshState(now); old.xp = 30;
  assert.equal(E.needsOnboarding(old), false, 'usuarios con progreso no la ven');
  const withLessons = E.freshState(now); withLessons.lessonsDone.u1l1 = { at: 'x' };
  assert.equal(E.needsOnboarding(withLessons), false);
});

test('meta diaria: 5/10/15/20 min → 20/50/80/120 XP, persiste en el estado guardado y la usa el anillo', () => {
  assert.deepEqual(E.GOAL_OPTIONS.map(g => [g.min, g.xp]), [[5, 20], [10, 50], [15, 80], [20, 120]]);
  const s = E.freshState(now);
  assert.equal(E.dailyGoalXp(s), 50, 'por defecto 50');
  E.completeOnboarding(s, { goalMin: 20, now });
  assert.equal(E.dailyGoalXp(s), 120);
  const store = new Map(); const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  E.saveState(storage, s);
  const back = E.loadState(storage, now);
  assert.equal(back.profile.goalMin, 20); assert.equal(E.dailyGoalXp(back), 120);
  assert.match(R.dailyRingHTML({ ...back, xpToday: 10 }), /10 de 120 XP/);
  assert.equal(E.completeOnboarding(E.freshState(now), { goalMin: 99, now }).goalXp, 50, 'meta inválida → 10 min');
  const junk = E.loadState({ getItem: () => JSON.stringify({ v: 3, profile: { done: true, goalXp: 7 } }), setItem() {} }, now);
  assert.equal(junk.profile, null, 'perfil corrupto se descarta');
});

test('prueba de nivel: 6 preguntas SELECT existentes; salta hasta 3 unidades consecutivas sin regalar gemas ni cofres', () => {
  const qs = placementQuestions();
  assert.equal(qs.length, 6);
  for (const q of qs) { assert.equal(q.exercise.type, 'SELECT'); assert.ok(ALL_EXERCISES.some(e => e.id === q.exercise.id), 'ejercicio existente'); }
  const ok = qs.map(() => true);
  assert.equal(placementResult(ok, qs).skipUnits, PLACEMENT_UNITS);
  assert.equal(placementResult(qs.map(() => false), qs).skipUnits, 0);
  assert.equal(placementResult([true, true, false, true, true, true], qs).skipUnits, 1, 'se corta en la primera unidad fallada');
  assert.equal(placementResult([true, false, true, true, true, true], qs).skipUnits, 0);
  // las respuestas correctas del propio contenido sí puntúan
  assert.ok(qs.every(q => checkAnswer(q.exercise, q.exercise.options.findIndex(o => o.correct))));
  const s = E.freshState(now); const gems = s.gems;
  E.completeOnboarding(s, { goalMin: 10, skipUnits: 3, course: COURSE, now });
  assert.equal(s.gems, gems, 'saltar unidades no da gemas');
  assert.equal(s.xp, 0);
  const st = E.lessonStates(COURSE, s);
  assert.ok(st.slice(0, 12).every(x => x.state === 'done'));
  assert.equal(st[12].state, 'current', 'la unidad 4 queda abierta');
  assert.ok(COURSE.units.slice(0, 3).every(u => s.chests[u.id] === true), 'cofres de unidades saltadas ya marcados');
  assert.equal(E.claimChest(s, 'u1').error, 'claimed');
  assert.equal(s.profile.placedUnits, 3);
  const s0 = E.freshState(now); E.completeOnboarding(s0, { goalMin: 5, skipUnits: 9, course: COURSE, now });
  assert.equal(s0.profile.placedUnits, 3, 'tope de 3 unidades');
});

test('pantallas de bienvenida: 5 pasos en español con opción de saltar', () => {
  const qs = placementQuestions();
  for (const step of ['welcome', 'goal', 'placeAsk', 'place', 'result']) {
    const html = R.onboardingHTML({ step, goalMin: 10, q: 0, answers: [], placed: true, skipUnits: 0 }, qs, now);
    assert.match(html, /kl-onboard/);
    if (step !== 'result') assert.match(html, /data-action="ob-skip"/, step + ' se puede saltar');
  }
  assert.match(R.onboardingHTML({ step: 'welcome' }, qs, now), /Bienvenido a KeloLingo/);
  const goal = R.onboardingHTML({ step: 'goal', goalMin: 15 }, qs, now);
  assert.equal([...goal.matchAll(/data-action="ob-goal"/g)].length, 4);
  assert.match(goal, /data-min="15"/); assert.match(goal, /aria-checked="true"/);
  assert.match(R.onboardingHTML({ step: 'result', goalMin: 10, skipUnits: 2 }, qs, now), /Unidad 3/);
  assert.match(read('site/lingo/kelolingo.css'), /\.kl-embedded \.kl-ob\{/, 'versión compacta dentro de Academy');
});

test('oferta: usa el texto y la página que ya existen en el repo, con UTM, en inicio y resultado, y se abre en la ventana superior desde Academy', () => {
  const landing = read('site/academy/trailer/index.html');
  assert.ok(landing.includes(OFFER.pitch), 'el precio es el que ya publica la página de oferta');
  assert.match(offerHref('home'), /^\.\.\/academy\/trailer\/\?utm_source=kelolingo&utm_medium=app&utm_campaign=ganar-mas&utm_content=home$/);
  assert.match(offerCardHTML('result'), /data-offer="result" href="\.\.\/academy\/trailer\/\?/);
  const s = E.freshState(now);
  const home0 = R.homeHTML(s, COURSE, now);
  assert.doesNotMatch(home0, /data-offer=/, 'no se ofrece antes de la primera lección');
  s.lessonsDone.u1l1 = { at: 'x' };
  assert.match(R.homeHTML(s, COURSE, now), /data-offer="home"/);
  const sum = { lessonId: 'u1l1', practice: false, memory: false, xp: 100, gems: 5, accuracy: 100, errors: [], perfect: true, unitJustCompleted: false };
  assert.match(R.resultHTML(s, sum, now), /data-offer="result"/);
  assert.doesNotMatch(R.resultHTML(s, { ...sum, practice: true }, now), /data-offer=/, 'sin oferta tras práctica');
  const main = read('site/lingo/main.mjs');
  assert.match(main, /a\.target = '_top'/); assert.match(main, /lingo_offer_click/); assert.match(main, /lingo_offer_view/);
  assert.match(main, /lingo_onboarding_done/);
});

test('medición: track() usa el helper existente del landing-engine y cae a dataLayer si no carga', async () => {
  const events = []; globalThis.addEventListener = globalThis.addEventListener || (() => {});
  globalThis.dispatchEvent = e => { events.push(e.detail); return true; };
  globalThis.CustomEvent ||= class { constructor(t, o) { this.type = t; this.detail = o?.detail; } };
  const ev = await track('lingo_test', { placement: 'home', x: { nested: 1 } });
  assert.equal(ev.event, 'lingo_test'); assert.equal(ev.source, 'kelolingo'); assert.equal(ev.placement, 'home');
  assert.ok(!('x' in ev), 'el helper descarta datos que no son simples');
  assert.ok(globalThis.dataLayer.some(e => e.event === 'lingo_test'));
  assert.equal(events.at(-1).event, 'lingo_test');
});

test('exportar/importar: viaje de ida y vuelta, rechaza basura y archivos enormes', () => {
  const s = E.freshState(now); s.xp = 321; s.gems = 44; s.lessonsDone.u1l1 = { at: 'x', perfect: true };
  E.completeOnboarding(s, { goalMin: 15, now });
  const text = E.exportProgress(s, now);
  const back = E.parseImport(text, now);
  assert.ok(back.ok); assert.equal(back.state.xp, 321); assert.equal(back.state.gems, 44);
  assert.ok(back.state.lessonsDone.u1l1); assert.equal(back.state.profile.goalMin, 15);
  assert.equal(E.parseImport('no es json').error, 'json');
  assert.equal(E.parseImport('{"app":"otra","state":{"v":1}}').error, 'format');
  assert.equal(E.parseImport('[1,2]').error, 'format');
  assert.equal(E.parseImport('x'.repeat(E.IMPORT_MAX_BYTES + 1)).error, 'size');
  assert.equal(E.parseImport(JSON.stringify({ app: 'kelolingo', state: { v: 3, hearts: 99, xp: -5 } })).state.hearts, E.MAX_HEARTS);
  assert.match(R.homeHTML(s, COURSE, now), /Modo invitado[\s\S]*export-progress[\s\S]*import-progress[\s\S]*data-role="import-file"/);
  assert.match(R.homeHTML(s, COURSE, now, { persistent: false }), /No se puede guardar aquí/);
  assert.doesNotMatch(R.homeHTML(s, COURSE, now, { persistent: true }), /No se puede guardar aquí/);
});

test('error amable: boot-guard carga antes que los módulos y main avisa si el arranque falla', () => {
  const html = read('site/lingo/index.html');
  assert.ok(html.indexOf('boot-guard.js') > 0 && html.indexOf('boot-guard.js') < html.indexOf('main.mjs'));
  const guard = read('site/lingo/boot-guard.js');
  assert.match(guard, /No pudimos abrir KeloLingo/); assert.match(guard, /Reintentar/);
  assert.match(guard, /__kloShowError/); assert.match(guard, /addEventListener\('error'/);
  const main = read('site/lingo/main.mjs');
  assert.match(main, /window\.__kloBooted = true/); assert.match(main, /__kloShowError\?\.\(err\)/);
});
