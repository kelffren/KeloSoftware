// KELO Landing Engine · learning sections: playable demo, real-life situations, product tour (real screenshots),
// learning method (examples read live from the real kelo-learn lesson files) and the 30-day plan (real course lessons).
import { h, icon, money, section } from './core.mjs';
import { track } from './analytics.mjs';
import { say, stop, playing } from './speaker.mjs';

/* ---------------- Demo: 3 exercises, no account, no paid API ---------------- */
export function demo(p, ctx) {
  const d = p.demo, steps = 3; let step = 0; const done = { word: false, choice: false, build: false };
  const fill = h('span'); const bar = h('div.lx-demo-bar', { role: 'progressbar', 'aria-label': 'Progreso de la práctica', 'aria-valuemin': 0, 'aria-valuemax': steps, 'aria-valuenow': 0 }, fill);
  const counter = h('span.lx-demo-count'); const stage = h('div.lx-demo-stage', { tabindex: '-1' }); const foot = h('div.lx-demo-foot');
  const app = h('div.lx-demo-app', { 'data-testid': 'demo' }, h('div.lx-demo-top', {}, bar, counter), stage, foot);
  const progress = n => { fill.style.width = (n / steps * 100) + '%'; bar.setAttribute('aria-valuenow', String(n)); };
  const next = h('button.lx-btn.lx-btn-primary.lx-btn-wide', { hidden: true, on: { click: () => go(step + 1) } }, h('span', { text: 'Continuar' }), icon('arrow', 18));
  foot.append(next);
  const audioBtn = (text, rate, label) => {
    const key = text + '@' + rate;
    const b = h('button.lx-chip-btn', { 'aria-label': label + ': escuchar', on: { click: async () => {
      if (playing() === key) { stop(); return; }
      track('demo_audio_played', { rate }); b.classList.add('on'); b.replaceChildren(icon('pause', 16), label);
      await say(text, { rate, key }); b.classList.remove('on'); b.replaceChildren(icon('sound', 16), label);
    } } }, icon('sound', 16), label);
    return b;
  };
  function go(n) {
    stop(); step = n; next.hidden = true; counter.textContent = n < steps ? 'Ejercicio ' + (n + 1) + ' de ' + steps : 'Completado';
    stage.replaceChildren(...[ex1, ex2, ex3, finish][n]()); stage.classList.remove('enter'); void stage.offsetWidth; stage.classList.add('enter');
    if (n > 0) stage.focus({ preventScroll: true });
  }
  function ex1() {
    const explain = h('div.lx-gloss', { 'aria-live': 'polite' }, h('p.lx-muted', { text: 'Toca una palabra para ver qué significa en esta frase.' }));
    const words = d.glossary.map(g => h('button.lx-word', { on: { click: e => {
      sentence.querySelectorAll('.lx-word').forEach(w => w.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true');
      explain.replaceChildren(h('p.lx-gloss-w', { text: g.w }), h('p', { text: g.m }));
      track('demo_word_clicked', { word: g.w }); if (!done.word) { done.word = true; progress(1); next.hidden = false; }
    } }, 'aria-pressed': 'false' }, g.w));
    const sentence = h('p.lx-sentence', { lang: 'en' }, ...words, h('span', { text: '.' }));
    const trans = h('div.lx-trans', { hidden: true }, h('p', {}, h('strong', { text: 'Traducción natural: ' }), d.translation.natural), h('p', {}, h('strong', { text: 'Traducción estructural: ' }), d.translation.structural));
    const tBtn = h('button.lx-link-btn', { 'aria-expanded': 'false', on: { click: () => { trans.hidden = !trans.hidden; tBtn.textContent = trans.hidden ? 'Ver traducción' : 'Ocultar traducción'; tBtn.setAttribute('aria-expanded', String(!trans.hidden)); } } }, 'Ver traducción');
    return [h('p.lx-demo-scene', { text: d.scene }), sentence, h('div.lx-row', {}, audioBtn(d.sentence, 1, 'Normal'), audioBtn(d.sentence, 0.7, 'Lenta'), tBtn), trans, explain];
  }
  function ex2() {
    const fb = h('div.lx-feedback', { 'aria-live': 'polite' });
    const opts = d.options.map((o, i) => h('button.lx-option', { on: { click: e => {
      const ok = i === d.answer, b = e.currentTarget; track('demo_answer_submitted', { exercise: 'choice', correct: ok });
      if (ok) { b.classList.add('ok'); opts.forEach(x => x.disabled = true); fb.className = 'lx-feedback ok'; fb.textContent = 'Correcto. ' + d.explain; done.choice = true; progress(2); next.hidden = false; ctx.sfx?.('ok'); }
      else { b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 900); fb.className = 'lx-feedback bad'; fb.textContent = d.wrong[i] + ' Prueba otra vez.'; }
    } } }, h('span.lx-option-key', { text: 'ABC'[i] }), h('span', { text: o })));
    return [h('p.lx-demo-q', { text: d.question }), h('p.lx-sentence.small', { lang: 'en', text: d.sentence }), h('div.lx-options', {}, ...opts), fb];
  }
  function ex3() {
    const target = d.build.replace(/[.?!]$/, '').split(' '), punct = d.build.slice(target.join(' ').length);
    const order = [3, 0, 5, 1, 4, 2, 6, 7]; const pool = [...target, ...d.extra]; const tiles = order.filter(i => i < pool.length).map(i => pool[i]);
    let picked = []; const fb = h('div.lx-feedback', { 'aria-live': 'polite' });
    const zone = h('div.lx-zone', { 'aria-label': 'Tu frase' }); const bank = h('div.lx-bank');
    const paint = () => {
      zone.replaceChildren(...(picked.length ? picked.map(i => h('span.lx-tile.placed', { text: tiles[i] })) : [h('span.lx-muted', { text: 'Toca las palabras en orden.' })]));
      bank.replaceChildren(...tiles.map((w, i) => h('button.lx-tile', { disabled: picked.includes(i), on: { click: () => { picked.push(i); paint(); } } }, w)));
    };
    const undo = h('button.lx-chip-btn', { on: { click: () => { picked.pop(); paint(); } } }, icon('undo', 16), 'Deshacer');
    const reset = h('button.lx-chip-btn', { on: { click: () => { picked = []; fb.textContent = ''; paint(); } } }, icon('restart', 16), 'Reiniciar');
    const check = h('button.lx-btn.lx-btn-primary', { on: { click: () => {
      const ok = picked.map(i => tiles[i]).join(' ') === target.join(' '); track('demo_answer_submitted', { exercise: 'build', correct: ok });
      if (ok) { fb.className = 'lx-feedback ok'; fb.textContent = 'Correcto: «' + d.build + '» Me gustaría solicitarlo.'; done.build = true; progress(3); check.disabled = true; next.hidden = false; }
      else { fb.className = 'lx-feedback bad'; fb.textContent = 'Casi. Empieza por «I», luego «would like» y termina con «to apply».'; }
    } } }, 'Comprobar');
    paint();
    return [h('p.lx-demo-q', { text: 'Arma la frase: «Me gustaría solicitarlo.»' }), zone, bank, h('div.lx-row', {}, undo, reset, check), h('p.lx-muted.small', { text: 'Termina con: ' + (punct || '.') }), fb];
  }
  function finish() {
    track('demo_completed'); progress(steps);
    const got = [done.word && 'Una expresión laboral practicada', done.choice && 'Una actividad de comprensión completada', done.build && 'Una oración construida'].filter(Boolean);
    return [h('div.lx-done-mark', { 'aria-hidden': 'true' }, icon('check', 28)), h('h3.lx-h3', { text: '¡Acabas de completar tu primera práctica de inglés!' }), h('ul.lx-checks', {}, ...got.map(g => h('li', {}, icon('check', 16), g))),
      h('button.lx-btn.lx-btn-primary.lx-btn-wide', { on: { click: () => ctx.buy('demo-finish') } }, 'Quiero seguir aprendiendo por ' + money(p.offer.introductoryPriceCents, p.currency)),
      h('button.lx-btn.lx-btn-ghost.lx-btn-wide', { on: { click: () => ctx.scrollTo('producto') } }, 'Explorar el programa'),
      h('a.lx-link', { href: d.fullLesson }, 'Abrir la lección 1 del curso')];
  }
  ctx.startDemo = () => { if (step === 0) stage.querySelector('.lx-word')?.focus({ preventScroll: true }); };
  go(0);
  return section('demo', { eyebrow: 'Pruébalo ahora', title: d.title, subtitle: d.subtitle, cls: 'lx-demo' }, h('div', { 'data-reveal': '' }, app));
}

