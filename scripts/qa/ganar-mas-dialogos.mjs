#!/usr/bin/env node
// Simula el renderizador real del diálogo para los 30 días y los 9 oficios.
// Uso: node scripts/qa/ganar-mas-dialogos.mjs [--json]
import { getDia, OFICIOS_CONTENIDO } from '../../site/academy/ganar-mas-contenido.mjs';

class FakeNode {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.dataset = {};
    this.attrs = {};
    this.listeners = {};
    this.className = '';
    this.hidden = false;
    this.disabled = false;
    this._text = '';
    this.classList = {
      add: (...cs) => { const set = new Set(this.className.split(/\s+/).filter(Boolean)); cs.forEach(c => set.add(c)); this.className = [...set].join(' '); },
      remove: (...cs) => { this.className = this.className.split(/\s+/).filter(c => c && !cs.includes(c)).join(' '); },
      contains: c => this.className.split(/\s+/).includes(c),
    };
  }
  get isConnected() { return true; }
  set textContent(v) { this.children = []; this._text = v == null ? '' : String(v); }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  set innerHTML(v) { this.children = []; this._text = ''; this.html = v; }
  append(...nodes) { for (const n of nodes) { n.remove(); n.parentNode = this; this.children.push(n); } }
  replaceChildren(...nodes) { for (const c of this.children) c.parentNode = null; this.children = []; this._text = ''; this.append(...nodes); }
  remove() { if (this.parentNode) { const p = this.parentNode; p.children.splice(p.children.indexOf(this), 1); this.parentNode = null; } }
  replaceWith(n) { const p = this.parentNode; if (!p) return; const i = p.children.indexOf(this); n.remove(); if (n !== this) { this.parentNode = null; } const j = p.children.indexOf(this); p.children.splice(j >= 0 ? j : i, j >= 0 ? 1 : 0, n); n.parentNode = p; }
  before(...nodes) { const p = this.parentNode; if (!p) return; for (const n of nodes) { n.remove(); p.children.splice(p.children.indexOf(this), 0, n); n.parentNode = p; } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  click() { if (!this.disabled) for (const fn of this.listeners.click || []) fn({ target: this }); }
  all(cls) {
    const out = [];
    const walk = n => { for (const c of n.children) { if (!cls || c.classList.contains(cls)) out.push(c); walk(c); } };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.all(sel.replace(/^\./, ''))[0] || null; }
}

globalThis.Node = FakeNode;
globalThis.document = {
  createElement: tag => new FakeNode(tag),
  body: new FakeNode('body'),
};
globalThis.matchMedia = () => ({ matches: true });
globalThis.window = {
  kgmPersonaje: () => new FakeNode('svg'),
};

const { mountDialogueExercise } = await import('../../site/academy/ganar-mas-ejercicios.mjs');

const norm = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const student = who => /^t[uú]$/i.test(String(who || '').trim());
const side = who => student(who) ? 'alumno' : 'personaje:' + norm(who);

function isServiceGreeting(text) {
  return /\b(how can i help( you)?|how may i help( you)?|what can i (get|do) for you|can i help you)\b/i.test(text);
}
function isGreeting(text) {
  return /^(good morning|good afternoon|good evening|hello|hi|hey|welcome)\b/i.test(String(text || '').trim());
}
function isRequest(text) {
  return /\b(i am looking for|i'm looking for|i need|i want|i would like|i'll take|i will take|can i|could you|how much|do you have)\b/i.test(text);
}

