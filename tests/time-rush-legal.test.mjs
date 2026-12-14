// Legal (lote-1): las 3 páginas existen, llevan aviso de «no es asesoría legal» y están enlazadas desde Time Rush y el RPG.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('términos, privacidad y créditos existen con aviso de revisión y versión en inglés', () => {
  for (const f of ['terminos', 'privacidad', 'creditos']) {
    const p = 'site/academy/legal/' + f + '.html';
    assert.ok(existsSync(new URL('../' + p, import.meta.url)), p);
    const t = read(p);
    assert.ok(/no es asesor[ií]a legal/i.test(t), f + ': aviso de no asesoría legal');
    assert.ok(t.includes('lang="en"'), f + ': resumen en inglés');
    assert.ok(t.includes('PENDIENTE'), f + ': puntos pendientes marcados');
  }
});

test('privacidad: borrado de personaje, menores 13+ y botón de borrado local', () => {
  const t = read('site/academy/legal/privacidad.html');
  assert.ok(t.includes('id="borrado"') && t.includes('id="borrarLocal"'));
  assert.ok(t.includes('13 años'));
  assert.ok(read('site/academy/legal/legal.js').includes("kelo-rpg-"));
});

test('créditos: NGSL CC BY-SA 4.0, iconos CC BY, gTTS y sfx con origen pendiente', () => {
  const t = read('site/academy/legal/creditos.html');
  for (const s of ['CC BY-SA 4.0', 'game-icons.net', 'gTTS', 'impacto.mp3', 'ORIGEN PENDIENTE']) assert.ok(t.includes(s), s);
});

test('enlazadas desde el pie de Time Rush y de /rpg/', () => {
  for (const [file, needle] of [
    ['site/academy/time-rush/index.html', '../legal/terminos.html'],
    ['site/academy/time-rush/index.html', '../legal/privacidad.html'],
    ['site/academy/time-rush/index.html', '../legal/creditos.html'],
    ['site/rpg/index.html', '../academy/legal/terminos.html'],
    ['site/rpg/index.html', '../academy/legal/privacidad.html'],
    ['site/rpg/rpg.mjs', '../academy/legal/creditos.html'],
  ]) assert.ok(read(file).includes(needle), file + ' → ' + needle);
});