/* ---------------- Real-life situations ---------------- */
export function situations(p, ctx) {
  const detail = h('div.lx-sit-detail', { 'aria-live': 'polite', hidden: true });
  const cards = p.situations.cards.map(c => h('button.lx-sit', { 'aria-expanded': 'false', 'aria-controls': 'lx-sit-detail', on: { click: e => open(c, e.currentTarget) } },
    h('img', { src: ctx.asset(c.image), alt: '', loading: 'lazy', decoding: 'async', width: 720, height: 540 }),
    h('span.lx-sit-copy', {}, h('span.lx-sit-title', { text: c.title }), h('span.lx-sit-phrase', { lang: 'en', text: '«' + c.phrase + '»' }), h('span.lx-sit-act', {}, 'Practicar', icon('chevron', 14)))));
  detail.id = 'lx-sit-detail';
  function open(c, btn) {
    stop(); cards.forEach(b => b.setAttribute('aria-expanded', String(b === btn)));
    const fb = h('p.lx-feedback', { 'aria-live': 'polite' });
    const lines = c.dialogue.map(([who, en, es]) => h('div.lx-line' + (who === 'You' ? '.you' : ''), {}, h('span.lx-who', { text: who === 'You' ? 'Tú' : 'Ellos' }),
      h('p', { lang: 'en', text: en }), h('p.lx-muted', { text: es }), h('button.lx-icon-btn.small', { 'aria-label': 'Escuchar: ' + en, on: { click: () => say(en) } }, icon('sound', 16))));
    const pr = c.practice, opts = pr.options.map((o, i) => h('button.lx-option', { on: { click: e => { const ok = i === pr.answer; e.currentTarget.classList.add(ok ? 'ok' : 'bad'); fb.className = 'lx-feedback ' + (ok ? 'ok' : 'bad'); fb.textContent = ok ? 'Correcto.' : 'No exactamente. Prueba la otra.'; } } }, h('span', { text: o })));
    detail.replaceChildren(h('div.lx-sit-head', {}, h('h3.lx-h3', { text: c.title }), h('button.lx-icon-btn', { 'aria-label': 'Cerrar', on: { click: () => { detail.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); } } }, icon('close'))),
      h('p.lx-big-phrase', { lang: 'en', text: c.phrase }), h('p.lx-muted', { text: c.es }), h('div.lx-dialog', {}, ...lines), h('p.lx-demo-q', { text: pr.q }), h('div.lx-options', {}, ...opts), fb);
    detail.hidden = false; track('situation_opened', { id: c.id }); detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  return section('situaciones', { eyebrow: 'Para tu vida real', title: p.situations.title, cls: 'lx-situations' }, h('div.lx-rail', { role: 'list', 'data-reveal': '' }, ...cards.map(c => h('div', { role: 'listitem' }, c))), detail);
}

