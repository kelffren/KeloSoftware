// Presentation only. The local engine / authoritative PvP snapshot owns HP and timing.
import { music } from './soundpack.mjs';
import { graph, unlock } from './audio.mjs';

export function advantage(me, rival) {
  const lead = me > rival ? 'me' : me < rival ? 'rival' : 'tie';
  const critical = Math.min(me, rival) <= 250;
  const label = lead === 'tie' ? 'Iguales' : lead === 'me'
    ? (critical ? '¡Remata!' : 'Dominas') : (critical ? '¡Resiste!' : 'Remonta');
  return { lead, critical, label };
}

let active = false, muted = false, track, pending, source, gain;
let previous, lastArena, previousScene, duckUntil = 0, unavailable = false;
function stopTrack() {
  if (source) { source.stop(); source.disconnect(); gain.disconnect(); }
  source = gain = null;
}
function allowed() {
  return active && !muted && !document.hidden && document.querySelector('#pMusic')?.checked !== false;
}
function syncTrack() {
  if (!allowed()) { stopTrack(); return; }
  const g = graph();
  if (!g || source || pending || unavailable) return;
  if (!track) {
    pending = fetch(new URL('./sfx/five-armies.mp3', import.meta.url))
      .then(r => { if (!r.ok) throw Error('music'); return r.arrayBuffer(); })
      .then(bytes => g.ctx.decodeAudioData(bytes))
      .then(buffer => { track = buffer; pending = null; syncTrack(); })
      .catch(() => { pending = null; unavailable = true; });
    return;
  }
  source = g.ctx.createBufferSource();
  source.buffer = track; source.loop = true;
  gain = g.ctx.createGain();
  source.connect(gain).connect(g.musicBus);
  source.start();
  mix();
}
function mix() {
  if (!gain) return;
  const now = graph().ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  const volume = previous?.critical ? .75 : .58;
  if (duckUntil > now) {
    gain.gain.setTargetAtTime(.07, now, .025);
    gain.gain.setTargetAtTime(volume, duckUntil, .25);
  } else gain.gain.setTargetAtTime(volume, now, .18);
}
export function duckFight() {
  if (!active || !graph()) return;
  duckUntil = graph().ctx.currentTime + 1.45;
  mix();
}
export function fightAudio(on, silent) {
  muted = silent;
  if (active !== on) {
    active = on;
    if (on) {
      unavailable = false;
      previousScene = music.scene;
      music.setScene('off');
    } else {
      previous = lastArena = null;
      duckUntil = 0;
      if (music.scene === 'off') music.setScene(previousScene);
    }
  }
  syncTrack();
}
export function bindFightAudio() {
  const resume = () => {
    if (!active || muted) return;
    try { unlock(); syncTrack(); } catch { /* play without audio */ }
  };
  document.addEventListener('pointerdown', resume, true);
  document.addEventListener('keydown', resume, true);
  document.addEventListener('visibilitychange', syncTrack);
  document.querySelector('#pMusic')?.addEventListener('change', syncTrack);
  window.addEventListener('pagehide', stopTrack);
  window.addEventListener('pageshow', syncTrack);
}

// The board never shakes. Animate independent properties so the pose director
// stays in charge of transforms, guard, knockdowns and fighter sprites.
function impact(arena, fromLeft, damage) {
  const attacker = arena.querySelector(fromLeft ? '.me [data-body]' : '.rival [data-body]');
  const target = arena.querySelector(fromLeft ? '.rival [data-body]' : '.me [data-body]');
  if (!attacker?.animate || !target || arena.classList.contains('race')) return;
  const direction = fromLeft ? 1 : -1;
  const force = damage >= 55 ? 1.45 : 1;
  const gap = Math.abs(target.parentElement.offsetLeft - attacker.parentElement.offsetLeft);
  const distance = Math.max(0, gap - target.offsetWidth * .58);
  const colors = fromLeft ? ['#fff','#7dedff','#328fff'] : ['#fff','#ffda6d','#ff7048'];
  const position = target.parentElement.offsetLeft + target.parentElement.offsetWidth / 2 - direction * target.offsetWidth * .26;
  const x = n => ({ translate: direction * n + 'px 0' });
  attacker.animate([x(0), x(-4), x(distance), x(distance), x(0)], { duration: 290, easing:'ease-out' });
  target.animate([x(0), x(13*force), x(9*force), x(0)], { delay:92, duration:275 });
  arena.animate([{scale:'1'}, {scale:String(1+.045*force)}, {scale:'1'}], {delay:85,duration:220});
  for (let i=0;i<12;i++) {
    const ray = document.createElement('i');
    ray.className = 'duel-ray';
    ray.style.left = position+'px';
    ray.style.background = colors[i%3];
    arena.append(ray);
    const angle = 'rotate('+(i*30+12)+'deg)';
    ray.animate([{transform:angle+' translateX(2px) scaleX(.25)',opacity:1},
      {transform:angle+' translateX('+((22+i%4*6)*force)+'px) scaleX(1.4)',opacity:0}],
      {delay:95,duration:250,fill:'both',easing:'ease-out'}).finished.then(()=>ray.remove(),()=>ray.remove());
  }
}

export function paintDuel(overlay, me, rival, calm) {
  const arena = overlay.querySelector('[data-arena]');
  if (!arena || !Number.isFinite(me) || !Number.isFinite(rival)) return;
  const state = advantage(me,rival);
  if (arena !== lastArena) {
    lastArena = arena; previous = null;
    const label = arena.querySelector('.duel-lead') || document.createElement('span');
    label.className = 'duel-lead';
    arena.append(label);
  }
  if (!previous || previous.lead !== state.lead || previous.critical !== state.critical) {
    overlay.dataset.edge = state.lead;
    overlay.classList.toggle('duel-critical',state.critical);
    arena.querySelector('.duel-lead').textContent = state.label;
  }
  const prior = previous;
  previous = { me,rival,...state };
  if (prior?.critical !== state.critical) mix();
  if (calm || !prior || document.querySelector('#pFx')?.checked === false) return;
  const dealt = prior.rival-rival, taken = prior.me-me;
  if (Math.max(dealt,taken)>0) impact(arena,dealt>=taken,Math.max(dealt,taken));
}
