// 11 · Arrastrar y soltar: lleva cada pieza a su hueco. Funciona arrastrando (puntero/táctil) o tocando la pieza
// y luego el hueco (accesible por teclado). Las piezas sobrantes son distractores.
// { "type":"drag-drop", "prompt":"…", "targets":[{"label":"Saludo","answer":"Hello"}], "chips":["Hello","Bye"], "explain":"…" }
import { str, strArr } from './_shared.js';
import { seededShuffle } from '../text.js';
export default {
  type: 'drag-drop', title: 'Arrastrar y soltar', category: 'visual',
  description: 'Piezas que se arrastran (o tocan) hasta su hueco; admite distractores.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(Array.isArray(ex.targets) && ex.targets.length >= 2 && ex.targets.length <= 6 && ex.targets.every(t => str(t.label) && str(t.answer)) ? [] : ['targets: 2–6 con label y answer']), ...(strArr(ex.chips, 2) && (ex.targets || []).every(t => ex.chips.includes(t.answer)) ? [] : ['chips debe incluir la answer de cada hueco'])],
  check: (ex, answer) => ({ correct: Array.isArray(answer) && ex.targets.every((t, i) => answer[i] === t.answer), expected: ex.targets.map(t => t.label + ' → ' + t.answer).join('\n') }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const values = ex.targets.map(() => null); let held = null;
    const zones = ctx.el('div', undefined, 'kl-drop-zones');
    const slots = ex.targets.map((t, i) => { const z = ctx.button(undefined, () => place(i), 'kl-drop'); z.dataset.index = i; z.append(ctx.el('span', t.label, 'kl-drop-label'), ctx.el('strong', '—', 'kl-drop-value')); zones.append(z); return z; });
    const bank = ctx.el('div', undefined, 'kl-bank');
    const chips = seededShuffle(ex.chips, ex.id).map(c => { const b = ctx.button(c, () => hold(c), 'kl-tile kl-chip-drag'); b.dataset.chip = c; b.addEventListener('pointerdown', e => drag(e, c, b)); bank.append(b); return b; });
    node.append(zones, bank);
    function hold(c) { if (node.dataset.locked) return; held = held === c ? null : c; paint(); }
    function place(i, c = held) { if (node.dataset.locked) return; if (!c) { values[i] = null; } else { const prev = values.indexOf(c); if (prev >= 0) values[prev] = null; values[i] = c; } held = null; ctx.sound('kelo.sfx.tap'); paint(); ctx.change(); }
    function paint() {
      slots.forEach((z, i) => { z.querySelector('.kl-drop-value').textContent = values[i] || '—'; z.classList.toggle('filled', !!values[i]); z.setAttribute('aria-label', ex.targets[i].label + ': ' + (values[i] || 'vacío')); });
      chips.forEach(b => { b.classList.toggle('on', held === b.dataset.chip); b.classList.toggle('used', values.includes(b.dataset.chip)); });
    }
    function drag(e, c, b) {
      if (node.dataset.locked || e.button > 0) return;
      const sx = e.clientX, sy = e.clientY; let moved = false, ghost = null;
      const move = ev => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return; moved = true; if (!ghost) { ghost = b.cloneNode(true); ghost.classList.add('kl-ghost'); document.body.append(ghost); } ghost.style.transform = 'translate(' + (ev.clientX - 30) + 'px,' + (ev.clientY - 22) + 'px)'; };
      const up = ev => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); ghost?.remove(); if (!moved) return; const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.kl-drop'); if (hit && zones.contains(hit)) place(Number(hit.dataset.index), c); b.addEventListener('click', stop, { once: true, capture: true }); };
      const stop = ev => { ev.stopPropagation(); ev.preventDefault(); };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    }
    paint();
    return { node, ready: () => values.every(Boolean), answer: () => values.slice(), reveal() { node.dataset.locked = '1'; slots.forEach((z, i) => { z.disabled = true; z.classList.add(values[i] === ex.targets[i].answer ? 'right' : 'wrong'); }); chips.forEach(b => b.disabled = true); } };
  },
};
