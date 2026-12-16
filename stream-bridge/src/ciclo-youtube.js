'use strict';
// Ciclos automáticos por destino (YouTube 11:55, Facebook 7:55).
//
// YouTube solo archiva automáticamente directos de menos de 12 h; las
// horas de un directo no archivado no cuentan para Partner. Facebook
// corta el directo a las 8 h. Por eso el envío a cada destino con ciclo
// se corta antes del límite (YouTube 11:55, Facebook 7:55), se espera
// una pausa de 4 min (para que la plataforma cierre y archive; con
// auto-stop activado en Studio el cierre tarda ~1 min sin señal) y se
// reanuda con la misma clave persistente. Los demás destinos de la
// emisora (Kick, el otro ciclo) ni se tocan: solo se detiene el ffmpeg
// del destino que cumple su ciclo.
//
// Multi-destino (prueba A/B 6 emisoras, orden del fundador 2026-12-14
// 19:24 ET): cada destino YouTube/Facebook tiene SU ciclo independiente
// en db.cicloYoutube.ciclos[destId], con su ancla, fase e historial
// (db.cicloYoutube.historiales[destId]). Los ciclos arrancan solos
// cuando conecta cada destino: escalado natural, sin registrar nada.
// DETENER manual de una emisora cierra solo los ciclos de esa emisora.
// Migración automática desde el formato de un solo ciclo
// (db.cicloYoutube.actual): el ancla vigente se conserva tal cual y
// `actual`/`historial` quedan como espejo del ciclo principal para que
// un rollback al código anterior siga cerrando ese ciclo a su hora.

const DURACION_MIN_DEFECTO = 715; // YouTube 11:55
const DURACIONES_MIN_DEFECTO = { youtube: 715, facebook: 475 }; // FB 7:55 (< 8 h)
const PAUSA_MIN_DEFECTO = 4;
const REAPERTURA_ESPERA_MS = 10 * 60_000; // tras esto, alerta en log
// Si el destino vuelve a conectar tras un hueco mayor que esto, la
// plataforma ya cerró el broadcast anterior (auto-stop ~1 min sin
// señal) y abrió sesión nueva: el ancla del ciclo debe seguir a la
// sesión real, no a la sembrada (fallo 2026-12-14: ancla 04:22 con
// sesión de 11:52).
const HUECO_SESION_NUEVA_MS = 150_000;
const GUARDAR_ULTIMO_MS = 60_000; // persistir «último conectado» máx. 1/min
const PLATAFORMAS_CON_CICLO = Object.keys(DURACIONES_MIN_DEFECTO);

function estadoInicial() {
  return {
    enabled: true,
    duracionMin: DURACION_MIN_DEFECTO, // legado = YouTube
    duracionesMin: { ...DURACIONES_MIN_DEFECTO },
    pausaMin: PAUSA_MIN_DEFECTO,
    ciclos: {}, // destId -> {stationId,destId,plataforma,inicio,cierrePrevisto,fase,pausaHasta,reapertura,intentos,alerta,ultimoConectadoEn}
    historiales: {}, // destId -> [{inicio,cierre,reapertura,motivo,errores[]}]
    actual: null, // espejo legado del ciclo principal (rollback seguro)
    historial: [], // espejo legado global
  };
}

