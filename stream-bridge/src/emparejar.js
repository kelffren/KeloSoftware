'use strict';
// Emparejamiento persistente + código de rescate de 2 dígitos (2026-12-13,
// orden del fundador). Los tokens de cada iPhone se guardan HASHEADOS en la
// carpeta de datos del puente (la que el autoactualizador nunca toca):
// sobreviven reinicio, cierre del servidor y actualización. Si el token ya
// no vale (PC nueva, datos borrados), la PC muestra 2 números grandes y el
// iPhone los escribe: caducan a los 2 minutos, máximo 5 intentos y el
// código se regenera solo (100 combinaciones no quedan abiertas).
const fs = require('node:fs');
const crypto = require('node:crypto');

const hash = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');

class Emparejados {
  constructor(file) {
    this.file = file;
    this.lista = [];
    try { this.lista = JSON.parse(fs.readFileSync(file, 'utf8')).lista || []; } catch {}
  }
  guardar() {
    try { fs.writeFileSync(this.file, JSON.stringify({ lista: this.lista }, null, 1), { mode: 0o600 }); } catch {}
  }
  emitir({ nombre = 'Dispositivo', metodo = 'QR' } = {}) {
    const token = crypto.randomBytes(24).toString('hex');
    const ahora = Date.now();
    this.lista.push({ hash: hash(token), nombre, metodo, creado: ahora, ultimoVisto: ahora });
    if (this.lista.length > 20) this.lista = this.lista.slice(-20);
    this.guardar();
    return token;
  }
  vale(token) {
    if (!token) return false;
    const h = Buffer.from(hash(token));
    const e = this.lista.find((x) => {
      const b = Buffer.from(x.hash || '');
      return b.length === h.length && crypto.timingSafeEqual(b, h);
    });
    if (!e) return false;
    const ahora = Date.now();
    if (ahora - (e.ultimoVisto || 0) > 30_000) { e.ultimoVisto = ahora; this.guardar(); }
    else e.ultimoVisto = ahora;
    return true;
  }
  // Vista pública para la sección «Dispositivos» (nunca el hash completo).
  listar() {
    const ahora = Date.now();
    return this.lista.map((e) => ({
      id: (e.hash || '').slice(0, 10), nombre: e.nombre || 'Dispositivo',
      metodo: e.metodo || 'QR', creado: e.creado, ultimoVisto: e.ultimoVisto,
      conectadoAhora: ahora - (e.ultimoVisto || 0) < 45_000,
    })).sort((a, b) => (b.ultimoVisto || 0) - (a.ultimoVisto || 0));
  }
  olvidar(id) {
    const antes = this.lista.length;
    this.lista = this.lista.filter((e) => !(e.hash || '').startsWith(String(id || '')));
    if (this.lista.length !== antes) this.guardar();
    return this.lista.length !== antes;
  }
  renombrar(id, nombre) {
    const e = this.lista.find((x) => (x.hash || '').startsWith(String(id || '')));
    if (!e || !String(nombre || '').trim()) return false;
    e.nombre = String(nombre).trim().slice(0, 40); this.guardar(); return true;
  }
}

class Rescate {
  constructor({ ttlMs = 120_000, maxIntentos = 5, ahora = () => Date.now() } = {}) {
    this.ttlMs = ttlMs; this.maxIntentos = maxIntentos; this.ahora = ahora;
    this.rotar();
  }
  rotar() {
    this.codigo = String(crypto.randomInt(0, 100)).padStart(2, '0');
    this.expira = this.ahora() + this.ttlMs;
    this.intentos = 0;
  }
  vigente() { // lo que muestra la PC (solo loopback lo recibe)
    if (this.ahora() >= this.expira) this.rotar();
    return { codigo: this.codigo, expiraEnSeg: Math.max(0, Math.round((this.expira - this.ahora()) / 1000)) };
  }
  intentar(codigo) {
    if (this.ahora() >= this.expira) { this.rotar(); return { ok: false, error: 'Ese código ya caducó: mira el nuevo en tu PC.' }; }
    if (String(codigo || '').padStart(2, '0') === this.codigo) { this.rotar(); return { ok: true }; }
    this.intentos += 1;
    if (this.intentos >= this.maxIntentos) {
      this.rotar();
      return { ok: false, bloqueado: true, error: 'Demasiados intentos: tu PC ya muestra un código nuevo.' };
    }
    return { ok: false, error: 'Esos números no son. Quedan ' + (this.maxIntentos - this.intentos) + ' intentos.' };
  }
}

// Nombre legible desde el navegador: «iPhone · Safari», «PC Windows · Chrome»…
function nombreDispositivo(ua = '') {
  const tipo = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad'
    : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'PC Windows'
    : /Macintosh/.test(ua) ? 'Mac' : 'Dispositivo';
  const nav = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome'
    : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '';
  return nav ? tipo + ' · ' + nav : tipo;
}

module.exports = { Emparejados, Rescate, nombreDispositivo };
