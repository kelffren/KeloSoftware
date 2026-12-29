import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isRelaxedMode,
  setRelaxedMode,
  computeQuestionSeconds,
  comboMultiplier,
  triggerFailImpact,
  createMissedQueue,
  readLightningRecord,
  saveLightningRecord,
  mountQuestionTimer,
} from '../site/academy/ganar-mas-presion.mjs';

function memStorage() {
  const m = {};
  return {
    getItem: k => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
  };
}

test('modo relajado apagado por defecto y persistido en localStorage', () => {
  const st = memStorage();
  assert.equal(isRelaxedMode(st), false);
  setRelaxedMode(true, st);
  assert.equal(isRelaxedMode(st), true);
  setRelaxedMode(false, st);
  assert.equal(isRelaxedMode(st), false);
});

test('tiempo adaptativo: generoso en días 1-3 y audio, ajustado por precisión reciente', () => {
  const day1Text = computeQuestionSeconds({ dayN: 1, isAudio: false, recentAccuracy: 0.75 });
  const day1Audio = computeQuestionSeconds({ dayN: 1, isAudio: true, recentAccuracy: 0.75 });
  const day5Text = computeQuestionSeconds({ dayN: 5, isAudio: false, recentAccuracy: 0.75 });
  const day5Fast = computeQuestionSeconds({ dayN: 5, isAudio: false, recentAccuracy: 0.95 });
  const day5Help = computeQuestionSeconds({ dayN: 5, isAudio: false, recentAccuracy: 0.4 });
  assert.ok(day1Text > day5Text);
  assert.equal(day1Audio - day1Text, 4);
  assert.ok(day5Fast < day5Text);
  assert.ok(day5Help > day5Text);
  assert.ok(day5Fast >= 8 && day1Audio <= 24);
});

test('multiplicador de combo: x2, x3 y x5 visibles', () => {
  assert.equal(comboMultiplier(0), 1);
  assert.equal(comboMultiplier(1), 1);
  assert.equal(comboMultiplier(2), 2);
  assert.equal(comboMultiplier(3), 3);
  assert.equal(comboMultiplier(4), 3);
  assert.equal(comboMultiplier(5), 5);
  assert.equal(comboMultiplier(8), 5);
});

test('fallo con impacto respeta error suave en Día 1 y modo relajado', () => {
  const st = memStorage();
  const d1 = triggerFailImpact({ root: null, host: null, dayN: 1, hadCombo: true, storage: st });
  assert.equal(d1.mode, 'soft-day1');
  assert.equal(d1.glass, false);
  assert.equal(d1.shook, false);

  const d2 = triggerFailImpact({ root: null, host: null, dayN: 2, hadCombo: true, storage: st });
  assert.equal(d2.mode, 'impact');
  assert.equal(d2.glass, true);

  setRelaxedMode(true, st);
  const rel = triggerFailImpact({ root: null, host: null, dayN: 2, hadCombo: true, storage: st });
  assert.equal(rel.mode, 'relaxed');
  assert.equal(rel.glass, false);
  assert.equal(rel.shook, false);
});

test('modo relajado desactiva la barra de tiempo por pregunta', () => {
  const st = memStorage();
  setRelaxedMode(true, st);
  const handle = mountQuestionTimer({ host: {}, totalSeconds: 12, storage: st });
  assert.equal(handle.active, false);
});

test('cola Salva tu puntuación deduplica preguntas y asigna XP recuperable', () => {
  const q = createMissedQueue();
  assert.equal(q.add({ prompt: 'P1', options: ['a', 'b'], correct: 0 }), true);
  assert.equal(q.add({ prompt: 'P1', options: ['a', 'b'], correct: 0 }), false);
  assert.equal(q.add({ prompt: 'P2', options: ['a', 'b'], correct: 1 }), true);
  assert.equal(q.size, 2);
  assert.equal(q.list()[0].xpRecover, 5);
});

test('ronda relámpago guarda récord personal y detecta cuando se bate', () => {
  const st = memStorage();
  assert.equal(readLightningRecord(st).best, 0);
  const r1 = saveLightningRecord(4, st);
  assert.equal(r1.beaten, true);
  assert.equal(r1.best, 4);
  const r2 = saveLightningRecord(3, st);
  assert.equal(r2.beaten, false);
  assert.equal(r2.best, 4);
  const r3 = saveLightningRecord(7, st);
  assert.equal(r3.beaten, true);
  assert.equal(r3.prevBest, 4);
  assert.equal(r3.best, 7);
});

test('integración cache-bust presion-1, reduced-motion y Yo sin tocar UI Pro', () => {
  const html = readFileSync('site/academy/index.html', 'utf8');
  const app = readFileSync('site/academy/app.mjs', 'utf8');
  const css = readFileSync('site/academy/ganar-mas-pro.css', 'utf8');
  const juego = readFileSync('site/academy/ganar-mas-juego.mjs', 'utf8');
  const player = readFileSync('site/academy/ganar-mas-player.mjs', 'utf8');
  assert.match(html, /ganar-mas-pro\.css\?v=(presion-1|panel-1)/);
  assert.match(html, /app\.mjs\?v=(presion-1|panel-1|leccion-\d+|contenido-\d+|identidad-\d+|dialogos-\d+)/);
  assert.match(app, /ganar-mas-ui\.mjs\?v=(presion-1|contenido-\d+|identidad-\d+|dialogos-\d+)/);
  assert.match(app, /ganar-mas-player\.mjs\?v=(presion-1|panel-1|leccion-\d+|contenido-\d+|identidad-\d+|dialogos-\d+)/);
  assert.ok(juego.includes('renderRelaxedToggle'));
  assert.ok(player.includes('.gmp-lightning'));
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
});

