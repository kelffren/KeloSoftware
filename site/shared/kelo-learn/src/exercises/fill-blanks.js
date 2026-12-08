// 3 · Completar espacios vacíos. "___" marks each blank. With "bank" the learner taps words into the blanks;
// without it, the learner types (accents/case ignored). Each blank accepts a list of valid answers.
// { "type":"fill-blanks", "prompt":"…", "text":"I have a ___ tire.", "blanks":[["flat"]], "bank":["flat","dead","broken"], "explain":"…" }
import { str, strArr } from './_shared.js';
import { normalize } from '../text.js';
const parts = text => String(text).split('___');
export default {
  type: 'fill-blanks', title: 'Completar espacios', category: 'comprension',
  description: 'Texto con huecos «___»; banco de palabras o escritura libre. Varias respuestas válidas por hueco.',
  validate(ex) {
    const e = [];
    if (!str(ex.text) || !ex.text.includes('___')) e.push('text debe contener al menos un «___»');
    if (!Array.isArray(ex.blanks) || !ex.blanks.every(b => strArr(b))) e.push('blanks: una lista de respuestas válidas por hueco');
    else if (parts(ex.text).length - 1 !== ex.blanks.length) e.push('hay ' + (parts(ex.text).length - 1) + ' huecos y ' + ex.blanks.length + ' respuestas');
    if (ex.bank !== undefined && (!strArr(ex.bank, 2) || !ex.blanks?.every(b => b.some(x => ex.bank.includes(x))))) e.push('bank debe incluir una respuesta válida de cada hueco');
    return e;
  },
  check: (ex, answer) => ({
    correct: Array.isArray(answer) && ex.blanks.every((ok, i) => ok.some(x => normalize(x) === normalize(answer[i]))),
    expected: parts(ex.text).reduce((s, p, i) => s + p + (i < ex.blanks.length ? ex.blanks[i][0] : ''), ''),
  }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    if (ex.prompt) node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const values = ex.blanks.map(() => '');
    const sentence = ctx.el('p', undefined, 'kl-sentence');
    const slots = [];
    parts(ex.text).forEach((p, i) => {
      sentence.append(document.createTextNode(p));
      if (i >= ex.blanks.length) return;
      if (ex.bank) {
        const s = ctx.button('\u00a0', () => { if (node.dataset.locked) return; values[i] = ''; paint(); ctx.change(); }, 'kl-slot');
        s.setAttribute('aria-label', 'Hueco ' + (i + 1) + ': vacío'); slots.push(s); sentence.append(s);
      } else {
        const inp = ctx.el('input', undefined, 'kl-input inline'); inp.type = 'text'; inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false;
        inp.setAttribute('aria-label', 'Hueco ' + (i + 1)); inp.oninput = () => { values[i] = inp.value; ctx.change(); };
        inp.onkeydown = e => { if (e.key === 'Enter') ctx.trySubmit(); };
        slots.push(inp); sentence.append(inp);
      }
    });
    node.append(sentence);
    if (ex.say) node.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar'));
    let bankBtns = [];
    if (ex.bank) {
      const bank = ctx.el('div', undefined, 'kl-bank');
      bankBtns = ex.bank.map(w => { const b = ctx.button(w, () => { if (node.dataset.locked) return; const i = values.indexOf(''); if (i < 0) return; values[i] = w; ctx.sound('kelo.sfx.tap'); paint(); ctx.change(); }, 'kl-tile'); bank.append(b); return b; });
      node.append(bank);
    }
    function paint() {
      if (!ex.bank) return;
      slots.forEach((s, i) => { s.textContent = values[i] || '\u00a0'; s.classList.toggle('filled', !!values[i]); s.setAttribute('aria-label', 'Hueco ' + (i + 1) + ': ' + (values[i] || 'vacío') + (values[i] ? '. Toca para vaciar' : '')); });
      bankBtns.forEach(b => b.classList.toggle('used', values.includes(b.textContent)));
    }
    return {
      node, ready: () => values.every(v => v.trim()), answer: () => values.slice(),
      reveal(r) { node.dataset.locked = '1'; slots.forEach((s, i) => { s.disabled = true; const ok = ex.blanks[i].some(x => normalize(x) === normalize(values[i])); s.classList.add(ok ? 'right' : 'wrong'); }); bankBtns.forEach(b => b.disabled = true); },
    };
  },
};
