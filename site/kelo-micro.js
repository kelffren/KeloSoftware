/* KELO OS — Sistema de microinteracciones P1a (2026-12-13, aprobado por el fundador)
   Sin dependencias, opt-in por data-kelo-*. API: window.KeloMicro
   Isla KELO · Toque KELO · Modo Vivo · Hoja KELO · deslizar · iconos que reaccionan.
   Vibración solo si navigator.vibrate existe (Android); en iPhone manda el movimiento. */
(function () {
  "use strict";
  if (window.KeloMicro) return;
  var reducido = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function vibrar(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function evento(nombre, detalle) {
    document.dispatchEvent(new CustomEvent("kelo:" + nombre, { detail: detalle, bubbles: true }));
  }
  function etiqueta(el) {
    // El aria-label de edición («Ocultar Biblioteca») es una acción, no
    // el nombre: como título del menú asusta y no dice qué es.
    var aria = el.getAttribute("aria-label") || "";
    if (/^(ocultar|mostrar)\s/i.test(aria)) aria = "";
    return (el.dataset.keloTitulo || aria ||
      (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 42) || "KELO");
  }
  function parseAcciones(txt) {
    if (!txt) return null;
    return txt.split("|").map(function (p) {
      var i = p.indexOf(":"); if (i < 0) return { label: p.trim(), accion: p.trim().toLowerCase() };
      return { label: p.slice(0, i).trim(), accion: p.slice(i + 1).trim() };
    }).filter(function (a) { return a.label; });
  }

  /* ---------- Toque KELO: menú contextual Cristal de Mármol ---------- */
  var menuActual = null;
  function cerrarMenu() {
    if (!menuActual) return;
    var m = menuActual; menuActual = null;
    m.fondo.classList.remove("kelo-abierto"); m.caja.classList.remove("kelo-abierto");
    if (m.el) m.el.classList.remove("kelo-elevado");
    setTimeout(function () { m.fondo.remove(); m.caja.remove(); }, reducido ? 0 : 240);
  }
  function abrirMenu(el, acciones) {
    cerrarMenu(); vibrar(12);
    acciones = acciones || parseAcciones(el.dataset.keloAcciones || el.dataset.keloMenu);
    var contVivo = el.closest && el.closest("[data-kelo-vivo]");
    if (!acciones) {
      acciones = [{ label: "Abrir", accion: "abrir" }];
      if (contVivo) acciones.push({ label: "Reorganizar", accion: "vivo" });
    }
    var fondo = document.createElement("div"); fondo.className = "kelo-menu-fondo";
    var caja = document.createElement("div"); caja.className = "kelo-menu kelo-cristal";
    caja.setAttribute("role", "menu");
    var tit = document.createElement("div"); tit.className = "kelo-menu-titulo";
    tit.textContent = etiqueta(el); caja.appendChild(tit);
    acciones.forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a.label;
      b.addEventListener("click", function () {
        cerrarMenu();
        if (a.accion === "vivo" && contVivo) activarVivo(contVivo);
        else if (a.accion === "abrir") { suprimirClick = false; el.click(); }
        evento("accion", { accion: a.accion, etiqueta: a.label, elemento: el });
      });
      caja.appendChild(b);
    });
    document.body.appendChild(fondo); document.body.appendChild(caja);
    var r = el.getBoundingClientRect();
    caja.style.left = Math.max(12, Math.min(r.left, innerWidth - caja.offsetWidth - 12)) + "px";
    var top = r.bottom + 10;
    if (top + caja.offsetHeight > innerHeight - 12) top = Math.max(12, r.top - caja.offsetHeight - 10);
    caja.style.top = top + "px";
    el.classList.add("kelo-elevado");
    requestAnimationFrame(function () { fondo.classList.add("kelo-abierto"); caja.classList.add("kelo-abierto"); });
    fondo.addEventListener("pointerdown", cerrarMenu);
    menuActual = { fondo: fondo, caja: caja, el: el };
    evento("menu", { elemento: el });
  }

  /* ---------- Compresión + luz + presión larga (delegado, sin bloquear clics) ---------- */
  var suprimirClick = false, temporizador = null, inicio = null, objetivo = null;
  function esTocable(el) {
    return el && el.closest && el.closest("[data-kelo-press],[data-kelo-menu],[data-kelo-vivo]>*");
  }
  document.addEventListener("pointerdown", function (e) {
    var el = esTocable(e.target); if (!el) return;
    objetivo = el; inicio = { x: e.clientX, y: e.clientY };
    var r = el.getBoundingClientRect();
    el.style.setProperty("--kx", ((e.clientX - r.left) / Math.max(r.width, 1) * 100) + "%");
    el.style.setProperty("--ky", ((e.clientY - r.top) / Math.max(r.height, 1) * 100) + "%");
    el.classList.add("kelo-pressing");
    clearTimeout(temporizador);
    if (el.hasAttribute("data-kelo-menu") || el.parentElement.hasAttribute("data-kelo-vivo")) {
      temporizador = setTimeout(function () {
        if (objetivo === el && !document.querySelector(".kelo-vivo-activo")) {
          suprimirClick = true; el.classList.remove("kelo-pressing"); abrirMenu(el);
        }
      }, 450);
    }
  }, { passive: true });
  function soltar(e) {
    clearTimeout(temporizador);
    if (objetivo) objetivo.classList.remove("kelo-pressing");
    objetivo = null; inicio = null;
  }
  document.addEventListener("pointermove", function (e) {
    if (inicio && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 12) {
      clearTimeout(temporizador);
      if (objetivo) objetivo.classList.remove("kelo-pressing");
    }
  }, { passive: true });
  document.addEventListener("pointerup", soltar, { passive: true });
  document.addEventListener("pointercancel", soltar, { passive: true });
  document.addEventListener("click", function (e) {
    if (suprimirClick) { suprimirClick = false; e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { cerrarMenu(); cerrarHoja(); }
  });

  /* ---------- Modo Vivo: temblor + arrastrar + encaje + orden guardado ---------- */
  var vivoCont = null, botonListo = null;
  function claveHijo(el) { return el.dataset.id || el.id || etiqueta(el); }
  function guardarOrden(cont) {
    try {
      localStorage.setItem("kelo-vivo:" + cont.dataset.keloVivo,
        JSON.stringify([].map.call(cont.children, claveHijo)));
    } catch (e) {}
  }
  function restaurarOrden(cont) {
    try {
      var orden = JSON.parse(localStorage.getItem("kelo-vivo:" + cont.dataset.keloVivo) || "null");
      if (!orden) return;
      var mapa = {}; [].forEach.call(cont.children, function (h) { mapa[claveHijo(h)] = h; });
      orden.forEach(function (k) { if (mapa[k]) cont.appendChild(mapa[k]); });
    } catch (e) {}
  }
  function activarVivo(cont) {
    if (vivoCont) salirVivo();
    vivoCont = cont; cont.classList.add("kelo-vivo-activo"); vibrar([10, 40, 10]);
    botonListo = document.createElement("button");
    botonListo.className = "kelo-vivo-listo"; botonListo.type = "button"; botonListo.textContent = "Listo";
    botonListo.addEventListener("click", salirVivo);
    document.body.appendChild(botonListo);
    evento("vivo", { activo: true, contenedor: cont });
  }
  function salirVivo() {
    if (!vivoCont) return;
    guardarOrden(vivoCont);
    vivoCont.classList.remove("kelo-vivo-activo"); vivoCont = null;
    if (botonListo) { botonListo.remove(); botonListo = null; }
    vibrar(10); evento("vivo", { activo: false });
  }
  document.addEventListener("pointerdown", function (e) {
    if (!vivoCont) return;
    var el = e.target.closest && e.target.closest("[data-kelo-vivo]>*");
    if (!el || el.parentElement !== vivoCont) return;
    e.preventDefault();
    var sx = e.clientX, sy = e.clientY, movido = false;
    el.classList.add("kelo-vivo-arrastrando"); el.style.touchAction = "none";
    function mover(ev) {
      var dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (Math.hypot(dx, dy) > 6) movido = true;
      el.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.08)";
      var hermanos = [].filter.call(vivoCont.children, function (h) { return h !== el; });
      for (var i = 0; i < hermanos.length; i++) {
        var r = hermanos[i].getBoundingClientRect();
        if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) {
          var antes = [].map.call(vivoCont.children, function (h) { return h.getBoundingClientRect(); });
          var despuesDe = hermanos[i].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING;
          vivoCont.insertBefore(el, despuesDe ? hermanos[i] : hermanos[i].nextSibling);
          // FLIP: los demás se apartan con resorte firme
          [].forEach.call(vivoCont.children, function (h, j) {
            if (h === el || reducido) return;
            var r2 = h.getBoundingClientRect(), a = antes[j];
            if (!a) return;
            h.animate([{ transform: "translate(" + (a.left - r2.left) + "px," + (a.top - r2.top) + "px)" },
                       { transform: "translate(0,0)" }],
                      { duration: 300, easing: "cubic-bezier(.25,.9,.3,1.08)" });
          });
          vibrar(6); break;
        }
      }
    }
    function fin() {
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("pointerup", fin);
      document.removeEventListener("pointercancel", fin);
      el.classList.remove("kelo-vivo-arrastrando");
      el.style.transform = ""; el.style.touchAction = "";
      if (movido) { suprimirClick = true; guardarOrden(vivoCont); vibrar(12); }
    }
    document.addEventListener("pointermove", mover, { passive: true });
    document.addEventListener("pointerup", fin);
    document.addEventListener("pointercancel", fin);
  });

  /* ---------- Hoja KELO: 3 alturas, arrastrable, cancelable ---------- */
  var hojaActual = null;
  function cerrarHoja() {
    if (!hojaActual) return;
    var h = hojaActual; hojaActual = null;
    h.fondo.classList.remove("kelo-abierto"); h.caja.classList.remove("kelo-abierto");
    setTimeout(function () { h.fondo.remove(); h.caja.remove(); }, reducido ? 0 : 420);
    evento("hoja", { abierta: false });
  }
  function abrirHoja(op) {
    op = op || {}; cerrarHoja(); vibrar(10);
    var fondo = document.createElement("div"); fondo.className = "kelo-hoja-fondo";
    var caja = document.createElement("section"); caja.className = "kelo-hoja kelo-cristal";
    caja.setAttribute("role", "dialog"); caja.setAttribute("aria-modal", "false");
    var asa = document.createElement("div"); asa.className = "kelo-hoja-asa";
    var cerrar = document.createElement("button");
    cerrar.className = "kelo-hoja-cerrar"; cerrar.type = "button";
    cerrar.textContent = "×"; cerrar.setAttribute("aria-label", "Cerrar");
    cerrar.addEventListener("click", cerrarHoja);
    caja.appendChild(asa); caja.appendChild(cerrar);
    if (op.titulo) {
      var t = document.createElement("h2"); t.className = "kelo-hoja-titulo"; t.textContent = op.titulo;
      caja.appendChild(t);
    }
    var cuerpo = document.createElement("div");
    if (op.contenido instanceof Node) cuerpo.appendChild(op.contenido);
    else if (op.contenidoHTML) cuerpo.innerHTML = op.contenidoHTML;
    else if (op.contenido) cuerpo.textContent = op.contenido;
    caja.appendChild(cuerpo);
    document.body.appendChild(fondo); document.body.appendChild(caja);
    var alturas = [38, 62, 92], nivel = Math.min(2, Math.max(0, op.altura == null ? 1 : op.altura));
    caja.style.height = alturas[nivel] + "dvh";
    requestAnimationFrame(function () {
      fondo.classList.add("kelo-abierto"); caja.classList.add("kelo-abierto");
    });
    fondo.addEventListener("pointerdown", cerrarHoja);
    asa.addEventListener("pointerdown", function (e) {
      e.preventDefault(); asa.setPointerCapture(e.pointerId);
      var sy = e.clientY, h0 = caja.getBoundingClientRect().height, dy = 0;
      caja.style.transition = "none";
      function mover(ev) {
        dy = ev.clientY - sy;
        var alto = Math.max(18, Math.min(94, (h0 - dy) / innerHeight * 100));
        caja.style.height = alto + "dvh"; // sigue al dedo 1:1, cancelable
      }
      function fin() {
        asa.removeEventListener("pointermove", mover);
        asa.removeEventListener("pointerup", fin);
        asa.removeEventListener("pointercancel", fin);
        caja.style.transition = "";
        var pct = caja.getBoundingClientRect().height / innerHeight * 100;
        if (pct < 26) { cerrarHoja(); return; }
        nivel = alturas.reduce(function (mejor, a, i) {
          return Math.abs(a - pct) < Math.abs(alturas[mejor] - pct) ? i : mejor;
        }, 0);
        caja.style.height = alturas[nivel] + "dvh"; vibrar(8);
      }
      asa.addEventListener("pointermove", mover);
      asa.addEventListener("pointerup", fin);
      asa.addEventListener("pointercancel", fin);
    });
    hojaActual = { fondo: fondo, caja: caja };
    evento("hoja", { abierta: true, titulo: op.titulo || "" });
    return caja;
  }

  /* ---------- Isla KELO ---------- */
  var isla = null, islaTimer = null;
  function crearIsla() {
    isla = document.createElement("div"); isla.className = "kelo-isla";
    isla.setAttribute("role", "status");
    isla.innerHTML = '<span class="kelo-isla-punto"></span>' +
      '<span class="kelo-isla-titulo"></span><span class="kelo-isla-detalle"></span>' +
      '<span class="kelo-isla-acciones"></span>';
    isla.addEventListener("click", function (e) {
      if (e.target.tagName !== "BUTTON") isla.classList.toggle("kelo-expandida");
    });
    document.body.appendChild(isla);
  }
  function mostrarIsla(op) {
    op = op || {}; if (!isla) crearIsla();
    isla.dataset.tipo = op.tipo || "tarea";
    isla.querySelector(".kelo-isla-titulo").textContent = op.titulo || "KELO";
    isla.querySelector(".kelo-isla-detalle").textContent = op.detalle || "";
    var zona = isla.querySelector(".kelo-isla-acciones"); zona.innerHTML = "";
    (op.acciones || []).forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a.label;
      b.addEventListener("click", function () {
        if (a.onClick) a.onClick();
        evento("isla-accion", { accion: a.accion || a.label, tipo: isla.dataset.tipo });
        if (!a.mantener) ocultarIsla();
      });
      zona.appendChild(b);
    });
    isla.classList.add("kelo-visible");
    isla.classList.toggle("kelo-expandida", !!op.expandida);
    vibrar(op.tipo === "llamada" ? [30, 60, 30] : 12);
    clearTimeout(islaTimer);
    if (op.duracion !== 0) islaTimer = setTimeout(ocultarIsla, op.duracion || 6000);
    evento("isla", { tipo: isla.dataset.tipo, titulo: op.titulo || "" });
  }
  function ocultarIsla() {
    if (!isla) return; clearTimeout(islaTimer);
    isla.classList.remove("kelo-visible", "kelo-expandida");
  }

  /* ---------- Acciones al deslizar ---------- */
  function prepararSwipe(fila) {
    if (fila.dataset.keloSwipeListo) return; fila.dataset.keloSwipeListo = "1";
    var acciones = parseAcciones(fila.dataset.keloSwipe) ||
      [{ label: "Responder", accion: "responder" }, { label: "Archivar", accion: "archivar" }];
    var zona = document.createElement("div"); zona.className = "kelo-swipe-acciones";
    acciones.forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a.label;
      b.addEventListener("click", function () {
        frente.style.transform = "";
        evento("swipe", { accion: a.accion, elemento: fila });
      });
      zona.appendChild(b);
    });
    var frente = document.createElement("div"); frente.className = "kelo-swipe-frente";
    while (fila.firstChild) frente.appendChild(fila.firstChild);
    fila.appendChild(zona); fila.appendChild(frente);
    var ancho = acciones.length * 76, sx = 0, dx = 0, arrastrando = false;
    frente.addEventListener("pointerdown", function (e) {
      sx = e.clientX; dx = 0; arrastrando = true; frente.style.transition = "none";
    });
    frente.addEventListener("pointermove", function (e) {
      if (!arrastrando) return;
      dx = e.clientX - sx;
      var x = dx > 0 ? dx * 0.25 : Math.max(dx, -ancho - Math.max(0, (-dx - ancho) * 0.35));
      frente.style.transform = "translateX(" + x + "px)"; // resistencia elástica
    });
    function finSwipe() {
      if (!arrastrando) return; arrastrando = false; frente.style.transition = "";
      frente.style.transform = dx < -ancho / 2 ? "translateX(" + (-ancho) + "px)" : "";
      if (Math.abs(dx) > 8) suprimirClick = true;
    }
    frente.addEventListener("pointerup", finSwipe);
    frente.addEventListener("pointercancel", finSwipe);
  }

  /* ---------- Iconos que reaccionan + init ---------- */
  function reaccionar(el, tipo) {
    if (!el) return;
    var clase = { sacude: "kelo-sacude", salta: "kelo-salta", respira: "kelo-respira" }[tipo] || "kelo-salta";
    el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase);
    if (clase !== "kelo-respira")
      el.addEventListener("animationend", function () { el.classList.remove(clase); }, { once: true });
  }
  function init(raiz) {
    raiz = raiz || document;
    raiz.querySelectorAll("[data-kelo-vivo]").forEach(restaurarOrden);
    raiz.querySelectorAll("[data-kelo-swipe]").forEach(prepararSwipe);
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();

  window.KeloMicro = {
    version: "1.0.0-p1a", init: init, vibrar: vibrar, reaccionar: reaccionar,
    menu: { abrir: abrirMenu, cerrar: cerrarMenu },
    vivo: { activar: activarVivo, salir: salirVivo },
    hoja: { abrir: abrirHoja, cerrar: cerrarHoja },
    isla: {
      mostrar: mostrarIsla, ocultar: ocultarIsla,
      expandir: function () { if (isla) isla.classList.add("kelo-expandida"); },
      colapsar: function () { if (isla) isla.classList.remove("kelo-expandida"); }
    }
  };
})();
