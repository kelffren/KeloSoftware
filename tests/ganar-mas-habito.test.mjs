import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  readHabit,
  setRoutineAnchor,
  getRoutineAnchor,
  recordSpokenPhrase,
  phraseStrength,
} from '../site/academy/ganar-mas-habito.mjs';

function memStorage() {
  const m = {};
  return {
    getItem: k => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
  };
}

test('ancla de rutina diaria se guarda y se lee limpiamente', () => {
  const st = memStorage();
  assert.equal(getRoutineAnchor(st), null);
  setRoutineAnchor(st, 'bus');
  assert.equal(getRoutineAnchor(st)?.id, 'bus');
  setRoutineAnchor(st, 'invalido');
  assert.equal(getRoutineAnchor(st), null);
});

test('contador real de frases habladas y memoria por frase', () => {
  const st = memStorage();
  const t0 = 1_700_000_000_000;
  recordSpokenPhrase(st, 'How can I help you today?', t0);
  recordSpokenPhrase(st, 'How can I help you today?', t0 + 1000);
  const h = readHabit(st);
  assert.equal(h.spokenCount, 2);
  assert.equal(h.phraseMemory['How can I help you today?'].reps, 2);
});

test('medidor de fuerza de memoria decae de forma honesta según días transcurridos', () => {
  const now = 1_700_000_000_000;
  assert.equal(phraseStrength(null, now).tone, 'due');
  assert.equal(phraseStrength({ reps: 1, lastAt: now - 3600_000 }, now).pct, 100);
  assert.equal(phraseStrength({ reps: 1, lastAt: now - 3 * 86400_000 }, now).pct, 70);
  assert.equal(phraseStrength({ reps: 1, lastAt: now - 7 * 86400_000 }, now).pct, 40);
});

test('regresión cierre de lección: .gmr-close y .gmh-anchor permanecen visibles fuera del desplegable recap', () => {
  const player = readFileSync('site/academy/ganar-mas-player.mjs', 'utf8');
  assert.ok(player.includes('.gmr-close,.gmh-anchor,.gmh-close-spoken'));
});

test('sonido de cofre y shadowing presentes en ganar-mas-audio.mjs y cache-bust habito-1 aplicado', () => {
  const audio = readFileSync('site/academy/ganar-mas-audio.mjs', 'utf8');
  const html = readFileSync('site/academy/index.html', 'utf8');
  const app = readFileSync('site/academy/app.mjs', 'utf8');
  assert.ok(audio.includes("name === 'chest'"));
  assert.ok(audio.includes("name === 'shadow'"));
  assert.match(html, /ganar-mas-pro\.css\?v=(habito-1|presion-1|panel-1)/);
  assert.match(html, /app\.mjs\?v=(habito-[123]|presion-1|panel-1|leccion-\d+|contenido-\d+|identidad-\d+|dialogos-\d+)/);
  assert.match(app, /ganar-mas-ui\.mjs\?v=(habito-[123]|presion-1|contenido-\d+|identidad-\d+|dialogos-\d+)/);
  assert.match(app, /ganar-mas-player\.mjs\?v=(habito-[13]|presion-1|panel-1|leccion-\d+|contenido-\d+|identidad-\d+|dialogos-\d+)/);
});

