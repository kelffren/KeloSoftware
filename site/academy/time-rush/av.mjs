// KELO Time Rush · AV polish layer (DOM side).
// Additive layer over the classic game: it never owns game state. It observes
// the real DOM the game already renders (#app[data-state], #multi[data-fire],
// #score, #portadaProgCount) and adds: layered animated cover, the player's
// next goal, immersive mode while playing, Fire Combo lighting level,
// press micro-interactions, animated HUD counters and persisted per-bus
// volume sliders (music / voice / sfx) on the engine's single graph.
//
// Quick start: index.html loads ./av.mjs after game.mjs; styles in av.css.
// Sound events themselves live in soundpack.mjs and are fired from game.mjs.
// Tests: node --check av.mjs; visual check in the local preview at 390×844
// (cover layers, immersive play screen, gear panel sliders).
import * as audio from './audio.mjs';
import * as sp from './soundpack.mjs';

const $ = id => document.getElementById(id);
const VOLKEY = 'kelo.timerush.vols.v1';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const loadVols = () => { try { return { music: 0.8, sfx: 0.9, voice: 0.9, ...JSON.parse(localStorage.getItem(VOLKEY) || '{}') }; } catch { return { music: 0.8, sfx: 0.9, voice: 0.9 }; } };
const saveVols = v => { try { localStorage.setItem(VOLKEY, JSON.stringify(v)); } catch {} };

/** Layered 2D cover: ambient light + an independent SVG clock with animated
 *  hands + sparkles, over the existing hero art (architecture/character) and
 *  under the real title/pills/JUGAR layers. Pure CSS/SVG, no video, no 3D. */
function coverLayers() {
  const hero = document.querySelector('.portada-hero');
  if (!hero || hero.querySelector('.av-layers')) return;
  const wrap = document.createElement('div');
  wrap.className = 'av-layers'; wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `
    <div class="av-glow"></div>
    <svg class="av-clock" viewBox="0 0 100 100" role="presentation">
      <circle class="av-clock-face" cx="50" cy="50" r="46"/>
      <g class="av-clock-ticks">${Array.from({ length: 12 }, (_, i) => `<line x1="50" y1="8" x2="50" y2="${i % 3 ? 13 : 17}" transform="rotate(${i * 30} 50 50)"/>`).join('')}</g>
      <line class="av-hand av-hand-h" x1="50" y1="50" x2="50" y2="30"/>
      <line class="av-hand av-hand-m" x1="50" y1="50" x2="50" y2="19"/>
      <line class="av-hand av-hand-s" x1="50" y1="56" x2="50" y2="14"/>
      <circle class="av-clock-pin" cx="50" cy="50" r="4"/>
    </svg>
    <i class="av-spark s1"></i><i class="av-spark s2"></i><i class="av-spark s3"></i>`;
  hero.prepend(wrap);
}

/** Next goal, computed from the REAL progress the game renders (dominadas/total). */
function goalLine() {
  const prog = document.querySelector('.portada-progreso');
  if (!prog || $('avGoal')) return;
  const p = document.createElement('p'); p.className = 'av-goal'; p.id = 'avGoal'; p.setAttribute('role', 'status');
  prog.insertBefore(p, prog.querySelector('.portada-legal'));
  const update = () => {
    const m = /(\d+)\s+de\s+(\d+)/.exec($('portadaProgCount')?.textContent || '');
    if (!m) { p.textContent = ''; return; }
    const done = +m[1], total = +m[2];
    if (done >= total && total > 0) { p.textContent = 'Objetivo cumplido: dominaste todo el corpus. A defender el récord.'; return; }
    const next = [1, 5, 10, 20, 35, 50, 75, 100, 125, total].find(x => x > done) ?? total;
    p.innerHTML = 'Tu próximo objetivo: <b></b>';
    p.querySelector('b').textContent = done === 0 ? `domina tu primera palabra de ${total}` : `domina ${next - done} palabra${next - done === 1 ? '' : 's'} más (meta: ${next} de ${total})`;
  };
  update();
  new MutationObserver(update).observe($('portadaProgCount'), { childList: true, characterData: true, subtree: true });
}

