// Floating call window. Visual state only — never touches the iframe src except
// through open() and end(), which the caller uses to start and finish a call.
const CORNERS = ['tl', 'tr', 'bl', 'br'];
const LONG_MS = 180;
const SLOP = 10;
const DOUBLE_MS = 280;
const SNAP_LIMIT = 340;

export function frameStats(stamps) {
  const gaps = [];
  for (let i = 1; i < stamps.length; i++) gaps.push(stamps[i] - stamps[i - 1]);
  gaps.sort((a, b) => a - b);
  const pick = q => gaps.length ? gaps[Math.min(gaps.length - 1, Math.floor(q * (gaps.length - 1)))] : 0;
  return { n: gaps.length, p50: pick(.5), p95: pick(.95), max: gaps.at(-1) || 0 };
}

export function miniSize(vw) {
  const w = Math.round(Math.max(112, Math.min(150, vw * 0.36)));
  return { w, h: Math.round(w * 1.5) };
}

export function computeBounds({ vw, vh, ox = 0, oy = 0, size, safe = {}, chromeTop = 0, reserveBottom = 0 }) {
  const s = { top: 0, right: 0, bottom: 0, left: 0, ...safe };
  const minX = ox + s.left + 8;
  const minY = oy + s.top + chromeTop + 8;
  const maxX = ox + vw - size.w - s.right - 8;
  const maxY = oy + vh - size.h - s.bottom - reserveBottom - 8;
  return { minX, minY, maxX: Math.max(minX, maxX), maxY: Math.max(minY, maxY) };
}

export function expandedBox({ vw, vh, ox = 0, oy = 0, safe = {} }) {
  const s = { top: 0, right: 0, bottom: 0, left: 0, ...safe };
  const minX = ox + s.left + 8;
  const minY = oy + s.top + 8;
  const maxW = Math.max(220, vw - s.left - s.right - 16);
  const maxH = Math.max(280, vh - s.top - s.bottom - 16);
  if (vw >= 840) {
    const w = Math.min(420, maxW);
    const h = Math.min(700, maxH);
    return { x: ox + vw - s.right - 12 - w, y: oy + vh - s.bottom - 12 - h, w, h };
  }
  return { x: minX, y: minY, w: maxW, h: maxH };
}

export function clampPos(x, y, bounds) {
  return {
    x: Math.min(bounds.maxX, Math.max(bounds.minX, x)),
    y: Math.min(bounds.maxY, Math.max(bounds.minY, y))
  };
}

export function cornerPoint(corner, bounds) {
  return {
    tl: { x: bounds.minX, y: bounds.minY },
    tr: { x: bounds.maxX, y: bounds.minY },
    bl: { x: bounds.minX, y: bounds.maxY },
    br: { x: bounds.maxX, y: bounds.maxY }
  }[corner];
}

export function chooseCorner({ x, y, bounds, vx = 0, vy = 0 }) {
  const px = x + vx * 160;
  const py = y + vy * 160;
  let best = 'br', score = Infinity, point = cornerPoint('br', bounds);
  for (const name of CORNERS) {
    const p = cornerPoint(name, bounds);
    const d = (p.x - px) ** 2 + (p.y - py) ** 2;
    if (d < score) { score = d; best = name; point = p; }
  }
  return { corner: best, x: point.x, y: point.y };
}

export function shouldPreferTop({ keyboard = false, inputTop = null, viewTop = 0, viewHeight = 0 } = {}) {
  if (keyboard) return true;
  if (inputTop == null) return false;
  return inputTop > viewTop + viewHeight * 0.45;
}

export function avoidCorner(corner, { preferTop = false, modal = null } = {}) {
  let next = CORNERS.includes(corner) ? corner : 'br';
  if (preferTop && next.startsWith('b')) next = 't' + next[1];
  if (modal === 'right' && next.endsWith('r')) next = next[0] + 'l';
  if (modal === 'left' && next.endsWith('l')) next = next[0] + 'r';
  return next;
}

