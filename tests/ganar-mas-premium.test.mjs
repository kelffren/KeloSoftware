import test from 'node:test';
import assert from 'node:assert/strict';

import { matchWords, readPronunciationStats, recordPronunciation } from '../site/academy/ganar-mas-pronuncia.mjs';
import { buildReminderIcs, COURSE_URL, readReminder, writeReminder } from '../site/academy/ganar-mas-recordatorio.mjs';
import { OFICIOS, readOficio, writeOficio, oficioExtraForDay } from '../site/academy/ganar-mas-oficios.mjs';
import { STORY_ARC, MILESTONE_LABELS, storyForDay } from '../site/academy/ganar-mas-historia.mjs';

function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test('matchWords: coincidencia exacta ignorando mayúsculas y puntuación', () => {
  const res = matchWords('How can I help you today?', 'how can i help you today');
  assert.equal(res.matchedCount, 6);
  assert.equal(res.totalCount, 6);
  assert.equal(res.accuracy, 100);
  assert.deepEqual(res.missed, []);
  assert.ok(res.words.every(w => w.matched));
});

test('matchWords: tolerancia difusa y palabras faltantes en coral', () => {
  const res = matchWords('How can I help you today?', 'How can I halp today');
  assert.equal(res.totalCount, 6);
  // "halp" aproxima "help" (distancia 1 en palabra de 4 letras); "you" falta
  assert.equal(res.words.find(w => w.clean === 'help').matched, true);
  assert.equal(res.words.find(w => w.clean === 'you').matched, false);
  assert.equal(res.matchedCount, 5);
  assert.deepEqual(res.missed, ['you']);
});

test("matchWords: contracciones equivalentes (I am <-> I'm)", () => {
  const res = matchWords("I'm ready to help.", 'I am ready to help');
  assert.equal(res.accuracy, 100);
  assert.equal(res.missed.length, 0);
});

test('recordPronunciation: guarda el mejor puntaje por frase', () => {
  const st = memStorage();
  recordPronunciation(st, { day: 1, phrase: 'How can I help you?', accuracy: 60, missed: ['help'] });
  recordPronunciation(st, { day: 1, phrase: 'How can I help you?', accuracy: 90, missed: [] });
  recordPronunciation(st, { day: 1, phrase: 'How can I help you?', accuracy: 75, missed: ['you'] });
  const stats = readPronunciationStats(st);
  const entry = stats['how can i help you?'];
  assert.equal(entry.best, 90);
  assert.equal(entry.last, 75);
  assert.equal(entry.attempts, 3);
});

test('buildReminderIcs: genera .ics diario válido con RRULE y enlace al curso', () => {
  const fixedDate = new Date(2026, 11, 29, 10, 0, 0);
  const ics = buildReminderIcs({ time: '19:30', startDate: fixedDate });
  assert.ok(ics.includes('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes('BEGIN:VEVENT\r\n'));
  assert.ok(ics.includes('DTSTART:20261229T193000\r\n'));
  assert.ok(ics.includes('DTEND:20261229T194000\r\n'));
  assert.ok(ics.includes('RRULE:FREQ=DAILY\r\n'));
  assert.ok(ics.includes('URL:' + COURSE_URL + '\r\n'));
  assert.ok(ics.includes('END:VCALENDAR\r\n'));
});

test('recordatorio: guarda y lee hora en storage', () => {
  const st = memStorage();
  assert.deepEqual(readReminder(st), { time: '20:00', enabled: false });
  writeReminder(st, { time: '08:15', enabled: true });
  assert.deepEqual(readReminder(st), { time: '08:15', enabled: true });
});

test('oficios: 7 oficios con frase extra para Semana 1 (días 1–7)', () => {
  assert.equal(OFICIOS.length, 7);
  const st = memStorage();
  assert.equal(readOficio(st), null);
  writeOficio(st, 'restaurante');
  assert.equal(readOficio(st), 'restaurante');
  for (const o of OFICIOS) {
    for (let day = 1; day <= 7; day++) {
      const ex = oficioExtraForDay(o.id, day);
      assert.ok(ex && Array.isArray(ex.phrase) && ex.phrase[0] && ex.phrase[1], o.id + ' día ' + day);
      assert.ok(ex.prompt && ex.reply, o.id + ' roleplay día ' + day);
    }
  }
});

test('historia: 30 días completos + hitos 7, 14, 21 y 30 + respaldo', () => {
  for (let d = 1; d <= 30; d++) {
    const s = storyForDay(d);
    assert.ok(s.recap.length > 10, 'recap día ' + d);
    assert.ok(s.teaser.length > 10, 'teaser día ' + d);
  }
  for (const m of [7, 14, 21, 30]) {
    assert.equal(storyForDay(m).milestoneLabel, MILESTONE_LABELS[m]);
  }
  assert.equal(Object.keys(STORY_ARC).length, 30);
  assert.ok(storyForDay(99).recap.length > 5);
});
