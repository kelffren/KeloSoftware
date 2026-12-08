// KELO Landing Engine · the proof. A fresh 60-second micro-lesson on every visit: 4 exercises of different types
// (listen, choose, build, speak, match) drawn at random from product.demo.pool, never the same set twice in a row.
// Audio: pre-generated kelo-visual clips via speaker.mjs (browser voice as fallback); correct/wrong/finish sounds are
// the Academy's own (../sfx.mjs). No account, no paid API, nothing heavy: all of it is text + on-demand audio.
import { h, icon, money, section } from './core.mjs';
import { track } from './analytics.mjs';
import { say, stop } from './speaker.mjs';
import { sfx } from '../sfx.mjs';
import { pickSession, shuffle } from './demo-pick.mjs';

const LABEL = { listen: 'Escucha', choose: 'Elige', build: 'Arma la frase', speak: 'Dilo en voz alta', match: 'Une' };
const norm = s => s.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);

const LAST = 'kelo.demo.last';
const readLast = () => { try { return localStorage.getItem(LAST) || ''; } catch { return ''; } };
const saveLast = set => { try { localStorage.setItem(LAST, set.map(x => x.id).sort().join(',')); } catch {} };

export function demo(p, ctx) {
  const d = p.demo, n = d.perSession || 4;
  let set = [], step = 0, xp = 0, tries = 0;
  const dots = h('div.lx-dots', { role: 'progressbar', 'aria-label': 'Progreso de la lección', 'aria-valuemin': 0, 'aria-valuemax': n, 'aria-valuenow': 0 });
  const xpEl = h('span.lx-xp', { 'aria-live': 'polite' });
  const type = h('span.lx-demo-type');
  const stage = h('div.lx-demo-stage', { tabindex: '-1' });
  const next = h('button.lx-btn.lx-btn-primary.lx-btn-wide.lx-next', { hidden: true, on: { click: () => go(step + 1) } }, h('span', { text: 'Siguiente' }), icon('arrow', 18));
  const app = h('div.lx-demo-app', { 'data-testid': 'demo' }, h('div.lx-demo-top', {}, dots, xpEl), type, stage, next);

  const paintTop = () => {
    dots.replaceChildren(...Array.from({ length: n }, (_, i) => h('span', { class: i < step ? 'done' : i === step ? 'now' : '' })));
    dots.setAttribute('aria-valuenow', String(Math.min(step, n))); xpEl.textContent = xp + ' XP';
  };
  const bump = el => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
  const audio = (text, label = 'Escuchar', big = false) => {
    const b = h(big ? 'button.lx-play' : 'button.lx-chip-btn', { 'aria-label': label, on: { click: async () => {
      track('demo_audio_played'); b.classList.add('on'); await say(text, { key: text }); b.classList.remove('on');
    } } }, icon('sound', big ? 28 : 16), big ? null : label);
    return b;
  };
  const slow = text => h('button.lx-chip-btn', { on: { click: () => say(text, { rate: 0.7, key: text + '@slow' }) } }, icon('sound', 16), 'Lenta');

  // Correct/incorrect → instant feedback, then the "aha" that makes the exercise worth it.
  function resolve(ok, lesson, fb) {
    track('demo_answer_submitted', { lesson: lesson.id, type: lesson.type, correct: ok });
    if (!ok) { tries++; sfx('kelo.sfx.wrong'); app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake'); return false; }
    const gain = tries ? 5 : 10; xp += gain; tries = 0; sfx('kelo.sfx.correct'); paintTop(); bump(xpEl);
    fb.replaceChildren(h('p.lx-aha-k', {}, icon('check', 16), '+' + gain + ' XP · ' + lesson.title), h('p.lx-aha', { text: lesson.explain }));
    fb.hidden = false; next.hidden = false; next.querySelector('span').textContent = step === n - 1 ? 'Ver lo que aprendiste' : 'Siguiente';
    requestAnimationFrame(() => next.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    return true;
  }
  const aha = () => h('div.lx-aha-box', { hidden: true, 'aria-live': 'polite' });

  function options(lesson, opts, answer, fb, { lang } = {}) {
    let over = false;
    return h('div.lx-options', {}, ...opts.map((o, i) => h('button.lx-option', { lang, on: { click: e => {
      if (over) return; const b = e.currentTarget, ok = i === answer;
      b.classList.add(ok ? 'ok' : 'bad'); bump(b);
      if (ok) { over = true; b.parentElement.querySelectorAll('.lx-option').forEach(x => { if (x !== b) x.disabled = true; }); }
      else { b.disabled = true; }
      resolve(ok, lesson, fb);
    } } }, h('span', { text: o }))));
  }

  const R = {
    choose(l) {
      const fb = aha();
      return [h('p.lx-demo-q', { text: l.prompt }), l.say ? h('div.lx-row', {}, audio(l.say)) : null, options(l, l.options, l.answer, fb, { lang: l.options.includes(l.say) ? 'en' : undefined }), fb];
    },
    listen(l) {
      const v = shuffle(l.variants)[0], fb = aha();
      const play = audio(v.say, 'Escuchar', true);
      if (step > 0) setTimeout(() => { if (stage.contains(play)) play.click(); }, 300); // after a tap only (autoplay rules)
      return [h('p.lx-demo-q', { text: l.prompt }), h('div.lx-listen', {}, play, slow(v.say)), options(l, l.options, v.answer, fb), fb];
    },
    build(l) {
      const phrase = Array.isArray(l.answer), target = phrase ? l.answer : l.answer.replace(/[.?!]$/, '').split(' ');
      const end = phrase ? '' : (l.answer.match(/[.?!]$/) || [''])[0];
      const tiles = shuffle([...target, ...(l.extra || [])]); let picked = [], over = false; const fb = aha();
      const zone = h('div.lx-zone', { 'aria-label': 'Tu respuesta', lang: 'en' }); const bank = h('div.lx-bank', { lang: 'en' });
      const paint = () => {
        zone.replaceChildren(...(picked.length ? picked.map((ti, k) => h('button.lx-tile.placed', { on: { click: () => { if (!over) { picked.splice(k, 1); paint(); } } } }, tiles[ti])) : [h('span.lx-muted.small', { text: phrase ? 'Toca las frases en orden' : 'Toca las palabras en orden' })]));
        bank.replaceChildren(...tiles.map((t, i) => h('button.lx-tile', { disabled: picked.includes(i) || over, on: { click: () => { picked.push(i); paint(); check(); } } }, t)));
      };
      const check = () => {
        if (picked.length !== target.length) return;
        const ok = picked.map(i => tiles[i]).join(' ') === target.join(' ');
        if (ok) { over = true; zone.classList.add('ok'); paint(); resolve(true, l, fb); say(phrase ? target.join(' ') : l.answer, { key: 'build' }); }
        else { zone.classList.add('bad'); resolve(false, l, fb); setTimeout(() => { zone.classList.remove('bad'); picked = []; paint(); }, 650); }
      };
      paint();
      return [h('p.lx-demo-q', { text: l.prompt }), zone, bank, end ? h('p.lx-muted.small', { text: 'Termina con «' + end + '»' }) : null, fb];
    },
    match(l) {
      const fb = aha(); let sel = null, left = l.pairs.length;
      const en = shuffle(l.pairs.map((x, i) => [x[0], i])), es = shuffle(l.pairs.map((x, i) => [x[1], i]));
      const btn = ([t, i], side) => h('button.lx-match', { lang: side === 'en' ? 'en' : undefined, 'data-i': i, 'data-side': side, on: { click: e => {
        const b = e.currentTarget;
        if (!sel || sel.dataset.side === side) { sel?.classList.remove('sel'); sel = b; b.classList.add('sel'); if (side === 'en') say(t, { key: t }); return; }
        const ok = sel.dataset.i === b.dataset.i;
        if (ok) { [sel, b].forEach(x => { x.classList.remove('sel'); x.classList.add('ok'); x.disabled = true; bump(x); }); sel = null; sfx('kelo.sfx.correct'); if (--left === 0) resolve(true, l, fb); }
        else { const a = sel; [a, b].forEach(x => x.classList.add('bad')); sel = null; a.classList.remove('sel'); tries++; sfx('kelo.sfx.wrong'); setTimeout(() => [a, b].forEach(x => x.classList.remove('bad')), 500); }
      } } }, t);
      return [h('p.lx-demo-q', { text: l.prompt }), h('div.lx-match-grid', {}, h('div', {}, ...en.map(x => btn(x, 'en'))), h('div', {}, ...es.map(x => btn(x, 'es')))), fb];
    },
    speak(l) {
      const fb = aha(), SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
      const heard = h('p.lx-muted.small', { 'aria-live': 'polite' }); let over = false, SRoff = false;
      const finish = () => { if (!over) { over = true; resolve(true, l, fb); } };
      const mic = h('button.lx-btn.lx-btn-ghost.lx-mic', { on: { click: () => {
        if (!SR) { finish(); return; }
        const r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 3;
        mic.classList.add('on'); heard.textContent = 'Te escucho…';
        r.onresult = e => {
          const alts = [...e.results[0]].map(a => a.transcript), want = norm(l.phrase);
          const best = Math.max(...alts.map(a => { const got = norm(a); return want.filter(w => got.includes(w)).length / want.length; }));
          heard.textContent = 'Oí: «' + alts[0] + '»';
          if (best >= 0.6) finish(); else { tries++; heard.textContent += '. Casi: escúchala otra vez y repite.'; }
        };
        r.onerror = () => { heard.textContent = 'No pude usar el micrófono. Dila en voz alta y toca «Ya lo dije».'; mic.lastChild.textContent = 'Ya lo dije'; SRoff = true; };
        r.onend = () => mic.classList.remove('on');
        if (SRoff) { finish(); return; } try { r.start(); } catch { finish(); }
      } } }, icon('sound', 18), h('span', { text: SR ? 'Tocar y decirlo' : 'Ya lo dije' }));
      return [h('p.lx-demo-q', { text: l.prompt }), h('p.lx-say', { lang: 'en', text: l.phrase }), h('p.lx-muted', { text: l.meaning }),
        h('div.lx-row', {}, audio(l.phrase), slow(l.phrase)), mic, heard, fb];
    },
  };

  function go(k) {
    stop(); step = k; tries = 0; next.hidden = true; paintTop();
    const l = set[k];
    type.textContent = l ? (k + 1) + ' de ' + n + ' · ' + LABEL[l.type] : ''; type.hidden = !l;
    stage.replaceChildren(...(l ? R[l.type](l) : end()).filter(Boolean));
    stage.dataset.lesson = l?.id || 'end'; stage.dataset.type = l?.type || 'end';
    stage.classList.remove('enter'); void stage.offsetWidth; stage.classList.add('enter');
    if (k > 0) { stage.focus({ preventScroll: true }); toApp(); }
  }
  function toApp() {
    const top = app.getBoundingClientRect().top + scrollY - 64;
    scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function end() {
    track('demo_completed', { xp, lessons: set.map(x => x.id).join(',') }); sfx('kelo.sfx.finish');
    const locked = shuffle(d.pool.filter(x => !set.includes(x)))[0];
    return [
      h('h3.lx-h3.lx-end-t', { text: 'En un minuto aprendiste:' }),
      h('ul.lx-learned', {}, ...set.map(x => h('li', {}, icon('check', 18), h('span', { text: x.title })))),
      h('p.lx-end-use', { text: 'Esto lo usarás mañana en el trabajo.' }),
      h('p.lx-end-more', { text: 'El curso son ' + d.lessons + ' lecciones y ' + d.days + ' días como este: cortos, con audio y en español.' }),
      locked ? h('div.lx-locked', { 'aria-label': 'Siguiente lección, bloqueada' }, icon('lock', 18), h('div', {}, h('p.lx-locked-k', { text: 'Siguiente lección' }), h('p.lx-locked-t', { text: locked.title }))) : null,
      h('button.lx-btn.lx-btn-primary.lx-btn-wide', { 'data-testid': 'demo-buy', on: { click: () => { track('demo_cta_clicked'); ctx.buy('demo-finish'); } } }, 'Empezar por ' + money(p.offer.introductoryPriceCents, p.currency)),
      h('p.lx-fine', { text: p.hero.fine }),
      h('button.lx-text-link.lx-again', { 'data-testid': 'demo-again', on: { click: () => { track('demo_restarted'); fresh(); } } }, icon('restart', 16), 'Otra lección'),
    ];
  }
  function fresh() { set = pickSession(d.pool, n, readLast()); saveLast(set); xp = 0; go(0); app.dataset.set = set.map(x => x.id).join(','); }

  ctx.startDemo = () => { setTimeout(toApp, 0); stage.querySelector('button')?.focus({ preventScroll: true }); };
  fresh();
  const again = h('button.lx-text-link', { 'data-testid': 'demo-new', on: { click: () => { track('demo_restarted', { from: 'head' }); fresh(); } } }, icon('restart', 16), 'Otra lección');
  return section('demo', { eyebrow: 'La prueba · gratis', title: d.title, subtitle: d.subtitle, cls: 'lx-demo' }, h('div', { 'data-reveal': '' }, app, h('div.lx-demo-under', {}, again)));
}
