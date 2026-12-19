/* KELO SOUND ENGINE v1 — identidad sonora única de KELO Word Rush.
   Familia cálida madera-oro: marimba digital (fundamental + armónico 4x,
   caída exponencial corta), motivo KELO en pentatónica mayor (C E G A).
   Todo programático con Web Audio: sin assets genéricos, sin servicios de pago.
   Variación anti-monotonía: detune ±18 cents, duración ±12%, ganancia ±10%.
   Buses independientes persistidos: música / efectos / voz, con ducking
   automático mientras suena una pronunciación. */
(function(){
'use strict';
const LS='kelo-word-rush-aaa';
let prefs={music:.5,sfx:.9,voice:1,motion:true};
try{ const p=JSON.parse(localStorage.getItem(LS)||'{}'); if(p&&typeof p==='object')prefs=Object.assign(prefs,p.vols||{}); }catch(e){}
let AC=null, master=null, sfxBus=null, musicBus=null, duckGain=null;
let intensity=1, musicTimer=null, musicOn=false;
const MOTIF=[523.25,659.25,783.99,880.00]; // C5 E5 G5 A5 — firma KELO
function savePrefs(){ try{ const p=JSON.parse(localStorage.getItem(LS)||'{}'); p.vols={music:prefs.music,sfx:prefs.sfx,voice:prefs.voice}; localStorage.setItem(LS,JSON.stringify(p)); }catch(e){} }
function ctx(){ if(AC)return AC;
  try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; }
  master=AC.createGain(); master.gain.value=.9; master.connect(AC.destination);
  duckGain=AC.createGain(); duckGain.gain.value=1; duckGain.connect(master);
  sfxBus=AC.createGain(); sfxBus.gain.value=prefs.sfx; sfxBus.connect(duckGain);
  musicBus=AC.createGain(); musicBus.gain.value=prefs.music*.35; musicBus.connect(duckGain);
  return AC; }
function jit(v,amt){ return v*(1+(Math.random()*2-1)*amt); }
function note(freq,t0,dur,vol,type,bus){
  if(!ctx())return; const t=AC.currentTime+t0;
  const o=AC.createOscillator(), o2=AC.createOscillator(), g=AC.createGain();
  o.type=type||'sine'; o.frequency.value=freq; o.detune.value=(Math.random()*36-18);
  o2.type='sine'; o2.frequency.value=freq*4; o2.detune.value=o.detune.value;
  const g2=AC.createGain(); g2.gain.value=.18;
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.008);
  g.gain.exponentialRampToValueAtTime(.0001,t+jit(dur,.12));
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus||sfxBus);
  o.start(t); o2.start(t); o.stop(t+dur+.05); o2.stop(t+dur+.05);
}
function sweep(f1,f2,t0,dur,vol){ if(!ctx())return; const t=AC.currentTime+t0;
  const o=AC.createOscillator(), g=AC.createGain(); o.type='sine';
  o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.01);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t+dur+.05);
}
const S={
  tap(){ note(jit(660,.03),0,.07,jit(.10,.1)); },
  select(){ note(jit(587,.03),0,.09,jit(.12,.1)); note(jit(880,.03),.03,.08,.06); },
  correct(o){ const c=Math.min((o&&o.combo)||1,10); const b=MOTIF[Math.min(1+Math.floor(c/3),3)];
    note(b,0,.16,jit(.22,.08)); note(b*1.5,.05,.14,.14); if(c>=3)note(b*2,.1,.18,.12); },
  wrong(){ note(311,0,.18,jit(.12,.08)); note(370,.07,.22,.10); }, // suave, invita
  streak3(){ MOTIF.slice(0,3).forEach((f,i)=>note(f,i*.06,.16,.16)); },
  combo5(){ MOTIF.forEach((f,i)=>note(f,i*.05,.18,.18)); note(1046.5,.22,.24,.14); },
  celebrate10(){ MOTIF.concat([1046.5,1318.5]).forEach((f,i)=>note(f,i*.055,.22,.18)); sweep(500,1500,.05,.4,.05); },
  unlock(){ sweep(600,1800,0,.35,.10); note(1318.5,.12,.3,.16); note(1568,.2,.34,.12); },
  rune(){ sweep(300,1200,0,.3,.07); note(880,.15,.2,.10); },
  chest(){ // anticipación → apertura → recompensa
    [440,494,587].forEach((f,i)=>note(f,i*.09,.12,.10));
    note(196,.32,.2,.16); MOTIF.forEach((f,i)=>note(f,.42+i*.07,.22,.18)); note(1046.5,.72,.4,.14); },
  levelup(){ [392,523,659,784,1046].forEach((f,i)=>note(f,i*.07,.24,.17)); },
  mission(){ MOTIF.forEach((f,i)=>note(f,i*.06,.2,.16)); note(783.99,.3,.4,.16); },
  record(){ [784,988,1175,1568,2093].forEach((f,i)=>note(f,i*.06,.26,.15)); },
  streak(){ note(349,0,.15,.12); note(523,.08,.18,.14); note(659,.16,.26,.15); },
  enter(){ note(392,0,.14,.10); note(587,.06,.18,.12); },
  exit(){ note(587,0,.12,.09); note(392,.05,.16,.09); },
  tick(){ note(950,0,.04,.035,'square'); }
};
function musicLoop(){ if(musicTimer||!ctx())return;
  const chords=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]];
  let i=0; const step=()=>{ if(!musicOn)return;
    if(prefs.music>0){ const ch=chords[i%chords.length];
      ch.forEach(f=>note(f,0,2.6,prefs.music*.05,'triangle',musicBus)); }
    i++; musicTimer=setTimeout(step,2600); };
  musicOn=true; step();
}
function stopMusic(){ musicOn=false; clearTimeout(musicTimer); musicTimer=null; }
window.KeloSound={
  play(name,o){ if(!AC&&!ctx())return; if(AC.state==='suspended')AC.resume();
    if(S[name])S[name](o||{}); },
  unlock(){ if(ctx()&&AC.state==='suspended')AC.resume(); },
  setIntensity(n){ intensity=Math.max(1,Math.min(5,n)); },
  getIntensity(){ return intensity; },
  duck(on){ if(!duckGain||!AC)return;
    duckGain.gain.cancelScheduledValues(AC.currentTime);
    duckGain.gain.linearRampToValueAtTime(on?.25:1,AC.currentTime+(on?.06:.25)); },
  startMusic:musicLoop, stopMusic:stopMusic,
  setVol(kind,v){ prefs[kind]=Math.max(0,Math.min(1,v)); savePrefs();
    if(!AC)return; if(kind==='sfx')sfxBus.gain.value=prefs.sfx;
    if(kind==='music')musicBus.gain.value=prefs.music*.35; },
  getVol(kind){ return prefs[kind]; },
  voiceVolume(){ return prefs.voice; }
};
document.addEventListener('pointerdown',function h(){ window.KeloSound.unlock(); },{once:false});
})();
