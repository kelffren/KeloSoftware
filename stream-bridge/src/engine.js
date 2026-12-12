'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { masterArgs, phoneMasterArgs, destArgs, joinRtmp, redact, decryptKey } = require('./lib');

// Una emisora = 1 ffmpeg maestro (codifica una vez a MPEG-TS por pipe) +
// 1 ffmpeg -c copy por destino. Si un destino cae, reintenta solo con
// backoff sin tumbar a los demás ni al maestro.
class Station {
  constructor(cfg, ctx) {
    this.cfg = cfg;           // {id,name,profile,loop,maxMinutes,videoIds,destinationIds}
    this.ctx = ctx;           // {dataDir, secret, getDestination, getVideo}
    this.state = 'detenida';  // detenida|en-vivo|error
    this.startedAt = null;
    this.bitrate = null;
    this.logs = [];
    this.dests = new Map();   // destId -> {state,proc,restarts,connectedAt,enabled,backoffTimer}
    this.master = null;
    this.maxTimer = null;
  }
  log(line) {
    const keys = [...this.dests.values()].map((d) => d.plainKey).filter(Boolean);
    this.logs.push(redact(line, keys).slice(0, 300));
    if (this.logs.length > 80) this.logs.shift();
  }
  resolveFiles() {
    const files = this.cfg.videoIds.map((id) => this.ctx.getVideo(id)).filter(Boolean)
      .map((v) => path.join(this.ctx.dataDir, 'videos', v.file));
    if (!files.length) throw new Error('la emisora no tiene videos');
    for (const f of files) if (!fs.existsSync(f)) throw new Error('falta un archivo de video en el servidor');
    if (files.length > 1) {
      const list = path.join(this.ctx.dataDir, `concat-${this.cfg.id}.txt`);
      fs.writeFileSync(list, files.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));
      files.concatList = list;
    }
    return files;
  }
  start() {
    if (this.state === 'en-vivo') return;
    const phone = this.cfg.source === 'telefono';
    const args = phone ? phoneMasterArgs(this.cfg.profile)
      : masterArgs({ files: this.resolveFiles(), loop: this.cfg.loop, profile: this.cfg.profile });
    this.master = spawn('ffmpeg', args, { stdio: [phone ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
    if (phone) this.master.stdin.on('error', () => {});
    this.state = 'en-vivo';
    this.startedAt = Date.now();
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
      if (/error|invalid|failed/i.test(s)) this.log('maestro: ' + s.trim().split('\n').pop());
    });
    this.master.on('exit', (code) => {
      if (this.state === 'en-vivo') {
        this.log(`maestro terminó (código ${code})${this.cfg.loop ? '' : ' — fin del video'}`);
        this.stop();
      }
    });
    for (const id of this.cfg.destinationIds) this.startDest(id);
    if (this.cfg.maxMinutes > 0) {
      this.maxTimer = setTimeout(() => { this.log('duración máxima alcanzada, deteniendo'); this.stop(); }, this.cfg.maxMinutes * 60000);
    }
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
    const proc = spawn('ffmpeg', destArgs(url), { stdio: ['pipe', 'ignore', 'pipe'] });
    d.proc = proc;
    proc.stdin.on('error', () => {});
    proc.stderr.on('data', (b) => this.log(`${dest.name}: ${b.toString().trim().split('\n').pop()}`));
    // Sin error en 3 s = conectado (ffmpeg copy no avisa éxito de forma fiable).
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
    if (this.master) { this.master.kill('SIGTERM'); this.master = null; }
    this.bitrate = null;
    this.log(`emisora «${this.cfg.name}» detenida`);
  }
  status() {
    return {
      id: this.cfg.id, state: this.state,
      uptimeSec: this.startedAt && this.state === 'en-vivo' ? Math.floor((Date.now() - this.startedAt) / 1000) : 0,
      bitrateKbps: this.bitrate,
      destinations: [...this.dests.entries()].map(([id, d]) => ({
        id, name: d.name, state: d.state, restarts: d.restarts,
        uptimeSec: d.connectedAt && d.state === 'conectado' ? Math.floor((Date.now() - d.connectedAt) / 1000) : 0,
      })),
      logs: this.logs.slice(-30),
    };
  }
}
module.exports = { Station };
