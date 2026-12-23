// KeloLingo v9 · pack profesional de efectos de sonido: archivos, manifiesto, mapeo de eventos, reproducción con respaldo y licencias.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { SFX_FILES, SFX_ALL_FILES, ALL_SOUND_NAMES, EVERY_SOUND_NAMES, NEW_SOUND_NAMES, SOUND_EVENTS, resolveSfx, pickSfxExt, createSounds } from '../site/lingo/sounds.mjs';

const dir = new URL('../site/lingo/assets/sfx/', import.meta.url);
const read = p => readFileSync(new URL('../site/lingo/' + p, import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8'));
const madera = manifest.version === 3 && manifest.familia.startsWith('KELO Madera');
const JINGLES = ['finish', 'levelUp', 'chestOpen', 'dailyStreak', 'goalReached', 'onboardingDone'];

test('sfx: todos los eventos de la app (21 de siempre + 12 nuevos) tienen archivo asignado', () => {
  assert.equal(ALL_SOUND_NAMES.length, 21); assert.equal(NEW_SOUND_NAMES.length, 12);
  for (const n of EVERY_SOUND_NAMES) { assert.ok(SFX_FILES[n]?.length, 'sin archivo: ' + n); assert.ok(SOUND_EVENTS[n], 'sin evento documentado: ' + n); }
  const need = ['press', 'select', 'deselect', 'check', 'correct', 'wrong', 'heartLost', 'noHearts', 'streak', 'finish', 'star', 'xpTick', 'gem', 'coin', 'chestShake', 'chest', 'levelUp', 'unlock', 'dailyStreak', 'goalReached', 'locked', 'modalOpen', 'modalClose', 'tab', 'onboardingDone', 'offer'];
  for (const n of need) assert.ok(SFX_FILES[n], 'falta el evento ' + n);
  assert.equal(SFX_FILES.correct.length, 5, '5 variantes ascendentes de acierto'); assert.equal(SFX_FILES.star.length, 3, 'una por estrella');
});

test('sfx: cada archivo existe en .ogg (Opus) y .m4a (AAC), con cabecera válida y peso dentro del límite', () => {
  for (const f of SFX_ALL_FILES) {
    const limit = (JINGLES.includes(f) ? 120 : 40) * 1024;
    for (const [ext, magic, at] of [['ogg', 'OggS', 0], ['m4a', 'ftyp', 4]]) {
      const u = new URL(f + '.' + ext, dir); assert.ok(existsSync(u), 'falta ' + f + '.' + ext);
      const b = readFileSync(u); assert.ok(b.length > 300 && b.length < limit, f + '.' + ext + ' pesa ' + b.length);
      assert.equal(b.subarray(at, at + 4).toString('latin1'), magic, f + '.' + ext + ' cabecera');
    }
    if (f !== 'chestShake') assert.ok(readFileSync(new URL(f + '.ogg', dir)).includes('OpusHead'), f + ' no es Opus');
  }
});

test('sfx: el manifiesto es válido y coincide con los archivos (duración, volumen, pico, fuentes CC0)', () => {
  assert.deepEqual(Object.keys(manifest.events).sort(), [...SFX_ALL_FILES].sort());
  if (madera) {
    assert.match(read('assets/sfx/LICENSES-MADERA.txt'), /CC0[\s\S]*VCSL/);
    for (const [f, m] of Object.entries(manifest.events)) {
      assert.ok(m.dur > 0.05 && m.dur <= 3.4, f);
      for (const ext of ['ogg', 'm4a']) {
        const bytes = readFileSync(new URL(f + '.' + ext, dir));
        assert.equal(bytes.length, m['bytes_' + ext], f);
        assert.equal(ext === 'ogg' ? bytes.toString('ascii',0,4) : bytes.toString('ascii',4,8), ext === 'ogg' ? 'OggS' : 'ftyp');
      }
    }
    for (const f of ['finish','levelUp']) {
      assert.equal(manifest.events[f].source, '03-logro/nivel-completado.wav');
      assert.ok(manifest.events[f].dur >= 1.5);
    }
    return;
  }
  for (const [f, m] of Object.entries(manifest.events)) {
    assert.ok(m.dur > 0.05 && m.dur <= 3.4, f + ' duración'); assert.ok(m.tp <= -1, f + ' pico > -1 dBTP: ' + m.tp);
    assert.equal(m.bytes_ogg, statSync(new URL(m.ogg, dir)).size, f + ' tamaño ogg'); assert.equal(m.bytes_m4a, statSync(new URL(m.m4a, dir)).size, f + ' tamaño m4a');
    assert.ok(m.sources.length >= 2, f + ' debe mezclar >= 2 capas de fuentes');
    if (JINGLES.includes(f)) { assert.ok(m.lufs > -20 && m.lufs < -12, f + ' LUFS ' + m.lufs); assert.equal(m.ch, 2); }
  }
  for (const f of ['finish', 'levelUp']) assert.ok(manifest.events[f].dur >= 2, f + ' es el jingle de celebración (2–3 s)');
});

test('sfx: resolveSfx mantiene la mecánica de subir de tono con la racha', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(n => resolveSfx('correct', n).file), SFX_FILES.correct);
  assert.ok([0, 1, 2, 3, 4].every(n => resolveSfx('correct', n).rate === 1));
  const rates = [5, 6, 7, 8, 12].map(n => resolveSfx('correct', n).rate); assert.ok(rates.every((r, i) => r > 1 && (!i || r >= rates[i - 1]))); assert.ok(rates.at(-1) <= 2 ** (7 / 12) + 1e-9);
  assert.deepEqual([0, 1, 2, 5].map(n => resolveSfx('star', n).file), ['star_1', 'star_2', 'star_3', 'star_3']);
  const xp = [0, 1, 2, 3, 4].map(n => resolveSfx('xpTick', n).rate); assert.ok(xp.every((r, i) => !i || r > xp[i - 1]));
  assert.equal(resolveSfx('noExiste'), null);
});

