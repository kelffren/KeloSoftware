'use strict';
const crypto = require('node:crypto');
const dns = require('node:dns').promises;
const net = require('node:net');

// Presets conocidos. TikTok/Instagram/Kick no tienen URL pública fija:
// la plataforma entrega URL+clave solo a cuentas habilitadas.
const PRESETS = {
  youtube:   { label: 'YouTube',   url: 'rtmp://a.rtmp.youtube.com/live2', enabled: true, keyPage: 'https://www.youtube.com/live_dashboard', keyHint: 'En YouTube: Crear → Emitir en directo → copia tu «Clave de transmisión».' },
  facebook:  { label: 'Facebook',  url: 'rtmps://live-api-s.facebook.com:443/rtmp', enabled: true, keyPage: 'https://www.facebook.com/live/producer/', keyHint: 'En Facebook Live Producer: elige la página KeloAcademy → Ajustes avanzados → activa «Clave persistente» → copia la clave. Máx. 8 h por directo.' },
  tiktok:    { label: 'TikTok',    url: '', enabled: true, note: 'URL+clave nuevas por sesión (LIVE Producer). Vertical 9:16.', keyPage: 'https://livecenter.tiktok.com/producer', keyHint: 'TikTok LIVE Producer: copia URL del servidor (copiar-servidor tiktok) y luego la clave (copiar-llave tiktok).' },
  instagram: { label: 'Instagram', url: '', enabled: true, note: 'URL+clave nuevas por sesión (Live Producer web). Vertical 9:16, clave no estática.', keyPage: 'https://www.instagram.com', keyHint: 'instagram.com → Crear → Video en vivo: copia URL (copiar-servidor instagram) y luego la clave (copiar-llave instagram).' },
  otro:      { label: 'Otro RTMP', url: '', enabled: true },
  kick:      { label: 'Kick',      url: 'rtmps://fa723fc1b171.global-contribute.live-video.net:443/app', enabled: true, keyPage: 'https://dashboard.kick.com/settings/stream', keyHint: 'En Kick: Panel del creador → Ajustes → Transmisión → copia tu clave de transmisión.' },
};
// Perfil 720 = guía anti-cortes Kick 2026-12-12: 720p30, 3000 kbps CBR,
// keyframe 2 s, AAC 128k/48 kHz (bufsize = bitrate, sin ráfagas).
const PROFILES = {
  horizontal:    { w: 1920, h: 1080, fps: 30, vBitrate: '4500k', aBitrate: '160k', label: 'Horizontal 1080p' },
  horizontal720: { w: 1280, h: 720,  fps: 30, vBitrate: '3000k', aBitrate: '128k', label: 'Horizontal 720p (recomendado, sin cortes)' },
  // 480p: prueba A/B 6 emisoras YouTube (2026-12-14): 6 codificadores
  // 854x480 a ~1500k caben donde 6x720p no; audio 128k intacto.
  horizontal480: { w: 854,  h: 480,  fps: 15, vBitrate: '1500k', aBitrate: '128k', label: 'Horizontal 480p (6 emisoras / equipo justo)', preset: 'ultrafast' },
  horizontal360: { w: 640,  h: 360,  fps: 15, vBitrate: '800k',  aBitrate: '96k',  label: 'Horizontal 360p (equipo muy justo / pruebas)', preset: 'ultrafast' },
  horizontal240: { w: 426,  h: 240,  fps: 15, vBitrate: '500k',  aBitrate: '96k',  label: 'Horizontal 240p (10 emisoras)', preset: 'ultrafast' },
  vertical:      { w: 1080, h: 1920, fps: 30, vBitrate: '4500k', aBitrate: '160k', label: 'Vertical 1080p' },
  vertical720:   { w: 720,  h: 1280, fps: 30, vBitrate: '3000k', aBitrate: '128k', label: 'Vertical 720p' },
};
const profileMbps = (p) => (parseInt(PROFILES[p].vBitrate) + parseInt(PROFILES[p].aBitrate)) / 1000;
// Perfil resuelto único: si cfg.profile falta o no existe, TODOS (maestro,
// alimentador, teléfono y capa en engine.js) caen a horizontal720. Antes
// lib.js caía a horizontal (1920x1080) y la capa a 720: frames de otro
// tamaño contra el maestro = imagen en mosaico (2026-12-13).
const resolveProfile = (profile) => PROFILES[profile] || PROFILES.horizontal720;
// Bytes exactos de un frame yuv420p del perfil: el pipe al maestro solo
// puede llevar múltiplos de esto o todo lo siguiente se desplaza.
const frameBytes = (profile) => { const p = resolveProfile(profile); return p.w * p.h * 3 / 2; };

