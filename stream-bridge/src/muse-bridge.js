'use strict';
// Muse controlador: el puente consulta un manifiesto fijo en el repo del
// fundador y Muse publica ahí los envíos. Sin túneles, sin cuentas nuevas,
// sin secretos compartidos: solo HTTPS saliente desde la PC.
// Formato: {"version":1,"items":[
//   {"id":"único","tipo":"video","nombre":"...","url":"https://...",
//    "sha256":"...","modo":"bolsa|siguiente|ahora"},
//   {"id":"único","tipo":"comando","accion":"iniciar|detener"},
//   {"id":"único","tipo":"comando","accion":"calidad","valor":"horizontal720"},
//   {"id":"único","tipo":"audiencia","accion":"activar|desactivar|reto_ahora|votacion_ahora|anunciar|meta",
//    "duracion_min":60,"texto":"...","meta":{"tipo":"seguidores","objetivo":100}},
//   {"id":"único","tipo":"actualizar","objetivo":"<id del envío de video>",
//    "titulo":"...","youtube":"https://youtu.be/...","fecha":"<ISO>"}]
// Los videos pueden llevar "fecha" (peso 🔥), "titulo" y "youtube" (capa de
// pantalla). "actualizar" completa esos datos cuando YouTube ya lo publicó,
// sin duplicar el video en la bolsa.}
// Idempotente por id: los vistos se persisten en la BD del puente y un id
// se ejecuta una sola vez aunque el manifiesto lo repita.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DEFAULT_MANIFEST_URL = 'https://kelffren.github.io/KeloSoftware/stream/cola-muse.json';
const DEFAULT_INTERVAL_MS = 60_000;
const DEFAULT_MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2 GiB por video

const permanent = (msg) => Object.assign(new Error(msg), { permanent: true });

// Calidades que Muse puede pedir por manifiesto (perfiles de lib.js).
const CALIDADES = ['horizontal', 'horizontal720', 'horizontal480', 'horizontal360', 'vertical', 'vertical720'];
// Modo Audiencia: Muse interactúa con la audiencia solo cuando el fundador
// se lo manda (un comando) y el puente lo ejecuta idempotente por id.
const ACCIONES_AUDIENCIA = ['activar', 'desactivar', 'reto_ahora', 'votacion_ahora', 'anunciar', 'meta'];

// Modo del manifiesto -> modo de la cola viva v3 (queue.js/engine.js).
function mapModo(modo) {
  return { bolsa: 'cola', siguiente: 'siguiente', ahora: 'ahora' }[modo] || 'cola';
}

// Solo HTTPS. La excepción http+loopback existe únicamente para smoke/tests
// locales (el servidor la activa solo con STREAM_ALLOW_LOCAL=1).
function assertHttpsUrl(raw, { allowHttpLoopback = false } = {}) {
  let u;
  try { u = new URL(String(raw || '')); } catch { throw permanent(`dirección no válida: ${raw}`); }
  if (u.protocol === 'https:') return u;
  const loopback = ['127.0.0.1', 'localhost', '::1'].includes(u.hostname);
  if (allowHttpLoopback && u.protocol === 'http:' && loopback) return u;
  throw permanent(`solo se acepta HTTPS, no ${u.protocol}//${u.host}`);
}

function parseManifest(data) {
  const j = typeof data === 'string' ? JSON.parse(data) : data;
  if (!j || typeof j !== 'object') throw new Error('manifiesto no válido');
  if (j.version !== 1) throw new Error(`versión de manifiesto no soportada: ${j.version}`);
  if (!Array.isArray(j.items)) throw new Error('manifiesto sin lista de envíos');
  const items = [], invalid = [];
  for (const it of j.items) {
    if (!it || typeof it.id !== 'string' || !it.id.trim()) { invalid.push(it); continue; }
    if (it.tipo === 'video' && typeof it.url === 'string' && it.url) items.push(it);
    else if (it.tipo === 'comando' && ['iniciar', 'detener'].includes(it.accion)) items.push(it);
    else if (it.tipo === 'comando' && it.accion === 'calidad' && CALIDADES.includes(it.valor)) items.push(it);
    else if (it.tipo === 'actualizar' && typeof it.objetivo === 'string' && it.objetivo) items.push(it);
    else if (it.tipo === 'audiencia' && ACCIONES_AUDIENCIA.includes(it.accion)) items.push(it);
    else invalid.push(it);
  }
  return { items, invalid };
}

