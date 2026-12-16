'use strict';
// DJ Overdrive central (orden del fundador 2026-12-14 20:32 ET).
//
// Un solo planificador para TODAS las emisoras: ninguna emisora elige por
// su cuenta (eso hacía que dos pusieran el mismo clip a la vez o con
// minutos de diferencia). Objetivo duro: en una ventana rodante de 60 min
// ningún clip se repite entre emisoras ni suena simultáneo en dos.
//
// Cómo lo consigue con un catálogo justo (31 clips únicos, 306,6 min;
// 5 emisoras × 60 min = 300 min necesarios, sobran 6,6):
//  1. Clave canónica: los duplicados del catálogo (museId con sufijos
//     -ahora-NNNN / -siguiente-NNNN / -vN) son EL MISMO clip.
//  2. Reparto territorial (dueños): el catálogo único se reparte entre las
//     emisoras activas en pools de minutos equilibrados, con afinidad por
//     la bolsa temática de cada emisora. Cada emisora vive sobre todo de su
//     pool (~61 min con 5 emisoras) y rota dentro de él: no hay repetición
//     cruzada porque nadie entra en el pool ajeno salvo necesidad.
//  3. Restricciones duras al asignar, mirando historial + actuales +
//     reservas forzadas de las demás (horizonte: fin previsto de cada una):
//       a. colisión simultánea con otra emisora: prohibida si hay alternativa;
//       b. repetición (propia o cruzada) con separación de inicio <60 min:
//          prohibida si hay alternativa; si no la hay (p. ej. 10 emisoras
//          con 306,6 min), se elige la separación mayor posible.
//  4. Puntuación dentro de lo permitido: dueño > bolsa temática (identidad)
//     > estreno 🔥 (peso por fecha) > frescura (tiempo sin sonar) >
//     duración (clips largos = menos transiciones que coordinar), con
//     penalización por robar el clip que otra emisora necesitará al acabar
//     el suyo y por acabar a la vez que otra (transiciones desincronizadas),
//     más un jitter determinista por emisora (semilla persistida) para que
//     ninguna lista sea la de otra con offset.
//
// Estado persistente en db.dj (historial rodante, actual y reserva por
// emisora, dueños, semilla): al desplegar/reiniciar no se resincroniza,
// porque el historial sobrevive y lo que suena no se corta; si una emisora
// arranca y su clip chocaría, el DJ le da otro. Los forzados del fundador
// (addVideo ahora/siguiente) mandan siempre y se registran en el historial
// para que las demás emisoras los esquiven.
const { pesoDeFecha } = require('./queue');

const VENTANA_MIN = 60;
const DUR_DEFECTO_SEC = 600; // sin durationSec se planifica como 10 min
// Ronda 25: duración plausible [1 s, 12 h]. Fuera de ahí es metadato roto
// (1e12, Infinity, negativa, 0,001 s): contaba como minutos únicos reales
// y ocultaba el faltante, o dejaba fin=Infinity/antes del inicio al
// registrar/reservar fuera de catálogo. Se trata como desconocida.
function durPlausible(v) {
  const d = Number(v);
  return Number.isFinite(d) && d >= 1 && d <= 12 * 3600 ? d : 0;
}

function claveCanonica(v) {
  // Ronda 28: museId/id/name no textuales (objeto/bool/array de un db.json
  // roto) se stringificaban igual para todos ('[object Object]', 'true')
  // y el catálogo colapsaba a 1 clip. Solo texto/número cuentan; si no,
  // se cae al siguiente campo.
  const txt = (x) => (typeof x === 'string' && x) || typeof x === 'number' ? String(x) : '';
  let s = v ? txt(v.museId) || txt(v.id) || txt(v.name) : '';
  let prev;
  do {
    prev = s;
    s = s.replace(/-(ahora|siguiente)-\d+$/i, '').replace(/-v\d+(?=-|$)/i, '');
  } while (s !== prev);
  return s;
}
// Hash estable (FNV-1a) para jitter determinista por emisora+clip.
function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0) / 4294967296;
}

// Ronda 41: el id tambien debe ser textual/numerico, como la clave de la
// ronda 28. Un id objeto/bool/array pasaba el filtro por truthy: pedir
// devolvia videoId objeto (getVideo con === nunca lo encuentra: silencio)
// y dos emisoras con id objeto colapsaban en actual['[object Object]'].
// Y el id numerico 0, valido, se descartaba por falsy. Numero se conserva
// numerico: getVideo compara con === contra db.videos.
function idValido(id) {
  return (typeof id === 'string' && id !== '') || (typeof id === 'number' && Number.isFinite(id));
}

