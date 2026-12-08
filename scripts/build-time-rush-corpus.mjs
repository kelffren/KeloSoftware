// KELO Time Rush · corpus builder. Harvests ONLY verified English↔Spanish pairs that already exist in the repo
// (KELO Learn lessons and the landing demo), then the SUPERNOVA / V5.1 demo words as a seed tier.
// The 731-word list and the 1,000-sentence list are not in the repo yet: nothing is invented or machine-translated.
// Usage: node scripts/build-time-rush-corpus.mjs  → site/academy/time-rush/corpus.json
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = p => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const items = new Map();
const ES = /[áéíóúñ¿¡]|\b(el|la|los|las|de|del|es|en|y|tu|mi|un|una|me|te|se|que|por|con|para|soy|estoy|está|eres|hola|sí|no|yo)\b/i;
const SPANISH_EN = /[áéíóúñ¿¡«»]|\b(el|la|los|las|del|es|que|por|con|para|soy|estoy|está|eres|una|pero|tengo|de|al|regla)\b/i; // an «English» side that is really Spanish
const clean = s => s.replace(/\s+/g, ' ').trim();
function add(en, es, source, level, origin = 'lesson') {
  en = clean(en); es = clean(es); if (!en || !es || en.toLowerCase() === es.toLowerCase() || SPANISH_EN.test(en)) return;
  const key = en.toLowerCase().replace(/[.!?¡¿,]/g, '');
  if (items.has(key)) return;
  const words = en.replace(/[.!?,]/g, '').split(' ').length;
  const kind = words <= 2 && !/[.?!]$/.test(en) ? 'word' : 'sentence';
  items.set(key, { id: 'tr-' + (items.size + 1).toString(36), en, es, kind, level: Math.max(1, Math.min(5, level)), source, origin });
}
// 1) KELO Learn lessons (real, reviewed content)
const dir = new URL('site/academy/learn/lessons/', root);
for (const f of readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'index.json').sort()) {
  const l = read('site/academy/learn/lessons/' + f), lvl = l.chapter?.n ? Math.ceil(l.chapter.n / 2) : 3;
  for (const e of l.exercises || []) {
    const lv = Math.max(lvl, e.difficulty || 1), src = 'learn/' + l.id + '#' + e.id;
    if (e.type === 'match') for (const [en, es] of e.pairs || []) add(en, es, src, lv);
    if (['listen-select', 'speed-listening'].includes(e.type) && typeof e.options?.[e.answer] === 'string' && ES.test(e.options[e.answer])) add(e.say, e.options[e.answer], src, lv);
    if (e.type === 'flashcard' && e.front && e.back && ES.test(e.back)) add(e.front, e.back, src, lv);
    if (e.type === 'translate' && e.source && e.answer) add(e.answer, e.source, src, lv);
    if (e.type === 'reconstruct' && e.answer) { const m = /«(.+?)»/.exec(e.prompt || ''); if (m) add(e.answer, m[1], src, lv); }
  }
}
// 2) Landing demo (Inglés para Ganar Más) — reviewed pairs
for (const l of read('site/academy/products/english/product.json').demo?.pool || []) {
  for (const [en, es] of l.pairs || []) add(en, es, 'landing/' + l.id, 2);
  if (l.type === 'speak') add(l.phrase, l.meaning, 'landing/' + l.id, 2);
}
// 3) Seed tier: the demo words of the founder's prototypes (conceptos/KELO-TIME-RUSH), kept until the 731/1000 lists arrive
const proto = readFileSync(new URL('conceptos/KELO-TIME-RUSH/paquete-original/blueprint/KELO-TIME-RUSH-V5.1-VOICE.html', root), 'utf8');
const arr = JSON.parse(proto.match(/words=(\[\[.*?\]\]);/s)[1].replace(/'/g, '"').replace(/"(\w+)"(?=[\],])/g, '"$1"'));
for (const [en, es, lv] of arr) add(en, es, 'prototype/V5.1', lv, 'demo');
const nova = readFileSync(new URL('conceptos/KELO-TIME-RUSH/paquete-original/SUPERNOVA.html', root), 'utf8');
for (const [en, es] of JSON.parse(nova.match(/words=(\[\[.*?\]\]);/s)[1].replace(/'/g, '"'))) add(en, es, 'prototype/SUPERNOVA', en.includes(' ') ? 4 : 2, 'demo');
const list = [...items.values()];
const count = k => list.filter(x => x.kind === k).length;
const out = { schema: 'kelo-time-rush/corpus@1', generated: 'scripts/build-time-rush-corpus.mjs',
  targets: { words: 731, sentences: 1000 }, have: { words: count('word'), sentences: count('sentence'), fromLessons: list.filter(x => x.origin === 'lesson').length, demo: list.filter(x => x.origin === 'demo').length },
  note: 'Solo pares ya revisados del repo. Las listas de 731 palabras y 1.000 oraciones no están en el repo; al añadirlas (content/kelo-english/time-rush-*.json) entran por delante del nivel demo.', items: list };
writeFileSync(new URL('site/academy/time-rush/corpus.json', root), JSON.stringify(out, null, 1) + '\n');
console.log(out.have);
