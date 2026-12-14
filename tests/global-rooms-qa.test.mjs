import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { qualityLevel } from '../site/academy/rooms/mesh-transport.mjs';
import { sanitizeControl } from '../site/academy/rooms/rooms-layout.mjs';

test('qualityLevel: buena / regular / mala según RTT y pérdida', () => {
  assert.equal(qualityLevel(null), 'good');
  assert.equal(qualityLevel(0.08, 0), 'good');
  assert.equal(qualityLevel(0.4, 0), 'fair');
  assert.equal(qualityLevel(0.1, 0.05), 'fair');
  assert.equal(qualityLevel(0.9, 0), 'bad');
  assert.equal(qualityLevel(0.1, 0.2), 'bad');
});

test('control «mano levantada» se valida y solo acepta booleano true', () => {
  assert.deepEqual(sanitizeControl({ type: 'hand', up: true }), { type: 'hand', up: true });
  assert.deepEqual(sanitizeControl({ type: 'hand', up: 'yes' }), { type: 'hand', up: false });
});

test('UI de sala: errores claros, confirmación al salir, atajos y compartir sin cámara', () => {
  const ui = readFileSync(new URL('../site/academy/rooms/rooms-ui.mjs', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../site/academy/rooms/index.html', import.meta.url), 'utf8');
  assert.match(ui, /está llena \(máximo 6 personas\)/);
  assert.match(ui, /no existe o ya caducó/);
  assert.match(ui, /¿Salir\? Toca otra vez/);
  assert.match(ui, /beforeunload/);
  assert.match(ui, /a: toggleMic, v: toggleCam/);
  assert.doesNotMatch(ui, /replaceTrack && S\.hasVideo/);
  assert.match(html, /data-testid="room-error"/);
});

test('mesh: reserva líneas de audio/video sin cámara para compartir pantalla', () => {
  const src = readFileSync(new URL('../site/academy/rooms/mesh-transport.mjs', import.meta.url), 'utf8');
  assert.match(src, /addTransceiver\(kind/);
  assert.match(src, /_claimTransceivers\(p\)/);
});
