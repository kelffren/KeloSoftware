'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// Bug 2026-12-12 (PC del fundador): un echo con paréntesis dentro de un
// bloque if (...) cierra el bloque y cmd aborta con
// «No se esperaba ... en este momento». Esta prueba lo caza antes de publicar.
function lineasPeligrosas(texto) {
  const malas = [];
  let depth = 0;
  texto.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (/^\)\s*else\s*\(\s*$/i.test(line)) return; // cierra y abre: depth igual
    if (/^\)\s*$/.test(line)) { depth = Math.max(0, depth - 1); return; }
    if (depth > 0 && /^(echo|rem)\b/i.test(line)) {
      const sinEscapes = line.replace(/\^./g, '');
      if (/[()&|<>]/.test(sinEscapes)) malas.push(i + 1);
    }
    if (/^(if|for|else)\b.*\(\s*$/i.test(line)) depth += 1;
  });
  return malas;
}

test('parser caza el bug original y acepta escapes', () => {
  const malo = 'if errorlevel 1 (\n  echo instalando Node (motor)...\n)\n';
  assert.deepEqual(lineasPeligrosas(malo), [2]);
  const bueno = 'if errorlevel 1 (\n  echo instalando Node ^(motor^)...\n)\n';
  assert.deepEqual(lineasPeligrosas(bueno), []);
  const fuera = 'echo KELO Stream (gratis)\n';
  assert.deepEqual(lineasPeligrosas(fuera), []);
});

test('ningún .bat trae echo/rem con paréntesis dentro de un bloque', () => {
  const dirs = [path.join(__dirname, '..'), path.join(__dirname, '..', '..', 'site', 'stream')];
  let revisados = 0;
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.toLowerCase().endsWith('.bat'))) {
      revisados += 1;
      const malas = lineasPeligrosas(fs.readFileSync(path.join(dir, f), 'utf8'));
      assert.deepEqual(malas, [], `${f}: echo/rem peligroso en líneas ${malas.join(', ')}`);
    }
  }
  assert.ok(revisados >= 2, 'deben revisarse al menos INICIAR e INSTALAR');
});
