// 15 · Imagen y palabra: oyes (o lees) una palabra y tocas la imagen correcta. Las imágenes pueden ser emoji
// (coste 0, se ven en cualquier móvil) o una ruta de imagen propia/licenciada (`image`, relativa a learn/).
// { "type":"picture-word", "word":"coffee", "pictures":[{"emoji":"☕","label":"coffee"},{"emoji":"🥪","label":"sandwich"}], "answer":0, "explain":"…" }
import { str, idx } from './_shared.js';
export default {
  type: 'picture-word', title: 'Imagen y palabra', category: 'visual', instant: true,
  description: 'Se oye una palabra y se toca su imagen (2–4 imágenes, emoji o archivo).',
  validate: ex => [...(str(ex.word) ? [] : ['falta word']), ...(Array.isArray(ex.pictures) && ex.pictures.length >= 2 && ex.pictures.length <= 4 && ex.pictures.every(p => str(p.label) && (str(p.emoji) || str(p.image))) ? [] : ['pictures: 2–4 con label y emoji o image']), ...(idx(ex.answer, ex.pictures) ? [] : ['answer: índice'])],
  check: (ex, a) => ({ correct: a === ex.answer, expected: ex.pictures[ex.answer].label }),
  render(ex, ctx) {
    const node = ctx.el('div', undefined, 'kl-ex');
    node.append(ctx.el('p', ex.prompt || 'Toca la imagen de:', 'kl-prompt'), ctx.el('p', ex.word, 'kl-headline'));
    node.append(ctx.speakButton(ex.word, ex.lang, 'Escuchar'));
    const grid = ctx.el('div', undefined, 'kl-pictures'); grid.setAttribute('role', 'radiogroup'); grid.setAttribute('aria-label', 'Imágenes');
    let chosen = -1;
    const cells = ex.pictures.map((p, i) => {
      const b = ctx.button(undefined, () => { if (node.dataset.locked) return; chosen = i; cells.forEach((c, j) => { c.classList.toggle('on', j === i); c.setAttribute('aria-checked', String(j === i)); }); ctx.sound('kelo.sfx.tap'); ctx.change(); }, 'kl-picture');
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.setAttribute('aria-label', 'Imagen ' + (i + 1));
      if (p.image) { const img = ctx.el('img'); img.src = ctx.asset ? ctx.asset(p.image) : p.image; img.alt = ''; b.append(img); } else b.append(ctx.el('span', p.emoji, 'kl-emoji'));
      grid.append(b); return b;
    });
    node.append(grid);
    ctx.autoplay(ex.word, ex.lang);
    return { node, ready: () => chosen >= 0, answer: () => chosen, reveal() { node.dataset.locked = '1'; cells.forEach((c, i) => { c.disabled = true; c.classList.toggle('right', i === ex.answer); c.classList.toggle('wrong', i === chosen && i !== ex.answer); c.append(ctx.el('span', ex.pictures[i].label, 'kl-picture-label')); }); } };
  },
};