// Ronda 22: entradas malformadas (db.json editado a mano, emisora a medias)
// no tumban el DJ: se filtran antes de la huella y del reparto.
function limpiarEntradas(videos, emisoras) {
  // Ronda 61: id de video duplicado (db editado/fusión) con otro museId
  // creaba un clip fantasma: getVideo(id) devuelve siempre el primero
  // (server.js, ===), así que el DJ elegía «b», registraba «b» y sonaba
  // «a» — colisión real invisible y minutosUnicos inflados (30 en vez de
  // 20 en la sonda, 12/19 semillas elegían el fantasma). 1 y '1' también
  // son el mismo id para el DJ (ronda 60). Manda el primero, como en
  // getVideo; del duplicado solo se rellenan huecos de metadatos.
  const porVideoId = new Map();
  for (const v of (Array.isArray(videos) ? videos : [])) {
    if (!v || typeof v !== 'object' || !idValido(v.id)) continue;
    const prev = porVideoId.get(String(v.id));
    if (!prev) {
      const copia = { ...v };
      // Ronda 63: nombre no textual (objeto/array de db roto) llegaba tal
      // cual a catalogo/prever/estadoPublico y el panel lo pintaba como
      // [object Object]; sin nombre valido manda la clave canonica.
      if (!(typeof copia.name === 'string' && copia.name)) delete copia.name;
      porVideoId.set(String(v.id), copia); continue;
    }
    // Ronda 62: hueco = dato inválido, no solo ausente. Un durationSec
    // 'basura'/fecha 'basura' truthy en el primero tapaba la duración y
    // el estreno válidos del duplicado (antes de r61 el catálogo los
    // rescataba entre duplicados, rondas 25/37): minutosUnicos 40 en vez
    // de 60 y faltante falso de 20 en la sonda. museId no: manda el primero.
    const fechaOk = (x) => (typeof x === 'number' && Number.isFinite(x))
      || (typeof x === 'string' && x !== '' && Number.isFinite(Date.parse(x)));
    if (!(typeof prev.name === 'string' && prev.name) && typeof v.name === 'string' && v.name) prev.name = v.name;
    if (!durPlausible(prev.durationSec) && durPlausible(v.durationSec)) prev.durationSec = v.durationSec;
    if (!fechaOk(prev.fecha) && fechaOk(v.fecha)) prev.fecha = v.fecha;
  }
  const vs = [...porVideoId.values()];
  // Ronda 27: emisora duplicada en db (mismo id dos veces) inflaba
  // minutosNecesarios60/faltanMin (300->360 con 5 reales) y duplicaba su
  // pool en estadoPublico. Se fusiona por id: activa si alguna lo está y
  // bolsa = unión, para no perder afinidad de ninguna de las copias.
  const porId = new Map();
  for (const e of (Array.isArray(emisoras) ? emisoras : [])) {
    if (!e || typeof e !== 'object' || !idValido(e.id)) continue;
    // Ronda 63: bolsa con ids invalidos o repetidos en texto (1 y '1',
    // ronda 60) inflaba «bolsa» en estadoPublico (3 en vez de 2 en la
    // sonda); slug/name no textuales llegaban al panel como objeto.
    const ids = [];
    const vistos = new Set();
    for (const id of (Array.isArray(e.videoIds) ? e.videoIds : [])) {
      if (!idValido(id) || vistos.has(String(id))) continue;
      vistos.add(String(id)); ids.push(id);
    }
    const texto = (x) => (typeof x === 'string' && x ? x : undefined);
    // Ronda 60: 5 y '5' son la misma emisora (id de URL/query llega texto);
    // sin fusionar contaban doble en necesarios/faltan y en el reparto.
    const prev = porId.get(String(e.id));
    if (!prev) {
      porId.set(String(e.id), { ...e, slug: texto(e.slug), name: texto(e.name), videoIds: ids });
      continue;
    }
    prev.activa = !!(prev.activa || e.activa);
    if (!prev.slug) prev.slug = texto(e.slug);
    if (!prev.name) prev.name = texto(e.name);
    const ya = new Set(prev.videoIds.map(String));
    prev.videoIds = [...prev.videoIds, ...ids.filter((id) => !ya.has(String(id)))];
  }
  return [vs, [...porId.values()]];
}

class DJ {
  // estado: db.dj (se muta en sitio); persistir(estado) guarda en db.json.
  constructor({ estado = null, persistir = () => {}, now = () => Date.now(), ventanaMin = VENTANA_MIN } = {}) {
    // Ronda 23: un array como estado/actual/reservas/duenos pasa typeof
    // 'object' pero JSON.stringify le tira las propiedades: la semilla y
    // los actual se perdían al persistir y el reinicio resincronizaba.
    const plano = (x) => x && typeof x === 'object' && !Array.isArray(x);
    this.estado = plano(estado) ? estado : {};
    this._previsiones = Object.create(null); // ronda 49: previsión blanda, solo memoria
    const e = this.estado;
    if (!Number.isFinite(e.semilla)) e.semilla = Math.floor(Math.random() * 1e9);
    if (!Array.isArray(e.historial)) e.historial = [];
    if (!plano(e.actual)) e.actual = {};
    if (!plano(e.reservas)) e.reservas = {};
    if (!plano(e.duenos)) e.duenos = {};
    // Ronda 24: mapas sin prototipo. Con {} plano, asignar la clave o la
    // emisora '__proto__' muta el prototipo en vez de guardar la entrada:
    // actual/dueño se perdían al persistir y el reinicio resincronizaba.
    e.actual = Object.assign(Object.create(null), e.actual);
    e.reservas = Object.assign(Object.create(null), e.reservas);
    e.duenos = Object.assign(Object.create(null), e.duenos);
    // Ronda 21: saneamiento del estado persistido. Una entrada corrupta en
    // db.json (null, inicio/fin no numéricos) tumbaba _elegir/prever con
    // TypeError o envenenaba un clip a nivel 1 para siempre (NaN).
    // Ronda 26: intervalo plausible, como la duración de la r25. Un fin a
    // 10 años (db editado/corrupto) dejaba el clip en colisión permanente
    // para las demás y prever() saltaba a 2036; una reserva con inicio
    // lejano igual. Ningún intervalo real dura >12 h ni empieza a >12 h
    // vista (la reserva «siguiente» empieza al fin del actual, <=12 h).
    let ahoraRef = Date.now();
    try { const t = typeof now === 'function' ? now() : NaN; if (Number.isFinite(t)) ahoraRef = t; } catch { /* now roto: reloj real */ }
    const intervaloValido = (x) => x && typeof x === 'object'
      && typeof x.clave === 'string' && Number.isFinite(x.inicio)
      && Number.isFinite(x.fin) && x.fin > x.inicio
      && x.fin - x.inicio <= 12 * 3600 * 1000
      && x.inicio <= ahoraRef + 12 * 3600 * 1000;
    e.historial = e.historial.filter(intervaloValido);
    // Ronda 42: historial cronologico siempre. _elegir recorre el historial
    // en orden de array para el anti-par (ultima clave por emisora y clave
    // previa propia): un historial persistido desordenado (db editado,
    // fusion, reloj que retrocedio al registrar) hacia que la "previa"
    // fuera otra y se repetia la transicion A->X de otra emisora.
    e.historial.sort((x, y) => x.inicio - y.inicio);
    for (const k of Object.keys(e.actual)) if (!intervaloValido(e.actual[k])) delete e.actual[k];
    for (const k of Object.keys(e.reservas)) if (!intervaloValido(e.reservas[k])) delete e.reservas[k];
    // Ronda 30: la clave del mapa manda sobre el campo emisora. Con el
    // campo ausente o distinto (persistencia parcial/db editado), liberar
    // borraba el actual pero el historial gemelo quedaba con fin futuro:
    // clip en colisión falsa para todas hasta su fin previsto. Y una
    // reserva sin emisora se veía como ajena para su propia emisora.
    for (const k of Object.keys(e.actual)) e.actual[k].emisora = k;
    for (const k of Object.keys(e.reservas)) e.reservas[k].emisora = k;
    for (const h of e.historial) {
      const gemelos = Object.keys(e.actual).filter((k) =>
        e.actual[k].clave === h.clave && e.actual[k].inicio === h.inicio);
      if (gemelos.length === 1) h.emisora = gemelos[0];
      else if (typeof h.emisora !== 'string' && typeof h.emisora !== 'number') h.emisora = '';
    }
    // Ronda 38: actual sin gemelo en historial (persistencia parcial, poda
    // de _guardar, db editado) era invisible para _intervalos(): otra
    // emisora podia poner el mismo clip a la vez (4/24 semillas en la
    // sonda, 0/24 con gemelo). Se restaura el invariante «el historial
    // incluye los actuales» reinsertando el gemelo en orden cronologico.
    let reinsertado = false;
    for (const k of Object.keys(e.actual)) {
      const a = e.actual[k];
      if (!e.historial.some((h) => h.clave === a.clave && h.inicio === a.inicio && h.emisora === k)) {
        e.historial.push(a); reinsertado = true;
      }
    }
    if (reinsertado) e.historial.sort((x, y) => x.inicio - y.inicio);
    this.persistir = typeof persistir === 'function' ? persistir : () => {};
    this.now = typeof now === 'function' ? now : () => Date.now();
    this.ventanaMs = (Number.isFinite(ventanaMin) && ventanaMin > 0 ? ventanaMin : VENTANA_MIN) * 60000;
    this._catalogo = new Map(); // clave -> {clave, ids:[], durSec, fecha, nombre}
    this._afinidad = new Map(); // clave -> Set(emisoraId)
    this._emisoras = [];
  }

