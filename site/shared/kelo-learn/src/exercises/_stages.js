// Staged single-tap decisions (rule t64u: one decision every ~3 s). `next(picks)` returns the next stage
// { label?, prompt, say?, options[] } or null when finished; the answer is the list of chosen indexes.
// Used by problem-solve, process-cards, intonation and the advanced-mastery engines. Pure helpers + one renderer.
export function renderStages(ex, ctx, { intro, next, cls = '' }) {
  const node = ctx.el('div', undefined, 'kl-ex kl-stages ' + cls);
  if (intro) node.append(...[].concat(intro));
  const log = ctx.el('ol', undefined, 'kl-stage-log'), box = ctx.el('div', undefined, 'kl-stage');
  box.setAttribute('aria-live', 'polite'); node.append(log, box);
  const picks = []; let done = false;
  function show() {
    const s = next(picks);
    if (!s) { done = true; box.replaceChildren(ctx.el('p', ctx.rapid ? 'Listo.' : 'Listo. Pulsa Comprobar.', 'kl-sim-end')); ctx.change(); if (ctx.rapid) ctx.trySubmit(); return; }
    box.replaceChildren();
    if (s.label) box.append(ctx.el('p', s.label, 'kl-stage-label'));
    box.append(ctx.el('p', s.prompt, 'kl-stage-prompt'));
    if (s.say) { box.append(ctx.speakButton(s.say, ex.lang, 'Escuchar')); ctx.autoplay?.(s.say, ex.lang); }
    const row = ctx.el('div', undefined, 'kl-stage-options' + (s.options.length === 2 ? ' two' : ''));
    s.options.forEach((o, i) => row.append(ctx.button(o, () => {
      if (node.dataset.locked || done) return;
      picks.push(i); ctx.sound('kelo.sfx.tap'); log.append(ctx.el('li', (s.short || s.prompt) + ' → ' + o)); show();
    }, 'kl-stage-opt')));
    box.append(row);
  }
  show();
  return { node, ready: () => done, answer: () => picks.slice(), reveal(r) { node.dataset.locked = '1'; node.classList.add(r.correct ? 'right' : 'wrong'); } };
}
export const allRight = (stages, picks) => Array.isArray(picks) && picks.length === stages.length && stages.every((s, i) => picks[i] === s.answer);
export const validStage = s => s && typeof s.prompt === 'string' && s.prompt.trim() && Array.isArray(s.options) && s.options.length >= 2 && s.options.length <= 4 && s.options.every(o => typeof o === 'string' && o.trim()) && Number.isInteger(s.answer) && s.answer >= 0 && s.answer < s.options.length;
