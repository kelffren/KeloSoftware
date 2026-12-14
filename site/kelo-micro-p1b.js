/* KELO OS — Microinteracciones P1b (2026-12-13, orden del fundador)
   Cableado aditivo sobre kelo-micro.js: solo marca elementos existentes con
   data-kelo-* y escucha eventos kelo:* para disparar clicks que YA existen.
   No crea datos, no toca login, cobros, dock ni señalización de llamadas. */
(function () {
  "use strict";
  if (window.__keloMicroP1b) return;
  window.__keloMicroP1b = true;
  var ruta = location.pathname;
  var superficie = /\/academy\//.test(ruta) ? "academy"
    : /\/kelobiblioteca\//.test(ruta) ? "library"
    : /meet\.html$/.test(ruta) ? "meet" : "business";

  function marcar(el, attr, valor) {
    if (!el || el.hasAttribute(attr)) return false;
    el.setAttribute(attr, valor); return true;
  }
  function marcarTodos(sel, attr, valor, raiz) {
    var n = 0;
    (raiz || document).querySelectorAll(sel).forEach(function (el) {
      if (marcar(el, attr, valor)) n++;
    });
    return n;
  }

  /* Isla KELO desde textos de estado/toast que la app ya muestra */
  var ultimoAviso = { texto: "", cuando: 0 };
  function avisarIsla(texto, tipo) {
    texto = (texto || "").trim().replace(/\s+/g, " ");
    if (!texto || texto.length < 4 || !window.KeloMicro) return;
    var ahora = Date.now();
    if (texto === ultimoAviso.texto && ahora - ultimoAviso.cuando < 12000) return;
    ultimoAviso = { texto: texto, cuando: ahora };
    KeloMicro.isla.mostrar({ tipo: tipo, titulo: texto.slice(0, 64), duracion: 5200 });
  }
  function observarTexto(id, patron, tipo) {
    var el = document.getElementById(id);
    if (!el || el.dataset.keloP1bObs) return;
    el.dataset.keloP1bObs = "1";
    new MutationObserver(function () {
      var t = (el.textContent || "").trim();
      if (t && (!patron || patron.test(t))) avisarIsla(t, tipo(t));
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }

  function mejorarAcademy() {
    var cambios = 0;
    document.querySelectorAll("#content .grid").forEach(function (grid) {
      if (marcar(grid, "data-kelo-vivo", "academy-cursos")) cambios++;
      grid.querySelectorAll(":scope > *").forEach(function (card) {
        if (marcar(card, "data-kelo-menu", "Abrir:abrir|Reorganizar:vivo")) cambios++;
      });
    });
    /* La rueda del dock (.knw-item) NO se marca: [data-kelo-press] pone
       position:relative y pisa su position:absolute, dejando el dock
       vacio sin iconos (fundador 2026-12-13). La rueda ya tiene su fisica. */
    document.querySelectorAll(".knw-item[data-kelo-press]")
      .forEach(function (el) { el.removeAttribute("data-kelo-press"); });
    cambios += marcarTodos("#bell, #me, .ac-inset-row", "data-kelo-press", "");
    observarTexto("status", /curso|lecci|guardad|listo|bienvenid/i, function () { return "tarea"; });
    return cambios;
  }

  function mejorarLibrary() {
    var cambios = 0;
    /* Menú en libros: «Abrir» dispara el enlace que la tarjeta ya ofrece,
       respetando su flujo/candado. Sin vivo: la estantería se refiltra. */
    cambios += marcarTodos("#shelf .prod", "data-kelo-menu", "Abrir:abrir");
    cambios += marcarTodos(".chip, #stickyBtn, #menuBtn, .btn", "data-kelo-press", "");
    return cambios;
  }

  function mejorarMeet() {
    var cambios = 0;
    cambios += marcarTodos(".callbar button, #interpToggle, #assistBtn", "data-kelo-press", "");
    var local = document.getElementById("local");
    if (local && marcar(local, "data-kelo-menu", "Micrófono:mic|Cambiar cámara:cam")) {
      local.setAttribute("data-kelo-titulo", "Tu cámara"); cambios++;
    }
    observarTexto("status", /entrad|conectad|esperando|saliste|finaliz|unido|en la llamada/i,
      function () { return "llamada"; });
    return cambios;
  }

  function mejorarBusiness() {
    var cambios = 0;
    cambios += marcarTodos(".pill, .ib-row", "data-kelo-press", "");
    cambios += marcarTodos(".ib-row", "data-kelo-menu", "Abrir conversación:abrir");
    /* Deslizar clientes: Responder abre la conversación con su botón actual.
       Sin Archivar: no existe ese handler y no se inventan acciones. */
    cambios += marcarTodos(".contact-row", "data-kelo-swipe", "Responder:responder");
    var cobrar = document.querySelector('[data-act="cobrar"]');
    /* Con data-kelo-dropdown (index.html) el menú de Cobrar es el desplegable compartido */
    if (cobrar && !cobrar.hasAttribute("data-kelo-dropdown") && marcar(cobrar, "data-kelo-menu",
        "Cobro rápido:hoja-cobro|Abrir Contabilidad:abrir")) cambios++;
    var patron = /mensaje|venta|cobro|pago|reserva|registrad|nuevo cliente/i;
    var tipo = function (t) {
      return /venta|cobro|pago/i.test(t) ? "venta" : "mensaje";
    };
    ["kdashToast", "homeNote", "status"].forEach(function (id) {
      observarTexto(id, patron, tipo);
    });
    return cambios;
  }

  var mejorar = { academy: mejorarAcademy, library: mejorarLibrary,
                  meet: mejorarMeet, business: mejorarBusiness }[superficie];

  var pendiente = null;
  function aplicar() {
    if (!window.KeloMicro) return;
    if (mejorar() > 0) KeloMicro.init();
  }
  function programar() {
    clearTimeout(pendiente);
    pendiente = setTimeout(aplicar, 160);
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", programar);
  else programar();
  new MutationObserver(programar).observe(document.documentElement,
    { childList: true, subtree: true });

  /* Acciones del menú/deslizar -> clicks existentes, nada inventado */
  document.addEventListener("kelo:accion", function (e) {
    var d = e.detail || {}, el = d.elemento;
    if (!el) return;
    if (d.accion === "abrir" && !/^(BUTTON|A)$/.test(el.tagName)) {
      var destino = el.querySelector("a.btn, a[href], button");
      if (destino) destino.click();
    } else if (d.accion === "mic" || d.accion === "cam") {
      var b = document.getElementById(d.accion);
      if (b && !b.disabled) b.click();
    } else if (d.accion === "hoja-cobro") {
      abrirHojaCobro(el);
    }
  });
  document.addEventListener("kelo:swipe", function (e) {
    var d = e.detail || {};
    if (d.accion === "responder" && d.elemento) {
      var b = d.elemento.querySelector("button");
      if (b) b.click();
    }
  });

  /* Hoja KELO de cobro rápido: acceso al formulario de Cobros existente */
  function abrirHojaCobro(origen) {
    if (!window.KeloMicro) return;
    var caja = document.createElement("div");
    var texto = document.createElement("p");
    texto.textContent = "Registra el cobro en Contabilidad, con el registro " +
      "diario de siempre. La hoja solo te lleva ahí en un toque.";
    var boton = document.createElement("button");
    boton.type = "button"; boton.textContent = "Abrir Contabilidad";
    boton.setAttribute("data-kelo-press", "");
    boton.style.cssText = "display:block;width:100%;padding:16px;border:0;" +
      "border-radius:16px;background:#6d1028;color:#fff;font-size:17px;" +
      "font-weight:700;margin-top:14px;cursor:pointer";
    boton.addEventListener("click", function () {
      KeloMicro.hoja.cerrar();
      origen.click(); /* abre la vista de Cobros que ya existe */
    });
    caja.appendChild(texto); caja.appendChild(boton);
    KeloMicro.hoja.abrir({ titulo: "Cobro rápido", contenido: caja, altura: 0 });
  }
})();
