// 40 · Conversación de respuesta libre: chateas escribiendo lo que quieras; cada turno se corrige por ideas
// clave (sin IA) y aprueba si cumples `min` turnos. { "type":"free-chat", "contact":{…}, "min":2, "turns":[{ "them":"…", "accept":[["…"]], "model":"…" }], "explain":"…" }
import { str, strArr } from './_shared.js';
import { normalize } from '../text.js';
import { matchTurn } from './call-sim.js';
export default {
  type: 'free-chat', title: 'Conversación libre', category: 'auditivo',
  description: 'Chat de 2–4 turnos con respuesta escrita libre, corregido por palabras clave; aprueba con min turnos.',
  validate(ex) {
    const e = [];
    if (!Array.isArray(ex.turns) || ex.turns.length < 2 || ex.turns.length > 4) e.push('turns: 2–4');
    else ex.turns.forEach((t, i) => { if (!str(t.them) || !str(t.model) || !Array.isArray(t.accept) || !t.accept.every(k => strArr(k))) e.push('turno ' + (i + 1) + ': them, accept y model'); else if (!t.accept.some(k => k.every(w => normalize(t.model).includes(normalize(w))))) e.push('turno ' + (i + 1) + ': el modelo no cumple sus palabras clave'); });
    if (!Number.isInteger(ex.min) || ex.min < 1 || ex.min > (ex.turns || []).length) e.push('min: turnos necesarios');
    return e;
  },
  check(ex, said) { const ok = ex.turns.map((t, i) => matchTurn(t, said?.[i])); const n = ok.filter(Boolean).length; return { correct: Array.isArray(said) && n >= ex.min, expected: ex.turns.map(t => '• ' + t.model).join('\n'), feedback: 'Turnos que se entienden: ' + n + ' de ' + ex.turns.length + ' (necesitas ' + ex.min + ').' }; },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex kl-sim kl-sim-chat');
    const head = ctx.el('div', undefined, 'kl-sim-head'); const who = ctx.el('div'); who.append(ctx.el('strong', ex.contact?.name || 'Chat'), ctx.el('span', ex.contact?.status || 'en línea', 'kl-sim-status')); head.append(ctx.el('span', (ex.contact?.name || '?').slice(0, 1), 'kl-avatar'), who);
    const thread = ctx.el('div', undefined, 'kl-thread'); thread.setAttribute('role', 'log');
    const row = ctx.el('div', undefined, 'kl-chat-input'); const input = ctx.el('input', undefined, 'kl-input'); input.setAttribute('aria-label', 'Tu mensaje'); input.autocomplete = 'off'; input.placeholder = 'Escribe en inglés…';
    const said = []; const bubble = (side, t) => { const b = ctx.el('div', undefined, 'kl-bubble ' + side); b.append(ctx.el('span', t)); thread.append(b); b.scrollIntoView?.({ block: 'nearest' }); };
    const send = () => { const v = input.value.trim(); if (!v || node.dataset.locked || said.length >= ex.turns.length) return; said.push(v); bubble('me', v); input.value = ''; ctx.sound('kelo.sfx.tap'); if (said.length < ex.turns.length) bubble('them', ex.turns[said.length].them); else { row.remove(); thread.append(ctx.el('p', 'Conversación terminada. Pulsa Comprobar.', 'kl-sim-end')); } ctx.change(); };
    input.onkeydown = e => { if (e.key === 'Enter') send(); };
    row.append(input, ctx.button('Enviar', send, 'kl-btn'));
    node.append(head, thread, row); bubble('them', ex.turns[0].them);
    return { node, ready: () => said.length === ex.turns.length, answer: () => said.slice(), reveal(r) { node.dataset.locked = '1'; node.classList.add(r.correct ? 'right' : 'wrong'); } };
  },
};
