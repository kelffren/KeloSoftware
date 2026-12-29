// «Ganar Más VIVO» — capa háptica de la lección (primera pasada, 2026-12-27).
// Qué hace: cada toque dentro del reproductor de un día se SIENTE en la mano,
// en el mismo instante, sin archivos ni servicios de pago:
//   · iPhone (iOS 17.4+): Safari no implementa navigator.vibrate, pero tocar un
//     interruptor nativo (input type=checkbox con atributo `switch`) dispara un
//     tick real del Taptic Engine. Mantenemos UN interruptor oculto dentro del
//     reproductor y lo alternamos en cada toque del alumno: un tick por toque.
//   · Android / resto: navigator.vibrate(8) — toque corto y suave. Los patrones
//     de acierto ([18,40,18]) y error (30) ya los emite el reproductor en sus
//     handlers y, al llegar después, sustituyen a este toque (vibrate cancela
//     el patrón anterior): la diferenciación acierto/error queda intacta.
//   · El sonido de toque y el resorte del botón NO se duplican aquí: ya viven
//     en ganar-mas-audio.mjs (wireCourseButtons → sfx press/release) y en
//     ganar-mas-ritmo.css (:active con cubic-bezier de overshoot). Esta capa
//     solo añade lo que faltaba: la háptica en CADA interacción, no solo al
//     acertar o terminar.
// Entrada: installGanarMasVivo(root) — root es el .gm30-player del día.
// Salida: función dispose() que quita el listener y el interruptor.
// Límites: no toca contenido, no toca el dock, respeta prefers-reduced-motion
// (sin vibración si el sistema pide reducir movimiento) y nunca lanza errores:
// todo va envuelto en try/catch porque la lección manda, no la vibración.

const esIOS = () => /iP(hone|ad|od)/.test(globalThis.navigator?.userAgent || '')
  || (globalThis.navigator?.platform === 'MacIntel' && (globalThis.navigator?.maxTouchPoints || 0) > 1);
const reduceMovimiento = () => { try { return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

import { installTapHaptics } from './kelo-haptics.mjs';

export function installGanarMasVivo(root) {
  // Desde kelo-haptics: un solo sistema háptico central (adaptadores RN, Capacitor, Android, iOS Safari).
  return installTapHaptics(root);
  if (!root || root.dataset.vivo === '1') return () => {};
  root.dataset.vivo = '1';
  const doc = root.ownerDocument || globalThis.document;

  /* Interruptor nativo oculto: presente en el DOM y «visible» para iOS
   * (1px, casi transparente, sin interceptar toques) — con display:none el
   * Taptic no responde. */
  let interruptor = null;
  try {
    interruptor = doc.createElement('input');
    interruptor.type = 'checkbox';
    interruptor.setAttribute('switch', ''); // aspecto/interruptor nativo iOS
    interruptor.className = 'gm-vivo-switch';
    interruptor.tabIndex = -1;
    interruptor.setAttribute('aria-hidden', 'true');
    root.append(interruptor);
  } catch { interruptor = null; }

  let alternando = false;
  const tickIPhone = () => {
    if (!interruptor || alternando) return;
    alternando = true;
    try { interruptor.click(); } catch {}
    alternando = false;
  };

  const alTocar = (evento) => {
    if (alternando || reduceMovimiento()) return;
    const control = evento.target?.closest?.('button, summary, [role="button"]');
    if (!control || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
    if (!root.contains(control)) return;
    if (esIOS()) tickIPhone();
    else { try { globalThis.navigator?.vibrate?.(8); } catch {} }
  };

  /* capture=true: el tick sale en el mismo gesto, antes de que el handler de
   * la lección responda (y de que su buzz de acierto/error tome el relevo). */
  root.addEventListener('click', alTocar, true);

  return () => {
    try { root.removeEventListener('click', alTocar, true); } catch {}
    try { interruptor?.remove(); } catch {}
    try { delete root.dataset.vivo; } catch {}
  };
}