  // Reconstruye catálogo canónico + afinidades + reparto de dueños.
  // videos: db.videos; emisoras: [{id, slug, name, videoIds, activa}].
  sincronizar(videos = [], emisoras = []) {
    [videos, emisoras] = limpiarEntradas(videos, emisoras);
    // Ronda 34: reserva de emisora borrada no bloquea. Si una emisora se
    // elimina de db sin liberar(), su reserva forzada quedaba en
    // _intervalos() como colision falsa hasta su fin (con catalogo justo
    // forzaba una eleccion relajada/nivel 2 pese a haber clip libre) y
    // ninguna emisora viva podia reclamarla. Solo con lista no vacia:
    // sincronizar antes de cargar emisoras no debe borrar reservas reales.
    // La inactiva sigue en la lista, asi que su reserva se respeta.
    if (emisoras.length) {
      // Ronda 59: id numérico válido (r41) — las claves de los mapas son
      // texto ('5'), así que vivas compara en texto o la emisora viva se
      // podaba como borrada (actual cerrado, reserva/previsión borradas
      // en cada sincronizar).
      const vivas = new Set(emisoras.map((e) => String(e.id)));
      let podada = false;
      for (const k of Object.keys(this.estado.reservas))
        if (!vivas.has(k)) { delete this.estado.reservas[k]; podada = true; }
      if (podada) this._guardar();
      // Ronda 57: la previsión blanda (r49) de una emisora borrada tampoco
      // debe bloquear: quedaba en _intervalos/finesAjenos hasta caducar
      // (inicio previsto + 2 min, hasta ~22 min) esquivando un clip que
      // nadie va a poner. Misma poda que las reservas (r34).
      for (const k of Object.keys(this._previsiones))
        if (!vivas.has(k)) delete this._previsiones[k];
      // Ronda 58: el actual de una emisora borrada tampoco bloquea. Sin
      // liberar(), su clip quedaba en colisión falsa para las demás hasta
      // su fin previsto (un clip de 60 min forzaba elección relajada con
      // catálogo justo) y en finesAjenos desincronizando contra un fin que
      // nadie va a cumplir. Se cierra como en liberar(): el historial
      // conserva inicio/fin real (memoria de separación intacta).
      let cerrado = false;
      for (const k of Object.keys(this.estado.actual))
        if (!vivas.has(k)) { this._cerrarActual(k, this._ahora()); cerrado = true; }
      if (cerrado) this._guardar();
    }
    // Caché: queueStatus/prever llaman a menudo; si catálogo y emisoras no
    // cambiaron (huella barata), no reconstruir ni repartir.
    // Ronda 36: el nombre entra en la huella (JSON, sin colisiones de
    // separador): renombrar un clip en db dejaba el nombre viejo en el
    // panel/prever porque la cache no veia cambio alguno.
    const huella = JSON.stringify([
      videos.map((v) => [v.id, v.museId || '', v.durationSec || 0, v.fecha || '', v.name || '']),
      emisoras.map((e) => [e.id, e.activa ? 1 : 0, e.videoIds || []]),
    ]);
    if (huella === this._huella) { this._emisoras = emisoras; this._podarReservasSinClip(); return this; }
    this._huella = huella;
    this._emisoras = emisoras;
    const cat = new Map();
    for (const v of videos) {
      if (!v || !idValido(v.id)) continue;
      const clave = claveCanonica(v);
      if (!clave) continue;
      let c = cat.get(clave);
      if (!c) { c = { clave, ids: [], durSec: 0, fecha: null, nombre: v.name || clave }; cat.set(clave, c); }
      c.ids.push(v.id);
      if (v.name) c.nombre = v.name; // ronda 36: duplicado con nombre gana a la clave
      const d = durPlausible(v.durationSec); // rondas 23+25
      if (d > c.durSec) c.durSec = d; // duplicados: misma duración; manda la mayor conocida
      // Ronda 37: fecha invalida en el primer duplicado tapaba el estreno.
      // 'basura' quedaba como c.fecha y Date.parse(valida) > NaN es false,
      // asi que el duplicado con fecha de hoy nunca ganaba (peso 1 en vez
      // de 3, segun el orden en db). Solo fechas parseables cuentan y se
      // comparan ya parseadas.
      // Numero = epoch ms, como en pesoDeFecha: Date.parse(12345) lo leia
      // como ano 12345 y ganaba a cualquier fecha real.
      const f = typeof v.fecha === 'number' ? v.fecha
        : (typeof v.fecha === 'string' && v.fecha ? Date.parse(v.fecha) : NaN);
      const fPrevia = typeof c.fecha === 'number' ? c.fecha : Date.parse(c.fecha);
      if (Number.isFinite(f) && (!c.fecha || f > fPrevia)) c.fecha = v.fecha;
    }
    for (const c of cat.values()) if (!c.durSec) c.durSec = DUR_DEFECTO_SEC;
    this._catalogo = cat;
    this._podarReservasSinClip(); // ronda 40
    // Estreno en casa (ronda 3): catálogo base persistente; lo que entre
    // después es estreno y su dueño debe ser de su bolsa temática.
    // Ronda 24: sincronizar antes de que carguen los videos fijaba
    // catalogoBase=[] y TODO el catálogo quedaba estreno para siempre
    // (penalización x16 + puerta primer pase). Base sin claves string
    // válidas se regenera; con catálogo vacío no se fija nada.
    if (cat.size && (!Array.isArray(this.estado.catalogoBase)
      || !this.estado.catalogoBase.some((k) => typeof k === 'string' && k)))
      this.estado.catalogoBase = [...cat.keys()];
    const base = new Set(Array.isArray(this.estado.catalogoBase) ? this.estado.catalogoBase : []);
    this._estrenos = new Set([...cat.keys()].filter((k) => !base.has(k)));
    const porId = new Map();
    for (const c of cat.values()) for (const id of c.ids) porId.set(String(id), c.clave); // ronda 60
    this._afinidad = new Map();
    for (const em of emisoras) {
      for (const id of em.videoIds || []) {
        const clave = porId.get(String(id)); // ronda 60: videoId texto vs id numérico
        if (!clave) continue;
        if (!this._afinidad.has(clave)) this._afinidad.set(clave, new Set());
        this._afinidad.get(clave).add(String(em.id)); // ronda 60: afinidad en texto
      }
    }
    this._repartir(emisoras);
    return this;
  }

