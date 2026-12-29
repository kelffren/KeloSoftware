import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WEEK1_SCENES } from '../site/academy/ganar-mas-cine-w1.mjs';

const ACADEMY_DIR = path.resolve('site/academy');

test('Semana 1 cinematográfica: 7 días con video MP4 ligero (<400 KB) y póster WebP', () => {
  for (let d = 1; d <= 7; d++) {
    const sc = WEEK1_SCENES[d];
    assert.ok(sc, 'Falta escena para día ' + d);
    const vidPath = path.join(ACADEMY_DIR, sc.video.replace(/^\.\//, ''));
    const posterPath = path.join(ACADEMY_DIR, sc.poster.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(vidPath), 'Falta MP4: ' + vidPath);
    assert.ok(fs.existsSync(posterPath), 'Falta póster: ' + posterPath);
    const vidBytes = fs.statSync(vidPath).size;
    assert.ok(vidBytes > 20_000 && vidBytes < 400_000, 'MP4 fuera de rango (' + vidBytes + ' B) en día ' + d);
  }
  const mrsPath = path.join(ACADEMY_DIR, 'assets/ganar-mas-espacio/cine-w1/mrs-johnson-avatar.webp');
  assert.ok(fs.existsSync(mrsPath), 'Falta avatar de Mrs. Johnson');
});

test('CSS de Semana 1 respeta prefers-reduced-motion y define mapa NY + puppet + escena', () => {
  const css = fs.readFileSync(path.join(ACADEMY_DIR, 'ganar-mas-cine-w1.css'), 'utf8');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /\.gm-ny-map/);
  assert.match(css, /\.gm-puppet/);
  assert.match(css, /\.gm-scene-stage/);
  assert.match(css, /stroke-dashoffset/);
});
