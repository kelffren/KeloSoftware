// Indicio suave tras ~6 s sin tocar dentro de la lección.
const IDLE = 6000;
let timer = 0;
let arrow = null;

function clearHint() {
  document.querySelectorAll('.kelo-idle-hint').forEach(n => n.classList.remove('kelo-idle-hint'));
  arrow?.remove();
  arrow = null;
}

function inView(b) {
  const r = b.getBoundingClientRect();
  return r.width > 2 && r.height > 2 && r.bottom > 8 && r.top < innerHeight - 8;
}

function target() {
  const player = document.querySelector('.gm30-player');
  if (!player) return null;
  const opt = [...player.querySelectorAll('.gm-turn-choices button, button[class*="opt"], button[class*="choice"]')].find(b => !b.disabled && inView(b));
  if (opt) return opt;
  const buttons = [...player.querySelectorAll('button')].filter(b => !b.disabled && inView(b));
  return buttons.find(b => /Escuchar|Oír|Destapar|Reproducir/i.test(b.textContent || '') || b.classList.contains('gm30-listen'))
    || buttons.find(b => /^(Comprobar|Continuar)/i.test((b.textContent || '').trim()))
    || null;
}

function show() {
  const t = target();
  if (!t) return;
  clearHint();
  t.classList.add('kelo-idle-hint');
  const r = t.getBoundingClientRect();
  arrow = document.createElement('div');
  arrow.className = 'kelo-idle-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '↓';
  arrow.style.left = (r.left + r.width / 2 - 10) + 'px';
  arrow.style.top = Math.max(4, r.top - 28) + 'px';
  arrow.style.position = 'fixed';
  document.body.append(arrow);
}

function arm() {
  clearTimeout(timer);
  clearHint();
  if (!document.querySelector('.gm30-player')) return;
  timer = setTimeout(show, IDLE);
}

export function installIdleHint() {
  if (document.documentElement.dataset.keloIdle) return;
  document.documentElement.dataset.keloIdle = '1';
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) document.addEventListener(ev, arm, { capture: true, passive: true });
  let seen = false;
  setInterval(() => {
    const player = document.querySelector('.gm30-player');
    if (!player) { seen = false; clearHint(); return; }
    if (!seen) { seen = true; arm(); }
  }, 800);
}