test('corrección: el texto aparece una sola vez, dentro del panel fijo, y conserva los detalles originales', async () => {
  const { default: vm } = await import('node:vm');
  const player = readFileSync('site/academy/ganar-mas-player.mjs', 'utf8');
  const css = readFileSync('site/academy/ganar-mas-pro.css', 'utf8');
  const start = player.indexOf('  const extractFeedbackText =');
  const end = player.indexOf('  onKeyDown = (e) => {');
  assert.ok(start >= 0 && end > start, 'no se encontró la sincronización del panel');
  assert.ok(css.includes('#content .gm30-player .gm30-feedback.gm-pro-mirrored > .gm-pro-mirror-text{display:none!important}'));

  class N {
    constructor(type, cls = '', text = '') {
      this.nodeType = type; this.childNodes = []; this.parent = null; this.hidden = false;
      this._text = text; this.dataset = {};
      const set = new Set(cls.split(' ').filter(Boolean));
      this.classes = set;
      this.classList = { add: c => set.add(c), remove: c => set.delete(c), contains: c => set.has(c), toggle: (c, on) => on ? set.add(c) : set.delete(c) };
    }
    get textContent() { return this.nodeType === 3 ? this._text : this._text + this.childNodes.map(c => c.textContent).join(''); }
    set textContent(v) { this.childNodes = []; this._text = this.nodeType === 3 ? v : ''; if (this.nodeType !== 3 && v) this.append(new N(3, '', String(v))); }
    append(n) { if (n.parent) n.parent.childNodes.splice(n.parent.childNodes.indexOf(n), 1); n.parent = this; this.childNodes.push(n); }
    insertBefore(n, ref) { n.parent = this; this.childNodes.splice(this.childNodes.indexOf(ref), 0, n); }
    replaceWith(...ns) { const p = this.parent, i = p.childNodes.indexOf(this); ns.forEach(n => n.parent = p); p.childNodes.splice(i, 1, ...ns); this.parent = null; }
    matches(sel) {
      return sel.split(',').some(x => {
        x = x.trim();
        if (x === 'button') return this.classes.has('button');
        if (x === 'details') return this.classes.has('details');
        return x.startsWith('.') && this.classes.has(x.slice(1));
      });
    }
  }
  const visibleText = n => {
    if (n.nodeType === 3) return n._text;
    if (n.hidden) return '';
    if (n.parent?.classes.has('gm-pro-mirrored') && !['gm-reply-audio','gm-practice-joke','gm-humor','details'].some(c => n.classes.has(c))) return '';
    return n.childNodes.map(visibleText).join('');
  };
  const fb = new N(1, 'gm30-feedback retry');
  const correction = '«¿Me da un café, por favor?» corresponde a «Can I have a coffee, please?».';
  const broken = new N(1, 'gmp-combo-broken'); broken.textContent = '💥 Combo roto';
  const joke = new N(1, 'details gm-practice-joke'); joke.textContent = 'Un chiste de práctica';
  fb.append(broken); fb.append(new N(3, '', correction)); fb.append(joke);
  let active = fb;
  const body = { querySelector: sel => sel.startsWith('.gm30-feedback') ? active : null, querySelectorAll: () => [] };
  const ctx = {
    disposed: false, body, proBar: new N(1), proFb: new N(1), proFbIcon: new N(1), proFbText: new N(1),
    proBtn: new N(1), proBtnAlt: new N(1), root: new N(1),
    el: (_, __, cls) => new N(1, cls), syncFeedbackLayout() {}, onKeyDown: null,
  };
  vm.createContext(ctx);
  vm.runInContext(player.slice(start, end) + '; this.syncProBar = syncProBar;', ctx);
  ctx.syncProBar();
  ctx.syncProBar();
  const combined = visibleText(fb) + ' ' + visibleText(ctx.proFbText);
  assert.equal(combined.split(correction).length - 1, 1, 'la corrección no debe duplicarse');
  assert.ok(ctx.proFbText.textContent.includes(correction));
  assert.ok(ctx.proFbText.textContent.includes('💥 Combo roto'));
  assert.ok(visibleText(fb).includes('Un chiste de práctica'));
  assert.equal(ctx.proBar.hidden, false);

  // Una segunda respuesta reemplaza el contenido y vuelve a ocultar el original.
  fb.textContent = 'Otra corrección.';
  fb.classList.remove('gm-pro-mirrored');
  ctx.syncProBar();
  assert.equal(visibleText(fb), '');
  assert.equal(ctx.proFbText.textContent, 'Otra corrección.');

  // Si el texto deja de reflejarse, el original vuelve a mostrarse.
  ctx.proBar._fbEl = fb;
  active = null;
  ctx.syncProBar();
  assert.equal(visibleText(fb), 'Otra corrección.');
});
