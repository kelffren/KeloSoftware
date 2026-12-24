/* KELO Aprende — diseño Pasada 01 + pruebas del juego REAL de
   KeloSoftware (KeloLingo, Time Rush, Word Rush) embebido con
   ?prueba=45. Nada del juego carga hasta tocar «Probar».
   REGLA ESPEJO (fundador 2026-12-14): las pruebas son un espejo
   del juego original; si el original cambia o mejora, la prueba
   cambia con él. Solo se limita el uso activo a 45 segundos. */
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
  function habla(texto, lento) {
    if (!('speechSynthesis' in window)) { avisa('Tu navegador no tiene audio'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(texto);
    u.lang = 'en-US'; u.rate = lento ? .62 : .92;
    var v = speechSynthesis.getVoices().filter(function (x) {
      return x.lang && x.lang.indexOf('en') === 0;
    })[0];
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  /* Audio real en MP3 si el boton lo trae (data-audio / data-audio-lento);
     si el archivo falta o falla, se cae a la voz del aparato como antes. */
  var audioActual = null, turnoAudio = 0;
  function suena(b, lento) {
    var src = lento ? b.dataset.audioLento : b.dataset.audio;
    if (!src) return false;
    var gen = ++turnoAudio;
    if (audioActual) { audioActual.pause(); audioActual = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    var a = new Audio(src), cayo = false;
    audioActual = a;
    function respaldo() {
      if (cayo || gen !== turnoAudio) return; cayo = true;
      if (audioActual === a) audioActual = null;
      habla(b.dataset.frase, lento);
    }
    a.addEventListener('error', respaldo);
    var p = a.play();
    if (p && p.catch) p.catch(respaldo);
    return true;
  }
  document.querySelectorAll('.escuchar').forEach(function (b) {
    b.addEventListener('click', function () {
      var lento = b.classList.toggle('lento') && b.dataset.ya === '1';
      if (!lento) b.classList.remove('lento');
      b.dataset.ya = lento ? '' : '1';
      if (!suena(b, lento)) habla(b.dataset.frase, lento);
      if (lento) avisa('Lento: escucha y repite conmigo');
      b.setAttribute('aria-pressed', 'true');
      var card = b.closest('.frase');
      if (card) { card.classList.add('escuchada'); card.classList.toggle('lento', lento); }
    });
  });
  /* Guardar frase favorita (queda en tu teléfono) */
  var favs = [];
  try { favs = JSON.parse(localStorage.getItem('kelo-favoritas') || '[]'); } catch (e) {}
  document.querySelectorAll('.frase').forEach(function (card) {
    var esc = card.querySelector('.escuchar'), acc = card.querySelector('.acciones');
    if (!esc || !acc) return;
    var f = esc.dataset.frase, g = document.createElement('button');
    g.className = 'btn guardar'; g.type = 'button';
    g.textContent = 'Guardar';
    function pinta() {
      var on = favs.indexOf(f) >= 0;
      g.setAttribute('aria-pressed', on ? 'true' : 'false');
      g.textContent = on ? 'Guardada' : 'Guardar';
      card.classList.toggle('guardada', on);
    }
    g.addEventListener('click', function () {
      var i = favs.indexOf(f);
      if (i >= 0) { favs.splice(i, 1); avisa('Frase quitada de tus guardadas'); }
      else { favs.push(f); avisa('Guardada: la tienes en este teléfono'); }
      try { localStorage.setItem('kelo-favoritas', JSON.stringify(favs)); } catch (e) {}
      pinta();
    });
    acc.appendChild(g); pinta();
  });
  document.querySelectorAll('.copiar').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.dataset.frase;
      function listo() { avisa('Frase copiada: ' + t); b.classList.add('copiada'); }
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

  /* ===== Pruebas del juego REAL (45 segundos, carga perezosa) =====
     Orden del fundador 2026-12-13: nada de mini-juegos; al tocar se
     carga el juego original de KeloSoftware con ?prueba=45.
     REGLA ESPEJO (2026-12-14): mirror del original, sin copias en
     aprende/; el parametro &espejo=<timestamp> evita que el
     navegador sirva una copia vieja del juego. */
  document.querySelectorAll('[data-probar]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tarjeta = btn.closest('.juego');
      var escena = tarjeta.querySelector('.escena');
      var marco = document.createElement('iframe');
      marco.src = btn.dataset.probar +
        (btn.dataset.probar.indexOf('?') >= 0 ? '&' : '?') +
        'espejo=' + Date.now();
      marco.title = btn.dataset.nombre + ' — prueba de 45 segundos del juego real';
      marco.loading = 'lazy';
      marco.allow = 'autoplay; fullscreen';
      marco.setAttribute('allowfullscreen', '');
      escena.innerHTML = '';
      escena.appendChild(marco);
      var fila = document.createElement('div');
      fila.className = 'acciones marco-acciones';
      var full = document.createElement('button');
      full.className = 'btn';
      full.type = 'button';
      full.textContent = '⛶ Pantalla completa';
      full.addEventListener('click', function () {
        if (marco.requestFullscreen) marco.requestFullscreen();
      });
      var completo = document.createElement('a');
      completo.className = 'btn btn-oro';
      completo.href = btn.dataset.completo;
      completo.textContent = 'Seguir jugando gratis →';
      fila.appendChild(full);
      fila.appendChild(completo);
      escena.appendChild(fila);
      escena.hidden = false;
      btn.remove();
      escena.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'nearest' });
    });
  });

  /* Pasada de diseno 05 (2026-12-14): contador de frases guardadas.
     Si guardaste frases, un chip flotante dice cuantas y al tocarlo
     te lleva de una guardada a la siguiente para repasar. */
  var chip = document.createElement('button');
  chip.className = 'contador-guardadas'; chip.type = 'button'; chip.hidden = true;
  document.body.appendChild(chip);
  var turno = 0;
  function pintaContador() {
    var n = 0;
    try { n = JSON.parse(localStorage.getItem('kelo-favoritas') || '[]').length; } catch (e) {}
    chip.hidden = !n;
    chip.textContent = '★ ' + n + (n === 1 ? ' frase guardada · repasar' : ' frases guardadas · repasar');
  }
  chip.addEventListener('click', function () {
    var guardadas = document.querySelectorAll('.frase.guardada');
    if (!guardadas.length) { avisa('Guarda una frase con el boton Guardar'); return; }
    var destino = guardadas[turno % guardadas.length]; turno++;
    destino.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'center' });
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.guardar')) setTimeout(pintaContador, 60);
  });
  pintaContador();

  /* Pasada de diseno 06 (2026-12-14): barra de progreso de frases
     escuchadas. Ves cuantas de las 7 ya oiste y la barra se llena
     en dorado; al completar, aviso de leccion terminada. */
  var tarjetas = document.querySelector('.tarjetas');
  if (tarjetas) {
    var total = tarjetas.querySelectorAll('.frase').length, oidas = {};
    var barra = document.createElement('div');
    barra.className = 'progreso-escucha';
    barra.innerHTML = '<span>Escuchadas 0 de ' + total + '</span><i><b></b></i>';
    tarjetas.parentNode.insertBefore(barra, tarjetas);
    tarjetas.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.escuchar');
      if (!b) return;
      oidas[b.getAttribute('data-frase')] = 1;
      var n = Object.keys(oidas).length;
      barra.querySelector('span').textContent =
        n === total ? 'Leccion escuchada completa' : 'Escuchadas ' + n + ' de ' + total;
      barra.querySelector('b').style.width = Math.round(n * 100 / total) + '%';
      if (n === total) avisa('Ya escuchaste las ' + total + ' frases');
    });
  }

  /* Pasada de diseno 07 (2026-12-14): escuchar las 7 seguidas, como
     una mini clase; tocar otra vez para. */
  var tarjetas2 = document.querySelector('.tarjetas');
  if (tarjetas2 && 'speechSynthesis' in window) {
    var btnTodas = document.createElement('button');
    btnTodas.type = 'button'; btnTodas.className = 'escuchar-todas';
    btnTodas.textContent = 'Escuchar las 7 seguidas';
    tarjetas2.parentNode.insertBefore(btnTodas, tarjetas2);
    btnTodas.addEventListener('click', function () {
      if (speechSynthesis.speaking) {
        speechSynthesis.cancel();
        btnTodas.textContent = 'Escuchar las 7 seguidas'; return;
      }
      tarjetas2.querySelectorAll('.escuchar').forEach(function (b) {
        var u = new SpeechSynthesisUtterance(b.dataset.frase);
        u.lang = 'en-US'; u.rate = .92;
        u.onend = function () {
          if (!speechSynthesis.pending && !speechSynthesis.speaking)
            btnTodas.textContent = 'Escuchar las 7 seguidas';
        };
        speechSynthesis.speak(u);
      });
      btnTodas.textContent = 'Parar';
      avisa('Escucha y repite cada frase en voz alta');
    });
  }

  /* Pasada de diseno 08 (2026-12-14): repasar solo las guardadas,
     como el repaso de Babbel; tocar otra vez muestra todas. */
  var tarjetas3 = document.querySelector('.tarjetas');
  if (tarjetas3) {
    var btnRepaso = document.createElement('button');
    btnRepaso.type = 'button'; btnRepaso.className = 'repaso-guardadas';
    btnRepaso.textContent = 'Repasar solo mis guardadas';
    tarjetas3.parentNode.insertBefore(btnRepaso, tarjetas3);
    var soloGuardadas = false;
    btnRepaso.addEventListener('click', function () {
      var cards = tarjetas3.querySelectorAll('.frase');
      var nGuard = tarjetas3.querySelectorAll('.frase.guardada').length;
      if (!soloGuardadas && !nGuard) {
        avisa('Guarda una frase con el boton Guardar y repasa solo esas');
        return;
      }
      soloGuardadas = !soloGuardadas;
      cards.forEach(function (c) {
        c.classList.toggle('oculta-repaso', soloGuardadas && !c.classList.contains('guardada'));
      });
      btnRepaso.textContent = soloGuardadas ? 'Ver todas las frases' : 'Repasar solo mis guardadas';
      if (soloGuardadas) avisa('Repasando tus ' + nGuard + ' frases guardadas');
    });
  }

  /* Pasada de diseno 09 (2026-12-14): chip de lectura con % y
     minutos restantes; aparece al bajar y se despide al final. */
  var chipLectura = document.createElement('div');
  chipLectura.className = 'lectura-chip'; chipLectura.setAttribute('aria-hidden','true');
  document.body.appendChild(chipLectura);
  var palabras = (document.querySelector('main')||document.body).innerText.split(/\s+/).length;
  var minutosTotal = Math.max(1, Math.round(palabras / 180));
  var pintaLectura = function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    var pct = max > 0 ? Math.round(h.scrollTop / max * 100) : 100;
    var faltan = Math.max(0, Math.ceil(minutosTotal * (1 - pct / 100)));
    chipLectura.textContent = pct >= 98 ? 'Leccion completa' :
      pct + '% leido · te faltan ' + faltan + ' min';
    chipLectura.classList.toggle('muestra', pct > 4);
  };
  addEventListener('scroll', pintaLectura, { passive: true }); pintaLectura();

  /* Pasada de diseno 10 (2026-12-14): compartir la leccion por WhatsApp,
     como el compartir de SpanishDict; un toque y va a quien lo necesita. */
  var respEl = document.querySelector('.respuesta');
  if (respEl) {
    var btnWa = document.createElement('a');
    btnWa.className = 'compartir-wa'; btnWa.target = '_blank'; btnWa.rel = 'noopener';
    btnWa.textContent = 'Compartir esta lección por WhatsApp';
    btnWa.href = 'https://wa.me/?text=' + encodeURIComponent(
      document.title.replace(' | KELO Academy', '') + ' ' + location.href);
    respEl.parentNode.insertBefore(btnWa, respEl.nextSibling);
  }

  /* Pasada de diseno 11 (2026-12-14): copiar las 7 frases de un toque,
     como guardar la leccion en SpanishDict; van al telefono contigo. */
  var tarjetas4 = document.querySelector('.tarjetas');
  if (tarjetas4) {
    var btnCopiar = document.createElement('button');
    btnCopiar.type = 'button'; btnCopiar.className = 'copiar-todas';
    btnCopiar.textContent = 'Copiar las 7 frases';
    tarjetas4.parentNode.insertBefore(btnCopiar, tarjetas4);
    btnCopiar.addEventListener('click', function () {
      var lineas = [document.title.replace(' | KELO Academy', '')];
      tarjetas4.querySelectorAll('.frase').forEach(function (c) {
        lineas.push(c.querySelector('.en').textContent + ' — ' +
                    c.querySelector('.es').textContent);
      });
      lineas.push(location.href);
      var texto = lineas.join('\n');
      function listo() { avisa('Frases copiadas: pegalas donde quieras'); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(listo, function () { avisa('No se pudo copiar'); });
      } else {
        var ta = document.createElement('textarea');
        ta.value = texto; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); listo(); }
        catch (e) { avisa('No se pudo copiar'); }
        ta.remove();
      }
    });
  }

  /* Pasada de diseno 12 (2026-12-14): letra mas grande de un toque,
     como el ajuste de texto de BBC Learning English; se recuerda. */
  var btnLetra = document.createElement('button');
  btnLetra.type = 'button'; btnLetra.className = 'letra-grande';
  function pintaLetra() {
    var grande = document.documentElement.classList.contains('letra-xl');
    btnLetra.textContent = grande ? 'Letra normal' : 'Letra más grande';
    btnLetra.setAttribute('aria-pressed', grande ? 'true' : 'false');
  }
  try {
    if (localStorage.getItem('kelo-letra') === 'xl') {
      document.documentElement.classList.add('letra-xl');
    }
  } catch (e) {}
  pintaLetra();
  var ancla = document.querySelector('.respuesta') || document.querySelector('h1');
  if (ancla) {
    ancla.parentNode.insertBefore(btnLetra, ancla);
    btnLetra.addEventListener('click', function () {
      var grande = document.documentElement.classList.toggle('letra-xl');
      try { localStorage.setItem('kelo-letra', grande ? 'xl' : 'normal'); } catch (e) {}
      pintaLetra();
    });
  }

  /* Pasada de diseno 13 (2026-12-15): volver arriba de un toque tras
     bajar en la leccion, como la navegacion de SpanishDict/Babbel. */
  var btnArriba = document.createElement('button');
  btnArriba.type = 'button'; btnArriba.className = 'volver-arriba';
  btnArriba.textContent = '↑ Arriba';
  btnArriba.setAttribute('aria-label', 'Volver al inicio de la lección');
  document.body.appendChild(btnArriba);
  function pintaArriba() {
    btnArriba.classList.toggle('visible', window.scrollY > 700);
  }
  window.addEventListener('scroll', pintaArriba, { passive: true });
  pintaArriba();
  btnArriba.addEventListener('click', function () {
    var suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: suave ? 'smooth' : 'auto' });
  });

  /* Pasada de diseno 14 (2026-12-15): marcar frase aprendida con contador,
     progreso visible como Duolingo/Babbel; se recuerda en el telefono. */
  var tarjetas = document.querySelectorAll('.frase');
  if (tarjetas.length) {
    var clave = 'kelo-aprendidas-' + location.pathname;
    var hechas = [];
    try { hechas = JSON.parse(localStorage.getItem(clave) || '[]'); } catch (e) {}
    var chip = document.createElement('p');
    chip.className = 'contador-aprendidas'; chip.setAttribute('aria-live', 'polite');
    tarjetas[0].parentNode.insertBefore(chip, tarjetas[0]);
    function pintaContador() {
      chip.textContent = hechas.length === tarjetas.length
        ? '¡Las ' + tarjetas.length + ' frases aprendidas! Ya puedes decirlas sin mirar.'
        : hechas.length + ' de ' + tarjetas.length + ' frases aprendidas';
    }
    tarjetas.forEach(function (card, i) {
      var acc = card.querySelector('.acciones'); if (!acc) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ya-la-se';
      function pinta() {
        var ok = hechas.indexOf(i) >= 0;
        card.classList.toggle('aprendida', ok);
        b.textContent = ok ? '✓ Aprendida' : 'Ya la sé';
        b.setAttribute('aria-pressed', ok ? 'true' : 'false');
      }
      b.addEventListener('click', function () {
        var p = hechas.indexOf(i);
        if (p >= 0) hechas.splice(p, 1); else hechas.push(i);
        try { localStorage.setItem(clave, JSON.stringify(hechas)); } catch (e) {}
        pinta(); pintaContador();
      });
      acc.appendChild(b); pinta();
    });
    pintaContador();
  }

  /* Pasada de diseno 15 (2026-12-15): modo practica, oculta la traduccion
     y se revela tocando la tarjeta; recuerdo activo tipo Babbel/BBC. */
  var tarjetasP = document.querySelectorAll('.frase');
  if (tarjetasP.length) {
    var bp = document.createElement('button');
    bp.type = 'button'; bp.className = 'btn modo-practica';
    bp.textContent = 'Modo práctica: ocultar traducciones';
    bp.setAttribute('aria-pressed', 'false');
    tarjetasP[0].parentNode.insertBefore(bp, tarjetasP[0]);
    bp.addEventListener('click', function () {
      var on = document.body.classList.toggle('practica');
      bp.setAttribute('aria-pressed', on ? 'true' : 'false');
      bp.textContent = on ? 'Ver todas las traducciones'
                          : 'Modo práctica: ocultar traducciones';
      tarjetasP.forEach(function (c) { c.classList.remove('revelada'); });
    });
    tarjetasP.forEach(function (c) {
      c.addEventListener('click', function (ev) {
        if (document.body.classList.contains('practica') &&
            !ev.target.closest('button')) c.classList.toggle('revelada');
      });
    });
  }
})();

