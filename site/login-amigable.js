/* KELO Business OS — portada amigable: partículas y burbuja que reacciona.
 *
 * Qué hace este archivo (solo presentación, sin sesión):
 *   1. Partículas doradas/turquesa muy sutiles subiendo por el fondo claro
 *      (canvas #keloParticlesCanvas), al estilo de la maqueta aprobada.
 *   2. Burbuja de diálogo (#keloBubble) que reacciona al estado:
 *        - reposo ......... «¡Hola! Soy Kelffren, entra a tu negocio.»
 *        - escribiendo .... «Te escucho…» mientras el usuario teclea
 *                           (vuelve a reposo tras 2,6 s sin teclear)
 *        - envío .......... «¡Eso es! Bienvenido a tu negocio.», SIN
 *                           bloquear el flujo real: el submit sigue su
 *                           curso en app.js y, si el acceso falla, el
 *                           texto de error sustituye al de celebración
 *                           en cuanto el error se hace visible.
 *        - error de acceso  «Casi… inténtalo otra vez.»
 *
 * Héroe puente (decisión del fundador 2026-12-10): mientras llega el
 * personaje 3D verdadero con esqueleto/rig, el anfitrión es UN solo
 * video de escena completa en loop fijo (site/assets/login-escena/,
 * src+poster+autoplay en el HTML): no hay reproductor por clips, ni
 * formatos por navegador, ni cambios de video por estado — escribir,
 * enviar o fallar solo cambian el texto de la burbuja. El pack alfa
 * sigue vivo en KeloLingo y los juegos; aquí ya no se referencia.
 * Este script solo gobierna ese video único: pausa cuando #welcome se
 * oculta (sesión iniciada) y reanuda al volver; con
 * prefers-reduced-motion queda pausado mostrando el póster, sin
 * autoplay efectivo; si el video falla, queda el póster y la burbuja y
 * el formulario siguen funcionando igual.
 *
 * Contratos y límites:
 *   - No toca autenticación: no lee ni envía credenciales, no previene el
 *     submit, no modifica #status. El error se detecta observando el mismo
 *     elemento que ya usa la capa viva (.login-error, que live.js rellena
 *     desde #status cuando el botón de envío se libera y #welcome sigue
 *     visible). Si live.js no cargara, la portada funciona igual, sin
 *     reacción de error.
 *   - Todo se detiene cuando #welcome se oculta (sesión iniciada) o la
 *     pestaña pasa a segundo plano.
 */
(function () {
  "use strict";
  if (typeof document === "undefined") return;

  var welcome = document.getElementById("welcome");
  var video = document.getElementById("keloCharVideo");
  var bubble = document.getElementById("keloBubble");
  var form = document.getElementById("login");
  if (!welcome || !video || !form) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var TEXTOS = {
    idle: "¡Hola! Soy Kelffren, entra a tu negocio.",
    piensa: "Te escucho… escribe tu usuario y tu clave.",
    error: "Casi… inténtalo otra vez.",
    celebra: "¡Eso es! Bienvenido a tu negocio."
  };

  /* ---------- Burbuja por estado (el video no cambia) ---------- */
  var state = "idle";       // idle | piensa | celebra | error
  var typingTimer = null;   // tras dejar de teclear, volver a idle

  function setBubble(text) {
    if (bubble && text && bubble.textContent !== text) bubble.textContent = text;
  }

  function react(name) {
    state = name;
    if (TEXTOS[name]) setBubble(TEXTOS[name]);
  }

  /* ---------- Video único de escena en loop ---------- */
  function playVideo() {
    if (reduced || welcome.hidden) return;
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay bloqueado: queda el póster */ });
  }

  /* Si el video falla (red, formato), se deja el póster fijo: ni la
     burbuja ni el formulario dependen del video. */
  video.addEventListener("error", function () {
    video.pause();
    video.removeAttribute("src");
    video.load(); // sin src, el navegador muestra el poster=
  }, true);

  if (reduced) {
    /* Sin autoplay efectivo: pausado con el póster de la escena. */
    video.removeAttribute("autoplay");
    video.autoplay = false;
    video.pause();
  } else {
    playVideo();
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
     real de app.js continúa intacto; aquí solo celebramos en la burbuja
     mientras resuelve. */
  form.addEventListener("submit", function () {
    if (reduced || welcome.hidden) return;
    react("celebra");
  }, true);

  /* Error de acceso: live.js crea/muestra .login-error dentro del form con
     el texto de #status cuando el intento falla. Observamos ese elemento:
     al hacerse visible con texto, burbuja de ánimo; al ocultarse (nuevo
     tecleo o nuevo intento), se limpia el estado de error. */
  var errorSeen = null;
  function checkError() {
    var err = form.querySelector(".login-error");
    if (!err) return;
    var visible = !err.hidden && (err.textContent || "").trim().length > 0;
    if (visible && err !== errorSeen) {
      errorSeen = err;
      if (!reduced && !welcome.hidden) react("error");
    } else if (!visible && errorSeen) {
      errorSeen = null;
      if (state === "error" && !welcome.hidden) react("idle");
    }
  }
  new MutationObserver(checkError).observe(form, {
    childList: true, subtree: true, attributes: true,
    attributeFilter: ["hidden"], characterData: true
  });

  /* Al entrar (welcome se oculta), pausar el video; al volver, reposo y
     reanudar el loop (salvo reduced-motion, que queda en el póster). */
  new MutationObserver(function () {
    if (welcome.hidden) {
      video.pause();
      state = "idle";
    } else if (!reduced) {
      react("idle");
      playVideo();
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
