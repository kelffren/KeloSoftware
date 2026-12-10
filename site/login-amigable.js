/* KELO Business OS — portada amigable: partículas y personaje que reacciona.
 *
 * Qué hace este archivo (solo presentación, sin sesión):
 *   1. Partículas doradas/turquesa muy sutiles subiendo por el fondo claro
 *      (canvas #keloParticlesCanvas), al estilo de la maqueta aprobada.
 *   2. Máquina de reacciones del personaje Kelffren 3D en la tarjeta de la
 *      portada (#keloCharVideo + #keloBubble):
 *        - reposo ......... kelffren-idle.mp4 (respira y parpadea, en bucle)
 *        - escribiendo .... kelffren-piensa.mp4 mientras el usuario teclea
 *        - error de acceso  kelffren-anima.webp (no hay clip de ánimo) +
 *                           burbuja «Casi… inténtalo otra vez»
 *        - envío válido ... kelffren-celebra.mp4 + «¡Eso es! Bienvenido a
 *                           tu negocio», SIN bloquear el flujo real: el
 *                           submit sigue su curso en app.js y, si el acceso
 *                           falla, la reacción de error sustituye a la de
 *                           celebración en cuanto el error se hace visible.
 *
 * Contratos y límites:
 *   - No toca autenticación: no lee ni envía credenciales, no previene el
 *     submit, no modifica #status. El error se detecta observando el mismo
 *     elemento que ya usa la capa viva (.login-error, que live.js rellena
 *     desde #status cuando el botón de envío se libera y #welcome sigue
 *     visible). Si live.js no cargara, la portada funciona igual, sin
 *     reacción de error.
 *   - Los clips ya viven en el repo (site/assets/, PR #195) y se precargan
 *     con <video> ocultos; este archivo solo cambia el src del video visible.
 *   - prefers-reduced-motion: sin partículas animadas y el personaje se
 *     queda como imagen fija (kelffren-3d.webp), sin autoplay.
 *   - Todo se detiene cuando #welcome se oculta (sesión iniciada) o la
 *     pestaña pasa a segundo plano.
 */
