'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/lib');

test('presets: YouTube/Facebook/Kick conocidos y habilitados (sincronizado con OVH)', () => {
  assert.equal(L.PRESETS.youtube.url, 'rtmp://a.rtmp.youtube.com/live2');
  assert.match(L.PRESETS.facebook.url, /^rtmps:\/\/live-api-s\.facebook\.com/);
  assert.equal(L.PRESETS.kick.enabled, true);
  assert.match(L.PRESETS.kick.url, /^rtmps:\/\/.+\.global-contribute\.live-video\.net:443\/app$/);
  assert.equal(Object.keys(L.PRESETS).at(-1), 'kick');
});
test('cifrado de clave ida y vuelta, sin texto plano', () => {
  const enc = L.encryptKey('clave-secreta-1234', 'secreto-de-prueba-largo');
  assert.ok(!enc.includes('clave-secreta'));
  assert.equal(L.decryptKey(enc, 'secreto-de-prueba-largo'), 'clave-secreta-1234');
  assert.throws(() => L.decryptKey(enc, 'otro-secreto-distinto!!'));
});
test('redacción: claves y URLs RTMP nunca salen en logs', () => {
  const s = L.redact('fallo rtmp://a.rtmp.youtube.com/live2/abcd-1234-secreta fin', ['abcd-1234-secreta']);
  assert.ok(!s.includes('secreta'));
  assert.equal(L.last4('abcd1234'), '••••1234');
});
test('auth timing-safe', () => {
  assert.ok(L.timingSafeEqualStr('token-largo', 'token-largo'));
  assert.ok(!L.timingSafeEqualStr('token-largo', 'token-corto'));
  assert.ok(!L.timingSafeEqualStr('', 'token-largo'));
});
test('validación destino: esquema, kick, IPs privadas', async () => {
  assert.equal(await L.validateDestination({ platform: 'youtube' }), 'rtmp://a.rtmp.youtube.com/live2');
  assert.match(await L.validateDestination({ platform: 'kick' }), /global-contribute\.live-video\.net/);
  await assert.rejects(L.validateDestination({ platform: 'otro', url: 'http://ejemplo.com/live' }), /rtmp/);
  await assert.rejects(L.validateDestination({ platform: 'otro', url: 'rtmp://127.0.0.1/live' }), /privada/);
  await assert.rejects(L.validateDestination({ platform: 'otro', url: 'rtmp://192.168.1.5/live' }), /privada/);
  await assert.rejects(L.validateDestination({ platform: 'tiktok', url: '' }), /falta la URL/);
  assert.equal(await L.validateDestination({ platform: 'otro', url: 'rtmp://127.0.0.1:1935/live' }, { allowLocal: true }), 'rtmp://127.0.0.1:1935/live');
});
test('args maestro: pad sin deformar, keyframe 2s, bucle', () => {
  const a = L.masterArgs({ files: ['/v/a.mp4'], loop: true, profile: 'vertical' }).join(' ');
  assert.match(a, /-stream_loop -1/);
  assert.match(a, /scale=1080:1920:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=1080:1920/);
  assert.match(a, /-g 60/);
  assert.match(a, /libx264/);
});
test('args destino: copia sin recodificar', () => {
  const a = L.destArgs('rtmp://a.rtmp.youtube.com/live2/CLAVE').join(' ');
  assert.match(a, /-c copy -f flv rtmp:/);
});
test('medidor de fuerza: veredicto honesto', () => {
  const v = L.capacityVerdict({ speedX: 2.1, profile: 'horizontal', uploadMbps: 20 });
  assert.equal(v.maxDestinations, 3); // 20*0.8/4.66
  assert.match(v.message, /3 sitios/);
  const justo = L.capacityVerdict({ speedX: 0.8, profile: 'horizontal', uploadMbps: 20 });
  assert.equal(justo.recommendedProfile, 'horizontal720');
  const sinSubida = L.capacityVerdict({ speedX: 2, profile: 'vertical', uploadMbps: 0 });
  assert.equal(sinSubida.maxDestinations, null);
});

test('un botón: emisora recordada manda, si no la primera lista', () => {
  const st = (id, v, d) => ({ id, source: 'video', videoIds: v, destinationIds: d });
  const db = { quickStationId: 'b', stations: [st('a', ['v'], ['d']), st('b', ['v'], ['d'])] };
  assert.equal(L.chooseQuickStation(db).id, 'b');
  db.quickStationId = 'x';
  assert.equal(L.chooseQuickStation(db).id, 'a');
  assert.equal(L.chooseQuickStation({ stations: [st('a', [], ['d'])] }), null);
  assert.equal(L.chooseQuickStation({ stations: [{ id: 't', source: 'telefono', videoIds: ['v'], destinationIds: ['d'] }] }), null);
});
test('QR: la URL de emparejamiento lleva dirección y código', () => {
  assert.equal(L.pairUrl('192.168.1.20', 8787, '123456'), 'http://192.168.1.20:8787/?pair=123456');
});
test('claves guiadas: cada plataforma abre su página de clave', () => {
  for (const k of ['youtube', 'facebook', 'tiktok', 'instagram'])
    assert.match(L.PRESETS[k].keyPage, /^https:\/\//);
});
test('anti-cortes Kick: perfil 720p30 3000k CBR, bufsize=bitrate, AAC 48 kHz', () => {
  const p = L.PROFILES.horizontal720;
  assert.deepEqual(
    { w: p.w, h: p.h, fps: p.fps, vBitrate: p.vBitrate, aBitrate: p.aBitrate },
    { w: 1280, h: 720, fps: 30, vBitrate: '3000k', aBitrate: '128k' });
  const live = L.liveMasterArgs('horizontal720').join(' ');
  assert.match(live, /-b:v 3000k -maxrate 3000k -bufsize 3000k/);
  assert.match(live, /-g 60/);
  assert.match(live, /-c:a aac -b:a 128k -ar 48000/);
  // La entrada interna s16le sigue a 44100 (alimentadores intactos).
  assert.match(live, /-f s16le -ar 44100/);
  const master = L.masterArgs({ files: ['/v/a.mp4'], loop: true, profile: 'horizontal720' }).join(' ');
  assert.match(master, /-bufsize 3000k/);
  assert.match(master, /-c:a aac -b:a 128k -ar 48000/);
  const phone = L.phoneMasterArgs('horizontal720').join(' ');
  assert.match(phone, /-bufsize 3000k/);
  assert.match(phone, /-ar 48000/);
});