function crearCicloYoutube({
  db, save, stationOf, estadoDeseado,
  log = (l) => console.log(l),
  now = () => Date.now(),
} = {}) {
  if (!db.cicloYoutube) db.cicloYoutube = estadoInicial();
  const cfg = db.cicloYoutube;
  if (cfg.enabled === undefined) cfg.enabled = true;
  if (!cfg.duracionMin) cfg.duracionMin = DURACION_MIN_DEFECTO;
  if (!cfg.pausaMin) cfg.pausaMin = PAUSA_MIN_DEFECTO;
  if (!Array.isArray(cfg.historial)) cfg.historial = [];
  if (!cfg.duracionesMin || typeof cfg.duracionesMin !== 'object') cfg.duracionesMin = {};
  for (const [plat, min] of Object.entries(DURACIONES_MIN_DEFECTO))
    if (!cfg.duracionesMin[plat]) cfg.duracionesMin[plat] = plat === 'youtube' ? cfg.duracionMin : min;
  cfg.duracionMin = cfg.duracionesMin.youtube;
  if (!cfg.ciclos || typeof cfg.ciclos !== 'object') cfg.ciclos = {};
  if (!cfg.historiales || typeof cfg.historiales !== 'object') cfg.historiales = {};

  const plataformaDe = (destId) =>
    (db.destinations || []).find((d) => d.id === destId)?.platform || null;
  const durMs = (plataforma) =>
    (cfg.duracionesMin[plataforma] || DURACIONES_MIN_DEFECTO[plataforma] || DURACION_MIN_DEFECTO) * 60_000;
  const pausaMs = () => cfg.pausaMin * 60_000;
  const etiqueta = (plataforma) => (plataforma === 'facebook' ? 'Facebook' : 'YouTube');

  // Migración: el ciclo único legado entra en ciclos[destId] conservando
  // ancla y cierre previsto exactos; su historial pasa a historiales.
  let migrado = false;
  if (cfg.actual?.destId && !cfg.ciclos[cfg.actual.destId]) {
    const a = cfg.actual;
    a.plataforma = a.plataforma || plataformaDe(a.destId) || 'youtube';
    cfg.ciclos[a.destId] = a;
    if (!Array.isArray(cfg.historiales[a.destId]) && cfg.historial.length)
      cfg.historiales[a.destId] = cfg.historial.slice();
    migrado = true;
    log(`[ciclo-youtube] migración multi-destino: ciclo de ${a.destId} conservado, cierre previsto ${new Date(a.cierrePrevisto).toISOString()}.`);
  }
  for (const c of Object.values(cfg.ciclos))
    if (c && !c.plataforma) c.plataforma = plataformaDe(c.destId) || 'youtube';
  if (migrado) save();

  // Espejo legado: `actual` apunta (misma referencia) al ciclo que ya
  // era el principal si sigue vivo; si no, al primero. Así el panel
  // viejo y un rollback leen el mismo ancla que el código nuevo.
  function sincronizarEspejo() {
    const ids = Object.keys(cfg.ciclos);
    if (!ids.length) { cfg.actual = null; return; }
    const principal = cfg.actual?.destId && cfg.ciclos[cfg.actual.destId]
      ? cfg.actual.destId : ids[0];
    cfg.actual = cfg.ciclos[principal];
  }
  sincronizarEspejo();

  // Destinos con ciclo (YouTube/Facebook) de emisoras no-telefono.
  // Un destId solo puede tener un ciclo: si dos emisoras lo comparten
  // (no debería: la adopción lo asigna a una sola), manda la primera.
  function destinosConCiclo() {
    const out = [];
    const vistos = new Set();
    for (const scfg of db.stations || []) {
      if (!scfg || scfg.source === 'telefono') continue;
      const st = stationOf(scfg);
      for (const destId of scfg.destinationIds || []) {
        if (vistos.has(destId)) continue;
        const dest = (db.destinations || []).find((d) => d.id === destId);
        if (dest && PLATAFORMAS_CON_CICLO.includes(dest.platform)) {
          vistos.add(destId);
          out.push({ scfg, st, dest });
        }
      }
    }
    return out;
  }

  function registrar(destId, entrada) {
    const e = { destId, ...entrada };
    if (!Array.isArray(cfg.historiales[destId])) cfg.historiales[destId] = [];
    cfg.historiales[destId].push(e);
    if (cfg.historiales[destId].length > 60)
      cfg.historiales[destId] = cfg.historiales[destId].slice(-60);
    cfg.historial.push(e); // espejo global legado
    if (cfg.historial.length > 60) cfg.historial = cfg.historial.slice(-60);
  }

  function cerrarCiclo(destId, entrada, mensaje) {
    registrar(destId, entrada);
    delete cfg.ciclos[destId];
    sincronizarEspejo();
    save();
    if (mensaje) log(mensaje);
  }

  // Un pase por destino: arranca su cuenta al conectar, cierra a su
  // hora, pausa, reabre y re-ancla sesiones nuevas. Independiente del
  // resto: cerrar uno no toca a los demás.
  function tickDestino({ scfg, st, dest }, t) {
    const plataforma = dest.platform;
    const nombre = etiqueta(plataforma);
    const actual = cfg.ciclos[dest.id];
    const d = st.dests.get(dest.id);
    const manualEmisora = estadoDeseado(scfg) !== 'encendido' || st.state !== 'en-vivo';

    if (!actual) {
      if (!manualEmisora && d?.state === 'conectado' && d.enabled !== false) {
        const inicio = d.connectedAt || t;
        cfg.ciclos[dest.id] = {
          stationId: scfg.id, destId: dest.id, plataforma,
          inicio, cierrePrevisto: inicio + durMs(plataforma),
          fase: 'emitiendo', pausaHasta: null, reapertura: null,
          intentos: 0, alerta: false, ultimoConectadoEn: t,
        };
        sincronizarEspejo();
        save();
        log(`[ciclo-youtube] ciclo ${nombre} iniciado en «${scfg.name || scfg.id}» (${dest.name || dest.id}); cierre previsto ${new Date(cfg.ciclos[dest.id].cierrePrevisto).toISOString()}.`);
      }
      return;
    }
    actual.stationId = scfg.id; // la emisora dueña puede cambiar por adopción
    actual.plataforma = plataforma;

    if (actual.fase === 'emitiendo') {
      // ¿Sesión nueva fuera del ciclo? (caída/reinicio que creó
      // broadcast nuevo). Se detecta por el hueco entre la última vez
      // que el destino constaba conectado y su connectedAt actual.
      // Estado heredado sin ultimoConectadoEn: connectedAt muy
      // posterior al ancla también cuenta como sesión nueva.
      if (!manualEmisora && d?.state === 'conectado' && d.connectedAt) {
        const ultimo = actual.ultimoConectadoEn || null;
        const hueco = ultimo ? d.connectedAt - ultimo : null;
        const sesionNueva = d.connectedAt > actual.inicio + 60_000 &&
          (hueco !== null ? hueco > HUECO_SESION_NUEVA_MS
            : d.connectedAt - actual.inicio > 30 * 60_000);
        if (sesionNueva) {
          registrar(dest.id, { stationId: scfg.id, plataforma, inicio: actual.inicio, cierre: d.connectedAt, reapertura: d.connectedAt, motivo: 'sesion-nueva-reanclada', errores: [] });
          actual.inicio = d.connectedAt;
          actual.cierrePrevisto = d.connectedAt + durMs(plataforma);
          log(`[ciclo-youtube] sesión nueva de ${nombre} (${dest.name || dest.id}): ancla movida a ${new Date(actual.inicio).toISOString()}; cierre previsto ${new Date(actual.cierrePrevisto).toISOString()}.`);
        }
        const guardar = sesionNueva || !ultimo || t - ultimo >= GUARDAR_ULTIMO_MS;
        actual.ultimoConectadoEn = t;
        if (guardar) save();
      }
      // DETENER de la emisora o del destino a mano: el ciclo termina
      // aquí y no se reabre solo. Al prender a mano empieza uno nuevo.
      const manualDestino = d?.enabled === false && d?.state === 'detenido';
      if (manualEmisora || manualDestino) {
        cerrarCiclo(dest.id,
          { stationId: scfg.id, plataforma, inicio: actual.inicio, cierre: t, reapertura: null, motivo: 'detener-manual', errores: [] },
          `[ciclo-youtube] ${nombre} (${dest.name || dest.id}) detenido a mano: ciclo cerrado sin reapertura automática.`);
        return;
      }
      if (t >= actual.cierrePrevisto) {
        st.stopDest(dest.id, `ciclo ${nombre}: cierre para archivar`);
        actual.fase = 'pausa';
        actual.pausaHasta = t + pausaMs();
        actual.cierre = t;
        save();
        log(`[ciclo-youtube] ciclo ${nombre} cumplido en «${scfg.name || scfg.id}»: envío cortado solo en ${dest.name || dest.id} (los demás destinos intactos); pausa de ${cfg.pausaMin} min y reapertura automática.`);
      }
      return;
    }

    if (actual.fase === 'pausa') {
      if (manualEmisora) {
        cerrarCiclo(dest.id,
          { stationId: scfg.id, plataforma, inicio: actual.inicio, cierre: actual.cierre || t, reapertura: null, motivo: 'detener-manual-en-pausa', errores: [] },
          `[ciclo-youtube] DETENER manual durante la pausa de ${nombre} (${dest.name || dest.id}): no se reabre.`);
        return;
      }
      if (t >= actual.pausaHasta) {
        actual.fase = 'reabriendo';
        actual.reapertura = t;
        actual.intentos = (actual.intentos || 0) + 1;
        save();
        st.startDest(dest.id);
        log(`[ciclo-youtube] reapertura ${nombre} (${dest.name || dest.id}): envío reanudado con la misma clave.`);
      }
      return;
    }

    if (actual.fase === 'reabriendo') {
      if (manualEmisora) {
        cerrarCiclo(dest.id,
          { stationId: scfg.id, plataforma, inicio: actual.inicio, cierre: actual.cierre || t, reapertura: actual.reapertura, motivo: 'detener-manual-reabriendo', errores: [] });
        return;
      }
      if (d?.state === 'conectado') {
        registrar(dest.id, { stationId: scfg.id, plataforma, inicio: actual.inicio, cierre: actual.cierre || null, reapertura: actual.reapertura, motivo: plataforma === 'facebook' ? 'ciclo-755' : 'ciclo-1155', errores: [] });
        const inicio = actual.reapertura || t;
        cfg.ciclos[dest.id] = {
          stationId: scfg.id, destId: dest.id, plataforma,
          inicio, cierrePrevisto: inicio + durMs(plataforma),
          fase: 'emitiendo', pausaHasta: null, reapertura: null,
          intentos: 0, alerta: false, ultimoConectadoEn: t,
        };
        sincronizarEspejo();
        save();
        log(`[ciclo-youtube] ciclo nuevo de ${nombre} (${dest.name || dest.id}) en marcha; próximo cierre ${new Date(cfg.ciclos[dest.id].cierrePrevisto).toISOString()}.`);
      } else if (t - (actual.reapertura || t) > REAPERTURA_ESPERA_MS && !actual.alerta) {
        // El motor ya reintenta el destino con backoff; esto solo avisa.
        actual.alerta = true; save();
        log(`[ciclo-youtube] ALERTA: ${nombre} (${dest.name || dest.id}) no reconectó tras la reapertura (el motor sigue reintentando; los demás destinos intactos).`);
      }
    }
  }

  function tick() {
    if (!cfg.enabled) return status();
    const t = now();
    const lista = destinosConCiclo();
    const vivos = new Set(lista.map(({ dest }) => dest.id));
    // Ciclos cuyo destino/emisora ya no existen: no hay nada que cerrar.
    for (const destId of Object.keys(cfg.ciclos)) {
      if (!vivos.has(destId)) {
        const a = cfg.ciclos[destId];
        cerrarCiclo(destId, { stationId: a.stationId, plataforma: a.plataforma, inicio: a.inicio, cierre: t, reapertura: null, motivo: 'destino-eliminado', errores: [] });
      }
    }
    for (const par of lista) tickDestino(par, t);
    sincronizarEspejo();
    return status();
  }

  // Re-ancla manual a la hora real de inicio de la sesión en curso
  // (reparación sin reiniciar el puente). Sin destId: el ciclo
  // principal legado, como antes.
  function reanclar(inicio, destId) {
    const idObjetivo = destId || cfg.actual?.destId;
    const a = idObjetivo ? cfg.ciclos[idObjetivo] : null;
    if (!a || a.fase !== 'emitiendo' || !Number.isFinite(inicio) || inicio <= 0) return status();
    registrar(a.destId, { stationId: a.stationId, plataforma: a.plataforma, inicio: a.inicio, cierre: inicio, reapertura: inicio, motivo: 'reanclado-manual', errores: [] });
    a.inicio = inicio;
    a.cierrePrevisto = inicio + durMs(a.plataforma);
    a.ultimoConectadoEn = now();
    sincronizarEspejo();
    save();
    log(`[ciclo-youtube] ancla de ${etiqueta(a.plataforma)} (${a.destId}) movida a mano a ${new Date(a.inicio).toISOString()}; cierre previsto ${new Date(a.cierrePrevisto).toISOString()}.`);
    return status();
  }

  function setEnabled(enabled) {
    cfg.enabled = !!enabled;
    save();
    log(`[ciclo-youtube] ciclos automáticos ${cfg.enabled ? 'ENCENDIDOS' : 'PAUSADOS'} desde el panel.`);
    return status();
  }

  function status() {
    const t = now();
    sincronizarEspejo();
    const ciclos = Object.values(cfg.ciclos).map((a) => {
      const dest = (db.destinations || []).find((d) => d.id === a.destId);
      const scfg = (db.stations || []).find((s) => s.id === a.stationId);
      return {
        destId: a.destId, stationId: a.stationId,
        plataforma: a.plataforma || dest?.platform || 'youtube',
        destino: dest?.name || a.destId,
        emisora: scfg?.name || a.stationId,
        duracionMin: cfg.duracionesMin[a.plataforma] || cfg.duracionMin,
        fase: a.fase, inicio: a.inicio, cierrePrevisto: a.cierrePrevisto,
        restanteSec: a.fase === 'emitiendo' ? Math.max(0, Math.floor((a.cierrePrevisto - t) / 1000)) : null,
        pausaHasta: a.pausaHasta || null, reapertura: a.reapertura || null,
        alerta: !!a.alerta,
        historial: (cfg.historiales[a.destId] || []).slice(-10),
      };
    }).sort((x, y) => (x.cierrePrevisto || 0) - (y.cierrePrevisto || 0));
    const a = cfg.actual; // espejo legado: campos de siempre
    return {
      enabled: cfg.enabled !== false,
      duracionMin: cfg.duracionMin,
      duracionesMin: { ...cfg.duracionesMin },
      pausaMin: cfg.pausaMin,
      ciclos,
      fase: a ? a.fase : 'sin-ciclo',
      inicio: a ? a.inicio : null,
      cierrePrevisto: a ? a.cierrePrevisto : null,
      restanteSec: a && a.fase === 'emitiendo' ? Math.max(0, Math.floor((a.cierrePrevisto - t) / 1000)) : null,
      pausaHasta: a ? a.pausaHasta : null,
      historial: cfg.historial.slice(-10),
    };
  }

  return { tick, status, setEnabled, reanclar };
}

module.exports = { crearCicloYoutube, estadoInicial, DURACION_MIN_DEFECTO, DURACIONES_MIN_DEFECTO, PAUSA_MIN_DEFECTO, PLATAFORMAS_CON_CICLO };
