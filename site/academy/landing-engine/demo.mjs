// KELO Landing Engine · playable demo: 3 short exercises from product.json (no account, no paid API).
// Audio: pre-generated kelo-visual clips via speaker.mjs.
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
    return [h('h3.lx-h3', { text: 'Acabas de aprender tu primera frase de trabajo.' }), h('p.lx-muted', { text: got.join(' · ') + '.' }),
      h('button.lx-btn.lx-btn-primary.lx-btn-wide', { on: { click: () => ctx.buy('demo-finish') } }, 'Seguir aprendiendo por ' + money(p.offer.introductoryPriceCents, p.currency)),
      h('a.lx-link', { href: d.fullLesson }, 'Abrir la lección 1 del curso')];
  }
  ctx.startDemo = () => { if (step === 0) stage.querySelector('.lx-word')?.focus({ preventScroll: true }); };
  go(0);
  return section('demo', { eyebrow: 'Pruébalo gratis', title: d.title, subtitle: d.subtitle, cls: 'lx-demo' }, h('div', { 'data-reveal': '' }, app));
}
