'use strict';
// Separar directos (orden del fundador 2026-12-16 22:24 ET): con un botón,
// cada emisora queda asignada a UN podcast/formato y el DJ solo elige videos
// de ese formato para esa emisora. Al pulsar de nuevo («Mezclar todo») se
// vuelve a la mezcla de siempre. El estado vive en db.separar (sobrevive
// reinicios); este módulo solo clasifica y decide, no toca la emisión.

const FORMATOS = {
  rose: 'Rose · Inglés que paga',
  alberson: 'Alberson · Pronunciación',
  familia: 'Familia KELO · Gramática',
  historias: 'Historias Slow English',
  dias: 'Días en la calle',
  reels: 'Reels de Instagram',
  cantando: 'KELO Cantando',
  ainara: 'Ainara · Historias de la bebé',
  deivid: 'Podcast Deivid · Solo escuchando',
  otro: 'Otros videos',
};

// Asignación por slug de emisora (la principal no tiene slug: 'servidor1').
// Temáticas Rose: mismo podcast, subconjunto por tema (nunca otro podcast).
const ASIGNACION = {
  'servidor1': 'historias',          // Mi directo: historias (sin reels en separado)
  'podcast-rose': 'rose',
  'frases-trabajo': 'alberson',
  'banco-dinero': 'rose-dinero',
  'casa-mudanza': 'rose-casa',
  'salud-familia': 'familia',
  'calle-usa': 'dias',
  'viaje-aeropuerto': 'rose-viaje',
  'cantando': 'cantando',
  'pruebas': 'historias',
  'ainara': 'ainara',
  'podcast-deivid': 'deivid',
};

const ETIQUETAS = {
  ...FORMATOS,
  'rose-dinero': 'Rose · dinero y banco',
  'rose-casa': 'Rose · casa y mudanza',
  'rose-viaje': 'Rose · viaje y aeropuerto',
};

// Temas dentro de Rose por palabras del nombre/museId (sin inventar: solo
// clasifica lo que el propio nombre declara).
const TEMAS_ROSE = {
  'rose-dinero': ['banco', 'deposito', 'depósito', 'tarjeta', 'remesa', 'impuestos',
    'fraude', 'membresia', 'membresía', 'supermercado', 'sueldo', 'dealer',
    'dinero'],
  'rose-casa': ['mudanza', 'vecino', 'internet', 'plomero', 'apartamento', 'renta',
    'casa', 'cerrajero', 'fumigacion', 'fumigación', 'jardineria', 'jardinería',
    'limpieza', 'ninera', 'niñera', 'aire'],
  'rose-viaje': ['aeropuerto', 'hotel', 'equipaje', 'grua', 'grúa', 'carro', 'licencia',
    'manejo', 'multa', 'peaje', 'gasolinera', 'llantas', 'viaje', 'tour'],
};

function textoVideo(v) {
  return `${v?.museId || ''} ${v?.name || ''}`.toLowerCase();
}

// Formato de un video de la bolsa, desde su museId/nombre/fuente reales.
function clasificar(v) {
  if (!v || typeof v !== 'object') return 'otro';
  const s = textoVideo(v);
  if (v.source === 'instagram' || s.startsWith('ig-')) return 'reels';
  if (s.includes('deivid')) return 'deivid';
  if (s.includes('ingles-que-paga')) return 'rose';
  if (s.includes('alberson')) return 'alberson';
  if (s.includes('familia-')) return 'familia';
  if (s.includes('ainara')) return 'ainara';
  if (s.includes('kelo-ep') || s.includes('cap.')) return 'historias';
  if (s.includes('kelo-dia')) return 'dias';
  if (s.includes('cantando')) return 'cantando';
  return 'otro';
}

// ¿Este video puede sonar en una emisora asignada a `asignado`?
function permitido(v, asignado) {
  if (!asignado) return true;
  const f = clasificar(v);
  if (asignado.startsWith('rose-')) {
    if (f !== 'rose') return false;
    const s = textoVideo(v);
    return (TEMAS_ROSE[asignado] || []).some((k) =>
      new RegExp(`(^|[^a-záéíóúñ])${k}([^a-záéíóúñ]|$)`).test(s));
  }
  return f === asignado;
}

// Clave única de contenido para contar horas sin duplicar versiones
// (módulo 22 v1 y ligero720 son el mismo módulo).
function claveContenido(v) {
  const f = clasificar(v);
  const s = textoVideo(v);
  const m = s.match(/(?:modulo-|mod|pieza|regla|ep|dia)0*(\d+)/);
  if (m && ['rose', 'alberson', 'familia', 'historias', 'dias'].includes(f))
    return `${f}-${m[1]}`;
  return v?.museId || v?.name || String(v?.id || '');
}

// Horas únicas disponibles para una asignación (sin contar duplicados).
function horasDe(videos, asignado) {
  const unicos = new Map();
  for (const v of videos || []) {
    if (!permitido(v, asignado)) continue;
    const k = claveContenido(v);
    const prev = unicos.get(k);
    if (!prev || (v.durationSec || 0) > (prev.durationSec || 0)) unicos.set(k, v);
  }
  const seg = [...unicos.values()].reduce((s, v) => s + (Number(v.durationSec) || 0), 0);
  return { piezas: unicos.size, horas: Math.round(seg / 360) / 10, segundos: seg };
}

// Asignación efectiva de una emisora (slug manda; principal = servidor1).
function asignacionDe(emisora, estado) {
  const clave = emisora?.slug || emisora?.id || 'servidor1';
  return estado?.asignacion?.[clave] || ASIGNACION[clave] || 'historias';
}

// ¿El modo separado está activo para esta emisora? `solo` permite verificar
// primero en una emisora antes de activar en todas.
function activoPara(emisora, estado) {
  if (!estado?.activo) return false;
  if (Array.isArray(estado.solo) && estado.solo.length) {
    const clave = emisora?.slug || emisora?.id;
    return estado.solo.includes(clave);
  }
  return true;
}

// Claves canónicas que el DJ NO puede elegir para esta emisora en separado
// (todo lo que no sea de su formato). claveCanonica viene de dj.js.
function clavesExcluidas(videos, asignado, claveCanonica) {
  const fuera = new Set();
  for (const v of videos || []) {
    if (!permitido(v, asignado)) fuera.add(claveCanonica(v));
  }
  return fuera;
}

// Resumen para el panel: canal -> podcast -> horas, en lenguaje claro.
function resumen({ videos = [], emisoras = [], estado = {} } = {}) {
  return {
    activo: !!estado.activo,
    solo: Array.isArray(estado.solo) ? estado.solo : null,
    desde: estado.desde || null,
    canales: emisoras.map((e) => {
      const asignado = asignacionDe(e, estado);
      const h = horasDe(videos, asignado);
      return {
        id: e.id, slug: e.slug || null, canal: e.name || e.id,
        formato: asignado, podcast: ETIQUETAS[asignado] || asignado,
        piezas: h.piezas, horas: h.horas, enVivo: !!e.activa,
        separado: activoPara(e, estado),
      };
    }),
  };
}

module.exports = { FORMATOS, ETIQUETAS, ASIGNACION, TEMAS_ROSE, clasificar,
  permitido, claveContenido, horasDe, asignacionDe, activoPara,
  clavesExcluidas, resumen };
