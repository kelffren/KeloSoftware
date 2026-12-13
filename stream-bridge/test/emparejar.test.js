'use strict';
// 2026-12-13 (fundador): emparejamiento persistente + rescate 2 dígitos.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { Emparejados, Rescate } = require('../src/emparejar');

test('token emparejado sobrevive reinicio (se guarda hasheado en DATA)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-emp-'));
  const file = path.join(dir, 'emparejados.json');
  const token = new Emparejados(file).emitir();
  assert.ok(!fs.readFileSync(file, 'utf8').includes(token), 'nunca el token en claro');
  assert.ok(new Emparejados(file).vale(token), 'tras reiniciar, el token viejo sigue valiendo');
  assert.ok(!new Emparejados(file).vale('token-falso'));
});

test('rescate 2 dígitos: acierta, caduca y bloquea tras 5 intentos', () => {
  let t = 1_000_000;
  const r = new Rescate({ ahora: () => t });
  assert.match(r.vigente().codigo, /^\d{2}$/);
  assert.equal(r.intentar(r.codigo).ok, true, 'acierta y entra');
  const viejo = r.codigo;
  t += 121_000; // caduca a los ~2 minutos
  assert.equal(r.intentar(viejo).ok, false, 'caducado no entra');
  const malo = r.codigo === '00' ? '01' : '00';
  for (let i = 0; i < 4; i++) assert.equal(r.intentar(malo).bloqueado, undefined);
  const quinto = r.intentar(malo);
  assert.equal(quinto.bloqueado, true, 'al 5º fallo bloquea y regenera');
});

test('servidor real: emparejar, reiniciar y el iPhone entra solo; rescate entra', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-srv-'));
  const env = { ...process.env, PORT: '0', STREAM_DATA_DIR: dir, STREAM_AUTOUPDATE: '0', STREAM_MUSE_BRIDGE: '0' };
  // Puerto libre fijo por test para poder reiniciar el mismo puente.
  env.PORT = String(18787 + Math.floor(Math.random() * 500));
  const base = `http://127.0.0.1:${env.PORT}`;
  const arranca = () => spawn(process.execPath, [path.join(__dirname, '..', 'src', 'server.js')], { env, stdio: 'ignore' });
  const espera = async () => { for (let i = 0; i < 50; i++) { try { if ((await fetch(base + '/health')).ok) return; } catch {} await new Promise((r) => setTimeout(r, 200)); } throw new Error('no arrancó'); };
  let srv = arranca(); await espera();
  try {
    const qr = await (await fetch(base + '/api/local-qr')).json();
    assert.match(qr.rescate.codigo, /^\d{2}$/, 'la PC muestra 2 números');
    const pair = await (await fetch(base + '/api/pair', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: qr.code }) })).json();
    assert.ok(pair.token);
    srv.kill(); await new Promise((r) => srv.on('exit', r));
    srv = arranca(); await espera(); // reinicio del puente / autoactualización
    const ok = await fetch(base + '/api/quick', { headers: { Authorization: 'Bearer ' + pair.token } });
    assert.equal(ok.status, 200, 'token viejo sigue valiendo tras reiniciar');
    const qr2 = await (await fetch(base + '/api/local-qr')).json();
    const rescate = await (await fetch(base + '/api/rescate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: qr2.rescate.codigo }) })).json();
    assert.ok(rescate.token, 'rescate de 2 dígitos empareja de nuevo');
    const mal = await fetch(base + '/api/rescate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: 'xx' }) });
    assert.equal(mal.status, 401);
  } finally { srv.kill(); }
});

test('registro de dispositivos: método guardado, persiste y olvidar revoca', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-disp-'));
  const file = path.join(dir, 'emparejados.json');
  const e = new Emparejados(file);
  const t1 = e.emitir({ nombre: 'iPhone · Safari', metodo: 'QR' });
  const t2 = e.emitir({ nombre: 'iPhone · Safari', metodo: '2 dígitos' });
  const tras = new Emparejados(file); // reinicio simulado
  const lista = tras.listar();
  assert.equal(lista.length, 2, 'el registro persiste tras reiniciar');
  assert.ok(lista.some((d) => d.metodo === 'QR') && lista.some((d) => d.metodo === '2 dígitos'),
    'cómo se conectó cada uno queda guardado');
  assert.ok(lista.every((d) => d.nombre === 'iPhone · Safari' && d.creado && d.ultimoVisto));
  const idQr = lista.find((d) => d.metodo === 'QR').id;
  assert.equal(tras.olvidar(idQr), true);
  assert.ok(!new Emparejados(file).vale(t1), 'olvidado: su token deja de valer');
  assert.ok(new Emparejados(file).vale(t2), 'el otro sigue entrando sin código');
  const { nombreDispositivo } = require('../src/emparejar');
  assert.equal(nombreDispositivo('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605 Version/17 Safari/604'), 'iPhone · Safari');
});