  // Reparto territorial equilibrado entre emisoras activas (si ninguna está
  // marcada activa, entre todas). Solo se recalcula si cambia la firma
  // (activas/catálogo/afinidades), con bonus de estabilidad al dueño previo
  // para que un clip nuevo no baraje todo el reparto.
  _repartir(emisoras) {
    const activas = emisoras.filter((e) => e.activa);
    const pool = activas.length ? activas : emisoras;
    if (!pool.length || !this._catalogo.size) return;
    const firma = JSON.stringify([
      pool.map((e) => e.id).sort(),
      [...this._catalogo.values()].map((c) => [c.clave, c.durSec,
        [...(this._afinidad.get(c.clave) || [])].sort()]).sort(),
    ]);
    // Ronda 24: firma coincidente con dueños vacíos/corruptos (db editado,
    // persistencia parcial) dejaba 0 dueños: sin identidad ni pools.
    const idsPool = new Set(pool.map((e) => String(e.id))); // ronda 60
    if (firma === this.estado.firmaDuenos
      && [...this._catalogo.keys()].every((k) => idsPool.has(String(this.estado.duenos[k])))) return;
    const BONO_AFINIDAD = 1200;  // ronda 13: barrido 18 semillas, identidad sin duros
    const BONO_ESTABLE = 180;    // 3 min: no cambiar de dueño sin motivo
    const carga = new Map(pool.map((e) => [e.id, 0]));
    const duenos = Object.create(null); // ronda 24: clave '__proto__'
    const clips = [...this._catalogo.values()].sort((a, b) => b.durSec - a.durSec || (a.clave < b.clave ? -1 : 1));
    for (const c of clips) {
      let mejor = null; let mejorCoste = Infinity;
      for (const em of pool) {
        let coste = carga.get(em.id);
        if (this._afinidad.get(c.clave)?.has(String(em.id))) coste -= BONO_AFINIDAD; // ronda 60
        if (String(this.estado.duenos[c.clave]) === String(em.id)) coste -= BONO_ESTABLE; // ronda 60
        coste += hash(`${this.estado.semilla}|dueno|${em.id}|${c.clave}`) * 45; // desempate estable (ronda 19: 24 semillas, sinc/pares/identidad sin duros)
        if (coste < mejorCoste) { mejorCoste = coste; mejor = em.id; }
      }
      duenos[c.clave] = mejor;
      carga.set(mejor, carga.get(mejor) + c.durSec);
    }
    // Mejora local: el voraz con bonus de afinidad deja pools de 50-70 min
    // y el pool corto agota sus clips antes de 60 min. Mover/intercambiar
    // clips hasta equilibrar minutos sin regalar la identidad temática:
    // coste = Σ(pool-objetivo)² + penalización por clip fuera de la bolsa
    // de su dueño. Con 5 emisoras el objetivo es ~61,3 min: todos los
    // pools pueden quedar ≥60 y nadie necesita entrar en pool ajeno.
    const objetivo = clips.reduce((s, c) => s + c.durSec, 0) / pool.length;
    const PEN_SIN_AFINIDAD = 480 * 480;
    const costeTotal = () => {
      let coste = 0;
      for (const em of pool) coste += (carga.get(em.id) - objetivo) ** 2;
      for (const c of clips)
        if (!this._afinidad.get(c.clave)?.has(String(duenos[c.clave]))) coste += this._estrenos?.has(c.clave) ? PEN_SIN_AFINIDAD * 16 : PEN_SIN_AFINIDAD;
      return coste;
    };
    let coste = costeTotal();
    for (let iter = 0; iter < 200; iter++) {
      let mejorMov = null; let mejorCoste = coste;
      const probar = (mov, aplicar, deshacer) => {
        aplicar(); const c2 = costeTotal(); deshacer();
        if (c2 < mejorCoste - 1) { mejorCoste = c2; mejorMov = mov; }
      };
      for (const c of clips) {
        const de = duenos[c.clave];
        for (const em of pool) {
          if (em.id === de) continue;
          probar(() => { duenos[c.clave] = em.id;
              carga.set(de, carga.get(de) - c.durSec); carga.set(em.id, carga.get(em.id) + c.durSec); },
            () => { duenos[c.clave] = em.id;
              carga.set(de, carga.get(de) - c.durSec); carga.set(em.id, carga.get(em.id) + c.durSec); },
            () => { duenos[c.clave] = de;
              carga.set(de, carga.get(de) + c.durSec); carga.set(em.id, carga.get(em.id) - c.durSec); });
        }
      }
      for (let i = 0; i < clips.length; i++) for (let j = i + 1; j < clips.length; j++) {
        const a = clips[i]; const b = clips[j];
        const da = duenos[a.clave]; const db = duenos[b.clave];
        if (da === db) continue;
        const aplicar = () => { duenos[a.clave] = db; duenos[b.clave] = da;
          carga.set(da, carga.get(da) - a.durSec + b.durSec);
          carga.set(db, carga.get(db) - b.durSec + a.durSec); };
        const deshacer = () => { duenos[a.clave] = da; duenos[b.clave] = db;
          carga.set(da, carga.get(da) + a.durSec - b.durSec);
          carga.set(db, carga.get(db) + b.durSec - a.durSec); };
        probar(aplicar, aplicar, deshacer);
      }
      if (!mejorMov) break;
      mejorMov(); coste = mejorCoste;
    }
    // Reparación dirigida (ronda 7): si algún pool quedó <60,5 min pese a
    // que el objetivo permite ≥60, segunda búsqueda local con suelo duro;
    // solo se acepta si el mínimo llega a ≥60, si no se restaura el reparto.
    const SUELO = 3630; // 60,5 min
    const K_SUELO = 1024; // barrido ronda 7: 64/256 no reparan semilla 4
    const minCarga = () => Math.min(...pool.map((e) => carga.get(e.id)));
    if (objetivo >= 3600 && minCarga() < 3600) {
      const duenos0 = { ...duenos };
      const carga0 = new Map(carga);
      const costeSuelo = () => {
        let c = costeTotal();
        for (const em of pool) c += K_SUELO * Math.max(0, SUELO - carga.get(em.id)) ** 2;
        return c;
      };
      let coste2 = costeSuelo();
      for (let iter = 0; iter < 200; iter++) {
        let mejorMov = null; let mejorCoste = coste2;
        const probar = (mov, aplicar, deshacer) => {
          aplicar(); const c2 = costeSuelo(); deshacer();
          if (c2 < mejorCoste - 1) { mejorCoste = c2; mejorMov = mov; }
        };
        for (const c of clips) {
          const de = duenos[c.clave];
          for (const em of pool) {
            if (em.id === de) continue;
            const aplicar = () => { duenos[c.clave] = em.id;
              carga.set(de, carga.get(de) - c.durSec); carga.set(em.id, carga.get(em.id) + c.durSec); };
            const deshacer = () => { duenos[c.clave] = de;
              carga.set(de, carga.get(de) + c.durSec); carga.set(em.id, carga.get(em.id) - c.durSec); };
            probar(aplicar, aplicar, deshacer);
          }
        }
        for (let i = 0; i < clips.length; i++) for (let j = i + 1; j < clips.length; j++) {
          const a = clips[i]; const b = clips[j];
          const da = duenos[a.clave]; const db = duenos[b.clave];
          if (da === db) continue;
          const aplicar = () => { duenos[a.clave] = db; duenos[b.clave] = da;
            carga.set(da, carga.get(da) - a.durSec + b.durSec);
            carga.set(db, carga.get(db) - b.durSec + a.durSec); };
          const deshacer = () => { duenos[a.clave] = da; duenos[b.clave] = db;
            carga.set(da, carga.get(da) + a.durSec - b.durSec);
            carga.set(db, carga.get(db) + b.durSec - a.durSec); };
          probar(aplicar, aplicar, deshacer);
        }
        if (!mejorMov) break;
        mejorMov(); coste2 = mejorCoste;
      }
      if (minCarga() < 3600) { // no logró el suelo: restaurar reparto original
        for (const k of Object.keys(duenos)) duenos[k] = duenos0[k];
        for (const [k, v] of carga0) carga.set(k, v);
      }
    }
    this.estado.duenos = duenos;
    this.estado.firmaDuenos = firma;
    this._guardar();
  }