async function* bodyChunks(body) {
  if (!body) return;
  if (typeof body.getReader === 'function') {
    const reader = body.getReader();
    for (;;) { const { done, value } = await reader.read(); if (done) break; yield Buffer.from(value); }
    return;
  }
  for await (const chunk of body) yield Buffer.from(chunk);
}

class MuseBridge {
  constructor({
    manifestUrl = DEFAULT_MANIFEST_URL,
    intervalMs = DEFAULT_INTERVAL_MS,
    maxBytes = DEFAULT_MAX_BYTES,
    fetchFn = globalThis.fetch,
    tmpDir,
    seen = [],
    onSeen = () => {},        // (ids[]) persistir vistos
    onStatus = () => {},      // (status) persistir estado
    onVideo,                  // async (item, tmpPath, {size, sha256}) -> registra el video
    onCommand,                // async (item) -> iniciar/detener emisora rápida
    onUpdate = null,          // async (item) -> completa titulo/youtube/fecha de un video ya en bolsa
    onAudiencia = null,       // async (item) -> Modo Audiencia (activar/reto/votación/anuncio/meta)
    allowHttpLoopback = false,
    log = (line) => console.log(line),
    now = () => new Date(),
  } = {}) {
    if (!onVideo || !onCommand) throw new Error('MuseBridge necesita onVideo y onCommand');
    this.manifestUrl = manifestUrl;
    this.intervalMs = Math.max(250, Number(intervalMs) || DEFAULT_INTERVAL_MS);
    this.maxBytes = maxBytes;
    this.fetchFn = fetchFn;
    this.tmpDir = tmpDir;
    this.seen = new Set(seen);
    this.onSeen = onSeen; this.onStatus = onStatus;
    this.onVideo = onVideo; this.onCommand = onCommand; this.onUpdate = onUpdate; this.onAudiencia = onAudiencia;
    this.allowHttpLoopback = allowHttpLoopback;
    this.log = log; this.now = now;
    this.timer = null; this.polling = false;
    this.state = { enabled: true, manifestUrl, lastCheckAt: null, lastSent: null, lastError: null };
  }

  status() { return { ...this.state, seenCount: this.seen.size }; }

  _save() { this.onSeen([...this.seen]); this.onStatus(this.status()); }

  _fail(item, e) {
    const nombre = item?.nombre || item?.accion || item?.id || 'envío';
    const mensaje = e.message || String(e);
    this.state.lastError = { id: item?.id || null, mensaje, at: this.now().toISOString() };
    this.log(`Muse: no pude con «${nombre}»: ${mensaje}`);
    if (item?.id && e.permanent) this.seen.add(item.id); // no reintentar lo imposible
    this._save();
  }

  async _download(item) {
    const url = assertHttpsUrl(item.url, { allowHttpLoopback: this.allowHttpLoopback });
    const res = await this.fetchFn(url.href, { redirect: 'follow', headers: { 'User-Agent': 'KELO-Stream' } });
    if (!res || !res.ok) throw new Error(`descarga falló (HTTP ${res?.status || 'sin respuesta'})`);
    if (res.url) assertHttpsUrl(res.url, { allowHttpLoopback: this.allowHttpLoopback }); // sin bajar a http
    const declared = Number(res.headers?.get?.('content-length') || 0);
    if (declared > this.maxBytes) throw permanent(`video demasiado grande (${Math.round(declared / 1048576)} MB, máx ${Math.round(this.maxBytes / 1048576)} MB)`);
    fs.mkdirSync(this.tmpDir, { recursive: true });
    const tmpPath = path.join(this.tmpDir, `${item.id.replace(/[^\w.-]/g, '_')}.part`);
    const hash = crypto.createHash('sha256');
    let size = 0;
    const ws = fs.createWriteStream(tmpPath);
    try {
      for await (const chunk of bodyChunks(res.body)) {
        size += chunk.length;
        if (size > this.maxBytes) throw permanent(`video demasiado grande (máx ${Math.round(this.maxBytes / 1048576)} MB)`);
        hash.update(chunk);
        if (!ws.write(chunk)) await new Promise((r) => ws.once('drain', r));
      }
      await new Promise((resolve, reject) => { ws.end(resolve); ws.on('error', reject); });
    } catch (e) {
      ws.destroy(); fs.rmSync(tmpPath, { force: true });
      throw e;
    }
    const sha256 = hash.digest('hex');
    if (item.sha256 && String(item.sha256).toLowerCase() !== sha256) {
      fs.rmSync(tmpPath, { force: true });
      throw permanent('el sha256 no cuadra: archivo rechazado, no se añadió');
    }
    return { tmpPath, size, sha256 };
  }