/** Per-bus volume sliders inside the real prefs block (persisted, applied to
 *  the engine graph). The existing checkboxes stay as master switches. */
function volumeSliders() {
  const prefs = document.querySelector('.tr-prefs');
  if (!prefs || prefs.querySelector('.av-vols')) return;
  const vols = loadVols();
  const box = document.createElement('div'); box.className = 'av-vols';
  box.innerHTML = [['music', 'Música'], ['voice', 'Voz'], ['sfx', 'Efectos']].map(([k, label]) =>
    `<label class="av-vol"><span>${label}</span><input type="range" min="0" max="100" step="5" value="${Math.round(vols[k] * 100)}" data-vol="${k}" aria-label="Volumen de ${label.toLowerCase()}"></label>`).join('');
  prefs.append(box);
  box.addEventListener('input', e => {
    const k = e.target.dataset?.vol; if (!k) return;
    vols[k] = e.target.value / 100; saveVols(vols);
    audio.setVolumes({ music: vols.music, sfx: vols.sfx, voice: vols.voice });
    if (k === 'music') sp.music.setEnabled(vols.music > 0 && ($('pMusic')?.checked ?? true));
  });
  $('pMusic')?.addEventListener('change', () => sp.music.setEnabled($('pMusic').checked && vols.music > 0));
  sp.music.setEnabled(($('pMusic')?.checked ?? true) && vols.music > 0);
  return vols;
}

/** Immersive mode + adaptive-music scene + tension, driven by the game's own state. */
function watchState() {
  const app = $('app');
  const apply = () => {
    const st = app.dataset.state;
    document.body.classList.toggle('tr-immersive', st === 'play');
    if (st === 'intro') { sp.music.setScene('menu'); sp.music.setTension(false); }
  };
  new MutationObserver(apply).observe(app, { attributes: true, attributeFilter: ['data-state'] });
  apply();
}

/** Fire Combo lighting: body[data-fire] drives the stage glow in av.css.
 *  Only the stage/multipier glow changes — prompt text keeps its own colors. */
function watchFire() {
  const multi = $('multi');
  const apply = () => { document.body.dataset.fire = multi.dataset.fire || '0'; };
  new MutationObserver(apply).observe(multi, { attributes: true, attributeFilter: ['data-fire'] });
  apply();
}

/** HUD counters: score pops and a pulse of energy reaches the clock on every gain. */
function watchScore() {
  const score = $('score'); let last = 0;
  new MutationObserver(() => {
    const v = parseInt(score.textContent, 10) || 0;
    if (v === last) return;
    last = v;
    if (reduced()) return;
    for (const el of [score.closest('div'), document.querySelector('.tr-clock')]) {
      if (!el) continue;
      el.classList.remove('av-pop'); void el.offsetWidth; el.classList.add('av-pop');
    }
  }).observe(score, { childList: true, characterData: true, subtree: true });
}

/** Press physics for every button/link: sink + rebound, never blocking the tap. */
function pressFeel() {
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('button, a'); if (!b || reduced()) return;
    b.classList.add('av-press');
    const off = () => { b.classList.remove('av-press'); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
    addEventListener('pointerup', off); addEventListener('pointercancel', off);
    setTimeout(off, 320);
  }, { passive: true });
}

/** Navigation/selection sounds on the cover's own controls (game sounds are in game.mjs). */
function navSounds() {
  document.addEventListener('click', e => {
    if (e.target.closest('#portadaRetar, .portada-card, .portada-tabbar a')) sp.play('select');
    else if (e.target.closest('#modeBtn, #portadaBell, #portadaGear')) sp.play('nav');
  });
}

function boot() {
  coverLayers(); goalLine(); watchState(); watchFire(); watchScore(); pressFeel(); navSounds();
  const vols = volumeSliders();
  // Essential-sound warm-up: the pack is 100% procedural (nothing to fetch);
  // the first touch unlocks the shared context and applies saved volumes.
  document.addEventListener('pointerdown', () => { audio.unlock(); audio.setVolumes({ music: vols.music, sfx: vols.sfx, voice: vols.voice }); }, { once: true });
  sp.music.setScene('menu');
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
