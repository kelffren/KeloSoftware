// Lists every phrase that has (or will have) a listen/speaker button in KeloLingo and Academy English lessons.
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { COURSES } from '../../site/lingo/content.mjs';
import { original } from '../../site/academy/original.mjs';

const chars = new Set(['man', 'woman', 'boy', 'girl', 'robot', 'zombie']);
export function collectSpeech() {
  const items = [];
  for (const c of COURSES) {
    const lang = c.lang || 'en-US';
    const answerLang = c.answerLang || lang;
    for (const u of c.units || []) for (const l of u.lessons || []) for (const ch of l.challenges || []) {
      if (ch.type === 'ASSIST') items.push({ text: String(ch.say || ch.question || '').trim(), lang, why: 'assist-listen', course: c.id });
      else if (ch.say) items.push({ text: String(ch.say).trim(), lang, why: 'say-button', course: c.id });
      if (ch.type === 'SELECT') for (const o of ch.options || []) {
        const text = String(o.text || '').trim();
        if (!text) continue;
        if (o.image && chars.has(o.image)) items.push({ text, lang: answerLang, why: 'character-option', course: c.id, image: o.image });
        else items.push({ text, lang: answerLang, why: 'select-option', course: c.id });
      }
    }
  }
  for (const c of original.filter(x => x.id === 'english-sales' || x.language === 'en' || /ingl[eé]s/i.test(x.title + x.category))) {
    for (const l of c.lessons) {
      for (const line of String(l.body || '').split('\n')) {
        const m = line.match(/^\s*([^—]+?)\s+—\s+/);
        if (m) items.push({ text: m[1].trim(), lang: 'en-US', why: 'academy-phrase', course: c.id });
      }
    }
  }
  // KELO Landing Engine products (site/academy/products/*/product.json): demo sentence, situation dialogues, trailer narration.
  const pdir = new URL('../../site/academy/products/', import.meta.url);
  for (const id of readdirSync(pdir)) {
    let p; try { p = JSON.parse(readFileSync(new URL(id + '/product.json', pdir), 'utf8')); } catch { continue; }
    if (p.demo?.sentence) items.push({ text: p.demo.sentence, lang: 'en-US', why: 'landing-demo', course: p.id });
    for (const l of p.demo?.pool || []) {
      const t = [l.say, l.phrase, ...(l.variants || []).map(v => v.say), ...(l.pairs || []).map(x => x[0]), Array.isArray(l.answer) ? l.answer.join(' ') : typeof l.answer === 'string' ? l.answer : null];
      for (const text of t) if (text) items.push({ text, lang: 'en-US', why: 'landing-demo', course: p.id });
    }
    for (const c of p.situations?.cards || []) for (const [, en] of c.dialogue || []) items.push({ text: en, lang: 'en-US', why: 'landing-situation', course: p.id });
    for (const s of p.trailer?.scenes || []) items.push({ text: s.lines.join(' '), lang: 'es-US', why: 'landing-trailer', course: p.id });
  }
  // kelo-learn lessons (site/academy/learn/lessons/*.json): every "say", plus options/answers marked "speak": true.
  const dir = new URL('../../site/academy/learn/lessons/', import.meta.url);
  for (const file of readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'index.json')) {
    const lesson = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    for (const ex of lesson.exercises || []) {
      const lang = ex.lang || lesson.lang || 'en-US', add = text => items.push({ text: String(text).trim(), lang, why: 'learn-' + ex.type, course: lesson.id });
      if (ex.say) add(ex.say);
      if (ex.speak && Array.isArray(ex.options)) ex.options.forEach(add);
      if (ex.speak && Array.isArray(ex.choices)) ex.choices.forEach(c => add(c.text));
      if (ex.speak && ex.type === 'reconstruct') add(ex.answer);
      for (const t of ex.turns || []) if (t.say) add(t.say); // call-sim lines (and any sim turn with audio)
      for (const r of ex.rounds || []) { add(r.a); add(r.b); } // minimal-pairs: both words, so editing «play» needs no new clip
      if (ex.type === 'teach-bot') ex.lines.forEach(l => add(l.says));
      if (ex.type === 'transfer') add(ex.answer);
      if (ex.type === 'intonation') ex.items.forEach(i => add(i.text));
      if (ex.type === 'lab-sim') add(ex.slots.map((s, i) => s.options[ex.answer[i]]).join(' ').replace(/\s+([?.!,])/g, '$1')); // spoken when built right
      if (ex.type === 'word-puzzle' || ex.type === 'recall') add(ex.type === 'recall' ? ex.answers[0] : ex.answer); // spoken on a correct answer
    }
  }
  const uniq = new Map();
  for (const i of items) {
    if (!i.text) continue;
    const k = i.lang + '\n' + i.text;
    if (!uniq.has(k)) uniq.set(k, i);
  }
  return [...uniq.values()];
}
if (process.argv[1] && process.argv[1].endsWith('collect-speech.mjs')) {
  const list = collectSpeech();
  if (process.argv.includes('--json')) {
    const out = process.argv[process.argv.indexOf('--json') + 1];
    const json = JSON.stringify(list);
    if (out && out !== '--json' && out !== '/dev/stdout') writeFileSync(out, json);
    else process.stdout.write(json);
  } else console.log(list.length + ' phrases\n' + list.map(i => i.lang + '\t' + i.why + '\t' + i.text).join('\n'));
}