  // Ronda 49: prever() era independiente por emisora: en vivo 05:06 ET el
  // «siguiente previsto» era el mismo clip en 9 de 10 emisoras. La
  // previsión de una emisora cuenta como intervalo blando para las demás
  // (la esquivan en prever y en pedir), caduca 2 min tras su inicio
  // previsto si no se pidió, y no se persiste: al reiniciar no resincroniza.
  _intervalos(emisoraId, ahora) {
    // Historial (incluye los actuales) + reservas forzadas futuras.
    // Ronda 38: cinturon ademas de la restauracion del constructor: si la
    // poda de _guardar (tope 600) se lleva el gemelo de un actual vigente
    // en caliente, el actual sigue contando para colision/separacion.
    const intervalos = [...this.estado.historial, ...Object.values(this.estado.reservas)];
    const enHistorial = new Set(this.estado.historial.map((h) => JSON.stringify([h.emisora, h.clave, h.inicio])));
    for (const a of Object.values(this.estado.actual))
      if (!enHistorial.has(JSON.stringify([a.emisora, a.clave, a.inicio]))) intervalos.push(a);
    for (const [id, pr] of Object.entries(this._previsiones)) {
      if (id === String(emisoraId)) continue; // ronda 59: clave texto vs id numérico
      if (ahora !== undefined && pr.inicio + 120000 <= ahora) { delete this._previsiones[id]; continue; }
      intervalos.push(pr);
    }
    return intervalos;
  }

