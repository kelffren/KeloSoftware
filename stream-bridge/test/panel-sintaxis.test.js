// Anti-regresión 2026-12-12: una plantilla sin cerrar en el panel del puente
// mataba TODO el script (sin QR, sin emparejar, «Cargando…» eterno).
// Ambas copias del panel deben compilar y no volver a esos textos/fallos.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const panels = [
  path.join(__dirname, '..', 'public', 'index.html'),
  path.join(__dirname, '..', '..', 'site', 'stream', 'index.html'),
];

for (const file of panels) {
  const html = fs.readFileSync(file, 'utf8');
  const name = path.relative(path.join(__dirname, '..', '..'), file);

  test(`panel ${name}: el JS compila`, () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    assert.ok(scripts.length >= 1, 'sin script');
    for (const js of scripts) new vm.Script(js); // lanza si hay error de sintaxis
  });

  test(`panel ${name}: sin «Cargando…» eterno ni QR en silencio`, () => {
    assert.ok(!html.includes('id="quickInfo">Cargando'), 'quickInfo no debe nacer en Cargando');
    assert.ok(html.includes('Sin conectar todavía'), 'estado sin conectar en claro');
    assert.ok(html.includes('qrFallback'), 'el QR debe tener fallback visible');
    assert.ok(!html.includes("fetch('/api/local-qr').then"),
      'local-qr no debe fallar en silencio (bloque viejo sin reintento)');
  });

  // 2026-12-12 foto iPhone: la etiqueta de «Pantalla protegida» usaba la
  // clase .switch de la pastilla (52px) y el texto se solapaba en móvil.
  test(`panel ${name}: sin colisión .switch que aplaste textos en móvil`, () => {
    assert.ok(html.includes('.switch-row{display:flex'), 'fila interruptor a ancho completo');
    assert.ok(!html.includes('.switch{display:flex'), '.switch es solo la pastilla de 52px');
    assert.ok(!/<label class="switch"><input[^>]*id="keepAwakeToggle"/.test(html),
      'keepAwakeToggle no debe usar la clase pastilla .switch');
    assert.ok(html.includes('@media (max-width:480px)'), 'CSS defensivo móvil');
    assert.ok(html.includes('id="museState"'), 'línea de estado Muse controlador');
  });
}

// 2026-12-12: la página pública gana escáner QR propio (regla un botón):
// botón grande arriba, cámara trasera, BarcodeDetector con fallback jsQR,
// navegación directa a la URL del panel y fallback honesto sin cámara.
test('página pública: escáner QR de un botón con fallback honesto', () => {
  const html = fs.readFileSync(panels[1], 'utf8');
  assert.ok(html.includes('📷 Escanear el QR de mi PC'), 'botón grande visible');
  assert.ok(html.includes("facingMode:{ideal:'environment'}"), 'cámara trasera');
  assert.ok(html.includes('BarcodeDetector'), 'detector nativo si existe');
  assert.ok(html.includes('jsqr@1.4.0/dist/jsQR.js'), 'fallback jsQR por CDN');
  assert.ok(html.includes('location.href=url.href'), 'navega directo al panel');
  assert.ok(html.includes('Tu navegador no dejó abrir la cámara: abre la app Cámara y apunta al QR'),
    'fallback honesto si no hay cámara');
  assert.ok(html.includes('id="btnScanClose"'), 'botón cerrar escáner');
});
