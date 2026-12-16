'use strict';
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile, spawn } = require('node:child_process');
const { PRESETS, PROFILES, timingSafeEqualStr, encryptKey, decryptKey, last4, validateDestination, capacityVerdict, chooseQuickStation, pairUrl, lanIpsFrom } = require('./lib');
const { Station } = require('./engine');
const { DJ } = require('./dj');
const { MuseBridge, mapModo, DEFAULT_MANIFEST_URL } = require('./muse-bridge');
const { KeepAwake } = require('./keepawake');
const { youtubeValida, limpiarTitulo, elegirDestinoQR } = require('./overlay');
const { Audiencia } = require('./audiencia');
const { Updater, RESTART_EXIT_CODE } = require('./updater');
const { Emparejados, Rescate, nombreDispositivo } = require('./emparejar');
const { crearAutoArranque, estadoDeseado, marcarDeseado, ENCENDIDO, DETENIDO_MANUAL } = require('./autostart');
const { crearCicloYoutube } = require('./ciclo-youtube');
const { asignarDestinoAEmisora, buscarEmisora, slugificar, nombreDesdeSlug, SLUG_RE } = require('./adopcion-destino');

const PORT = Number(process.env.PORT || 8787);
const DATA = process.env.STREAM_DATA_DIR || path.join(__dirname, '..', 'data');
const MAX_UPLOAD = Number(process.env.STREAM_MAX_UPLOAD_MB || 4096) * 1024 * 1024;
const ALLOW_LOCAL = process.env.STREAM_ALLOW_LOCAL === '1'; // solo pruebas locales
const ORIGINS = ['https://kelffren.github.io', 'http://localhost:8000', 'http://127.0.0.1:8000', 'http://localhost:5500'];
fs.mkdirSync(path.join(DATA, 'videos'), { recursive: true });

// Config: variables de entorno (VPS/Docker) o generada en el primer arranque
// (modo PC Windows: token, secreto y código de emparejamiento solos).
const CFG_FILE = path.join(DATA, 'config.json');
let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')); } catch {}
let cfgChanged = false;
for (const [key, gen] of [['adminToken', () => crypto.randomBytes(24).toString('hex')],
  ['secret', () => crypto.randomBytes(32).toString('hex')],
  ['pairCode', () => String(crypto.randomInt(100000, 1000000))]]) {
  if (!cfg[key]) { cfg[key] = gen(); cfgChanged = true; }
}
if (cfgChanged) fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 1), { mode: 0o600 });
const ADMIN = process.env.STREAM_ADMIN_TOKEN || cfg.adminToken;
const SECRET = process.env.STREAM_SECRET || cfg.secret;
const PAIR_CODE = cfg.pairCode;
// Emparejamiento persistente: tokens por iPhone hasheados en DATA (el
// autoactualizador nunca toca DATA). Sobrevive reinicio y actualización.
const emparejados = new Emparejados(path.join(DATA, 'emparejados.json'));
const rescate = new Rescate();

const DB_FILE = path.join(DATA, 'db.json');
let db = { destinations: [], stations: [], videos: [], capacity: null, quickStationId: null, keepAwake: true, overlay: true,
  museBridge: { seenIds: [], lastSent: null, lastError: null, lastCheckAt: null } };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) }; } catch {}
const save = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 1), { mode: 0o600 });
const id = () => crypto.randomUUID().slice(0, 8);

const stations = new Map();
const ctx = {
  dataDir: DATA, secret: SECRET,
  getDestination: (x) => db.destinations.find((d) => d.id === x),
  getVideo: (x) => db.videos.find((v) => v.id === x),
  overlayEnabled: () => db.overlay !== false,
  audienciaSpec: () => audiencia.overlaySpec(),
};
// DJ Overdrive central: un planificador para todas las emisoras (ver
// dj.js). Estado persistente en db.dj: al reiniciar/desplegar el historial
// rodante evita que las emisoras se resincronicen en el mismo clip.
const listaEmisorasDJ = () => db.stations
  .filter((c) => c.source !== 'telefono')
  .map((c) => ({ id: c.slug || c.id, slug: c.slug || null, name: c.name,
    videoIds: c.videoIds || [], activa: stations.get(c.id)?.state === 'en-vivo' }));