const results = [];
for (let day = 1; day <= 30; day++) {
  for (const oficio of OFICIOS_CONTENIDO) {
    const data = getDia(day, oficio);
    const dialogue = data?.dialogo || [];
    const issues = [];
    const add = (issue, key = '') => {
      const full = { day, oficio, ...issue };
      const signature = [full.tipo, full.fuente, full.linea ?? '', full.turno ?? '', full.texto, key].join('|');
      if (!issues.some(x => x.signature === signature)) issues.push({ ...full, signature });
    };

    // Revisión completa de los datos, incluidas las líneas posteriores a los tres turnos jugables.
    const seenData = new Map();
    let sourceTurn = 0;
    dialogue.forEach((line, i) => {
      if (student(line.quien)) sourceTurn++;
      const turno = Math.max(1, sourceTurn + (student(line.quien) ? 0 : (i === 0 ? 1 : 0)));
      const prev = dialogue[i - 1];
      if (prev && side(prev.quien) === side(line.quien)) {
        add({ tipo: 'turnos consecutivos del mismo hablante', fuente: 'datos', turno, linea: i + 1, texto: prev.quien + ': ' + prev.en + ' / ' + line.quien + ': ' + line.en });
      }
      const k = norm(line.en);
      if (seenData.has(k)) {
        add({ tipo: 'línea repetida', fuente: 'datos', turno, linea: i + 1, texto: line.quien + ': ' + line.en });
      } else seenData.set(k, i);
      if (prev && student(line.quien) && !student(prev.quien)) {
        const greetingAfterRequest = isServiceGreeting(line.en) && (isRequest(prev.en) || i > 1);
        const openingGreeting = /^(good morning|good afternoon|good evening)\b/i.test(line.en) || (isGreeting(line.en) && !isGreeting(prev.en) && !/\b(can i|may i)\b/i.test(line.en) && isRequest(prev.en));
        if (greetingAfterRequest || (openingGreeting && isRequest(prev.en))) {
          add({ tipo: 'saludo fuera de orden', fuente: 'datos', turno, linea: i + 1, texto: prev.quien + ': ' + prev.en + ' → ' + line.quien + ': ' + line.en });
        }
      }
    });

    // Simulación del renderizador real: una respuesta incorrecta opcional y luego la correcta.
    const root = new FakeNode('div');
    let done = false;
    mountDialogueExercise(root, {
      dayContent: data,
      characterName: 'Kelffren',
      speakLine() {},
      onDone() { done = true; },
    });

    const timeline = []; // índices del diálogo en el orden efectivamente mostrado
    const shown = new Set();
    let cursor = 0;
    const consume = (speaker, texts, turno, role) => {
      const indices = [];
      for (const text of texts) {
        let found = -1;
        // Buscar primero la siguiente línea esperada desde el cursor.
        for (let j = cursor; j < dialogue.length; j++) {
          if (dialogue[j].en.trim() === text.trim() && (!speaker || dialogue[j].quien === speaker)) { found = j; break; }
        }
        if (found < 0) {
          for (let j = 0; j < dialogue.length; j++) {
            if (dialogue[j].en.trim() === text.trim()) { found = j; break; }
          }
        }
        if (found < 0) {
          add({ tipo: 'línea ajena a los datos', fuente: 'renderizador', turno, texto: text });
          continue;
        }
        indices.push(found);
      }
      return indices;
    };

    let turno = 0;
    while (!done && turno < 20) {
      turno++;
      const scene = root.querySelector('.gme-scene--dialogue');
      if (!scene) {
        add({ tipo: 'renderizado ausente', fuente: 'renderizador', turno, texto: '' });
        break;
      }
      const beforeReactions = scene.all('gme-dlg-reaction');
      if (beforeReactions.some(r => !r.hidden)) {
        add({ tipo: 'reacción antes de elegir', fuente: 'renderizador', turno, texto: beforeReactions[0].textContent });
      }

      const who = scene.querySelector('.gme-actor-row')?.querySelector('.gme-bubble-who')?.textContent || '';
      const promptTexts = scene.all('gme-bubble').flatMap(b => b.all('gme-bubble-en').map(e => e.textContent));
      const promptIndices = [];
      for (const text of promptTexts) {
        // En el siguiente turno se vuelve a mostrar la reacción anterior como contexto inmediato.
        const carry = cursor - 1;
        if (carry >= 0 && dialogue[carry].en.trim() === text.trim() && cursor > 0 && !student(dialogue[carry].quien) && lastWasReaction(timeline, carry)) {
          promptIndices.push(carry);
          continue;
        }
        let found = -1;
        for (let j = cursor; j < dialogue.length; j++) {
          if (dialogue[j].en.trim() === text.trim()) { found = j; break; }
        }
        if (found < 0) found = dialogue.findIndex(l => l.en.trim() === text.trim());
        if (found < 0) {
          add({ tipo: 'línea ajena a los datos', fuente: 'renderizador', turno, texto: text });
          continue;
        }
        if (shown.has(found) || timeline.some(t => norm(t.en) === norm(text))) {
          const srcDup = dialogue.some((l, i) => i !== found && norm(l.en) === norm(text));
          const prevTimeline = [...timeline].reverse().find(t => t.index === found);
          // Conservar como contexto la última línea del personaje es válido.
          if (!(prevTimeline && timeline[timeline.length - 1] === prevTimeline)) {
            add({ tipo: 'línea repetida', fuente: srcDup || shown.has(found) && prevTimeline ? (srcDup ? 'datos' : 'renderizador') : 'renderizador', turno, linea: found + 1, texto: dialogue[found].quien + ': ' + text });
          }
        } else {
          if (found !== cursor) {
            add({ tipo: 'cambio de orden', fuente: 'renderizador', turno, linea: found + 1, texto: dialogue[found].quien + ': ' + text });
          }
          timeline.push({ index: found, who: dialogue[found].quien, en: dialogue[found].en, role: 'prompt' });
          shown.add(found);
          cursor = Math.max(cursor, found + 1);
        }
        promptIndices.push(found);
      }

      const options = scene.all('gme-dlg-opt');
      const correctOptions = options.filter(o => o.dataset.correct === 'true');
      if (correctOptions.length !== 1) {
        add({ tipo: 'opciones incorrectas', fuente: 'renderizador', turno, texto: String(correctOptions.length) + ' opciones correctas' });
      }
      const chosen = correctOptions[0];
      if (!chosen) break;
      const answer = chosen.querySelector('.gme-dlg-opt-en').textContent;

      const wrong = options.find(o => o.dataset.correct === 'false');
      if (wrong) {
        wrong.click();
        const sad = root.querySelector('.gme-dlg-reaction');
        if (!sad) {
          add({ tipo: 'reacción ausente', fuente: 'renderizador', turno, texto: answer });
        } else {
          for (const e of sad.all('gme-dlg-reaction-en')) {
            const t = e.textContent;
            if (dialogue.some(l => !student(l.quien) && l.en === t)) {
              add({ tipo: 'la reacción triste muestra una línea del personaje', fuente: 'renderizador', turno, texto: t });
            }
          }
        }
      }

      chosen.click();
      let answerIndex = -1;
      for (let j = cursor; j < dialogue.length; j++) {
        if (student(dialogue[j].quien) && dialogue[j].en.trim() === answer.trim()) { answerIndex = j; break; }
      }
      if (answerIndex < 0) answerIndex = dialogue.findIndex(l => student(l.quien) && l.en.trim() === answer.trim());

      const previousShown = timeline[timeline.length - 1];
      if (answerIndex >= 0) {
        const answerLine = dialogue[answerIndex];
        if (answerIndex !== cursor) {
          add({ tipo: 'cambio de orden', fuente: 'renderizador', turno, linea: answerIndex + 1, texto: 'Tú: ' + answer });
        }
        const expectedPrev = answerIndex > 0 ? dialogue[answerIndex - 1] : null;
        const renderedPrev = promptIndices.length ? dialogue[promptIndices[promptIndices.length - 1]] : null;
        if ((expectedPrev && !student(expectedPrev.quien) ? expectedPrev.en : '') !== (renderedPrev ? renderedPrev.en : '')) {
          add({
            tipo: 'la respuesta correcta no corresponde a la línea anterior',
            fuente: 'renderizador',
            turno,
            linea: answerIndex + 1,
            texto: (renderedPrev ? renderedPrev.quien + ': ' + renderedPrev.en : '(sin línea)') + ' → Tú: ' + answer,
          });
        }
        const preceding = renderedPrev || (previousShown ? dialogue[previousShown.index] : null);
        if (preceding && !student(preceding.quien)) {
          const badGreeting = (isServiceGreeting(answer) && (isRequest(preceding.en) || answerIndex > 1)) ||
            (isGreeting(answer) && isRequest(preceding.en) && /^(good morning|good afternoon|good evening)\b|\bwelcome\b/i.test(answer));
          if (badGreeting) {
            const original = answerIndex > 0 && dialogue[answerIndex - 1] === preceding;
            add({ tipo: 'saludo fuera de orden', fuente: original ? 'datos' : 'renderizador', turno, linea: answerIndex + 1, texto: preceding.quien + ': ' + preceding.en + ' → Tú: ' + answer });
          }
        }
        timeline.push({ index: answerIndex, who: answerLine.quien, en: answerLine.en, role: 'answer' });
        shown.add(answerIndex);
        cursor = Math.max(cursor, answerIndex + 1);
      } else {
        add({ tipo: 'respuesta ajena a los datos', fuente: 'renderizador', turno, texto: answer });
      }

      const reaction = root.querySelector('.gme-dlg-reaction');
      if (!reaction || reaction.hidden) {
        add({ tipo: 'reacción ausente', fuente: 'renderizador', turno, texto: answer });
      } else {
        const labels = reaction.all('gme-dlg-reaction-who').map(e => e.textContent);
        const reactionLines = reaction.all('gme-dlg-reaction-en').filter(e => e.lang === 'en').map(e => e.textContent);
        for (const text of reactionLines) {
          let found = -1;
          for (let j = cursor; j < dialogue.length; j++) {
            if (!student(dialogue[j].quien) && dialogue[j].en === text) { found = j; break; }
          }
          const previousSame = timeline.find(t => norm(t.en) === norm(text));
          if (previousSame) {
            const dataDuplicate = found >= 0 && found !== previousSame.index;
            add({ tipo: 'reacción repite una línea', fuente: dataDuplicate ? 'datos' : 'renderizador', turno, linea: (found >= 0 ? found : previousSame.index) + 1, texto: text });
          }
          if (found < 0) {
            add({ tipo: 'reacción sin línea nueva en los datos', fuente: 'renderizador', turno, texto: labels.join(' ') + ' ' + text });
            continue;
          }
          if (found !== cursor) {
            add({ tipo: 'reacción se adelanta o cambia el orden', fuente: 'renderizador', turno, linea: found + 1, texto: dialogue[found].quien + ': ' + text });
          }
          timeline.push({ index: found, who: dialogue[found].quien, en: text, role: 'reaction' });
          shown.add(found);
          cursor = found + 1;
        }
        if (reactionLines.length && !timeline.some(t => t.role === 'answer')) {
          add({ tipo: 'reacción como única línea', fuente: 'renderizador', turno, texto: reactionLines.join(' / ') });
        }
      }
      void who;
      const next = root.querySelector('.gme-next-btn');
      if (!next || next.hidden) {
        add({ tipo: 'no se puede avanzar', fuente: 'renderizador', turno, texto: answer });
        break;
      }
      next.click();
    }
    if (!done && turno >= 20) add({ tipo: 'el diálogo no termina', fuente: 'renderizador', turno, texto: '' });

    // Solo se registran como «reacción como única línea» los diálogos sin intercambio real.
    const characterCount = dialogue.filter(l => !student(l.quien)).length;
    const studentCount = dialogue.filter(l => student(l.quien)).length;
    if (!studentCount || !characterCount || dialogue.length < 2) {
      add({ tipo: 'reacción como única línea', fuente: 'datos', turno: 1, linea: 1, texto: dialogue.map(l => l.quien + ': ' + l.en).join(' / ') });
    }

    for (let i = 1; i < timeline.length; i++) {
      const a = timeline[i - 1], b = timeline[i];
      if (side(a.who) === side(b.who)) {
        const original = b.index === a.index + 1;
        add({
          tipo: 'turnos consecutivos del mismo hablante',
          fuente: original ? 'datos' : 'renderizador',
          turno: Math.max(1, dialogue.slice(0, b.index + 1).filter(l => student(l.quien)).length),
          linea: b.index + 1,
          texto: a.who + ': ' + a.en + ' / ' + b.who + ': ' + b.en,
        });
      }
    }

    // Unificar duplicados detectados por la revisión de datos y por la simulación.
    const unique = [];
    for (const issue of issues) {
      if (!unique.some(u => u.tipo === issue.tipo && u.fuente === issue.fuente && norm(u.texto) === norm(issue.texto))) unique.push(issue);
    }
    results.push({ day, oficio, turnos: turno, issues: unique.map(({ signature, ...rest }) => rest) });
  }
}

