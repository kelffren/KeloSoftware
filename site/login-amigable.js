/* KELO Business OS — portada amigable: partículas y personaje que reacciona.
 *
 * Qué hace este archivo (solo presentación, sin sesión):
 *   1. Partículas doradas/turquesa muy sutiles subiendo por el fondo claro
 *      (canvas #keloParticlesCanvas), al estilo de la maqueta aprobada.
 *   2. Máquina de reacciones del personaje Kelffren 3D en ALFA REAL
 *      (pack site/assets/kelffren-alfa/) como capa suelta sobre el crema
 *      de la portada (#keloCharVideo / #keloCharImg + #keloBubble):
 *        - reposo ......... idle-loop (respira y parpadea, en bucle)
 *        - escribiendo .... piensa mientras el usuario teclea (bucle)
 *        - envío válido ... celebra (una vez) + «¡Eso es! Bienvenido a
 *                           tu negocio», SIN bloquear el flujo real: el
 *                           submit sigue su curso en app.js y, si el acceso
 *                           falla, la reacción de error sustituye a la de
 *                           celebración en cuanto el error se hace visible.
 *        - error de acceso  anima (una vez, ya hay clip) +
 *                           burbuja «Casi… inténtalo otra vez»
 *
 * Reproductor alfa (diseño compartido del pack):
 *   - WebM VP9 con alfa (videos/kelffren-<clip>-alfa.webm) SOLO si
 *     canPlayType('video/webm; codecs="vp9"') no es vacío Y no es
 *     iOS/Safari (Safari no renderiza el alfa en <video>: lo pinta con
 *     fondo). Detección Safari/iOS por userAgent.
 *   - En Safari/iOS: <img> con el WebP animado LITE con alfa
 *     (videos-lite/kelffren-<clip>-alfa.webp, 320px/12fps, bucle nativo;
 *     las reacciones de una vez vuelven a idle con temporizador de la
 *     duración del clip). Nunca el WebP máster de videos/ (1,5-3,7 MB).
 *   - Respaldo final: póster lite (videos-lite/...-poster.webp) como
 *     poster= del video, onerror de la imagen y con
 *     prefers-reduced-motion (póster fijo, sin autoplay ni partículas).
 *   - Precarga: SOLO idle al inicio, en el formato de este navegador
 *     (el HTML no lleva src de clip: solo el póster lite, así ningún
 *     navegador baja el formato del otro). piensa/celebra se calientan
 *     bajo demanda al primer foco/toque en el formulario y anima al
 *     enviar (por si hay error); el cambio de clip espera a que el nuevo
 *     esté listo (canplay / onload) para no parpadear a póster, y un
 *     token descarta cambios que ya quedaron viejos.
 *   - La escala de presencia por clip la aplica login-fog.css según
 *     data-clip en .kelo-char-media (idle/piensa/anima 1.07, celebra 1.30).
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

  /* ---------- Detección de formato (pura, testeable en Node) ---------- */
  var BASE = "./assets/kelffren-alfa/";
  var CLIPS = { idle: "idle-loop", piensa: "piensa", celebra: "celebra", anima: "anima" };
  /* Duración de los clips de una vez (96 fotogramas a 24fps = 4s; el lite
     va a 12fps pero dura lo mismo). En WebM manda el evento ended; en
     <img> WebP este temporizador devuelve a idle. */
  var ONCE_MS = 4000;

  function isSafariOrIOS(ua) {
    return /iP(hone|ad|od)/.test(ua) ||
      (/Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR/.test(ua));
  }
  /* canPlay: resultado de canPlayType('video/webm; codecs="vp9"') ("" si no). */
  function detectFormat(ua, canPlay) {
    return (!isSafariOrIOS(ua) && !!canPlay) ? "webm" : "webp";
  }
  function clipUrl(name, format) {
    var file = CLIPS[name];
    return format === "webm"
      ? BASE + "videos/kelffren-" + file + "-alfa.webm"
      : BASE + "videos-lite/kelffren-" + file + "-alfa.webp";
  }
  function posterUrl(name) {
    return BASE + "videos-lite/kelffren-" + CLIPS[name] + "-poster.webp";
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      CLIPS: CLIPS, ONCE_MS: ONCE_MS,
      isSafariOrIOS: isSafariOrIOS, detectFormat: detectFormat,
      clipUrl: clipUrl, posterUrl: posterUrl
    };
  }
  if (typeof document === "undefined") return;

  var welcome = document.getElementById("welcome");
  var media = welcome ? welcome.querySelector(".kelo-char-media") : null;
  var video = document.getElementById("keloCharVideo");
  var img = document.getElementById("keloCharImg");
  var bubble = document.getElementById("keloBubble");
  var form = document.getElementById("login");
  if (!welcome || !media || !video || !img || !form) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var format = reduced ? "poster" : detectFormat(
    navigator.userAgent,
    video.canPlayType ? video.canPlayType('video/webm; codecs="vp9"') : ""
  );

  var TEXTOS = {
    idle: "¡Hola! Soy Kelffren, entra a tu negocio.",
    piensa: "Te escucho… escribe tu usuario y tu clave.",
    error: "Casi… inténtalo otra vez.",
    celebra: "¡Eso es! Bienvenido a tu negocio."
  };

  /* ---------- Calentado bajo demanda (formato de este navegador) ---------- */
  var warmed = {};     // nombre -> true (ya pedido)
  var preloaders = {}; // nombre -> <video> oculto o Image de calentado
  function warm(name) {
    if (reduced || warmed[name]) return;
    warmed[name] = true;
    if (format === "webm") {
      var v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.src = clipUrl(name, format);
      v.style.display = "none";
      document.body.appendChild(v);
      preloaders[name] = v;
    } else {
      var im = new Image();
      im.src = clipUrl(name, format);
      preloaders[name] = im;
    }
  }

  /* ---------- Máquina de reacciones ---------- */
  var state = "idle";       // idle | piensa | celebra | error
  var currentClip = null;   // clip realmente visible (idle|piensa|celebra|anima)
  var appliedOnce = {};     // clips ya mostrados: volver a ellos es de caché, directo
  var swapToken = 0;        // descarta cambios de clip que quedaron viejos
  var backTimer = null;     // regreso automático a idle (clips de una vez, <img>)
  var typingTimer = null;   // tras dejar de teclear, volver a idle

  function setBubble(text) {
    if (bubble && text && bubble.textContent !== text) bubble.textContent = text;
  }

  /* Respaldo final: póster lite fijo en la <img>. */
  function showPoster(name) {
    swapToken++;
    currentClip = name;
    media.dataset.clip = CLIPS[name];
    video.pause();
    video.hidden = true;
    img.hidden = false;
    if (img.src.indexOf(posterUrl(name)) === -1) img.src = posterUrl(name);
    if (name === "celebra" || name === "anima") {
      if (backTimer) clearTimeout(backTimer);
      backTimer = setTimeout(function () {
        if ((state === "celebra" || state === "error") && !welcome.hidden) react("idle");
      }, ONCE_MS);
    }
  }

  /* Aplica el clip ya listo: escala (data-clip), medio y bucle. */
  function applyClip(name, loop) {
    currentClip = name;
    appliedOnce[name] = true;
    media.dataset.clip = CLIPS[name];
    if (backTimer) { clearTimeout(backTimer); backTimer = null; }
    if (format === "webm") {
      img.hidden = true;
      video.hidden = false;
      video.poster = posterUrl(name);
      var src = clipUrl(name, format);
      if (!video.src || video.src.indexOf(src) === -1) video.src = src;
      video.loop = !!loop;
      var p = video.play();
      if (p && p.catch) p.catch(function () { /* autoplay bloqueado: queda el póster */ });
    } else {
      video.pause();
      video.hidden = true;
      img.hidden = false;
      var url = clipUrl(name, format);
      if (!img.src || img.src.indexOf(url) === -1) img.src = url;
      if (!loop) {
        /* WebP animado: bucle nativo en el archivo; a los ONCE_MS se
           vuelve a idle, igual que el ended del WebM. */
        backTimer = setTimeout(function () {
          if (state === "celebra" || state === "error") {
            if (!welcome.hidden) react("idle");
          }
        }, ONCE_MS);
      }
    }
  }

  /* Cambia de clip sin parpadeo: el clip actual sigue visible hasta que
     el nuevo puede reproducirse; si para entonces ya se pidió otro, este
     cambio se descarta (token). La primera carga (idle) va directa: el
     póster lite del HTML cubre la espera en ambos formatos. */
  function showClip(name, loop) {
    if (reduced) { showPoster("idle"); return; }
    var token = ++swapToken;
    if (currentClip === name || appliedOnce[name]) { applyClip(name, loop); return; }
    if (!currentClip && format === "webm") { applyClip(name, loop); return; }
    warm(name);
    var probe = preloaders[name];
    var done = false;
    function ready() {
      if (done || token !== swapToken || welcome.hidden) return;
      done = true;
      applyClip(name, loop);
    }
    function failed() {
      if (done || token !== swapToken) return;
      done = true;
      showPoster(name);
    }
    if (format === "webm") {
      if (probe.readyState >= 3) { ready(); return; }
      probe.addEventListener("canplay", ready);
      probe.addEventListener("error", failed);
    } else {
      if (probe.complete && probe.naturalWidth > 0) { ready(); return; }
      probe.addEventListener("load", ready);
      probe.addEventListener("error", failed);
    }
  }

  function react(name) {
    state = name;
    if (name === "idle") {
      showClip("idle", true);
      setBubble(TEXTOS.idle);
    } else if (name === "piensa") {
      showClip("piensa", true);
      setBubble(TEXTOS.piensa);
    } else if (name === "celebra") {
      showClip("celebra", false);
      setBubble(TEXTOS.celebra);
    } else if (name === "error") {
      showClip("anima", false);
      setBubble(TEXTOS.error);
    }
  }

  /* Si el medio visible falla (red, formato), póster lite y a seguir. */
  video.addEventListener("error", function () {
    if (format === "webm" && currentClip) showPoster(currentClip);
  }, true);
  img.addEventListener("error", function () {
    if (currentClip && img.src.indexOf(posterUrl(currentClip)) === -1) {
      img.src = posterUrl(currentClip);
    }
  });

  if (reduced) {
    /* Imagen fija (póster lite idle), sin video ni movimiento. */
    showPoster("idle");
  } else {
    react("idle");
    /* Al terminar un clip de una vez (WebM sin bucle), volver a reposo si
       el acceso sigue en curso y no hubo error que lo sustituya. */
    video.addEventListener("ended", function () {
      if ((state === "celebra" || state === "error") && !welcome.hidden) react("idle");
    });
    /* Calentado bajo demanda: al primer foco o toque en el formulario se
       piden piensa (teclear) y celebra (enviar) en el formato de este
       navegador; anima se pide al enviar, por si el acceso falla. Nada
       de esto baja másters ni el formato del otro navegador. */
    var warmedForm = false;
    function warmFormClips() {
      if (warmedForm) return;
      warmedForm = true;
      warm("piensa");
      warm("celebra");
    }
    form.addEventListener("focusin", warmFormClips);
    form.addEventListener("pointerdown", warmFormClips);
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
     real de app.js continúa intacto; aquí solo celebramos mientras resuelve
     y calentamos anima por si el acceso falla. */
  form.addEventListener("submit", function () {
    if (reduced || welcome.hidden) return;
    warm("anima");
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

  /* Al entrar (welcome se oculta), parar el personaje; al volver, reposo.
     En <img> WebP se deja el póster fijo para no seguir decodificando. */
  new MutationObserver(function () {
    if (welcome.hidden) {
      swapToken++;
      if (backTimer) { clearTimeout(backTimer); backTimer = null; }
      video.pause();
      if (format === "webp" && currentClip) {
        img.src = posterUrl(currentClip);
        currentClip = null;
      }
      state = "idle";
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
