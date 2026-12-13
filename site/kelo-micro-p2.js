/* KELO OS — Microinteracciones P2 detalles premium (2026-12-13, orden del fundador)
   Aditivo sobre P1a/P1b: vista previa, videollamada flotante (PiP nativo),
   selector con tic, iluminación propagada y conmutador de ventanas.
   Sin botón flotante K permanente (fundador 2026-12-13: salían 2 K
   transparentes, padre + ventana); la burbuja vive en kelo-phone.js y
   solo aparece al minimizar una aplicación. No toca dock, login, cobros, datos ni señalización/WebRTC.
   Solo usa datos que la pantalla ya muestra; respeta candados existentes. */
(function () {
  "use strict";
  if (window.__keloMicroP2) return;
  window.__keloMicroP2 = true;
  var reducido = window.matchMedia &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ruta = location.pathname;
  var superficie = /\/academy\//.test(ruta) ? "academy"
    : /\/kelobiblioteca\//.test(ruta) ? "library"
    : /meet\.html$/.test(ruta) ? "meet" : "business";
  var prefijo = (superficie === "academy" || superficie === "library") ? "../" : "./";
  var SUPERFICIES = [
    { id: "business", nombre: "Business", detalle: "Clientes, ventas y cobros", url: prefijo + "index.html" },
    { id: "academy", nombre: "Academy", detalle: "Cursos y lecciones", url: prefijo + "academy/" },
    { id: "library", nombre: "Library", detalle: "Libros y biblioteca", url: prefijo + "kelobiblioteca/" },
    { id: "meet", nombre: "Oficina", detalle: "Videollamada y equipo", url: prefijo + "meet.html" }
  ];

  function vibrar(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function leer(k, defecto) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : defecto; }
    catch (e) { return defecto; }
  }
  function avisar(titulo, detalle, tipo) {
    if (window.KeloMicro && KeloMicro.isla)
      KeloMicro.isla.mostrar({ tipo: tipo || "tarea", titulo: titulo,
        detalle: detalle || "", duracion: 5200 });
  }
  function textoLimpio(el) {
    return ((el && (el.innerText || el.textContent)) || "")
      .replace(/\s+/g, " ").trim();
  }

  /* ---------- CSS Cristal de Mármol P2 (inyectado, sin archivo extra) ---------- */
  var css = [
    ".kelo-p2-fondo{position:fixed;inset:0;z-index:2147483005;background:rgba(20,33,61,.30);",
    "-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);",
    "opacity:0;transition:opacity .28s ease;display:flex;align-items:center;justify-content:center;padding:20px}",
    ".kelo-p2-fondo.kelo-abierto{opacity:1}",
    ".kelo-p2-carta{width:min(420px,100%);max-height:min(78vh,640px);overflow:auto;border-radius:26px;",
    "padding:22px;color:#14213d;font:16px/1.45 system-ui,-apple-system,sans-serif;",
    "background:linear-gradient(150deg,rgba(255,255,255,.92),rgba(246,240,226,.86));",
    "-webkit-backdrop-filter:blur(20px) saturate(1.4);backdrop-filter:blur(20px) saturate(1.4);",
    "border:1px solid rgba(176,141,62,.5);box-shadow:0 24px 60px rgba(20,33,61,.35),inset 0 1px 0 rgba(255,255,255,.9);",
    "transform:scale(.92) translateY(14px);opacity:0;",
    "transition:transform .42s cubic-bezier(.2,1.35,.35,1),opacity .25s ease}",
    ".kelo-p2-fondo.kelo-abierto .kelo-p2-carta{transform:scale(1) translateY(0);opacity:1}",
    ".kelo-p2-carta h2{margin:0 36px 8px 0;font-size:22px;line-height:1.2}",
    ".kelo-p2-carta p{margin:0 0 14px;color:#3c4a68}",
    ".kelo-p2-carta img{width:100%;max-height:240px;object-fit:cover;border-radius:18px;margin:0 0 14px;display:block}",
    ".kelo-p2-cerrar{position:absolute;top:14px;right:14px;width:34px;height:34px;border-radius:50%;border:0;",
    "background:rgba(20,33,61,.08);color:#14213d;font-size:18px;cursor:pointer}",
    ".kelo-p2-acciones{display:flex;gap:10px;flex-wrap:wrap}",
    ".kelo-p2-btn{flex:1;min-width:130px;padding:14px;border:0;border-radius:16px;background:#6d1028;",
    "color:#fff;font-size:16px;font-weight:700;cursor:pointer;transition:transform .15s ease}",
    ".kelo-p2-btn:active{transform:scale(.97)}",
    ".kelo-p2-btn.secundario{background:rgba(20,33,61,.08);color:#14213d}",
    ".kelo-p2-ventanas{display:grid;grid-template-columns:1fr 1fr;gap:12px}",
    ".kelo-p2-ventana{position:relative;text-align:left;padding:18px 14px;border-radius:20px;cursor:pointer;",
    "border:1px solid rgba(176,141,62,.45);color:#14213d;",
    "background:linear-gradient(150deg,rgba(255,255,255,.95),rgba(243,235,218,.9));",
    "transition:transform .18s cubic-bezier(.2,1.4,.35,1)}",
    ".kelo-p2-ventana:active{transform:scale(.96)}",
    ".kelo-p2-ventana b{display:block;font-size:18px;margin-bottom:4px}",
    ".kelo-p2-ventana span{font-size:13px;color:#3c4a68}",
    ".kelo-p2-ventana .kelo-p2-badge{position:absolute;top:10px;right:10px;font-size:11px;font-weight:700;",
    "color:#6d1028;background:rgba(193,154,61,.25);padding:3px 8px;border-radius:99px}",
    ".kelo-p2-glow{box-shadow:0 0 var(--p2-glow,18px) rgba(193,154,61,.55)!important;",
    "filter:brightness(1.07);transition:box-shadow .45s ease,filter .45s ease}",
    ".kelo-p2-tic{animation:kelo-p2-tic .22s cubic-bezier(.2,1.6,.35,1)}",
    "@keyframes kelo-p2-tic{40%{transform:scale(1.045)}}",
    ".kelo-p2-flotar{font-weight:700}",
    "@media (prefers-reduced-motion:reduce){.kelo-p2-carta{transition:none}",
    ".kelo-p2-tic{animation:none}}"
  ].join("");
  var estilo = document.createElement("style");
  estilo.textContent = css;
  (document.head || document.documentElement).appendChild(estilo);

  /* ---------- 1. Vista previa KELO (solo datos ya visibles) ---------- */
  var previaActual = null;
  function cerrarPrevia() {
    if (!previaActual) return;
    var p = previaActual; previaActual = null;
    p.fondo.classList.remove("kelo-abierto");
    setTimeout(function () { p.fondo.remove(); }, reducido ? 0 : 300);
  }
  function abrirPrevia(el) {
    if (!el) return;
    cerrarPrevia(); vibrar(10);
    var tituloEl = el.querySelector("h1,h2,h3,h4,strong,.title,.name,.prod-name,.ib-name,.contact-name");
    var titulo = textoLimpio(tituloEl) ||
      el.getAttribute("aria-label") || textoLimpio(el).slice(0, 60) || "KELO";
    var cuerpo = textoLimpio(el);
    if (cuerpo.indexOf(titulo) === 0) cuerpo = cuerpo.slice(titulo.length).trim();
    cuerpo = cuerpo.slice(0, 260);
    var img = el.querySelector("img");
    var fondo = document.createElement("div");
    fondo.className = "kelo-p2-fondo"; fondo.setAttribute("role", "dialog");
    fondo.setAttribute("aria-label", "Vista previa: " + titulo);
    var carta = document.createElement("div");
    carta.className = "kelo-p2-carta"; carta.style.position = "relative";
    var cerrar = document.createElement("button");
    cerrar.type = "button"; cerrar.className = "kelo-p2-cerrar";
    cerrar.textContent = "×"; cerrar.setAttribute("aria-label", "Cerrar vista previa");
    cerrar.addEventListener("click", cerrarPrevia);
    carta.appendChild(cerrar);
    if (img && (img.currentSrc || img.src)) {
      var foto = document.createElement("img");
      foto.src = img.currentSrc || img.src; foto.alt = img.alt || titulo;
      carta.appendChild(foto);
    }
    var h = document.createElement("h2"); h.textContent = titulo; carta.appendChild(h);
    if (cuerpo) {
      var par = document.createElement("p"); par.textContent = cuerpo; carta.appendChild(par);
    }
    var acciones = document.createElement("div"); acciones.className = "kelo-p2-acciones";
    var abrir = document.createElement("button");
    abrir.type = "button"; abrir.className = "kelo-p2-btn"; abrir.textContent = "Abrir";
    abrir.addEventListener("click", function () {
      cerrarPrevia();
      /* Mismo destino que ya ofrece la tarjeta: respeta flujos y candados. */
      if (/^(BUTTON|A)$/.test(el.tagName)) el.click();
      else {
        var destino = el.querySelector("a.btn, a[href], button");
        if (destino) destino.click(); else el.click();
      }
    });
    var volver = document.createElement("button");
    volver.type = "button"; volver.className = "kelo-p2-btn secundario";
    volver.textContent = "Volver"; volver.addEventListener("click", cerrarPrevia);
    acciones.appendChild(abrir); acciones.appendChild(volver);
    carta.appendChild(acciones);
    fondo.appendChild(carta);
    fondo.addEventListener("pointerdown", function (e) {
      if (e.target === fondo) cerrarPrevia();
    });
    document.body.appendChild(fondo);
    /* Nace desde la tarjeta de origen y regresa a ella al cerrar. */
    if (!reducido && carta.animate && el.getBoundingClientRect) {
      var r = el.getBoundingClientRect(), c = carta.getBoundingClientRect();
      var dx = (r.left + r.width / 2) - (c.left + c.width / 2);
      var dy = (r.top + r.height / 2) - (c.top + c.height / 2);
      carta.animate([
        { transform: "translate(" + dx + "px," + dy + "px) scale(.55)", opacity: 0 },
        { transform: "translate(0,0) scale(1)", opacity: 1 }
      ], { duration: 420, easing: "cubic-bezier(.2,1.3,.35,1)" });
    }
    requestAnimationFrame(function () { fondo.classList.add("kelo-abierto"); });
    previaActual = { fondo: fondo, carta: carta, origen: el };
  }
  var SEL_PREVIA = {
    business: ".ib-row, .contact-row",
    academy: "#content .grid > *",
    library: "#shelf .prod",
    meet: ""
  }[superficie];
  function marcarPrevias() {
    if (!SEL_PREVIA) return 0;
    var n = 0;
    document.querySelectorAll(SEL_PREVIA).forEach(function (el) {
      var menu = el.getAttribute("data-kelo-menu");
      if (!menu) {
        el.setAttribute("data-kelo-menu", "Vista previa:vista-previa"); n++;
      } else if (menu.indexOf("vista-previa") < 0) {
        el.setAttribute("data-kelo-menu", menu + "|Vista previa:vista-previa"); n++;
      }
    });
    return n;
  }
  document.addEventListener("kelo:accion", function (e) {
    var d = e.detail || {};
    if (d.accion === "vista-previa") abrirPrevia(d.elemento);
    else if (d.accion === "responder" && d.elemento) {
      var b = d.elemento.querySelector("button"); if (b) b.click();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { cerrarPrevia(); cerrarConmutador(); cerrarPanel(); }
  });

  /* ---------- 2. Videollamada flotante: PiP nativo, sin tocar WebRTC ---------- */
  function flotarLlamada() {
    var videos = [].slice.call(document.querySelectorAll("video"));
    var remoto = document.getElementById("remote");
    var candidatos = videos.filter(function (v) {
      return v !== document.getElementById("local") &&
        (v.srcObject || v.currentSrc || v.readyState > 0);
    });
    var video = (remoto && (remoto.srcObject || remoto.readyState > 0)) ? remoto
      : (candidatos[0] || videos.filter(function (v) {
          return v.srcObject || v.readyState > 0;
        })[0]);
    if (!video) {
      avisar("Aún no hay videollamada",
        "Entra en la llamada y luego toca Flotar.", "llamada");
      return Promise.resolve(false);
    }
    function fallo() {
      avisar("Este navegador no deja flotar el video",
        "La llamada sigue aquí, sin cambios.", "llamada");
      return false;
    }
    try {
      if (video.requestPictureInPicture && document.pictureInPictureEnabled) {
        return video.requestPictureInPicture().then(function () {
          avisar("Videollamada flotante", "Sigue trabajando en KELO.", "llamada");
          return true;
        }).catch(fallo);
      }
      if (video.webkitSetPresentationMode &&
          video.webkitSupportsPresentationMode &&
          video.webkitSupportsPresentationMode("picture-in-picture")) {
        video.webkitSetPresentationMode("picture-in-picture");
        avisar("Videollamada flotante", "Sigue trabajando en KELO.", "llamada");
        return Promise.resolve(true);
      }
    } catch (e) { return Promise.resolve(fallo()); }
    return Promise.resolve(fallo());
  }
  function inyectarFlotar() {
    if (superficie !== "meet") return 0;
    var barra = document.querySelector(".callbar");
    if (!barra || barra.querySelector(".kelo-p2-flotar")) return 0;
    var b = document.createElement("button");
    b.type = "button"; b.className = "kelo-p2-flotar";
    b.textContent = "Flotar";
    b.setAttribute("aria-label", "Flotar la videollamada sobre otras apps");
    b.setAttribute("data-kelo-press", "");
    b.addEventListener("click", flotarLlamada);
    barra.appendChild(b);
    return 1;
  }

  /* ---------- 3. Selector con tic (sin cambiar valores ni lógica) ---------- */
  var ultimoValor = new WeakMap();
  function tic(el) {
    vibrar(6);
    if (reducido || !el.classList) return;
    el.classList.remove("kelo-p2-tic"); void el.offsetWidth;
    el.classList.add("kelo-p2-tic");
    setTimeout(function () { el.classList.remove("kelo-p2-tic"); }, 240);
  }
  document.addEventListener("input", function (e) {
    var el = e.target;
    if (!el || el.type !== "range") return;
    if (ultimoValor.get(el) === el.value) return;
    ultimoValor.set(el, el.value); tic(el);
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(
      "button[data-step], .stepper button, button[aria-label*='Aumentar'], " +
      "button[aria-label*='Disminuir'], button[aria-label*='aumentar'], " +
      "button[aria-label*='disminuir']");
    if (b) tic(b);
  }, true);

  /* ---------- 4. Iluminación que se propaga a los vecinos ---------- */
  document.addEventListener("pointerdown", function (e) {
    if (reducido || !e.target.closest) return;
    var el = e.target.closest(
      "[data-kelo-vivo] > *, #shelf .prod, #content .grid > *, #homeTools > *");
    if (!el || !el.parentElement) return;
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    [].slice.call(el.parentElement.children).forEach(function (h) {
      if (h === el) return;
      var hr = h.getBoundingClientRect();
      var dist = Math.hypot(hr.left + hr.width / 2 - cx, hr.top + hr.height / 2 - cy);
      if (dist > 340) return;
      var fuerza = Math.max(6, 26 - dist / 16);
      setTimeout(function () {
        h.style.setProperty("--p2-glow", fuerza + "px");
        h.classList.add("kelo-p2-glow");
        setTimeout(function () { h.classList.remove("kelo-p2-glow"); }, 480);
      }, Math.min(220, dist / 2.2));
    });
  }, { passive: true });

  /* ---------- 5. Conmutador de ventanas (sin K flotante) ---------- */
  var recientes = leer("kelo-p2-recientes", []);
  recientes = [superficie].concat(recientes.filter(function (s) {
    return s !== superficie;
  })).slice(0, 4);
  guardar("kelo-p2-recientes", recientes);

  var conmutadorActual = null;
  function cerrarConmutador() {
    if (!conmutadorActual) return;
    var c = conmutadorActual; conmutadorActual = null;
    c.fondo.classList.remove("kelo-abierto");
    setTimeout(function () { c.fondo.remove(); }, reducido ? 0 : 300);
  }
  function abrirConmutador() {
    cerrarConmutador(); cerrarPanel(); vibrar(10);
    var fondo = document.createElement("div");
    fondo.className = "kelo-p2-fondo";
    fondo.setAttribute("role", "dialog");
    fondo.setAttribute("aria-label", "Conmutador de ventanas KELO");
    var carta = document.createElement("div");
    carta.className = "kelo-p2-carta"; carta.style.position = "relative";
    var cerrar = document.createElement("button");
    cerrar.type = "button"; cerrar.className = "kelo-p2-cerrar";
    cerrar.textContent = "×"; cerrar.setAttribute("aria-label", "Cerrar conmutador");
    cerrar.addEventListener("click", cerrarConmutador);
    carta.appendChild(cerrar);
    var h = document.createElement("h2"); h.textContent = "Ventanas KELO";
    carta.appendChild(h);
    var rejilla = document.createElement("div"); rejilla.className = "kelo-p2-ventanas";
    SUPERFICIES.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "kelo-p2-ventana";
      var nombre = document.createElement("b"); nombre.textContent = s.nombre;
      var detalle = document.createElement("span"); detalle.textContent = s.detalle;
      b.appendChild(nombre); b.appendChild(detalle);
      if (s.id === superficie || recientes[1] === s.id) {
        var badge = document.createElement("span");
        badge.className = "kelo-p2-badge";
        badge.textContent = s.id === superficie ? "Estás aquí" : "Reciente";
        b.appendChild(badge);
      }
      b.addEventListener("click", function () {
        cerrarConmutador();
        if (s.id !== superficie) location.href = s.url;
      });
      rejilla.appendChild(b);
    });
    carta.appendChild(rejilla);
    fondo.appendChild(carta);
    fondo.addEventListener("pointerdown", function (e) {
      if (e.target === fondo) cerrarConmutador();
    });
    document.body.appendChild(fondo);
    requestAnimationFrame(function () { fondo.classList.add("kelo-abierto"); });
    conmutadorActual = { fondo: fondo };
  }

  /* Sin FAB: ninguna K visible por defecto ni duplicada en ventana.
     Minimizar una app genera su burbuja en kelo-phone.js; cerrarla
     la quita y el icono vuelve a su lugar. */
  function cerrarPanel() {}

  /* ---------- Arranque + elementos dinámicos ---------- */
  var pendiente = null;
  function aplicar() {
    marcarPrevias(); inyectarFlotar();
  }
  function programar() {
    clearTimeout(pendiente); pendiente = setTimeout(aplicar, 180);
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", programar);
  else programar();
  new MutationObserver(programar).observe(document.documentElement,
    { childList: true, subtree: true });

  window.KeloMicroP2 = {
    version: "1.0.0-p2", superficie: superficie,
    vistaPrevia: { abrir: abrirPrevia, cerrar: cerrarPrevia },
    conmutador: { abrir: abrirConmutador, cerrar: cerrarConmutador },
    flotarLlamada: flotarLlamada,
    boton: { mostrar: function () {}, ocultar: function () {},
        estado: function () { return { oculto: true }; } }
  };
})();