function lastWasReaction(timeline, index) {
  const last = timeline[timeline.length - 1];
  return !!last && last.role === 'reaction' && last.index === index;
}

const clean = results.filter(r => r.issues.length === 0).length;
const rendererClean = results.filter(r => !r.issues.some(i => i.fuente === 'renderizador')).length;
const all = results.flatMap(r => r.issues);
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ total: results.length, clean, rendererClean, results }, null, 2));
} else {
  const groups = new Map();
  for (const i of all) {
    const key = [i.fuente, i.day, i.turno, i.tipo, i.texto].join('|');
    if (!groups.has(key)) groups.set(key, { ...i, oficios: [] });
    groups.get(key).oficios.push(i.oficio);
  }
  for (const g of groups.values()) {
    const oficios = g.oficios.length === OFICIOS_CONTENIDO.length
      ? 'todos (' + g.oficios.join(', ') + ')'
      : g.oficios.join(', ');
    console.log('[' + g.fuente + '] día ' + g.day + ' | oficio ' + oficios + ' | turno ' + g.turno + ' | ' + g.tipo + ' | ' + g.texto);
  }
  console.log('Diálogos revisados: ' + results.length + '. Limpios: ' + clean + '. Con incoherencias: ' + (results.length - clean) + '. Sin errores del renderizador: ' + rendererClean + '.');
}
if (all.some(i => i.fuente === 'renderizador')) process.exitCode = 1;
