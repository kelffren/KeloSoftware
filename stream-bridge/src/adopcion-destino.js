'use strict';
// Adopción de un destino (clave de Llaves Seguras) a UNA emisora
// concreta (prueba A/B 6 emisoras YouTube, orden del fundador
// 2026-12-14 19:24 ET).
//
// Sin emisora indicada manda el comportamiento de siempre (la emisora
// principal/rápida adopta el destino; eso lo hace server.js). Con
// emisora indicada (slug, id o nombre) el destino queda SOLO en esa
// emisora: se retira de cualquier otra (incluida la principal) y nunca
// entra en la principal por defecto. Si la emisora no existe se crea
// preparada: slug como id estable, perfil indicado (480p por defecto,
// el de la prueba de 6 emisoras), sin videos todavía y deseada
// encendida, para que al asignarle videos salga sola. No se toca
// quickStationId: la principal sigue siendo la principal.

const { PROFILES } = require('./lib');

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

// «Podcast Rose» -> «podcast-rose»; «YouTube — Podcast Rose» no se
// slugifica aquí (eso es nombre de destino, no de emisora).
function slugificar(texto) {
  return String(texto || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function buscarEmisora(db, emisora) {
  const buscado = String(emisora || '').trim();
  if (!buscado) return null;
  const slug = slugificar(buscado);
  return (db.stations || []).find((s) =>
    s.id === buscado || s.slug === buscado || s.slug === slug ||
    slugificar(s.name) === slug) || null;
}

// Nombre legible para una emisora nueva a partir del slug:
// «podcast-rose» -> «Podcast Rose».
function nombreDesdeSlug(slug) {
  return slug.split('-').filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ') || slug;
}

// Asigna destId solo a la emisora indicada, creándola si no existe.
// Devuelve {station, creada, retiradaDe:[stationId...]}.
// Lanza si el slug/perfil no son válidos (antes de tocar nada).
function asignarDestinoAEmisora(db, destId, { emisora, perfil, nombreEmisora } = {}) {
  const slug = slugificar(emisora);
  if (!slug || !SLUG_RE.test(slug))
    throw new Error('emisora destino no válida: usa un slug como podcast-rose');
  if (perfil && !PROFILES[perfil])
    throw new Error(`perfil no válido: ${perfil} (válidos: ${Object.keys(PROFILES).join(', ')})`);
  if (!Array.isArray(db.stations)) db.stations = [];

  let station = buscarEmisora(db, emisora);
  let creada = false;
  if (!station) {
    station = {
      id: slug, slug,
      name: String(nombreEmisora || '').trim().slice(0, 80) || nombreDesdeSlug(slug),
      source: 'video',
      profile: perfil || 'horizontal480',
      loop: true, shuffle: true, overlay: true, maxMinutes: 0,
      videoIds: [], destinationIds: [],
      autoStart: 'encendido', // preparada: al darle videos sale sola
    };
    db.stations.push(station);
    creada = true;
  } else {
    if (!station.slug) station.slug = slug;
    // Perfil indicado se aplica a la emisora existente; server.js
    // rechaza antes si está en vivo con otro perfil (no se cambia
    // el codificador en mitad de un directo).
    if (perfil) station.profile = perfil;
  }

  const retiradaDe = [];
  for (const s of db.stations) {
    if (!Array.isArray(s.destinationIds)) s.destinationIds = [];
    if (s.id !== station.id && s.destinationIds.includes(destId)) {
      s.destinationIds = s.destinationIds.filter((x) => x !== destId);
      retiradaDe.push(s.id);
    }
  }
  if (!station.destinationIds.includes(destId)) station.destinationIds.push(destId);
  return { station, creada, retiradaDe };
}

module.exports = { asignarDestinoAEmisora, buscarEmisora, slugificar, nombreDesdeSlug, SLUG_RE };
