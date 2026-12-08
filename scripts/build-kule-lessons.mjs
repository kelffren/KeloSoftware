/**
 * Escribe las 20 lecciones de KULE en site/academy/learn/lessons/.
 * Uso: node scripts/build-kule-lessons.mjs
 * Con --check no escribe: falla si el disco no coincide con el motor.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { generateLesson, listSeedIds } from '../packages/kelo-language/src/index.mjs';

const dir = new URL('../site/academy/learn/lessons/', import.meta.url);
const check = process.argv.includes('--check');
const indexUrl = new URL('index.json', dir);
const index = JSON.parse(readFileSync(indexUrl, 'utf8'));
for (const id of listSeedIds()) {
  const lesson = generateLesson({ lessonId: id }).learnLesson;
  const file = new URL(id + '.json', dir);
  const body = JSON.stringify(lesson, null, 2) + '\n';
  if (check) {
    if (readFileSync(file, 'utf8') !== body) {
      console.error(id + ' no coincide con el motor');
      process.exit(1);
    }
  } else writeFileSync(file, body);
  if (!index.lessons.includes(id)) index.lessons.push(id);
}
if (check) {
  for (const id of listSeedIds()) if (!index.lessons.includes(id)) {
    console.error(id + ' falta en index.json');
    process.exit(1);
  }
} else writeFileSync(indexUrl, JSON.stringify(index, null, 2) + '\n');
console.log(check ? 'KULE lessons match' : 'KULE lessons written');