function timingSafeEqualStr(a, b) {
  const ha = crypto.createHash('sha256').update(String(a ?? '')).digest();
  const hb = crypto.createHash('sha256').update(String(b ?? '')).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function secretKey(secret) {
  if (!secret || String(secret).length < 16) throw new Error('STREAM_SECRET debe tener al menos 16 caracteres');
  return crypto.createHash('sha256').update(String(secret)).digest();
}
function encryptKey(plain, secret) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', secretKey(secret), iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), enc.toString('base64')].join('.');
}
function decryptKey(stored, secret) {
  const [v, iv, tag, enc] = String(stored).split('.');
  if (v !== 'v1') throw new Error('formato de clave no soportado');
  const d = crypto.createDecipheriv('aes-256-gcm', secretKey(secret), Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(enc, 'base64')), d.final()]).toString('utf8');
}

// Nunca dejar claves en logs/respuestas: redacta URLs RTMP completas y claves conocidas.
function redact(text, knownKeys = []) {
  let s = String(text ?? '');
  for (const k of knownKeys) if (k && k.length >= 4) s = s.split(k).join('••••');
  s = s.replace(/rtmps?:\/\/[^\s'"]+/gi, (m) => {
    const i = m.lastIndexOf('/');
    return i > 8 ? m.slice(0, i + 1) + '••••' : 'rtmp://••••';
  });
  return s;
}
const last4 = (k) => (k ? '••••' + String(k).slice(-4) : '');

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 169 && b === 254) || a >= 224;
  }
  const s = ip.toLowerCase();
  return s === '::1' || s.startsWith('fe80') || s.startsWith('fc') || s.startsWith('fd') || s === '::';
}

// IPs LAN para consola/QR de emparejamiento, en orden de preferencia.
// Excluye 169.254.0.0/16 (link-local/APIPA: adaptador sin red real; el
// iPhone no puede entrar por ahí aunque Windows lo liste primero) y
// prefiere LAN privada real: 192.168, luego 10, luego 172.16-31.
// Recibe la forma de os.networkInterfaces() para poder probarse sin servidor.
function lanIpsFrom(interfaces) {
  const rank = (ip) => {
    const [a, b] = ip.split('.').map(Number);
    if (a === 192 && b === 168) return 0;
    if (a === 10) return 1;
    if (a === 172 && b >= 16 && b <= 31) return 2;
    return 3;
  };
  const seen = new Set();
  return Object.values(interfaces || {}).flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal && net.isIPv4(i.address))
    .map((i) => i.address)
    .filter((ip) => !ip.startsWith('169.254.') && !seen.has(ip) && seen.add(ip))
    .sort((x, y) => rank(x) - rank(y));
}

// Valida destino: esquema rtmp/rtmps, plataforma habilitada, sin IPs privadas
// (salvo allowLocal explícito para pruebas). Devuelve URL normalizada sin clave.
async function validateDestination({ platform, url }, { allowLocal = false } = {}) {
  const preset = PRESETS[platform];
  if (!preset) throw new Error('plataforma no válida');
  if (!preset.enabled) throw new Error(`${preset.label} está en fase final: todavía no funcional en v1`);
  const raw = String(url || preset.url || '').trim();
  if (!raw) throw new Error('falta la URL RTMP que entrega la plataforma');
  let u;
  try { u = new URL(raw); } catch { throw new Error('URL RTMP no válida'); }
  if (!['rtmp:', 'rtmps:'].includes(u.protocol)) throw new Error('solo se acepta rtmp:// o rtmps://');
  if (u.username || u.password) throw new Error('no pongas credenciales dentro de la URL; usa el campo clave');
  const host = u.hostname;
  if (!allowLocal) {
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('destino local bloqueado');
    const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true }).catch(() => { throw new Error('no se pudo resolver el servidor RTMP'); });
    if (addrs.some((a) => isPrivateIp(a.address))) throw new Error('destino en red privada bloqueado');
  }
  return raw.replace(/\/+$/, '');
}

function joinRtmp(url, key) {
  return String(url).replace(/\/+$/, '') + '/' + String(key).replace(/^\/+/, '');
}

// Args del maestro: codifica UNA vez. Pad sin deformar, keyframe cada 2 s.
function masterArgs({ files, loop, profile }) {
  const p = resolveProfile(profile);
  const args = ['-hide_banner', '-loglevel', 'info', '-re'];
  if (loop) args.push('-stream_loop', '-1');
  if (files.length === 1) args.push('-i', files[0]);
  else args.push('-f', 'concat', '-safe', '0', '-i', files.concatList);
  const vf = `scale=${p.w}:${p.h}:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=${p.w}:${p.h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${p.fps}`;
  args.push('-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-profile:v', 'high',
    '-b:v', p.vBitrate, '-maxrate', p.vBitrate, '-bufsize', p.vBitrate,
    '-g', String(p.fps * 2), '-keyint_min', String(p.fps * 2), '-sc_threshold', '0',
    '-c:a', 'aac', '-b:a', p.aBitrate, '-ar', '48000', '-ac', '2',
    '-f', 'mpegts', 'pipe:1');
  return args;
}
// Args por destino: copia sin recodificar.
function destArgs(fullUrl, format = 'mpegts') {
  // probesize bajo: si no, ffmpeg sondea ~5 MB antes de conectar (~9 s).
  return ['-hide_banner', '-loglevel', 'warning', '-fflags', 'nobuffer',
    '-probesize', '100000', '-analyzeduration', '100000',
    '-f', format, '-i', 'pipe:0', '-c', 'copy', '-f', 'flv', fullUrl];
}

