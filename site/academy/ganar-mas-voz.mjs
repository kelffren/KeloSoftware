import { courseVoice, stopCourseVoice } from './ganar-mas-audio.mjs?v=cine-w1-1';
// «Inglés para Ganar Más» — KELFFREN TE EXPLICA EN CADA PANTALLA (orden del fundador 2026-12-10:
// «en cada página una breve explicación con voz en español, y en nativo inglés cuando pronuncie
// alguna frase; mi avatar ahí explicando para que el alumno siempre se sienta acompañado, aunque
// pueda silenciar la explicación y solo verla; pero debe estar en voz y texto»).
//
// Qué hace: cola de voz única para las explicaciones de Kelffren. Cada explicación es una lista de
// segmentos [idioma, texto] desde archivos del curso y, si faltan, la voz del dispositivo. El inglés usa
// voz nativa en-US, cambio limpio dentro de la misma explicación. El texto vive siempre en la
// burbuja (con el segmento que suena resaltado); silenciar deja solo el texto y la preferencia se
// guarda entre sesiones. Nunca dos voces encima: una explicación nueva cancela la anterior, y
// cambiar de pantalla cancela la que suene. Política iOS: nada suena antes del primer gesto del
// alumno (unlock()); de ahí fluye pantalla a pantalla. Sin voz en español en el equipo, la
// explicación queda en texto con aviso breve: nunca pantalla rota.
// Entradas: createNarrator({storage, bubble}) — bubble es el elemento donde vive el texto.
// Salidas: {explain, repeat, toggle, cancel, unlock, enabled, unlocked, destroy}.
// Prueba: tests/ganar-mas-cine.test.mjs (cola, idiomas, silencio persistente, sin solapes).

export const EXPLAIN_KEY = 'kelo-ganar-mas-explica-voz';
const UNLOCK_KEY = 'kelo-ganar-mas-voz-unlocked';

/** Normaliza segmentos: acepta 'texto' (español) o ['en'|'es', 'texto'] y un tercer
 *  elemento opcional con el personaje que dice la frase en inglés ('hombre', 'mujer',
 *  'mujer-mayor'): la frase de la escena suena con la voz de quien la dice, no con una
 *  voz genérica. El español es siempre Kelffren (clave 'kelffren', la Voz 1 oficial). */
export function normalizeSegments(segments) {
  return (segments || [])
    .map(s => {
      if (!Array.isArray(s)) return ['es', String(s || '')];
      const seg = [s[0] === 'en' ? 'en' : 'es', String(s[1] || '')];
      if (typeof s[2] === 'string' && s[2]) seg.push(s[2]);
      return seg;
    })
    .filter(([, t]) => t.trim());
}
export const segmentsText = (segments) => normalizeSegments(segments).map(([, t]) => t).join(' ');

