// 44 · Enseñar a un personaje virtual: Robo intenta usar lo aprendido; dices si tiene razón y, si no, eliges
// cómo corregirlo. { "type":"teach-bot", "bot":"Robo", "topic":"…", "lines":[{ "says":"…", "ok":true }, { "says":"…", "ok":false, "fix":{ "options":[…], "answer":0 } }], "explain":"…" }
import { str, strArr, idx } from './_shared.js';
import { renderStages } from './_stages.js';
const plan = ex => ex.lines.flatMap((l, i) => [{ i, kind: 'judge' }, ...(l.ok ? [] : [{ i, kind: 'fix' }])]);
export default {
  type: 'teach-bot', title: 'Enséñale a Robo', category: 'avanzado',
  description: 'Un personaje dice 2–4 frases; juzgas cada una y corriges las incorrectas.',
  validate: ex => [...(str(ex.topic) ? [] : ['falta topic']), ...(Array.isArray(ex.lines) && ex.lines.length >= 2 && ex.lines.length <= 4 && ex.lines.every(l => str(l.says) && typeof l.ok === 'boolean' && (l.ok || (l.fix && strArr(l.fix.options, 2) && idx(l.fix.answer, l.fix.options)))) ? [] : ['lines: 2–4 con says, ok y fix si ok=false']), ...((ex.lines || []).some(l => !l.ok) ? [] : ['al menos un error que corregir'])],
  check(ex, p) {
    const steps = plan(ex); let ok = Array.isArray(p);
    let k = 0; for (const l of ex.lines) { if (!ok) break; if (p[k++] !== (l.ok ? 0 : 1)) ok = false; else if (!l.ok && p[k++] !== l.fix.answer) ok = false; }
    return { correct: ok && p.length === steps.length, expected: ex.lines.map(l => l.ok ? '✓ ' + l.says : '✗ ' + l.says + ' → ' + l.fix.options[l.fix.answer]).join('\n') };
  },
  render(ex, ctx) {
    const bot = ex.bot || 'Robo';
    return renderStages(ex, ctx, { cls: 'kl-teach', intro: ctx.el('p', '🤖 Enséñale a ' + bot + ': ' + ex.topic, 'kl-situation'), next: p => {
      let k = 0; for (const l of ex.lines) {
        if (k === p.length) return { label: bot + ' dice', prompt: '«' + l.says + '»', short: l.says, say: l.says, options: ['✓ Bien dicho', '✗ Está mal'] };
        const judged = p[k++];
        if (judged === 1 && !l.ok) { if (k === p.length) return { label: 'Corrígelo', prompt: '¿Cómo se lo dices bien?', short: 'Corrección', options: l.fix.options }; k++; }
        else if (judged === 1 && l.ok) { /* wrongly flagged: no fix stage */ }
      }
      return null;
    } });
  },
};
