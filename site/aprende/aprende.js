/* KELO Aprende — diseño Pasada 01 + pruebas jugables extraídas de los
   juegos originales (KeloLingo, Time Rush, Word Rush). Sin registro.
   Nada de los juegos carga hasta tocar «Jugar»: este archivo solo
   trae la mecánica ligera y usa las frases de la propia lección. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Barra de progreso de lectura */
  var bar = document.getElementById('progreso');
  if (bar) {
    var prog = function () {
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? h.scrollTop / max * 100 : 0) + '%';
    };
    addEventListener('scroll', prog, { passive: true }); prog();
  }

  /* Reveal al bajar */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !quieto) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { threshold: .1 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('visible'); });
  }

  /* Toast */
  var toast = document.getElementById('toast'), toastTimer;
  function avisa(t) {
    if (!toast) return;
    toast.textContent = t; toast.classList.add('muestra');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('muestra'); }, 2200);
  }

  /* Escuchar / copiar frases */
  function habla(texto) {
    if (!('speechSynthesis' in window)) { avisa('Tu navegador no tiene audio'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(texto);
    u.lang = 'en-US'; u.rate = .92;
    var v = speechSynthesis.getVoices().filter(function (x) {
      return x.lang && x.lang.indexOf('en') === 0;
    })[0];
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  document.querySelectorAll('.escuchar').forEach(function (b) {
    b.addEventListener('click', function () { habla(b.dataset.frase); });
  });
  document.querySelectorAll('.copiar').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.dataset.frase;
      function listo() { avisa('Frase copiada: ' + t); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(listo, function () { avisa(t); });
      } else {
        var ta = document.createElement('textarea');
        ta.value = t; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); listo(); } catch (e) { avisa(t); }
        ta.remove();
      }
    });
  });

  /* ===== Pruebas jugables ===== */
  var datosEl = document.getElementById('kelo-frases');
  if (!datosEl) return;
  var FRASES;
  try { FRASES = JSON.parse(datosEl.textContent); } catch (e) { return; }
  if (!FRASES || FRASES.length < 4) return;

  var BASE = 'https://kelffren.github.io/KeloSoftware';
  var JUEGOS = {
    lingo: { nombre: 'KeloLingo', url: BASE + '/lingo/', cta: 'Seguir mi clase en KeloLingo' },
    rush: { nombre: 'Time Rush', url: BASE + '/academy/time-rush/', cta: 'Jugar Time Rush completo' },
    word: { nombre: 'Word Rush', url: BASE + '/word-rush/', cta: 'Conquistar las 721 en Word Rush' }
  };

  function baraja(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function opciones(correcta, campo, n) {
    var otras = baraja(FRASES.filter(function (f) { return f[campo] !== correcta; }))
      .slice(0, n - 1).map(function (f) { return f[campo]; });
    return baraja(otras.concat([correcta]));
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fin(escena, juego, titulo, detalle) {
    var j = JUEGOS[juego];
    escena.innerHTML =
      '<div class="fin"><div class="puntos">' + esc(titulo) + '</div>' +
      '<p>' + esc(detalle) + '</p><div class="acciones">' +
      '<a class="btn btn-oro" href="' + j.url + '">' + esc(j.cta) + ' →</a>' +
      '<a class="btn" href="https://www.instagram.com/keloacademy/">Comenta 100 y recibe el libro gratis</a>' +
      '</div></div>';
  }

  /* --- KeloLingo: clase corta, 5 retos con corazones y XP --- */
  function juegaLingo(escena) {
    var retos = baraja(FRASES).slice(0, 5), i = 0, xp = 0, corazones = 3;
    function paso() {
      if (i >= retos.length || corazones <= 0) {
        fin(escena, 'lingo', xp + ' XP',
          corazones > 0
            ? '¡Clase completada! Así se siente KeloLingo: retos cortos, corazones y XP. Tu racha empieza hoy.'
            : 'Te quedaste sin corazones, como en el juego de verdad. En KeloLingo practicas una lección vieja y recuperas uno.');
        return;
      }
      var f = retos[i], ops = opciones(f.en, 'en', 3);
      escena.innerHTML =
        '<div class="hud"><span>Reto ' + (i + 1) + ' de 5</span>' +
        '<span aria-label="corazones">' + '❤️'.repeat(corazones) + '</span>' +
        '<span>' + xp + ' XP</span></div>' +
        '<div class="barra"><i style="width:' + (i / retos.length * 100) + '%"></i></div>' +
        '<p class="reto">¿Cómo se dice «' + esc(f.es) + '»?</p>' +
        '<div class="opciones">' + ops.map(function (o) {
          return '<button class="opcion" lang="en">' + esc(o) + '</button>';
        }).join('') + '</div><p class="feedback" aria-live="polite"></p>';
      escena.querySelectorAll('.opcion').forEach(function (b) {
        b.addEventListener('click', function () {
          var bien = b.textContent === f.en;
          escena.querySelectorAll('.opcion').forEach(function (x) {
            x.disabled = true;
            if (x.textContent === f.en) x.classList.add('bien');
          });
          var fb = escena.querySelector('.feedback');
          if (bien) { xp += 10; fb.textContent = '¡Bien! +10 XP. Escúchala: '; habla(f.en); }
          else { corazones--; b.classList.add('mal'); fb.className = 'feedback mal'; fb.textContent = 'Casi. La buena está en verde; escúchala y repítela.'; habla(f.en); }
          i++; setTimeout(paso, 1600);
        });
      });
    }
    paso();
  }

  /* --- Time Rush: 45 segundos, combos --- */
  function juegaRush(escena) {
    var cola = baraja(FRASES), i = 0, puntos = 0, combo = 0, quedan = 45, vivo = true;
    escena.innerHTML =
      '<div class="hud"><span class="reloj">⏱ 45s</span><span class="pts">0 puntos</span>' +
      '<span class="cmb"></span></div>' +
      '<div class="barra tiempo"><i style="width:100%"></i></div><div class="zona"></div>';
    var reloj = escena.querySelector('.reloj'), pts = escena.querySelector('.pts'),
      cmb = escena.querySelector('.cmb'), barra = escena.querySelector('.barra i'),
      zona = escena.querySelector('.zona');
    var tick = setInterval(function () {
      quedan--;
      reloj.textContent = '⏱ ' + quedan + 's';
      barra.style.width = (quedan / 45 * 100) + '%';
      if (quedan <= 0) {
        clearInterval(tick); vivo = false;
        fin(escena, 'rush', puntos + ' puntos',
          '¡Tiempo! En Time Rush completo son 45 segundos contra el reloj, con combos, jefe y revancha de lo que fallaste.');
      }
    }, 1000);
    function paso() {
      if (!vivo) return;
      if (i >= cola.length) { cola = baraja(FRASES); i = 0; }
      var f = cola[i++], ops = opciones(f.en, 'en', 3);
      zona.innerHTML =
        '<p class="reto">Rápido: «' + esc(f.es) + '»</p>' +
        '<div class="opciones">' + ops.map(function (o) {
          return '<button class="opcion" lang="en">' + esc(o) + '</button>';
        }).join('') + '</div>';
      zona.querySelectorAll('.opcion').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!vivo) return;
          if (b.textContent === f.en) {
            combo++; puntos += 10 + Math.min(combo - 1, 5) * 2;
            b.classList.add('bien'); habla(f.en);
          } else { combo = 0; b.classList.add('mal'); }
          pts.textContent = puntos + ' puntos';
          cmb.textContent = combo > 1 ? '🔥 Combo ×' + combo : '';
          setTimeout(paso, 350);
        });
      });
    }
    paso();
  }

  /* --- Word Rush: cartas de palabra/frase con audio, elegir significado --- */
  function juegaWord(escena) {
    var cartas = baraja(FRASES).slice(0, 8), i = 0, aciertos = 0;
    function paso() {
      if (i >= cartas.length) {
        fin(escena, 'word', aciertos + ' de ' + cartas.length,
          'Esas son frases de esta lección. En Word Rush completo conquistas las 721 palabras, con audio real y tu colección.');
        return;
      }
      var f = cartas[i], ops = opciones(f.es, 'es', 3);
      escena.innerHTML =
        '<div class="hud"><span>Carta ' + (i + 1) + ' de ' + cartas.length + '</span>' +
        '<span>⭐ ' + aciertos + '</span></div>' +
        '<div class="barra"><i style="width:' + (i / cartas.length * 100) + '%"></i></div>' +
        '<p class="reto" lang="en">' + esc(f.en) + '</p>' +
        '<div class="acciones" style="margin:0 0 16px">' +
        '<button class="btn escuchar-carta">▶ Escuchar la carta</button></div>' +
        '<div class="opciones">' + ops.map(function (o) {
          return '<button class="opcion">' + esc(o) + '</button>';
        }).join('') + '</div><p class="feedback" aria-live="polite"></p>';
      escena.querySelector('.escuchar-carta').addEventListener('click', function () { habla(f.en); });
      habla(f.en);
      escena.querySelectorAll('.opcion').forEach(function (b) {
        b.addEventListener('click', function () {
          var bien = b.textContent === f.es;
          escena.querySelectorAll('.opcion').forEach(function (x) {
            x.disabled = true;
            if (x.textContent === f.es) x.classList.add('bien');
          });
          var fb = escena.querySelector('.feedback');
          if (bien) { aciertos++; fb.textContent = '¡Esa es! La palabra ya es tuya.'; }
          else { b.classList.add('mal'); fb.className = 'feedback mal'; fb.textContent = 'La buena está en verde. En Word Rush la que fallas te vuelve a salir hasta que la conquistas.'; }
          i++; setTimeout(paso, 1500);
        });
      });
    }
    paso();
  }

  var MECANICAS = { lingo: juegaLingo, rush: juegaRush, word: juegaWord };
  document.querySelectorAll('[data-jugar]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var juego = btn.dataset.jugar;
      var escena = btn.closest('.juego').querySelector('.escena');
      btn.remove();
      escena.hidden = false;
      MECANICAS[juego](escena);
      escena.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'nearest' });
    });
  });
})();