/* ---------------- Product tour: real screenshots ---------------- */
export function product(p, ctx) {
  const f = p.product.features; let cur = 0;
  const img = h('img.lx-phone-shot', { src: ctx.asset(f[0].shot), alt: 'Captura real: ' + f[0].title, width: 390, height: 844, loading: 'lazy', decoding: 'async' });
  const t = h('h3.lx-h3'), b = h('p.lx-benefit'), d = h('p.lx-muted');
  const tabs = f.map((x, i) => h('button.lx-tab', { role: 'tab', id: 'lx-tab-' + x.id, 'aria-selected': String(i === 0), tabindex: i === 0 ? 0 : -1, on: { click: () => sel(i), keydown: e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (cur + (e.key === 'ArrowRight' ? 1 : f.length - 1)) % f.length; sel(n); tabs[n].focus(); } } } }, x.title));
  function sel(i) {
    cur = i; const x = f[i]; tabs.forEach((tb, k) => { tb.setAttribute('aria-selected', String(k === i)); tb.tabIndex = k === i ? 0 : -1; });
    img.classList.add('swap'); setTimeout(() => { img.src = ctx.asset(x.shot); img.alt = 'Captura real: ' + x.title; img.classList.remove('swap'); }, 120);
    t.textContent = x.title; b.textContent = x.benefit; d.textContent = x.text; track('feature_viewed', { id: x.id });
  }
  t.textContent = f[0].title; b.textContent = f[0].benefit; d.textContent = f[0].text;
  return section('producto', { eyebrow: 'El producto', title: p.product.title, subtitle: 'Capturas reales de la academia.', cls: 'lx-product' },
    h('div.lx-product-grid', { 'data-reveal': '' }, h('div.lx-phone', {}, h('div.lx-phone-screen', {}, img)), h('div.lx-product-copy', {}, h('div.lx-tabs', { role: 'tablist', 'aria-label': 'Funciones' }, ...tabs), h('div.lx-feature', { role: 'tabpanel', 'aria-live': 'polite' }, t, b, d))));
}