const dj = new DJ({ estado: db.dj || null, persistir: () => save() });
db.dj = dj.estado;
const idDJ = (st) => st.cfg.slug || st.cfg.id;
ctx.dj = {
  pedir: (st) => dj.pedir({ emisoraId: idDJ(st), videos: db.videos, emisoras: listaEmisorasDJ() })?.videoId || null,
  prever: (st) => dj.prever({ emisoraId: idDJ(st), videos: db.videos, emisoras: listaEmisorasDJ() }),
  registrarInicio: (st, videoId) => { const v = ctx.getVideo(videoId);
    if (v) dj.registrarInicio({ emisoraId: idDJ(st), video: v, videos: db.videos, emisoras: listaEmisorasDJ() }); },
  reservar: (st, videoId) => { const v = ctx.getVideo(videoId);
    if (v) dj.reservar({ emisoraId: idDJ(st), video: v, videos: db.videos, emisoras: listaEmisorasDJ() }); },
  liberar: (st) => dj.liberar(idDJ(st)),
};
// --- Modo Audiencia: Muse interactúa con la audiencia por un comando del
// fundador (manifiesto o botón). Apagado por defecto; se apaga solo al
// cumplir la duración o al detenerse el directo. Estado/ranking/apoyo se
// persisten en la BD local; ningún secreto en repo ni en logs.
let audienciaEstabaEnVivo = false;
function estacionAudiencia() {
  const cfg = db.stations.find((x) => x.id === db.quickStationId && x.source !== 'telefono')
    || chooseQuickStation(db) || db.stations.find((x) => x.source !== 'telefono');
  return cfg ? { cfg, st: stationOf(cfg) } : { cfg: null, st: null };
}
const audiencia = new Audiencia({
  dataDir: DATA,
  estadoGuardado: db.audiencia || null,
  persistir: (estado) => { db.audiencia = estado; save(); },
  contexto: () => {
    const { cfg, st } = estacionAudiencia();
    const videos = cfg ? cfg.videoIds.map((x) => ctx.getVideo(x)).filter(Boolean) : db.videos;
    const actualId = st?.queue?.current || null;
    const destino = elegirDestinoQR(videos, actualId);
    const opciones = videos.filter((v) => v.id !== actualId).slice(0, 2)
      .map((v) => ({ id: v.id, titulo: v.titulo || v.name, nombre: v.name }));
    return {
      enlaceNuevo: destino.tipo === 'canal' ? null : destino.url,
      enlaceLibro: audiencia.config.enlaceLibro || null,
      enlaceCurso: audiencia.config.enlaceCurso || null,
      opcionesVotacion: opciones,
      ponerSiguiente: (videoId) => { if (st) st.addVideo(videoId, 'siguiente'); },
    };
  },
  onCambio: () => {
    const audioExtra = audiencia.consumirAudio();
    for (const st of stations.values())
      if (st.state === 'en-vivo') st.refreshOverlay(audioExtra ? { audioExtra } : {});
  },
});
setInterval(() => {
  const enVivo = [...stations.values()].some((x) => x.state === 'en-vivo');
  if (audiencia.activo && audienciaEstabaEnVivo && !enVivo) audiencia.desactivar('directo detenido');
  audienciaEstabaEnVivo = enVivo;
  audiencia.tick();
}, 1000).unref();
function stationOf(c) {
  if (!stations.has(c.id)) stations.set(c.id, new Station(c, ctx));
  const s = stations.get(c.id); s.cfg = c; return s;
}
db.stations.forEach(stationOf);
// Pantalla protegida: solo mientras haya una emisora en vivo (ver keepawake.js).
const keepAwake = new KeepAwake({ enabled: db.keepAwake !== false });
const syncKeepAwake = () => keepAwake.sync([...stations.values()].some((x) => x.state === 'en-vivo'));
// Auto-apertura: al arrancar el puente, cada emisora cuyo estado deseado
// sea «encendido» (por defecto) sale sola con sus destinos guardados.
// DETENER a mano guarda «detenido-manual» y no se re-prende hasta que el
// fundador la prenda. STREAM_AUTOSTART=0 lo apaga (solo pruebas).
const autoArranque = crearAutoArranque({
  db, stationOf, save, syncKeepAwake,
  enabled: process.env.STREAM_AUTOSTART !== '0',
});
// Ciclo YouTube 11:55: cierra y reabre solo el envío a YouTube para que
// cada ciclo quede archivado público y cuente para Partner. Kick intacto,
// DETENER manual manda. Interruptor en el panel (settings.cicloYoutube).
const cicloYoutube = crearCicloYoutube({ db, save, stationOf, estadoDeseado });
setInterval(() => { try { cicloYoutube.tick(); } catch (e) { console.log('[ciclo-youtube] error:', e.message); } }, 5000).unref();
setInterval(syncKeepAwake, 1000).unref(); // caza fin de video, duración máxima y cortes
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { keepAwake.stop(); process.exit(0); });
process.on('exit', () => keepAwake.stop());
// Autoactualizador: al arrancar y cada 6 h pregunta a GitHub y se actualiza
// solo (nunca con directo en vivo, nunca toca data/ ni tools/). Al aplicar
// sale con código 75 y INICIAR-KELO-STREAM.bat lo relanza ya actualizado.
// Se apaga con STREAM_AUTOUPDATE=0.
const updater = new Updater({
  rootDir: path.join(__dirname, '..'), dataDir: DATA,
  enabled: process.env.STREAM_AUTOUPDATE !== '0',
  intervalMs: Number(process.env.STREAM_UPDATE_INTERVAL_MS || 6 * 3600_000),
  isLive: () => [...stations.values()].some((x) => x.state === 'en-vivo'),
  onRestart: () => { keepAwake.stop(); process.exit(RESTART_EXIT_CODE); },
});
const pubDest = (d) => ({ id: d.id, name: d.name, platform: d.platform, url: d.url, keyLast4: last4(decryptKey(d.keyEnc, SECRET)) });
const pubStation = (c) => { const st = stationOf(c); const status = st.status(); status.pantallaProtegida = st.state === 'en-vivo' && keepAwake.status().active; return { ...c, status }; };

// --- Medidor de fuerza: benchmark real de codificación ffmpeg ---
function benchmark(profile) {
  return new Promise((resolve) => {
    const p = PROFILES[profile] || PROFILES.horizontal;
    const t0 = Date.now();
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error',
      '-f', 'lavfi', '-i', `testsrc2=size=${p.w}x${p.h}:rate=${p.fps}:duration=5`,
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=5',
      '-c:v', 'libx264', '-preset', 'veryfast', '-b:v', p.vBitrate, '-g', String(p.fps * 2),
      '-c:a', 'aac', '-b:a', p.aBitrate, '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] });
    ff.on('error', () => resolve(null));
    ff.on('exit', (code) => resolve(code === 0 ? Math.round((5000 / (Date.now() - t0)) * 100) / 100 : null));
  });
}
async function measure(profile, uploadMbps) {
  const speedX = await benchmark(profile);
  if (speedX === null) throw new Error('no se pudo medir: ¿está ffmpeg instalado?');
  const verdict = capacityVerdict({ speedX, profile, uploadMbps: Number(uploadMbps) || 0 });
  const result = { cores: os.cpus().length, ramGB: Math.round(os.totalmem() / 107374182.4) / 10,
    uploadMbps: Number(uploadMbps) || null, measuredAt: new Date().toISOString(), ...verdict };
  db.capacity = result; save();
  return result;
}

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let s = ''; req.on('data', (c) => { s += c; if (s.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}); } catch { reject(new Error('JSON no válido')); } });
    req.on('error', reject);
  });
}
function probe(file) {
  return new Promise((resolve) => {
    execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=width,height,codec_type', '-of', 'json', file],
      (e, out) => {
        if (e) return resolve({});
        try {
          const j = JSON.parse(out);
          const v = (j.streams || []).find((s) => s.codec_type === 'video') || {};
          resolve({ durationSec: Math.round(Number(j.format?.duration || 0)), width: v.width || null, height: v.height || null });
        } catch { resolve({}); }
      });
  });
}

