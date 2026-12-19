// Auditor de interfaz profesional de «Inglés para Ganar Más» (orden del fundador 2026-12-10:
// «botones pulidos, sofisticada»). Verifica el sistema de botones de ganar-mas-premium.css:
// jerarquía, targets ≥48px, estados completos, contraste AA y que ninguna superficie del
// reproductor oscuro vuelva a depender de --ac-panel (causa raíz: fondo crema + texto blanco).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
const layer = css.slice(css.indexOf('INTERFAZ PROFESIONAL'));
const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
const index = readFileSync(new URL('../site/academy/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../site/academy/app.mjs', import.meta.url), 'utf8');

test('tokens KELO y jerarquía primario/secundario/terciario declarados', () => {
  for (const t of ['--gm-green:#1f3d2b', '--gm-gold:#c4a36a', '--gm-cream:#fffcf7', '--gm-ink:#1c1915'])
    assert.ok(layer.includes(t), t);
  assert.match(layer, /\.gm-main-cta,\.gm-cta/);          // primario claro (verde)
  assert.match(layer, /\.gm-ghost,\.gm-skip/);             // secundario claro
  assert.match(layer, /\.gm-course \.back-btn/);           // terciario claro
  assert.match(layer, /\.gm30-cta,\.gm30-listen,\.gm30-rec/); // primario de cine (dorado)
  assert.match(layer, /\.gm30-slow\{/);                    // secundario de cine (cristal)
});

test('targets táctiles ≥48px en todo botón del curso', () => {
  const heights = {
    '.gm-main-cta': 58, '.gm-ghost': 52, '.gm-course .back-btn': 48,
    '.gm30-cta': 58, '.gm30-listen': 48, '.gm30-slow': 48, '.gm30-rec': 60,
    '.gm30-option': 60, '.gm30-block': 48, '.gm30-chip-word': 48,
    '.gm-node': 72, '.gm30-back': 48, '.gm-close': 48, '.gm-input': 52,
  };
  for (const [sel, px] of Object.entries(heights)) {
    const re = new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^}]*min-height:(\\d+)px');
    const m = layer.match(re);
    assert.ok(m, `${sel} declara min-height`);
    assert.ok(Number(m[1]) >= 48 && Number(m[1]) >= px - 4, `${sel}: ${m[1]}px`);
  }
});

test('estados completos: presionado, foco visible, cargando y deshabilitado legible', () => {
  assert.match(layer, /button:active:not\(:disabled\)\{transform:scale\(\.98\)\}/);
  assert.match(layer, /button:focus-visible/);
  assert.match(layer, /button\.is-loading::after/);
  assert.match(layer, /button:disabled[^}]*opacity:1/); // nunca el gris global de academy-feel
  assert.match(layer, /\.gm30-cta:disabled,\.gm30-cta\.is-off\{[^}]*color:rgba\(235,235,245,\.62\)/);
  assert.match(layer, /\.gm30-option\.wrong\{[^}]*opacity:1/);
  assert.match(player, /is-loading/); // el reproductor aplica el estado al escuchar
});

test('ninguna superficie nueva depende de --ac-panel (fondo crema + texto blanco)', () => {
  assert.ok(!layer.includes('var(--ac-panel'), 'la capa profesional declara fondo y tinta propios');
  assert.match(layer, /\.gm30-option\{[^}]*background:var\(--gm-glass\)[^}]*color:var\(--gm-paper\)/);
  assert.match(layer, /\.gm30-phrase\{[^}]*background:var\(--gm-glass\)/);
  assert.match(layer, /\.gm-ghost[^{]*\{[^}]*color:var\(--gm-ink\)/);
});

test('opciones A–D, progreso segmentado y reduced-motion', () => {
  assert.match(layer, /counter\(gm-opt,upper-alpha\)/);
  assert.match(layer, /\.gm30-step\.now\{flex:3\.1/);
  assert.match(layer, /prefers-reduced-motion:reduce/);
  assert.match(player, /aria-current', 'step'/);
});

test('contraste WCAG AA de los pares del sistema (calculado, no a ojo)', () => {
  const lum = c => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
      .map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4));
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const ratio = (f, b) => {
    const [a, c] = [lum(f), lum(b)];
    return (Math.max(a, c) + .05) / (Math.min(a, c) + .05);
  };
  const pairs = [
    ['primario claro', '#f7f3ec', '#1f3d2b'], ['secundario claro', '#1c1915', '#fffcf7'],
    ['terciario', '#7d5c2e', '#f4f0e8'], ['primario cine', '#1c1915', '#c4a36a'],
    ['opción', '#f5f5f7', '#242426'], ['kicker cine', '#dcbd85', '#141416'],
    ['muted claro', '#6e655c', '#fffcf7'], ['feedback ok', '#f7f3ec', '#1f3d2b'],
  ];
  for (const [name, f, b] of pairs)
    assert.ok(ratio(f, b) >= 4.5, `${name}: ${ratio(f, b).toFixed(2)}:1`);
});

test('cache-bust practica7 en index y app (el iPhone no sirve la interfaz vieja)', () => {
  assert.ok(index.includes('ganar-mas-premium.css?v=dentro-1'));
  assert.ok(index.includes('app.mjs?v=practica7'));
  assert.ok(app.includes('ganar-mas-ui.mjs?v=practica7'));
  assert.ok(app.includes('ganar-mas-player.mjs?v=practica7'));
});

test('orden fundador 2026-12-16: fuera álbum/liga/duelo/bolsillo, dentro la lección sigue', () => {
  const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
  const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
  for (const bad of ['Tu álbum de escenas','Liga semanal','Duelo contra tu yo de ayer','FRASE DE BOLSILLO','CERTIFICADO DE PROTAGONISTA'])
    assert.ok(!ui.includes(bad) && !player.includes(bad), bad);
  assert.ok(ui.includes('ciclo 57 enganche'), 'dentro: frase suena sola al entrar');
  assert.ok(player.includes('mejora 46/50 enganche'), 'dentro: ambiente de escena');
});
