'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { liveMasterArgs, feederVideoArgs, feederAudioArgs, feederSilenceArgs,
  phoneMasterArgs, destArgs, joinRtmp, redact, decryptKey, PROFILES, frameBytes } = require('./lib');
const { prepararOverlay, filtroOverlay, buscarFuente } = require('./overlay');
const { LiveQueue } = require('./queue');

// Una emisora = 1 codificador persistente (MPEG-TS por pipe) + 1 ffmpeg
// -c copy por destino + alimentadores que decodifican cada video.
// Cola viva: los videos suenan en bolsa aleatoria sin repetición y se puede
// meter uno nuevo en caliente («ahora» / «siguiente» / «cola») sin reiniciar
// codificador ni destinos. Si un destino cae, reintenta solo con backoff.
class Station {
  constructor(cfg, ctx) {
    this.cfg = cfg;           // {id,name,profile,loop,shuffle,maxMinutes,videoIds,destinationIds}
    this.ctx = ctx;           // {dataDir, secret, getDestination, getVideo, rng?, destArgsFor?}
    this.state = 'detenida';  // detenida|en-vivo|error
    this.startedAt = null;
    this.bitrate = null;
    this.logs = [];
    this.dests = new Map();
    this.master = null;       // codificador persistente
    this.feederV = null; this.feederA = null;
    this.queue = null;
    this.currentSince = null;
    this.feedErrors = 0;
    this.maxTimer = null;
    this.overlayInfo = null;   // capa de pantalla: a qué apunta el QR ahora
    this.currentOffset = 0;    // segundos ya sonados al (re)arrancar el alimentador
  }
  log(line) {
    const keys = [...this.dests.values()].map((d) => d.plainKey).filter(Boolean);
    this.logs.push(redact(line, keys).slice(0, 300));
    if (this.logs.length > 80) this.logs.shift();
  }
  videoFile(id) {
    const v = this.ctx.getVideo(id);
    if (!v) throw new Error('video no encontrado en el servidor');
    const f = path.join(this.ctx.dataDir, 'videos', v.file);
    if (!fs.existsSync(f)) throw new Error('falta un archivo de video en el servidor');
    return { v, f };
  }
  start() {
    if (this.state === 'en-vivo') return;
    const phone = this.cfg.source === 'telefono';
    if (!phone) {
      if (!this.cfg.videoIds?.length) throw new Error('la emisora no tiene videos');
      this.cfg.videoIds.forEach((id) => this.videoFile(id));
      // Prioridad de estreno 🔥: la fecha de cada video fija su peso en la
      // bolsa (×3 <72 h, ×2 días 4-7, ×1 después/sin fecha). Ver queue.js.
      const fechas = {};
      for (const id of this.cfg.videoIds) {
        const f = this.ctx.getVideo(id)?.fecha;
        if (f) fechas[id] = f;
      }
      this.queue = new LiveQueue(this.cfg.videoIds, {
        loop: this.cfg.loop !== false, shuffle: this.cfg.shuffle !== false, rng: this.ctx.rng, fechas,
      });
    }
    const args = phone ? phoneMasterArgs(this.cfg.profile) : liveMasterArgs(this.cfg.profile);
    // stdio: 0=video crudo (o teléfono), 1=TS a destinos, 3=audio crudo.
    this.master = spawn('ffmpeg', args, { stdio: ['pipe', 'pipe', 'pipe', 'pipe'] });
    this.master.stdin.on('error', () => {});
    this.master.stdio[3].on('error', () => {});
    this.state = 'en-vivo';
    this.startedAt = Date.now();
    this.feedErrors = 0;
    this.log(`emisora «${this.cfg.name}» en vivo (${this.cfg.profile}${this.cfg.loop ? ', bucle' : ''})`);
    this.master.stdout.on('data', (chunk) => {
      for (const d of this.dests.values()) {
        if (d.proc && d.proc.stdin.writable) {
          if (d.proc.stdin.writableLength > 8 * 1024 * 1024) { this.log(`destino ${d.name}: demasiado lento, reiniciando`); d.proc.kill('SIGKILL'); }
          else d.proc.stdin.write(chunk);
        }
      }
    });
    this.master.stderr.on('data', (b) => {
      const s = b.toString();
      const m = s.match(/bitrate=\s*([\d.]+)kbits\/s/);
      if (m) this.bitrate = Math.round(Number(m[1]));
      if (/error|invalid|failed/i.test(s)) this.log('codificador: ' + s.trim().split('\n').pop());
    });
    const master = this.master;
    master.on('exit', (code) => {
      if (this.state === 'en-vivo' && this.master === master) {
        this.log(`codificador terminó (código ${code})`);
        this.stop();
      }
    });
    for (const id of this.cfg.destinationIds) this.startDest(id);
    if (!phone) this.playCurrent(this.queue.start());
    if (this.cfg.maxMinutes > 0) {
      this.maxTimer = setTimeout(() => { this.log('duración máxima alcanzada, deteniendo'); this.stop(); }, this.cfg.maxMinutes * 60000);
    }
  }
  // Arranca los alimentadores del video id sobre el codificador vivo.
  // Capa de pantalla para este episodio, o null si está apagada o algo
  // falla (se registra y se emite sin capa: nunca tumba la emisora).
  _specOverlay(v) {
    const capaApagada = this.cfg.overlay === false || this.ctx.overlayEnabled?.() === false;
    let audiencia = null;
    try { audiencia = this.ctx.audienciaSpec?.() || null; } catch { audiencia = null; }
    if (capaApagada && !audiencia) {
      this.overlayInfo = { enabled: false }; return null;
    }
    try {
      const videos = this.cfg.videoIds.map((x) => this.ctx.getVideo(x)).filter(Boolean);
      const spec = prepararOverlay({ dataDir: this.ctx.dataDir, videos, actual: v });
      spec.audiencia = audiencia;
      spec.soloAudiencia = capaApagada;
      const perfil = PROFILES[this.cfg.profile] || PROFILES.horizontal720;
      spec.filtro = filtroOverlay(perfil, spec, buscarFuente());
      this.overlayInfo = { enabled: true, url: spec.url, tipo: spec.tipo,
        etiqueta: spec.etiqueta, titulo: spec.banner.titulo, estreno: spec.banner.estreno };
      return spec;
    } catch (e) {
      this.log(`capa de pantalla falló, emito sin ella: ${e.message}`);
      this.overlayInfo = { enabled: true, error: e.message };
      return null;
    }
  }
  // Reaplica la capa (interruptor del panel o enlace YouTube recién llegado)
  // reanudando el episodio donde iba, sin tocar codificador ni destinos.
  refreshOverlay(opts = {}) {
    if (this.state !== 'en-vivo' || !this.queue?.current) return;
    const id = this.queue.current;
    const offset = this.currentOffset + (Date.now() - this.currentSince) / 1000;
    const oldV = this.feederV, oldA = this.feederA;
    this.feederV = null; this.feederA = null;
    if (oldV) try { oldV.kill('SIGKILL'); } catch {}
    if (oldA) try { oldA.kill('SIGKILL'); } catch {}
    this.playCurrent(id, offset, opts);
  }
  playCurrent(id, offsetSec = 0, { sinOverlay = false, audioExtra = null } = {}) {
    if (!id) { this.log('fin de la cola'); this.stop(); return; }
    const { v, f } = this.videoFile(id);
    this.currentSince = Date.now();
    this.currentOffset = offsetSec;
    const spec = sinOverlay ? null : this._specOverlay(v);
    if (sinOverlay) this.overlayInfo = { enabled: true, error: 'sin capa en este episodio' };
    const fv = spawn('ffmpeg', feederVideoArgs(f, this.cfg.profile, spec, offsetSec), { stdio: ['ignore', 'pipe', 'pipe'] });
    const fa = spawn('ffmpeg', feederAudioArgs(f, offsetSec, audioExtra), { stdio: ['ignore', 'pipe', 'pipe'] });
    this.feederV = fv; this.feederA = fa;
    this._pipe(fv.stdout, () => this.master?.stdin,
      { unit: frameBytes(this.cfg.profile), vigente: () => this.feederV === fv });
    this._pipe(fa.stdout, () => this.master?.stdio[3],
      { unit: 4, vigente: () => this.feederA === fa });
    fv.stderr.on('data', () => {}); fa.stderr.on('data', () => {});
    const t0 = Date.now();
    fa.on('exit', () => {
      // Sin pista de audio (o murió al instante): silencio para no desfasar.
      if (this.state === 'en-vivo' && this.feederA === fa && this.feederV === fv && Date.now() - t0 < 1500) {
        const fsil = spawn('ffmpeg', feederSilenceArgs(), { stdio: ['ignore', 'pipe', 'ignore'] });
        this.feederA = fsil;
        this._pipe(fsil.stdout, () => this.master?.stdio[3],
          { unit: 4, vigente: () => this.feederA === fsil });
      }
    });
    fv.on('exit', (code) => {
      if (this.state !== 'en-vivo' || this.feederV !== fv) return; // corte «ahora» o parada
      if (this.feederA) { try { this.feederA.kill('SIGKILL'); } catch {} this.feederA = null; }
      if (code !== 0 && Date.now() - t0 < 1500 && spec && !sinOverlay) {
        // El alimentador con capa murió al instante: mismo episodio sin capa.
        this.log(`capa de pantalla no arrancó en «${v.name}», sigo sin ella`);
        this.playCurrent(id, offsetSec, { sinOverlay: true });
        return;
      }
      if (code !== 0 && Date.now() - t0 < 1500) {
        this.feedErrors += 1;
        this.log(`video «${v.name}» no se pudo reproducir, salto al siguiente`);
        if (this.feedErrors >= Math.max(3, this.queue.library.length)) { this.log('demasiados videos ilegibles, deteniendo'); this.stop(); return; }
      } else this.feedErrors = 0;
      this.playCurrent(this.queue.advance());
    });
    this.log(`ahora: ${v.name}`);
  }
  // Pipe alineado a unidad completa (frame yuv420p en video, 4 bytes
  // s16le estéreo en audio): el maestro lee tamaño fijo sin framing, así
  // que un parcial suyo desplaza TODOS los frames siguientes para siempre
  // (mosaico verde/amarillo del 2026-12-13: refreshOverlay/addVideo matan
  // el alimentador a mitad de frame). Aquí solo salen unidades completas;
  // el parcial queda en este cierre y se descarta al cambiar de
  // alimentador, y un alimentador que ya no es el vigente no escribe ni
  // un byte más (sus datos tardíos no se entrelazan con el nuevo).
  _pipe(src, dstOf, { unit = 1, vigente = () => true } = {}) {
    let partes = [], bytes = 0;
    src.on('data', (c) => {
      if (!vigente()) return;
      partes.push(c); bytes += c.length;
      if (bytes < unit) return;
      const buf = partes.length === 1 ? partes[0] : Buffer.concat(partes, bytes);
      const entero = bytes - (bytes % unit);
      const resto = buf.subarray(entero);
      partes = resto.length ? [Buffer.from(resto)] : [];
      bytes = resto.length;
      const dst = dstOf();
      if (!dst?.writable || !vigente()) return;
      if (!dst.write(buf.subarray(0, entero)) || dst.writableLength > 16 * 1024 * 1024) {
        src.pause(); dst.once('drain', () => src.resume());
      }
    });
  }
  // Meter un video con el directo corriendo (o en la biblioteca si está
  // detenida). mode: 'ahora' | 'siguiente' | 'cola'. No reinicia destinos.
  addVideo(videoId, mode = 'cola') {
    const { v } = this.videoFile(videoId);
    if (!['ahora', 'siguiente', 'cola'].includes(mode)) throw new Error('modo no válido: ahora, siguiente o cola');
    if (!this.cfg.videoIds.includes(videoId)) this.cfg.videoIds.push(videoId);
    if (this.state !== 'en-vivo' || !this.queue) {
      this.log(`video añadido a la emisora: ${v.name}`);
      return { mode, live: false };
    }
    const playNow = this.queue.add(videoId, mode, v.fecha);
    if (playNow) {
      const oldV = this.feederV, oldA = this.feederA;
      this.feederV = null; this.feederA = null; // su exit ya no avanza la cola
      if (oldV) try { oldV.kill('SIGKILL'); } catch {}
      if (oldA) try { oldA.kill('SIGKILL'); } catch {}
      this.playCurrent(playNow);
      this.log(`metido AHORA: ${v.name} (corte limpio, directo intacto)`);
    } else if (mode === 'siguiente') this.log(`metido de SIGUIENTE: ${v.name}`);
    else this.log(`metido en la COLA: ${v.name}`);
    return { mode, live: true, queue: this.queueStatus() };
  }
  queueStatus() {
    if (!this.queue) return null;
    const name = (id) => (id ? (this.ctx.getVideo(id)?.name || id) : null);
    const p = this.queue.peek();
    return {
      current: p.current ? { id: p.current, name: name(p.current), peso: p.pesos[p.current] || 1,
        sinceSec: this.currentSince ? Math.floor((Date.now() - this.currentSince) / 1000) : 0 } : null,
      next: p.next ? { id: p.next, name: name(p.next), peso: p.pesos[p.next] || 1 } : null,
      queue: p.queue.map((id) => ({ id, name: name(id), peso: p.pesos[id] || 1 })),
      libraryCount: p.library.length,
    };
  }
  startDest(destId) {
    const dest = this.ctx.getDestination(destId);
    if (!dest) return;
    let d = this.dests.get(destId);
    if (!d) { d = { name: dest.name, state: 'detenido', proc: null, restarts: 0, connectedAt: null, enabled: true, plainKey: null, timer: null }; this.dests.set(destId, d); }
    d.enabled = true;
    if (d.proc || this.state !== 'en-vivo') return;
    d.plainKey = decryptKey(dest.keyEnc, this.ctx.secret);
    const url = joinRtmp(dest.url, d.plainKey);
    d.state = 'conectando';
    const wire = this.cfg.source === 'telefono' ? 'mpegts' : 'flv';
    const args = this.ctx.destArgsFor ? this.ctx.destArgsFor(dest, url, wire) : destArgs(url, wire);
    const proc = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
    d.proc = proc;
    proc.stdin.on('error', () => {});
    proc.stderr.on('data', (b) => this.log(`${dest.name}: ${b.toString().trim().split('\n').pop()}`));
    const okTimer = setTimeout(() => { if (d.proc === proc) { d.state = 'conectado'; d.connectedAt = Date.now(); this.log(`${dest.name}: conectado`); } }, 3000);
    proc.on('exit', (code) => {
      clearTimeout(okTimer);
      if (d.proc === proc) d.proc = null;
      if (!d.enabled || this.state !== 'en-vivo') { d.state = 'detenido'; return; }
      d.state = 'reintentando';
      d.restarts += 1;
      const wait = Math.min(30000, 2000 * 2 ** Math.min(d.restarts - 1, 4));
      this.log(`${dest.name}: cayó (código ${code}), reintento en ${wait / 1000}s`);
      d.timer = setTimeout(() => this.startDest(destId), wait);
    });
  }
  feedPhone(chunk) { if (this.master?.stdin?.writable) this.master.stdin.write(chunk); }
  stopDest(destId) {
    const d = this.dests.get(destId);
    if (!d) return;
    d.enabled = false;
    if (d.timer) clearTimeout(d.timer);
    if (d.proc) d.proc.kill('SIGTERM');
    d.state = 'detenido';
    this.log(`${d.name}: detenido por el usuario`);
  }
  stop() {
    this.state = 'detenida';
    if (this.maxTimer) clearTimeout(this.maxTimer);
    for (const id of [...this.dests.keys()]) this.stopDest(id);
    for (const f of [this.feederV, this.feederA]) if (f) try { f.kill('SIGKILL'); } catch {}
    this.feederV = this.feederA = null;
    if (this.master) { try { this.master.stdin.end(); this.master.stdio[3].end(); } catch {} this.master.kill('SIGTERM'); this.master = null; }
    this.bitrate = null;
    this.log(`emisora «${this.cfg.name}» detenida`);
  }
  status() {
    return {
      id: this.cfg.id, state: this.state,
      uptimeSec: this.startedAt && this.state === 'en-vivo' ? Math.floor((Date.now() - this.startedAt) / 1000) : 0,
      bitrateKbps: this.bitrate,
      queue: this.state === 'en-vivo' ? this.queueStatus() : null,
      overlay: this.overlayInfo,
      destinations: [...this.dests.entries()].map(([id, d]) => ({
        id, name: d.name, state: d.state, restarts: d.restarts, pid: d.proc?.pid || null,
        uptimeSec: d.connectedAt && d.state === 'conectado' ? Math.floor((Date.now() - d.connectedAt) / 1000) : 0,
      })),
      logs: this.logs.slice(-30),
    };
  }
}
module.exports = { Station };
