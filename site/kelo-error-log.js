/* KELO Error Log — capa aditiva para TODO el proyecto (orden fundador 2026-12-13).
   Captura errores JS, promesas, fetch/red y recursos; asigna código dictable
   KELO-ERR-XXXXXX; guarda local (últimos 200) y envía al servidor si hay endpoint.
   Nunca registra claves/tokens/contraseñas: redacta antes de guardar/enviar.
   Uso: <script src="kelo-error-log.js" defer></script> (diferido, no bloquea el render).
   Los errores anteriores a su ejecucion los encola un stub inline minimo (window.__keloEq) que este script drena.
   Opcional antes: window.KELO_ERROR_ENDPOINT='https://.../errores';
                    window.KELO_MODULO='meet'; window.KELO_VERSION='commit-o-version'; */
(function () {
  'use strict';
  if (window.__keloErrorLog) return; window.__keloErrorLog = true;
  var LS = 'kelo-error-log-v1', MAX = 200;
  var ENDPOINT = window.KELO_ERROR_ENDPOINT || '';
  var vistos = {}; // dedupe: mismo error en 10 s cuenta una vez (con contador)

  function redactar(s) {
    if (s == null) return '';
    s = String(s);
    s = s.replace(/([?&](?:k|key|token|clave|password|passwd|secret|auth|api[_-]?key)=)[^&\s"']+/gi, '$1[OCULTO]');
    s = s.replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._\-+/=]+/g, '$1 [OCULTO]');
    s = s.replace(/\b(?:ghp|gho|github_pat|sk|rk|pk)_[A-Za-z0-9_\-]{8,}/g, '[OCULTO]');
    s = s.replace(/("(?:password|passwd|clave|token|secret|api[_-]?key|authorization)"\s*:\s*")[^"]*(")/gi, '$1[OCULTO]$2');
    s = s.replace(/\b(password|passwd|clave|token|secret|api[_-]?key)\s*[:=]\s*[^\s"',;]+/gi, '$1=[OCULTO]');
    s = s.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[correo]');
    s = s.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[oculto]');
    return s.slice(0, 4000);
  }
  function modulo() {
    if (window.KELO_MODULO) return String(window.KELO_MODULO).slice(0, 40);
    var p = (location.pathname || '').toLowerCase();
    var mapa = [['meet', 'meet'], ['global-room', 'global-rooms'], ['interpreter', 'interprete'],
      ['business', 'business-os'], ['stream', 'stream'], ['arbol', 'arbol-palabras'],
      ['kelolingo', 'kelolingo'], ['word-rush', 'word-rush'], ['time-rush', 'time-rush'],
      ['rpg', 'rpg'], ['curso', 'curso'], ['academy', 'academy'], ['aprende', 'seo'],
      ['libro', 'libros'], ['correos', 'correos'], ['kelotok', 'kelotok']];
    for (var i = 0; i < mapa.length; i++) if (p.indexOf(mapa[i][0]) >= 0) return mapa[i][1];
    return 'general';
  }
  function codigo(semilla) {
    var h = 5381; for (var i = 0; i < semilla.length; i++) h = ((h << 5) + h + semilla.charCodeAt(i)) >>> 0;
    var t = Date.now().toString(36).toUpperCase().slice(-3);
    return 'KELO-ERR-' + h.toString(36).toUpperCase().padStart(4, '0').slice(-4) + t.slice(-2);
  }
  function leer() { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } }
  function guardar(lista) { try { localStorage.setItem(LS, JSON.stringify(lista.slice(-MAX))); } catch (e) {} }

  function registrar(tipo, mensaje, stack, contexto) {
    try {
      mensaje = redactar(mensaje || 'Error sin mensaje');
      var mod = modulo(), clave = mod + '|' + tipo + '|' + mensaje.slice(0, 120), ahora = Date.now();
      if (vistos[clave] && ahora - vistos[clave] < 10000) return null;
      vistos[clave] = ahora;
      var ev = {
        codigo: codigo(clave + ahora), fecha: new Date(ahora).toISOString(),
        fechaET: new Date(ahora).toLocaleString('es-US', { timeZone: 'America/New_York' }) + ' ET',
        tipo: tipo, modulo: mod, pantalla: redactar(location.pathname + location.hash),
        mensaje: mensaje, stack: redactar(stack || ''),
        url: redactar(location.href), navegador: redactar(navigator.userAgent).slice(0, 200),
        version: String(window.KELO_VERSION || document.documentElement.dataset.version || 'sin-version').slice(0, 60),
        contexto: redactar(contexto || '')
      };
      var lista = leer(); lista.push(ev); guardar(lista);
      if (ENDPOINT) {
        var cuerpo = JSON.stringify(ev);
        if (navigator.sendBeacon) navigator.sendBeacon(ENDPOINT, new Blob([cuerpo], { type: 'application/json' }));
        else fetch(ENDPOINT, { method: 'POST', body: cuerpo, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(function () {});
      }
      try { console.warn('[KELO Error Log]', ev.codigo, ev.modulo, ev.mensaje); } catch (e) {}
      return ev;
    } catch (e) { return null; }
  }

  // Detiene el stub inline (si existe) para no duplicar; sus eventos se reenvian al final.
  var cola = window.__keloEq || []; if (window.__keloEqOff) { try { window.__keloEqOff(); } catch (e) {} }
  window.addEventListener('error', function (e) {
    if (e.target && e.target !== window && (e.target.src || e.target.href)) {
      registrar('recurso', 'No cargó: ' + (e.target.src || e.target.href), '', e.target.tagName);
    } else {
      registrar('javascript', e.message, e.error && e.error.stack,
        (e.filename || '') + ':' + (e.lineno || '') + ':' + (e.colno || ''));
    }
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason;
    registrar('promesa', (r && r.message) || r, r && r.stack, '');
  });
  if (window.fetch) {
    var fetchOrig = window.fetch;
    window.fetch = function () {
      var url = redactar((arguments[0] && arguments[0].url) || arguments[0] || '');
      return fetchOrig.apply(this, arguments).then(function (res) {
        if (res && !res.ok && url.indexOf('/errores') < 0)
          registrar('red', 'HTTP ' + res.status + ' en ' + url, '', res.statusText || '');
        return res;
      }, function (err) {
        if (url.indexOf('/errores') < 0) registrar('red', 'Fallo de red en ' + url + ': ' + (err && err.message), err && err.stack, '');
        throw err;
      });
    };
  }
  // Reenvia los errores capturados antes de que este script (diferido) se ejecutara.
  cola.forEach(function (x) {
    if (x.t === 'unhandledrejection') { var r = x.r; registrar('promesa', (r && r.message) || r, r && r.stack, ''); }
    else if (x.u) registrar('recurso', 'No cargó: ' + x.u, '', x.g);
    else registrar('javascript', x.m, x.s, (x.f || '') + ':' + (x.l || '') + ':' + (x.c || ''));
  });
  window.__keloEq = [];

  // API pública: cualquier módulo puede reportar con contexto propio.
  window.KELOError = {
    registrar: function (mensaje, contexto) { return registrar('manual', mensaje, new Error().stack, contexto || ''); },
    listar: leer,
    limpiar: function () { guardar([]); },
    ultimo: function () { var l = leer(); return l[l.length - 1] || null; }
  };
})();