// --- Muse controlador: Muse publica envíos en un manifiesto HTTPS del repo
// y el puente los descarga solo (ver muse-bridge.js). Sin subir a mano.
function ensureMuseStation() {
  let cfg = db.stations.find((x) => x.id === db.quickStationId && x.source !== 'telefono')
    || db.stations.find((x) => x.source !== 'telefono' && !x.slug);
  if (!cfg) {
    cfg = { id: id(), name: 'Mi directo', source: 'video',
      profile: db.capacity?.recommendedProfile || 'horizontal720', loop: true, shuffle: true,
      maxMinutes: 0, videoIds: [], destinationIds: [] };
    db.stations.push(cfg);
  }
  // Si la clave se pegó después de llegar los videos, la emisora rápida
  // hereda los destinos SIN emisora (solo si aún no tenía ninguno). Los
  // destinos de emisoras satélite (slug) nunca caen en la principal.
  if (!cfg.destinationIds.length && db.destinations.length) {
    const asignados = new Set(db.stations.flatMap((s) => s.destinationIds || []));
    cfg.destinationIds = db.destinations.filter((d) => !asignados.has(d.id)).map((d) => d.id);
  }
  db.quickStationId = cfg.id;
  return cfg;
}
async function registerMuseVideo(item, tmpPath, { size }) {
  let name = path.basename(String(item.nombre || '')).replace(/[^\w.\- ]/g, '_').trim();
  if (!/\.(mp4|mov|mkv|webm|m4v)$/i.test(name)) {
    const ext = (new URL(item.url).pathname.match(/\.(mp4|mov|mkv|webm|m4v)$/i) || [])[0] || '.mp4';
    name = `${name || item.id}${ext}`;
  }
  const vid = id(); const file = `${vid}-${name}`;
  const dest = path.join(DATA, 'videos', file);
  fs.renameSync(tmpPath, dest);
  const meta = await probe(dest);
  if (!meta.durationSec) {
    fs.rmSync(dest, { force: true });
    throw Object.assign(new Error('el archivo enviado no parece un video válido'), { permanent: true });
  }
  const v = { id: vid, name, file, sizeMB: Math.round(size / 104857.6) / 10, ...meta,
    uploadedAt: new Date().toISOString(), source: 'muse', museId: item.id };
  // Prioridad de estreno 🔥: "fecha" del manifiesto (entrada/publicación ISO)
  // se guarda en la biblioteca y fija el peso en la bolsa. Sin fecha = ×1.
  if (item.fecha && Number.isFinite(Date.parse(item.fecha))) v.fecha = new Date(item.fecha).toISOString();
  // Capa de pantalla: título y enlace YouTube para banner + QR.
  if (limpiarTitulo(item.titulo)) v.titulo = limpiarTitulo(item.titulo);
  if (youtubeValida(item.youtube)) v.youtube = youtubeValida(item.youtube);
  db.videos.push(v);
  const cfg = ensureMuseStation();
  stationOf(cfg).addVideo(v.id, mapModo(item.modo)); // bolsa/siguiente/ahora: cola viva v3
  save();
  autoArranque.intentar('video nuevo en la bolsa');
  return v;
}
// Item "actualizar": completa titulo/youtube/fecha de un video ya en la
// biblioteca (p. ej. al publicarse en YouTube) sin duplicarlo en la bolsa.
async function actualizarMuseVideo(item) {
  const v = db.videos.find((x) => x.museId === item.objetivo);
  if (!v) throw Object.assign(new Error(`actualización para un video que no está en la biblioteca: ${item.objetivo}`), { permanent: true });
  if (limpiarTitulo(item.titulo)) v.titulo = limpiarTitulo(item.titulo);
  if (youtubeValida(item.youtube)) v.youtube = youtubeValida(item.youtube);
  if (item.fecha && Number.isFinite(Date.parse(item.fecha))) v.fecha = new Date(item.fecha).toISOString();
  save();
  for (const st of stations.values()) if (st.state === 'en-vivo') st.refreshOverlay();
  return v;
}
async function museCommand(item) {
  // Calidad: cambia el perfil de la emisora activa y lo recuerda (save);
  // si está en vivo, reinicia la salida rápido conservando destinos y
  // bolsa (videoIds/destinationIds no se tocan).
  if (item.accion === 'calidad') {
    if (!PROFILES[item.valor]) throw Object.assign(new Error(`calidad no válida: ${item.valor}`), { permanent: true });
    const cfg = ensureMuseStation();
    const cambio = cfg.profile !== item.valor;
    cfg.profile = item.valor;
    save();
    const st = stationOf(cfg);
    if (cambio && st.state === 'en-vivo') { st.stop(); st.start(); syncKeepAwake(); }
    return;
  }
  if (item.accion === 'detener') {
    const cfg = db.stations.find((x) => x.id === db.quickStationId && x.source !== 'telefono')
      || chooseQuickStation(db);
    if (cfg) { marcarDeseado(cfg, DETENIDO_MANUAL); save(); stationOf(cfg).stop(); syncKeepAwake(); }
    return;
  }
  const cfg = ensureMuseStation();
  if (!cfg.videoIds.length) throw new Error('aún no hay videos para salir en vivo');
  if (!cfg.destinationIds.length) throw new Error('aún falta conectar el destino (Kick) en Destinos');
  marcarDeseado(cfg, ENCENDIDO);
  stationOf(cfg).start(); syncKeepAwake(); save();
}
db.museBridge = { seenIds: [], lastSent: null, lastError: null, lastCheckAt: null, ...(db.museBridge || {}) };
const museBridge = new MuseBridge({
  manifestUrl: process.env.STREAM_MUSE_MANIFEST_URL || DEFAULT_MANIFEST_URL,
  intervalMs: Number(process.env.STREAM_MUSE_POLL_MS || 60_000),
  tmpDir: path.join(DATA, 'videos', '.muse-tmp'),
  seen: db.museBridge.seenIds,
  allowHttpLoopback: ALLOW_LOCAL, // solo smoke local; en real, HTTPS siempre
  onSeen: (ids) => { db.museBridge.seenIds = ids; },
  onStatus: (st) => {
    db.museBridge.lastSent = st.lastSent; db.museBridge.lastError = st.lastError;
    db.museBridge.lastCheckAt = st.lastCheckAt; save();
  },
  onVideo: registerMuseVideo,
  onCommand: museCommand,
  onUpdate: actualizarMuseVideo,
  onAudiencia: async (item) => {
    if (item.accion === 'activar') audiencia.activar({ duracionMin: item.duracion_min });
    else if (item.accion === 'desactivar') audiencia.desactivar('orden de Muse');
    else if (item.accion === 'reto_ahora') audiencia.retoAhora({});
    else if (item.accion === 'votacion_ahora') audiencia.votacionAhora();
    else if (item.accion === 'anunciar') audiencia.anunciar(item.texto || '');
    else if (item.accion === 'meta') audiencia.configurar({ meta: item.meta || {} });
  },
});
museBridge.state.enabled = process.env.STREAM_MUSE_BRIDGE !== '0';
museBridge.state.lastSent = db.museBridge.lastSent;
museBridge.state.lastError = db.museBridge.lastError;
museBridge.state.lastCheckAt = db.museBridge.lastCheckAt;

