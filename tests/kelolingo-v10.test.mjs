// KeloLingo v10 · volumen -40 %, botón de silencio visible, liga sin XP negativos y aviso del Árbol en tema claro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SFX_FILE_GAIN, SFX_JINGLE_TRIM, sfxGainFor, createSounds } from '../site/lingo/sounds.mjs';
import * as R from '../site/lingo/render.mjs';
import * as E from '../site/lingo/engine.mjs';
import { ICONS } from '../site/lingo/icons.mjs';

const read = p => readFileSync(new URL('../site/lingo/' + p, import.meta.url), 'utf8');
const mem = { getItem: () => null, setItem: () => {} };

test('volumen: la ganancia por defecto baja ~40 % (0.6 -> 0.36) y los jingles quedan un poco más abajo', () => {
  assert.ok(Math.abs(SFX_FILE_GAIN / 0.6 - 0.6) < 0.02, 'ganancia = 60 % de la anterior'); assert.ok(SFX_FILE_GAIN > 0.2, 'no inaudible');
  assert.ok(SFX_JINGLE_TRIM < 1 && SFX_JINGLE_TRIM >= 0.6);
  assert.equal(sfxGainFor('tap'), SFX_FILE_GAIN); assert.ok(sfxGainFor('finish') < sfxGainFor('tap')); assert.ok(sfxGainFor('levelUp') === sfxGainFor('chestOpen'));
  assert.equal(sfxGainFor('tap', 0.5), SFX_FILE_GAIN * 0.5); assert.equal(sfxGainFor('tap', 0), 0); assert.equal(sfxGainFor('tap', 7), SFX_FILE_GAIN);
});

test('volumen: la reproducción de archivos usa esa ganancia (UI y jingles)', async () => {
  const gains = []; let cur = null;
  class Ctx { constructor() { this.currentTime = 1; this.state = 'running'; this.destination = {}; }
    resume() {} createBuffer() { return {}; } decodeAudioData(ab) { return Promise.resolve({ file: ab.tag }); }
    createBufferSource() { const s = { playbackRate: { value: 1 }, connect(n) { s.out = n; }, start() { if (s.buffer?.file) gains.push([s.buffer.file, s.out.gain.value]); } }; return s; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    createOscillator() { return { type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }; } }
  const win = { AudioContext: Ctx, Audio: class { canPlayType() { return 'probably'; } } };
  const s = createSounds(win, { fetchImpl: async u => ({ ok: true, arrayBuffer: async () => ({ tag: u.split('/').pop().split('.')[0] }) }) });
  s.unlockAudio(); await new Promise(r => setTimeout(r, 40)); s.tap(); s.finish();
  assert.deepEqual(gains.map(g => g[0]), ['tap', 'finish']); assert.equal(gains[0][1], SFX_FILE_GAIN); assert.equal(gains[1][1], sfxGainFor('finish'));
});

test('silencio: botón de altavoz en la barra superior y en la cabecera de lección, accesible y con 44 px', () => {
  const st = E.freshState ? E.freshState(new Date()) : E.loadState(mem);
  for (const muted of [false, true]) {
    st.muted = muted; const b = R.muteBtnHTML(st);
    assert.ok(b.includes('data-action="toggle-mute"') && b.includes('aria-label="Silenciar efectos de sonido"') && b.includes('aria-pressed="' + muted + '"'));
    assert.ok(b.includes(muted ? ICONS.speakerOff : ICONS.speaker), 'icono ' + (muted ? 'tachado' : 'normal'));
    assert.ok(R.topBarHTML(st).includes('kl-mute')); assert.ok(R.lessonHeadHTML(st, 40, '1 de 10').includes('kl-mute'));
  }
  assert.ok(ICONS.speakerOff !== ICONS.speaker);
  const css = read('kelolingo.css'); assert.ok(/\.kl-mute\{[^}]*width:44px;height:44px;min-width:44px;min-height:44px/.test(css));
});

test('silencio: reutiliza state.muted (persistido) y no suena si está silenciado', () => {
  const main = read('main.mjs'); assert.ok(main.includes("createSounds(window, { muted: () => state.muted === true })"));
  assert.ok(main.includes("action === 'toggle-mute'") && main.includes('state.muted = state.muted !== true; save();'));
  assert.ok(main.includes("aria-pressed', String(state.muted)"));
  const a = E.loadState(mem); a.muted = true; const store = {}; E.saveState({ getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, a);
  assert.equal(E.loadState({ getItem: k => store[k] ?? null, setItem() {} }).muted, true, 'el silencio sobrevive a recargar');
});

test('liga: los rivales nunca tienen XP negativo, en ninguna semana ni día', () => {
  for (let d = 0; d < 400; d++) { const now = new Date(2026, 0, 1 + d, 12); const t = E.leagueTable(E.loadState(mem), now); const rows = t.rows || t; assert.ok(rows.every(r => r.xp >= 0), 'xp negativo el ' + now.toDateString()); }
});

test('aviso del Árbol: en Lingo se pinta claro (sobrescribe el estilo oscuro en línea) y la fila "Tú" de la liga ya no es negra', () => {
  const css = read('kelolingo.css'); assert.ok(css.includes('div[role="status"][style*="2147483000"]') && /background:linear-gradient\(180deg,#fffdf6/.test(css));
  assert.ok(css.includes('.kl-league-row.is-me{background:#fff1c9'));
});