export function stepAxis(value, target, velocity, dt) {
  const omega = 28;
  const delta = value - target;
  const accel = -omega * omega * delta - 2 * omega * velocity;
  const v = velocity + accel * dt;
  return { value: value + v * dt, velocity: v };
}

export function readMeetState(data) {
  if (!data || typeof data !== 'object' || data.type !== 'kelo-meet-state' || data.v !== 1) return null;
  if (typeof data.mic !== 'boolean' || typeof data.cam !== 'boolean') return null;
  if (typeof data.joined !== 'boolean' || typeof data.connected !== 'boolean') return null;
  if (!Number.isInteger(data.peers) || data.peers < 0 || data.peers > 5) return null;
  if ('pip' in data && typeof data.pip !== 'boolean') return null;
  let name = '';
  if (data.name != null) {
    if (typeof data.name !== 'string') return null;
    name = data.name.replace(/[\u0000-\u001f]/g, '').slice(0, 40);
  }
  return { mic: data.mic, cam: data.cam, joined: data.joined, connected: data.connected, peers: data.peers, pip: data.pip === true, name };
}

export function readStoredCorner(value) {
  return CORNERS.includes(value) ? value : 'br';
}

function velocityOf(samples) {
  if (!samples || samples.length < 2) return { x: 0, y: 0 };
  const a = samples[0], b = samples[samples.length - 1];
  const dt = b.t - a.t;
  if (dt < 8) return { x: 0, y: 0 };
  return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
}

