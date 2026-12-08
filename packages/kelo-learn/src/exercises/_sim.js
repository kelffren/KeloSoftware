// Shared core for the conversation simulators (WhatsApp chat, customer service, negotiation). A simulation is a
// list of turns; each turn = what the other person says + 2–4 replies. Every reply has a quality
// (best|ok|bad), what the other person answers back, and optional effects on meters (satisfaction, price…).
//
//   "meters": [{ "id": "trust", "label": "Confianza", "start": 50, "target": 70, "better": "up", "unit": "%" }]
//   "turns":  [{ "them": "Hi! Is the room still available?",
//                "replies": [{ "text": "…", "quality": "best", "reply": "…", "effects": { "trust": 15 } }] }]
//
// Grading (pure): correct when every meter reaches its target; with no meters, when every reply was "best".
import { str } from './_shared.js';
const Q = new Set(['best', 'ok', 'bad']);

export function validateSim(ex, { needMeters = false } = {}) {
  const e = [];
  const meters = ex.meters || [];
  if (needMeters && !meters.length) e.push('meters: al menos un indicador');
  if (!Array.isArray(meters) || !meters.every(m => str(m.id) && str(m.label) && Number.isFinite(m.start) && Number.isFinite(m.target) && ['up', 'down'].includes(m.better))) e.push('meters: id, label, start, target y better (up|down)');
  const ids = new Set(meters.map(m => m.id));
  if (!Array.isArray(ex.turns) || ex.turns.length < 2 || ex.turns.length > 8) e.push('turns: entre 2 y 8 turnos');
  else ex.turns.forEach((t, i) => {
    if (!str(t.them)) e.push('turno ' + (i + 1) + ': falta them');
    if (!Array.isArray(t.replies) || t.replies.length < 2 || t.replies.length > 4 || !t.replies.every(r => str(r.text) && Q.has(r.quality) && str(r.reply))) e.push('turno ' + (i + 1) + ': 2–4 replies con text, quality y reply');
    else {
      if (t.replies.filter(r => r.quality === 'best').length !== 1) e.push('turno ' + (i + 1) + ': exactamente una reply "best"');
      for (const r of t.replies) for (const k of Object.keys(r.effects || {})) if (!ids.has(k) || !Number.isFinite(r.effects[k])) e.push('turno ' + (i + 1) + ': efecto desconocido ' + k);
    }
  });
  return e;
}

/** Plays the chosen reply indexes through the meters. Pure; used by check() and by the UI. */
export function simulate(ex, picks) {
  const values = Object.fromEntries((ex.meters || []).map(m => [m.id, m.start]));
  const log = [];
  (ex.turns || []).forEach((t, i) => {
    const r = t.replies[picks?.[i]];
    if (!r) return;
    for (const [k, d] of Object.entries(r.effects || {})) values[k] = Math.max(0, Math.min(m(ex, k).max ?? 100, values[k] + d));
    log.push({ turn: i, quality: r.quality, reply: r.reply });
  });
  return { values, log };
}
const m = (ex, id) => ex.meters.find(x => x.id === id);
export const meterOk = (meter, v) => meter.better === 'up' ? v >= meter.target : v <= meter.target;

export function checkSim(ex, picks) {
  const done = Array.isArray(picks) && picks.length === ex.turns.length && picks.every((p, i) => ex.turns[i].replies[p]);
  const { values, log } = simulate(ex, picks);
  const meters = ex.meters || [];
  const correct = done && (meters.length ? meters.every(mm => meterOk(mm, values[mm.id])) : log.every(l => l.quality === 'best'));
  const best = ex.turns.map(t => '• ' + t.replies.find(r => r.quality === 'best').text).join('\n');
  const result = meters.map(mm => mm.label + ': ' + values[mm.id] + (mm.unit || '') + ' (meta ' + (mm.better === 'up' ? '≥ ' : '≤ ') + mm.target + (mm.unit || '') + ')').join(' · ');
  return { correct, values, expected: best, feedback: (result ? result + '. ' : '') + (ex.outcome?.[correct ? 'win' : 'lose'] || '') , bestCount: log.filter(l => l.quality === 'best').length };
}

