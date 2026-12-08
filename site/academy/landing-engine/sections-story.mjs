// KELO Landing Engine · story sections: header, hero, cinematic trailer, emotional close, footer, legal reader and the
// mobile purchase bar. Every buy button calls ctx.buy(source) → the ONE checkout flow (checkout.mjs).
import { h, icon, money, reducedMotion, section } from './core.mjs';
import { track } from './analytics.mjs';
import { say, stop } from './speaker.mjs';

const priceLine = p => 'Comienza hoy por ' + money(p.offer.introductoryPriceCents, p.currency);

export function header(p, ctx) {
  let signedIn = false; try { signedIn = !!sessionStorage.getItem('kelo.office.access'); } catch {}
  // Existing KELO sign-in (site root). Signed-in visitors go straight to their academy; no parallel auth system.
  const login = h('a.lx-link-btn', { href: signedIn ? '../' : '../../?from=academy-trailer', 'data-testid': 'login' }, signedIn ? 'Mi academia' : 'Iniciar sesión');
  const logo = h('a.lx-logo', { href: '#top', 'aria-label': p.brand + ', volver al inicio', on: { click: e => { e.preventDefault(); scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }); } } }, h('span.lx-logo-mark', { 'aria-hidden': 'true', text: 'K' }), h('span', { text: p.brand }));
  const bar = h('header.lx-header', {}, h('div.lx-header-in', {}, logo, login));
  const onScroll = () => bar.classList.toggle('solid', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  return bar;
}

export function hero(p, ctx) {
  const v = p.hero.variants[ctx.variant] || Object.values(p.hero.variants)[0];
  const cta = h('button.lx-btn.lx-btn-primary.lx-btn-hero', { 'data-testid': 'hero-cta', on: { click: () => { track('hero_cta_clicked'); ctx.buy('hero'); } } }, h('span', { text: p.hero.cta }), icon('arrow', 18));
  const demo = h('button.lx-btn.lx-btn-ghost', { on: { click: () => { track('demo_started', { from: 'hero' }); ctx.scrollTo('demo'); ctx.startDemo(); } } }, h('span', { text: p.hero.secondary }));
  const img = p.hero.image;
  return h('section.lx-hero', { id: 'top', 'aria-label': p.name },
    h('picture.lx-hero-media', {}, h('source', { media: '(min-width: 900px)', srcset: ctx.asset(img.desktop) }), h('img', { src: ctx.asset(img.mobile), alt: img.alt, fetchpriority: 'high', decoding: 'async', width: 720, height: 934 })),
    h('div.lx-hero-shade', { 'aria-hidden': 'true' }),
    h('div.lx-wrap.lx-hero-copy', {},
      h('p.lx-eyebrow', { text: p.hero.eyebrow }),
      h('h1.lx-h1', {}, v.titleLead + ' ', h('span.lx-accent', { text: v.titleAccent })),
      h('p.lx-lede', { text: p.hero.subtitle }),
      h('div.lx-offer-mini', {}, h('p.lx-product', { text: p.name + (p.offerName ? ' · ' + p.offerName : '') }), h('p.lx-price-line', { text: priceLine(p) }), h('p.lx-renewal', { text: p.offer.renewalNote + (p.hero.guarantee ? ' ' + p.hero.guarantee : '') })),
      h('div.lx-actions', {}, cta, demo)));
}

/** Trailer: the existing KELO trailer frames + the owner's lines, as a 16:9 player (subtitles always available, sound
 *  only after the visitor presses play). The long scroll film stays at ./film/. */
