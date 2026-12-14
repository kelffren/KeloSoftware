'use strict';
// Capa de pantalla tipo OBS (orden del fundador 2026-12-13: «constrúyelo,
// esto es potentísimo»): QR + banner premium encima del video, quemados por
// el alimentador ffmpeg de cada episodio. Cambia solo al cambiar de video,
// sin reiniciar codificador ni destinos. Si algo falla, el motor emite sin
// capa: el overlay jamás tumba la emisora.
//
// Posición (corregida 2026-12-14 sobre frame real Día 6 en directo): los
// subtítulos quemados de la narración ocupan 2-3 líneas y su primera línea
// sube hasta ~y=580 en 720p; el banner anterior (y=534, fondo 616) la tapaba.
// Por eso el banner va a la IZQUIERDA en zona de torsos, con el fondo en
// y=558: por encima de la primera línea de subtítulos y por debajo de las
// caras y del chip de decisión del episodio. Si la tarjeta del Modo
// Audiencia está en pantalla, el banner se oculta (la tarjeta manda) y
// queda solo el QR abajo a la DERECHA.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { pesoDeFecha } = require('./queue');
const qrcode = require('../public/qrcode.js'); // generador QR ya vendorizado (MIT, Arase)

const CANAL_YOUTUBE = 'https://www.youtube.com/@keloenglish';
const ETIQUETA_QR = 'Escanea · video completo';

// Solo enlaces de YouTube de verdad: el QR nunca apunta a otra cosa.
function youtubeValida(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    if (u.protocol !== 'https:') return null;
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (!['youtube.com', 'youtu.be'].includes(host)) return null;
    return u.href;
  } catch { return null; }
}
function limpiarTitulo(raw) {
  const t = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  return t || null;
}
// Destino del QR: 1) video en impulso 🔥 (×3/×2) con enlace, el de más peso
// y más nuevo; 2) el que suena si tiene enlace; 3) el canal.
function elegirDestinoQR(videos = [], actualId = null, ahora = Date.now()) {
  const conLink = (videos || []).filter((v) => v && youtubeValida(v.youtube));
  const impulso = conLink
    .map((v) => ({ v, peso: pesoDeFecha(v.fecha, ahora) }))
    .filter((x) => x.peso > 1)
    .sort((a, b) => b.peso - a.peso || Date.parse(b.v.fecha || 0) - Date.parse(a.v.fecha || 0));
  if (impulso.length)
    return { url: youtubeValida(impulso[0].v.youtube), tipo: 'impulso', titulo: limpiarTitulo(impulso[0].v.titulo) };
  const actual = conLink.find((v) => v.id === actualId);
  if (actual) return { url: youtubeValida(actual.youtube), tipo: 'actual', titulo: limpiarTitulo(actual.titulo) };
  return { url: CANAL_YOUTUBE, tipo: 'canal', titulo: null };
}
// Banner del episodio que suena. Sin título conocido: genérico de marca.
function datosBanner(actual, ahora = Date.now()) {
  const titulo = limpiarTitulo(actual?.titulo);
  const peso = pesoDeFecha(actual?.fecha, ahora);
  if (!titulo) return { titulo: 'KELO Academy', linea2: 'Inglés para Ganar Más · Video completo en YouTube', estreno: false, peso };
  return {
    titulo,
    linea2: peso === 3 ? 'ESTRENO · Video completo en YouTube' : 'Video completo en YouTube',
    estreno: peso === 3, peso,
  };
}
function truncar(texto, max) {
  const t = String(texto || '');
  return t.length <= max ? t : t.slice(0, Math.max(1, max - 1)).trimEnd() + '…';
}

