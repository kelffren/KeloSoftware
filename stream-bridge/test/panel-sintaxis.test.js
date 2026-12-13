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

// 2026-12-13 rediseño Apple: tres estados inconfundibles. Causa raíz de
// «a veces no sale el QR»: al abrir el panel en la PC por su dirección de
// red, la tarjeta QR quedaba oculta en silencio (solo nacía en localhost).
test('tres estados: pública con banner, PC con QR explicado, emparejado a SALIR EN VIVO', () => {
  for (const file of panels) {
    const html = fs.readFileSync(file, 'utf8');
    assert.ok(html.includes('Estás en la página pública'), 'banner página pública');
    assert.ok(html.includes('Esto <b>NO es tu panel</b>'), 'banner inconfundible');
    assert.ok(html.includes("host.endsWith('github.io')"), 'detección copia pública');
    assert.ok(html.includes('estado-lan-pc'), 'PC por dirección de red detectada');
    assert.ok(html.includes('Ver el QR de mi iPhone'), 'botón a la vista del QR, nunca silencio');
    assert.ok(html.includes('Esperando tu iPhone…'), 'estado esperando en la PC');
    assert.ok(html.includes('iPhone conectado ✓'), 'estado conectado en la PC');
    assert.ok(html.includes('id="qrDatos"'), 'dirección + código visibles bajo el QR');
    assert.ok(html.includes('id="tabbar"'), 'barra inferior tipo iPhone');
    assert.ok(html.includes('id="estadoChip"'), 'chip de estado en cabecera');
    assert.ok(html.includes('details.acordeon'), 'secciones en acordeones iOS');
    assert.ok(html.includes("['localhost','127.0.0.1','::1','[::1]']"), 'QR también en ::1');
  }
  const pub = fs.readFileSync(panels[1], 'utf8');
  assert.ok(pub.includes('id="cardInstalar"'), 'instalador plegado, secundario');
  assert.ok(pub.includes('body.estado-publica #cardModos'), 'jerga IP/puerto fuera de la vista pública');
  const server = fs.readFileSync(path.join(__dirname, '..', 'src', 'server.js'), 'utf8');
  assert.ok(server.includes('pairedAt'), 'el puente avisa cuándo se emparejó el iPhone');
});
