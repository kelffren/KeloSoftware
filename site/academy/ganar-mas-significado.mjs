import { hapticFromLegacy, haptic as hapticsCentral } from './kelo-haptics.mjs';
// «Inglés para Ganar Más» — SIGNIFICADO, META A 30 DÍAS, SIMULADOR SEMANAL Y EMERGENCIA LABORAL.
// Capa ligera, 100% cliente (localStorage), layout abierto sin tarjetas ni cajas.
// Reutiliza los 7 oficios de ganar-mas-oficios.mjs y no duplica mecánicas de retención.
import { el, button as btn } from './ui.mjs';
import { OFICIOS, OFICIO_DAYS, readOficio, writeOficio, oficioById } from './ganar-mas-oficios.mjs';
import { readPlan, writePlan } from './ganar-mas-days.mjs';
import { ROUTINE_ANCHORS, setRoutineAnchor } from './ganar-mas-habito.mjs';

export const META_KEY = 'kelo-ganar-mas-meta-v1';
export const SIM_KEY = 'kelo-ganar-mas-sim-v1';

export const GOALS = Object.freeze([
  {
    id: 'ganar_mas',
    emoji: '💰',
    label: 'Ganar más dinero',
    sub: 'Subir de puesto, mejores horas o mejor pago',
    headline: 'hablar inglés para ganar más',
    progressNoun: 'tu meta de ganar más',
  },
  {
    id: 'entrevista',
    emoji: '🎯',
    label: 'Pasar una entrevista',
    sub: 'Conseguir un mejor trabajo en EE. UU.',
    headline: 'hacer tu entrevista en inglés',
    progressNoun: 'tu entrevista',
  },
  {
    id: 'jefe',
    emoji: '🤝',
    label: 'Hablar con el jefe sin miedo',
    sub: 'Entender tareas, pago, horario y pedir aumento',
    headline: 'hablar con tu jefe sin miedo',
    progressNoun: 'hablar con tu jefe con seguridad',
  },
  {
    id: 'familia',
    emoji: '👨‍👩‍👧',
    label: 'Tus hijos y la escuela',
    sub: 'Hablar con maestros, doctores y el día a día',
    headline: 'defender a tu familia en inglés',
    progressNoun: 'hablar sin miedo en la escuela y el doctor',
  },
  {
    id: 'independencia',
    emoji: '🗽',
    label: 'Independencia total',
    sub: 'No depender de nadie para llamadas, renta o trámites',
    headline: 'resolver tu vida en EE. UU. sin traductor',
    progressNoun: 'tu independencia en inglés',
  },
]);

export function goalById(id) {
  return GOALS.find(g => g.id === id) || null;
}