/* Diseno 16: escuchar todas las frases seguidas, como una clase. */
(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll('.frase'));
  if (!cards.length || !('speechSynthesis' in window)) return;
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn escuchar-todas';
  btn.textContent = 'Escuchar todas las frases';
  btn.setAttribute('aria-pressed', 'false');
  cards[0].parentNode.insertBefore(btn, cards[0]);
  var playing = false;
  function stop() {
    playing = false; window.speechSynthesis.cancel();
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = 'Escuchar todas las frases';
    cards.forEach(function (c) { c.classList.remove('sonando'); });
  }
  btn.addEventListener('click', function () {
    if (playing) { stop(); return; }
    playing = true; btn.setAttribute('aria-pressed', 'true');
    btn.textContent = 'Detener';
    var i = 0;
    (function next() {
      if (!playing) return;
      if (i >= cards.length) { stop(); return; }
      var card = cards[i++];
      cards.forEach(function (c) { c.classList.remove('sonando'); });
      card.classList.add('sonando');
      var u = new SpeechSynthesisUtterance(card.querySelector('.en').textContent);
      u.lang = 'en-US'; u.rate = 0.92;
      u.onend = function () { setTimeout(next, 450); };
      u.onerror = function () { setTimeout(next, 450); };
      window.speechSynthesis.speak(u);
    })();
  });
})();
