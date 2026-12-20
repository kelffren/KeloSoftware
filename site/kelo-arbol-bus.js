/* KELO · Árbol de Palabras — bus de progreso general (orden del fundador 2026-12-12)
   «conéctalo también a time rush a kelo lingo word rush kelo rpg sera el progreso
   general… cuando la veamos por primera vez en cualquiera de los modos y luego a
   medida que la práctiquemos nos va dando puntos para subirla de nivel, de momento
   el nivel máximo es 9, debe decir nivel y puntaje de la palabra, después del
   nivel 9 la palabra puede seguir cogiendo puntaje».

   Uso (una línea por gancho, nunca rompe el juego):
     KeloArbolBus.registrarVista(palabraOFrase, 'Time Rush')   // se muestra en pantalla
     KeloArbolBus.registrarAcierto(palabraOFrase, 'KeloLingo') // +10 (base opcional: 15 en batalla/reloj)
     KeloArbolBus.registrarFallo(palabraOFrase, 'Word Rush')   // +0, sin castigo
     KeloArbolBus.desbloquear([palabras], 'Curso', 'Día 3')    // completar acción: +10 a cada una
     KeloArbolBus.desbloquearSiguientes(2, 'KELO RPG', 'victoria contra jefe')
     KeloArbolBus.estado() / .celebrar(n, fuente)

   PUNTOS: vista primera vez +5 (una vez) · acierto +10 · acierto en batalla o
   contra reloj +15 (lo pasa el modo) · completar lección/día/misión +10 a cada
   palabra de la acción · fallo +0 (nunca resta ni baja nivel). Anti-farmeo suave:
   tras el 3.er acierto de la misma palabra en la misma sesión/modo, mitad
   (redondeo arriba, mínimo +2).
   NIVELES 1–9 por puntaje acumulado, umbrales: N1 al descubrirla (0), N2=30,
   N3=80, N4=160, N5=280, N6=450, N7=680, N8=980, N9=1.400. Nivel 9 =
   masterizada; el puntaje sigue subiendo sin techo. Nunca baja de nivel.
   Esquema localStorage 'kelo-arbol-v1' v2 (compatible con v1 {m,ultima}):
   {v:2, m:{clave:{p,a,i,pts,nv,f,t,u}}, ultima, vista}
   p = maestría % derivada de pts (tope 100); una sola verdad: pts. */
