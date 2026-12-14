// KELO Global Rooms (sala estilo videollamada): lógica pura + contrato de IDs/data-testid de la página.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gridFor, initials, formatDuration, pickActive, sanitizeControl, MAX_TILES } from '../site/academy/rooms/rooms-layout.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const html = read('site/academy/rooms/index.html');
const ui = read('site/academy/rooms/rooms-ui.mjs');

test('galería: la cuadrícula se adapta a 1, 2, 3-4, 5-9 y más participantes', () => {
  assert.deepEqual(gridFor(1), { cols: 1, rows: 1 });
  assert.deepEqual(gridFor(2, false), { cols: 2, rows: 1 });
  assert.deepEqual(gridFor(2, true), { cols: 1, rows: 2 });
  assert.deepEqual(gridFor(3), { cols: 2, rows: 2 });
  assert.deepEqual(gridFor(4), { cols: 2, rows: 2 });
  assert.deepEqual(gridFor(5, false), { cols: 3, rows: 2 });
  assert.deepEqual(gridFor(9), { cols: 3, rows: 3 });
  assert.deepEqual(gridFor(12, false), { cols: 4, rows: 3 });
  assert.deepEqual(gridFor(99), { cols: 4, rows: 4 });
  assert.equal(MAX_TILES, 16);
  for (let n = 1; n <= MAX_TILES; n++) for (const p of [true, false]) { const g = gridFor(n, p); assert.ok(g.cols * g.rows >= n, 'caben los ' + n); }
});

test('avatar: iniciales, nombre vacío y duración', () => {
  assert.equal(initials('Ana Pérez'), 'AP');
  assert.equal(initials('beto'), 'B');
  assert.equal(initials('  '), '?');
  assert.equal(initials('María del Carmen López'), 'ML');
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(65_000), '01:05');
  assert.equal(formatDuration(3_725_000), '1:02:05');
});

test('hablante activo: gana el más fuerte, histéresis y caída al par remoto', () => {
  let st = { id: 'me', since: 0, lastVoice: 0 };
  st = pickActive({ me: 0.01, peer: 0.2 }, st, 1000, { peers: ['peer'] });
  assert.equal(st.id, 'peer');
  const held = pickActive({ me: 0, peer: 0 }, st, 1500, { peers: ['peer'] });
  assert.equal(held.id, 'peer', 'se mantiene durante holdMs');
  st = pickActive({ me: 0.3, peer: 0.05 }, held, 1600, { peers: ['peer'] });
  assert.equal(st.id, 'me');
  const fall = pickActive({}, { id: 'me', since: 0, lastVoice: 0 }, 9000, { peers: ['peer'] });
  assert.equal(fall.id, 'peer', 'sin voz y pasado el hold, el par remoto va grande');
  assert.equal(pickActive({}, null, 5, {}).id, 'me');
});

test('mensajes de control del DataChannel: chat, estado y reacciones se normalizan; basura se rechaza', () => {
  assert.deepEqual(sanitizeControl({ type: 'chat', name: 'Ana', text: 'hola' }), { type: 'chat', name: 'Ana', text: 'hola' });
  assert.equal(sanitizeControl({ type: 'chat', text: '   ' }), null);
  assert.equal(sanitizeControl({ type: 'chat', text: 'x'.repeat(5000) }).text.length, 1000);
  const s = sanitizeControl({ type: 'state', name: 'B', mic: false, cam: true, share: 1, audioMode: 'translated' });
  assert.deepEqual(s, { type: 'state', name: 'B', mic: false, cam: true, share: true, audioMode: 'translated' });
  assert.equal(sanitizeControl({ type: 'state', audioMode: 'otro' }).audioMode, null);
  assert.equal(sanitizeControl({ type: 'react', emoji: '👍' }).emoji, '👍');
  assert.equal(sanitizeControl({ type: 'react', emoji: '<script>' }), null);
  assert.equal(sanitizeControl({ type: 'intervention', sourceText: 'hola' }), null, 'las intervenciones siguen su ruta propia');
  assert.equal(sanitizeControl(null), null);
});

test('la página conserva los IDs de la sala original y añade los de la interfaz tipo videollamada', () => {
  const legacy = ['state', 'tier', 'prog', 'progTxt', 'mode', 'listen', 'speak', 'interp', 'partial', 'final', 'save', 'rooms', 'roomState', 'hostBtn', 'roomCode', 'joinBtn', 'acceptBtn', 'remoteAudio', 'roomLog'];
  for (const id of legacy) assert.match(html, new RegExp('id="' + id + '"'), 'ID conservado: ' + id);
  for (const t of ['join-call', 'btn-mic', 'btn-cam', 'btn-people', 'btn-chat', 'btn-share', 'btn-react', 'btn-interp', 'btn-more', 'btn-leave', 'view-toggle', 'timer', 'room-name', 'captions', 'chat-input']) assert.match(html, new RegExp('data-testid="' + t + '"'), 'data-testid: ' + t);
  for (const label of ['Silenciar', 'Detener video', 'Participantes', 'Chat', 'Compartir', 'Reacciones', 'Intérprete', 'Más', 'Salir', 'Unirse']) assert.ok(html.includes(label), 'etiqueta: ' + label);
});

test('se conserva el motor local-voice, el DataChannel de intervenciones, las frases guardadas y el piloto', () => {
  assert.match(ui, /room-transport\.mjs/);
  assert.match(ui, /asr-whisper\.mjs/); assert.match(ui, /translation\.mjs/); assert.match(ui, /pipeline\.mjs/); assert.match(ui, /capture\.mjs/);
  assert.match(ui, /__keloSendIntervention/);
  assert.match(ui, /kelo-phrases/);
  assert.match(ui, /transport\.host|t\.host\(/); assert.match(ui, /\.join\(\$\('roomCode'\)/); assert.match(ui, /acceptAnswer/);
  const pilot = read('site/academy/rooms/pilot-config.mjs');
  assert.match(pilot, /export const PILOT/);
});

test('el motor de voz no se descarga al entrar: se importa de forma perezosa al usar el intérprete', () => {
  assert.ok(!/^import .*asr-whisper/m.test(ui), 'sin import estático del ASR');
  assert.match(ui, /await import\(\x27\.\.\/\.\.\/shared\/engines\/local-voice\/providers\/asr-whisper\.mjs\x27\)|import\(\x27\.\.\/\.\.\/shared\/engines\/local-voice\/providers\/asr-whisper\.mjs\x27\)/);
});

test('sin marca de terceros y sin texto de pares insertado como HTML', () => {
  assert.ok(!/zoom/i.test(html.replace(/zoom-1/g, '') + ui.replace(/zoom-1/g, '') + read('site/academy/rooms/rooms.css')), 'sin nombre/marca Zoom en la UI');
  assert.ok(!/innerHTML\s*=\s*[^;]*msg\.|innerHTML\s*=\s*[^;]*m\.text/.test(ui), 'los mensajes de pares usan textContent');
});