  // Evalúa candidatos para emisoraId con inicio en `ahora`. No registra nada.
  _elegir(emisoraId, ahora) {
    const intervalos = this._intervalos(emisoraId, ahora);
    // Ronda 60: identidad en texto también al elegir. Pedir con '5' (URL)
    // contra emisora id 5 perdía bolsa/dueño/afinidad y robaba el clip de
    // la otra emisora (sonda: elegía b de la 6 en vez de a, suya).
    const em = this._emisoras.find((e) => String(e.id) === String(emisoraId));
    const bolsa = new Set((em?.videoIds || []).map(String));
    const finesAjenos = Object.entries(this.estado.actual)
      .filter(([id, a]) => id !== String(emisoraId) && a && a.fin > ahora) // ronda 59
      .map(([id, a]) => ({ id, fin: a.fin }));
    // Ronda 51: la desincronización solo miraba fines de «actuales» ajenos;
    // el fin de la previsión blanda (r49) y de la reserva forzada ajenas ya
    // son transiciones conocidas (el panel las prevé antes de pedir) y mi
    // fin podía caer justo encima sin penalización. Solo desync: el
    // horizonte anti-robo sigue mirando solo actuales.
    for (const [id, pr] of Object.entries(this._previsiones))
      if (id !== String(emisoraId) && pr.fin > ahora) finesAjenos.push({ id, fin: pr.fin, soloDesync: true });
    for (const [id, r] of Object.entries(this.estado.reservas))
      if (id !== String(emisoraId) && r.fin > ahora) finesAjenos.push({ id, fin: r.fin, soloDesync: true });
    // Anti-par (ronda 5): no repetir la transición A→B que otra emisora ya hizo,
    // para que las secuencias no sean el mismo bucle desfasado.
    const ultimoPorEmisora = Object.create(null); const paresAjenos = new Set(); let clavePrevia = null;
    for (const h of this.estado.historial) {
      if (ultimoPorEmisora[h.emisora] && String(h.emisora) !== String(emisoraId)) // ronda 59
        paresAjenos.add(ultimoPorEmisora[h.emisora] + '>' + h.clave);
      ultimoPorEmisora[h.emisora] = h.clave;
      if (String(h.emisora) === String(emisoraId) && h.inicio < ahora) clavePrevia = h.clave; // ronda 59
    }
    // Índice por clave (ronda 15): antes cada candidato barría todo el
    // historial (31 clips × hasta 600 entradas por elección, y prever()
    // lo repite por emisora en cada /api/dj). Mismo resultado, menos CPU.
    const porClave = new Map();
    for (const it of intervalos) {
      const l = porClave.get(it.clave); if (l) l.push(it); else porClave.set(it.clave, [it]);
    }
    // Ronda 53: la fase propia (r52) se calcula una vez por elección, no
    // por candidato (antes: un hash por clip en cada prever()/pedir()).
    // Mismo valor, mismas elecciones; menos CPU en el panel /api/dj.
    // Descartado en esta ronda: fases uniformes 600/N (con y sin permutar
    // por semilla) — 16 semillas fixture 5 sync media 2,74→2,94/3,34 %; y caché Map del jitter
    // de orden propio (más lenta que el hash: prever 1,9→2,4-2,6 s/2000).
    const fasePropia = hash(`${this.estado.semilla}|fase|${emisoraId}`) * 300; // ronda 55: ciclo 600→300
    let mejor = null; let mejorEstrenoAjeno = null;
    for (const c of this._catalogo.values()) {
      const fin = ahora + c.durSec * 1000;
      let colision = false;       // solape con otra emisora
      let separacionMs = Infinity; // distancia al inicio más cercano del mismo clip
      let ultimoInicio = -Infinity;
      for (const it of porClave.get(c.clave) || []) {
        if (String(it.emisora) !== String(emisoraId) && it.inicio < fin && ahora < it.fin) colision = true; // ronda 59: no chocar consigo misma
        separacionMs = Math.min(separacionMs, Math.abs(ahora - it.inicio));
        if (it.inicio <= ahora) ultimoInicio = Math.max(ultimoInicio, it.inicio);
      }
      const nivel = !colision && separacionMs >= this.ventanaMs ? 0 : (!colision ? 1 : 2);
      const afin = this._afinidad.get(c.clave) || new Set();
      const frescuraMin = ultimoInicio === -Infinity ? 240
        : Math.min(240, (ahora - ultimoInicio) / 60000);
      let puntos = 0;
      if (String(this.estado.duenos[c.clave]) === String(emisoraId)) puntos += 500; // ronda 60
      if (afin.has(String(emisoraId))) puntos += 90; // ronda 60 // ronda 18: 36 semillas duros 2→0, identidad +0,6 pp
      puntos += (pesoDeFecha(c.fecha, ahora) - 1) * 45;      // estreno 🔥
      puntos += Math.min(60, frescuraMin) * 4;                            // frescura (ronda 14: cap 60, duros 0 en 36 semillas)
      puntos += Math.min(20, c.durSec / 60) * 0.5;            // clips largos llenan la ventana
      puntos += hash(`${this.estado.semilla}|${emisoraId}|${c.clave}`) * 12; // orden propio
      // Horizonte: no robar el clip que otra emisora necesitará al acabar
      // el suyo (dueño ajeno que queda libre dentro de mi duración).
      for (const f of finesAjenos) {
        // Desincronizar transiciones (r46: 60→120 a <90 s). Ronda 64:
        // escalón central ≤15 s = 240. Ronda 67: tercer escalón ≤45 s =
        // 180 (barrido 7 variantes, validación 128 semillas fixture 5:
        // sync máx 6,41→4,72 %, media 3,02→2,88 %, solape máx 53,5→0 %,
        // identidad mín y duros sin cambio; fixture 10 imposible sync
        // media igual). Ancho 10/20/30, altura 200/280 y ventana 75
        // rompían solape o sync en validación amplia.
        { const dFin = Math.abs(fin - f.fin);
          if (dFin < 90000) puntos -= dFin <= 15000 ? 240 : (dFin <= 45000 ? 180 : 120); }
        if (f.soloDesync || f.fin > fin) continue; // ronda 51
        if (String(this.estado.duenos[c.clave]) === String(f.id)) puntos -= 110; // ronda 60: f.id es clave texto // ronda 16: barrido 24 semillas, sinc/pares/identidad sin duros
        else if (afin.has(String(f.id)) && !afin.has(String(emisoraId))) puntos -= 60; // ronda 60
      }
      // Fase propia (ronda 52): cada emisora prefiere acabar cerca de su
      // fase en un ciclo de 300 s (semilla+emisora; ronda 55), para que las
      // transiciones se repartan en vez de amontonarse. Penalización
      // suave (máx. 15) que no pisa identidad (dueño 500): barrido
      // 16 semillas fixture 5 sync máx 4,7→4,4 %, media 3,31→3,01 %;
      // proxy 10 (613 min) identidad mín 22,6→38,9 % y solape 19,7→0 %,
      // sync media 7,65→7,75 % (proxy cuantizado, duraciones múltiplos
      // de 30 s; el veredicto real sale de la re-sim con db.json en OVH).
      {
        const pos = ((fin / 1000) % 300 + 300) % 300;
        let dFase = Math.abs(pos - fasePropia);
        dFase = Math.min(dFase, 300 - dFase);
        puntos -= Math.min(15, dFase * 0.1); // ronda 55: cap 30→15; barrido 20 variantes x16 semillas + validación 32: sync máx 4,7→3,6 %, media 3,19→2,75 %, identidad/solape/duros sin cambio
      }
      if (clavePrevia && paresAjenos.has(clavePrevia + '>' + c.clave)) puntos -= 999; // anti-par
      // En niveles relajados manda maximizar la separación (violar lo menos).
      const claveOrden = nivel === 0 ? puntos
        : Math.min(separacionMs / 60000, 600) * 1000 + puntos;
      const videoId = c.ids.find((id) => bolsa.has(String(id))) || c.ids[0]; // ronda 60
      const cand = { clave: c.clave, videoId, nombre: c.nombre, durSec: c.durSec,
        inicio: ahora, fin, nivel, separacionMin: separacionMs / 60000, puntos, claveOrden };
      const estrenoAjeno = this._estrenos?.has(c.clave) && afin.size && !afin.has(String(emisoraId)) // ronda 60
        && !this.estado.historial.some((h) => h.clave === c.clave);
      if (!estrenoAjeno) {
        if (!mejor || cand.nivel < mejor.nivel
          || (cand.nivel === mejor.nivel && cand.claveOrden > mejor.claveOrden)) mejor = cand;
      } else if (!mejorEstrenoAjeno || cand.nivel < mejorEstrenoAjeno.nivel
        || (cand.nivel === mejorEstrenoAjeno.nivel && cand.claveOrden > mejorEstrenoAjeno.claveOrden)) mejorEstrenoAjeno = cand;
    }
    return (mejor && mejor.nivel < 2) ? mejor : (mejorEstrenoAjeno && (!mejor || mejorEstrenoAjeno.nivel < mejor.nivel) ? mejorEstrenoAjeno : mejor);
  }