export function createMeetFloatSession(options = {}) {
  const reduced = options.reducedMotion === true;
  let phase = 'HIDDEN';
  let corner = readStoredCorner(options.corner);
  let pos = { x: 0, y: 0 };
  let size = options.size || { w: 132, h: 198 };
  let bounds = options.bounds || computeBounds({ vw: 390, vh: 800, size });
  let src = '';
  let pointer = null;
  let lifted = false;
  let snap = null;
  let lastTapAt = -1e9;
  const listeners = new Set();
  const emit = (type, extra = {}) => {
    const event = { type, phase, corner, pos: { ...pos }, lifted, src, ...extra };
    for (const fn of listeners) fn(event);
  };
  const park = name => {
    corner = name;
    pos = { ...cornerPoint(corner, bounds) };
  };
  park(corner);

  function down(e) {
    if (!e || e.onControl || !src || phase === 'HIDDEN' || phase === 'EXPANDED') return { action: 'ignore' };
    if (pointer && pointer.id !== e.id) return { action: 'ignore' };
    snap = null;
    phase = 'PRESSING';
    lifted = false;
    pointer = {
      id: e.id, x0: e.x, y0: e.y, x: e.x, y: e.y, t0: e.t,
      samples: [{ t: e.t, x: e.x, y: e.y }]
    };
    emit('press');
    return { action: 'press' };
  }

  function armDrag() {
    if (!pointer || phase === 'DRAGGING') return;
    phase = 'DRAGGING';
    lifted = true;
    pointer.grabX = pointer.x0 - pos.x;
    pointer.grabY = pointer.y0 - pos.y;
    pos = clampPos(pointer.x - pointer.grabX, pointer.y - pointer.grabY, bounds);
    emit('lift');
  }

  function move(e) {
    if (!pointer || !e || e.id !== pointer.id) return { action: 'ignore' };
    pointer.x = e.x;
    pointer.y = e.y;
    pointer.samples.push({ t: e.t, x: e.x, y: e.y });
    const cutoff = e.t - 90;
    while (pointer.samples.length > 2 && pointer.samples[0].t < cutoff) pointer.samples.shift();
    if (phase === 'PRESSING' && Math.hypot(e.x - pointer.x0, e.y - pointer.y0) > SLOP) armDrag();
    if (phase === 'DRAGGING') {
      pos = clampPos(e.x - pointer.grabX, e.y - pointer.grabY, bounds);
      emit('move');
      return { action: 'drag', pos: { ...pos } };
    }
    return { action: 'pending' };
  }

  function beginSnap(t) {
    const v = velocityOf(pointer.samples);
    const target = chooseCorner({ x: pos.x, y: pos.y, bounds, vx: v.x, vy: v.y });
    corner = target.corner;
    if (reduced) {
      pos = { x: target.x, y: target.y };
      snap = null;
      phase = 'IDLE';
      lifted = false;
      emit('settled');
      return { action: 'drag-end', corner, instant: true };
    }
    snap = { tx: target.x, ty: target.y, vx: v.x * 1000, vy: v.y * 1000, t, last: t };
    phase = 'SNAPPING';
    lifted = false;
    emit('snap');
    return { action: 'drag-end', corner };
  }

  function up(e) {
    if (!pointer || !e || e.id !== pointer.id) return { action: 'ignore' };
    pointer.samples.push({ t: e.t, x: e.x, y: e.y });
    const started = pointer;
    if (phase === 'PRESSING' && Math.hypot(e.x - started.x0, e.y - started.y0) > SLOP) armDrag();
    if (phase === 'DRAGGING') {
      const result = beginSnap(e.t);
      pointer = null;
      return result;
    }
    pointer = null;
    lifted = false;
    const dist = Math.hypot(e.x - started.x0, e.y - started.y0);
    if (dist > SLOP) {
      phase = 'IDLE';
      emit('idle');
      return { action: 'none' };
    }
    if (e.t - started.t0 >= LONG_MS) {
      phase = 'IDLE';
      emit('idle');
      return { action: 'long' };
    }
    if (e.t - lastTapAt <= DOUBLE_MS) {
      lastTapAt = -1e9;
      phase = 'EXPANDED';
      emit('expand');
      return { action: 'double' };
    }
    lastTapAt = e.t;
    phase = 'IDLE';
    emit('tap');
    return { action: 'tap' };
  }

  function cancel(e) {
    if (!pointer || (e?.id != null && e.id !== pointer.id)) return { action: 'ignore' };
    if (phase === 'DRAGGING') {
      pointer.samples.push({ t: e.t, x: pointer.x, y: pointer.y });
      const result = beginSnap(e.t);
      pointer = null;
      return result;
    }
    pointer = null;
    lifted = false;
    if (phase === 'PRESSING') phase = 'IDLE';
    emit('idle');
    return { action: 'cancel' };
  }

  function tick(t) {
    if (phase === 'PRESSING' && pointer && t - pointer.t0 >= LONG_MS) armDrag();
    if (phase !== 'SNAPPING' || !snap) return;
    const dt = Math.min(0.034, Math.max(0.001, (t - snap.last) / 1000));
    snap.last = t;
    const sx = stepAxis(pos.x, snap.tx, snap.vx, dt);
    const sy = stepAxis(pos.y, snap.ty, snap.vy, dt);
    pos = { x: sx.value, y: sy.value };
    snap.vx = sx.velocity;
    snap.vy = sy.velocity;
    const close = Math.hypot(pos.x - snap.tx, pos.y - snap.ty) < 0.75 && Math.hypot(snap.vx, snap.vy) < 40;
    if (close || t - snap.t >= SNAP_LIMIT) {
      pos = { x: snap.tx, y: snap.ty };
      snap = null;
      phase = 'IDLE';
      emit('settled');
    } else emit('move');
  }

  function refit(nextBounds, opts = {}) {
    bounds = nextBounds;
    if (opts.size) size = opts.size;
    if (phase === 'DRAGGING' || phase === 'PRESSING') {
      pos = clampPos(pos.x, pos.y, bounds);
      if (pointer && phase === 'DRAGGING') {
        pointer.grabX = pointer.x - pos.x;
        pointer.grabY = pointer.y - pos.y;
      }
      emit('move');
      return;
    }
    if (phase === 'IDLE' || phase === 'SNAPPING') {
      park(avoidCorner(corner, opts));
      snap = null;
      phase = 'IDLE';
      emit('move');
    }
  }

  function nudge(dir) {
    if (!src || (phase !== 'IDLE' && phase !== 'SNAPPING')) return corner;
    const horizontal = dir === 'left' ? 'l' : dir === 'right' ? 'r' : null;
    const vertical = dir === 'up' ? 't' : dir === 'down' ? 'b' : null;
    if (horizontal) corner = corner[0] + horizontal;
    if (vertical) corner = vertical + corner[1];
    park(corner);
    snap = null;
    phase = 'IDLE';
    emit('settled');
    return corner;
  }

  return {
    get phase() { return phase; },
    get corner() { return corner; },
    get pos() { return { ...pos }; },
    get lifted() { return lifted; },
    get src() { return src; },
    get size() { return { ...size }; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    isLive: () => !!src,
    open(url) {
      if (src) return false;
      if (typeof url !== 'string' || !url) return false;
      src = url;
      phase = 'EXPANDED';
      lifted = false;
      snap = null;
      emit('open');
      return true;
    },
    expand() {
      if (!src) return;
      phase = 'EXPANDED';
      lifted = false;
      snap = null;
      pointer = null;
      emit('expand');
    },
    minimize() {
      if (!src) return;
      pointer = null;
      snap = null;
      lifted = false;
      park(corner);
      phase = 'IDLE';
      emit('mini');
    },
    conceal() {
      if (!src) return;
      pointer = null;
      snap = null;
      lifted = false;
      phase = 'HIDDEN';
      emit('hide');
    },
    end() {
      src = '';
      pointer = null;
      snap = null;
      lifted = false;
      phase = 'HIDDEN';
      emit('end');
    },
    down, move, up, cancel, tick, refit, nudge
  };
}

const ICON = {
  expand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4"/></svg>',
  mini: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><rect x="13" y="12" width="6" height="5" rx="1"/></svg>',
  hide: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10l6 6 6-6"/></svg>',
  end: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15c-2-1-3-4-2-6 2-3 12-3 14 0 1 2 0 5-2 6l-3 .5-1.5-3h-3L8 15.5z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="10" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v3M4 4l16 16"/></svg>',
  cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3M3 4l18 16"/></svg>'
};

function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html) node.innerHTML = html;
  return node;
}