// Medidor de fuerza: se codifica UNA vez por emisora; cada destino extra
// gasta sobre todo subida (bitrate x destinos, con margen del 20%).
function capacityVerdict({ speedX, profile, uploadMbps }) {
  const mbps = profileMbps(profile);
  const cpuOk = speedX >= 1.15;
  const byUpload = uploadMbps > 0 ? Math.max(0, Math.floor((uploadMbps * 0.8) / mbps)) : null;
  const maxDest = byUpload === null ? null : Math.min(byUpload, 10);
  const lower = { horizontal: 'horizontal720', horizontal720: 'horizontal480',
    horizontal480: 'horizontal360', horizontal360: 'horizontal240', vertical: 'vertical720' }[profile] || null;
  let msg;
  if (!cpuOk && lower) msg = `Este equipo va justo codificando en ${PROFILES[profile].label} (${speedX.toFixed(2)}x tiempo real). Baja a ${PROFILES[lower].label} y saldrá suave.`;
  else if (byUpload === null) msg = `El equipo codifica ${PROFILES[profile].label} a ${speedX.toFixed(2)}x tiempo real: fuerza de sobra. Falta medir tu subida a internet para saber en cuántos sitios a la vez.`;
  else if (maxDest >= 1) msg = `Tu equipo aguanta ${PROFILES[profile].label} en ${maxDest} sitio${maxDest > 1 ? 's' : ''} a la vez (subida ${uploadMbps} Mbps, cada sitio gasta ~${mbps.toFixed(1)} Mbps).` +
    (lower && maxDest < 5 ? ` Para más sitios, baja a ${PROFILES[lower].label}: cabrían ${Math.min(10, Math.floor((uploadMbps * 0.8) / profileMbps(lower)))}.` : '');
  else msg = `Con ${uploadMbps} Mbps de subida no cabe ni 1 sitio en ${PROFILES[profile].label} (~${mbps.toFixed(1)} Mbps). Prueba ${lower ? PROFILES[lower].label : 'un perfil más bajo'} o mejora la conexión.`;
  return { cpuOk, speedX, profile, mbpsPerDest: Math.round(mbps * 10) / 10, maxDestinations: maxDest, recommendedProfile: cpuOk ? profile : (lower || profile), message: msg };
}

