// KeloLingo · sounds.mjs
// Efectos de sonido ORIGINALES de KeloLingo, sintetizados con WebAudio.
// Regla del fundador: solo sonidos con función pedagógica (confirmar acierto,
// marcar error con suavidad, cerrar la lección). NADA de whoosh, golpes ni
// pitidos estridentes: tonos senoidales suaves, volumen bajo, duración corta.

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

/** Fábrica de efectos respetando el mute guardado en el estado. */
export function createSounds(win, { muted = () => false } = {}) {
  const run = fn => { if (!muted() && win) fn(); };
  return {
    correct: () => run(() => playNotes(win, [[523.25, 0.14], [783.99, 0.2]])),          // do→sol, suave: «bien»
    wrong: () => run(() => playNotes(win, [[233.08, 0.22]], { gain: 0.05 })),          // un tono bajo y amable
    finish: () => run(() => playNotes(win, [[523.25, 0.14], [659.25, 0.14], [783.99, 0.26]])), // acorde de cierre
    chest: () => run(() => playNotes(win, [[659.25, 0.12], [880, 0.22]], { gain: 0.07 })),
    tap: () => run(() => playNotes(win, [[880, 0.05]], { gain: 0.02 })),
  };
}
