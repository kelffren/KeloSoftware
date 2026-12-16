'use strict';
// Auto-apertura del directo (orden del fundador 2026-12-14: «que todo se
// abra solo, la conexión y el directo»).
//
// Estado deseado por emisora, guardado en db.json como cfg.autoStart:
//   'encendido'       -> al arrancar el puente, la emisora sale sola con
//                        sus destinos guardados. Es el valor por defecto
//                        (emisoras viejas sin el campo = encendido).
//   'detenido-manual' -> el fundador pulsó DETENER: no se re-prende sola
//                        nunca, hasta que él mismo la prenda (eso vuelve
//                        a guardar 'encendido').
// Solo las acciones explícitas de prender/detener cambian el estado
// deseado; los reinicios internos (calidad, fin de cola, caída del
// codificador, duración máxima) no lo tocan.
//
// Idempotente: si la emisora ya emite, no se duplica. Cada destino tiene
// su propio ffmpeg con reintentos en engine.js, así que un destino caído
// (p. ej. YouTube sin clave todavía) no bloquea a los demás.

const ENCENDIDO = 'encendido';
const DETENIDO_MANUAL = 'detenido-manual';

function estadoDeseado(cfg) {
  return cfg && cfg.autoStart === DETENIDO_MANUAL ? DETENIDO_MANUAL : ENCENDIDO;
}
function marcarDeseado(cfg, estado) {
  if (cfg) cfg.autoStart = estado === DETENIDO_MANUAL ? DETENIDO_MANUAL : ENCENDIDO;
  return cfg;
}

// delays: esperas entre intentos de arranque tras encender el puente.
// Cubren que los videos/destinos lleguen un poco después (manifiesto,
// clave pegada) sin quedarse reintentando para siempre: pasado el último
// intento, los ganchos de «video nuevo» / «destino nuevo» vuelven a probar.
const DELAYS_DEFECTO = [1500, 5000, 15000, 30000, 60000, 120000, 300000];

function crearAutoArranque({
  db, stationOf, save, syncKeepAwake = () => {},
  log = (l) => console.log(l),
  delays = DELAYS_DEFECTO,
  setTimeoutFn = setTimeout,
  enabled = true,
} = {}) {
  let timer = null;
  let intento = 0;
  const avisadasManual = new Set();

  // Un pase de arranque: devuelve {arrancadas, esperando, manuales}.
  // «esperando» = emisoras deseadas encendidas que aún no pudieron salir
  // (sin videos/destinos todavía o error al arrancar): merecen reintento.
  function intentar(motivo = 'arranque del puente') {
    const r = { arrancadas: [], esperando: [], manuales: [] };
    if (!enabled) return r;
    let cambio = false;
    for (const cfg of db.stations || []) {
      if (!cfg || cfg.source === 'telefono') continue;
      if (cfg.autoStart === undefined) { cfg.autoStart = ENCENDIDO; cambio = true; }
      const st = stationOf(cfg);
      if (estadoDeseado(cfg) === DETENIDO_MANUAL) {
        r.manuales.push(cfg.name);
        if (!avisadasManual.has(cfg.id)) {
          avisadasManual.add(cfg.id);
          log(`[auto-apertura] «${cfg.name}» quedó detenida a mano: no se prende sola.`);
        }
        continue;
      }
      avisadasManual.delete(cfg.id);
      if (st.state === 'en-vivo') continue; // idempotente: ya emite
      // La emisora rápida/principal hereda los destinos guardados si aún
      // no tenía ninguno (p. ej. la clave se pegó antes de crear la
      // emisora). Una emisora satélite preparada (con slug, prueba A/B
      // 6 emisoras) NUNCA hereda destinos ajenos: solo sale con el suyo.
      const esPrincipal = !cfg.slug &&
        (cfg.id === db.quickStationId || !db.quickStationId || (db.stations || []).length === 1);
      if (esPrincipal && !cfg.destinationIds?.length && db.destinations?.length) {
        const asignados = new Set((db.stations||[]).flatMap((x)=>x.destinationIds||[]));
        cfg.destinationIds = db.destinations.filter((d)=>!asignados.has(d.id)).map((d) => d.id);
        cambio = true;
      }
      const destinos = (cfg.destinationIds || [])
        .map((x) => (db.destinations || []).find((d) => d.id === x))
        .filter(Boolean);
      if (!cfg.videoIds?.length) {
        log(`[auto-apertura] «${cfg.name}» quiere salir sola pero aún no tiene videos; reintento luego.`);
        r.esperando.push(cfg.name);
        continue;
      }
      if (!destinos.length) {
        log(`[auto-apertura] «${cfg.name}» quiere salir sola pero aún no tiene destino conectado; reintento luego.`);
        r.esperando.push(cfg.name);
        continue;
      }
      try {
        st.start();
        syncKeepAwake();
        r.arrancadas.push(cfg.name);
        log(`[auto-apertura] «${cfg.name}» en vivo sola (${motivo}) -> ${destinos.map((d) => d.name).join(', ')}.`);
      } catch (e) {
        log(`[auto-apertura] «${cfg.name}» no pudo arrancar (${e.message}); reintento luego.`);
        r.esperando.push(cfg.name);
      }
    }
    if (cambio) save();
    return r;
  }

  // Programa los reintentos del arranque. Se detiene solo cuando ya no
  // queda ninguna emisora deseada esperando, o al agotar los delays.
  function programar() {
    if (!enabled || timer) return;
    const paso = () => {
      timer = null;
      const r = intentar(intento === 0 ? 'arranque del puente' : `reintento ${intento}`);
      intento += 1;
      if (r.esperando.length && intento <= delays.length) {
        timer = setTimeoutFn(paso, delays[Math.min(intento, delays.length - 1)]);
        if (timer && typeof timer.unref === 'function') timer.unref();
      }
    };
    timer = setTimeoutFn(paso, delays[0] ?? 0);
    if (timer && typeof timer.unref === 'function') timer.unref();
  }

  return { intentar, programar, estadoDeseado, marcarDeseado };
}

module.exports = { crearAutoArranque, estadoDeseado, marcarDeseado, ENCENDIDO, DETENIDO_MANUAL, DELAYS_DEFECTO };