// Maestro para fuente teléfono: entra webm/mp4 de MediaRecorder por pipe.
function phoneMasterArgs(profile) {
  const p = resolveProfile(profile);
  const vf = `scale=${p.w}:${p.h}:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=${p.w}:${p.h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${p.fps}`;
  return ['-hide_banner','-loglevel','info','-fflags','nobuffer','-probesize','1000000','-analyzeduration','1000000',
    '-i','pipe:0','-vf',vf,'-c:v','libx264','-preset','veryfast','-profile:v','high',
    '-b:v',p.vBitrate,'-maxrate',p.vBitrate,'-bufsize',p.vBitrate,'-g',String(p.fps*2),
    '-keyint_min',String(p.fps*2),'-sc_threshold','0','-c:a','aac','-b:a',p.aBitrate,
    '-ar','48000','-ac','2','-f','mpegts','pipe:1'];
}
// --- Cola viva -----------------------------------------------------------
// Codificador persistente: lee video crudo por pipe:0 y audio crudo por
// pipe:3. Nunca se reinicia entre videos; solo cambia el alimentador que
// decodifica cada archivo. Así los destinos RTMP no se cortan jamás y los
// timestamps son continuos por conteo de fotogramas/muestras.
// Sin -sc_threshold 0: el corte de «ponerlo ahora» mete keyframe limpio.
function liveMasterArgs(profile) {
  const p = resolveProfile(profile);
  return ['-hide_banner', '-loglevel', 'info',
    '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', `${p.w}x${p.h}`, '-r', String(p.fps), '-i', 'pipe:0',
    '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', 'pipe:3',
    '-c:v', 'libx264', '-preset', p.preset || 'veryfast', '-profile:v', 'high', '-threads', '2', '-x264-params', 'threads=2',
    '-b:v', p.vBitrate, '-maxrate', p.vBitrate, '-bufsize', p.vBitrate,
    '-g', String(p.fps * 2), '-keyint_min', String(p.fps),
    '-c:a', 'aac', '-b:a', p.aBitrate, '-ar', '48000', '-ac', '2',
    // FLV y no MPEG-TS: la cabecera FLV anuncia audio+video desde el primer
    // byte, así el destino (-c copy, sondeo corto) no pierde el audio.
    '-f', 'flv', 'pipe:1'];
}
// Alimentador de video: decodifica UN archivo en tiempo real (-re) al
// tamaño/formato exacto del codificador. Al terminar, el motor arranca el
// siguiente sin tocar codificador ni destinos.
function feederVideoArgs(file, profile, overlay = null, offsetSec = 0) {
  const p = resolveProfile(profile);
  const seek = offsetSec > 0.5 ? ['-ss', String(Math.floor(offsetSec))] : [];
  if (overlay?.ctaAsset && overlay?.filtro) {
    // Capa de pantalla: segunda entrada = trío CTA animado (bucle 7 s con
    // alfa, sin QR desde 2026-12-15); el filtro lo quema encima.
    // shortest=1 en el overlay: manda el video.
    return ['-hide_banner', '-loglevel', 'error', '-threads', '1', '-re', ...seek, '-i', file,
      '-stream_loop', '-1', '-i', overlay.ctaAsset,
      '-filter_complex', overlay.filtro, '-map', '[v]', '-an', '-f', 'rawvideo', 'pipe:1'];
  }
  const vf = `scale=${p.w}:${p.h}:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=${p.w}:${p.h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${p.fps},format=yuv420p`;
  return ['-hide_banner', '-loglevel', 'error', '-threads', '1', '-re', ...seek, '-i', file,
    '-map', '0:v:0', '-vf', vf, '-an', '-f', 'rawvideo', 'pipe:1'];
}
function feederAudioArgs(file, offsetSec = 0, extra = null) {
  const seek = offsetSec > 0.5 ? ['-ss', String(Math.floor(offsetSec))] : [];
  const base = ['-hide_banner', '-loglevel', 'error', '-re', ...seek, '-i', file];
  const salida = ['-vn', '-c:a', 'pcm_s16le', '-ar', '44100', '-ac', '2', '-f', 's16le', 'pipe:1'];
  // Alerta del Modo Audiencia: tono corto con causa y/o saludo con voz
  // (archivo WAV) mezclados sobre el episodio, que baja a 0.55 mientras
  // suena. Sin extra, el audio va intacto como siempre.
  if (extra?.archivo || extra?.tono) {
    const inputs = [...base];
    const filtros = ['[0:a]volume=0.55[ep]'];
    let n = 1;
    if (extra.tono) { inputs.push('-f', 'lavfi', '-i', 'sine=frequency=880:duration=0.55'); filtros.push(`[${n}:a]volume=0.16,adelay=120|120[tono]`); n += 1; }
    if (extra.archivo) { inputs.push('-i', extra.archivo); filtros.push(`[${n}:a]volume=0.95,adelay=800|800[voz]`); n += 1; }
    const mezcla = ['[ep]', ...(extra.tono ? ['[tono]'] : []), ...(extra.archivo ? ['[voz]'] : [])].join('');
    filtros.push(`${mezcla}amix=inputs=${n}:duration=first:dropout_transition=0:normalize=0[a]`);
    return [...inputs, '-filter_complex', filtros.join(';'), '-map', '[a]', ...salida];
  }
  return [...base, '-map', '0:a:0', ...salida];
}
// Si el video no trae audio, silencio en tiempo real para no desfasar.
function feederSilenceArgs() {
  return ['-hide_banner', '-loglevel', 'error', '-re',
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
    '-c:a', 'pcm_s16le', '-f', 's16le', 'pipe:1'];
}
// Un botón: la emisora recordada manda; si no, la primera de video lista.
function chooseQuickStation(db) {
  const ready = (st) => st && st.source !== 'telefono' && st.videoIds?.length && st.destinationIds?.length;
  return db.stations.find((st) => st.id === db.quickStationId && ready(st))
    || db.stations.find(ready) || null;
}
// URL que lleva el QR: escanear = entrar ya emparejado, sin teclear nada.
function pairUrl(ip, port, code) { return `http://${ip}:${port}/?pair=${encodeURIComponent(code)}`; }
module.exports = { resolveProfile, frameBytes, liveMasterArgs, feederVideoArgs, feederAudioArgs, feederSilenceArgs, chooseQuickStation, pairUrl, phoneMasterArgs, capacityVerdict, profileMbps, PRESETS, PROFILES, timingSafeEqualStr, encryptKey, decryptKey, redact, last4, isPrivateIp, lanIpsFrom, validateDestination, joinRtmp, masterArgs, destArgs };