const PANEL = path.join(__dirname, '..', 'public', 'index.html');
const pairFails = new Map(); // ip -> {n, until}
let pairedAt = null; // último emparejado ok: la PC muestra «iPhone conectado ✓»
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const origin = req.headers.origin;
  if (origin && ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  if (url.pathname === '/health') return send(res, 200, { ok: true, service: 'kelo-stream-bridge' });
  // El puente sirve él mismo el panel: el iPhone lo abre en la red local sin
  // problema de contenido mixto HTTPS->HTTP.
  if (url.pathname === '/' || url.pathname === '/index.html') {
    try {
      const html = fs.readFileSync(PANEL);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': html.length });
      return res.end(html);
    } catch { return send(res, 500, { error: 'panel no encontrado' }); }
  }
  if (url.pathname === '/qrcode.js') {
    try { const js = fs.readFileSync(path.join(__dirname, '..', 'public', 'qrcode.js'));
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Content-Length': js.length });
      return res.end(js); } catch { return send(res, 404, { error: 'qr no encontrado' }); }
  }
  // QR de emparejamiento: solo se entrega a quien está EN la PC (loopback),
  // nunca a la red. El iPhone escanea y entra ya emparejado.
  if (url.pathname === '/api/local-qr' && req.method === 'GET') {
    const ip = req.socket.remoteAddress || '';
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)) return send(res, 403, { error: 'solo desde la PC' });
    const lan = lanIps()[0];
    return send(res, 200, { code: PAIR_CODE, pairedAt, rescate: rescate.vigente(), url: lan ? pairUrl(lan, PORT, PAIR_CODE) : null });
  }
  // Emparejamiento: código de 6 dígitos que se ve en la pantalla del PC.
  if (url.pathname === '/api/pair' && req.method === 'POST') {
    const ip = req.socket.remoteAddress || '?';
    const f = pairFails.get(ip) || { n: 0, until: 0 };
    if (Date.now() < f.until) return send(res, 429, { error: 'demasiados intentos; espera 5 minutos' });
    const b = await readJson(req).catch(() => ({}));
    if (timingSafeEqualStr(String(b.code || ''), PAIR_CODE)) { pairFails.delete(ip); if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)) pairedAt = Date.now(); return send(res, 200, { token: emparejados.emitir({ nombre: nombreDispositivo(req.headers['user-agent']), metodo: ['QR','Código','Esta PC'].includes(b.metodo) ? b.metodo : 'Código' }) }); }
    f.n += 1; if (f.n >= 5) { f.until = Date.now() + 300000; f.n = 0; }
    pairFails.set(ip, f);
    return send(res, 401, { error: 'código no válido' });
  }

  // Webhook de eventos de apoyo (Kick oficial / servicio de tips que elija
  // el fundador): solo con secreto compartido en variable de entorno de su
  // PC. Sin secreto configurado, esta puerta no existe.
  if (url.pathname === '/api/audiencia/evento' && req.method === 'POST') {
    const secreto = process.env.KELO_AUDIENCIA_WEBHOOK_SECRET || '';
    if (!secreto) return send(res, 404, { error: 'webhook no configurado' });
    if (!timingSafeEqualStr(String(req.headers['x-kelo-secret'] || ''), secreto))
      return send(res, 401, { error: 'secreto no válido' });
    const b = await readJson(req).catch(() => ({}));
    return send(res, 200, audiencia.evento({
      tipo: b.tipo || b.type, nombre: b.nombre || b.username || b.name,
      cantidad: b.cantidad ?? b.amount ?? b.kicks ?? 0, mensaje: b.mensaje || b.message || '',
    }));
  }

  // Rescate de 2 dígitos: los números grandes que muestra tu PC. Caduca a
  // los 2 minutos, máximo 5 intentos; al acertar, emparejamiento nuevo.
  if (url.pathname === '/api/rescate' && req.method === 'POST') {
    const b = await readJson(req).catch(() => ({}));
    const r = rescate.intentar(b.code);
    if (!r.ok) return send(res, r.bloqueado ? 429 : 401, { error: r.error });
    pairedAt = Date.now();
    return send(res, 200, { token: emparejados.emitir({ nombre: nombreDispositivo(req.headers['user-agent']), metodo: '2 dígitos' }) });
  }

  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!timingSafeEqualStr(token, ADMIN) && !emparejados.vale(token)) return send(res, 401, { error: 'token no válido' });

  try {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] !== 'api') return send(res, 404, { error: 'no encontrado' });
    const [, resource, rid, action, sub] = parts;

    // Dispositivos recordados: quién entró, cómo y cuándo; olvidar revoca.
    if (resource === 'dispositivos') {
      if (req.method === 'GET' && !rid) return send(res, 200, { dispositivos: emparejados.listar() });
      if (req.method === 'POST' && action === 'olvidar')
        return send(res, 200, { ok: emparejados.olvidar(rid), dispositivos: emparejados.listar() });
      if (req.method === 'POST' && action === 'nombre') {
        const b = await readJson(req);
        return send(res, 200, { ok: emparejados.renombrar(rid, b.nombre), dispositivos: emparejados.listar() });
      }
    }

    // Estado del DJ central: emisora -> clip/tema/desde/siguiente previsto.
    if (resource === 'dj' && req.method === 'GET')
      return send(res, 200, { dj: dj.estadoPublico({ videos: db.videos, emisoras: listaEmisorasDJ() }) });

    if (resource === 'presets' && req.method === 'GET')
      return send(res, 200, { presets: PRESETS, profiles: Object.fromEntries(Object.entries(PROFILES).map(([k, v]) => [k, v.label])) });

    if (resource === 'settings') {
      if (req.method === 'GET') return send(res, 200, { keepAwake: keepAwake.status(), overlay: db.overlay !== false, cicloYoutube: cicloYoutube.status() });
      if (req.method === 'POST') {
        const b = await readJson(req);
        if (typeof b.keepAwake === 'boolean') { db.keepAwake = b.keepAwake; save(); keepAwake.setEnabled(b.keepAwake); syncKeepAwake(); }
        if (typeof b.overlay === 'boolean') {
          db.overlay = b.overlay; save();
          for (const st of stations.values()) if (st.state === 'en-vivo') st.refreshOverlay();
        }
        if (typeof b.cicloYoutube === 'boolean') cicloYoutube.setEnabled(b.cicloYoutube);
        if (typeof b.cicloYoutubeInicio === 'number')
          cicloYoutube.reanclar(b.cicloYoutubeInicio, b.cicloYoutubeDestId || undefined);
        return send(res, 200, { keepAwake: keepAwake.status(), overlay: db.overlay !== false, cicloYoutube: cicloYoutube.status() });
      }
    }

    if (resource === 'capacity') {
      if (req.method === 'GET') return send(res, 200, { capacity: db.capacity });
      if (req.method === 'POST') {
        const b = await readJson(req);
        const profile = PROFILES[b.profile] ? b.profile : 'horizontal720';
        return send(res, 200, { capacity: await measure(profile, b.uploadMbps) });
      }
    }

    if (resource === 'destinations') {
      if (req.method === 'GET') return send(res, 200, { destinations: db.destinations.map(pubDest) });
      if (req.method === 'POST') {
        const b = await readJson(req);
        // Adopción a emisora concreta (Llaves Seguras con emisora):
        // {name, platform, url, key, emisora:'podcast-rose', perfil:'horizontal480'}.
        // Sin emisora, comportamiento de siempre (principal adopta).
        const emisoraPedida = b.emisora ?? b.stationSlug ?? b.stationId ?? b.station ?? null;
        const perfilPedido = b.perfil ?? b.profile ?? null;
        if (perfilPedido && !PROFILES[perfilPedido])
          throw new Error(`perfil no válido: ${perfilPedido} (válidos: ${Object.keys(PROFILES).join(', ')})`);
        if (emisoraPedida && !SLUG_RE.test(slugificar(emisoraPedida)))
          throw new Error('emisora destino no válida: usa un slug como podcast-rose');
        if (!b.name?.trim()) b.name = (PRESETS[b.platform]?.label || 'Destino') + ' — ' +
          (emisoraPedida ? nombreDesdeSlug(slugificar(emisoraPedida)) : 'KELO');
        if (!b.key?.trim()) throw new Error('falta la clave de transmisión');
        // Con emisora indicada, re-copiar la misma llave (mismo nombre y
        // plataforma) actualiza ese destino en vez de duplicarlo.
        const existente = emisoraPedida
          ? db.destinations.find((x) => x.platform === b.platform &&
              x.name.trim().toLowerCase() === b.name.trim().toLowerCase()) || null
          : null;
        const stationPrevia = emisoraPedida ? buscarEmisora(db, emisoraPedida) : null;
        if (stationPrevia && perfilPedido && stationPrevia.profile !== perfilPedido &&
            stationOf(stationPrevia).state === 'en-vivo')
          throw new Error(`la emisora «${stationPrevia.name}» está en vivo con perfil ${stationPrevia.profile}; deténla antes de cambiar a ${perfilPedido} (la llave no se guardó)`);
        const cleanUrl = await validateDestination(b, { allowLocal: ALLOW_LOCAL });
        let d; let actualizada = false;
        if (existente) {
          d = existente; d.url = cleanUrl;
          d.keyEnc = encryptKey(b.key.trim(), SECRET); actualizada = true;
        } else {
          d = { id: id(), name: b.name.trim(), platform: b.platform, url: cleanUrl, keyEnc: encryptKey(b.key.trim(), SECRET) };
          db.destinations.push(d);
        }
        if (emisoraPedida) {
          const { station, creada, retiradaDe } = asignarDestinoAEmisora(db, d.id, {
            emisora: emisoraPedida, perfil: perfilPedido,
            nombreEmisora: b.nombreEmisora || b.stationName || null,
          });
          // Solo esa emisora: si el destino estaba en otra en vivo, se
          // corta ahí (la principal no lo recibe ni lo conserva).
          for (const sid of retiradaDe) {
            const otra = db.stations.find((s) => s.id === sid);
            if (otra) stationOf(otra).stopDest(d.id, 'destino reasignado a otra emisora');
          }
          save();
          const st = stationOf(station);
          let enVivo = false;
          if (estadoDeseado(station) === ENCENDIDO) {
            const enPausaCiclo = db.cicloYoutube?.ciclos?.[d.id]?.fase === 'pausa';
            if (st.state === 'en-vivo' && !enPausaCiclo) {
              if (actualizada) st.stopDest(d.id, 'clave actualizada'); // reentra solo con la clave nueva
              st.startDest(d.id); enVivo = true;
            } else if (st.state !== 'en-vivo' && station.videoIds?.length) {
              autoArranque.intentar('destino asignado a su emisora');
              enVivo = st.state === 'en-vivo';
            }
          }
          console.log(`[adopcion] destino «${d.name}» ${actualizada ? 'actualizado' : 'guardado'} solo en emisora «${station.name}» (${station.slug || station.id}, ${station.profile})${creada ? ' — emisora creada preparada' : ''}${enVivo ? ' — en vivo' : ' — preparada, sin salir aún'}.`);
          return send(res, actualizada ? 200 : 201, {
            destination: pubDest(d), actualizada,
            station: { id: station.id, slug: station.slug || null, name: station.name,
              profile: station.profile, creada, preparada: !station.videoIds?.length, enVivo },
            asignadoSoloA: station.slug || station.id,
          });
        }
        // Servidor: la emisora de la bolsa adopta el primer destino que se
        // conecte (si no, SALIR EN VIVO crearía otra emisora con 1 video).
        const cfgAdopta = db.stations.find((x) => x.id === db.quickStationId && x.source !== 'telefono');
        if (cfgAdopta && !cfgAdopta.destinationIds.includes(d.id)) cfgAdopta.destinationIds.push(d.id);
        save();
        // «Que todo se abra solo»: destino recién conectado entra solo al
        // directo (o lo arranca), salvo que el fundador lo detuvo a mano.
        if (cfgAdopta && estadoDeseado(cfgAdopta) === ENCENDIDO) {
          const stAdopta = stationOf(cfgAdopta);
          if (stAdopta.state === 'en-vivo') {
            stAdopta.startDest(d.id);
            console.log(`[auto-apertura] destino «${d.name}» conectado solo al directo en vivo.`);
          } else autoArranque.intentar('destino nuevo conectado');
        }
        return send(res, 201, { destination: pubDest(d) });
      }
      if (req.method === 'DELETE' && rid) {
        db.destinations = db.destinations.filter((d) => d.id !== rid);
        db.stations.forEach((s) => { s.destinationIds = s.destinationIds.filter((x) => x !== rid); });
        save(); return send(res, 200, { ok: true });
      }
    }

    if (resource === 'videos') {
      if (req.method === 'GET') return send(res, 200, { videos: db.videos });
      if (req.method === 'POST' && rid === 'upload') {
        const name = path.basename(url.searchParams.get('name') || 'video.mp4').replace(/[^\w.\- ]/g, '_');
        if (!/\.(mp4|mov|mkv|webm|m4v)$/i.test(name)) throw new Error('formato no aceptado (mp4, mov, mkv, webm)');
        const vid = id(); const file = `${vid}-${name}`;
        const dest = path.join(DATA, 'videos', file);
        let size = 0;
        await new Promise((resolve, reject) => {
          const ws = fs.createWriteStream(dest);
          req.on('data', (c) => { size += c.length; if (size > MAX_UPLOAD) { ws.destroy(); fs.rmSync(dest, { force: true }); reject(new Error(`video demasiado grande (máx ${Math.round(MAX_UPLOAD / 1048576)} MB)`)); req.destroy(); } });
          req.pipe(ws); ws.on('finish', resolve); ws.on('error', reject); req.on('error', reject);
        });
        const meta = await probe(dest);
        if (!meta.durationSec) { fs.rmSync(dest, { force: true }); throw new Error('el archivo no parece un video válido'); }
        const v = { id: vid, name, file, sizeMB: Math.round(size / 104857.6) / 10, ...meta, uploadedAt: new Date().toISOString() };
        db.videos.push(v); save();
        return send(res, 201, { video: v });
      }
      if (req.method === 'DELETE' && rid) {
        const v = db.videos.find((x) => x.id === rid);
        if (v) fs.rmSync(path.join(DATA, 'videos', v.file), { force: true });
        db.videos = db.videos.filter((x) => x.id !== rid); save();
        return send(res, 200, { ok: true });
      }
    }

    if (resource === 'muse-bridge' && req.method === 'GET')
      return send(res, 200, { muse: museBridge.status() });

    if (resource === 'audiencia') {
      if (req.method === 'GET') return send(res, 200, { audiencia: audiencia.estado() });
      if (req.method === 'POST') {
        const b = await readJson(req);
        let r;
        if (b.accion === 'activar') r = audiencia.activar({ duracionMin: b.duracion_min });
        else if (b.accion === 'desactivar') r = audiencia.desactivar('botón del panel');
        else if (b.accion === 'reto_ahora') r = audiencia.retoAhora({});
        else if (b.accion === 'votacion_ahora') r = audiencia.votacionAhora();
        else if (b.accion === 'anunciar') r = audiencia.anunciar(b.texto || '');
        else if (b.accion === 'pausar_alertas') r = audiencia.pausarAlertas(b.pausa);
        else if (b.accion === 'saltar_alerta') r = audiencia.saltarAlerta();
        else if (b.accion === 'configurar') r = audiencia.configurar(b.config || {});
        else if (b.accion === 'chat_prueba') r = await audiencia.mensajeChat({ usuario: b.usuario, texto: b.texto });
        else if (b.accion === 'evento_prueba') r = audiencia.evento(b.evento || {});
        else throw new Error('acción de audiencia no válida');
        return send(res, 200, { ok: true, resultado: r, audiencia: audiencia.estado() });
      }
    }

    if (resource === 'update') {
      if (req.method === 'GET') return send(res, 200, { update: updater.status() });
      // Botón «Buscar actualización»: aplica ya si no hay directo en vivo;
      // si actualiza, el puente se reinicia solo en menos de un segundo.
      if (req.method === 'POST' && rid === 'check')
        return send(res, 200, { update: await updater.checkNow({ apply: true, force: true, reason: 'botón del panel' }) });
    }

    if (resource === 'quick') {
      // Primera vez: si ya hay video y destino pero ninguna emisora, se crea
      // sola («Mi directo», último video, todos los destinos, bucle).
      if (!chooseQuickStation(db) && db.videos.length && db.destinations.length) {
        const cfgQ = { id: id(), name: 'Mi directo', source: 'video',
          profile: db.capacity?.recommendedProfile || 'horizontal720', loop: true, maxMinutes: 0,
          videoIds: [db.videos.at(-1).id], destinationIds: db.destinations.map((d) => d.id) };
        db.stations.push(cfgQ); db.quickStationId = cfgQ.id; save();
      }
      const cfgQ = chooseQuickStation(db);
      const state = { ready: !!cfgQ, keepAwake: keepAwake.status(), overlay: db.overlay !== false, audiencia: audiencia.estado(), muse: museBridge.status(), update: updater.status(), hasVideo: db.videos.length > 0, hasDestination: db.destinations.length > 0,
        autoStart: cfgQ ? estadoDeseado(cfgQ) : null, cicloYoutube: cicloYoutube.status(),
        station: cfgQ ? pubStation(cfgQ) : null,
        videos: cfgQ ? cfgQ.videoIds.map((x) => ctx.getVideo(x)?.name).filter(Boolean) : [],
        destinations: cfgQ ? cfgQ.destinationIds.map((x) => ctx.getDestination(x)?.name).filter(Boolean) : [] };
      if (req.method === 'GET') return send(res, 200, state);
      if (!cfgQ) throw new Error(state.hasVideo ? 'Conecta primero un destino (Kick) en Destinos.' : 'Sube primero un video en Ajustes.');
      if (req.method === 'POST' && rid === 'start') { db.quickStationId = cfgQ.id; marcarDeseado(cfgQ, ENCENDIDO); save(); stationOf(cfgQ).start(); syncKeepAwake(); }
      else if (req.method === 'POST' && rid === 'stop') { marcarDeseado(cfgQ, DETENIDO_MANUAL); save(); stationOf(cfgQ).stop(); syncKeepAwake(); }
      else return send(res, 404, { error: 'no encontrado' });
      return send(res, 200, { ...state, station: pubStation(cfgQ) });
    }

    if (resource === 'stations') {
      if (req.method === 'GET') return send(res, 200, { stations: db.stations.map(pubStation) });
      if (req.method === 'POST' && !rid) {
        const b = await readJson(req);
        const cfgS = cleanStation(b); cfgS.id = id();
        db.stations.push(cfgS); if (cfgS.source !== 'telefono' && !cfgS.slug) db.quickStationId = cfgS.id; save();
        return send(res, 201, { station: pubStation(cfgS) });
      }
      const cfgS = db.stations.find((s) => s.id === rid);
      if (!cfgS) return send(res, 404, { error: 'emisora no encontrada' });
      const st = stationOf(cfgS);
      if (req.method === 'PUT') {
        if (st.state === 'en-vivo') throw new Error('detén la emisora antes de editarla');
        Object.assign(cfgS, cleanStation(await readJson(req), cfgS)); save();
        // Emisora preparada que recibe videos/destino: sale sola si su
        // estado deseado es encendido (DETENER manual sigue mandando).
        if (estadoDeseado(cfgS) === ENCENDIDO) autoArranque.intentar('emisora editada');
        return send(res, 200, { station: pubStation(cfgS) });
      }
      if (req.method === 'DELETE') { st.stop(); stations.delete(rid); db.stations = db.stations.filter((s) => s.id !== rid); save(); return send(res, 200, { ok: true }); }
      if (req.method === 'POST' && action === 'start') {
        if (cfgS.source === 'telefono') throw new Error('esta emisora es de cámara del teléfono: inicia desde «Directo desde este teléfono»');
        if (!cfgS.slug) db.quickStationId = cfgS.id; marcarDeseado(cfgS, ENCENDIDO); save(); st.start(); syncKeepAwake(); return send(res, 200, { station: pubStation(cfgS) });
      }
      // Cola viva: meter un video sin apagar el directo. body {videoId, mode:'ahora'|'siguiente'|'cola'}
      if (req.method === 'POST' && action === 'videos') {
        const b = await readJson(req);
        if (!b.videoId || !ctx.getVideo(b.videoId)) throw new Error('video no encontrado; súbelo primero');
        const r = st.addVideo(b.videoId, b.mode || 'cola'); save();
        return send(res, 200, { ok: true, ...r, station: pubStation(cfgS) });
      }
      if (req.method === 'POST' && action === 'stop') { marcarDeseado(cfgS, DETENIDO_MANUAL); save(); st.stop(); syncKeepAwake(); return send(res, 200, { station: pubStation(cfgS) }); }
      if (req.method === 'POST' && action === 'destinations' && sub) {
        const b = await readJson(req);
        if (b.enabled) { if (!cfgS.destinationIds.includes(sub)) cfgS.destinationIds.push(sub); save(); st.startDest(sub); }
        else st.stopDest(sub);
        return send(res, 200, { station: pubStation(cfgS) });
      }
      if (req.method === 'GET') return send(res, 200, { station: pubStation(cfgS) });
    }
    return send(res, 404, { error: 'no encontrado' });
  } catch (e) {
    return send(res, 400, { error: e.message });
  }
});

