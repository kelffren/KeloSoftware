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
    if (/^\s*\[/.test(txt)) {            // JSON: [{label,accion,icono,detalle}]
      try { return JSON.parse(txt).filter(function (a) { return a && a.label && a.accion; }); } catch (e) { return null; }
    }
    return txt.split("|").map(function (p) {
      var i = p.indexOf(":"); if (i < 0) return { label: p.trim(), accion: p.trim().toLowerCase() };
      return { label: p.slice(0, i).trim(), accion: p.slice(i + 1).trim() };
    }).filter(function (a) { return a.label; });
  }

  /* ---------- Menú KELO compartido (v2, 2026-12-14): contextual + desplegable ----------
     Un solo componente para todo el OS. Dos modos sobre la misma caja:
       · contextual (presión larga, data-kelo-menu): Cristal de Mármol con desenfoque.
       · desplegable (toque, data-kelo-dropdown): rápido, sin desenfoque, con foco.
     Accesibilidad: el disparador lleva aria-haspopup="menu" + aria-expanded; la caja
     es role="menu" con role="menuitem"; foco al primer ítem, flechas/Inicio/Fin,
     Esc cierra y devuelve el foco, Tab cierra y sigue, tocar fuera cierra.
     Posición: se voltea arriba/abajo según el espacio libre, se ajusta a los bordes
     (390 / 820 / 1440) y si no cabe entero se desplaza dentro de sí mismo. */
  var ICONOS = {
    cobrar: '<svg viewBox="0 0 24 24"><rect x="3" y="6.5" width="18" height="11" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 12h.01M17.5 12h.01"/></svg>',
    libro: '<svg viewBox="0 0 24 24"><path d="M5 4.5h10.5A2.5 2.5 0 0 1 18 7v12.5H7.5A2.5 2.5 0 0 1 5 17Z"/><path d="M5 17a2.5 2.5 0 0 1 2.5-2.5H18M9 8.5h5"/></svg>',
    calendario: '<svg viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
    mas: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 8.2v7.6M8.2 12h7.6"/></svg>',
    campana: '<svg viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15Z"/><path d="M10 20.2a2.2 2.2 0 0 0 4 0"/></svg>',
    etiqueta: '<svg viewBox="0 0 24 24"><path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7 7a1 1 0 0 1-1.4 0Z"/><circle cx="8" cy="8" r="1.3"/></svg>',
    persona: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
    abrir: '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg>'
  };
  var menuActual = null, menuSeq = 0;
  var MARGEN = 8, SEPARACION = 6, ALTO_MIN = 120;

  /* Posición pura (probada en tests/kelo-menu-dropdown.test.mjs): disparador r,
     tamaño natural t y ventana v → { left, top, alto, lado, origenX }. */
  function calcularPosicion(r, t, v, sep) {
    sep = sep == null ? SEPARACION : sep;
    var abajo = v.h - r.bottom - MARGEN - sep, arriba = r.top - MARGEN - sep;
    var sobre = t.h > abajo && arriba > abajo;
    var libre = sobre ? arriba : abajo, alto, top, lado = sobre ? "arriba" : "abajo";
    if (libre < ALTO_MIN) {              // disparador pegado a un borde: centrar en la ventana
      alto = Math.min(t.h, v.h - 2 * MARGEN); top = Math.max(MARGEN, (v.h - alto) / 2); lado = "centro";
    } else {
      alto = Math.min(t.h, libre);
      top = sobre ? r.top - sep - alto : r.bottom + sep;
    }
    var ancho = Math.min(t.w, v.w - 2 * MARGEN);
    var left = r.left;
    if (left + ancho > v.w - MARGEN) left = r.right - ancho;       // alinear al borde derecho
    left = Math.max(MARGEN, Math.min(left, v.w - ancho - MARGEN));
    var origenX = Math.max(0, Math.min(r.left + r.width / 2 - left, ancho));
    return { left: left, top: top, alto: alto, ancho: ancho, lado: lado, origenX: origenX };
  }
  function ventana() {
    var vv = window.visualViewport, de = document.documentElement;
    return { w: de.clientWidth || innerWidth, h: vv ? Math.min(innerHeight, vv.height + vv.offsetTop) : innerHeight };
  }
  /* Coloca una caja fija junto a su disparador y la mantiene dentro de la pantalla. */
  function ubicar(el, caja, sep) {
    caja.style.maxHeight = ""; caja.style.width = ""; caja.style.left = "0px"; caja.style.top = "0px";
    var r = el.getBoundingClientRect();
    var p = calcularPosicion(r, { w: caja.offsetWidth, h: caja.scrollHeight }, ventana(), sep);
    caja.style.maxHeight = Math.floor(p.alto) + "px";
    caja.style.left = Math.round(p.left) + "px"; caja.style.top = Math.round(p.top) + "px";
    caja.style.transformOrigin = Math.round(p.origenX) + "px " + (p.lado === "arriba" ? "100%" : "0");
    caja.dataset.lado = p.lado;
    return p;
  }
  function cerrarMenu(sinFoco) {
    if (!menuActual) return;
    var m = menuActual; menuActual = null;
    document.removeEventListener("keydown", m.teclas, true);
    window.removeEventListener("resize", m.reubicar);
    window.removeEventListener("scroll", m.reubicar, true);
    if (window.visualViewport) visualViewport.removeEventListener("resize", m.reubicar);
    var teniaFoco = m.caja.contains(document.activeElement);
    m.fondo.classList.remove("kelo-abierto"); m.caja.classList.remove("kelo-abierto");
    if (m.el) {
      m.el.classList.remove("kelo-elevado");
      if (m.desplegable) m.el.setAttribute("aria-expanded", "false");
    }
    setTimeout(function () { m.fondo.remove(); m.caja.remove(); }, reducido ? 0 : (m.desplegable ? 90 : 240));
    if (!sinFoco && teniaFoco && m.el && m.el.focus) m.el.focus({ preventScroll: true });
  }
  /* Ejecuta una acción de ítem. "abrir" repite el clic original (no confiable, así no
     reabre el menú); "click:<selector>" hace clic en otro control que ya existe. */
  function ejecutar(a, el, contVivo) {
    if (a.accion === "vivo" && contVivo) activarVivo(contVivo);
    else if (a.accion === "abrir") { suprimirClick = false; el.click(); }
    else if (a.accion.indexOf("click:") === 0) {
      var destino = document.querySelector(a.accion.slice(6));
      if (destino) destino.click();
    }
    evento("accion", { accion: a.accion, etiqueta: a.label, elemento: el });
  }
  function abrirMenu(el, acciones, op) {
    op = op || {};
    var desplegable = !!op.desplegable;
    cerrarMenu(true); vibrar(desplegable ? 6 : 12);
    acciones = acciones || parseAcciones(el.dataset.keloAcciones || el.dataset.keloDropdown || el.dataset.keloMenu);
    var contVivo = el.closest && el.closest("[data-kelo-vivo]");
    if (!acciones) {
      acciones = [{ label: "Abrir", accion: "abrir" }];
      if (contVivo) acciones.push({ label: "Reorganizar", accion: "vivo" });
    }
    var fondo = document.createElement("div");
    fondo.className = "kelo-menu-fondo" + (desplegable ? " kelo-menu-fondo-claro" : "");
    var caja = document.createElement("div");
    caja.className = "kelo-menu kelo-cristal" + (desplegable ? " kelo-menu-desplegable" : "");
    caja.id = "kelo-menu-" + (++menuSeq);
    caja.setAttribute("role", "menu"); caja.setAttribute("aria-label", etiqueta(el));
    caja.setAttribute("aria-orientation", "vertical"); caja.tabIndex = -1;
    if (!desplegable) {
      var tit = document.createElement("div"); tit.className = "kelo-menu-titulo";
      tit.setAttribute("aria-hidden", "true"); tit.textContent = etiqueta(el); caja.appendChild(tit);
    }
    var items = acciones.map(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.tabIndex = -1;
      b.setAttribute("role", "menuitem");
      if (a.icono && ICONOS[a.icono]) {
        var ic = document.createElement("span"); ic.className = "kelo-menu-ico";
        ic.setAttribute("aria-hidden", "true"); ic.innerHTML = ICONOS[a.icono]; b.appendChild(ic);
      }
      var tx = document.createElement("span"); tx.className = "kelo-menu-txt";
      var lb = document.createElement("span"); lb.className = "kelo-menu-lab"; lb.textContent = a.label; tx.appendChild(lb);
      if (a.detalle) {
        var dt = document.createElement("span"); dt.className = "kelo-menu-det"; dt.textContent = a.detalle; tx.appendChild(dt);
      }
      b.appendChild(tx);
      b.addEventListener("click", function () { cerrarMenu(true); ejecutar(a, el, contVivo); });
      caja.appendChild(b);
      return b;
    });
    document.body.appendChild(fondo); document.body.appendChild(caja);
    var reubicar = function () {
      var r = el.getBoundingClientRect(), v = ventana();
      if (r.bottom < 0 || r.top > v.h || r.right < 0 || r.left > v.w) { cerrarMenu(true); return; }
      ubicar(el, caja, desplegable ? SEPARACION : 10);
    };
    var teclas = function (e) {
      var k = e.key, n = items.length, i = items.indexOf(document.activeElement);
      if (k === "Escape") { e.preventDefault(); e.stopPropagation(); cerrarMenu(); }
      else if (k === "ArrowDown") { e.preventDefault(); items[(i + 1) % n].focus(); }
      else if (k === "ArrowUp") { e.preventDefault(); items[(i <= 0 ? n : i) - 1].focus(); }
      else if (k === "Home") { e.preventDefault(); items[0].focus(); }
      else if (k === "End") { e.preventDefault(); items[n - 1].focus(); }
      else if (k === "Tab") { cerrarMenu(true); if (el.focus) el.focus({ preventScroll: true }); }
      else if (k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        for (var s = 1; s <= n; s++) {          // búsqueda por letra inicial
          var c = items[(Math.max(i, -1) + s) % n];
          if (c.textContent.trim().toLowerCase().charAt(0) === k.toLowerCase()) { c.focus(); break; }
        }
      }
    };
    ubicar(el, caja, desplegable ? SEPARACION : 10);
    if (desplegable) {
      el.setAttribute("aria-haspopup", "menu"); el.setAttribute("aria-expanded", "true");
      el.setAttribute("aria-controls", caja.id);
    } else el.classList.add("kelo-elevado");
    items[0].focus({ preventScroll: true });
    requestAnimationFrame(function () { fondo.classList.add("kelo-abierto"); caja.classList.add("kelo-abierto"); });
    fondo.addEventListener("pointerdown", function () { cerrarMenu(true); });
    document.addEventListener("keydown", teclas, true);
    window.addEventListener("resize", reubicar);
    window.addEventListener("scroll", reubicar, true);
    if (window.visualViewport) visualViewport.addEventListener("resize", reubicar);
    menuActual = { fondo: fondo, caja: caja, el: el, desplegable: desplegable, teclas: teclas, reubicar: reubicar };
    evento("menu", { elemento: el, desplegable: desplegable });
  }
  /* Desplegable declarativo: [data-kelo-dropdown="Etiqueta:acción|…"] (o JSON con icono/detalle).
     El toque real abre el menú; un clic programático (el.click()) pasa directo a la acción
     original, así los flujos que ya llaman a esos botones siguen funcionando. */
  function prepararDesplegables(raiz) {
    (raiz || document).querySelectorAll("[data-kelo-dropdown]").forEach(function (d) {
      if (!d.hasAttribute("aria-haspopup")) d.setAttribute("aria-haspopup", "menu");
      if (!d.hasAttribute("aria-expanded")) d.setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", function (e) {
    if (!e.isTrusted) return;
    var d = e.target.closest && e.target.closest("[data-kelo-dropdown]");
    if (!d) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (menuActual && menuActual.el === d) cerrarMenu(); else abrirMenu(d, null, { desplegable: true });
  }, true);
  document.addEventListener("keydown", function (e) {
    if (menuActual || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    var d = e.target.closest && e.target.closest("[data-kelo-dropdown]");
    if (d) { e.preventDefault(); abrirMenu(d, null, { desplegable: true }); }
  });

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
    prepararDesplegables(raiz);
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", function () { init(); });
  else init();

  window.KeloMicro = {
    version: "1.1.0-menu2", init: init, vibrar: vibrar, reaccionar: reaccionar,
    menu: { abrir: abrirMenu, cerrar: cerrarMenu, ubicar: ubicar, preparar: prepararDesplegables, _calcularPosicion: calcularPosicion, _parseAcciones: parseAcciones },
    vivo: { activar: activarVivo, salir: salirVivo },
    hoja: { abrir: abrirHoja, cerrar: cerrarHoja },
    isla: {
      mostrar: mostrarIsla, ocultar: ocultarIsla,
      expandir: function () { if (isla) isla.classList.add("kelo-expandida"); },
      colapsar: function () { if (isla) isla.classList.remove("kelo-expandida"); }
    }
  };
})();
