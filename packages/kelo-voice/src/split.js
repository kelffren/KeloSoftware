// Sentence chunking for speech synthesis, ported from MeloTTS melo/split_utils.py
// (split_sentences_latin + txtsplit) @ 209145371cff8fc3bd60d7be902ea69cbdb7965a (MIT, see LICENSE-MELOTTS.txt).
// Same algorithm and edge cases as the Python original; works on code points like Python strings do.

const ONLY_PUNCTUATION = /^[\s.,;:!?]*$/u;
// Python's `c in "abc"` is true for the empty string; peek() returns '' past the end, and the original relies on it.
const among = (char, set) => char === '' || set.includes(char);

/**
 * Splits text into chunks of about `desiredLength` characters (never more than `maxLength`),
 * keeping sentences and quoted passages intact whenever possible.
 * @param {string} input
 * @param {number} [desiredLength]
 * @param {number} [maxLength]
 * @returns {string[]}
 */
export function txtsplit(input, desiredLength = 100, maxLength = 200) {
  const text = Array.from(String(input)
    .replace(/\n\n+/g, '\n')
    .replace(/\s+/g, ' ')
    .replace(/([,.?!])/g, '$1 ')
    .replace(/\s+/g, ' '));
  const at = index => text[index < 0 ? text.length + index : index] ?? '';
  const chunks = [];
  let inQuote = false;
  let current = [];
  let splitPos = [];
  let pos = -1;
  const endPos = text.length - 1;
  const seek = delta => {
    for (let step = 0; step < Math.abs(delta); step += 1) {
      if (delta < 0) { pos -= 1; current.pop(); } else { pos += 1; current.push(text[pos]); }
      if (at(pos) === '"') inQuote = !inQuote;
    }
    return at(pos);
  };
  const peek = delta => { const p = pos + delta; return p < endPos && p >= 0 ? text[p] : ''; };
  const commit = () => { chunks.push(current.join('')); current = []; splitPos = []; };
  while (pos < endPos) {
    let char = seek(1);
    if (current.length >= maxLength) {
      if (splitPos.length > 0 && current.length > desiredLength / 2) {
        seek(-(pos - splitPos.at(-1)));
      } else {
        while (!'!?.\n '.includes(char) && pos > 0 && current.length > desiredLength) char = seek(-1);
      }
      commit();
    } else if (!inQuote && ('!?\n'.includes(char) || ('.,'.includes(char) && among(peek(1), '\n ')))) {
      while (pos < text.length - 1 && current.length < maxLength && among(peek(1), '!?.')) char = seek(1);
      splitPos.push(pos);
      if (current.length >= desiredLength) commit();
    } else if (inQuote && peek(1) === '"' && among(peek(2), '\n ')) {
      seek(2);
      splitPos.push(pos);
    }
  }
  chunks.push(current.join(''));
  return chunks.map(chunk => chunk.trim()).filter(chunk => chunk.length > 0 && !ONLY_PUNCTUATION.test(chunk));
}

/**
 * Latin-script languages (Spanish, English, French…): normalizes CJK punctuation and smart quotes,
 * drops brackets and guillemets, then chunks with txtsplit(256, 512), like MeloTTS split_sentences_latin.
 * @param {string} text
 * @param {{ desiredLength?: number; maxLength?: number }} [options]
 */
export function splitSentences(text, { desiredLength = 256, maxLength = 512 } = {}) {
  const normalized = String(text)
    .replace(/[。！？；]/g, '.')
    .replace(/，/g, ',')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[<>()[\]"«»]+/g, '');
  return txtsplit(normalized, desiredLength, maxLength);
}
