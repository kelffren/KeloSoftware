/* KELO AAA INTEGRATION v1 — capa que eleva Word Rush v6.6 sin reescribirlo.
   Entrada: se carga tras el script principal del juego. Reutiliza sus
   funciones globales (sfx*, speak*, kfSet, home, startSession, chest) y:
   1) enruta el sonido al KELO Sound Engine (kelo-sound.js),
   2) aplica intensidad 1-5 según la racha real (ses.lateRun),
   3) ducking + brillo sincronizado mientras suena la pronunciación,
   4) modo embebido (iframe de la Academy): compacta la home,
   5) victoria con reveal progresivo y contador animado,
   6) ajustes de volúmenes y movimiento reducido (clave propia, NO toca
      la clave de progreso 'kelo-word-rush'),
   7) háptica solo si navigator.vibrate existe de verdad.
   Errores: todo va en try/catch; si esta capa falla, el juego sigue igual. */
(function(){
'use strict';
var LS='kelo-word-rush-aaa';
function store(){ try{ return JSON.parse(localStorage.getItem(LS)||'{}'); }catch(e){ return {}; } }
function saveStore(p){ try{ localStorage.setItem(LS,JSON.stringify(p)); }catch(e){} }
function vib(p){ try{ if(navigator.vibrate)navigator.vibrate(p); }catch(e){} }
function todayKey(){ return new Date().toDateString(); }

/* --- Modo embebido: la Academy monta el juego en iframe con su propia
   cabecera y navegación; dentro, la home se compacta (ver AUDITORIA-AAA). */
try{ if(window.self!==window.top||/[?&]v=play/.test(location.search))
  document.body.classList.add('embedded'); }catch(e){ document.body.classList.add('embedded'); }

/* --- Movimiento reducido: preferencia del sistema o toggle propio --- */
var p0=store();
if(p0.reduceMotion)document.body.classList.add('reduce-motion');
document.body.dataset.intensity='1';

/* --- Enrutado de sonido al Sound Engine --- */
var KS=window.KeloSound;
if(KS){
  var _pop=window.sfxPop,_good=window.sfxGood,_bad=window.sfxBad,_chest=window.sfxChest,_tick=window.sfxTick;
  window.sfxPop=function(){ KS.play('tap'); };
  window.sfxGood=function(combo){ KS.play('correct',{combo:combo});
    try{ var run=(typeof ses!=='undefined'&&ses)?ses.lateRun+1:combo;
      if(run===3)KS.play('streak3'); else if(run===5)KS.play('combo5');
      else if(run>=10&&run%5===0)KS.play('celebrate10'); }catch(e){}
    vib(12); };
  window.sfxBad=function(){ KS.play('wrong'); vib([18,30,18]);
    /* fallo = pronunciación correcta otra vez, sin castigo */
    try{ var q=(typeof queue!=='undefined')?queue[qi]:null;
      if(q&&q.w)setTimeout(function(){ try{speakWord(q.w,false);}catch(e){} },450); }catch(e){} };
  window.sfxChest=function(){ KS.play('chest'); };
  window.sfxTick=function(){ KS.play('tick'); };
  /* entrar / salir de partida */
  var _start=window.startSession,_home=window.home;
  window.startSession=function(w){ KS.play('enter'); KS.startMusic(); return _start(w); };
  window.home=function(){ KS.play('exit'); KS.stopMusic(); setIntensity(1); return _home(); };
}

/* --- Intensidad 1-5 por racha real --- */
function setIntensity(n){ n=Math.max(1,Math.min(5,n));
  document.body.dataset.intensity=String(n); if(KS)KS.setIntensity(n); }
window.__keloSetIntensity=setIntensity;
setInterval(function(){ try{
  var run=(typeof ses!=='undefined'&&ses&&typeof combo!=='undefined')?Math.max(0,combo-1):0;
  setIntensity(run>=8?5:run>=5?4:run>=3?3:run>=1?2:1);
}catch(e){} },600);

/* --- Pronunciación: ducking + brillo sincronizado + volumen de voz --- */
function hookVoice(){ try{
  if(typeof voiceAudio==='undefined'||!voiceAudio||voiceAudio.__aaa)return;
  voiceAudio.__aaa=true;
  voiceAudio.addEventListener('playing',function(){ document.body.classList.add('speaking'); if(KS)KS.duck(true); voiceAudio.volume=KS?KS.voiceVolume():1; });
  ['ended','pause','error'].forEach(function(ev){ voiceAudio.addEventListener(ev,function(){ document.body.classList.remove('speaking'); if(KS)KS.duck(false); }); });
}catch(e){} }
setInterval(hookVoice,800);

/* --- Personaje: el estado de Kelffren se refleja en body[data-mood] --- */
try{ var _kf=window.kfSet;
  window.kfSet=function(st){ document.body.dataset.mood=
    /celebra|logro|racha/.test(st)?'celebra':/fallo|triste|anima|consuelo/.test(st)?'consuelo':'vivo';
    return _kf(st); }; }catch(e){}

/* --- Selección de opción/tile: sonido propio de selección --- */
document.addEventListener('pointerdown',function(e){
  var t=e.target.closest&&e.target.closest('.opt,.tile,.wrow,.zone-hit');
  if(t&&KS)KS.play('select');
},true);

/* --- Home: progreso diario (rondas de hoy, clave AAA propia) y ajustes --- */
function roundsToday(){ var p=store(); return (p.day===todayKey())?(p.rounds||0):0; }
function injectHomeExtras(){
  var play=document.getElementById('play'); if(!play||document.querySelector('.aaa-daily'))return;
  var d=document.createElement('div'); d.className='aaa-daily';
  var r=roundsToday();
  d.innerHTML='<span>Meta de hoy: 3 rondas</span><span class="dots">'+
    '●'.repeat(Math.min(r,3))+'○'.repeat(Math.max(0,3-r))+'</span><span>('+
    Math.min(r,3)+'/3)</span>';
  var mission=document.querySelector('.mission');
  if(mission)mission.after(d); else play.before(d);
}
function injectGear(){
  var pills=document.querySelector('.chrome .pills'); if(!pills||document.querySelector('.aaa-gear'))return;
  var b=document.createElement('button'); b.className='aaa-gear'; b.textContent='⚙️';
  b.setAttribute('aria-label','Ajustes de sonido y movimiento');
  b.addEventListener('click',openPanel); pills.appendChild(b);
}
function openPanel(){
  if(document.querySelector('.aaa-panel'))return;
  var p=store(); var panel=document.createElement('div'); panel.className='aaa-panel';
  panel.innerHTML='<h3>Ajustes</h3>'+
   '<label>Efectos <input type="range" min="0" max="100" data-k="sfx" value="'+Math.round((KS?KS.getVol('sfx'):.9)*100)+'"></label>'+
   '<label>Música <input type="range" min="0" max="100" data-k="music" value="'+Math.round((KS?KS.getVol('music'):.5)*100)+'"></label>'+
   '<label>Voz <input type="range" min="0" max="100" data-k="voice" value="'+Math.round((KS?KS.getVol('voice'):1)*100)+'"></label>'+
   '<label>Movimiento reducido <input type="checkbox" data-k="motion" '+(document.body.classList.contains('reduce-motion')?'checked':'')+'></label>'+
   '<div class="row"><button class="btn gold" id="aaaClose">Listo</button></div>';
  document.body.appendChild(panel);
  panel.querySelectorAll('input[type=range]').forEach(function(inp){
    inp.addEventListener('input',function(){ if(KS)KS.setVol(inp.dataset.k,inp.value/100); if(inp.dataset.k==='sfx')KS.play('select'); });
  });
  panel.querySelector('[data-k=motion]').addEventListener('change',function(e){
    document.body.classList.toggle('reduce-motion',e.target.checked);
    var s=store(); s.reduceMotion=e.target.checked; saveStore(s); });
  panel.querySelector('#aaaClose').addEventListener('click',function(){ panel.remove(); });
}

/* --- Victoria: reveal progresivo, contador animado, récord y unlock --- */
var chestSeen=false;
var obs=new MutationObserver(function(){
  injectHomeExtras(); injectGear();
  var big=document.querySelector('.bigscore');
  if(big&&!chestSeen){ chestSeen=true;
    var p=store(); var prev=(p.day===todayKey())?(p.rounds||0):0; p.day=todayKey(); p.rounds=prev+1;
    var finalScore=parseInt(big.textContent,10)||0;
    var isRecord=finalScore>(p.best||0); if(isRecord)p.best=finalScore; saveStore(p);
    if(KS){ KS.play('unlock'); if(isRecord)setTimeout(function(){KS.play('record');},500);
      setTimeout(function(){KS.play('mission');},900); }
    /* contador 0 → puntuación real en ~700ms */
    var t0=null; var step=function(ts){ if(!t0)t0=ts; var k=Math.min(1,(ts-t0)/700);
      big.textContent=String(Math.round(finalScore*(0.2+0.8*k*k))); if(k<1)requestAnimationFrame(step); else big.textContent=String(finalScore); };
    requestAnimationFrame(step);
    /* reveal escalonado de los bloques del resultado */
    document.querySelectorAll('.card.intro .scene, .card.intro .scorelabel, .card.intro .playdock')
      .forEach(function(el,i){ el.classList.add('aaa-reveal');
        setTimeout(function(){ el.classList.add('on'); },150+i*160); });
    setIntensity(4);
  }
  if(!big)chestSeen=false;
});
obs.observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
injectHomeExtras(); injectGear();
})();