export function trailer(p, ctx) {
  const t = p.trailer, scenes = t.scenes.map(s => ({ ...s, dur: Math.max(t.sceneSeconds, s.lines.join(' ').split(/\s+/).length * 0.42 + 1.4) }));
  const total = scenes.reduce((n, s) => n + s.dur, 0);
  let playing = false, started = false, elapsed = 0, last = 0, raf = 0, sceneIdx = -1, sound = true, cc = true; const marks = new Set();
  const frames = scenes.map((s, i) => h('img.lx-tr-frame', { src: i === 0 ? ctx.asset(s.frame) : '', 'data-src': ctx.asset(s.frame), alt: '', loading: 'lazy', decoding: 'async' }));
  const caption = h('p.lx-tr-cc', { 'aria-live': 'polite' });
  const bigPlay = h('button.lx-tr-big', { 'aria-label': 'Reproducir el tráiler', on: { click: () => toggle() } }, icon('play', 30));
  const label = h('p.lx-tr-label', { text: t.title });
  const btnPlay = h('button.lx-icon-btn', { 'aria-label': 'Reproducir', on: { click: () => toggle() } }, icon('play'));
  const btnSound = h('button.lx-icon-btn', { 'aria-label': 'Silenciar', 'aria-pressed': 'false', on: { click: () => { sound = !sound; btnSound.replaceChildren(icon(sound ? 'sound' : 'mute')); btnSound.setAttribute('aria-label', sound ? 'Silenciar' : 'Activar sonido'); btnSound.setAttribute('aria-pressed', String(!sound)); if (!sound) stop(); else if (playing) speakScene(); } } }, icon('sound'));
  const btnCc = h('button.lx-icon-btn', { 'aria-label': 'Subtítulos', 'aria-pressed': 'true', on: { click: () => { cc = !cc; caption.hidden = !cc; btnCc.setAttribute('aria-pressed', String(cc)); } } }, icon('cc'));
  const btnRestart = h('button.lx-icon-btn', { 'aria-label': 'Reiniciar', on: { click: () => { elapsed = 0; sceneIdx = -1; end.hidden = true; if (!playing) toggle(); else tick(performance.now()); } } }, icon('restart'));
  const btnFull = h('button.lx-icon-btn', { 'aria-label': 'Pantalla completa', on: { click: () => { const f = player.requestFullscreen || player.webkitRequestFullscreen; if (document.fullscreenElement) document.exitFullscreen(); else f?.call(player); } } }, icon('full'));
  const range = h('input.lx-tr-range', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Progreso del tráiler', on: { input: () => { elapsed = range.value / 1000 * total; sceneIdx = -1; render(true); } } });
  const end = h('div.lx-tr-end', { hidden: true },
    h('button.lx-btn.lx-btn-ghost', { on: { click: () => { ctx.scrollTo('demo'); ctx.startDemo(); track('demo_started', { from: 'trailer' }); } } }, 'Probar una lección'),
    h('button.lx-btn.lx-btn-primary', { on: { click: () => ctx.buy('trailer-end') } }, 'Comenzar por ' + money(p.offer.introductoryPriceCents, p.currency)));
  const controls = h('div.lx-tr-controls', {}, btnPlay, range, btnSound, btnCc, btnRestart, btnFull);
  const player = h('div.lx-tr', { 'data-state': 'idle' }, h('div.lx-tr-stage', {}, ...frames), h('div.lx-tr-shade', { 'aria-hidden': 'true' }), caption, bigPlay, label, end, controls);
  function speakScene() { if (sound && sceneIdx >= 0) say(scenes[sceneIdx].lines.join(' '), { lang: 'es-US', key: 'trailer-' + sceneIdx }); }
  function render(seek) {
    let acc = 0, i = 0; for (; i < scenes.length - 1 && elapsed >= acc + scenes[i].dur; i++) acc += scenes[i].dur;
    if (i !== sceneIdx) {
      sceneIdx = i; frames.forEach((f, k) => { if (!f.src && Math.abs(k - i) <= 1) f.src = f.dataset.src; f.classList.toggle('on', k === i); });
      caption.textContent = scenes[i].lines.join(' '); if (playing && !seek) speakScene(); else if (seek) stop();
    }
    range.value = String(Math.round(elapsed / total * 1000));
    const pct = elapsed / total * 100; for (const m of [25, 50, 75]) if (pct >= m && !marks.has(m)) { marks.add(m); track('trailer_progress', { percent: m }); }
  }
  function tick(now) { if (!playing) return; elapsed += (now - last) / 1000; last = now; if (elapsed >= total) { elapsed = total; render(); finish(); return; } render(); raf = requestAnimationFrame(tick); }
  function finish() { playing = false; player.dataset.state = 'ended'; btnPlay.replaceChildren(icon('play')); btnPlay.setAttribute('aria-label', 'Reproducir'); end.hidden = false; if (!marks.has(100)) { marks.add(100); track('trailer_completed'); track('trailer_progress', { percent: 100 }); } }
  function toggle() {
    if (playing) { playing = false; cancelAnimationFrame(raf); stop(); player.dataset.state = 'paused'; btnPlay.replaceChildren(icon('play')); btnPlay.setAttribute('aria-label', 'Reproducir'); return; }
    if (elapsed >= total) { elapsed = 0; sceneIdx = -1; }
    if (!started) { started = true; track('trailer_started'); }
    playing = true; end.hidden = true; player.dataset.state = 'playing'; btnPlay.replaceChildren(icon('pause')); btnPlay.setAttribute('aria-label', 'Pausar');
    last = performance.now(); sceneIdx = -1; render(); raf = requestAnimationFrame(tick);
  }
  document.addEventListener('fullscreenchange', () => document.body.toggleAttribute('data-fullscreen', !!document.fullscreenElement));
  render(true); caption.textContent = scenes[0].lines[0];
  return section('trailer', { eyebrow: 'Tráiler', title: t.title, cls: 'lx-trailer' }, h('div', { 'data-reveal': '' }, player), h('p.lx-tr-more', {}, h('a.lx-link', { href: t.fullFilm }, 'Ver la versión larga del tráiler')));
}

export function closing(p, ctx) {
  const c = p.closing;
  return h('section.lx-closing', { id: 'cierre', 'aria-label': c.title },
    h('img.lx-closing-img', { src: ctx.asset(c.image), alt: '', loading: 'lazy', decoding: 'async' }), h('div.lx-closing-shade', { 'aria-hidden': 'true' }),
    h('div.lx-wrap.lx-closing-copy', { 'data-reveal': '' }, h('h2.lx-display', { text: c.title }), h('p.lx-lede', { text: c.text }),
      h('button.lx-btn.lx-btn-primary', { 'data-final-cta': '', on: { click: () => ctx.buy('closing') } }, h('span', { text: c.cta }), icon('arrow', 18)),
      h('p.lx-renewal', { text: p.offer.renewalNote })));
}

/** In-page reader for the subscription and cancellation policies (also printable/copyable: plain text). */
export function openLegal(title, paragraphs) {
  const last = document.activeElement;
  const close = () => { wrap.remove(); document.body.removeAttribute('data-sheet-open'); removeEventListener('keydown', onKey); last?.focus?.(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const btn = h('button.lx-icon-btn.lx-sheet-close', { 'aria-label': 'Cerrar', on: { click: close } }, icon('close'));
  const wrap = h('div.lx-sheet.open', {}, h('div.lx-sheet-scrim', { on: { click: close } }),
    h('div.lx-sheet-panel', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, btn, h('div.lx-sheet-body', {}, h('h2.lx-sheet-title', { text: title }), ...paragraphs.map(t => h('p.lx-sub', { text: t })))));
  document.body.append(wrap); document.body.setAttribute('data-sheet-open', '1'); addEventListener('keydown', onKey); btn.focus();
}

export function footer(p, ctx) {
  const l = p.legal, mail = 'mailto:' + l.support;
  const link = (text, attrs) => h('li', {}, h('a.lx-foot-link', attrs, text));
  const btn = (text, fn) => h('li', {}, h('button.lx-foot-link', { on: { click: fn } }, text));
  return h('footer.lx-footer', {}, h('div.lx-wrap', {},
    h('p.lx-foot-brand', { text: p.brand }),
    h('ul.lx-foot-links', {},
      link('Términos y condiciones', { href: l.terms }), link('Política de privacidad', { href: l.privacy }),
      btn('Política de suscripción', () => openLegal('Política de suscripción', l.subscription)),
      btn('Cancelación y reembolsos', () => openLegal('Cancelación y reembolsos', l.cancellation)),
      link('Contacto', { href: mail + '?subject=' + encodeURIComponent(p.name) }), link('Soporte', { href: mail + '?subject=' + encodeURIComponent('Soporte · ' + p.name) }),
      link('Iniciar sesión', { href: '../../?from=academy-trailer' })),
    h('p.lx-fine', { text: '© ' + new Date().getFullYear() + ' ' + p.brand + '. ' + p.offer.legalNote })));
}

/** Mobile purchase bar: visible once the hero CTA has left the screen; hidden near the final CTA, with the sheet open
 *  or in fullscreen (CSS). Logic ported from Kelo Diamonds StickyBuyBar.jsx, without React. */
export function stickyBar(p, ctx) {
  const bar = h('div.lx-sticky', { 'aria-hidden': 'true', 'data-testid': 'sticky' },
    h('div.lx-sticky-price', {}, h('span', { text: p.offer.introductoryDays + ' días por' }), h('strong', { text: money(p.offer.introductoryPriceCents, p.currency) }), h('small', { text: 'luego ' + money(p.offer.recurringPriceCents, p.currency) + '/mes' })),
    h('button.lx-btn.lx-btn-primary', { tabindex: '-1', on: { click: () => ctx.buy('sticky') } }, 'Empezar'));
  let heroOut = false, finalIn = false;
  const set = () => { const show = heroOut && !finalIn; bar.classList.toggle('show', show); bar.setAttribute('aria-hidden', String(!show)); bar.querySelector('button').tabIndex = show ? 0 : -1; };
  queueMicrotask(() => {
    const heroCta = document.querySelector('[data-testid=hero-cta]'), finalCta = document.querySelector('[data-final-cta]');
    if (!('IntersectionObserver' in globalThis)) return;
    if (heroCta) new IntersectionObserver(([e]) => { heroOut = !e.isIntersecting && e.boundingClientRect.top < 0; set(); }).observe(heroCta);
    if (finalCta) new IntersectionObserver(([e]) => { finalIn = e.isIntersecting; set(); }).observe(finalCta);
  });
  return bar;
}