(function () {
  "use strict";

  var welcome = document.getElementById("welcome");
  var video = document.getElementById("keloCharVideo");
  var animaImg = document.getElementById("keloCharAnima");
  var bubble = document.getElementById("keloBubble");
  var form = document.getElementById("login");
  if (!welcome || !video || !form) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CLIPS = {
    idle: "./assets/kelffren-idle.mp4",
    piensa: "./assets/kelffren-piensa.mp4",
    celebra: "./assets/kelffren-celebra.mp4"
  };
  var TEXTOS = {
    idle: "¡Hola! Soy Kelffren, entra a tu negocio.",
    piensa: "Te escucho… escribe tu usuario y tu clave.",
    error: "Casi… inténtalo otra vez.",
    celebra: "¡Eso es! Bienvenido a tu negocio."
  };

  /* ---------- Precarga de clips (ocultos, sin sonido) ---------- */
  var preloaders = {};
  if (!reduced) {
    Object.keys(CLIPS).forEach(function (name) {
      var v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.src = CLIPS[name];
      v.style.display = "none";
      document.body.appendChild(v);
      preloaders[name] = v;
    });
  }

  /* ---------- Máquina de reacciones ---------- */
  var state = "idle";       // idle | piensa | celebra | error
  var backTimer = null;     // regreso automático a idle
  var typingTimer = null;   // tras dejar de teclear, volver a idle

  function setBubble(text) {
    if (bubble && text && bubble.textContent !== text) bubble.textContent = text;
  }

  function playClip(name, loop) {
    if (reduced) return; // con movimiento reducido el personaje es imagen fija
    var src = CLIPS[name];
    if (!src) return;
    if (animaImg) animaImg.hidden = true;
    video.hidden = false;
    if (!video.src || video.src.indexOf(src) === -1) {
      video.src = src;
    }
    video.loop = !!loop;
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay bloqueado: queda el póster */ });
  }

  function showAnima() {
    if (reduced) return;
    video.pause();
    video.hidden = true;
    if (animaImg) animaImg.hidden = false;
  }

  function react(name, holdMs) {
    state = name;
    if (backTimer) { clearTimeout(backTimer); backTimer = null; }
    if (name === "idle") {
      playClip("idle", true);
      setBubble(TEXTOS.idle);
    } else if (name === "piensa") {
      playClip("piensa", true);
      setBubble(TEXTOS.piensa);
    } else if (name === "celebra") {
      playClip("celebra", false);
      setBubble(TEXTOS.celebra);
    } else if (name === "error") {
      showAnima();
      setBubble(TEXTOS.error);
    }
    if (holdMs) {
      backTimer = setTimeout(function () {
        if (!welcome.hidden) react("idle");
      }, holdMs);
    }
  }

  if (reduced) {
    /* Imagen fija del personaje oficial, sin video ni movimiento. */
    video.removeAttribute("autoplay");
    video.pause();
    video.src = "";
    video.poster = "./assets/kelffren-3d.webp";
    video.style.background = "url(./assets/kelffren-3d.webp) center 18%/cover no-repeat #DCEBEA";
  } else {
    react("idle");
    /* Al terminar la celebración (clip sin bucle), volver a reposo si
       el acceso sigue en curso y no hubo error. */
    video.addEventListener("ended", function () {
      if (state === "celebra" && !welcome.hidden) react("idle");
    });
  }

  /* Escribir en los campos → piensa; al parar, reposo. No se intercepta
     nada: el listener es pasivo y no lee valores. */
  form.addEventListener("input", function () {
    if (reduced || welcome.hidden) return;
    if (state === "celebra" || state === "error") return;
    if (state !== "piensa") react("piensa");
    if (typingTimer) clearTimeout(typingTimer);
    typingTimer = setTimeout(function () {
      if (state === "piensa" && !welcome.hidden) react("idle");
    }, 2600);
  });

  /* Envío del formulario (fase de captura, sin preventDefault): el flujo
     real de app.js continúa intacto; aquí solo celebramos mientras resuelve. */
  form.addEventListener("submit", function () {
    if (reduced || welcome.hidden) return;
    react("celebra");
  }, true);

  /* Error de acceso: live.js crea/muestra .login-error dentro del form con
     el texto de #status cuando el intento falla. Observamos ese elemento:
     al hacerse visible con texto, reacción de ánimo; al ocultarse (nuevo
     tecleo o nuevo intento), se limpia el estado de error. */
  var errorSeen = null;
  function checkError() {
    var err = form.querySelector(".login-error");
    if (!err) return;
    var visible = !err.hidden && (err.textContent || "").trim().length > 0;
    if (visible && err !== errorSeen) {
      errorSeen = err;
      if (!reduced && !welcome.hidden) react("error", 3400);
    } else if (!visible && errorSeen) {
      errorSeen = null;
      if (state === "error" && !welcome.hidden) react("idle");
    }
  }
  new MutationObserver(checkError).observe(form, {
    childList: true, subtree: true, attributes: true,
    attributeFilter: ["hidden"], characterData: true
  });

  /* Al entrar (welcome se oculta), parar video y partículas. */
  new MutationObserver(function () {
    if (welcome.hidden) {
      video.pause();
    } else if (!reduced) {
      react("idle");
    }
  }).observe(welcome, { attributes: true, attributeFilter: ["hidden"] });

  /* ---------- Partículas sutiles doradas/turquesa ---------- */
  var canvas = document.getElementById("keloParticlesCanvas");
  if (!canvas || reduced) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  var W = 0, H = 0, dots = [], raf = null;
  var COLORS = ["201,162,75", "14,145,165"]; // dorado KELO / turquesa KELO

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var r = welcome.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(30, Math.max(16, (W * H) / 55000)));
    dots = Array.from({ length: n }, function (_, i) {
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.6 + Math.random() * 2.6,
        vy: -(0.14 + Math.random() * 0.3),
        drift: Math.random() * Math.PI * 2,
        color: COLORS[i % 2],
        alpha: 0.16 + Math.random() * 0.22
      };
    });
  }

  function frame() {
    raf = null;
    if (welcome.hidden || document.hidden) return;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      d.drift += 0.008;
      d.x += Math.sin(d.drift) * 0.22;
      d.y += d.vy;
      if (d.y < -6) { d.y = H + 6; d.x = Math.random() * W; }
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + d.color + "," + d.alpha + ")";
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (!raf && !welcome.hidden && !document.hidden) raf = requestAnimationFrame(frame);
  }

  resize();
  start();
  window.addEventListener("resize", function () { resize(); start(); });
  document.addEventListener("visibilitychange", start);
  new MutationObserver(start).observe(welcome, { attributes: true, attributeFilter: ["hidden"] });
})();
