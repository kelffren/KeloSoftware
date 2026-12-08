// 13 · Seleccionar zonas de una imagen: toca la parte correcta. Zonas en % de la imagen (x, y, w, h).
// { "type":"hotspot", "prompt":"Toca la batería", "image":"media/car-parts.webp", "alt":"…", "zones":[{"id":"battery","label":"battery","x":24,"y":47,"w":8,"h":9}], "answer":"battery", "explain":"…" }
import { str } from './_shared.js';
export default {
  type: 'hotspot', instant: true, title: 'Zonas de una imagen', category: 'visual',
  description: 'Imagen con zonas táctiles; el estudiante toca la correcta.',
  validate: ex => [...(str(ex.prompt) ? [] : ['falta prompt']), ...(str(ex.image) && str(ex.alt) ? [] : ['image y alt obligatorios']), ...(Array.isArray(ex.zones) && ex.zones.length >= 2 && ex.zones.every(z => str(z.id) && str(z.label) && [z.x, z.y, z.w, z.h].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) ? [] : ['zones: 2+ con id, label, x, y, w, h (0–100)']), ...((ex.zones || []).some(z => z.id === ex.answer) ? [] : ['answer debe ser el id de una zona'])],
  check: (ex, answer) => ({ correct: answer === ex.answer, expected: ex.zones.find(z => z.id === ex.answer).label }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt, 'kl-prompt'));
    if (ex.say) node.append(ctx.speakButton(ex.say, ex.lang, 'Escuchar'));
    const stage = ctx.el('div', undefined, 'kl-hotspot');
    const img = ctx.el('img'); img.src = ctx.asset ? ctx.asset(ex.image) : ex.image; img.alt = ex.alt; img.decoding = 'async'; stage.append(img);
    let chosen = null;
    const zones = ex.zones.map(z => { const b = ctx.button(undefined, () => { if (node.dataset.locked) return; chosen = z.id; zones.forEach(x => x.classList.toggle('on', x.dataset.id === z.id)); ctx.sound('kelo.sfx.tap'); ctx.change(); }, 'kl-zone'); b.dataset.id = z.id; b.setAttribute('aria-label', 'Zona: ' + z.label); Object.assign(b.style, { left: z.x + '%', top: z.y + '%', width: z.w + '%', height: z.h + '%' }); stage.append(b); return b; });
    node.append(stage);
    return { node, ready: () => !!chosen, answer: () => chosen, reveal() { node.dataset.locked = '1'; zones.forEach(b => { b.disabled = true; b.classList.toggle('right', b.dataset.id === ex.answer); b.classList.toggle('wrong', b.dataset.id === chosen && chosen !== ex.answer); b.append(ctx.el('span', ex.zones.find(z => z.id === b.dataset.id).label, 'kl-zone-label')); }); } };
  },
};
