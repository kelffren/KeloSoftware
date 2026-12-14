/* KELO — Botón «Subir video a todos lados» en Herramientas (Business OS).
   Capa aparte, como kelo-nav-atras.js: no toca el dock ni su código.
   Busca la vista Herramientas y pone la tarjeta grande al principio;
   al tocarla abre ./subir-video/ (con ← Atrás y ⌂ Inicio en esa página). */
(function () {
  'use strict';
  var ID = 'kelo-subir-video-card';

  function tarjeta() {
    var a = document.createElement('a');
    a.id = ID;
    a.href = './subir-video/';
    a.setAttribute('aria-label', 'Subir video a todos lados: un video sale en YouTube, TikTok, Instagram, Facebook, Threads y KeloTok');
    a.style.cssText = 'display:flex;align-items:center;gap:14px;text-decoration:none;' +
      'background:linear-gradient(180deg,#7a2434,#5b1a24);color:#f8ecd6;border:1px solid #b08d57;' +
      'border-radius:20px;padding:18px;margin:0 0 14px;box-shadow:0 12px 26px rgba(91,26,36,.35)';
    a.innerHTML = '<span style="width:46px;height:46px;flex:none;border-radius:50%;display:grid;place-items:center;' +
      'background:#f8ecd6;color:#5b1a24;font-size:20px;font-weight:800">▶</span>' +
      '<span><b style="display:block;font-size:17px">Subir video a todos lados</b>' +
      '<small style="opacity:.88;font-size:13px">Un video, descripción ya puesta, sale en todas tus plataformas</small></span>' +
      '<span style="margin-left:auto;font-size:20px" aria-hidden="true">›</span>';
    return a;
  }

  function buscarHerramientas() {
    if (document.getElementById(ID)) return;
    var titulos = document.querySelectorAll('h1,h2,h3,[role="heading"]');
    for (var i = 0; i < titulos.length; i++) {
      if (/^\s*herramientas\s*$/i.test(titulos[i].textContent || '')) {
        var contenedor = titulos[i].parentElement;
        if (!contenedor || contenedor.offsetParent === null) continue;
        contenedor.insertBefore(tarjeta(), titulos[i].nextSibling);
        return;
      }
    }
  }

  new MutationObserver(buscarHerramientas).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== 'loading') buscarHerramientas();
  else document.addEventListener('DOMContentLoaded', buscarHerramientas);
})();
