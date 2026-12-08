// 39 · Entonación: escuchas cada frase y decides si la voz SUBE (pregunta de sí/no) o BAJA (afirmación,
// pregunta con wh-). { "type":"intonation", "items":[{ "text":"Is it far?", "tone":"up" }], "tip":"…", "explain":"…" }
import { str } from './_shared.js';
import { renderStages } from './_stages.js';
const OPTS = ['↗ Sube', '↘ Baja'], TONE = ['up', 'down'];
export default {
  type: 'intonation', title: 'Entonación', category: 'auditivo',
  description: '2–5 frases con audio: ¿la voz sube o baja al final? Un toque por frase.',
  validate: ex => [...(Array.isArray(ex.items) && ex.items.length >= 2 && ex.items.length <= 5 && ex.items.every(i => str(i.text) && TONE.includes(i.tone)) ? [] : ['items: 2–5 con text y tone (up|down)'])],
  check: (ex, p) => ({ correct: Array.isArray(p) && p.length === ex.items.length && ex.items.every((it, i) => TONE[p[i]] === it.tone), expected: ex.items.map(it => (it.tone === 'up' ? '↗ ' : '↘ ') + it.text).join('\n') }),
  render: (ex, ctx) => renderStages(ex, ctx, { intro: [ctx.el('p', ex.prompt || '¿La voz sube o baja al final?', 'kl-prompt'), ...(ex.tip ? [ctx.el('p', ex.tip, 'kl-sim-status')] : [])], next: p => p.length < ex.items.length ? { label: (p.length + 1) + ' de ' + ex.items.length, prompt: '«' + ex.items[p.length].text + '»', short: ex.items[p.length].text, say: ex.items[p.length].text, options: OPTS } : null }),
};