export function addDaysIso(fromDate = new Date(), days = 30) {
  const d = new Date(fromDate.getTime());
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function formatTargetDate(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const [y, m, d] = parts;
  return d + ' ' + (MONTHS_ES[m - 1] || '') + ' ' + y;
}

export function readMeta(storage) {
  try {
    const raw = storage?.getItem?.(META_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return null;
    const goal = goalById(obj.goalId);
    if (!goal) return null;
    return {
      goalId: goal.id,
      oficioId: obj.oficioId || readOficio(storage) || 'otro',
      startedAt: obj.startedAt || new Date().toISOString().slice(0, 10),
      targetDateIso: obj.targetDateIso || addDaysIso(new Date(), 30),
    };
  } catch {
    return null;
  }
}

export function writeMeta(storage, { goalId, oficioId, startedAt, targetDateIso } = {}) {
  const goal = goalById(goalId) || GOALS[0];
  const oficio = oficioById(oficioId)?.id || readOficio(storage) || 'otro';
  const prev = readMeta(storage);
  const next = {
    goalId: goal.id,
    oficioId: oficio,
    startedAt: startedAt || prev?.startedAt || new Date().toISOString().slice(0, 10),
    targetDateIso: targetDateIso || prev?.targetDateIso || addDaysIso(new Date(), 30),
  };
  // La meta diaria de Valor (lecciones 1–3) vive en la misma clave: se conserva al guardar la meta a 30 días.
  try {
    const raw = JSON.parse(storage?.getItem?.(META_KEY) || 'null');
    if (raw && typeof raw === 'object' && [1, 2, 3].includes(raw.goal)) {
      next.goal = raw.goal;
      next.done = Math.max(0, Number(raw.done) || 0);
      if (typeof raw.date === 'string') next.date = raw.date;
    }
  } catch {}
  try {
    storage?.setItem?.(META_KEY, JSON.stringify(next));
  } catch {}
  writeOficio(storage, oficio);
  return next;
}

export function computeGoalProgress(doneCount, totalDays = 30) {
  const safe = Math.max(0, Math.min(totalDays, Number(doneCount) || 0));
  return Math.round((safe / totalDays) * 100);
}

/**
 * Contenido desplegable de cada meta: inglés laboral real con traducción.
 * Cada línea lleva 🔊 y usa la voz del curso (courseVoice) si quien abre la pantalla la pasa.
 */
export const GOAL_PREVIEWS = Object.freeze({
  ganar_mas: {
    lead: 'Así pedirías un aumento:',
    lines: [
      ['I would like to talk about a raise. I have taken on more responsibilities.', 'Me gustaría hablar sobre un aumento. He asumido más responsabilidades.'],
    ],
  },
  entrevista: {
    lead: 'Dos preguntas típicas de entrevista:',
    lines: [
      ['Tell me about yourself.', 'Háblame de ti.'],
      ['Why do you want to work here?', '¿Por qué quieres trabajar aquí?'],
    ],
  },
  jefe: {
    lead: 'Para pedir que repita o hablar de tus horas:',
    lines: [
      ['Could you repeat that, please?', '¿Podría repetir eso, por favor?'],
      ['What time does my shift start tomorrow?', '¿A qué hora empieza mi turno mañana?'],
    ],
  },
  familia: {
    lead: 'Para hablar con la maestra:',
    lines: [
      ["Hi, I am Maria's mother. How is she doing in class?", 'Hola, soy la mamá de María. ¿Cómo le va en clase?'],
    ],
  },
  independencia: {
    lead: 'Para llamar al landlord o a una oficina:',
    lines: [
      ['Hi, this is Ana from apartment 3B. The heater in my apartment is not working.', 'Hola, soy Ana del apartamento 3B. La calefacción de mi apartamento no funciona.'],
    ],
  },
});

/** 3 frases del oficio, tomadas de ganar-mas-oficios.mjs (días 1, 3 y 6 de la semana 1). */
export function oficioPreviewPhrases(oficioId) {
  const days = OFICIO_DAYS[oficioId] || OFICIO_DAYS.otro || {};
  return [1, 3, 6].map(n => days[n]?.phrase).filter(p => Array.isArray(p) && p[0]).map(p => [p[0], p[1] || '']);
}

const reducedMotion = () => {
  try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

function haptic(ms = 10) { hapticFromLegacy(ms); } // sistema central kelo-haptics

const SPEAKER_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" fill="currentColor"/><path d="M15.2 8.6a4.6 4.6 0 0 1 0 6.8M17.6 6.2a8 8 0 0 1 0 11.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';

function speakLine(text, onSpeak) {
  if (onSpeak) { try { onSpeak(text, 0.95); return; } catch {} }
  try {
    import('./ganar-mas-audio.mjs').then(m => m.courseVoice?.(text, { rate: 0.95 })).catch(() => {
      try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; speechSynthesis.speak(u); } catch {}
    });
  } catch {}
}

function phraseLine(en, es, onSpeak) {
  const row = el('div', undefined, 'gms-ob-line');
  const txt = el('div', undefined, 'gms-ob-line-txt');
  txt.append(el('strong', en, 'gms-ob-en'), el('span', es, 'gms-ob-es'));
  const play = btn(undefined, (ev) => {
    ev?.stopPropagation?.();
    haptic(8);
    play.classList.remove('is-playing'); void play.offsetWidth; play.classList.add('is-playing');
    speakLine(en, onSpeak);
  }, 'gms-ob-speak');
  play.setAttribute('aria-label', 'Escuchar: ' + en);
  play.innerHTML = SPEAKER_SVG;
  row.append(txt, play);
  return row;
}

/** Despliega/recoge con altura + opacidad + ligero escalado (Web Animations). Sin animación si reduced-motion. */
function setExpanded(panel, open, trigger) {
  trigger?.setAttribute('aria-expanded', open ? 'true' : 'false');
  panel._anim?.cancel?.();
  const rm = reducedMotion() || typeof panel.animate !== 'function';
  if (open) {
    panel.hidden = false;
    if (rm) return;
    const h = panel.scrollHeight;
    panel._anim = panel.animate(
      [
        { height: '0px', opacity: 0, transform: 'scale(.96) translateY(-6px)' },
        { height: h + 'px', opacity: 1, transform: 'scale(1) translateY(0)' },
      ],
      { duration: 340, easing: 'cubic-bezier(.2,.9,.25,1.12)' }
    );
    panel._anim.onfinish = () => { panel._anim = null; };
  } else {
    if (panel.hidden) return;
    if (rm) { panel.hidden = true; return; }
    const h = panel.scrollHeight;
    panel._anim = panel.animate(
      [
        { height: h + 'px', opacity: 1, transform: 'scale(1)' },
        { height: '0px', opacity: 0, transform: 'scale(.97) translateY(-4px)' },
      ],
      { duration: 220, easing: 'cubic-bezier(.4,0,.6,1)' }
    );
    panel._anim.onfinish = () => { panel.hidden = true; panel._anim = null; };
  }
}

/**
 * Onboarding conversacional «Tu meta en 30 días»: una conversación con Kelffren, el mentor.
 * Una pregunta a la vez; Kelffren «escribe…» y sus mensajes entran como burbujas; las respuestas
 * son botones 3D abajo y, al tocarlas, pasan a ser burbuja del alumno a la derecha.
 * Pasos: nombre → meta → oficio → tiempo al día → momento del día → cierre con sello y CONTINUAR (día 1).
 * Guarda en las claves existentes: meta/oficio, perfil (nombre) del plan, meta diaria y ancla de rutina.
 * Reduced-motion: sin indicador de escritura ni animaciones; los mensajes aparecen directamente.
 */
// Hápticos: sistema central kelo-haptics (Android vibrate, iOS Safari, adaptadores nativos).
function buzz(kind = 'tap') {
  try { hapticsCentral(kind); } catch {}
}

const CHAT_TIMES = Object.freeze([
  { min: 5, lessons: 1, emoji: '⏱️', label: '5 min' },
  { min: 10, lessons: 2, emoji: '⏳', label: '10 min' },
  { min: 15, lessons: 3, emoji: '🔥', label: '15 min' },
]);

const SEAL_SVG = '<svg viewBox="0 0 120 120" width="112" height="112" aria-hidden="true" focusable="false"><defs><linearGradient id="gmcGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a1"/><stop offset=".5" stop-color="#e0b13a"/><stop offset="1" stop-color="#b8860b"/></linearGradient></defs><circle cx="60" cy="60" r="54" fill="url(#gmcGold)"/><circle cx="60" cy="60" r="45" fill="none" stroke="#fff6d6" stroke-width="2.5" stroke-dasharray="3 4"/><path d="M38 61l15 15 30-32" fill="none" stroke="#1b2a4a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function readProfileName(storage) {
  try { return readPlan(storage)?.profile?.name?.trim() || ''; } catch { return ''; }
}
function writeProfileName(storage, name) {
  try {
    const plan = readPlan(storage);
    const profile = { ...(plan.profile || {}), name };
    writePlan(storage, { ...plan, profile });
  } catch {}
}
/** Meta diaria de Valor: 5/10/15 min ↔ 1/2/3 lecciones, en la misma clave que la meta a 30 días. */
function writeDailyLessons(storage, lessons) {
  try {
    const raw = JSON.parse(storage?.getItem?.(META_KEY) || 'null');
    const obj = raw && typeof raw === 'object' ? raw : {};
    obj.goal = [1, 2, 3].includes(lessons) ? lessons : 1;
    obj.done = Math.max(0, Number(obj.done) || 0);
    obj.date = new Date().toDateString();
    storage?.setItem?.(META_KEY, JSON.stringify(obj));
  } catch {}
}
function cleanName(v) {
  return String(v || '').replace(/\s+/g, ' ').trim().slice(0, 24);
}

export function openSignificadoOnboarding(page, storage, onSaved, { canClose = false, onSpeak, onStartDay } = {}) {
  page.querySelector('.gms-onboard')?.remove();
  const existing = readMeta(storage);
  const targetIso = existing?.targetDateIso || addDaysIso(new Date(), 30);
  const rm = reducedMotion();
  const state = {
    name: readProfileName(storage),
    goalId: existing?.goalId || '',
    oficioId: existing?.oficioId || '',
    minutes: 0,
    anchor: '',
  };
  let alive = true;
  const timers = new Set();
  const wait = (ms) => new Promise(res => { const t = setTimeout(() => { timers.delete(t); res(); }, rm ? 0 : ms); timers.add(t); });

  const sheet = el('div', undefined, 'gms-onboard gms-ob-screen gmc-chat');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', 'Tu meta en 30 días: conversación con Kelffren');

  // Barra superior: progreso + salir
  const top = el('div', undefined, 'gmc-top');
  const track = el('div', undefined, 'gmc-progress');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', '6');
  const fill = el('span', undefined, 'gmc-progress-fill');
  track.append(fill);
  const setProgress = (n) => {
    fill.style.width = Math.round((n / 6) * 100) + '%';
    track.setAttribute('aria-valuenow', String(n));
    track.setAttribute('aria-label', 'Paso ' + Math.min(n + 1, 6) + ' de 6');
  };
  setProgress(0);
  const exit = btn('×', () => {
    buzz('tap');
    if (!canClose && !readMeta(storage)) {
      const saved = writeMeta(storage, { goalId: 'ganar_mas', oficioId: readOficio(storage) || 'otro', targetDateIso: targetIso });
      close();
      onSaved?.(saved);
      return;
    }
    close();
  }, 'gmc-exit');
  exit.setAttribute('aria-label', canClose ? 'Cerrar' : 'Elegir después');
  top.append(track, exit);

  const log = el('div', undefined, 'gmc-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  log.setAttribute('aria-relevant', 'additions');
  const dock = el('div', undefined, 'gmc-dock');
  sheet.append(top, log, dock);
  page.append(sheet);

  const scrollEnd = () => { try { log.scrollTop = log.scrollHeight; } catch {} };
  const anim = (node, frames, opts) => { if (!rm && typeof node.animate === 'function') node.animate(frames, opts); };

  // Mascota 3D de Kelffren: cuerpo entero en el saludo y busto en los demás mensajes.
  // La foto circular queda como respaldo si el módulo falla.
  const mascotas = [];
  let mascotaMod = null;
  let hablaPendiente = null;
  let heroeCreado = false;
  function montarAvatar(h) {
    if (!mascotaMod || h.__kfm) return;
    const heroe = h.classList.contains('gmc-av--hero');
    try {
      mascotaMod.ponerKelffren(h, { tamano: heroe ? 'full' : 'bust', estado: heroe ? 'wave' : 'idle', eager: true, etiqueta: heroe ? 'Kelffren, tu mentor' : '' });
    } catch {}
  }
  import('./kelffren-mascota.mjs?v=mascota-4b').then((m) => {
    if (!alive) return;
    mascotaMod = m;
    mascotas.forEach((h) => { if (h.isConnected && !h.__kfm) montarAvatar(h); });
    if (hablaPendiente && hablaPendiente.host.isConnected) mascotaHabla(hablaPendiente.host, hablaPendiente.texto);
  }).catch(() => {});
  function avatar(heroe = false) {
    const host = el('span', undefined, 'gmc-av gmc-av-3d' + (heroe ? ' gmc-av--hero' : ''));
    const img = el('img');
    img.src = './assets/ganar-mas-espacio/kelffren-avatar.webp';
    img.alt = '';
    img.width = 40; img.height = 40;
    host.append(img);
    mascotas.push(host);
    montarAvatar(host);
    return host;
  }
  function mascotaHabla(host, texto) {
    const inst = host && host.__kfm;
    if (!inst) { if (host) hablaPendiente = { host, texto }; return; }
    hablaPendiente = null;
    mascotas.forEach((h) => {
      if (h.__kfm) {
        clearTimeout(h.__kfmSaludo);
        h.__seguirCancel?.();
        if (h !== host) { try { h.__kfm.detenerClip(); h.__kfm.pararHablar(); h.__kfm.estado('idle'); } catch {} }
      }
    });
    const len = typeof texto === 'string' ? texto.length : (texto?.textContent || '').length;
    const dur = Math.max(1400, Math.min(6000, len * 55));
    const hablar = () => { try { if (alive && host.isConnected) inst.hablar(dur, { interrumpirClip: true }); } catch {} };
    if (host.classList.contains('gmc-av--hero') && !host.__kfmSaludoHecho && !rm) {
      host.__kfmSaludoHecho = true;
      try {
        const clip = inst.clip('wave', { desde: 1.1 });
        let hecho = false;
        const seguir = () => {
          if (hecho) return;
          hecho = true;
          clearTimeout(host.__kfmSaludo);
          if (host.__kfmCancelado) return;
          hablar();
        };
        host.__kfmSaludo = setTimeout(seguir, 1800);
        const token = host.__kfmSaludo;
        host.__seguirCancel = () => { hecho = true; clearTimeout(token); };
        clip.then((ok) => { if (!ok) seguir(); });
      } catch { hablar(); }
    } else hablar();
  }
  function mentorRow(content, cls = '') {
    const heroe = !heroeCreado;
    heroeCreado = true;
    const row = el('div', undefined, 'gmc-row gmc-row-mentor ' + cls + (heroe ? ' gmc-row--hero' : ''));
    const bubble = el('div', undefined, 'gmc-bubble gmc-bubble-mentor');
    if (typeof content === 'string') bubble.textContent = content; else bubble.append(content);
    const av = avatar(heroe);
    row.append(av, bubble);
    row.__av = av;
    log.append(row);
    anim(row, [{ opacity: 0, transform: 'translateY(10px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1.25)' });
    scrollEnd();
    return bubble;
  }
  function userBubble(text, emoji) {
    // Al responder, el saludo pasa a ser una fila normal para dejar espacio a la conversación.
    const heroRow = log.querySelector('.gmc-row--hero');
    if (heroRow) {
      const h = heroRow.__av;
      try {
        const antes = h.getBoundingClientRect();
        h.__seguirCancel?.();
        h.__kfm?.destruir();
        delete h.__kfm;
        h.classList.remove('gmc-av--hero');
        heroRow.classList.remove('gmc-row--hero');
        montarAvatar(h);
        if (!rm && typeof h.animate === 'function') {
          const despues = h.getBoundingClientRect();
          if (antes.height && despues.height) {
            const dx = (antes.left + antes.width / 2) - (despues.left + despues.width / 2);
            const dy = (antes.top + antes.height / 2) - (despues.top + despues.height / 2);
            h.animate([
              { transformOrigin: 'center center', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + Math.min(antes.height / despues.height, 3) + ')', opacity: .4 },
              { transformOrigin: 'center center', transform: 'none', opacity: 1 }
            ], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
          }
        }
      } catch {}
    }
    const row = el('div', undefined, 'gmc-row gmc-row-user');
    const bubble = el('div', (emoji ? emoji + ' ' : '') + text, 'gmc-bubble gmc-bubble-user');
    row.append(bubble);
    log.append(row);
    anim(row, [{ opacity: 0, transform: 'translateX(18px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.3,1.25)' });
    scrollEnd();
  }
  async function mentorSay(content, cls) {
    if (!alive) return null;
    if (!rm) {
      const t = el('div', undefined, 'gmc-typing');
      t.setAttribute('aria-hidden', 'true');
      t.append(el('i'), el('i'), el('i'));
      const row = el('div', undefined, 'gmc-row gmc-row-mentor gmc-row-typing');
      row.append(avatar(), t);
      log.append(row);
      scrollEnd();
      await wait(650 + Math.round(Math.random() * 250));
      row.remove();
      if (!alive) return null;
    }
    const bubble = mentorRow(content, cls);
    if (bubble) mascotaHabla(bubble.parentElement?.__av, typeof content === 'string' ? content : bubble.textContent);
    return bubble;
  }

  function chatPhrase(en, es) {
    const line = phraseLine(en, es, onSpeak);
    line.classList.add('gmc-line');
    return line;
  }

  function clearDock() { dock.replaceChildren(); }
  function showDock(nodes, { focus = true } = {}) {
    clearDock();
    const grid = el('div', undefined, 'gmc-answers');
    grid.setAttribute('role', 'group');
    nodes.forEach((n, i) => {
      grid.append(n);
      anim(n, [{ opacity: 0, transform: 'translateY(16px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: i * 55, easing: 'cubic-bezier(.2,.9,.3,1.28)', fill: 'backwards' });
    });
    dock.append(grid);
    anim(dock, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    scrollEnd();
    if (focus) {
      const first = dock.querySelector('input, button');
      try { first?.focus({ preventScroll: true }); } catch {}
    }
  }
  function answerBtn(emoji, label, onPick, cls = '') {
    const b = btn(undefined, () => {
      if (b.disabled) return;
      buzz('tap');
      b.classList.add('is-picked');
      dock.querySelectorAll('button').forEach(x => { x.disabled = true; });
      onPick(b);
    }, 'gmc-answer ' + cls);
    if (emoji) b.append(el('span', emoji, 'gmc-answer-ico'));
    b.append(el('span', label, 'gmc-answer-lbl'));
    return b;
  }

  function close() {
    mascotas.forEach((h) => { try { h.__seguirCancel?.(); h.__kfm?.destruir(); } catch {} });
    alive = false;
    timers.forEach(t => clearTimeout(t));
    timers.clear();
    sheet.remove();
  }

  const who = () => state.name ? ', ' + state.name : '';

  // ——— Paso 1: nombre ———
  async function stepName() {
    setProgress(0);
    await mentorSay('¡Hola! Soy Kelffren. Yo también llegué sin inglés. ¿Cómo te llamas?');
    if (!alive) return;
    const form = el('form', undefined, 'gmc-name');
    const input = el('input', undefined, 'gmc-input');
    input.type = 'text';
    input.placeholder = 'Tu nombre';
    input.autocomplete = 'given-name';
    input.maxLength = 24;
    input.enterKeyHint = 'send';
    input.setAttribute('aria-label', 'Tu nombre');
    if (state.name) input.value = state.name;
    const send = btn('SEGUIR', undefined, 'gmc-answer gmc-send');
    send.type = 'submit';
    const rowTop = el('div', undefined, 'gmc-name-row');
    rowTop.append(input, send);
    const skip = btn('Prefiero no decir', () => { buzz('tap'); pickName(''); }, 'gmc-answer gmc-answer-soft gmc-skip');
    form.append(rowTop, skip);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const n = cleanName(input.value);
      if (!n) { try { input.focus({ preventScroll: true }); } catch {} return; }
      buzz('tap');
      pickName(n);
    });
    clearDock();
    dock.append(form);
    anim(form, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1.28)' });
    try { input.focus({ preventScroll: true }); } catch {}
  }
  async function pickName(n) {
    state.name = n;
    if (n) writeProfileName(storage, n);
    clearDock();
    userBubble(n || 'Prefiero no decir');
    await mentorSay(n ? '¡Mucho gusto, ' + n + '! Vamos a lograrlo juntos.' : '¡Está bien! Te acompaño paso a paso.');
    stepGoal();
  }

  // ——— Paso 2: meta ———
  async function stepGoal() {
    if (!alive) return;
    setProgress(1);
    await mentorSay('¿Para qué quieres el inglés' + who() + '?');
    if (!alive) return;
    showDock(GOALS.map(g => answerBtn(g.emoji, g.label, () => pickGoal(g), 'gmc-answer-wide')));
    dock.querySelector('.gmc-answers')?.classList.add('gmc-answers-col');
  }
  async function pickGoal(g) {
    state.goalId = g.id;
    clearDock();
    userBubble(g.label, g.emoji);
    const pv = GOAL_PREVIEWS[g.id];
    const box = el('div', undefined, 'gmc-react');
    box.append(el('p', '¡Buena elección! ' + (pv?.lead || ''), 'gmc-react-lead'));
    for (const [en, es] of pv?.lines || []) box.append(chatPhrase(en, es));
    await mentorSay(box, 'gmc-has-lines');
    stepOficio();
  }

  // ——— Paso 3: oficio ———
  async function stepOficio() {
    if (!alive) return;
    setProgress(2);
    await mentorSay('¿En qué trabajas?');
    if (!alive) return;
    showDock(OFICIOS.map(o => answerBtn(o.emoji, o.label, () => pickOficio(o))));
    dock.querySelector('.gmc-answers')?.classList.add('gmc-answers-grid');
  }
  async function pickOficio(o) {
    state.oficioId = o.id;
    clearDock();
    userBubble(o.label, o.emoji);
    const box = el('div', undefined, 'gmc-react');
    box.append(el('p', '¡Perfecto! En ' + (o.short || o.label).toLowerCase() + ' te servirá esta frase:', 'gmc-react-lead'));
    const ph = oficioPreviewPhrases(o.id)[0];
    if (ph) box.append(chatPhrase(ph[0], ph[1]));
    await mentorSay(box, 'gmc-has-lines');
    stepTime();
  }

  // ——— Paso 4: tiempo al día (meta diaria de Valor) ———
  async function stepTime() {
    if (!alive) return;
    setProgress(3);
    await mentorSay('¿Cuánto tiempo al día tienes?');
    if (!alive) return;
    showDock(CHAT_TIMES.map(t => answerBtn(t.emoji, t.label, () => pickTime(t))));
    dock.querySelector('.gmc-answers')?.classList.add('gmc-answers-row');
  }
  async function pickTime(t) {
    state.minutes = t.min;
    state.lessons = t.lessons;
    clearDock();
    userBubble(t.label + ' al día', t.emoji);
    await mentorSay(t.min === 5 ? 'Con 5 minutos al día ya avanzas. Poco a poco se llega lejos.' : '¡Genial! Con ' + t.min + ' minutos al día vas a notar el cambio muy pronto.');
    stepAnchor();
  }

  // ——— Paso 5: momento del día (ancla de hábito de Valor) ———
  async function stepAnchor() {
    if (!alive) return;
    setProgress(4);
    await mentorSay('¿A qué hora te queda mejor?');
    if (!alive) return;
    showDock(ROUTINE_ANCHORS.map(a => answerBtn(a.icon, a.label, () => pickAnchor(a), 'gmc-answer-wide')));
    dock.querySelector('.gmc-answers')?.classList.add('gmc-answers-col');
  }
  async function pickAnchor(a) {
    state.anchor = a.id;
    clearDock();
    userBubble(a.label, a.icon);
    await mentorSay('¡Trato hecho! ' + a.cue + ' será tu momento de inglés.');
    finish();
  }

  // ——— Paso 6: cierre ———
  async function finish() {
    if (!alive) return;
    setProgress(5);
    const saved = writeMeta(storage, { goalId: state.goalId || 'ganar_mas', oficioId: state.oficioId || readOficio(storage) || 'otro', targetDateIso: targetIso });
    if (state.lessons) writeDailyLessons(storage, state.lessons);
    if (state.anchor) { try { setRoutineAnchor(storage, state.anchor); } catch {} }
    const g = goalById(saved.goalId) || GOALS[0];
    const o = oficioById(saved.oficioId);
    const summary = 'Listo' + who() + '. Tu meta: ' + g.headline + (o ? ' (' + o.short + ')' : '') + ' para el ' + formatTargetDate(saved.targetDateIso) + '. ¡Vamos con tu primera frase!';
    await mentorSay(summary);
    if (!alive) return;
    setProgress(6);

    const cele = el('div', undefined, 'gmc-cele');
    cele.setAttribute('role', 'img');
    cele.setAttribute('aria-label', 'Sello dorado: Aprobado');
    const seal = el('div', undefined, 'gmc-seal');
    seal.innerHTML = SEAL_SVG;
    cele.append(seal, el('p', 'Aprobado', 'gmc-seal-title'));
    log.append(cele);
    anim(seal, [{ opacity: 0, transform: 'scale(.2) rotate(-25deg)' }, { opacity: 1, transform: 'scale(1.12) rotate(4deg)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
    if (!rm) {
      for (let i = 0; i < 18; i++) {
        const c = el('i', undefined, 'gmc-confetti' + (i % 3 === 0 ? ' is-blue' : ''));
        const ang = (Math.PI * 2 * i) / 18;
        c.style.left = '50%'; c.style.top = '40%';
        cele.append(c);
        c.animate?.([{ opacity: 1, transform: 'translate(0,0) rotate(0)' }, { opacity: 0, transform: 'translate(' + Math.cos(ang) * 130 + 'px,' + (Math.sin(ang) * 90 + 40) + 'px) rotate(' + (i * 40) + 'deg)' }], { duration: 1100, delay: 250, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
      }
    }
    scrollEnd();
    buzz('dia');

    const go = btn('CONTINUAR', () => {
      buzz('tap');
      close();
      onSaved?.(saved);
      let opened = false;
      if (typeof onStartDay === 'function') { try { onStartDay(1); opened = true; } catch {} }
      if (!opened) {
        const node = [...document.querySelectorAll('.gmj-node, .path-node, [aria-label^="Día 1"]')].find(n => /^Día 1\b/.test(n.getAttribute('aria-label') || ''));
        if (node) node.click();
      }
    }, 'gmc-answer gmc-continue');
    clearDock();
    dock.append(go);
    anim(go, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 300, easing: 'cubic-bezier(.2,.9,.3,1.28)', fill: 'backwards' });
    try { go.focus({ preventScroll: true }); } catch {}
    // El dock cambió de alto: vuelve a bajar el chat para que el sello y «Aprobado» queden visibles.
    scrollEnd();
    try { requestAnimationFrame(() => { scrollEnd(); requestAnimationFrame(scrollEnd); }); } catch {}
    setTimeout(scrollEnd, 450);
  }

  stepName();
}

/**
 * Banda abierta (sin caja ni tarjeta) que mantiene visible la meta a 30 días
 * y el porcentaje de avance en el Home y en el Mapa.
 */
export function renderMetaStrip({ storage, doneCount = 0, onEdit, compact = false }) {
  const wrap = el('section', undefined, 'gms-meta-strip' + (compact ? ' is-compact' : ''));
  wrap.setAttribute('aria-label', 'Tu meta de 30 días');

  const paint = () => {
    wrap.replaceChildren();
    const meta = readMeta(storage);
    const pct = computeGoalProgress(doneCount, 30);

    if (!meta) {
      const row = el('div', undefined, 'gms-meta-top');
      row.append(
        el('p', 'Define tu meta a 30 días para adaptar tu ruta y tu simulador.', 'gms-meta-line'),
        btn('Definir meta', () => onEdit?.(paint), 'gms-meta-edit')
      );
      wrap.append(row);
      return;
    }

    const goal = goalById(meta.goalId) || GOALS[0];
    const oficio = oficioById(meta.oficioId) || oficioById(readOficio(storage));

    const top = el('div', undefined, 'gms-meta-top');
    const title = el('p', undefined, 'gms-meta-line');
    title.append(
      el('span', goal.emoji + ' ', 'gms-meta-ico'),
      el('strong', 'Tu meta: '),
      document.createTextNode(goal.headline)
    );
    const edit = btn('Cambiar', () => onEdit?.(paint), 'gms-meta-edit');
    top.append(title, edit);

    const sub = el('p', undefined, 'gms-meta-sub');
    const dateTxt = formatTargetDate(meta.targetDateIso);
    const oficioTxt = oficio ? oficio.short + ' · ' : '';
    sub.textContent = oficioTxt + 'Objetivo: ' + dateTxt + ' · Estás al ' + pct + '% de ' + goal.progressNoun;

    const track = el('div', undefined, 'gms-meta-track');
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', 'Avance hacia tu meta: ' + pct + '%');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(pct));
    const fill = el('span', undefined, 'gms-meta-fill');
    fill.style.width = Math.max(pct, 4) + '%';
    track.append(fill);

    wrap.append(top, sub, track);
  };

  paint();
  wrap._refresh = paint;
  return wrap;
}

/* ============================================================================
 * B) «HOY APRENDISTE A: …» AL SALIR DE CADA LECCIÓN (DÍAS 1–30)
 * ============================================================================ */
export const TODAY_LEARNED = Object.freeze({
  1: 'saludar con seguridad y atender a un cliente o jefe sin quedarte callado',
  2: 'presentarte, decir tu nombre y en qué trabajas sin traducir mal',
  3: 'decir precios, números y cobrar el total sin confundir cantidades',
  4: 'pedir comida, café o agua con respeto en cualquier lugar',
  5: 'preguntar direcciones y moverte en el subway sin perderte',
  6: 'confirmar tu hora de entrada, salida y tu horario semanal',
  7: 'sostener tu primera conversación completa de principio a fin',
  8: 'preguntar si están contratando y ofrecer tu disponibilidad',
  9: 'responder las preguntas clave de una entrevista corta de trabajo',
  10: 'presentarte con tu equipo nuevo y pedir indicaciones el primer día',
  11: 'entender las tareas que te pide tu jefe y confirmar que entendiste',
  12: 'pedir ayuda, pedir que hablen más lento y aclarar una duda a tiempo',
  13: 'hablar de tus horas trabajadas, tu pago y revisar tu cheque',
  14: 'hablar con tu jefe sobre tu trabajo con respeto y sin miedo',
  15: 'hablar con el landlord sobre la renta o pedir una reparación',
  16: 'pedir tallas, hacer cambios y reclamar un recibo en la tienda',
  17: 'explicar un síntoma al doctor y pedir medicina en la farmacia',
  18: 'contestar o hacer una llamada en inglés sin colgar por nervios',
  19: 'reportar un problema y pedir una solución clara sin pelearte',
  20: 'contar lo que hiciste ayer y explicar tu experiencia laboral',
  21: 'contar tu historia completa: de dónde vienes, qué haces y qué buscas',
  22: 'recomendar un producto o servicio y atender mejor al cliente',
  23: 'negociar un precio o explicar el valor de tu trabajo',
  24: 'pedir un aumento o mejores horas con datos concretos de tu esfuerzo',
  25: 'calmar a un cliente difícil y resolver la situación como profesional',
  26: 'dar tu opinión en el trabajo y estar de acuerdo o proponer otra idea',
  27: 'hablar de tus planes y prometer fechas de entrega en el futuro',
  28: 'manejar una llamada importante de trabajo, seguro o escuela',
  29: 'responder rápido sin traducir palabra por palabra en tu cabeza',
  30: 'mantener una conversación real de 10 minutos para defender tu futuro',
});

export function renderTodayLearned({ dayN, storage, doneCount = 0 }) {
  const n = Math.max(1, Math.min(30, Number(dayN) || 1));
  const skill = TODAY_LEARNED[n] || 'usar frases reales que te sirven hoy mismo en tu trabajo';
  const meta = readMeta(storage);
  const goal = meta ? goalById(meta.goalId) : null;
  const pct = computeGoalProgress(doneCount, 30);

  const box = el('div', undefined, 'gms-today-learned');
  const line = el('p', undefined, 'gms-today-line');
  line.append(el('strong', 'Hoy aprendiste a: '), document.createTextNode(skill + '.'));
  box.append(line);

  if (goal) {
    box.append(el('p', 'Ya vas al ' + pct + '% de ' + goal.progressNoun + ' (meta: ' + formatTargetDate(meta.targetDateIso) + ').', 'gms-today-goal'));
  }
  return box;
}

/* ============================================================================
 * C) SIMULADOR DE ENTREVISTA / CONVERSACIÓN CON EL JEFE AL FINAL DE CADA SEMANA
 *    Audio + Micrófono (Web Speech API) con fallback a Tap + Nota y Feedback.
 * ============================================================================ */
export function readSimScores(storage) {
  try {
    return JSON.parse(storage?.getItem?.(SIM_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

export function writeSimScore(storage, week, score) {
  const all = readSimScores(storage);
  const prev = Number(all[week]?.best || 0);
  const firstTime = !all[week];
  all[week] = {
    best: Math.max(prev, score),
    last: score,
    at: new Date().toISOString().slice(0, 10),
  };
  try {
    storage?.setItem?.(SIM_KEY, JSON.stringify(all));
  } catch {}
  return { firstTime, best: all[week].best };
}

const OFICIO_SIM_TURNS = Object.freeze({
  construccion: {
    role: 'Encargado de obra (Foreman)',
    w1: {
      prompt: 'Good morning! Do you have experience in construction, and what time can you start?',
      promptEs: '¡Buenos días! ¿Tienes experiencia en construcción y a qué hora puedes empezar?',
      model: 'Yes, I work in construction and I can start at seven in the morning.',
      keywords: ['yes', 'construction', 'start', 'seven', 'morning', 'work'],
      options: [
        { text: 'Yes, I work in construction and I can start at seven in the morning.', quality: 2, note: 'Clara, directa y muestra puntualidad.' },
        { text: 'Yes, construction, seven.', quality: 1, note: 'Se entiende, pero mejor usa la frase completa: "I can start at seven."' },
        { text: 'No understand, sorry.', quality: 0, note: 'Si no entiendes, pide que repita: "Could you repeat that slowly, please?"' },
      ],
    },
    w2: {
      prompt: 'We need to finish the second floor today. Do you need any tools or help?',
      promptEs: 'Necesitamos terminar el segundo piso hoy. ¿Necesitas herramientas o ayuda?',
      model: 'Yes, please pass me the hammer and we need ten more boards.',
      keywords: ['hammer', 'boards', 'need', 'help', 'tools', 'yes', 'please'],
      options: [
        { text: 'Yes, I need a hammer and ten more boards to finish safely.', quality: 2, note: 'Profesional y menciona seguridad.' },
        { text: 'Need hammer and boards.', quality: 1, note: 'Buen vocabulario; suma "I need..." para sonar más firme.' },
        { text: 'Okay, bye.', quality: 0, note: 'Nunca te vayas sin confirmar lo que necesitas para la tarea.' },
      ],
    },
    w4: {
      prompt: 'You have been reliable on the site. Why should I give you a raise?',
      promptEs: 'Has sido cumplido en la obra. ¿Por qué debería darte un aumento?',
      model: 'I arrive on time every day, I finish the job safely, and I can lead new helpers.',
      keywords: ['time', 'safe', 'finish', 'work', 'every', 'lead', 'hard'],
      options: [
        { text: 'I arrive on time every day, finish safely, and help train new workers.', quality: 2, note: '¡Excelente! Das hechos concretos de tu valor.' },
        { text: 'I work very hard, please more money.', quality: 1, note: 'Mejor explicar QUÉ haces bien (puntualidad, seguridad, resultados).' },
        { text: 'I do not know, maybe.', quality: 0, note: 'Cree en tu trabajo: prepara siempre 2 razones concretas.' },
      ],
    },
  },
  restaurante: {
    role: 'Manager del restaurante',
    w1: {
      prompt: 'Hi! We need someone for the busy shift. Can you work weekends?',
      promptEs: '¡Hola! Necesitamos a alguien para el turno fuerte. ¿Puedes trabajar fines de semana?',
      model: 'Yes, I work in restaurants and I can work weekends.',
      keywords: ['yes', 'weekends', 'work', 'restaurant', 'kitchen', 'can'],
      options: [
        { text: 'Yes, I have restaurant experience and I can work weekends.', quality: 2, note: 'Directa y resuelve justo lo que busca el manager.' },
        { text: 'Yes, Saturday and Sunday ok.', quality: 1, note: 'Se entiende bien; intenta decir "I can work weekends."' },
        { text: 'Maybe later.', quality: 0, note: 'En entrevista conviene dar una respuesta clara sobre tus días.' },
      ],
    },
    w2: {
      prompt: 'Table four is waiting for their check. What do you tell the customer?',
      promptEs: 'La mesa cuatro espera la cuenta. ¿Qué le dices al cliente?',
      model: 'Here is your check. Your total is twenty-four dollars. Thank you!',
      keywords: ['check', 'total', 'dollars', 'thank', 'here', 'twenty'],
      options: [
        { text: 'Here is your check. Your total is twenty-four dollars. Thank you!', quality: 2, note: 'Amable, clara y genera mejores propinas.' },
        { text: 'Twenty-four dollars, please.', quality: 1, note: 'Correcto, pero sumar "Here is your check" y "Thank you" suena mucho mejor.' },
        { text: 'Pay now.', quality: 0, note: 'Suena brusco en inglés; usa siempre "Here is your check, thank you."' },
      ],
    },
    w4: {
      prompt: 'We have an opening for shift lead. Why are you ready for this promotion?',
      promptEs: 'Tenemos vacante de encargado de turno. ¿Por qué estás listo para este ascenso?',
      model: 'I know the menu, I handle busy shifts calmly, and customers love my service.',
      keywords: ['menu', 'busy', 'shift', 'customers', 'ready', 'team', 'service'],
      options: [
        { text: 'I know the whole shift, stay calm when it is busy, and help the whole team.', quality: 2, note: 'Mentalidad de encargado: calma + equipo.' },
        { text: 'I work here long time.', quality: 1, note: 'La antigüedad ayuda, pero destaca cómo resuelves horas pico.' },
        { text: 'Because I need more money.', quality: 0, note: 'Enfócate en lo que gana el restaurante contigo en ese puesto.' },
      ],
    },
  },
  delivery: {
    role: 'Supervisor de entregas / Cliente',
    w1: {
      prompt: 'Hi, I am calling about my order. Are you near my building?',
      promptEs: 'Hola, llamo por mi pedido. ¿Estás cerca de mi edificio?',
      model: 'Yes, I am two minutes away. I am at the main entrance now.',
      keywords: ['yes', 'minutes', 'here', 'entrance', 'outside', 'order'],
      options: [
        { text: 'Yes, I am two minutes away. I will leave it at the main entrance.', quality: 2, note: 'Da tranquilidad y evita malas calificaciones.' },
        { text: 'Yes, close.', quality: 1, note: 'Suma el tiempo exacto: "I am two minutes away."' },
        { text: 'Wait.', quality: 0, note: 'Una palabra sola suena cortante; usa "I am two minutes away."' },
      ],
    },
    w2: {
      prompt: 'The restaurant is taking too long with the order. How do you update the customer?',
      promptEs: 'El restaurante está tardando con el pedido. ¿Cómo le avisas al cliente?',
      model: 'Hello, the restaurant is still preparing your food. I will bring it as soon as it is ready.',
      keywords: ['restaurant', 'preparing', 'ready', 'food', 'sorry', 'soon', 'wait'],
      options: [
        { text: 'Hi, the kitchen is still preparing your order. I will head over as soon as it is ready.', quality: 2, note: 'Profesional: protege tu propina y tu calificación.' },
        { text: 'Food not ready, wait please.', quality: 1, note: 'Se entiende; prueba "They are still preparing your order."' },
        { text: 'Not my problem.', quality: 0, note: 'Nunca digas eso; avisar con calma evita quejas.' },
      ],
    },
    w4: {
      prompt: 'We are hiring full-time company drivers with better pay. Tell me about your experience.',
      promptEs: 'Contratamos choferes de tiempo completo con mejor pago. Cuéntame tu experiencia.',
      model: 'I know New York streets well, I deliver on time, and I have a clean record.',
      keywords: ['streets', 'time', 'deliver', 'experience', 'safe', 'years', 'driver'],
      options: [
        { text: 'I know the city streets well, I always deliver on time, and I drive safely.', quality: 2, note: 'Tres puntos clave que todo empleador busca.' },
        { text: 'I do delivery every day.', quality: 1, note: 'Bien, pero añade puntualidad y manejo seguro.' },
        { text: 'I just need a job.', quality: 0, note: 'Vende tu confiabilidad, no solo la necesidad.' },
      ],
    },
  },
  limpieza: {
    role: 'Supervisora de limpieza / Cliente',
    w1: {
      prompt: 'Welcome! Which areas do you usually clean, and can you work mornings?',
      promptEs: '¡Bienvenido! ¿Qué áreas limpias normalmente y puedes trabajar en las mañanas?',
      model: 'I clean offices and apartments, and yes, I can work mornings.',
      keywords: ['clean', 'offices', 'apartments', 'mornings', 'yes', 'work'],
      options: [
        { text: 'I clean offices and apartments, and yes, I can work mornings.', quality: 2, note: 'Clara, profesional y confirma disponibilidad.' },
        { text: 'Yes, morning clean ok.', quality: 1, note: 'Se entiende; usa "I clean offices and I can work mornings."' },
        { text: 'I do anything.', quality: 0, note: 'Nombrar qué limpias genera mucha más confianza.' },
      ],
    },
    w2: {
      prompt: 'We ran out of supplies for the third floor. What do you tell your supervisor?',
      promptEs: 'Se acabaron los productos para el tercer piso. ¿Qué le dices a tu supervisora?',
      model: 'Excuse me, we need more cleaning supplies for the third floor.',
      keywords: ['need', 'supplies', 'cleaning', 'third', 'floor', 'more'],
      options: [
        { text: 'Excuse me, we need more cleaning supplies for the third floor.', quality: 2, note: 'Respetuosa y exacta.' },
        { text: 'No soap, third floor.', quality: 1, note: 'Funciona en apuro, pero "We need more supplies" suena profesional.' },
        { text: 'I cannot work.', quality: 0, note: 'Mejor explicar exactamente qué hace falta.' },
      ],
    },
    w4: {
      prompt: 'A private client asks how much you charge for a full apartment cleaning. What do you say?',
      promptEs: 'Un cliente privado pregunta cuánto cobras por limpiar un apartamento completo. ¿Qué dices?',
      model: 'For a full apartment cleaning, my rate is one hundred twenty dollars.',
      keywords: ['full', 'cleaning', 'rate', 'dollars', 'hundred', 'price'],
      options: [
        { text: 'For a full deep cleaning, my rate is one hundred twenty dollars.', quality: 2, note: 'Hablar de "my rate" te posiciona como profesional.' },
        { text: 'One hundred twenty.', quality: 1, note: 'Bien, pero enmarcarlo con "For a full cleaning, my rate is..." defiende tu precio.' },
        { text: 'Whatever you want to pay.', quality: 0, note: 'Nunca dejes tu precio en el aire: dilo con calma y seguridad.' },
      ],
    },
  },
  tienda: {
    role: 'Manager de la tienda',
    w1: {
      prompt: 'A customer walks in looking around. How do you greet them?',
      promptEs: 'Un cliente entra mirando la tienda. ¿Cómo lo saludas?',
      model: 'Good morning! How can I help you today?',
      keywords: ['good', 'morning', 'hello', 'help', 'today', 'welcome'],
      options: [
        { text: 'Hello, welcome! How can I help you today?', quality: 2, note: 'El saludo de oro en cualquier tienda de EE. UU.' },
        { text: 'Hi, what you want?', quality: 1, note: 'Evita "what you want"; usa "How can I help you today?"' },
        { text: 'Nothing, just look.', quality: 0, note: 'Siempre abre con una bienvenida amable.' },
      ],
    },
    w2: {
      prompt: 'A customer wants to exchange a shirt for a larger size. What do you say?',
      promptEs: 'Un cliente quiere cambiar una camisa por una talla más grande. ¿Qué le dices?',
      model: 'Of course! Do you have your receipt? Let me check the large size for you.',
      keywords: ['receipt', 'size', 'check', 'course', 'large', 'help'],
      options: [
        { text: 'Of course! Do you have your receipt? Let me check the larger size for you.', quality: 2, note: 'Resuelve rápido y sigue el proceso de la tienda.' },
        { text: 'Receipt please, wait.', quality: 1, note: 'Mejor suavizar con "Do you have your receipt? Let me check."' },
        { text: 'No changes here.', quality: 0, note: 'Primero revisa el recibo y ofrece ayuda.' },
      ],
    },
    w4: {
      prompt: 'We need an assistant manager who can open the store and train cashiers. Are you interested?',
      promptEs: 'Necesitamos subgerente para abrir la tienda y entrenar cajeros. ¿Te interesa?',
      model: 'Yes, I am very interested. I know the register, I am always on time, and I speak both English and Spanish.',
      keywords: ['yes', 'interested', 'time', 'spanish', 'english', 'register', 'customers'],
      options: [
        { text: 'Yes, I am very interested. I am always on time and I help both English and Spanish customers.', quality: 2, note: 'Ser bilingüe es tu súper ventaja: dilo siempre.' },
        { text: 'Yes, I want it.', quality: 1, note: 'Añade por qué eres ideal (puntualidad + bilingüe).' },
        { text: 'Too hard for me.', quality: 0, note: 'No te descartes solo: acepta el reto y aprende en el camino.' },
      ],
    },
  },
  cuidado: {
    role: 'Mamá / Papá de la familia',
    w1: {
      prompt: 'Hi! Tell me a little about your experience taking care of children.',
      promptEs: '¡Hola! Cuéntame un poco de tu experiencia cuidando niños.',
      model: 'Hello! I have experience caring for kids, I am patient, and I love keeping them safe.',
      keywords: ['experience', 'kids', 'children', 'safe', 'patient', 'care'],
      options: [
        { text: 'Hello! I have experience caring for children, I am patient, and safety comes first.', quality: 2, note: 'Transmite calma y confianza inmediata a los padres.' },
        { text: 'Yes, I like kids.', quality: 1, note: 'Suma experiencia y seguridad ("safety comes first").' },
        { text: 'No problem.', quality: 0, note: 'Los padres necesitan detalles concretos para confiar.' },
      ],
    },
    w2: {
      prompt: 'How was the baby today? Did he eat and take his nap?',
      promptEs: '¿Cómo estuvo el bebé hoy? ¿Comió y tomó su siesta?',
      model: 'He had a great day. He ate all his lunch and slept for two hours.',
      keywords: ['great', 'ate', 'lunch', 'slept', 'nap', 'hours', 'good'],
      options: [
        { text: 'He had a great day! He ate all his lunch and took a two-hour nap.', quality: 2, note: 'Reporte claro y cálido que los papás valoran muchísimo.' },
        { text: 'Good, eat and sleep.', quality: 1, note: 'Usa pasado simple: "He ate" y "He slept."' },
        { text: 'Everything fine.', quality: 0, note: 'Dar 2 detalles concretos (comida y siesta) demuestra atención.' },
      ],
    },
    w4: {
      prompt: 'We want to add extra hours next month. What hourly rate works for you?',
      promptEs: 'Queremos sumar horas extra el próximo mes. ¿Qué tarifa por hora te funciona?',
      model: 'Thank you for trusting me. For the extra hours, my rate is twenty-five dollars an hour.',
      keywords: ['thank', 'rate', 'dollars', 'hour', 'extra', 'hours'],
      options: [
        { text: 'Thank you for trusting me. For the extra hours, my rate is twenty-five dollars an hour.', quality: 2, note: 'Agradeces la confianza y pones tu tarifa con firmeza.' },
        { text: 'Twenty-five dollars.', quality: 1, note: 'Bien, pero "my rate is twenty-five dollars an hour" suena mucho más seguro.' },
        { text: 'You decide.', quality: 0, note: 'Tu tiempo vale: propón siempre una cifra clara.' },
      ],
    },
  },
  otro: {
    role: 'Entrevistador / Jefe',
    w1: {
      prompt: 'Good morning! Tell me your name and what kind of work you are looking for.',
      promptEs: '¡Buenos días! Dime tu nombre y qué tipo de trabajo buscas.',
      model: 'Good morning! I am looking for a full-time job and I can start right away.',
      keywords: ['good', 'morning', 'looking', 'job', 'start', 'work', 'full'],
      options: [
        { text: 'Good morning! I am looking for a full-time position and I can start right away.', quality: 2, note: 'Segura, clara y muestra disponibilidad inmediata.' },
        { text: 'Hello, I need work.', quality: 1, note: 'Mejor decir "I am looking for a full-time position."' },
        { text: 'Anything is fine.', quality: 0, note: 'Muestra iniciativa: di que puedes empezar ya.' },
      ],
    },
    w2: {
      prompt: 'Your schedule changed for next week. How do you confirm your hours with your boss?',
      promptEs: 'Tu horario cambió para la próxima semana. ¿Cómo confirmas tus horas con tu jefe?',
      model: 'Excuse me, could we confirm my schedule and hours for next week?',
      keywords: ['confirm', 'schedule', 'hours', 'next', 'week', 'please'],
      options: [
        { text: 'Excuse me, could we confirm my schedule and hours for next week?', quality: 2, note: 'Educada y evita malentendidos con tu pago.' },
        { text: 'What my hours next week?', quality: 1, note: 'Se entiende; prueba "Could we confirm my schedule?"' },
        { text: 'I will see later.', quality: 0, note: 'Siempre confirma tu horario antes de que empiece la semana.' },
      ],
    },
    w4: {
      prompt: 'You have done great work these last months. Why do you deserve a raise?',
      promptEs: 'Has hecho un gran trabajo estos meses. ¿Por qué mereces un aumento?',
      model: 'I am always on time, I take extra responsibility, and I help the team every day.',
      keywords: ['time', 'responsibility', 'help', 'team', 'work', 'always', 'every'],
      options: [
        { text: 'I am always on time, I take extra responsibility, and I help the team every day.', quality: 2, note: 'Pides el aumento con hechos concretos.' },
        { text: 'I work very hard.', quality: 1, note: 'Suma ejemplos concretos: puntualidad y responsabilidad.' },
        { text: 'Never mind, it is okay.', quality: 0, note: 'Si no lo pides con respeto, casi nadie te lo va a ofrecer solo.' },
      ],
    },
  },
});

export function buildWeeklySimulator(week, oficioId) {
  const wk = Math.max(1, Math.min(4, Number(week) || 1));
  const ofi = OFICIO_SIM_TURNS[oficioId] || OFICIO_SIM_TURNS.otro;
  const oficioLabel = oficioById(oficioId)?.short || 'tu trabajo';

  if (wk === 1) {
    return {
      week: 1,
      title: 'Simulador Semana 1 · Entrevista corta',
      role: ofi.role,
      sub: 'Adaptado a ' + oficioLabel + ' · 3 turnos reales',
      turns: [
        {
          prompt: 'Hello! Nice to meet you. How are you today?',
          promptEs: '¡Hola! Mucho gusto. ¿Cómo estás hoy?',
          model: 'Hello! Nice to meet you too. I am doing great, thank you.',
          keywords: ['hello', 'nice', 'meet', 'good', 'great', 'fine', 'thank'],
          options: [
            { text: 'Hello! Nice to meet you too. I am doing great, thank you.', quality: 2, note: 'Rompes el hielo con seguridad.' },
            { text: 'Good, thanks.', quality: 1, note: 'Correcto; añadir "Nice to meet you too" deja mejor impresión.' },
            { text: 'Yes.', quality: 0, note: 'Evita responder solo "yes" a un saludo.' },
          ],
        },
        ofi.w1,
        {
          prompt: 'Great. Do you have any questions before we finish?',
          promptEs: 'Genial. ¿Tienes alguna pregunta antes de terminar?',
          model: 'Yes, what time should I arrive on my first day?',
          keywords: ['time', 'arrive', 'start', 'first', 'day', 'schedule', 'when'],
          options: [
            { text: 'Yes, what time should I arrive on my first day?', quality: 2, note: 'Hacer una pregunta inteligente te hace destacar.' },
            { text: 'When start?', quality: 1, note: 'Buena idea; usa "What time should I start?"' },
            { text: 'No, nothing.', quality: 0, note: 'Preguntar por el horario demuestra interés real.' },
          ],
        },
      ],
    };
  }

  if (wk === 2) {
    return {
      week: 2,
      title: 'Simulador Semana 2 · Hablar con tu jefe',
      role: ofi.role,
      sub: 'Tareas, dudas y tu pago · ' + oficioLabel,
      turns: [
        ofi.w2,
        {
          prompt: 'Wait—did you understand the new instructions for today?',
          promptEs: 'Espera, ¿entendiste las instrucciones nuevas para hoy?',
          model: 'Almost! Could you repeat the last part slowly, please?',
          keywords: ['repeat', 'slowly', 'please', 'understand', 'yes', 'clear'],
          options: [
            { text: 'Almost! Could you repeat the last part slowly, please?', quality: 2, note: 'Pedir aclaración evita errores caros en el trabajo.' },
            { text: 'Repeat please.', quality: 1, note: 'Funciona, pero "Could you repeat that slowly, please?" suena profesional.' },
            { text: 'Yes, yes (sin haber entendido).', quality: 0, note: 'Decir "yes" sin entender te puede meter en problemas después.' },
          ],
        },
        {
          prompt: 'I noticed your paycheck had thirty-eight hours, not forty. Is that right?',
          promptEs: 'Noté que tu cheque tenía 38 horas, no 40. ¿Está bien así?',
          model: 'Actually, I worked forty hours this week. Could we check my hours together?',
          keywords: ['worked', 'forty', 'hours', 'check', 'week', 'together'],
          options: [
            { text: 'Actually, I worked forty hours this week. Could we check my hours together?', quality: 2, note: 'Defiendes tu dinero con respeto y claridad.' },
            { text: 'No, forty hours.', quality: 1, note: 'Suma "I worked forty hours this week. Could we check?"' },
            { text: 'It is okay, no problem.', quality: 0, note: 'Nunca regales tus horas trabajadas por pena a hablar.' },
          ],
        },
      ],
    };
  }

  if (wk === 3) {
    return {
      week: 3,
      title: 'Simulador Semana 3 · Situación real en EE. UU.',
      role: 'Landlord / Oficina en EE. UU.',
      sub: 'Renta, doctor y llamadas sin traductor',
      turns: [
        {
          prompt: 'Hello, management office. How can I help you today?',
          promptEs: 'Hola, oficina de administración. ¿En qué puedo ayudarle hoy?',
          model: 'Hello, I am calling about apartment 4B. The heat is not working. Can you fix it this week?',
          keywords: ['calling', 'apartment', 'fix', 'working', 'week', 'heat', 'problem'],
          options: [
            { text: 'Hi, I am calling about apartment 4B. The heat is not working. Can you fix it this week?', quality: 2, note: 'Das apartamento, problema y pides fecha.' },
            { text: 'No heat in my apartment.', quality: 1, note: 'Bien, pero pregunta siempre "Can you fix it this week?"' },
            { text: 'Sorry, wrong number.', quality: 0, note: 'No cuelgues por nervios: tienes las frases para resolverlo.' },
          ],
        },
        {
          prompt: 'We can send someone on Thursday morning. Does that work for you?',
          promptEs: 'Podemos enviar a alguien el jueves por la mañana. ¿Te sirve?',
          model: 'Thursday morning works for me. What time will they arrive?',
          keywords: ['thursday', 'works', 'time', 'arrive', 'yes', 'morning'],
          options: [
            { text: 'Thursday morning works for me. What time will they arrive?', quality: 2, note: 'Confirmas el día y pides hora exacta.' },
            { text: 'Yes, Thursday.', quality: 1, note: 'Añade "What time will they arrive?" para no esperar todo el día.' },
            { text: 'Maybe.', quality: 0, note: 'Confirma claro o propón otro horario.' },
          ],
        },
        {
          prompt: 'Before we hang up, can you spell your last name or confirm your phone number?',
          promptEs: 'Antes de colgar, ¿puede confirmar su número de teléfono?',
          model: 'Sure, my phone number is on file, and you can text me if anything changes. Thank you!',
          keywords: ['sure', 'phone', 'number', 'text', 'thank', 'yes'],
          options: [
            { text: 'Sure, I will give it to you slowly, and please text me to confirm. Thank you!', quality: 2, note: 'Pedir confirmación por texto te respalda siempre.' },
            { text: 'Yes, ok, bye.', quality: 1, note: 'Recuerda confirmar y despedirte con "Thank you!"' },
            { text: '(Colgar rápido)', quality: 0, note: 'Respira y di "One second, please" si necesitas tiempo.' },
          ],
        },
      ],
    };
  }

  return {
    week: 4,
    title: 'Simulador Final · Entrevista y aumento',
    role: ofi.role,
    sub: 'Tu prueba real de 30 días · ' + oficioLabel,
    turns: [
      {
        prompt: 'Tell me about yourself and what makes you a strong worker.',
        promptEs: 'Háblame de ti y qué te hace un trabajador fuerte.',
        model: 'I am responsible, I learn fast, and I always show up on time ready to work.',
        keywords: ['responsible', 'learn', 'fast', 'time', 'work', 'hard', 'team'],
        options: [
          { text: 'I am responsible, I learn fast, and I always show up on time ready to help the team.', quality: 2, note: 'Respuesta de 10 para cualquier entrevista en EE. UU.' },
          { text: 'I am a good worker.', quality: 1, note: 'Más fuerte si dices 2 cualidades concretas (on time + learn fast).' },
          { text: 'I do not know what to say.', quality: 0, note: 'Memoriza tu presentación de 1 frase y úsala en toda entrevista.' },
        ],
      },
      ofi.w4,
      {
        prompt: 'If we offer you this position or raise, when can you start the new schedule?',
        promptEs: 'Si te damos el puesto o el aumento, ¿cuándo puedes empezar el horario nuevo?',
        model: 'I can start next Monday. Thank you for the opportunity!',
        keywords: ['start', 'monday', 'next', 'week', 'thank', 'opportunity', 'ready'],
        options: [
          { text: 'I can start next Monday. Thank you so much for the opportunity!', quality: 2, note: 'Cierre impecable: compromiso + gratitud.' },
          { text: 'Next week is good.', quality: 1, note: 'Cierra siempre agradeciendo: "Thank you for the opportunity!"' },
          { text: 'I will think about it later.', quality: 0, note: 'Si te interesa el puesto, confirma cuándo puedes arrancar.' },
        ],
      },
    ],
  };
}

function scoreSpokenTurn(transcript, turn) {
  const clean = String(transcript || '').toLowerCase().replace(/[^a-z0-9s']/g, ' ');
  const words = new Set(clean.split(/s+/).filter(Boolean));
  if (words.size < 2) return { quality: 0, matched: 0, note: 'Se escuchó muy cortito. Intenta decir la frase completa.' };
  const kws = turn.keywords || [];
  let hits = 0;
  for (const k of kws) {
    if (words.has(k.toLowerCase())) hits++;
  }
  const ratio = kws.length ? hits / Math.min(3, kws.length) : 0.5;
  if (ratio >= 0.66 || words.size >= 6 && hits >= 2) {
    return { quality: 2, matched: hits, note: '¡Muy bien! Respondiste con palabras clave claras y seguras.' };
  }
  if (hits >= 1 || words.size >= 4) {
    return { quality: 1, matched: hits, note: 'Se entendió la idea. Para sonar más fuerte, prueba: "' + turn.model + '"' };
  }
  return { quality: 0, matched: 0, note: 'Buen intento hablando. Escucha y repite el modelo: "' + turn.model + '"' };
}

/** Fila abierta (sin tarjeta) para lanzar el simulador de una semana en Home o Mapa. */
export function renderWeeklySimRow({ week, storage, onOpen, compact = false }) {
  const wk = Math.max(1, Math.min(4, Number(week) || 1));
  const scores = readSimScores(storage);
  const best = scores[wk]?.best;
  const oficio = oficioById(readOficio(storage))?.short || 'tu trabajo';
  const labels = {
    1: 'Entrevista corta',
    2: 'Hablar con tu jefe',
    3: 'Renta, doctor y llamada',
    4: 'Entrevista y pedir aumento',
  };

  const row = el('section', undefined, 'gms-sim-row' + (compact ? ' is-compact' : ''));
  row.setAttribute('aria-label', 'Simulador Semana ' + wk);

  const info = el('div', undefined, 'gms-sim-row-info');
  info.append(
    el('p', 'SIMULADOR SEMANA ' + wk + (best != null ? ' · MEJOR NOTA: ' + best + '/100' : ''), 'gms-kicker'),
    el('h3', labels[wk], 'gms-sim-row-title'),
    el('p', 'Practica con voz o tocando respuestas · adaptado a ' + oficio + '.', 'gms-sim-row-sub')
  );

  const go = btn(best != null ? 'Repetir' : 'Practicar', () => onOpen?.(wk), 'gms-sim-go');
  row.append(info, go);
  return row;
}

/** Modal abierto de simulador semanal con audio, micrófono y fallback a tap + nota final. */
export function openWeeklySimulator({ page, week = 1, storage, onSpeak, onAwardXp, onDone } = {}) {
  page.querySelector('.gms-sim-modal')?.remove();
  const oficioId = readOficio(storage) || 'otro';
  const sim = buildWeeklySimulator(week, oficioId);
  const SpeechRec = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

  let turnIdx = 0;
  const results = [];
  let activeRec = null;

  const modal = el('div', undefined, 'gms-sim-modal gms-sim-screen');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', sim.title);

  const inner = el('div', undefined, 'gms-sim-inner');
  /* Pantalla abierta: el botón atrás del teléfono cierra el simulador y vuelve al curso. */
  let pushedHistory = false;
  const onPop = () => { pushedHistory = false; closeModal(); };
  const closeModal = () => {
    try { activeRec?.stop?.(); } catch {}
    window.removeEventListener('popstate', onPop);
    modal.remove();
    document.body.classList.remove('gms-sim-open');
    if (pushedHistory) { pushedHistory = false; try { history.back(); } catch {} }
    const back = page.querySelector('.gms-sim-go');
    back?.focus?.({ preventScroll: true });
  };

  const head = el('div', undefined, 'gms-sim-head');
  const headText = el('div');
  headText.append(el('p', sim.role.toUpperCase(), 'gms-kicker'), el('h2', sim.title, 'gms-sim-title'), el('p', sim.sub, 'gms-sim-sub'));
  const nav = el('div', undefined, 'gms-sim-nav');
  const backBtn = btn(undefined, closeModal, 'gms-sim-back');
  backBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  backBtn.append(el('span', 'Volver al curso'));
  nav.append(backBtn);
  head.append(headText);

  const body = el('div', undefined, 'gms-sim-body');
  inner.append(nav, head, body);
  modal.append(inner);
  page.append(modal);
  document.body.classList.add('gms-sim-open');
  try { history.pushState({ ...(history.state || {}), gmsSim: true }, ''); pushedHistory = true; } catch {}
  window.addEventListener('popstate', onPop);
  backBtn.focus({ preventScroll: true });
  modal.scrollTop = 0;

  const renderSummary = () => {
    body.replaceChildren();
    const maxPts = sim.turns.length * 2;
    const earned = results.reduce((acc, r) => acc + r.quality, 0);
    const score = Math.round((earned / maxPts) * 100);
    const { firstTime } = writeSimScore(storage, sim.week, score);
    if (firstTime && onAwardXp) onAwardXp(25);

    const verdict = score >= 85
      ? '¡Listo para la conversación real!'
      : score >= 60
        ? 'Buen avance: ya te das a entender con respeto.'
        : 'Buen primer intento: repite en voz alta y subirás rápido.';

    const weak = results.find(r => r.quality < 2);
    const strongCount = results.filter(r => r.quality === 2).length;

    body.append(
      el('p', 'RESULTADO DEL SIMULADOR', 'gms-kicker'),
      el('p', score + ' / 100', 'gms-sim-score'),
      el('p', verdict, 'gms-sim-verdict'),
      el('p', 'Respondiste con seguridad en ' + strongCount + ' de ' + sim.turns.length + ' turnos.' + (firstTime ? ' (+25 XP ganados)' : ''), 'gms-sim-detail')
    );

    if (weak) {
      const tip = el('div', undefined, 'gms-sim-tip');
      tip.append(
        el('p', 'Tu frase clave para pulir hoy:', 'gms-section-label'),
        el('p', '"' + weak.model + '"', 'gms-sim-model'),
        el('p', weak.note, 'gms-sim-note'),
        btn('🔊 Escuchar frase modelo', () => onSpeak?.(weak.model, 0.9), 'gms-link-btn')
      );
      body.append(tip);
    } else {
      body.append(el('p', 'Consejo: practica esta misma conversación en voz alta una vez más antes de tu próximo turno.', 'gms-sim-note'));
    }

    const foot = el('div', undefined, 'gms-sim-actions');
    foot.append(
      btn('Practicar otra vez', () => { turnIdx = 0; results.length = 0; renderTurn(); }, 'gms-primary-btn'),
      btn('Volver al curso', () => { closeModal(); onDone?.({ week: sim.week, score }); }, 'gms-link-btn')
    );
    body.append(foot);
  };

  const renderTurn = () => {
    try { activeRec?.stop?.(); } catch {}
    activeRec = null;
    body.replaceChildren();
    const t = sim.turns[turnIdx];

    const stepLine = el('p', 'Turno ' + (turnIdx + 1) + ' de ' + sim.turns.length, 'gms-kicker');
    const promptEn = el('p', '"' + t.prompt + '"', 'gms-sim-prompt');
    promptEn.lang = 'en';

    const audioRow = el('div', undefined, 'gms-sim-audio-row');
    const playBtn = btn('🔊 Escuchar', () => onSpeak?.(t.prompt, 0.94), 'gms-audio-btn');
    const slowBtn = btn('🐢 Lento', () => onSpeak?.(t.prompt, 0.75), 'gms-audio-btn');
    const esLine = el('p', t.promptEs, 'gms-sim-es');
    esLine.hidden = true;
    const toggleEs = btn('Ver en español', () => {
      esLine.hidden = !esLine.hidden;
      toggleEs.textContent = esLine.hidden ? 'Ver en español' : 'Ocultar español';
    }, 'gms-link-btn');
    audioRow.append(playBtn, slowBtn, toggleEs);

    const feedback = el('div', undefined, 'gms-sim-feedback');
    feedback.hidden = true;

    const advance = (choice) => {
      results[turnIdx] = { quality: choice.quality, note: choice.note, model: t.model };
      feedback.hidden = false;
      feedback.replaceChildren(
        el('p', (choice.quality === 2 ? '✅ Muy bien: ' : choice.quality === 1 ? '👍 Se entiende: ' : '💡 Consejo: ') + choice.note, 'gms-sim-fb-text'),
        btn(turnIdx + 1 < sim.turns.length ? 'Siguiente turno →' : 'Ver mi nota', () => {
          turnIdx++;
          if (turnIdx >= sim.turns.length) renderSummary();
          else renderTurn();
        }, 'gms-primary-btn')
      );
      if (choice.spokenText) {
        feedback.prepend(el('p', 'Dijiste: "' + choice.spokenText + '"', 'gms-sim-heard'));
      }
    };

    const micWrap = el('div', undefined, 'gms-sim-mic-wrap');
    if (SpeechRec) {
      const micStatus = el('p', 'Habla en inglés o elige una respuesta abajo:', 'gms-sim-hint');
      const micBtn = btn('🎙️ Responder con tu voz', () => {
        try { activeRec?.stop?.(); } catch {}
        const rec = new SpeechRec();
        activeRec = rec;
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        micBtn.textContent = '🔴 Escuchando… habla ahora';
        micBtn.disabled = true;
        rec.onresult = (ev) => {
          const spoken = ev.results?.[0]?.[0]?.transcript || '';
          micBtn.textContent = '🎙️ Responder con tu voz';
          micBtn.disabled = false;
          const sc = scoreSpokenTurn(spoken, t);
          advance({ quality: sc.quality, note: sc.note, spokenText: spoken });
        };
        rec.onerror = () => {
          micBtn.textContent = '🎙️ Responder con tu voz';
          micBtn.disabled = false;
          micStatus.textContent = 'No se pudo usar el micrófono aquí. Toca tu respuesta abajo:';
        };
        rec.onend = () => {
          micBtn.textContent = '🎙️ Responder con tu voz';
          micBtn.disabled = false;
        };
        try { rec.start(); } catch {
          micBtn.textContent = '🎙️ Responder con tu voz';
          micBtn.disabled = false;
          micStatus.textContent = 'Toca una respuesta abajo para practicar sin micrófono:';
        }
      }, 'gms-mic-btn');
      micWrap.append(micBtn, micStatus);
    } else {
      micWrap.append(el('p', 'Toca cómo responderías (y repítelo en voz alta):', 'gms-sim-hint'));
    }

    // Barajar opciones de forma determinista por turno para no poner la mejor siempre arriba
    const opts = t.options.map((o, i) => ({ ...o, _i: i }));
    const shift = (sim.week + turnIdx) % opts.length;
    const ordered = opts.slice(shift).concat(opts.slice(0, shift));

    const optList = el('div', undefined, 'gms-sim-opts');
    for (const o of ordered) {
      const b = btn(o.text, () => {
        for (const child of optList.children) child.classList.remove('is-picked');
        b.classList.add('is-picked');
        onSpeak?.(o.text, 0.94);
        advance(o);
      }, 'gms-sim-opt');
      b.lang = 'en';
      optList.append(b);
    }

    body.append(stepLine, promptEn, audioRow, esLine, micWrap, optList, feedback);
    onSpeak?.(t.prompt, 0.94);
  };

  renderTurn();
}

/* ============================================================================
 * D) DIFERENCIACIÓN INMEDIATA: FRASES DE EMERGENCIA LABORAL (MODO BOLSILLO)
 *    5 frases reales para usar HOY mismo en el trabajo, adaptadas al oficio.
 * ============================================================================ */
const EMERGENCY_COMMON = [
  { en: 'Could you please speak a little slower?', es: '¿Podría hablar un poco más lento, por favor?' },
  { en: 'I am running ten minutes late, sorry!', es: 'Voy diez minutos tarde, ¡disculpa!' },
  { en: 'Could we check my hours for this week?', es: '¿Podemos revisar mis horas de esta semana?' },
];

const EMERGENCY_BY_OFICIO = Object.freeze({
  construccion: [
    { en: 'Wait, that area is not safe yet.', es: 'Espera, esa área todavía no es segura.' },
    { en: 'Where do you want me to start today?', es: '¿Dónde quieres que empiece hoy?' },
  ],
  restaurante: [
    { en: 'Right away, I will bring it in one minute.', es: 'Enseguida, se lo traigo en un minuto.' },
    { en: 'Let me check with the kitchen for you.', es: 'Déjeme revisar con la cocina por usted.' },
  ],
  delivery: [
    { en: 'I am outside your building with your order.', es: 'Estoy afuera de su edificio con su pedido.' },
    { en: 'Could you give me the buzzer or apartment number?', es: '¿Me da el timbre o número de apartamento?' },
  ],
  limpieza: [
    { en: 'I finished cleaning. Would you like me to check anything else?', es: 'Terminé de limpiar. ¿Quiere que revise algo más?' },
    { en: 'We need more cleaning supplies for today.', es: 'Necesitamos más productos de limpieza para hoy.' },
  ],
  tienda: [
    { en: 'Let me check if we have your size in the back.', es: 'Déjeme revisar si tenemos su talla atrás.' },
    { en: 'Do you have your receipt for the exchange?', es: '¿Tiene su recibo para el cambio?' },
  ],
  cuidado: [
    { en: 'Everything is fine. The baby is sleeping now.', es: 'Todo está bien. El bebé está durmiendo ahora.' },
    { en: 'Please call me if you are running late.', es: 'Por favor llámeme si se retrasa.' },
  ],
  otro: [
    { en: 'Just to make sure I understood, you want me to do this first?', es: 'Solo para confirmar que entendí, ¿quieres que haga esto primero?' },
    { en: 'I finished the task. What should I do next?', es: 'Terminé la tarea. ¿Qué hago ahora?' },
  ],
});

export function renderEmergencyPocket({ storage, onSpeak }) {
  const oficio = oficioById(readOficio(storage));
  const id = oficio?.id || 'otro';
  const items = [...(EMERGENCY_BY_OFICIO[id] || EMERGENCY_BY_OFICIO.otro), ...EMERGENCY_COMMON];

  const det = el('details', undefined, 'gms-pocket');
  const sum = el('summary', undefined, 'gms-pocket-sum');
  sum.append(
    el('span', '🆘 Emergencia laboral · 5 frases para hoy', 'gms-pocket-title'),
    el('span', oficio ? oficio.short : 'Trabajo', 'gms-pocket-tag')
  );
  det.append(sum);

  const list = el('div', undefined, 'gms-pocket-list');
  for (const item of items) {
    const row = el('div', undefined, 'gms-pocket-row');
    const txt = el('div', undefined, 'gms-pocket-txt');
    const enP = el('p', item.en, 'gms-pocket-en');
    enP.lang = 'en';
    txt.append(enP, el('p', item.es, 'gms-pocket-es'));
    const btns = el('div', undefined, 'gms-pocket-btns');
    btns.append(
      btn('🔊', () => onSpeak?.(item.en, 0.94), 'gms-pocket-play'),
      btn('🐢', () => onSpeak?.(item.en, 0.74), 'gms-pocket-play')
    );
    btns.children[0].setAttribute('aria-label', 'Escuchar: ' + item.en);
    btns.children[1].setAttribute('aria-label', 'Escuchar lento: ' + item.en);
    row.append(txt, btns);
    list.append(row);
  }
  det.append(list);
  return det;
}