  async _process(item) {
    if (item.tipo === 'audiencia') {
      if (!this.onAudiencia) throw permanent('este puente aún no acepta Modo Audiencia');
      await this.onAudiencia(item);
      this.seen.add(item.id);
      this.state.lastSent = { id: item.id, tipo: 'audiencia', nombre: `audiencia ${item.accion}`, at: this.now().toISOString() };
      this.state.lastError = null;
      this.log(`Muse envió: audiencia ${item.accion} ✓`);
      this._save();
      return;
    }
    if (item.tipo === 'actualizar') {
      if (!this.onUpdate) throw permanent('este puente aún no acepta actualizaciones de datos');
      await this.onUpdate(item);
      this.seen.add(item.id);
      this.state.lastSent = { id: item.id, tipo: 'actualizar', nombre: item.titulo || item.objetivo, at: this.now().toISOString() };
      this.state.lastError = null;
      this.log(`Muse actualizó datos de: ${item.titulo || item.objetivo} ✓`);
      this._save();
      return;
    }
    if (item.tipo === 'comando') {
      await this.onCommand(item);
      this.seen.add(item.id);
      const detalle = item.accion === 'calidad' ? `calidad ${item.valor}` : item.accion;
      this.state.lastSent = { id: item.id, tipo: 'comando', nombre: `comando ${detalle}`, at: this.now().toISOString() };
      this.log(`Muse envió: comando ${detalle} ✓`);
      this._save();
      return;
    }
    const { tmpPath, size, sha256 } = await this._download(item);
    try {
      await this.onVideo(item, tmpPath, { size, sha256 });
    } catch (e) {
      fs.rmSync(tmpPath, { force: true }); // si el registro falló, no dejar restos
      throw e;
    }
    this.seen.add(item.id);
    this.state.lastSent = { id: item.id, tipo: 'video', nombre: item.nombre || item.id, modo: item.modo || 'bolsa', at: this.now().toISOString() };
    this.state.lastError = null;
    this.log(`Muse envió: ${item.nombre || item.id} ✓`);
    this._save();
  }

  async pollOnce() {
    if (this.polling) return { ok: false, skipped: true };
    this.polling = true;
    this.state.lastCheckAt = this.now().toISOString();
    try {
      const url = assertHttpsUrl(this.manifestUrl, { allowHttpLoopback: this.allowHttpLoopback });
      url.searchParams.set('t', String(Date.now())); // sin caché CDN (max-age=600 retrasaba órdenes hasta 10 min)
      const res = await this.fetchFn(url.href, { redirect: 'follow', headers: { 'User-Agent': 'KELO-Stream' } });
      if (!res || !res.ok) throw new Error(`manifiesto no disponible (HTTP ${res?.status || 'sin respuesta'})`);
      if (res.url) assertHttpsUrl(res.url, { allowHttpLoopback: this.allowHttpLoopback });
      const { items, invalid } = parseManifest(await res.text());
      for (const bad of invalid) this.log(`Muse: envío ignorado por formato no válido (${bad?.id || 'sin id'})`);
      let done = 0;
      for (const item of items) {
        if (this.seen.has(item.id)) continue; // idempotente: una sola vez
        try { await this._process(item); done += 1; }
        catch (e) { this._fail(item, e); }
      }
      this._save();
      return { ok: true, processed: done, total: items.length };
    } catch (e) {
      this.state.lastError = { id: null, mensaje: e.message || String(e), at: this.now().toISOString() };
      this.log(`Muse: no pude consultar los envíos: ${this.state.lastError.mensaje}`);
      this._save();
      return { ok: false, error: this.state.lastError.mensaje };
    } finally {
      this.polling = false;
    }
  }

  start() {
    if (this.timer) return this;
    this.log(`Muse controlador activo: consulto envíos cada ${Math.round(this.intervalMs / 1000)} s`);
    this.pollOnce().catch(() => {});
    this.timer = setInterval(() => this.pollOnce().catch(() => {}), this.intervalMs);
    this.timer.unref?.();
    return this;
  }

  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
}

module.exports = { MuseBridge, parseManifest, assertHttpsUrl, mapModo, CALIDADES, ACCIONES_AUDIENCIA, DEFAULT_MANIFEST_URL, DEFAULT_INTERVAL_MS, DEFAULT_MAX_BYTES };