export function createNarrator({ storage, bubble, synth } = {}) {
  const ss = synth ?? globalThis.speechSynthesis;
  const useClips = !synth && !!globalThis.window?.Audio;
  const owner = Symbol('explicación');
  const stop = () => { if (useClips) stopCourseVoice(owner); else try { ss?.cancel?.(); } catch {} };
  let enabled = true;
  try { enabled = storage?.getItem(EXPLAIN_KEY) !== 'off'; } catch {}
  let unlocked = false;
  try { unlocked = globalThis.sessionStorage?.getItem(UNLOCK_KEY) === '1'; } catch {}
  let token = 0, last = [], speaking = false, destroyed = false, pendingResolve = null;

  function voices() { try { return ss?.getVoices?.() || []; } catch { return []; } }
  function pickVoice(lang, speaker) {
    const vs = voices();
    if (lang === 'en') {
      // La frase en inglés suena con el género de quien la dice en la escena.
      const names = speaker === 'hombre'
        ? ['aaron', 'david', 'daniel', 'george', 'arthur', 'fred']
        : speaker ? ['samantha', 'zira', 'aria', 'victoria', 'karen', 'moira', 'tessa'] : [];
      const en = vs.filter(v => /^en/i.test(v.lang));
      for (const n of names) { const hit = en.find(v => (v.name || '').toLowerCase().includes(n)); if (hit) return hit; }
      return vs.find(v => /^en[-_]US/i.test(v.lang)) || en[0] || null;
    }
    // El mentor es Kelffren: voz de hombre en español, nunca la primera que dé el sistema.
    const es = vs.filter(v => /^es/i.test(v.lang));
    for (const n of ['jorge', 'pablo', 'diego', 'carlos', 'miguel', 'javier', 'alejandro']) {
      const hit = es.find(v => (v.name || '').toLowerCase().includes(n));
      if (hit) return hit;
    }
    return vs.find(v => /^es[-_](MX|US|419)/i.test(v.lang)) || es[0] || null;
  }
  function paint(segments, activeIdx = -1) {
    if (!bubble) return;
    bubble.replaceChildren();
    segments.forEach(([lang, text], i) => {
      const span = document.createElement('span');
      span.className = 'gm-seg gm-seg--' + lang + (i === activeIdx ? ' speaking' : '');
      span.textContent = (i ? ' ' : '') + text;
      const closing = ' Soy Kelffren: te explico todo antes de preguntarte nada.';
      if (typeof text === 'string' && text.endsWith(closing) && bubble.closest?.('.gm-open-scene')) {
        span.textContent = (i ? ' ' : '') + text.slice(0, -closing.length);
        const extra = document.createElement('span');
        extra.className = 'gm-mentor-extra';
        extra.textContent = closing;
        span.append(extra);
      }
      bubble.append(span);
    });
    bubble.classList.toggle('is-speaking', speaking);
  }
  function speakSegment([lang, text, segSpeaker], myToken) {
    return new Promise(resolve => {
      if (!ss || destroyed || myToken !== token) return resolve(false);
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'en' ? 'en-US' : 'es-MX';
        u.rate = lang === 'en' ? 0.94 : 1.0;
        const v = pickVoice(lang, segSpeaker); if (v) u.voice = v;
        if (lang === 'es') u.pitch = 0.95; else if (segSpeaker === 'hombre') u.pitch = 0.88; else if (segSpeaker === 'mujer-mayor') u.pitch = 0.95;
        let done = false;
        const finish = ok => { if (!done) { done = true; if (pendingResolve === finish) pendingResolve = null; resolve(ok); } };
        pendingResolve = finish;
        u.onend = () => finish(true);
        u.onerror = () => finish(false);
        setTimeout(() => finish(true), Math.max(3500, text.length * 130)); // nunca quedarse colgado
        ss.speak(u);
      } catch { resolve(false); }
    });
  }
  /** Explica en voz+texto. Sin gesto previo o silenciado: solo texto (la burbuja siempre se lee). */
  async function explain(segments, { force = false } = {}) {
    const segs = normalizeSegments(segments);
    last = segs;
    const myToken = ++token;
    stop();
    speaking = false;
    paint(segs);
    if (!segs.length || !enabled || (!unlocked && !force) || (!useClips && !ss)) return false;
    speaking = true; paint(segs);
    for (let i = 0; i < segs.length; i++) {
      if (destroyed || myToken !== token) return false;
      paint(segs, i);
      const [lang, text, segSpeaker] = segs[i];
      if (useClips) {
        const ok = await courseVoice(text, { lang, rate: lang === 'en' ? .94 : 1, owner, automatic: !force, speaker: lang === 'es' ? 'kelffren' : segSpeaker });
        if (!ok) break;
      } else await speakSegment(segs[i], myToken);
    }
    if (myToken === token) { speaking = false; paint(segs); }
    return true;
  }
  return {
    explain,
    /** Solo texto, nunca voz: para montar una pantalla sin autoplay de audio
     * (oleada 2, Misión Maestra, portado a la voz actual con personajes/clips:
     * cancela lo que suene — clip o síntesis — con el stop() propio del módulo
     * y pinta los segmentos en la burbuja). La voz arranca con un gesto del
     * alumno: controles de explicación o toque sobre el acompañante. */
    explainText(segments) {
      const segs = normalizeSegments(segments);
      last = segs; token++; speaking = false; pendingResolve?.(false);
      stop();
      paint(segs);
      return false;
    },
    repeat: () => { unlocked = true; return explain(last, { force: true }); },
    toggle() {
      enabled = !enabled;
      try { storage?.setItem(EXPLAIN_KEY, enabled ? 'on' : 'off'); } catch {}
      if (!enabled) { token++; speaking = false; stop(); pendingResolve?.(false); paint(last); }
      else { unlocked = true; explain(last, { force: true }); }
      return enabled;
    },
    cancel() { token++; speaking = false; stop(); pendingResolve?.(false); if (last.length) paint(last); },
    unlock() {
      if (unlocked) return;
      unlocked = true;
      try { globalThis.sessionStorage?.setItem(UNLOCK_KEY, '1'); } catch {}
      // Calienta la lista de voces (iOS la entrega tarde) sin emitir sonido.
      try { ss?.getVoices?.(); ss?.addEventListener?.('voiceschanged', () => {}, { once: true }); } catch {}
    },
    get enabled() { return enabled; },
    get unlocked() { return unlocked; },
    get speaking() { return speaking; },
    get hasSpanishVoice() { return !!pickVoice('es'); },
    destroy() { destroyed = true; token++; stop(); },
  };
}

/** Controles visibles en cada pantalla: silenciar/escuchar la explicación + repetir.
 *  Es un control DISTINTO del mute de ambiente/escena: este solo apaga la voz de Kelffren. */
export function narratorControls(narrator, { btn, el }) {
  const wrap = el('div', undefined, 'gm-narrator-controls');
  const toggle = btn(undefined, () => { narrator.toggle(); paint(); }, 'gm-narrator-btn gm-narrator-toggle');
  const repeat = btn(undefined, () => narrator.repeat(), 'gm-narrator-btn gm-narrator-repeat');
  repeat.append(el('span', '↻ Repetir explicación'));
  function paint() {
    toggle.replaceChildren(el('span', narrator.enabled ? '🔊 Silenciar explicación' : '🔇 Escuchar explicación'));
    toggle.setAttribute('aria-pressed', String(!narrator.enabled));
  }
  paint();
  wrap.append(toggle, repeat);
  return { wrap, paint };
}
