// KeloLingo · sounds.mjs (v4)
// Efectos de sonido ORIGINALES de KeloLingo, sintetizados con WebAudio.
// 14 efectos, cada uno atado a un evento real de la app (ver main.mjs).
// Regla del fundador: solo sonidos con función pedagógica o de confirmación
// (acierto, error suave, corazón que se pierde, recompensa, cierre).
// NADA de whoosh, golpes ni pitidos estridentes: tonos senoidales suaves,
// volumen bajo (ganancia ≤ 0.08), duración corta, siempre con caída exponencial.

let ctx = null;
function audioCtx(win) {
  try { ctx ??= new (win.AudioContext || win.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  catch { return null; }
}

function playNotes(win, notes, { gain = 0.08, type = 'sine' } = {}) {
  const ac = audioCtx(win); if (!ac) return false;
  let t = ac.currentTime + 0.02;
  for (const [freq, dur] of notes) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + dur + 0.03);
    t += dur * 0.8;
  }
  return true;
}

/** Nombres de los 14 efectos de la v4, en orden de catálogo. */
export const SOUND_NAMES = ['tap', 'select', 'tokenPlace', 'tokenRemove', 'matchOk', 'correct', 'wrong', 'heartLost', 'finish', 'chest', 'levelUp', 'streak', 'gem', 'clickNav'];

/** Fábrica de efectos respetando el mute guardado en el estado. */
export function createSounds(win, { muted = () => false } = {}) {
  const run = fn => { if (!muted() && win) fn(); };
  return {
    tap: () => run(() => playNotes(win, [[880, 0.05]], { gain: 0.02 })),                                   // toque genérico, casi un roce
    select: () => run(() => playNotes(win, [[659.25, 0.07]], { gain: 0.04 })),                             // elegir una opción
    tokenPlace: () => run(() => playNotes(win, [[587.33, 0.06], [880, 0.08]], { gain: 0.045 })),           // palabra colocada en la frase
    tokenRemove: () => run(() => playNotes(win, [[880, 0.06], [587.33, 0.08]], { gain: 0.04 })),            // palabra retirada (descenso amable)
    matchOk: () => run(() => playNotes(win, [[523.25, 0.08], [659.25, 0.12]], { gain: 0.05 })),             // pareja correcta en Empareja
    correct: () => run(() => playNotes(win, [[523.25, 0.12], [659.25, 0.12], [783.99, 0.2]], { gain: 0.07 })), // arpegio do-mi-sol: «bien»
    wrong: () => run(() => playNotes(win, [[233.08, 0.22]], { gain: 0.05 })),                               // un tono bajo y amable
    heartLost: () => run(() => playNotes(win, [[392, 0.14], [311.13, 0.24]], { gain: 0.05 })),               // descenso suave: corazón perdido
    finish: () => run(() => playNotes(win, [[523.25, 0.13], [659.25, 0.13], [783.99, 0.3]], { gain: 0.075 })), // fanfarria suave de cierre
    chest: () => run(() => playNotes(win, [[659.25, 0.11], [880, 0.24]], { gain: 0.07 })),                  // cofre de unidad
    levelUp: () => run(() => playNotes(win, [[523.25, 0.11], [659.25, 0.11], [783.99, 0.11], [1046.5, 0.26]], { gain: 0.07 })), // unidad completa: arpegio de 4 notas
    streak: () => run(() => playNotes(win, [[783.99, 0.09], [1046.5, 0.18]], { gain: 0.05 })),              // combo/racha de aciertos
    gem: () => run(() => playNotes(win, [[1318.5, 0.09], [1567.98, 0.16]], { gain: 0.045 })),               // gemas ganadas/reclamadas: brillo alto y breve
    clickNav: () => run(() => playNotes(win, [[740, 0.05]], { gain: 0.025 })),                              // navegar entre pantallas
  };
}
