// Gancho del Sistema de Facturación No Forzoso dentro de Time Rush.
//
// Qué hace: observa la partida real (estado del DOM que ya publica
// game.mjs/pvp.mjs) y, al terminar, reporta al motor de llaves los minutos
// jugados con sus aciertos. Así la barra «🔑 X/Y min» se llena peleando de
// verdad, sin tocar los motores del juego. Al final de la sesión muestra
// una línea con el progreso y enlace a Mis llaves.
//
// Entrada: se carga desde site/academy/time-rush/index.html.
// Salida/efecto: actualiza el estado local `kelo-llaves-v1` (localStorage,
// sin autoridad de servidor; ver docs/KELO-FACTURACION-NO-FORZOSO.md).
// Errores: cualquier fallo aquí se traga en silencio para no romper el juego.
import * as E from './engine.mjs';

const LS = 'kelo-llaves-v1';

try {
  const app = document.getElementById('app');
  const feedback = document.getElementById('feedback');
  let startedAt = null;
  let correct = 0;
  let lastFeedback = '';

  // Cuenta aciertos: game.mjs marca el feedback con clase `ok` al acertar.
  if (feedback) {
    new MutationObserver(() => {
      const txt = feedback.textContent || '';
      if (feedback.classList.contains('ok') && txt && txt !== lastFeedback) correct += 1;
      lastFeedback = txt;
    }).observe(feedback, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  function report() {
    if (!startedAt) return;
    const minutes = (Date.now() - startedAt) / 60000;
    startedAt = null;
    if (minutes < 0.1) return;
    const state = E.deserialize(localStorage.getItem(LS) || '', Date.now());
    const r = E.addQualityMinutes(state, Date.now(), minutes, { correct });
    correct = 0;
    localStorage.setItem(LS, E.serialize(state));
    const p = E.progressInfo(state);
    const end = document.getElementById('end');
    if (!end) return;
    let line = document.getElementById('llavesLine');
    if (!line) {
      line = document.createElement('p');
      line.id = 'llavesLine';
      line.style.cssText = 'margin:12px 0;font-weight:600';
      end.appendChild(line);
    }
    line.innerHTML = r.granted
      ? '🔑 ¡Ganaste una Llave de Bronce! Caduca en 24 h. <a href="../../llaves/">Activarla en Mis llaves</a>'
      : `🔑 ${p.progressMin}/${p.costMin} min para tu próxima llave ganada · <a href="../../llaves/">Mis llaves</a>`;
  }

  if (app) {
    new MutationObserver(() => {
      const st = app.dataset.state;
      if (st === 'play' && !startedAt) { startedAt = Date.now(); correct = 0; lastFeedback = ''; }
      if (st === 'end') report();
      if (st === 'intro') startedAt = null;
    }).observe(app, { attributes: true, attributeFilter: ['data-state'] });
  }

  window.KeloLlavesHook = { report };
} catch { /* el juego manda: el gancho nunca lo rompe */ }
