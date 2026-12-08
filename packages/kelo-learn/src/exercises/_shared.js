// Small validation and rendering helpers shared by the exercise engines.
export const str = v => typeof v === 'string' && v.trim().length > 0;
export const strArr = (v, min = 1) => Array.isArray(v) && v.length >= min && v.every(str);
export const idx = (v, list) => Number.isInteger(v) && v >= 0 && Array.isArray(list) && v < list.length;

/**
 * Renders a list of selectable option cards (radio semantics) used by choice, listen-select, true/false and
 * decision. Returns {node, selected(), mark(correctIndex, chosenIndex)}.
 */
export function optionList(ctx, labels, { name, speak, lang, onPick } = {}) {
  const list = ctx.el('div', undefined, 'kl-options');
  list.setAttribute('role', 'radiogroup');
  if (name) list.setAttribute('aria-label', name);
  let chosen = -1;
  const rows = labels.map((label, i) => {
    const row = ctx.el('div', undefined, 'kl-option-row');
    const b = ctx.button(undefined, () => pick(i), 'kl-option');
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
    b.append(ctx.el('span', String.fromCharCode(65 + i), 'kl-key'), ctx.el('span', label, 'kl-option-text'));
    row.append(b);
    if (speak) row.append(ctx.speakButton(label, lang));
    list.append(row);
    return b;
  });
  function pick(i) {
    if (list.dataset.locked) return;
    chosen = i;
    rows.forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-checked', String(j === i)); });
    ctx.sound('kelo.sfx.tap'); onPick?.(i); ctx.change();
  }
  function mark(right, picked = chosen) {
    list.dataset.locked = '1';
    rows.forEach((b, j) => { b.disabled = true; b.classList.toggle('right', j === right); b.classList.toggle('wrong', j === picked && j !== right); });
  }
  return { node: list, selected: () => chosen, mark };
}

/** Tap-to-build tiles (sentence reconstruction, ordering): bank → answer line, tap again to return. */
export function tileBuilder(ctx, tiles, { label, vertical = false } = {}) {
  const wrap = ctx.el('div', undefined, 'kl-builder' + (vertical ? ' vertical' : ''));
  const line = ctx.el('div', undefined, 'kl-line'); line.setAttribute('aria-label', label || 'Tu respuesta'); line.setAttribute('role', 'list');
  const bank = ctx.el('div', undefined, 'kl-bank'); bank.setAttribute('aria-label', 'Piezas disponibles');
  const picked = [];
  const buttons = tiles.map((t, i) => {
    const b = ctx.button(t.label, () => toggle(i), 'kl-tile');
    bank.append(b); return b;
  });
  function paint() {
    line.replaceChildren(...picked.map((i, n) => {
      const b = ctx.button(tiles[i].label, () => toggle(i), 'kl-tile in');
      b.setAttribute('role', 'listitem'); b.setAttribute('aria-label', (n + 1) + ': ' + tiles[i].label + '. Toca para quitar');
      return b;
    }));
    buttons.forEach((b, i) => { b.classList.toggle('used', picked.includes(i)); b.setAttribute('aria-pressed', String(picked.includes(i))); });
  }
  function toggle(i) {
    if (wrap.dataset.locked) return;
    const at = picked.indexOf(i);
    if (at >= 0) picked.splice(at, 1); else picked.push(i);
    ctx.sound('kelo.sfx.tap'); paint(); ctx.change();
  }
  wrap.append(line, bank);
  return { node: wrap, picked: () => picked.slice(), lock(ok) { wrap.dataset.locked = '1'; wrap.classList.add(ok ? 'right' : 'wrong'); [...wrap.querySelectorAll('button')].forEach(b => b.disabled = true); } };
}

// Number shown to the learner: fixed decimals when the exercise sets "decimals" (prices: 2 → 2.50).
export const fmt = (v, ex = {}) => (Number.isInteger(ex.decimals) ? Number(v).toFixed(ex.decimals) : String(v));