  // Pide el siguiente clip para una emisora y lo registra (actual+historial).
  _ahora(ahora) { return Number.isFinite(ahora) ? ahora : (Number.isFinite(this.now()) ? this.now() : Date.now()); }

  // Ronda 31: reserva vencida caduca. Si una emisora cae sin liberar (o el
  // servidor reinicia) y vuelve horas después, su forzado «siguiente» ya
  // debió sonar: prever lo devolvía con inicio en el pasado y pedir lo
  // resucitaba tras el clip elegido, sin mirar si otra emisora lo puso
  // dentro de la ventana. Fin <= ahora = caducada; si aún está en su
  // ventana (inicio <= ahora < fin) se respeta.
  _podarReservas(ahora) {
    let podada = false;
    for (const k of Object.keys(this.estado.reservas))
      if (this.estado.reservas[k].fin <= ahora) { delete this.estado.reservas[k]; podada = true; }
    if (podada) this._guardar();
  }

  // Ronda 40: reserva de clip borrado no bloquea ni se anuncia. Si el clip
  // forzado «siguiente» se elimina de db.videos sin liberar, su reserva
  // quedaba para siempre: prever lo anunciaba como siguiente forzado
  // inexistente y cada pedir lo desplazaba tras el clip elegido (+10,
  // +20 min...) sin consumirse nunca (pedir elige del catalogo). Analoga
  // a la emisora borrada de la ronda 34. Solo con catalogo no vacio:
  // sincronizar antes de cargar videos no debe borrar reservas reales.
  _podarReservasSinClip() {
    if (!this._catalogo.size) return;
    let podada = false;
    for (const k of Object.keys(this.estado.reservas))
      if (!this._catalogo.has(this.estado.reservas[k].clave)) { delete this.estado.reservas[k]; podada = true; }
    if (podada) this._guardar();
  }

  pedir({ emisoraId, videos, emisoras, ahora = this.now() } = {}) {
    if (!idValido(emisoraId)) return null; // ronda 41: sin id valido no hay emisora que registrar
    ahora = this._ahora(ahora);
    this._podarReservas(ahora);
    this.sincronizar(videos, emisoras);
    const sel = this._elegir(emisoraId, ahora);
    if (!sel) return null;
    this._registrar(emisoraId, sel, ahora, false);
    return { ...sel, finPrevisto: sel.fin, relajado: sel.nivel > 0 };
  }

  // Ronda 35: actual vigente = inicio <= ahora < fin. Un actual con
  // inicio futuro (reloj que retrocedio tras registrar, estado corrupto)
  // no esta sonando: presentarlo mentia en la tabla emisora->clip y
  // prever/reservar saltaban a su fin (+2 h en la sonda). El historial
  // conserva la memoria de separacion; solo deja de mandar como actual.
  _actualVigente(emisoraId, ahora) {
    const a = this.estado.actual[emisoraId];
    return a && a.inicio <= ahora && a.fin > ahora ? a : null;
  }

  // Siguiente previsto sin registrar (panel /api/dj y queueStatus).
  prever({ emisoraId, videos, emisoras, ahora = this.now() } = {}) {
    if (!idValido(emisoraId)) return null; // ronda 41
    ahora = this._ahora(ahora);
    this._podarReservas(ahora); // ronda 31
    this.sincronizar(videos, emisoras);
    const reserva = this.estado.reservas[emisoraId];
    // Ronda 57: con reserva manda la reserva; la previsión blanda previa
    // de otro clip ya no va a sonar y no debe seguir bloqueando a las demás.
    if (reserva) { delete this._previsiones[emisoraId];
      return { videoId: reserva.videoId, clave: reserva.clave,
      nombre: this._catalogo.get(reserva.clave)?.nombre || reserva.clave,
      inicioPrevisto: reserva.inicio, forzado: true }; }
    const actual = this._actualVigente(emisoraId, ahora); // ronda 35
    const inicio = actual ? actual.fin : ahora;
    const sel = this._elegir(emisoraId, inicio);
    if (sel) this._previsiones[emisoraId] = { clave: sel.clave, videoId: sel.videoId,
      emisora: emisoraId, inicio, fin: inicio + sel.durSec * 1000 };
    else delete this._previsiones[emisoraId]; // ronda 57: sin candidatos, la vieja no bloquea
    return sel ? { videoId: sel.videoId, clave: sel.clave, nombre: sel.nombre,
      inicioPrevisto: inicio, forzado: false } : null;
  }

  _registrar(emisoraId, sel, ahora, forzado) {
    delete this._previsiones[emisoraId]; // ronda 49
    this._cerrarActual(emisoraId, ahora);
    const entrada = { clave: sel.clave, videoId: sel.videoId, emisora: emisoraId,
      inicio: ahora, fin: ahora + sel.durSec * 1000, forzado: !!forzado };
    this.estado.historial.push(entrada);
    // Ronda 42: registrar con el reloj hacia atras no debe desordenar el
    // historial en caliente (mismo invariante que en el constructor).
    const hist = this.estado.historial;
    if (hist.length > 1 && hist[hist.length - 2].inicio > entrada.inicio)
      hist.sort((x, y) => x.inicio - y.inicio);
    this.estado.actual[emisoraId] = entrada;
    const reserva = this.estado.reservas[emisoraId];
    if (reserva && reserva.clave === sel.clave) delete this.estado.reservas[emisoraId];
    else if (reserva) { // la reserva forzada se desplaza tras este clip
      reserva.inicio = entrada.fin;
      reserva.fin = entrada.fin + (this._catalogo.get(reserva.clave)?.durSec || DUR_DEFECTO_SEC) * 1000;
    }
    this._guardar();
    return entrada;
  }