(function () {
  'use strict';
  var CLAVE = 'kelo-arbol-v1';
  var UMBRALES = [0, 0, 30, 80, 160, 280, 450, 680, 980, 1400]; // índice = nivel
  /* 721 oficiales NGSL-Spoken 1.2 en orden de frecuencia (Browne & Culligan 2017,
     CC BY-SA 4.0) + raíz de saludos de la foto fuera del conteo. */
  var OFICIALES = 'be the you and it to a have of do not that they we in he know get go so this but on pause i unclear for think like there will say she what just well one with if at all about or as would then because right can no up mean out see thing yes when really want come now some good from time people very yeah make look two take here which could work more who other laugh where use something how back year by any lot way put down give sort three much actually need talk kind tell only should over little day into bit try why okay off first than too five let call four last start quite still find probably even might through point anything laughter week before again problem never same big feel ask question also different sure long always school happen course keep another nice read hundred leave many after thank meet stuff end number hear next six pay money place remember maybe old test home change though house new live part kid interest around write most move every today twenty else anyway child buy fact play great job seem man night away pound issue own area half bad round eight help ten whole everything minute may whether student guess whatever car sit bring book name run show word suppose morning must understand month both idea seven pretty somebody able item hour side enough ever important late turn between thousand few term life nine believe far sorry set thirty nothing case real second mind woman guy each hard couple love speak group together high friend build family watch country plan fifty send obviously reason yet walk either wait already person open once deal report stop hand alright example cause information please exactly ago room answer spend stay rather certainly breath while everybody clear eat perhaps early care pick type matter such until hope level small line close phone least under someone system cost state sometimes paper top concern true since order government sound tomorrow service wrong lose easy water program parent break agree business within door drive sense stand basically process hold cut moment girl past without learn young anybody teacher become member train class forty company begin fine support head world nineteen dad view decide finish expect particular percent shop situation involve check along full form sell story certain local ring figure twelve wonder boy usually public less worry funny yesterday road discussion front record across absolutely short policy difficult teach mine piece provide comment cover mother almost list difference ninety against forget page light happy yourself myself dollar cough tape allow wear forward follow experience clock listen decision mention somewhere eighty bloody age outside letter during language card large stick base picture table enjoy party continue pass add sixty often fall grow general drink carry response price include bed position soon suggest office possible fifteen sign face draw low although dog present amount market sing save game lovely choice ready food die health color community mathematics miss address town win foot raise discuss committee pull box dear consider rest increase nobody computer budget fun depend particularly study tonight everyone afternoon notice baby chance standard especially middle press till million seventy city realize score weekend black lead result fit staff control definitely conversation further straight free shall develop college opportunity near ought per bear date offer grade toward war throw major charge rate individual music doctor husband force load effect wish team eleven worth brief law unless future behind site white special main trouble project father quality themselves sleep share available hit fair news bottom strong note step subject clean wife machine cool drop land period bother development detail marry power tax benefit cold imagine vote hang education anyone national fire council instead bill catch tend account statement board summer text brother fairly holiday dinner fund sister noise push accept police kill travel explain movie hair specific tea hate center degree choose research body rule produce size ahead fill extra value bag stage eye window park hot document relate evening itself several product wonderful relationship floor hospital plus quick lady mile aware contact single copy effort review trade sale totally therefore air church visit awful action completely affect cheap receive require street red focus surprise apply correct various bet normally purpose bus create'.split(' ');
  var RAIZ = ['hello', 'hi', 'are', 'my', 'thanks', 'is'];
  var EN_MAPA = {};
  OFICIALES.concat(RAIZ).forEach(function (w) { EN_MAPA[w] = 1; });
  var sesion = {}; // anti-farmeo: clave|fuente -> aciertos en esta sesión

  function nivelDe(pts) { var n = 1; for (var k = 2; k <= 9; k++) if (pts >= UMBRALES[k]) n = k; return n; }
  function maestriaDe(pts) { return pts > 0 ? Math.max(6, Math.min(100, Math.round(pts / 14))) : 0; }
  function tokens(texto) {
    var vistos = {}, out = [];
    String(texto == null ? '' : texto).toLowerCase().replace(/[^a-z' -]/g, ' ').split(/[\s-]+/)
      .forEach(function (t) { t = t.replace(/^'+|'+$/g, ''); if (t && EN_MAPA[t] && !vistos[t]) { vistos[t] = 1; out.push(t); } });
    return out;
  }
  function lee() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) {}
    if (!d || typeof d !== 'object' || !d.m) d = { v: 2, m: {}, ultima: null, vista: 0 };
    /* migración v1 -> v2 sin perder nada: pts desde la maestría % guardada */
    for (var k in d.m) {
      var w = d.m[k] || (d.m[k] = {});
      if (typeof w.pts !== 'number') w.pts = Math.round((w.p || 0) * 14);
      w.a = w.a | 0; w.i = w.i | 0; w.nv = nivelDe(w.pts); w.p = maestriaDe(w.pts);
      if (!w.f) w.f = 'Árbol'; if (!w.t) w.t = 0; if (!w.u) w.u = w.t;
    }
    d.v = 2; if (typeof d.vista !== 'number') d.vista = 0;
    return d;
  }
  function guarda(d) {
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {}
    /* aviso en la misma página (compatible hacia atrás): el Árbol hace viajar el fuego en vivo */
    try { window.dispatchEvent(new CustomEvent('kelo-arbol:cambio', { detail: { ultima: d.ultima } })); } catch (e) {}
  }

  /* --- mini-toast dorado agrupado, no bloquea el juego --- */
  var colaToast = [], toastTimer = null, toastEl = null;
  function toast(texto) {
    try {
      if (typeof document === 'undefined' || !document.body) return;
      colaToast.push(texto);
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        var msgs = colaToast.splice(0); if (!msgs.length) return;
        if (!toastEl) {
          toastEl = document.createElement('div');
          toastEl.setAttribute('role', 'status');
          toastEl.style.cssText = 'position:fixed;left:50%;top:var(--kelo-toast-top,calc(12px + env(safe-area-inset-top)));' +
            'transform:translate(-50%,-16px);z-index:2147483000;pointer-events:none;opacity:0;' +
            'transition:opacity .35s,transform .35s;max-width:min(92vw,430px);text-align:center;' +
            'background:linear-gradient(180deg,#3a2a10,#241a08);color:#ffe9a8;border:1px solid #c9972f;' +
            'border-radius:14px;padding:10px 16px;font:700 15px Georgia,serif;' +
            'box-shadow:0 8px 28px rgba(60,40,0,.45),inset 0 0 18px rgba(255,190,40,.18)';
          document.body.appendChild(toastEl);
        }
        toastEl.textContent = msgs.join(' · ');
        toastEl.style.opacity = '1'; toastEl.style.transform = 'translate(-50%,0)';
        setTimeout(function () { if (toastEl) { toastEl.style.opacity = '0'; toastEl.style.transform = 'translate(-50%,-16px)'; } }, 3400);
      }, 700);
    } catch (e) {}
  }

  function diaDe(t) { var d = new Date(t || Date.now());
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  /* aditivo (ciclo 10): libro diario dentro de la misma clave kelo-arbol-v1.
     dias[fecha]={enc,pts} solo palabras oficiales; los clientes viejos lo
     ignoran y este bus ignora su ausencia (retroactivo por marcas t). */
  function sumaHoy(d, clave, nueva, puntos) {
    if (OFICIALES.indexOf(clave) < 0) return;
    if (!d.dias || typeof d.dias !== 'object') d.dias = {};
    var hoy = diaDe(), r = d.dias[hoy] || (d.dias[hoy] = { enc: 0, pts: 0 });
    if (nueva) r.enc++; r.pts += puntos;
    for (var k in d.dias) if (k < diaDe(Date.now() - 7 * 864e5)) delete d.dias[k];
  }
  function toca(d, clave, fuente) {
    var w = d.m[clave], nueva = false;
    if (!w) { w = d.m[clave] = { p: 0, a: 0, i: 0, pts: 0, nv: 1, f: fuente, t: Date.now(), u: Date.now() }; nueva = true; }
    if (!w.t) { w.t = Date.now(); w.f = fuente; nueva = w.pts === 0; }
    w.u = Date.now();
    return { w: w, nueva: nueva };
  }
  function suma(d, clave, fuente, puntos, subidas) {
    var r = toca(d, clave, fuente), w = r.w, antes = w.nv;
    if (r.nueva) w.pts += 5; // descubrirla: vista primera vez (+5 una sola vez)
    w.pts += puntos; w.nv = nivelDe(w.pts); w.p = maestriaDe(w.pts);
    sumaHoy(d, clave, r.nueva, puntos + (r.nueva ? 5 : 0));
    if (w.nv > antes) subidas.push({ palabra: clave.toUpperCase(), nv: w.nv });
    d.ultima = clave;
    return { nueva: r.nueva, oficial: OFICIALES.indexOf(clave) >= 0 };
  }
  function avisaSubidas(subidas) {
    if (!subidas.length) return;
    if (subidas.length === 1) toast('🌳 ' + subidas[0].palabra + ' subió a Nivel ' + subidas[0].nv);
    else toast('🌳 ' + subidas.length + ' palabras subieron de nivel en tu Árbol');
  }

  function registrarVista(texto, fuente) {
    try {
      var lista = tokens(texto); if (!lista.length) return { nuevas: 0 };
      var d = lee(), nuevas = 0, nuevasRaiz = 0, subidas = [];
      lista.forEach(function (c) { if (!d.m[c] || !d.m[c].t) { var r = suma(d, c, fuente || 'KELO', 0, subidas);
        if (r.nueva) { if (r.oficial) nuevas++; else nuevasRaiz++; } } });
      if (nuevas || nuevasRaiz) guarda(d);
      return { nuevas: nuevas, nuevasRaiz: nuevasRaiz };
    } catch (e) { return { nuevas: 0 }; }
  }
  function registrarAcierto(texto, fuente, base) {
    try {
      var lista = tokens(texto); if (!lista.length) return { nuevas: 0, subidas: [] };
      var d = lee(), nuevas = 0, nuevasRaiz = 0, subidas = [], ganados = 0;
      lista.forEach(function (c) {
        var k = c + '|' + (fuente || 'KELO');
        sesion[k] = (sesion[k] || 0) + 1;
        var pts = base || 10;
        if (sesion[k] > 3) pts = Math.max(2, Math.ceil(pts / 2));
        ganados += pts;
        var r = suma(d, c, fuente || 'KELO', pts, subidas);
        if (r.nueva) { if (r.oficial) nuevas++; else nuevasRaiz++; }
        d.m[c].a++;
      });
      guarda(d); avisaSubidas(subidas);
      return { nuevas: nuevas, nuevasRaiz: nuevasRaiz, subidas: subidas, puntos: ganados };
    } catch (e) { return { nuevas: 0, subidas: [] }; }
  }
  function registrarFallo(texto, fuente) {
    try {
      var lista = tokens(texto); if (!lista.length) return { nuevas: 0 };
      var d = lee(), nuevas = 0, nuevasRaiz = 0, subidas = [];
      lista.forEach(function (c) { var r = suma(d, c, fuente || 'KELO', 0, subidas);
        if (r.nueva) { if (r.oficial) nuevas++; else nuevasRaiz++; } d.m[c].i++; });
      guarda(d);
      return { nuevas: nuevas, nuevasRaiz: nuevasRaiz };
    } catch (e) { return { nuevas: 0 }; }
  }
  function desbloquear(palabras, fuente, motivo) {
    try {
      var lista = [];
      (palabras || []).forEach(function (p) { tokens(p).forEach(function (c) { if (lista.indexOf(c) < 0) lista.push(c); }); });
      if (!lista.length) return { nuevas: 0, total: 0 };
      var d = lee(), nuevas = 0, nuevasRaiz = 0, subidas = [], ejemplo = null;
      lista.forEach(function (c) { var r = suma(d, c, fuente || 'KELO', 10, subidas);
        if (r.nueva) { if (r.oficial) { nuevas++; ejemplo = ejemplo || c.toUpperCase(); } else nuevasRaiz++; } });
      guarda(d); avisaSubidas(subidas);
      if (nuevas === 1) toast('🌳 ' + ejemplo + ' se encendió en tu Árbol');
      else if (nuevas > 1) toast('🌳 +' + nuevas + ' palabras en tu Árbol' + (motivo ? ' · ' + motivo : ''));
      return { nuevas: nuevas, nuevasRaiz: nuevasRaiz, total: lista.length };
    } catch (e) { return { nuevas: 0, total: 0 }; }
  }
  /* Recompensa sin vocabulario propio (RPG): siguientes apagadas por frecuencia. */
  function desbloquearSiguientes(n, fuente, motivo) {
    try {
      var d = lee(), lista = [];
      for (var i = 0; i < OFICIALES.length && lista.length < (n || 1); i++)
        if (!d.m[OFICIALES[i]] || !d.m[OFICIALES[i]].t) lista.push(OFICIALES[i]);
      return desbloquear(lista, fuente, motivo);
    } catch (e) { return { nuevas: 0, total: 0 }; }
  }
  function celebrar(n, fuente) {
    if (n > 0) toast(n === 1 ? '🌳 +1 palabra nueva en tu Árbol' : '🌳 +' + n + ' palabras nuevas en tu Árbol');
  }
  /* CONTEO ÚNICO (ciclo 12): encendidas/descubiertas/puntos = SOLO las 721
     oficiales, igual que la cabecera del Árbol. La raíz de saludos va aparte
     con su etiqueta (raizDescubiertas/puntosRaiz), nunca mezclada en /721. */
  function estado() {
    try {
      var d = lee(), enc = 0, raiz = 0, mas = 0, total = 0, ptsRaiz = 0, porFuente = {};
      for (var k in d.m) { var w = d.m[k]; if (!w.t || !(w.pts > 0)) continue;
        if (OFICIALES.indexOf(k) >= 0) { enc++; total += w.pts; if (w.nv >= 9) mas++; porFuente[w.f] = (porFuente[w.f] || 0) + 1; }
        else { raiz++; ptsRaiz += w.pts; } }
      return { encendidas: enc, descubiertas: enc, totalOficiales: OFICIALES.length,
        raizDescubiertas: raiz, masterizadas: mas, puntosTotales: total, puntosRaiz: ptsRaiz,
        porFuente: porFuente, ultima: d.ultima };
    } catch (e) { return { encendidas: 0, descubiertas: 0, totalOficiales: OFICIALES.length, raizDescubiertas: 0, masterizadas: 0, puntosTotales: 0, puntosRaiz: 0, porFuente: {} }; }
  }

  /* aditivo (2026-12-15): la siguiente palabra apagada por frecuencia,
     para que cualquier juego/mapa diga «tu próxima palabra» sin leer la clave */
  function siguiente() {
    try { var d = lee();
      for (var i = 0; i < OFICIALES.length; i++)
        if (!d.m[OFICIALES[i]] || !d.m[OFICIALES[i]].t) return OFICIALES[i];
      return null;
    } catch (e) { return null; }
  }

  /* aditivo: lo encendido/sumado HOY en cualquier juego (misión cruzada).
     enc = max(libro diario, marcas t de hoy) para contar también lo jugado
     con clientes viejos sin libro; pts = libro diario. */
  function estadoHoy() {
    try {
      var d = lee(), hoy = diaDe(), encT = 0;
      for (var k in d.m) { var w = d.m[k];
        if (w.t && OFICIALES.indexOf(k) >= 0 && diaDe(w.t) === hoy) encT++; }
      var r = (d.dias && d.dias[hoy]) || { enc: 0, pts: 0 };
      return { dia: hoy, encendidas: Math.max(r.enc | 0, encT), puntos: r.pts | 0 };
    } catch (e) { return { dia: diaDe(), encendidas: 0, puntos: 0 }; }
  }

  window.KeloArbolBus = {
    registrarVista: registrarVista, registrarAcierto: registrarAcierto,
    registrarFallo: registrarFallo, desbloquear: desbloquear,
    desbloquearSiguientes: desbloquearSiguientes, celebrar: celebrar,
    estado: estado, estadoHoy: estadoHoy, siguiente: siguiente,
    rango: function (word) { return OFICIALES.indexOf(String(word).trim().toLowerCase()) + 1; }, nivelDe: nivelDe, UMBRALES: UMBRALES.slice()
  };
})();
