'use strict';
// Capa de pantalla tipo OBS (orden del fundador 2026-12-13: «constrúyelo,
// esto es potentísimo»): desde 2026-12-15 22:18 ET sin QR (orden «Aplícalo
// al directo y quita el QR»): trío CTA animado 👍 + SUBSCRIBE + 🔔 estilo
// Talk English (asset cta-trio.mov con alfa, bucle 7 s) quemado por
// el alimentador ffmpeg de cada episodio. Cambia solo al cambiar de video,
// sin reiniciar codificador ni destinos. Si algo falla, el motor emite sin
// capa: el overlay jamás tumba la emisora.
//
// Posición del trío (Guardián de la Cara, verificado sobre frame real
// módulo 44): ARRIBA EN EL CENTRO en horizontal, entre título (izquierda)
// y contador FRASE (derecha), sobre la onda y entre las cabezas; con
// barra de meta Audiencia baja justo debajo de ella. En vertical arriba
// en el centro en zona segura (bajo la UI de la plataforma), sin tapar
// handle ni subtítulos. Sin QR ni texto «Escanea» en ningún perfil.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { pesoDeFecha } = require('./queue');
const qrcode = require('../public/qrcode.js'); // generador QR ya vendorizado (MIT, Arase)

const CANAL_YOUTUBE = 'https://www.youtube.com/@keloenglish';
const ETIQUETA_QR = 'SUBSCRIBE · YouTube @keloenglish'; // sin QR desde 2026-12-15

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
function layout(w, h, opts = {}) {
  const s = Math.min(w / 1280, h / 720);
  const r = (n) => Math.max(2, Math.round(n * s));
  const vertical = h > w;
  // Con la barra de meta del Modo Audiencia (arriba centro) la tarjeta
  // baja justo debajo de ella y encoge un poco para no pisar la onda.
  const conMeta = !vertical && !!opts.conMeta;
  const qrCard = conMeta ? { w: r(138), h: r(180) } : { w: r(150), h: r(196) };
  const banner = { x: r(24), h: r(82) };
  banner.w = vertical ? w - r(48) : Math.min(r(640), w - r(24) - qrCard.w - r(48));
  banner.y = h - r(186);
  // Solo QR (03:29 ET), arriba centro en horizontal (03:55 ET: abajo a la
  // derecha tapaba la pastilla de Rose); en vertical, arriba a la derecha.
  qrCard.x = vertical ? w - r(24) - qrCard.w : Math.round((w - qrCard.w) / 2);
  qrCard.y = vertical ? r(24) : (conMeta ? r(58) : r(14));
  // Trío CTA: horizontal ~21% del ancho arriba centro; vertical 56% del
  // ancho en zona segura superior. Asset 560×140 (4:1).
  const ctaW = vertical ? Math.round(w * 0.56) : r(264);
  const cta = { w: ctaW, h: Math.round(ctaW / 4), x: Math.round((w - ctaW) / 2),
    y: vertical ? Math.round(h * 0.075) : (conMeta ? r(58) : r(12)) };
  return {
    s, banner, cta,
    qrCard,
    qr: { x: qrCard.x + r(12), y: qrCard.y + r(10), lado: qrCard.w - r(24) },
    tituloPx: r(29), linea2Px: r(18), etiquetaPx: r(15),
    maxTitulo: Math.max(14, Math.floor((banner.w - r(44)) / (r(29) * 0.52))),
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
    // Chip del tren abajo a la derecha (zona de torsos): arriba en el
    // centro rozaría frentes; aquí no tapa caras ni subtítulos.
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
  const L = layout(p.w, p.h, { conMeta: !!spec.audiencia?.meta }), b = L.banner;
  const vino = '0x3d0a1a@0.90', dorado = '0xc9a24b', marfil = '0xf7f1e3';
  const partes = [
    `[0:v]scale=${p.w}:${p.h}:force_original_aspect_ratio=decrease:flags=fast_bilinear,pad=${p.w}:${p.h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${p.fps}[base]`,
    `[1:v]scale=${L.cta.w}:${L.cta.h}:flags=bilinear,format=rgba[cta]`,
  ];
  if (spec.soloAudiencia) {
    // Capa CTA apagada pero Modo Audiencia jugando: solo su tarjeta.
    partes.push('[base][cta]overlay=x=-10000:y=-10000:shortest=1[conqr]');
  } else {
    // Solo trío CTA animado (orden 2026-12-15 22:18 ET): sin QR ni banner.
    partes.push(`[base][cta]overlay=x=${L.cta.x}:y=${L.cta.y}:shortest=1[conqr]`);
  }
  const aud = filtrosAudiencia(p, spec.audiencia, fuente);
  if (!fuente) { partes.push(`[conqr]${aud.length ? aud.join(',') + ',' : ''}format=yuv420p[v]`); return partes.join(';'); }
  const ff = `fontfile='${escFuente(fuente)}'`;
  const tx = b.x + Math.round(24 * L.s);
  // Título largo: se encoge la letra antes que cortarlo (Guardián de la
  // Cara: nada de texto montado ni cortado en bordes).
  const titulo = spec.banner?.titulo || '';
  const tituloPx = titulo.length > L.maxTitulo
    ? Math.max(Math.round(19 * L.s), Math.floor(L.tituloPx * L.maxTitulo / titulo.length)) : L.tituloPx;
  const maxTitulo = Math.floor(L.maxTitulo * L.tituloPx / tituloPx);
  const textos = []; // el trío ya lleva su texto quemado en el asset
  const extra = [...textos, ...aud];
  partes.push(`[conqr]${extra.length ? extra.join(',') + ',' : ''}format=yuv420p[v]`);
  return partes.join(';');
}

// Prepara todo para un episodio: destino QR, banner y PNG del QR en disco
// (cacheado por URL). Lanza si algo falla; el motor captura y emite sin capa.
function prepararOverlay({ dataDir, videos = [], actual = null, ahora = Date.now() }) {
  const destino = elegirDestinoQR(videos, actual?.id || null, ahora);
  const banner = datosBanner(actual, ahora);
  const dir = path.join(dataDir, 'overlay');
  fs.mkdirSync(dir, { recursive: true });
  // Asset del trío animado (bucle 7 s con alfa) en data/overlay: data/
  // nunca lo toca el autoactualizador. La copia canónica vive en el repo
  // (stream-bridge/assets/cta-trio.mov, la baja el autoactualizador) y se
  // siembra sola a data/ la primera vez o si se borró. Si ni así existe,
  // lanza y el motor emite sin capa (jamás QR de repuesto).
  const ctaAsset = path.join(dir, 'cta-trio.mov');
  if (!fs.existsSync(ctaAsset)) {
    const canonico = path.join(__dirname, '..', 'assets', 'cta-trio.mov');
    if (!fs.existsSync(canonico)) throw new Error('falta asset cta-trio.mov');
    fs.copyFileSync(canonico, ctaAsset);
  }
  return { ...destino, etiqueta: ETIQUETA_QR, banner, qrPng: null, ctaAsset };
}
module.exports = { CANAL_YOUTUBE, ETIQUETA_QR, youtubeValida, limpiarTitulo, elegirDestinoQR,
  datosBanner, truncar, qrPng, buscarFuente, layout, filtroOverlay, filtrosAudiencia, prepararOverlay };
