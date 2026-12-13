/* KELO — Modo prueba de 45 segundos del juego REAL (orden del fundador
   2026-12-13: «que realmente puedan probar el juego, el juego que está
   en Kelo Software; crea una prueba de cuarenta y cinco segundos para
   los tres juegos»).
   Se activa solo con ?prueba=45 en la URL. Sin ese parámetro este
   archivo no hace nada y el juego se comporta exactamente igual.
   Entra directo a jugar (toca el botón real de arranque del juego,
   sin registro), muestra el temporizador y a los 45 s detiene la
   prueba con pantalla final + CTA al juego completo y Comenta 100. */
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  if (!params.has('prueba')) return;
  var seg = parseInt(params.get('prueba'), 10);
  if (!isFinite(seg) || seg <= 0) seg = 45;
  seg = Math.max(3, Math.min(45, seg));

  var tag = document.currentScript || {};
  var ds = tag.dataset || {};
  var juego = ds.juego || 'KELO';
  var completo = ds.completo || './';
  var inicioSel = ds.inicio || '';
  var inicio2Sel = ds.inicio2 || '';
  var resultadoSel = ds.resultado || '';
  var pararSel = ds.parar || '';

  var css = document.createElement('style');
  css.textContent =
    '#kelo-prueba-badge{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483000;' +
    'background:#123b2c;color:#faf6ec;font:700 15px/1 system-ui,-apple-system,sans-serif;' +
    'padding:10px 16px;border-radius:999px;border:2px solid #b9822e;box-shadow:0 8px 24px rgba(0,0,0,.35);' +
    'pointer-events:none;white-space:nowrap}' +
    '#kelo-prueba-badge b{color:#f3c96b;font-variant-numeric:tabular-nums}' +
    '#kelo-prueba-fin{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;' +
    'background:rgba(10,32,24,.88);backdrop-filter:blur(6px);padding:20px;box-sizing:border-box}' +
    '#kelo-prueba-fin .caja{background:#fffdf8;color:#1b221e;max-width:420px;width:100%;text-align:center;' +
    'border-radius:24px;padding:32px 26px;border:2px solid #b9822e;box-shadow:0 24px 60px rgba(0,0,0,.45);' +
    'font-family:system-ui,-apple-system,sans-serif}' +
    '#kelo-prueba-fin .sello{display:inline-block;background:#f3e7cd;color:#8a5f1d;font-weight:700;' +
    'letter-spacing:.12em;text-transform:uppercase;font-size:11px;padding:6px 12px;border-radius:999px}' +
    '#kelo-prueba-fin h2{margin:14px 0 6px;font-size:30px;line-height:1.15;color:#123b2c}' +
    '#kelo-prueba-fin .resultado{font-size:20px;font-weight:800;color:#b9822e;margin:8px 0}' +
    '#kelo-prueba-fin p{color:#5d6a62;line-height:1.55;margin:0 0 20px}' +
    '#kelo-prueba-fin a{display:block;text-decoration:none;font-weight:800;border-radius:999px;' +
    'padding:15px 20px;margin:10px 0;font-size:16px}' +
    '#kelo-prueba-fin .oro{background:linear-gradient(180deg,#d9a441,#b9822e);color:#fff}' +
    '#kelo-prueba-fin .verde{background:#123b2c;color:#faf6ec}' +
    '#kelo-prueba-fin button{background:none;border:0;color:#5d6a62;font:600 14px system-ui;cursor:pointer;padding:6px}';
  document.head.appendChild(css);

  var badge = document.createElement('div');
  badge.id = 'kelo-prueba-badge';
  badge.setAttribute('role', 'timer');
  badge.innerHTML = '⏱ Prueba de ' + juego + ' · <b>' + seg + 's</b>';
  function montaBadge() { if (!badge.parentNode) document.body.appendChild(badge); }
  if (document.body) montaBadge();
  else document.addEventListener('DOMContentLoaded', montaBadge);

  function visible(el) {
    return el && !el.disabled && el.offsetParent !== null &&
      getComputedStyle(el).visibility !== 'hidden';
  }
  function toca(sel) {
    if (!sel) return false;
    var el = document.querySelector(sel);
    if (!visible(el)) return false;
    /* Word Rush escucha pointerdown; KeloLingo/Time Rush, click. */
    try {
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    } catch (e) { /* navegadores viejos: basta el click */ }
    el.click();
    return true;
  }

  var quedan = seg, tick = null, terminado = false;
  function pinta() {
    badge.innerHTML = '⏱ Prueba de ' + juego + ' · <b>' + Math.max(0, quedan) + 's</b>';
  }
  function resultado() {
    if (!resultadoSel) return '';
    var partes = [];
    resultadoSel.split(',').forEach(function (sel) {
      var el = document.querySelector(sel.trim());
      var t = el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
      if (t && t !== '0') partes.push(t);
    });
    return partes.join(' · ');
  }
  function fin() {
    if (terminado) return;
    terminado = true;
    clearInterval(tick);
    var res = resultado();
    if (pararSel) { try { toca(pararSel); } catch (e) { /* el overlay detiene igual */ } }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    badge.remove();
    var finEl = document.createElement('div');
    finEl.id = 'kelo-prueba-fin';
    finEl.innerHTML =
      '<div class="caja" role="dialog" aria-label="Fin de la prueba">' +
      '<span class="sello">Prueba de 45 segundos · ' + juego + '</span>' +
      '<h2>¡Ese fue el juego de verdad!</h2>' +
      (res ? '<div class="resultado">' + res.replace(/</g, '&lt;') + '</div>' : '') +
      '<p>Lo que acabas de jugar es ' + juego + ' completo, sin registro. ' +
      'Sigue jugando gratis y guarda tu progreso.</p>' +
      '<a class="oro" target="_top" href="' + completo + '">Seguir jugando gratis →</a>' +
      '<a class="verde" target="_top" href="https://www.instagram.com/keloacademy/">' +
      'Comenta 100 y recibe el libro gratis</a>' +
      '<button type="button" id="kelo-prueba-otra">Probar otros 45 segundos</button>' +
      '</div>';
    document.body.appendChild(finEl);
    finEl.querySelector('#kelo-prueba-otra').addEventListener('click', function () {
      location.reload();
    });
    try {
      if (window.parent !== window) {
        window.parent.postMessage({ keloPrueba: 'fin', juego: juego }, '*');
      }
    } catch (e) { /* sin padre */ }
  }
  function arrancaReloj() {
    if (tick || terminado) return;
    pinta();
    tick = setInterval(function () {
      quedan--;
      pinta();
      if (quedan <= 0) fin();
    }, 1000);
  }

  /* Entra directo a jugar: toca el botón real de arranque en cuanto
     el juego lo pinte (sin portada, sin registro). */
  var intentos = 0;
  var espera = setInterval(function () {
    intentos++;
    if (toca(inicioSel)) {
      clearInterval(espera);
      arrancaReloj();
      if (inicio2Sel) {
        var n = 0;
        var espera2 = setInterval(function () {
          n++;
          if (toca(inicio2Sel) || n > 30) clearInterval(espera2);
        }, 400);
      }
    } else if (intentos > 40) {
      clearInterval(espera);
      arrancaReloj(); /* el juego ya estaba en pantalla: reloj igual */
    }
  }, 300);
})();