function cleanStation(b, prev = {}) {
  return {
    name: String(b.name || prev.name || 'Emisora').slice(0, 80),
    source: b.source === 'telefono' ? 'telefono' : (prev.source || 'video'),
    profile: PROFILES[b.profile] ? b.profile : (prev.profile || 'horizontal720'),
    loop: b.loop !== undefined ? !!b.loop : (prev.loop ?? true),
    shuffle: b.shuffle !== undefined ? !!b.shuffle : (prev.shuffle ?? true),
    overlay: b.overlay !== undefined ? !!b.overlay : (prev.overlay ?? true),
    maxMinutes: Math.max(0, Math.min(1440, Number(b.maxMinutes ?? prev.maxMinutes ?? 0) || 0)),
    videoIds: Array.isArray(b.videoIds) ? b.videoIds.filter((x) => ctx.getVideo(x)) : (prev.videoIds || []),
    destinationIds: Array.isArray(b.destinationIds) ? b.destinationIds.filter((x) => ctx.getDestination(x)) : (prev.destinationIds || []),
    autoStart: estadoDeseado(prev),
    slug: b.slug ? slugificar(b.slug) : (prev.slug || undefined),
  };
}

// --- Teléfono como fuente: WebSocket mínimo (sin dependencias) ---
// El panel manda cámara/micrófono con MediaRecorder; aquí se reenvía al
// ffmpeg maestro de la emisora marcada, que reparte a los destinos.
server.on('upgrade', (req, socket) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname !== '/api/phone' || !req.headers['sec-websocket-key']) return socket.destroy();
  const accept = crypto.createHash('sha1')
    .update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`);
  let buf = Buffer.alloc(0), station = null, authed = false;
  const sendText = (t) => {
    const p = Buffer.from(t);
    socket.write(Buffer.concat([Buffer.from([0x81, p.length]), p]));
  };
  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    for (;;) {
      if (buf.length < 2) return;
      const op = buf[0] & 0x0f, masked = buf[1] & 0x80;
      let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      const maskLen = masked ? 4 : 0;
      if (buf.length < off + maskLen + len) return;
      let payload = buf.subarray(off + maskLen, off + maskLen + len);
      if (masked) { const m = buf.subarray(off, off + 4); payload = Buffer.from(payload.map((b, i) => b ^ m[i % 4])); }
      buf = buf.subarray(off + maskLen + len);
      if (op === 8) return socket.end();
      if (op === 9) { socket.write(Buffer.from([0x8a, 0])); continue; }
      if (!authed) {
        try {
          const hello = JSON.parse(payload.toString());
          const cfgS = db.stations.find((s) => s.id === hello.stationId && s.source === 'telefono');
          if ((!timingSafeEqualStr(String(hello.token || ''), ADMIN) && !emparejados.vale(hello.token)) || !cfgS) { sendText('{"error":"no autorizado"}'); return socket.end(); }
          station = stationOf(cfgS);
          station.start(); syncKeepAwake();
          authed = true;
          sendText('{"ok":true}');
        } catch { return socket.end(); }
        continue;
      }
      if (op === 2 && station) station.feedPhone(payload);
    }
  });
  const bye = () => { if (station && station.state === 'en-vivo') { station.stop(); syncKeepAwake(); } };
  socket.on('close', bye); socket.on('error', bye);
});

function lanIps() {
  // Sin 169.254 (APIPA) y con la LAN privada real primero: consola y QR
  // (/api/local-qr usa lanIps()[0]) apuntan a la IP que el iPhone sí alcanza.
  return lanIpsFrom(os.networkInterfaces());
}
server.listen(PORT, () => {
  console.log('==============================================');
  console.log('  KELO Stream — puente encendido');
  for (const ip of lanIps()) console.log(`  En tu iPhone (mismo WiFi) abre:  http://${ip}:${PORT}`);
  console.log(`  En esta PC:                      http://localhost:${PORT}`);
  console.log(`  Código de emparejamiento:        ${PAIR_CODE}`);
  console.log('  Deja esta ventana abierta mientras transmites.');
  if (museBridge.state.enabled) museBridge.start();
  autoArranque.programar(); // el directo se abre solo (salvo DETENER manual)
  console.log('==============================================');
  // Autoactualización al arrancar, sin bloquear: si hay versión nueva se
  // aplica y el .bat relanza; sin internet, sigue con la actual.
  updater.checkNow({ apply: true, reason: 'arranque' }).catch(() => {});
  updater.startPeriodic();
  if (!db.capacity && process.env.STREAM_SKIP_BOOT_BENCH !== '1') measure('horizontal', 0)
    .then((c) => console.log('Medidor de fuerza:', c.message))
    .catch(() => {});
});