// sounds.mjs guarda un único AudioContext por proceso: la clase falsa se define una vez y apunta al "mundo" activo.
let cur = null;
class Ctx { constructor() { this.currentTime = 1; this.state = 'suspended'; this.destination = {}; }
  resume() { this.state = 'running'; } createBuffer() { return {}; }
  createBufferSource() { const s = { playbackRate: { value: 1 }, connect() {}, start(t) { if (s.buffer?.file) cur.started.push({ file: s.buffer.file, rate: s.playbackRate.value, t }); } }; return s; }
  createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
  createOscillator() { const o = { type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }; cur.osc.push(o); return o; }
  decodeAudioData(ab) { return cur.failDecode ? Promise.reject(new Error('decode')) : Promise.resolve({ file: ab.tag }); } }
function fakeWorld({ failFetch = false, failDecode = false } = {}) {
  const started = [], osc = [], fetched = [], listeners = {};
  const win = { AudioContext: Ctx, addEventListener: (t, h) => (listeners[t] ??= []).push(h), removeEventListener: (t, h) => { listeners[t] = (listeners[t] || []).filter(x => x !== h); },
    Audio: class { canPlayType() { return 'probably'; } } };
  const fetchImpl = async url => { fetched.push(url); if (failFetch) return { ok: false, status: 404 }; const tag = url.split('/').pop().split('?')[0]; return { ok: true, arrayBuffer: async () => ({ tag: tag.replace(/\.(ogg|m4a)$/, '') }) }; };
  cur = { started, osc, failDecode };
  return { win, fetchImpl, started, osc, fetched, listeners };
}
const flush = () => new Promise(r => setTimeout(r, 30));

test('sfx: el primer gesto desbloquea el audio, precarga todo y los eventos reproducen archivos', async () => {
  const w = fakeWorld(); const s = createSounds(w.win, { fetchImpl: w.fetchImpl, base: 'http://x/sfx/' });
  s.correct(0); assert.equal(w.osc.length, 0);
  for (const h of w.listeners.pointerdown) h(); await flush();
  assert.equal(s.stats().loaded, SFX_ALL_FILES.length); assert.equal(s.stats().ext, 'ogg'); assert.ok(w.fetched.every(u => u.includes('.ogg?v=')));
  assert.equal(w.listeners.pointerdown.length, 0, 'se quitan los oyentes tras desbloquear');
  assert.equal(w.started.shift().file, 'correct_0');
  assert.equal(w.fetched.length, SFX_ALL_FILES.length);
  const before = w.osc.length;
  for (const n of EVERY_SOUND_NAMES) s[n](1);
  assert.equal(w.osc.length, before, 'con archivos cargados no sintetiza'); assert.equal(w.started.length, EVERY_SOUND_NAMES.length);
  assert.ok(s.log.slice(-EVERY_SOUND_NAMES.length).every(e => e.via === 'file'));
  s.correct(6); assert.equal(w.started.at(-1).file, 'correct_4'); assert.ok(w.started.at(-1).rate > 1);
});

