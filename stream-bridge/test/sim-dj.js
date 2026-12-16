'use strict';
// Simulación DJ Overdrive ≥12 h. Uso:
//   node test/sim-dj.js [ruta/db.json] [horas]
// Con db.json real del servidor usa su catálogo y bolsas tal cual
// (solo lectura: id, museId, nombre, durationSec, stations[].videoIds).
// Sin db.json usa la FIXTURE EQUIVALENTE documentada abajo: mismos totales
// medidos en el servidor el 2026-12-14 (37 entradas, 31 clips únicos,
// 306,6 min únicos, bolsas temáticas solapadas de 5-14), duraciones
// plausibles por tema ajustadas para sumar exactamente 306,6 min.
// La fixture NO son las duraciones reales clip a clip (sin acceso SSH al
// OVH en esta sesión): los números exactos de producción salen corriendo
// este mismo script contra el db.json real.
const fs = require('node:fs');
const { DJ, claveCanonica } = require('../src/dj');

function fixture() {
  // [tema, duraciones sec] — 31 clips únicos, suma ajustada a 18.396 s.
  const temas = [
    ['historia', [612, 540, 720, 588, 660, 504, 696]],
    ['podcast', [1080, 1020, 1140, 960, 1080]],
    ['frases', [300, 360, 270, 420, 330, 390]],
    ['calle', [540, 600, 480, 660]],
    ['cantando', [330, 390, 300]],
    ['banco', [570, 630]],
    ['casa', [540, 600]],
    ['viaje', [660]],
    ['salud', [600]],
  ];
  const videos = []; const porTema = {};
  for (const [tema, durs] of temas) {
    porTema[tema] = durs.map((d, i) => {
      const v = { id: `${tema}-${i + 1}`, museId: `${tema}-${i + 1}`,
        name: `${tema} ${i + 1}`, durationSec: d };
      videos.push(v); return v.id;
    });
  }
  const total = videos.reduce((s, v) => s + v.durationSec, 0);
  videos[videos.length - 1].durationSec += 18396 - total; // 306,6 min exactos
  // 6 duplicados como en el servidor: mismo clip, museId con sufijo.
  const dups = [['historia-1', '-ahora-1410'], ['historia-2', '-siguiente-1410'],
    ['podcast-1', '-v1'], ['podcast-2', '-v2'], ['frases-1', '-ahora-1410'], ['calle-1', '-v1']];
  for (const [base, sufijo] of dups) {
    const orig = videos.find((v) => v.id === base);
    videos.push({ id: `${base}${sufijo}`, museId: `${base}${sufijo}`,
      name: orig.name, durationSec: orig.durationSec });
  }
  const H = porTema.historia, P = porTema.podcast, F = porTema.frases, C = porTema.calle;
  const emisoras = [
    { id: 'principal', slug: null, name: 'Historias', videoIds: [...H, P[0], P[1], C[0], C[1], porTema.banco[0], porTema.salud[0], 'historia-1-ahora-1410'] },
    { id: 'podcast-rose', slug: 'podcast-rose', name: 'Podcast Rose', videoIds: [...P, H[0], 'podcast-1-v1'] },
    { id: 'frases-trabajo', slug: 'frases-trabajo', name: 'Frases trabajo', videoIds: [...F, porTema.banco[0], porTema.banco[1]] },
    { id: 'calle-usa', slug: 'calle-usa', name: 'Calle USA', videoIds: [...C, H[1], H[2], porTema.viaje[0]] },
    { id: 'cantando', slug: 'cantando', name: 'Cantando', videoIds: [...porTema.cantando, F[0], F[1]] },
    { id: 'pruebas', slug: 'pruebas', name: 'Pruebas', videoIds: [H[0], H[1], H[2], H[3], P[2], P[3], F[2], F[3], C[2], C[3], 'historia-2-siguiente-1410', 'frases-1-ahora-1410'] },
    { id: 'banco-dinero', slug: 'banco-dinero', name: 'Banco dinero', videoIds: [...porTema.banco, F[4], F[5], H[4], H[5]] },
    { id: 'casa-mudanza', slug: 'casa-mudanza', name: 'Casa mudanza', videoIds: [...porTema.casa, H[5], H[6], C[3], porTema.salud[0]] },
    { id: 'viaje-aeropuerto', slug: 'viaje-aeropuerto', name: 'Viaje aeropuerto', videoIds: [porTema.viaje[0], C[0], C[1], H[3], H[4], F[0]] },
    { id: 'salud-familia', slug: 'salud-familia', name: 'Salud familia', videoIds: [porTema.salud[0], porTema.casa[0], H[2], H[6], F[1], F[2]] },
  ];
  return { videos, emisoras };
}

