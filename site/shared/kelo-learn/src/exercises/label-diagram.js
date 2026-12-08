// 15 · Reconstruir un diagrama: etiquetas que se colocan en las zonas de una imagen (toca etiqueta → toca zona).
// { "type":"label-diagram", "prompt":"…", "image":"media/car-parts.webp", "alt":"…", "zones":[{"id":"engine","label":"engine","x":33,"y":45,"w":21,"h":19}], "extra":["mirror"], "explain":"…" }
import { str, strArr } from './_shared.js';
import { seededShuffle } from '../text.js';
export default {
  type: 'label-diagram', title: 'Etiqueta el diagrama', category: 'visual',
  description: 'Imagen con 2–5 zonas; se coloca la etiqueta correcta en cada una.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(str(ex.image) && str(ex.alt) ? [] : ['image y alt']), ...(Array.isArray(ex.zones) && ex.zones.length >= 2 && ex.zones.length <= 5 && ex.zones.every(z => str(z.id) && str(z.label) && [z.x, z.y, z.w, z.h].every(v => Number.isFinite(v) && v >= 0 && v <= 100)) ? [] : ['zones: 2–5 con id, label, x, y, w, h']), ...(ex.extra === undefined || strArr(ex.extra) ? [] : ['extra: etiquetas distractoras'])],
  check: (ex, a) => ({ correct: !!a && ex.zones.every(z => a[z.id] === z.label), expected: ex.zones.map(z => z.label).join(' · ') }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    const stage = ctx.el('div', undefined, 'kl-hotspot'); const img = ctx.el('img'); img.src = ctx.asset ? ctx.asset(ex.image) : ex.image; img.alt = ex.alt; stage.append(img);
    const placed = {}; let held = null;
    const zones = ex.zones.map((z, i) => { const b = ctx.button(String(i + 1), () => place(z.id), 'kl-zone kl-zone-num'); b.dataset.id = z.id; b.setAttribute('aria-label', 'Zona ' + (i + 1)); Object.assign(b.style, { left: z.x + '%', top: z.y + '%', width: z.w + '%', height: z.h + '%' }); stage.append(b); return b; });
    const bank = ctx.el('div', undefined, 'kl-bank');
    const chips = seededShuffle([...ex.zones.map(z => z.label), ...(ex.extra || [])], ex.id).map(l => { const b = ctx.button(l, () => { if (node.dataset.locked) return; held = held === l ? null : l; paint(); }, 'kl-tile'); b.dataset.label = l; bank.append(b); return b; });
    function place(id) { if (node.dataset.locked) return; if (!held) { delete placed[id]; } else { for (const k of Object.keys(placed)) if (placed[k] === held) delete placed[k]; placed[id] = held; held = null; } ctx.sound('kelo.sfx.tap'); paint(); ctx.change(); }
    function paint() { zones.forEach((b, i) => { b.textContent = placed[b.dataset.id] || String(i + 1); b.classList.toggle('filled', !!placed[b.dataset.id]); }); chips.forEach(c => { c.classList.toggle('on', held === c.dataset.label); c.classList.toggle('used', Object.values(placed).includes(c.dataset.label)); }); }
    node.append(stage, bank);
    return { node, ready: () => ex.zones.every(z => placed[z.id]), answer: () => ({ ...placed }), reveal() { node.dataset.locked = '1'; zones.forEach(b => { const z = ex.zones.find(q => q.id === b.dataset.id); b.disabled = true; b.classList.add(placed[z.id] === z.label ? 'right' : 'wrong'); }); } };
  },
};
