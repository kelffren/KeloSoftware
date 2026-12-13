'use strict';
// Autoactualizador KELO Stream (orden del fundador 2026-12-12: «estoy cansado
// de recargar y descargar»). Al arrancar y cada 6 h el puente pregunta a
// GitHub si hay versión nueva de stream-bridge en main, descarga SOLO los
// archivos cambiados, los verifica, guarda copia de los anteriores y se
// reinicia solo (código de salida 75; INICIAR-KELO-STREAM.bat relanza).
// Reglas duras: origen fijo kelffren/KeloSoftware@main, nunca toca data/
// (claves, videos, config) ni tools/ (ffmpeg), nunca actualiza con un
// directo en vivo, y si algo falla sigue con la versión actual.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const REPO = 'kelffren/KeloSoftware';
const TREE_URL = `https://api.github.com/repos/${REPO}/git/trees/main?recursive=1`;
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}/main/`;
const PREFIX = 'stream-bridge/';
const RESTART_EXIT_CODE = 75; // el .bat relanza solo con este código
const MAX_FILE = 5 * 1024 * 1024;
const MAX_TOTAL = 25 * 1024 * 1024;
const SKIP_TOP = new Set(['data', 'tools', 'node_modules', '.git']);

// Sha de blob git de un contenido: así se compara local vs GitHub sin bajar nada.
function blobSha(buf) {
  return crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
}
function treeHash(files) {
  const h = crypto.createHash('sha256');
  for (const f of [...files].sort((a, b) => a.rel.localeCompare(b.rel))) h.update(`${f.rel}:${f.sha}\n`);
  return h.digest('hex').slice(0, 16);
}
// Ruta remota segura: relativa, sin .. ni absolutos, fuera de data/tools.
function safeRel(rel) {
  if (!rel || rel.includes('\\') || rel.startsWith('/') || /^[a-z]:/i.test(rel)) return null;
  const parts = rel.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..')) return null;
  if (SKIP_TOP.has(parts[0])) return null;
  return parts.join('/');
}

class Updater {
  constructor({ rootDir, dataDir, fetchImpl = fetch, isLive = () => false,
    onRestart = () => {}, log = console.log, intervalMs = 6 * 3600_000,
    enabled = true, timeoutMs = 15000 } = {}) {
    this.rootDir = rootDir; this.dataDir = dataDir;
    this.fetch = fetchImpl; this.isLive = isLive; this.onRestart = onRestart;
    this.log = log; this.intervalMs = intervalMs; this.enabled = enabled;
    this.timeoutMs = timeoutMs; this.timer = null; this.checking = false;
    this.state = { enabled, version: null, lastCheckAt: null, lastResult: null, error: null };
    try {
      const v = JSON.parse(fs.readFileSync(this.versionFile(), 'utf8'));
      this.state.version = v.treeHash || null; this.state.lastCheckAt = v.checkedAt || null;
    } catch {}
  }
  versionFile() { return path.join(this.dataDir, 'version.json'); }
  status() { return { ...this.state }; }
  saveVersion(extra) {
    fs.mkdirSync(this.dataDir, { recursive: true });
    const prev = (() => { try { return JSON.parse(fs.readFileSync(this.versionFile(), 'utf8')); } catch { return {}; } })();
    fs.writeFileSync(this.versionFile(), JSON.stringify({ ...prev, ...extra }, null, 1));
  }
  async fetchBuf(url) {
    const r = await this.fetch(url, { signal: AbortSignal.timeout(this.timeoutMs),
      headers: { 'User-Agent': 'kelo-stream-updater', Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(`GitHub respondió ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  }
  // Lista remota de stream-bridge con sha por archivo (1 llamada al árbol git).
  async remoteFiles() {
    const j = JSON.parse((await this.fetchBuf(TREE_URL)).toString('utf8'));
    if (!Array.isArray(j.tree)) throw new Error('respuesta de GitHub no válida');
    const files = [];
    for (const e of j.tree) {
      if (e.type !== 'blob' || !e.path.startsWith(PREFIX)) continue;
      const rel = safeRel(e.path.slice(PREFIX.length));
      if (!rel) continue; // data/, tools/ o ruta rara: jamás se toca
      if (e.size > MAX_FILE) throw new Error(`archivo demasiado grande: ${rel}`);
      files.push({ rel, sha: e.sha, size: e.size });
    }
    if (!files.length) throw new Error('GitHub no devolvió archivos del puente');
    if (files.reduce((s, f) => s + f.size, 0) > MAX_TOTAL) throw new Error('actualización demasiado grande');
    return files;
  }
  localSha(rel) {
    try { return blobSha(fs.readFileSync(path.join(this.rootDir, rel))); } catch { return null; }
  }
  // Chequeo completo. apply=false solo informa; force salta el anti-bucle.
  async checkNow({ apply = true, force = false, reason = 'manual' } = {}) {
    if (!this.enabled) return { status: 'desactivado', ...this.status() };
    if (this.checking) return { status: 'en-curso', ...this.status() };
    this.checking = true;
    try {
      const files = await this.remoteFiles();
      const hash = treeHash(files);
      const changed = files.filter((f) => this.localSha(f.rel) !== f.sha);
      this.state.lastCheckAt = new Date().toISOString(); this.state.error = null;
      if (!changed.length) {
        this.state.version = hash; this.state.lastResult = 'sin-cambios';
        this.saveVersion({ treeHash: hash, checkedAt: this.state.lastCheckAt });
        return { status: 'sin-cambios', version: hash, changed: [] };
      }
      if (!apply) { this.state.lastResult = 'disponible';
        return { status: 'disponible', version: hash, changed: changed.map((f) => f.rel) }; }
      if (this.isLive()) { this.state.lastResult = 'esperando-directo';
        this.log('Actualización disponible, pero hay un directo en vivo: espero a que acabe.');
        return { status: 'en-vivo', version: hash, changed: changed.map((f) => f.rel) }; }
      // Anti-bucle: esta misma versión ya se aplicó y algo no cuadra en disco
      // (p.ej. archivo bloqueado); no reintentar en cada arranque.
      if (!force && this.state.version === hash) {
        this.state.lastResult = 'ya-aplicada';
        this.log('Esa actualización ya se aplicó antes; no la repito. Botón «Buscar actualización» fuerza el reintento.');
        return { status: 'ya-aplicada', version: hash, changed: changed.map((f) => f.rel) };
      }
      await this.applyFiles(changed);
      this.state.version = hash; this.state.lastResult = 'actualizado';
      this.saveVersion({ treeHash: hash, checkedAt: this.state.lastCheckAt,
        appliedAt: new Date().toISOString(), files: changed.map((f) => f.rel) });
      this.log(`KELO Stream actualizado (${changed.length} archivo(s), ${reason}). Reiniciando solo...`);
      setTimeout(() => this.onRestart(), 800).unref?.();
      return { status: 'actualizado', version: hash, changed: changed.map((f) => f.rel) };
    } catch (e) {
      this.state.error = e.message; this.state.lastResult = 'error';
      this.state.lastCheckAt = new Date().toISOString();
      this.log(`Sin actualización esta vez (${e.message}). Sigo con la versión actual.`);
      return { status: 'error', error: e.message, changed: [] };
    } finally { this.checking = false; }
  }
  // Descarga a staging, verifica sha/tamaño, backup y sustitución con rollback.
  async applyFiles(changed) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const staging = path.join(this.dataDir, '.update-staging');
    const backup = path.join(this.dataDir, '.update-backup', stamp);
    fs.rmSync(staging, { recursive: true, force: true });
    const done = []; // {rel, existed} para rollback
    try {
      for (const f of changed) {
        const buf = await this.fetchBuf(RAW_BASE + PREFIX + f.rel.split('/').map(encodeURIComponent).join('/'));
        if (buf.length !== f.size || blobSha(buf) !== f.sha)
          throw new Error(`descarga no verificada: ${f.rel}`);
        const staged = path.join(staging, f.rel);
        fs.mkdirSync(path.dirname(staged), { recursive: true });
        fs.writeFileSync(staged, buf);
      }
      for (const f of changed) {
        const dest = path.join(this.rootDir, f.rel);
        const existed = fs.existsSync(dest);
        if (existed) {
          const bak = path.join(backup, f.rel);
          fs.mkdirSync(path.dirname(bak), { recursive: true });
          fs.copyFileSync(dest, bak);
        }
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(path.join(staging, f.rel), dest);
        done.push({ rel: f.rel, existed });
      }
    } catch (e) {
      for (const d of done.reverse()) { // rollback: volver a como estaba
        const dest = path.join(this.rootDir, d.rel);
        try {
          if (d.existed) fs.copyFileSync(path.join(backup, d.rel), dest);
          else fs.rmSync(dest, { force: true });
        } catch {}
      }
      throw e;
    } finally { fs.rmSync(staging, { recursive: true, force: true }); }
  }
  startPeriodic() {
    if (!this.enabled || this.timer) return;
    this.timer = setInterval(() => {
      if (!this.isLive()) this.checkNow({ apply: true, reason: 'chequeo periódico' }).catch(() => {});
    }, this.intervalMs);
    this.timer.unref?.();
  }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
}

module.exports = { Updater, blobSha, treeHash, safeRel, RESTART_EXIT_CODE, TREE_URL };