// --- QR -> PNG sin dependencias (zlib de Node + CRC32 propio) ---
const CRC_TABLA = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (const b of buf) c = CRC_TABLA[(c ^ b) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunkPng(tipo, datos) {
  const len = Buffer.alloc(4); len.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([len, cuerpo, crc]);
}
function qrPng(url, px = 252) {
  const qr = qrcode(0, 'M'); // tipo 0 = tamaño automático según el enlace
  qr.addData(String(url)); qr.make();
  const n = qr.getModuleCount(), quiet = 2, total = n + quiet * 2;
  const escala = Math.max(1, Math.floor(px / total));
  const lado = total * escala;
  const raw = Buffer.alloc(lado * (1 + lado * 3));
  for (let y = 0; y < lado; y++) {
    const fila = y * (1 + lado * 3); raw[fila] = 0;
    const modY = Math.floor(y / escala) - quiet;
    for (let x = 0; x < lado; x++) {
      const modX = Math.floor(x / escala) - quiet;
      const oscuro = modY >= 0 && modY < n && modX >= 0 && modX < n && qr.isDark(modY, modX);
      const v = oscuro ? 0x1a : 0xff; // casi negro cálido sobre blanco
      const o = fila + 1 + x * 3; raw[o] = v; raw[o + 1] = v; raw[o + 2] = v;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(lado, 0); ihdr.writeUInt32BE(lado, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 bits, RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunkPng('IHDR', ihdr), chunkPng('IDAT', zlib.deflateSync(raw)), chunkPng('IEND', Buffer.alloc(0)),
  ]);
}

// Fuente para drawtext: la primera que exista en la PC (Windows primero,
// que es donde vive el puente). Sin fuente: banner sin texto, QR intacto.
const FUENTES = [
  'C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf', 'C:/Windows/Fonts/calibrib.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
  '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
];
function buscarFuente(existe = fs.existsSync) { return FUENTES.find((f) => { try { return existe(f); } catch { return false; } }) || null; }

// Geometría según perfil. s = escala respecto a 1280×720.
function layout(w, h) {
  const s = Math.min(w / 1280, h / 720);
  const r = (n) => Math.max(2, Math.round(n * s));
  const vertical = h > w;
  const qrCard = { w: r(150), h: r(196) };
  qrCard.x = w - r(24) - qrCard.w;
  const banner = { x: r(24), h: r(72) };
  banner.w = vertical ? w - r(48) : Math.min(r(640), w - r(24) - qrCard.w - r(48));
  banner.y = h - r(234); // fondo en h-162 (558 en 720p): libre la 1ª línea de subtítulos
  qrCard.y = vertical ? banner.y - qrCard.h - r(16) : h - r(24) - qrCard.h;
  return {
    s, banner,
    qrCard,
    qr: { x: qrCard.x + r(12), y: qrCard.y + r(10), lado: qrCard.w - r(24) },
    tituloPx: r(24), linea2Px: r(16), etiquetaPx: r(15),
    maxTitulo: Math.max(14, Math.floor((banner.w - r(44)) / (r(24) * 0.58))),
  };
}
const escTexto = (t) => String(t).replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'").replace(/%/g, '\\%');
const escFuente = (f) => String(f).replace(/\\/g, '/').replace(/:/g, '\\:');

// Filtro ffmpeg completo del alimentador: escala+pad del video, banner
// vino/dorado/marfil y tarjeta QR encima. Entrada 0 = video, 1 = PNG QR.
// Tarjeta del Modo Audiencia (reto/votación/resultado/alerta/anuncio) +
// barra de meta + tren de impulso. Geometría: tarjeta abajo a la izquierda
// ENCIMA del banner (zona de torsos, fuera de caras y subtítulos), meta
// arriba en el centro entre las pastillas. Guardián de la Cara: la tarjeta
// nunca entra en la zona alta de caras ni en la franja de subtítulos.
function filtrosAudiencia(p, aud, fuente) {
  if (!aud || (!aud.tarjeta && !aud.tren && !aud.meta)) return [];
  const s = Math.min(p.w / 1280, p.h / 720), r = (n) => Math.max(2, Math.round(n * s));
  const vino = '0x3d0a1a@0.92', dorado = '0xc9a24b', marfil = '0xf7f1e3';
  const out = [];
  if (aud.meta) {
    const w = r(440), x = Math.round((p.w - w) / 2), y = r(12), h = r(38);
    const lleno = Math.round(w * Math.min(100, aud.meta.pct || 0) / 100);
    out.push(`drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${vino}:t=fill`,
      `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${dorado}@0.95:t=2`);
    if (lleno > 4) out.push(`drawbox=x=${x}:y=${y}:w=${lleno}:h=${h}:color=${dorado}@0.55:t=fill`);
    if (fuente) out.push(`drawtext=fontfile='${escFuente(fuente)}':text='${escTexto(`META ${aud.meta.actual}/${aud.meta.objetivo} ${aud.meta.tipo}`)}':fontsize=${r(19)}:fontcolor=${marfil}:x=${x}+(${w}-text_w)/2:y=${y + r(8)}`);
  }
  if (aud.tren && fuente) {
    // Chip del tren encima de la tarjeta QR (derecha, zona de torsos):
    // arriba en el centro rozaría frentes; aquí no tapa caras ni subtítulos.
    const w = r(150), x = p.w - r(24) - w, y = p.h - r(268);
    out.push(`drawbox=x=${x}:y=${y}:w=${w}:h=${r(52)}:color=${vino}:t=fill`,
      `drawbox=x=${x}:y=${y}:w=${w}:h=${r(52)}:color=${dorado}@0.95:t=2`,
      `drawtext=fontfile='${escFuente(fuente)}':text='TREN IMPULSO':fontsize=${r(14)}:fontcolor=${dorado}:x=${x}+(${w}-text_w)/2:y=${y + r(6)}`,
      `drawtext=fontfile='${escFuente(fuente)}':text='NIVEL ${aud.tren.nivel}':fontsize=${r(20)}:fontcolor=${marfil}:x=${x}+(${w}-text_w)/2:y=${y + r(26)}`);
  }
  const t = aud.tarjeta;
  if (t) {
    const x = r(24), w = Math.min(r(760), p.w - r(48)), h = r(176), y = p.h - r(374);
    out.push(`drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${vino}:t=fill`,
      `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${dorado}@0.95:t=2`,
      `drawbox=x=${x}:y=${y}:w=${Math.max(4, r(7))}:h=${h}:color=${dorado}:t=fill`);
    if (fuente) {
      const ff = `fontfile='${escFuente(fuente)}'`, tx = x + r(24);
      const maxC = Math.max(20, Math.floor((w - r(120)) / (r(24) * 0.52)));
      out.push(`drawtext=${ff}:text='${escTexto(truncar(t.titulo, maxC))}':fontsize=${r(21)}:fontcolor=${dorado}:x=${tx}:y=${y + r(14)}`);
      (t.lineas || []).slice(0, 4).forEach((linea, i) => {
        out.push(`drawtext=${ff}:text='${escTexto(truncar(linea, maxC))}':fontsize=${r(24)}:fontcolor=${marfil}:x=${tx}:y=${y + r(48 + i * 32)}`);
      });
      if (t.cuentaAtrasSeg != null) {
        // Cuenta atrás viva dentro de ffmpeg: el alimentador arranca con la
        // ronda, así que t=0 es el inicio y no hay que reiniciar por segundo.
        out.push(`drawtext=${ff}:text='%{eif\\:max(0\\,${Math.round(t.cuentaAtrasSeg)}-t)\\:d}':fontsize=${r(44)}:fontcolor=${dorado}:x=${x + w - r(84)}:y=${y + r(12)}`);
      }
    }
  }
  return out;
}
function filtroOverlay(p, spec, fuente) {
  const L = layout(p.w, p.h), b = L.banner, c = L.qrCard;
  const vino = '0x3d0a1a@0.90', dorado = '0xc9a24b', marfil = '0xf7f1e3';
  const partes = [
    `[0:v]scale=${p.w}:${p.h}:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=${p.w}:${p.h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${p.fps}[base]`,
    `[1:v]scale=${L.qr.lado}:${L.qr.lado}:flags=neighbor[qr]`,
  ];
  if (spec.soloAudiencia) {
    // Capa QR/banner apagada pero Modo Audiencia jugando: solo su tarjeta.
    partes.push('[base][qr]overlay=x=-10000:y=-10000:shortest=1[conqr]');
  } else {
    const conTarjeta = !!(spec.audiencia && spec.audiencia.tarjeta);
    partes.push(
      (conTarjeta ? '[base]null' :
      `[base]drawbox=x=${b.x}:y=${b.y}:w=${b.w}:h=${b.h}:color=${vino}:t=fill` +
      `,drawbox=x=${b.x}:y=${b.y}:w=${b.w}:h=${b.h}:color=${dorado}@0.95:t=2` +
      `,drawbox=x=${b.x}:y=${b.y}:w=${Math.max(4, Math.round(7 * L.s))}:h=${b.h}:color=${dorado}:t=fill`) +
      `,drawbox=x=${c.x}:y=${c.y}:w=${c.w}:h=${c.h}:color=0xf7f1e3@0.96:t=fill` +
      `,drawbox=x=${c.x}:y=${c.y}:w=${c.w}:h=${c.h}:color=${dorado}@0.95:t=2[bg]`,
      `[bg][qr]overlay=x=${L.qr.x}:y=${L.qr.y}:shortest=1[conqr]`);
  }
  const aud = filtrosAudiencia(p, spec.audiencia, fuente);
  if (!fuente) { partes.push(`[conqr]${aud.length ? aud.join(',') + ',' : ''}format=yuv420p[v]`); return partes.join(';'); }
  const ff = `fontfile='${escFuente(fuente)}'`;
  const tx = b.x + Math.round(24 * L.s);
  // Título largo: se encoge la letra antes que cortarlo (Guardián de la
  // Cara: nada de texto montado ni cortado en bordes).
  const titulo = spec.banner.titulo;
  const tituloPx = titulo.length > L.maxTitulo
    ? Math.max(Math.round(19 * L.s), Math.floor(L.tituloPx * L.maxTitulo / titulo.length)) : L.tituloPx;
  const maxTitulo = Math.floor(L.maxTitulo * L.tituloPx / tituloPx);
  const bannerTextos = (spec.soloAudiencia || (spec.audiencia && spec.audiencia.tarjeta)) ? [] : [
    `drawtext=${ff}:text='${escTexto(truncar(titulo, maxTitulo))}':fontsize=${tituloPx}:fontcolor=${marfil}:x=${tx}:y=${b.y + Math.round(10 * L.s)}`,
    `drawtext=${ff}:text='${escTexto(spec.banner.linea2)}':fontsize=${L.linea2Px}:fontcolor=${dorado}:x=${tx}:y=${b.y + Math.round(42 * L.s)}`,
  ];
  const textos = [...bannerTextos, ...(spec.soloAudiencia ? [] : [
    `drawtext=${ff}:text='Escanea':fontsize=${L.etiquetaPx}:fontcolor=0x3d0a1a:x=${c.x}+(${c.w}-text_w)/2:y=${L.qr.y + L.qr.lado + Math.round(7 * L.s)}`,
    `drawtext=${ff}:text='video completo':fontsize=${L.etiquetaPx}:fontcolor=0x3d0a1a:x=${c.x}+(${c.w}-text_w)/2:y=${L.qr.y + L.qr.lado + Math.round(29 * L.s)}`,
  ])];
  partes.push(`[conqr]${[...textos, ...aud].join(',')},format=yuv420p[v]`);
  return partes.join(';');
}

// Prepara todo para un episodio: destino QR, banner y PNG del QR en disco
// (cacheado por URL). Lanza si algo falla; el motor captura y emite sin capa.
function prepararOverlay({ dataDir, videos = [], actual = null, ahora = Date.now() }) {
  const destino = elegirDestinoQR(videos, actual?.id || null, ahora);
  const banner = datosBanner(actual, ahora);
  const dir = path.join(dataDir, 'overlay');
  fs.mkdirSync(dir, { recursive: true });
  const hash = crypto.createHash('sha256').update(destino.url).digest('hex').slice(0, 16);
  const qrPngPath = path.join(dir, `qr-${hash}.png`);
  if (!fs.existsSync(qrPngPath)) fs.writeFileSync(qrPngPath, qrPng(destino.url));
  return { ...destino, etiqueta: ETIQUETA_QR, banner, qrPng: qrPngPath };
}
module.exports = { CANAL_YOUTUBE, ETIQUETA_QR, youtubeValida, limpiarTitulo, elegirDestinoQR,
  datosBanner, truncar, qrPng, buscarFuente, layout, filtroOverlay, filtrosAudiencia, prepararOverlay };