  _cerrarActual(emisoraId, fin) {
    const a = this.estado.actual[emisoraId];
    if (!a) return;
    // Ronda 29: si el reloj retrocede (NTP/manual), fin<inicio dejaba un
    // intervalo inválido que el saneamiento descartaba al reiniciar y se
    // perdía la memoria de separación. El cierre nunca precede al inicio:
    // se conserva el inicio (la separación se mide desde ahí).
    const cierre = Math.max(fin, a.inicio + 1);
    if (a.fin > cierre) a.fin = cierre; // corte «ahora» o parada: fin real
    // Tras reiniciar, actual e historial son copias distintas en JSON:
    // sincronizar la entrada del historial que le corresponde.
    for (const h of this.estado.historial) {
      if (String(h.emisora) === String(emisoraId) && h.inicio === a.inicio && h.clave === a.clave && h.fin > cierre) h.fin = cierre; // ronda 60
    }
    delete this.estado.actual[emisoraId];
  }

  // Forzado que empieza ya (addVideo «ahora», forzado «siguiente» al llegar,
  // o elección de la cola en emisoras sin bucle): manda y queda registrado.
  registrarInicio({ emisoraId, video, videos, emisoras, ahora = this.now() } = {}) {
    ahora = this._ahora(ahora);
    if (!idValido(emisoraId) || !video || !idValido(video.id)) return null; // ronda 41
    this._podarReservas(ahora); // ronda 39: sin esto _registrar desplazaba y resucitaba una reserva vencida
    this.sincronizar(videos, emisoras);
    const clave = claveCanonica(video) || String(video.id); // ronda 24
    const durSec = this._catalogo.get(clave)?.durSec || durPlausible(video?.durationSec) || DUR_DEFECTO_SEC;
    return this._registrar(emisoraId, { clave, videoId: video.id, durSec }, ahora, true);
  }

  // Forzado «siguiente»: reserva con inicio previsto = fin del actual, para
  // que las demás emisoras lo esquiven desde ya (horizonte).
  reservar({ emisoraId, video, videos, emisoras, ahora = this.now() } = {}) {
    ahora = this._ahora(ahora);
    if (!idValido(emisoraId) || !video || !idValido(video.id)) return null; // ronda 41
    this._podarReservas(ahora); // ronda 39: reservas ajenas vencidas no bloquean
    this.sincronizar(videos, emisoras);
    const clave = claveCanonica(video) || String(video.id); // ronda 24
    const durSec = this._catalogo.get(clave)?.durSec || durPlausible(video?.durationSec) || DUR_DEFECTO_SEC;
    const actual = this._actualVigente(emisoraId, ahora); // ronda 35
    const inicio = actual ? actual.fin : ahora;
    this.estado.reservas[emisoraId] = { clave, videoId: video.id, emisora: emisoraId,
      inicio, fin: inicio + durSec * 1000, forzado: true };
    delete this._previsiones[emisoraId]; // ronda 57: la reserva sustituye a la previsión blanda
    this._guardar();
    return this.estado.reservas[emisoraId];
  }

  // Emisora detenida: su actual termina ahora y sale del reparto.
  liberar(emisoraId, ahora = this.now()) {
    if (!idValido(emisoraId)) return; // ronda 41
    ahora = this._ahora(ahora);
    this._cerrarActual(emisoraId, ahora);
    delete this.estado.reservas[emisoraId];
    delete this._previsiones[emisoraId]; // ronda 49
    this.estado.firmaDuenos = null; // repartir sin ella en la próxima sincronización
    this._guardar();
  }

  _guardar() {
    // Historial rodante: basta ventana×3 (frescura) y un tope duro.
    const corte = this._ahora() - this.ventanaMs * 3; // ronda 24: now() NaN podaba todo
    if (this.estado.historial.length > 600)
      this.estado.historial = this.estado.historial.filter((h) => h.fin > corte).slice(-600);
    try { this.persistir(this.estado); } catch { /* persistir nunca tumba el directo */ }
  }

  // Estado público para GET /api/dj.
  estadoPublico({ videos, emisoras, ahora = this.now() } = {}) {
    ahora = this._ahora(ahora);
    [videos, emisoras] = limpiarEntradas(videos, emisoras);
    this.sincronizar(videos, emisoras);
    const minutosUnicos = [...this._catalogo.values()].reduce((s, c) => s + c.durSec, 0) / 60;
    const activas = emisoras.filter((e) => e.activa).length;
    return {
      ventanaMin: this.ventanaMs / 60000,
      catalogo: { entradas: videos.length, clipsUnicos: this._catalogo.size,
        minutosUnicos: Math.round(minutosUnicos * 10) / 10,
        minutosNecesarios60: activas * (this.ventanaMs / 60000),
        faltanMin: Math.max(0, Math.round((activas * (this.ventanaMs / 60000) - minutosUnicos) * 10) / 10) },
      emisoras: emisoras.map((em) => {
        // Ronda 33: actual vencido no es actual. Si una emisora cae sin
        // liberar (o el servidor reinicia), estadoPublico seguia mostrando
        // como «actual» un clip cuyo fin previsto ya paso (hace 1 h en la
        // sonda), y la tabla emisora->clip de la verificacion en vivo
        // mentia. El historial conserva la memoria de separacion; solo
        // deja de presentarse como sonando. prever() ya partia de ahora.
        const a = this._actualVigente(em.id, ahora); // rondas 33+35
        const minutosDueno = [...this._catalogo.values()]
          .filter((c) => String(this.estado.duenos[c.clave]) === String(em.id)) // ronda 60
          .reduce((s, c) => s + c.durSec, 0) / 60;
        return {
          id: em.id, slug: em.slug || null, nombre: em.name || em.id,
          tema: em.slug || em.name || em.id, activa: !!em.activa,
          bolsa: (em.videoIds || []).length,
          minutosDueno: Math.round(minutosDueno * 10) / 10,
          actual: a ? { videoId: a.videoId, clave: a.clave,
            nombre: this._catalogo.get(a.clave)?.nombre || a.clave,
            desde: new Date(a.inicio).toISOString(),
            finPrevisto: new Date(a.fin).toISOString(), forzado: !!a.forzado } : null,
          siguientePrevisto: (() => { const p = this.prever({ emisoraId: em.id, videos, emisoras, ahora });
            return p ? { ...p, inicioPrevisto: new Date(p.inicioPrevisto).toISOString() } : null; })(),
        };
      }),
    };
  }
}
module.exports = { DJ, claveCanonica, VENTANA_MIN };