export function nativePipSupport(doc = globalThis.document) {
  if (!doc?.createElement) return { any: false, webkit: false, standard: false };
  const video = doc.createElement('video');
  const webkit = typeof video.webkitSupportsPresentationMode === 'function' && video.webkitSupportsPresentationMode('picture-in-picture') === true;
  const standard = doc.pictureInPictureEnabled === true;
  return { webkit, standard, any: webkit || standard };
}

export function mountMeetDock({
  parent = document.body,
  origin,
  storage,
  reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  now = () => performance.now()
} = {}) {
  const targetOrigin = new URL(origin).origin;
  const stored = readStoredCorner(storage?.getItem?.('kelo-meet-corner'));
  const session = createMeetFloatSession({ corner: stored, reducedMotion });
  const dock = el('section', 'meet-dock');
  dock.hidden = true;
  dock.tabIndex = -1;
  dock.setAttribute('role', 'region');
  dock.setAttribute('aria-label', 'Videollamada KELO');
  const surface = el('div', 'meet-surface');
  const frame = el('iframe', 'meet-frame');
  frame.title = 'Videollamada integrada';
  frame.allow = 'camera; microphone; autoplay; fullscreen; display-capture; picture-in-picture';
  frame.referrerPolicy = 'no-referrer';
  frame.setAttribute('allowfullscreen', '');
  const capture = el('div', 'meet-capture');
  capture.hidden = true;
  capture.setAttribute('aria-hidden', 'true');
  const scrim = el('div', 'meet-scrim');
  const meta = el('div', 'meet-meta');
  const nameEl = el('strong', 'meet-name');
  nameEl.textContent = 'Videollamada';
  const timeEl = el('span', 'meet-time');
  timeEl.textContent = '0:00';
  meta.append(nameEl, timeEl);
  const badges = el('div', 'meet-badges');
  const conn = el('i', 'meet-conn');
  conn.title = 'Conectando';
  const micBadge = el('i', 'meet-badge', ICON.mic);
  micBadge.title = 'Micrófono silenciado';
  micBadge.hidden = true;
  const camBadge = el('i', 'meet-badge', ICON.cam);
  camBadge.title = 'Cámara apagada';
  camBadge.hidden = true;
  badges.append(conn, micBadge, camBadge);
  scrim.append(meta, badges);
  const controls = el('div', 'meet-controls');
  const button = (act, label, icon) => {
    const b = el('button', '', ICON[icon]);
    b.type = 'button';
    b.dataset.act = act;
    b.setAttribute('aria-label', label);
    b.title = label;
    return b;
  };
  const expandButton = button('expand', 'Ampliar videollamada', 'expand');
  const miniButton = button('mini', 'Minimizar videollamada', 'mini');
  const hideButton = button('hide', 'Ocultar sin colgar', 'hide');
  const endButton = button('end', 'Finalizar videollamada', 'end');
  controls.append(expandButton, miniButton, hideButton, endButton);
  const hint = el('p', 'meet-sr');
  hint.id = 'meetHint';
  hint.textContent = 'Mantén pulsado el vídeo para moverlo. Doble toque amplía. Las flechas cambian de esquina. Escape oculta la llamada sin colgarla.';
  dock.setAttribute('aria-describedby', 'meetHint');
  surface.append(frame, capture, scrim, controls, hint);
  const invite = el('div', 'meet-invite');
  const guest = el('input');
  guest.readOnly = true;
  guest.setAttribute('aria-label', 'Enlace privado del cliente');
  const copyButton = el('button');
  copyButton.type = 'button';
  copyButton.dataset.act = 'copy';
  copyButton.textContent = 'Copiar';
  const note = el('p', 'meet-note');
  note.setAttribute('role', 'status');
  invite.append(guest, copyButton, note);
  dock.append(surface, invite);
  const restore = el('button', 'meet-restore');
  restore.type = 'button';
  restore.hidden = true;
  restore.textContent = 'Volver a la llamada';
  restore.setAttribute('aria-label', 'Volver a la videollamada en curso');
  const probe = el('div', 'meet-safe-probe');
  probe.setAttribute('aria-hidden', 'true');
  parent.append(dock, restore, probe);

  let clockAt = 0;
  let sawJoined = false;
  let controlsTimer = 0;
  let clockTimer = 0;
  let activePointer = null;
  let gestureDone = false;
  let loopOn = false;
  let pipKnown = false;
  const phases = new Set();
  const onPhase = fn => { phases.add(fn); return () => phases.delete(fn); };
  const publishPhase = () => { for (const fn of phases) fn(session.phase); };

  function tell(message) {
    try { frame.contentWindow?.postMessage(message, targetOrigin); } catch { /* iframe not ready */ }
  }
  function readSafe() {
    const style = getComputedStyle(probe);
    return {
      left: probe.offsetWidth || 0,
      top: probe.offsetHeight || 0,
      right: parseFloat(style.paddingRight) || 0,
      bottom: parseFloat(style.paddingBottom) || 0
    };
  }
  function viewport() {
    const vv = window.visualViewport;
    return {
      vw: vv?.width || window.innerWidth,
      vh: vv?.height || window.innerHeight,
      ox: vv?.offsetLeft || 0,
      oy: vv?.offsetTop || 0,
      layoutH: window.innerHeight
    };
  }
  function chromeTop() {
    const nav = document.querySelector('#workspace:not([hidden]) > .enterprise-nav');
    if (!nav) return 0;
    const rect = nav.getBoundingClientRect();
    const { oy } = viewport();
    return Math.max(0, rect.bottom - oy);
  }
  function keyboardOpen() {
    const view = viewport();
    return view.layoutH - view.vh - view.oy > 80;
  }
  function inputTop() {
    const node = document.activeElement;
    if (!node?.matches?.('input,textarea,[contenteditable="true"]')) return null;
    if (node.closest('.meet-dock,.meet-restore')) return null;
    const rect = node.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return null;
    return rect.top;
  }
  function modalSide() {
    const dialog = document.querySelector('dialog[open]');
    if (!dialog) return null;
    const rect = dialog.getBoundingClientRect();
    const { vw } = viewport();
    if (rect.width > vw * 0.8 && rect.height > viewport().vh * 0.8) return 'full';
    if (rect.left > vw * 0.4) return 'right';
    if (rect.right < vw * 0.6) return 'left';
    return 'full';
  }
  function metrics() {
    const view = viewport();
    const size = miniSize(view.vw);
    const safe = readSafe();
    const bounds = computeBounds({ ...view, size, safe, chromeTop: Math.min(chromeTop(), view.vh * 0.45) });
    const preferTop = shouldPreferTop({ keyboard: keyboardOpen(), inputTop: inputTop(), viewTop: view.oy, viewHeight: view.vh });
    const modal = modalSide();
    return { view, size, bounds, preferTop, modal: modal === 'full' ? null : modal };
  }
  function place() {
    const mode = session.phase;
    dock.dataset.phase = mode;
    dock.dataset.corner = session.corner;
    dock.classList.toggle('is-mini', mode === 'IDLE' || mode === 'PRESSING' || mode === 'DRAGGING' || mode === 'SNAPPING');
    dock.classList.toggle('is-expanded', mode === 'EXPANDED');
    dock.classList.toggle('is-concealed', mode === 'HIDDEN' && session.isLive());
    dock.classList.toggle('is-lifted', session.lifted);
    dock.classList.toggle('is-dragging', mode === 'DRAGGING');
    const live = session.isLive();
    dock.hidden = !live;
    restore.hidden = !(live && mode === 'HIDDEN');
    capture.hidden = mode === 'EXPANDED' || mode === 'HIDDEN' || !live;
    dock.tabIndex = live && mode !== 'HIDDEN' ? 0 : -1;
    frame.style.pointerEvents = dock.classList.contains('is-mini') ? 'none' : 'auto';
    document.documentElement.classList.toggle('kelo-call', live);
    if (!live) return;
    if (mode === 'EXPANDED') {
      const view = viewport();
      const box = expandedBox({ ...view, safe: readSafe() });
      dock.style.width = box.w + 'px';
      dock.style.height = box.h + 'px';
      dock.style.transform = `translate3d(${box.x}px,${box.y}px,0)`;
      return;
    }
    if (mode === 'HIDDEN') {
      const { bounds } = metrics();
      dock.style.width = '12px';
      dock.style.height = '12px';
      dock.style.transform = `translate3d(${bounds.minX}px,${bounds.maxY}px,0)`;
      positionRestore();
      return;
    }
    const size = session.size;
    dock.style.width = size.w + 'px';
    dock.style.height = size.h + 'px';
    const { x, y } = session.pos;
    const scale = session.lifted && !reducedMotion ? 1.045 : 1;
    dock.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
    positionRestore();
  }
  function positionRestore() {
    const { bounds } = metrics();
    const point = cornerPoint(session.corner, bounds);
    restore.style.transform = `translate3d(${point.x}px,${point.y}px,0)`;
  }
  function sync(force) {
    if (!session.isLive()) return;
    if (!force && (session.phase === 'DRAGGING' || session.phase === 'PRESSING')) return;
    const next = metrics();
    session.refit(next.bounds, { size: next.size, preferTop: next.preferTop, modal: next.modal });
    place();
    publishPhase();
  }
  function paintClock() {
    const elapsed = Math.max(0, Math.floor((now() - clockAt) / 1000));
    timeEl.textContent = Math.floor(elapsed / 60) + ':' + String(elapsed % 60).padStart(2, '0');
  }
  function persist() {
    try { storage?.setItem?.('kelo-meet-corner', session.corner); } catch { /* private mode */ }
  }
  function showControls(on) {
    dock.classList.toggle('show-controls', on && dock.classList.contains('is-mini'));
    clearTimeout(controlsTimer);
    if (on) controlsTimer = setTimeout(() => dock.classList.remove('show-controls'), 2600);
  }
  function ensureLoop() {
    if (loopOn) return;
    loopOn = true;
    const step = t => {
      session.tick(t);
      place();
      if (session.phase === 'PRESSING' || session.phase === 'DRAGGING' || session.phase === 'SNAPPING') requestAnimationFrame(step);
      else loopOn = false;
    };
    requestAnimationFrame(step);
  }
  function pointFrom(id, x, y) {
    return { id, x, y, t: now() };
  }
  function point(e) {
    return pointFrom(e.pointerId, e.clientX, e.clientY);
  }
  function finish(id, x, y, cancel) {
    if (gestureDone || activePointer == null || id !== activePointer) return;
    gestureDone = true;
    activePointer = null;
    touchOwned = false;
    detach();
    const result = cancel ? session.cancel(pointFrom(id, x, y)) : session.up(pointFrom(id, x, y));
    if (result.action === 'tap') showControls(!dock.classList.contains('show-controls'));
    if (result.action === 'double') { showControls(false); tell({ type: 'kelo-meet-mini', value: false }); }
    if (result.action === 'drag-end') persist();
    if (result.action === 'long') showControls(true);
    place();
    publishPhase();
    ensureLoop();
  }
  function detach() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
  }
  function onPointerMove(e) {
    if (activePointer !== e.pointerId || gestureDone) return;
    if (session.phase === 'DRAGGING' || session.phase === 'PRESSING') e.preventDefault();
    session.move(point(e));
    place();
  }
  function onPointerUp(e) {
    if (e.pointerId !== activePointer) return;
    finish(e.pointerId, e.clientX, e.clientY, false);
  }
  function onPointerCancel(e) {
    if (e.pointerId !== activePointer) return;
    finish(e.pointerId, e.clientX, e.clientY, session.phase !== 'DRAGGING');
  }
  function trackPointer(e) {
    gestureDone = false;
    activePointer = e.pointerId;
    session.down(point(e));
    ensureLoop();
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
  }
  let touchOwned = false;
  capture.addEventListener('pointerdown', e => {
    if (e.button > 0 || capture.hidden || touchOwned) return;
    e.preventDefault();
    trackPointer(e);
  }, { passive: false });
  capture.addEventListener('touchstart', e => {
    if (capture.hidden || (activePointer != null && !gestureDone)) return;
    if (e.touches.length !== 1) return;
    e.preventDefault();
    touchOwned = true;
    const t = e.changedTouches[0];
    gestureDone = false;
    activePointer = t.identifier;
    session.down(pointFrom(t.identifier, t.clientX, t.clientY));
    ensureLoop();
  }, { passive: false });
  capture.addEventListener('touchmove', e => {
    if (capture.hidden || activePointer == null || gestureDone) return;
    const t = [...e.changedTouches].find(touch => touch.identifier === activePointer);
    if (!t) return;
    e.preventDefault();
    session.move(pointFrom(t.identifier, t.clientX, t.clientY));
    place();
  }, { passive: false });
  capture.addEventListener('touchend', e => {
    const t = [...e.changedTouches].find(touch => touch.identifier === activePointer);
    if (!t) return;
    e.preventDefault();
    finish(t.identifier, t.clientX, t.clientY, false);
  }, { passive: false });
  capture.addEventListener('touchcancel', e => {
    const t = [...e.changedTouches].find(touch => touch.identifier === activePointer);
    if (!t) return;
    finish(t.identifier, t.clientX, t.clientY, session.phase !== 'DRAGGING');
  });
  capture.addEventListener('contextmenu', e => e.preventDefault());
  dock.addEventListener('contextmenu', e => e.preventDefault());
  dock.addEventListener('keydown', e => {
    if (e.target?.closest?.('input,textarea,button') && e.target !== dock) return;
    const arrows = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    if (arrows[e.key] && dock.classList.contains('is-mini')) {
      e.preventDefault();
      session.nudge(arrows[e.key]);
      persist();
      place();
    } else if (e.key === 'Enter' && dock.classList.contains('is-mini')) {
      e.preventDefault();
      setMini(false);
    } else if (e.key === 'Escape' && session.isLive()) {
      e.preventDefault();
      conceal();
    }
  });
  controls.addEventListener('pointerdown', e => e.stopPropagation());
  function setMini(value) {
    if (!session.isLive()) return;
    if (value) {
      const next = metrics();
      session.refit(next.bounds, { size: next.size, preferTop: next.preferTop, modal: next.modal });
      session.minimize();
      tell({ type: 'kelo-meet-mini', value: true });
      showControls(true);
    } else {
      session.expand();
      tell({ type: 'kelo-meet-mini', value: false });
      showControls(false);
    }
    place();
    publishPhase();
  }
  function conceal() {
    if (!session.isLive()) return;
    session.conceal();
    tell({ type: 'kelo-meet-mini', value: true });
    place();
    publishPhase();
    restore.focus();
  }
  function expand() { setMini(false); }
  function end() {
    const live = session.isLive();
    if (live) {
      tell({ type: 'kelo-meet-end' });
      frame.removeAttribute('src');
      frame.src = 'about:blank';
    }
    session.end();
    guest.value = '';
    note.textContent = '';
    sawJoined = false;
    pipKnown = false;
    clearInterval(clockTimer);
    clearTimeout(controlsTimer);
    nameEl.textContent = 'Videollamada';
    timeEl.textContent = '0:00';
    micBadge.hidden = true;
    camBadge.hidden = true;
    conn.dataset.state = '';
    place();
    publishPhase();
  }
  function open({ src, guest: link }) {
    if (session.isLive()) { expand(); return false; }
    const created = session.open(src);
    if (!created) return false;
    frame.src = src;
    guest.value = link || '';
    note.textContent = 'Comparte este enlace con hasta cuatro invitados';
    clockAt = now();
    sawJoined = false;
    clearInterval(clockTimer);
    clockTimer = setInterval(paintClock, 1000);
    paintClock();
    conn.dataset.state = 'wait';
    conn.title = 'Conectando';
    place();
    publishPhase();
    tell({ type: 'kelo-meet-mini', value: false });
    return true;
  }
  miniButton.addEventListener('click', () => setMini(true));
  expandButton.addEventListener('click', () => setMini(false));
  hideButton.addEventListener('click', conceal);
  endButton.addEventListener('click', () => { if (confirm('¿Finalizar la videollamada?')) end(); });
  restore.addEventListener('click', expand);
  copyButton.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(guest.value); note.textContent = 'Enlace copiado'; }
    catch { guest.select(); note.textContent = 'Copia el enlace seleccionado'; }
  });
  window.addEventListener('message', event => {
    if (event.origin !== targetOrigin || event.source !== frame.contentWindow) return;
    const state = readMeetState(event.data);
    if (!state) return;
    micBadge.hidden = state.mic;
    camBadge.hidden = state.cam;
    conn.dataset.state = state.connected ? 'ok' : 'wait';
    conn.title = state.connected ? 'Conectado' : 'Conectando';
    nameEl.textContent = state.name || (state.peers > 1 ? state.peers + ' en llamada' : 'Videollamada');
    pipKnown = state.pip;
    dock.dataset.pip = pipKnown ? '1' : '0';
    if (state.joined && !sawJoined) { sawJoined = true; clockAt = now(); paintClock(); }
  });
  window.addEventListener('blur', () => {
    if (activePointer == null) return;
    finish(activePointer, session.pos.x, session.pos.y, session.phase !== 'DRAGGING');
  });
  const onViewport = () => sync(false);
  window.addEventListener('resize', onViewport);
  window.addEventListener('orientationchange', onViewport);
  window.visualViewport?.addEventListener('resize', onViewport);
  window.visualViewport?.addEventListener('scroll', onViewport);
  document.addEventListener('focusin', onViewport);
  document.addEventListener('focusout', () => setTimeout(onViewport, 60));
  session.subscribe(event => { if (event.type === 'settled') persist(); });
  place();
  return { dock, frame, miniButton, restore, session, open, expand, minimize: () => setMini(true), conceal, end, setMini, isLive: () => session.isLive(), isMini: () => dock.classList.contains('is-mini'), onPhase, nativePip: () => nativePipSupport() };
}
