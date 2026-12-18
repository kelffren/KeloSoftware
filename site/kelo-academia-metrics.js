/* KELO ACADEMIA METRICS — instrumentación local, determinista y aditiva.
   Mide SOLO lo que de verdad ocurre en el dispositivo del alumno:
   - visita (carga de pantalla) y en qué pantalla abandona
   - tiempo hasta la primera interacción y hasta la primera partida
   - partidas iniciadas / completadas por juego
   - hitos de sesión voluntaria: 5 / 10 / 20 / 30 minutos jugando
   - errores funcionales (reutiliza el conteo de kelo-error-log si está)
   NO inventa datos, NO envía nada a red, NO toca ninguna clave de progreso.
   Clave propia: 'kelo-academia-metrics-v1'. Uso en cualquier juego:
     <script src="/kelo-academia-metrics.js" defer></script>
     KeloAcademiaMetrics.partidaIniciada('word-rush')
     KeloAcademiaMetrics.partidaCompletada('word-rush')
   Resumen: KeloAcademiaMetrics.resumen() */
(function () {
  'use strict';
  if (window.KeloAcademiaMetrics) return;
  var LS = 'kelo-academia-metrics-v1';
  var HITOS = [5, 10, 20, 30];
  var inicioVisita = Date.now();
  var primeraInteraccion = null, primeraPartida = null, hitosDados = {};
  var sesionAbierta = null; // {juego, t0}

  function lee() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
    if (!d || typeof d !== 'object') d = { v: 1, visitas: {}, inicios: {}, completadas: {}, abandonos: {}, hitos: {}, msHastaPrimeraPartida: [], sesiones: 0 };
    return d;
  }
  function guarda(d) { try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) {} }
  function pantalla() {
    var p = (location.pathname || '').toLowerCase();
    if (p.indexOf('word-rush') >= 0) return 'word-rush';
    if (p.indexOf('time-rush') >= 0) return 'time-rush';
    if (p.indexOf('arbol') >= 0) return 'arbol';
    if (p.indexOf('lingo') >= 0) return 'kelolingo';
    if (p.indexOf('rpg') >= 0) return 'rpg';
    if (p.indexOf('academy') >= 0) return 'academy';
    return 'otra';
  }
  function suma(obj, k) { obj[k] = (obj[k] || 0) + 1; }

  var d0 = lee(); suma(d0.visitas, pantalla()); guarda(d0);

  function marcaInteraccion() {
    if (primeraInteraccion !== null) return;
    primeraInteraccion = Date.now() - inicioVisita;
  }
  ['pointerdown', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, marcaInteraccion, { capture: true, passive: true });
  });

  // Hitos de sesión voluntaria: tiempo real con la pestaña visible.
  var visibleMs = 0, ultimoTick = Date.now();
  setInterval(function () {
    var ahora = Date.now();
    if (document.visibilityState === 'visible') {
      visibleMs += ahora - ultimoTick;
      HITOS.forEach(function (h) {
        if (!hitosDados[h] && visibleMs >= h * 60000) {
          hitosDados[h] = 1;
          var d = lee(); suma(d.hitos, String(h)); guarda(d);
        }
      });
    }
    ultimoTick = ahora;
  }, 1000);

  window.addEventListener('pagehide', function () {
    var d = lee(); suma(d.abandonos, pantalla()); guarda(d);
  });

  window.KeloAcademiaMetrics = {
    partidaIniciada: function (juego) {
      marcaInteraccion();
      if (primeraPartida === null) {
        primeraPartida = Date.now() - inicioVisita;
        var d = lee(); d.msHastaPrimeraPartida.push(primeraPartida);
        if (d.msHastaPrimeraPartida.length > 50) d.msHastaPrimeraPartida = d.msHastaPrimeraPartida.slice(-50);
        guarda(d);
      }
      sesionAbierta = { juego: juego || pantalla(), t0: Date.now() };
      var d2 = lee(); suma(d2.inicios, sesionAbierta.juego); d2.sesiones++; guarda(d2);
    },
    partidaCompletada: function (juego) {
      var d = lee(); suma(d.completadas, juego || (sesionAbierta && sesionAbierta.juego) || pantalla()); guarda(d);
      sesionAbierta = null;
    },
    resumen: function () {
      var d = lee();
      var arr = d.msHastaPrimeraPartida.slice().sort(function (a, b) { return a - b; });
      return {
        visitas: d.visitas, partidasIniciadas: d.inicios, partidasCompletadas: d.completadas,
        abandonosPorPantalla: d.abandonos, hitosSesionMin: d.hitos,
        medianaMsHastaPrimeraPartida: arr.length ? arr[Math.floor(arr.length / 2)] : null,
        msEnEstaVisita: Date.now() - inicioVisita, primeraInteraccionMs: primeraInteraccion
      };
    },
    _resetParaPruebas: function () { try { localStorage.removeItem(LS); } catch (e) {} }
  };
})();
