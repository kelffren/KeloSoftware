/* KeloLingo · boot-guard.js (script clásico, corre antes que los módulos)
   Si un módulo o el contenido no cargan (red, caché vieja, error), en vez de una pantalla en blanco muestra un mensaje
   amable con «Reintentar». main.mjs marca window.__kloBooted al terminar el arranque. Sin dependencias ni CSS externo. */
(function (w) {
  var shown = false;
  w.__kloBooted = false;
  function panel(detail) {
    var app = document.getElementById('app'); if (!app) return;
    var retry = (function () { try { var u = new URL(location.href); u.searchParams.set('v', String(Date.now())); return u.href; } catch (e) { return location.href; } })();
    var embedded = /[?&]embed=1/.test(location.search);
    app.innerHTML = '<section class="kl-error" role="alert" style="max-width:420px;margin:0 auto;padding:36px 22px;font-family:system-ui,sans-serif;color:#263D30;text-align:center">' +
      '<h1 style="font-size:22px;margin:0 0 10px">No pudimos abrir KeloLingo</h1>' +
      '<p style="margin:0 0 18px;line-height:1.5">Revisa tu conexión y vuelve a intentarlo. Tu progreso está guardado en este dispositivo y no se pierde.</p>' +
      '<a data-action="retry" href="' + retry + '" style="display:block;padding:14px;border-radius:16px;background:#263D30;color:#fff;font-weight:800;text-decoration:none;margin-bottom:10px">Reintentar</a>' +
      (embedded ? '' : '<a href="../academy/" style="display:block;padding:12px;color:#263D30;font-weight:700">Volver a KELO Academy</a>') +
      '<p style="font-size:11px;opacity:.6;margin-top:14px">' + String(detail || '').slice(0, 80).replace(/[<>&"]/g, '') + '</p></section>';
  }
  function show(detail, force) { if ((shown || w.__kloBooted) && !force) return; shown = true; panel(detail); }
  w.__kloShowError = function (err) {
    show(err && err.message ? err.message : 'error', true);
    try { setTimeout(function () { throw err; }, 0); } catch (e) {} /* lo recoge el log de errores KELO */
  };
  w.addEventListener('error', function (ev) {
    var t = ev && ev.target;
    if (t && t.tagName === 'SCRIPT' && /\.m?js(\?|$)/.test(t.src || '')) show('no cargó ' + String(t.src).split('/').pop().split('?')[0]);
  }, true);
  setTimeout(function () { if (!w.__kloBooted) show('tardó demasiado'); }, 9000);
})(window);
