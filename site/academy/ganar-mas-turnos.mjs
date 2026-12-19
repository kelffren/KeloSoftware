// Cada ronda usa únicamente las palabras o los ejemplos de la lección abierta.
const key = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function spaced(list) {
  if (list.length <= 3) return list;
  return [list[0], list[Math.floor(list.length / 2)], list.at(-1)];
}

export function wordTurns(blocks) {
  const unique = blocks.filter((b, i) => key(b.en) && key(b.es) &&
    blocks.findIndex(other => key(other.en) === key(b.en)) === i);
  return spaced(unique).flatMap((b, i) => {
    const other = unique.slice(i + 1).concat(unique.slice(0, i)).find(o => key(o.es) !== key(b.es));
    return other ? [{ prompt: b.es, answer: b.en, other: other.en, hint: b.sound }] : [];
  });
}

export function exampleTurns(examples) {
  return examples.flatMap(([en, es], i) => {
    const other = examples.find(([a, b], j) => i !== j && key(a) !== key(en) && key(b) !== key(es));
    if (!other) return [];
    const words = en.split(/\s+/);
    const alt = other[0].split(/\s+/);
    const index = words.findIndex((w, n) => alt[n] && key(w) && key(alt[n]) && key(w) !== key(alt[n]));
    if (index < 0) return [];
    return [{ prompt: words.map((w, n) => n === index ? '____' : w).join(' '), hint: es,
      answer: words[index], other: alt[index] }];
  });
}

export function voiceTurns(text) {
  const words = text.trim().split(/\s+/);
  return spaced(words.flatMap((w, i) => {
    const other = words.slice(i + 1).concat(words.slice(0, i)).find(o => key(o) && key(o) !== key(w));
    if (!other || !key(w)) return [];
    return [{ prompt: words.map((part, n) => i === n ? '____' : part).join(' '),
      answer: w, other, hint: '' }];
  }));
}