/* ---------------- Method: examples come from the real lesson files ---------------- */
function exampleOf(ex) {
  if (!ex) return null;
  if (ex.type === 'cinematic-scene') return [ex.place, ex.narration, ex.prompt + ' → ' + ex.options[ex.answer]];
  if (ex.type === 'minimal-pairs') return [ex.prompt, ex.rounds.slice(0, 2).map(r => r.a + ' / ' + r.b).join(' · ')];
  if (ex.type === 'reconstruct') return [ex.prompt, '→ ' + ex.answer];
  if (ex.type === 'listen-select') return ['Oyes: «' + ex.say + '»', '→ ' + ex.options[ex.answer ?? 0]];
  if (ex.type === 'chat-sim') return [ex.prompt, (ex.contact?.name ? ex.contact.name + ': ' : '') + (ex.context?.[0]?.text || '')];
  if (ex.type === 'choice') return [ex.prompt, '→ ' + ex.options[ex.answer]];
  return [ex.prompt || ex.title];
}
export function method(p, ctx) {
  const items = p.method.stages.map((s, i) => {
    const body = h('div.lx-step-body', { hidden: true }, h('p', {}, h('strong', { text: 'Qué haces: ' }), s.does), h('p', {}, h('strong', { text: 'Qué desarrollas: ' }), s.skill), h('div.lx-example', {}, h('p.lx-muted', { text: s.lesson ? 'Cargando un ejemplo real…' : 'Repaso espaciado: 1, 2, 4 y 8 días después de aprender la frase.' })));
    const btn = h('button.lx-step', { 'aria-expanded': 'false', on: { click: async () => {
      const open = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(open)); body.hidden = !open;
      if (open && s.lesson && !body.dataset.loaded) {
        body.dataset.loaded = '1';
        try { const l = await (await fetch(ctx.lessonsBase + s.lesson + '.json')).json(); const ex = l.exercises.find(e => e.type === s.type); const lines = exampleOf(ex) || ['—'];
          body.querySelector('.lx-example').replaceChildren(h('p.lx-ex-src', { text: 'Ejemplo real · ' + l.title }), ...lines.map(x => h('p', { text: x }))); }
        catch { body.querySelector('.lx-example').replaceChildren(h('p.lx-muted', { text: 'No se pudo cargar el ejemplo. Inténtalo de nuevo.' })); delete body.dataset.loaded; }
      }
    } } }, h('span.lx-step-n', { text: String(i + 1).padStart(2, '0') }), h('span.lx-step-t', { text: s.title }), h('span.lx-step-i', {}, icon('plus', 18)));
    return h('li.lx-step-item', {}, btn, body);
  });
  return section('metodo', { eyebrow: 'El método', title: p.method.title, cls: 'lx-method' }, h('ol.lx-steps', { 'data-reveal': '' }, ...items));
}

/* ---------------- 30-day plan from the real course ---------------- */
export function plan(p, ctx) {
  const days = ctx.planDays || [];
  const weeks = p.plan.weeks.map((w, i) => {
    const from = i * 7 + 1, to = i === 3 ? 30 : from + 6, ds = days.filter(d => d.day >= from && d.day <= to);
    const lessons = ds.flatMap(d => d.items), mins = ds.reduce((n, d) => n + d.minutes, 0), ex = lessons[0];
    const body = h('div.lx-week-body', { hidden: true },
      h('ul.lx-goals', {}, ...w.goals.map(g => h('li', { text: g }))),
      h('p.lx-muted', { text: 'Días ' + from + '–' + to + ' · ' + lessons.length + ' lecciones del curso + repasos · unos ' + mins + ' min en total' }),
      lessons.length ? h('p.lx-week-lessons', { text: lessons.map(l => l.title).join(' · ') }) : null,
      ex ? h('a.lx-link', { href: ex.href ? ctx.academyBase + ex.href.replace(/^\.\//, '') : ctx.academyBase + '?view=ganar-mas' }, 'Ver una lección de ejemplo: ' + ex.title) : null);
    const btn = h('button.lx-week', { 'aria-expanded': 'false', on: { click: () => { const o = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(o)); body.hidden = !o; } } }, h('span.lx-week-dot', { 'aria-hidden': 'true' }), h('span', { text: w.title }), h('span.lx-step-i', {}, icon('plus', 18)));
    return h('li.lx-week-item', {}, btn, body);
  });
  return section('plan', { eyebrow: '30 días', title: p.plan.title, subtitle: p.plan.subtitle, cls: 'lx-plan' }, h('ol.lx-timeline', { 'data-reveal': '' }, ...weeks), h('p.lx-fine', { text: p.plan.note }));
}