/** Renders meters as bars; returns {node, paint(values)}. */
export function meterBars(ctx, ex) {
  const node = ctx.el('div', undefined, 'kl-meters');
  const rows = (ex.meters || []).map(mm => {
    const row = ctx.el('div', undefined, 'kl-meter'); const lab = ctx.el('span', undefined, 'kl-meter-label');
    const bar = ctx.el('div', undefined, 'kl-meter-bar'); bar.setAttribute('role', 'meter'); bar.setAttribute('aria-label', mm.label); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', String(mm.max ?? 100));
    const fill = ctx.el('span'); const goal = ctx.el('i'); goal.style.left = (mm.target / (mm.max ?? 100) * 100) + '%';
    bar.append(fill, goal); row.append(lab, bar); node.append(row); return { mm, lab, bar, fill };
  });
  function paint(values) {
    for (const r of rows) { const v = values[r.mm.id]; r.lab.textContent = r.mm.label + ' · ' + v + (r.mm.unit || ''); r.fill.style.width = Math.min(100, v / (r.mm.max ?? 100) * 100) + '%'; r.bar.setAttribute('aria-valuenow', String(v)); r.bar.classList.toggle('ok', meterOk(r.mm, v)); }
  }
  paint(simulate(ex, []).values);
  return { node, paint };
}

/**
 * Generic turn-by-turn conversation UI. `skin` decides the look: 'chat' (WhatsApp-like bubbles), 'service'
 * (support desk) or 'negotiation'. The other person's lines appear after a short typing indicator.
 */
export function renderConversation(ex, ctx, skin) {
  const node = ctx.el('div', undefined, 'kl-ex kl-sim kl-sim-' + skin);
  if (ex.prompt) node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
  const head = ctx.el('div', undefined, 'kl-sim-head');
  const av = ctx.el('span', (ex.contact?.name || '?').slice(0, 1).toUpperCase(), 'kl-avatar');
  const who = ctx.el('div'); who.append(ctx.el('strong', ex.contact?.name || 'Contacto'), ctx.el('span', ex.contact?.status || (skin === 'chat' ? 'en línea' : ''), 'kl-sim-status'));
  head.append(av, who); node.append(head);
  const bars = meterBars(ctx, ex); if ((ex.meters || []).length) node.append(bars.node);
  const thread = ctx.el('div', undefined, 'kl-thread'); thread.setAttribute('role', 'log'); thread.setAttribute('aria-label', 'Conversación con ' + (ex.contact?.name || 'contacto'));
  node.append(thread);
  for (const msg of ex.context || []) thread.append(bubble(msg.from === 'me' ? 'me' : 'them', msg.text));
  const choices = ctx.el('div', undefined, 'kl-replies'); choices.setAttribute('aria-label', 'Elige tu respuesta');
  node.append(choices);
  const picks = [];
  let turn = 0;
  function bubble(side, text) { const b = ctx.el('div', undefined, 'kl-bubble ' + side); b.append(ctx.el('span', text)); if (skin === 'chat') b.append(ctx.el('time', side === 'me' ? '✓✓' : '', 'kl-ticks')); return b; }
  function scroll() { thread.lastElementChild?.scrollIntoView?.({ block: 'nearest', behavior: ctx.reduced ? 'auto' : 'smooth' }); }
  function typing(then) {
    if (ctx.reduced) return then();
    const t = ctx.el('div', undefined, 'kl-bubble them kl-typing'); t.setAttribute('aria-label', 'escribiendo…'); t.append(ctx.el('i'), ctx.el('i'), ctx.el('i'));
    thread.append(t); scroll(); setTimeout(() => { t.remove(); then(); }, 650);
  }
  function showTurn() {
    const t = ex.turns[turn];
    typing(() => {
      thread.append(bubble('them', t.them)); scroll();
      if (t.say) ctx.speak?.(t.say, ex.lang);
      choices.replaceChildren(...t.replies.map((r, i) => { const b = ctx.button(r.text, () => choose(i), 'kl-reply'); return b; }));
    });
  }
  function choose(i) {
    if (node.dataset.locked) return;
    const t = ex.turns[turn], r = t.replies[i];
    picks.push(i); choices.replaceChildren(); ctx.sound('kelo.sfx.tap');
    thread.append(bubble('me', r.text)); scroll();
    bars.paint(simulate(ex, picks).values);
    typing(() => {
      thread.append(bubble('them', r.reply)); scroll();
      turn++;
      if (turn < ex.turns.length) showTurn(); else { choices.append(ctx.el('p', 'Conversación terminada. Pulsa Comprobar.', 'kl-sim-end')); ctx.change(); }
    });
  }
  showTurn();
  return { node, ready: () => picks.length === ex.turns.length, answer: () => picks.slice(), reveal(r) { node.dataset.locked = '1'; node.classList.add(r.correct ? 'right' : 'wrong'); } };
}