test('sfx: si los archivos fallan (404 o decodificación) evita tonos artificiales; respeta el mute', async () => {
  for (const opts of [{ failFetch: true }, { failDecode: true }]) {
    const w = fakeWorld(opts); const s = createSounds(w.win, { fetchImpl: w.fetchImpl, base: 'http://x/' });
    s.unlockAudio(); await flush(); assert.equal(s.stats().loaded, 0); assert.equal(s.stats().failed.length, SFX_ALL_FILES.length);
    for (const n of EVERY_SOUND_NAMES) s[n](2);
    assert.equal(w.osc.length, 0); assert.equal(s.stats().dropped, EVERY_SOUND_NAMES.length);
  }
  let mute = true; const w = fakeWorld(); const s = createSounds(w.win, { muted: () => mute, fetchImpl: w.fetchImpl });
  s.unlockAudio(); await flush(); const n0 = w.started.length + w.osc.length; for (const n of EVERY_SOUND_NAMES) s[n](); assert.equal(w.started.length + w.osc.length, n0, 'mute no suena');
  assert.equal(w.fetched.length, 0);
  const k = w.started.length; mute = false; s.tap(); await flush(); assert.equal(w.started.length, k + 1, 'al quitar el mute suena el archivo');
});

test('sfx: el resultado de la respuesta entra justo después del sonido de comprobar', async () => {
  const w = fakeWorld(); const s = createSounds(w.win, { fetchImpl: w.fetchImpl }); s.unlockAudio(); await flush();
  assert.equal(s.stats().loaded, SFX_ALL_FILES.length, 'precarga completa'); s.check(); s.correct(0); const [a, b] = w.started.slice(-2); assert.ok(b.t > a.t, 'correct debe llevar retardo tras check');
  assert.equal(pickSfxExt({ Audio: class { canPlayType() { return ''; } } }), 'm4a'); assert.equal(pickSfxExt(null), 'm4a');
});

test('sfx: sin ventana ni AudioContext nunca lanza', () => { const s = createSounds(null); for (const n of EVERY_SOUND_NAMES) s[n](3); createSounds({}).tap(); });

test('sfx: los eventos nuevos están enganchados en la app', () => {
  const main = read('main.mjs'), fx = read('fx.mjs'), rpg = read('rpg-chest.mjs');
  for (const m of ['sounds.check()', 'sounds.noHearts()', 'sounds.onboardingDone()', 'sounds.offer()', 'sounds.tab()', 'sounds.deselect()', 'sounds.coin()', 'sounds.dailyStreak()', 'sounds.goalReached()', '{ sounds }']) assert.ok(main.includes(m), 'main sin ' + m);
  assert.ok(fx.includes('chestShake') && fx.includes('modalClose')); assert.ok(rpg.includes('modalOpen') && rpg.includes('modalClose'));
  assert.ok(main.includes("sounds.mjs?v=pack-12"));
});

test('sfx: NOTICE.md registra cada pack con URL y licencia CC0; sin ElevenLabs ni Duolingo como fuente; demo sin enlazar', () => {
  const notice = read('NOTICE.md');
  for (const pack of ['interface-sounds', 'ui-audio', 'impact-sounds', 'casino-audio', 'music-jingles']) assert.ok(notice.includes('https://kenney.nl/assets/' + pack), pack);
  assert.ok(/CC0/.test(notice) && notice.includes('v9 · Pack profesional')); for (const f of SFX_ALL_FILES) assert.ok(notice.includes('| ' + f + ' |'), 'NOTICE sin ' + f);
  if (madera) {
    assert.ok(notice.includes('github.com/sgossner/VCSL'));
    for (const m of Object.values(manifest.events)) assert.match(m.source,/^(01-acierto|02-error|03-logro|04-interfaz)\/[\w-]+\.wav$/);
  } else for (const m of Object.values(manifest.events)) for (const s of m.sources) assert.ok(/^(interface-sounds|ui-audio|impact-sounds|casino-audio|music-jingles|kelo-original)\//.test(s), 'fuente no permitida: ' + s);
  assert.ok(existsSync(new URL('LICENSES-KENNEY.txt', dir)));
  const demo = read('sfx-demo.html'); assert.ok(demo.includes('noindex'));
  for (const f of ['index.html', 'main.mjs', 'render.mjs']) assert.ok(!read(f).includes('sfx-demo'), f + ' enlaza la demo');
});

test('sfx: el segundo formato rescata el acierto y silenciar cancela una carga pendiente', async () => {
  const w = fakeWorld();
  const s = createSounds(w.win, { fetchImpl: url => url.includes('.ogg?') ? { ok: false } : w.fetchImpl(url) });
  s.correct(); s.stop(); await flush();
  assert.equal(w.started.length, 0);
  s.correct();
  assert.equal(w.started[0].file, 'correct_0');
  assert.ok(w.fetched.every(u => u.includes('.m4a?')));
});
