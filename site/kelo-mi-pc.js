/* KELO — Tarjeta «Mi PC» en Herramientas (Business OS).
   Capa aparte, como kelo-subir-video.js: no toca el dock ni su código.
   Busca la vista Herramientas y pone la tarjeta tras la de Subir video
   (o al principio si aquella no está); al tocarla abre ./mi-pc/
   (con ← Atrás y ⌂ Inicio en esa página). */
(function () {
  'use strict';
  var ID = 'kelo-mi-pc-card';

  function tarjeta() {
    var a = document.createElement('a');
    a.id = ID;
    a.href = './mi-pc/';
    a.setAttribute('aria-label', 'Mi PC: ver y controlar mi computadora desde aquí');
    a.style.cssText = 'display:flex;align-items:center;gap:14px;text-decoration:none;' +
      'background:linear-gradient(180deg,#2b2118,#1d150f);color:#f8ecd6;border:1px solid #b08d57;' +
      'border-radius:20px;padding:18px;margin:0 0 14px;box-shadow:0 12px 26px rgba(43,33,24,.4)';
    a.innerHTML = '<span style="width:46px;height:46px;flex:none;border-radius:50%;display:grid;place-items:center;' +
      'background:linear-gradient(180deg,#d9b77c,#b08d57);color:#2b2118;font-size:21px;font-weight:800">▣</span>' +
      '<span><b style="display:block;font-size:17px">Mi PC</b>' +
      '<small style="opacity:.88;font-size:13px">Ver y controlar mi computadora desde aquí</small></span>' +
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
        var subir = document.getElementById('kelo-subir-video-card');
        if (subir && subir.parentElement === contenedor) {
          contenedor.insertBefore(tarjeta(), subir.nextSibling);
        } else {
          contenedor.insertBefore(tarjeta(), titulos[i].nextSibling);
        }
        return;
      }
    }
  }

  new MutationObserver(buscarHerramientas).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== 'loading') buscarHerramientas();
  else document.addEventListener('DOMContentLoaded', buscarHerramientas);
})();