test('Express y banco de frases: ningún texto renderizado contiene {placeholders}, con o sin nombre', async () => {
  const { DAYS } = await import('../site/academy/ganar-mas-days.mjs');
  const { renderExpress60s, renderPhraseBank } = await import('../site/academy/ganar-mas-habito.mjs');

  class FakeNode {
    constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this._text = ''; this.className = ''; this.classList = { add() {}, remove() {} }; }
    get textContent() { return this._text + this.children.map(c => c.textContent).join(' '); }
    set textContent(v) { this._text = String(v); this.children = []; }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; this._text = ''; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    findAll(cls, out = []) {
      if (this.className.split(' ').includes(cls)) out.push(this);
      for (const c of this.children) c.findAll(cls, out);
      return out;
    }
  }

  const previousDocument = globalThis.document;
  globalThis.document = { createElement: tag => new FakeNode(tag) };
  try {
    const profiles = [null, {}, { name: '   ' }, { name: 'Carlos' }, { name: 'María', country: 'Mexico', countryEs: 'México' }];
    for (const profile of profiles) {
      for (const day of DAYS) {
        const st = memStorage();
        const spoken = [];
        const distractors = DAYS.filter(x => x.n !== day.n && x.phrases?.[0]?.[1]).map(x => x.phrases[0][1]);
        // Incluye frases de todos los días para revisar el contenido completo del banco.
        const expressNodes = day.phrases.map(phrase => renderExpress60s({
          storage: st, dayObj: { ...day, phrases: [phrase] }, distractors, profile,
          onSpeak: text => spoken.push(text),
        }));
        // También reproduce exactamente la selección de distractores de la portada.
        const homeDistractors = DAYS.filter(x => x.n !== day.n && x.phrases?.[0]?.[1]).slice(0, 4).map(x => x.phrases[0][1]);
        expressNodes.push(renderExpress60s({ storage: st, dayObj: day, distractors: homeDistractors, profile, onSpeak: text => spoken.push(text) }));
        const banks = [
          renderPhraseBank({ storage: st, days: DAYS, doneDayNums: [], curDay: day.n, profile, onSpeak: text => spoken.push(text) }),
          renderPhraseBank({ storage: st, days: DAYS, doneDayNums: DAYS.filter(d => d.n <= day.n).map(d => d.n), curDay: day.n, profile, onSpeak: text => spoken.push(text) }),
          ...day.phrases.map(phrase => renderPhraseBank({ storage: st, days: [{ ...day, phrases: [phrase] }], doneDayNums: [1], curDay: 1, profile, onSpeak: text => spoken.push(text) })),
        ];
        for (const root of [...expressNodes, ...banks]) {
          for (const cls of ['gmh-express-btn', 'gmh-mini-btn', 'gmh-say-btn']) for (const b of root.findAll(cls)) b.onclick?.();
          for (const b of root.findAll('gmh-opt-btn')) b.onclick?.();
          const audit = node => {
            const values = [node._text, ...Object.values(node.attrs)];
            for (const value of values) assert.doesNotMatch(value, /\{[^{}]*\}|[{}]/, 'Día ' + day.n + ': ' + value);
            node.children.forEach(audit);
          };
          audit(root);
          const options = root.findAll('gmh-opt-btn').map(b => b.textContent);
          assert.equal(new Set(options).size, options.length, 'Opciones duplicadas en el día ' + day.n);
        }
        for (const text of spoken) assert.doesNotMatch(text, /[{}]/);
      }
    }

    const day2 = DAYS[1];
    const named = renderPhraseBank({ storage: memStorage(), days: DAYS, profile: { name: 'Carlos', country: 'Mexico', countryEs: 'México' }, curDay: 2 });
    assert.match(named.textContent, /My name is Carlos\./);
    assert.match(named.textContent, /Me llamo Carlos\./);
    assert.match(named.textContent, /I am from Mexico\./);
    assert.match(named.textContent, /Soy de México\./);
    const express = renderExpress60s({ storage: memStorage(), dayObj: DAYS[0], distractors: day2.phrases.map(p => p[1]), profile: { name: 'Carlos' } });
    assert.match(express.textContent, /Me llamo Carlos\./);
    const anonymous = renderExpress60s({ storage: memStorage(), dayObj: day2, distractors: day2.phrases.map(p => p[1]) });
    assert.match(anonymous.textContent, /Nice to meet you\./);
    assert.match(anonymous.textContent, /Mucho gusto\./);

    const ui = readFileSync('site/academy/ganar-mas-ui.mjs', 'utf8');
    assert.match(ui, /renderExpress60s\(\{[\s\S]*?profile,/);
    assert.match(ui, /renderPhraseBank\(\{[\s\S]*?profile,/);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
