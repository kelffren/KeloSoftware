// 26 · Escenario con decisiones y consecuencias: a real situation, several reactions, each with its own
// consequence. "best" is correct; "ok" works but is weaker (counts as wrong, no drama); "bad" fails.
// { "type":"decision", "situation":"…", "prompt":"¿Qué dices?", "choices":[{"text":"…","quality":"best","consequence":"…"}], "explain":"…" }
import { str, optionList } from './_shared.js';
const Q = new Set(['best', 'ok', 'bad']);
export default {
  type: 'decision', instant: true, title: 'Decisión con consecuencias', category: 'simulacion',
  description: 'Situación real con 2–4 reacciones; cada una muestra su consecuencia. Solo una es la mejor.',
  validate: ex => [
    ...(str(ex.situation) ? [] : ['falta situation']),
    ...(Array.isArray(ex.choices) && ex.choices.length >= 2 && ex.choices.length <= 4 && ex.choices.every(c => str(c.text) && str(c.consequence) && Q.has(c.quality)) ? [] : ['choices: 2–4 con text, consequence y quality (best|ok|bad)']),
    ...(Array.isArray(ex.choices) && ex.choices.filter(c => c.quality === 'best').length === 1 ? [] : ['exactamente una choice con quality "best"']),
  ],
  check(ex, answer) {
    const c = ex.choices[answer], best = ex.choices.find(x => x.quality === 'best');
    return { correct: c?.quality === 'best', quality: c?.quality, consequence: c?.consequence, expected: best.text, feedback: c?.consequence };
  },
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    const scene = ctx.el('div', undefined, 'kl-scene');
    scene.append(ctx.el('p', ex.situation, 'kl-situation'));
    if (ex.say) scene.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar'));
    node.append(scene, ctx.el('p', ex.prompt || '¿Qué haces?', 'kl-prompt'));
    const best = ex.choices.findIndex(c => c.quality === 'best');
    const opts = optionList(ctx, ex.choices.map(c => c.text), { name: ex.prompt || '¿Qué haces?', speak: ex.speak, lang: ex.lang });
    node.append(opts.node);
    return { node, ready: () => opts.selected() >= 0, answer: () => opts.selected(), reveal: () => opts.mark(best) };
  },
};
