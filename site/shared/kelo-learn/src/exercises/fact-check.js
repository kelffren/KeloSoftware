// 41 · Detectar información incorrecta: una fuente real (ticket, horario, cartel) y 2–5 afirmaciones; marcas
// cada una como correcta o falsa según la fuente. { "type":"fact-check", "source":"…", "claims":[{ "text":"…", "ok":false }], "explain":"…" }
import { str } from './_shared.js';
import { renderStages } from './_stages.js';
const OPTS = ['✓ Correcto', '✗ Falso'];
export default {
  type: 'fact-check', title: 'Detecta lo falso', category: 'avanzado',
  description: 'Fuente + 2–5 afirmaciones: cada una se marca correcta o falsa con un toque.',
  validate: ex => [...(str(ex.source) ? [] : ['falta source']), ...(Array.isArray(ex.claims) && ex.claims.length >= 2 && ex.claims.length <= 5 && ex.claims.every(c => str(c.text) && typeof c.ok === 'boolean') ? [] : ['claims: 2–5 con text y ok (bool)']), ...((ex.claims || []).some(c => !c.ok) ? [] : ['al menos una afirmación falsa'])],
  check: (ex, p) => ({ correct: Array.isArray(p) && p.length === ex.claims.length && ex.claims.every((c, i) => p[i] === (c.ok ? 0 : 1)), expected: ex.claims.map(c => (c.ok ? '✓ ' : '✗ ') + c.text).join('\n') }),
  render: (ex, ctx) => renderStages(ex, ctx, { intro: [ctx.el('p', ex.prompt || 'Lee la fuente. ¿Es verdad lo que dicen?', 'kl-prompt'), ctx.el('pre', ex.source, 'kl-fact-source')], next: p => p.length < ex.claims.length ? { label: (p.length + 1) + ' de ' + ex.claims.length, prompt: '«' + ex.claims[p.length].text + '»', short: ex.claims[p.length].text, say: ex.speak ? ex.claims[p.length].text : undefined, options: OPTS } : null }),
};