function desdeDb(db) {
  const videos = (db.videos || []).map((v) => ({ id: v.id, museId: v.museId,
    name: v.name, durationSec: v.durationSec, fecha: v.fecha }));
  const emisoras = (db.stations || []).filter((s) => s.source !== 'telefono')
    .map((s) => ({ id: s.slug || s.id, slug: s.slug || null, name: s.name, videoIds: s.videoIds || [] }));
  return { videos, emisoras };
}

// Simula `horas` con las emisoras dadas (arranques desincronizados 0-10 min,
// semilla fija). Devuelve métricas exactas de la corrida.
function simular({ videos, emisoras, horas = 12, semilla = 14122026 }) {
  const activas = emisoras.map((e) => ({ ...e, activa: true }));
  let reloj = 0;
  const dj = new DJ({ estado: { semilla }, now: () => reloj });
  const durPorId = new Map(videos.map((v) => [v.id, v.durationSec || 600]));
  const bolsaPorEmisora = new Map(activas.map((e) => [e.id,
    new Set(e.videoIds.map((id) => claveCanonica(videos.find((v) => v.id === id) || { id })))]));
  const fin = horas * 3600e3;
  // Arranque desincronizado determinista (en producción ya suenan desfasadas).
  const cola = activas.map((e, i) => ({ emisoraId: e.id, t: (i * 137 + 53) % 600 * 1000 }));
  const plays = [];
  while (cola.length) {
    cola.sort((a, b) => a.t - b.t);
    const { emisoraId, t } = cola.shift();
    if (t >= fin) continue;
    reloj = t;
    const sel = dj.pedir({ emisoraId, videos, emisoras: activas, ahora: t });
    if (!sel) continue;
    const durMs = (durPorId.get(sel.videoId) || sel.durSec) * 1000;
    plays.push({ emisora: emisoraId, clave: sel.clave, inicio: t, fin: t + durMs,
      enBolsa: bolsaPorEmisora.get(emisoraId).has(sel.clave), relajado: sel.relajado });
    cola.push({ emisoraId, t: t + durMs });
  }
  // Métricas
  let colisiones = 0; let minColision = 0; let cruzadas60 = 0;
  let sepMinCruzada = Infinity; let propias60 = 0; let sepMinPropia = Infinity;
  const porClave = new Map();
  for (const p of plays) {
    if (!porClave.has(p.clave)) porClave.set(p.clave, []);
    porClave.get(p.clave).push(p);
  }
  for (const lista of porClave.values()) {
    lista.sort((a, b) => a.inicio - b.inicio);
    for (let i = 0; i < lista.length; i++) {
      for (let j = i + 1; j < lista.length && lista[j].inicio < lista[i].fin; j++) {
        if (lista[j].emisora !== lista[i].emisora) {
          colisiones++;
          minColision += (Math.min(lista[i].fin, lista[j].fin) - lista[j].inicio) / 60000;
        }
      }
      const prev = lista[i - 1];
      if (!prev) continue;
      const sepMin = (lista[i].inicio - prev.inicio) / 60000;
      if (lista[i].emisora === prev.emisora) {
        sepMinPropia = Math.min(sepMinPropia, sepMin);
        if (sepMin < 60) propias60++;
      } else {
        sepMinCruzada = Math.min(sepMinCruzada, sepMin);
        if (sepMin < 60) cruzadas60++;
      }
    }
  }
  const unicos = new Map();
  for (const v of videos) unicos.set(claveCanonica(v), Math.max(unicos.get(claveCanonica(v)) || 0, v.durationSec || 0));
  const minutosUnicos = [...unicos.values()].reduce((s, d) => s + d, 0) / 60;
  const porEmisora = {};
  for (const e of activas) {
    const suyos = plays.filter((p) => p.emisora === e.id);
    const minTot = suyos.reduce((s, p) => s + (p.fin - p.inicio), 0);
    const minBolsa = suyos.filter((p) => p.enBolsa).reduce((s, p) => s + (p.fin - p.inicio), 0);
    porEmisora[e.id] = { plays: suyos.length,
      enBolsaPct: suyos.length ? Math.round(1000 * suyos.filter((p) => p.enBolsa).length / suyos.length) / 10 : 0,
      enBolsaMinPct: minTot ? Math.round(1000 * minBolsa / minTot) / 10 : 0,
      relajados: suyos.filter((p) => p.relajado).length };
  }
  // Ronda 45: criterios «perfecto» que faltaban por medir.
  const iniciosPorEmisora = new Map(activas.map((e) => [e.id, []]));
  const paresPorEmisora = new Map(activas.map((e) => [e.id, new Set()]));
  for (const e of activas) {
    const suyos = plays.filter((x) => x.emisora === e.id).sort((a, b) => a.inicio - b.inicio);
    suyos.forEach((x, i) => { if (i) { iniciosPorEmisora.get(e.id).push(x.inicio);
      paresPorEmisora.get(e.id).add(`${suyos[i-1].clave}>${x.clave}`); } });
  }
  const todasTrans = [...iniciosPorEmisora.values()].flat().sort((a,b)=>a-b);
  let transSync = 0;
  for (let i=1;i<todasTrans.length;i++) if (todasTrans[i]-todasTrans[i-1] <= 5000) transSync++;
  let maxSolapeSecuencia = 0;
  const ids = activas.map((e)=>e.id);
  for (let i=0;i<ids.length;i++) for (let j=i+1;j<ids.length;j++) {
    const A=paresPorEmisora.get(ids[i]), B=paresPorEmisora.get(ids[j]);
    if (!A.size || !B.size) continue;
    const compartidos=[...A].filter((x)=>B.has(x)).length;
    maxSolapeSecuencia=Math.max(maxSolapeSecuencia, compartidos/Math.min(A.size,B.size));
  }
  return {
    transiciones: todasTrans.length,
    transicionesSync5s: transSync,
    transicionesSyncPct: todasTrans.length ? Math.round(1000*transSync/todasTrans.length)/10 : 0,
    maxSolapeSecuenciaPct: Math.round(1000*maxSolapeSecuencia)/10,
    identidadMinMinPct: Math.min(...Object.values(porEmisora).map((x)=>x.enBolsaMinPct)),
    emisoras: activas.length, horas, plays: plays.length,
    entradas: videos.length, clipsUnicos: unicos.size,
    minutosUnicos: Math.round(minutosUnicos * 10) / 10,
    necesarios60: activas.length * 60,
    faltanMin: Math.max(0, Math.round((activas.length * 60 - minutosUnicos) * 10) / 10),
    colisionesSimultaneas: colisiones,
    minutosColision: Math.round(minColision * 10) / 10,
    cruzadasMenor60: cruzadas60,
    separacionMinCruzadaMin: sepMinCruzada === Infinity ? null : Math.round(sepMinCruzada * 10) / 10,
    propiasMenor60: propias60,
    separacionMinPropiaMin: sepMinPropia === Infinity ? null : Math.round(sepMinPropia * 10) / 10,
    relajados: plays.filter((p) => p.relajado).length,
    porEmisora,
  };
}

if (require.main === module) {
  const [dbPath, horasArg] = process.argv.slice(2);
  const horas = Number(horasArg) || 12;
  const datos = dbPath ? desdeDb(JSON.parse(fs.readFileSync(dbPath, 'utf8'))) : fixture();
  console.log(dbPath ? `catálogo real: ${dbPath}` : 'FIXTURE equivalente (37 entradas, 31 únicos, 306,6 min)');
  const nucleo = datos.emisoras.slice(0, 5);
  console.log(`\n== 5 emisoras núcleo (${nucleo.map((e) => e.id).join(', ')}) · ${horas} h ==`);
  console.log(JSON.stringify(simular({ ...datos, emisoras: nucleo, horas }), null, 1));
  console.log(`\n== ${datos.emisoras.length} emisoras · ${horas} h ==`);
  console.log(JSON.stringify(simular({ ...datos, horas }), null, 1));
}
module.exports = { fixture, desdeDb, simular };
