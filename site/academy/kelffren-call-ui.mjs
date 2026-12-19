/**
 * KELO Academy — UI de la llamada de Kelffren + Plan en 1 llamada.
 *
 * Nivel profesional tipo Zoom (corrección del fundador 2026-12-18 03:20 ET:
 * «más profesional como una videollamada de Zoom, con los efectos de sonido
 * y las animaciones, y en ambas va mi K»):
 *  - Llamada entrante que sube con animación, insignia K oficial arriba y
 *    botones redondos Aceptar / Ahora no. El timbre (WebAudio local) solo
 *    puede empezar tras el primer toque en pantalla (política del navegador).
 *  - Videollamada en curso con barra superior sobria (K + «KELO Academy —
 *    Tu primera clase» + reloj de llamada + «Segura»), mosaico grande de
 *    Kelffren con etiqueta de nombre «Kelffren · KELO Academy», anillo verde
 *    de «hablando» sincronizado con los subtítulos por líneas, tu ventana
 *    pequeña picture-in-picture («Tú») y barra de controles estilo Zoom:
 *    Silencio / Video / Participantes / Chat / Reacciones / Colgar (rojo).
 *    Colgar pide confirmación suave y guarda el avance: al volver a llamar,
 *    la llamada sigue donde ibas.
 *  - Sonidos locales en kelffren-call-sound.mjs (timbre, conexión, clics,
 *    colgar, chime del plan). Sin assets de pago, sin claves, sin coste.
 *
 * Flujo (sin cambios): llamada entrante → videollamada de bienvenida →
 * «¿Ya sabes algo de inglés?» (prueba corta real o empezar de 0) → 4
 * preguntas → plan → «Empezar ahora» a la primera lección real.
 * Audio hablado: SOLO Voz 1 oficial de KELO (constantes VOICE1_* de
 * kelffren-call.mjs). Sin síntesis del navegador, sin voz del fundador
 * (clon cancelado), sin Voz 2. Si el MP3 de Voz 1 aún no existe, mandan
 * los subtítulos, sin error visible. Cara nunca tapada: subtítulos y
 * etiquetas van en la franja inferior del mosaico.
 */
import {el} from './ui.mjs';
import {
 PLAN_KEY,WELCOME_VIDEO,KELFFREN_AVATAR,KELFFREN_POSTER,GREETING_LINES,VOICE1_GREETING_AUDIO,VOICE1_QUESTION_AUDIO,KELO_K_ICON,
 GOALS,MINUTES,SITUATIONS,DEADLINES,LEVEL_TEST,scoreLevelTest,buildPlan,
 readPlan,writePlan,clearPlan,readCallState,writeCallState,autoCallReason,touchSeen,dayKey,
} from './kelffren-call.mjs';
import {playCallSound,SOUND_CUES} from './kelffren-call-sound.mjs';

const storageOf=()=>{try{return localStorage}catch{return {getItem:()=>null,setItem:()=>{},removeItem:()=>{}}}};
let overlayOpen=false;
/** Avance guardado al colgar a mitad de llamada (memoria de sesión): la
 *  próxima llamada retoma el paso exacto, sin perder respuestas. */
let draftStep=null;

function vibrate(pattern){try{navigator.vibrate?.(pattern)}catch{/* sin vibración */}}
function playVoice1(src){
 try{const a=new Audio(src);a.preload='auto';const pr=a.play();if(pr?.catch)pr.catch(()=>{})}catch{/* sin audio en este dispositivo */}
}
const ICONS={
 mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
 video:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5 21 7v10l-5-3.5"/></svg>',
 users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S13.9 16 14.5 19M16 5.4a3.2 3.2 0 0 1 0 5.9M17.5 14.9c1.7.6 2.7 1.9 3 4.1"/></svg>',
 chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
 thumb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11v9H4v-9zM7 11l4.2-7.2c1.8 0 2.6 1.2 2.3 3L13 10h6.6c.9 0 1.5.8 1.3 1.7l-1.2 6.4c-.2 1-1 1.6-2 1.6H7"/></svg>',
 phoneDown:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(135 12 12)"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></g></svg>',
 lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
};
function iconBtn(label,icon,{cls='',badge=null}={}){
 const b=el('button',undefined,'kcall-ctrl '+cls);b.type='button';b.setAttribute('aria-label',label);
 const ic=el('span',undefined,'kcall-ctrl-ic');ic.innerHTML=icon;b.append(ic);
 if(badge!=null){const bd=el('span',String(badge),'kcall-ctrl-badge');b.append(bd)}
 b.append(el('span',label,'kcall-ctrl-label'));
 return b;
}
function kBadge(size='md'){
 const img=el('img',undefined,'kcall-k kcall-k-'+size);img.src=KELO_K_ICON;img.alt='KELO';return img;
}

/** Abre el flujo completo de llamada. reason: 'welcome'|'return'|'manual'. */
export function openKelffrenCall({reason='manual',onStartLesson,onOpenTutor}={}){
 if(overlayOpen)return;
 overlayOpen=true;
 const storage=storageOf();
 const root=document.createElement('div');root.id='kcall-overlay';document.body.append(root);
 const wrap=el('div',undefined,'kcall-root');wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');
 root.append(wrap);
 const answers={};let testAnswers=[];
 let timers=[];
 const later=(fn,ms)=>{const id=setTimeout(fn,ms);timers.push(id);return id};
 const close=()=>{timers.forEach(clearTimeout);timers=[];stopRing();stopClock();overlayOpen=false;root.remove()};
 const plan0=readPlan(storage);
 let step={kind:'video'};

 /* --- Reloj de llamada y timbre --- */
 let clockInt=null,callStart=0;
 function startClock(){
  if(callStart)return;callStart=Date.now();
  const tick=()=>{const t=root.querySelector('.kcall-timer');if(t){const s=Math.floor((Date.now()-callStart)/1000);t.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}};
  tick();clockInt=setInterval(tick,1000);
 }
 function stopClock(){if(clockInt)clearInterval(clockInt);clockInt=null}
 let ringInt=null;
 function startRing(){
  if(ringInt)return;
  playCallSound('ring');
  ringInt=setInterval(()=>playCallSound('ring'),SOUND_CUES.ring.gap);
 }
 function stopRing(){if(ringInt)clearInterval(ringInt);ringInt=null}
 // El timbre solo puede sonar tras el primer toque (política del navegador).
 root.addEventListener('pointerdown',()=>{if(root.querySelector('.kcall-incoming'))startRing()},{once:false});

 /* --- 1) Llamada entrante --- */
 function incoming(){
  step={kind:'incoming'};
  vibrate([180,90,180,90,180]);
  wrap.replaceChildren();
  const s=el('section',undefined,'kcall-stage kcall-incoming');wrap.append(s);
  const brand=el('div',undefined,'kcall-brand');brand.append(kBadge('sm'),el('span','KELO Academy','kcall-brand-name'));s.append(brand);
  const ring=el('div',undefined,'kcall-ring');
  const img=el('img',undefined,'kcall-avatar');img.src=KELFFREN_AVATAR;img.alt='Kelffren, tu tutor KELO';
  ring.append(img);s.append(ring);
  s.append(el('p','Videollamada entrante','kcall-eyebrow'));
  s.append(el('h1','Kelffren','kcall-name'));
  s.append(el('p','Tu tutor KELO','kcall-sub'));
  s.append(el('p',reason==='return'?'Te echo de menos. Retomamos donde ibas, en unos minutos.':reason==='manual'?'Tú me llamaste. Vamos a hablar.':'Te llamo para darte la bienvenida y armar tu plan en una sola llamada.','kcall-reason'));
  const actions=el('div',undefined,'kcall-actions');
  const no=el('button',undefined,'kcall-round is-decline');no.type='button';no.setAttribute('aria-label','Ahora no');
  const noIc=el('span',undefined,'kcall-round-ic');noIc.innerHTML=ICONS.phoneDown;no.append(noIc,el('span','Ahora no','kcall-round-label'));
  no.onclick=()=>{stopRing();playCallSound('hangup');writeCallState(storage,{lastDeclinedAt:Date.now()});close()};
  const yes=el('button',undefined,'kcall-round is-accept');yes.type='button';yes.setAttribute('aria-label','Aceptar');
  const yesIc=el('span',undefined,'kcall-round-ic');yesIc.innerHTML=ICONS.video;yes.append(yesIc,el('span','Aceptar','kcall-round-label'));
  yes.onclick=()=>{stopRing();playCallSound('connect');vibrate(40);plan0?openTutor():(draftStep?resumeDraft():videocall())};
  actions.append(no,yes);s.append(actions);
  s.append(el('p','Llamada dentro de la app. Sin coste.','kcall-note'));
 }
 function openTutor(){draftStep=null;close();onOpenTutor?.()}
 function resumeDraft(){
  const d=draftStep;draftStep=null;
  Object.assign(answers,d.answers||{});testAnswers=[...(d.testAnswers||[])];
  if(d.kind==='test')runTest(d.i||0);
  else if(d.kind==='goal')askGoal();
  else if(d.kind==='minutes')askMinutes();
  else if(d.kind==='situation')askSituation();
  else if(d.kind==='deadline')askDeadline();
  else videocall();
 }

 /* --- Cromo de reunión (barra superior, mosaico, PiP, controles) --- */
 function meeting({panel=null}={}){
  wrap.replaceChildren();
  const s=el('section',undefined,'kcall-stage kcall-meet');wrap.append(s);
  const top=el('header',undefined,'kcall-topbar');
  const tLeft=el('div',undefined,'kcall-top-left');tLeft.append(kBadge('sm'));
  const tTitles=el('div',undefined,'kcall-top-titles');
  tTitles.append(el('strong','KELO Academy — Tu primera clase','kcall-top-title'),el('span','Kelffren · Tú','kcall-top-sub'));
  tLeft.append(tTitles);top.append(tLeft);
  const tRight=el('div',undefined,'kcall-top-right');
  const secure=el('span',undefined,'kcall-secure');const lk=el('span',undefined,'kcall-secure-ic');lk.innerHTML=ICONS.lock;secure.append(lk,document.createTextNode('Segura'));
  tRight.append(secure,el('span','0:00','kcall-timer'));top.append(tRight);s.append(top);
  startClock();

  const body=el('div',undefined,'kcall-body');s.append(body);
  const tileWrap=el('div',undefined,'kcall-tilewrap'+(panel?' has-panel':''));
  const tile=el('div',undefined,'kcall-tile');
  if(WELCOME_VIDEO){
   const v=el('video',undefined,'kcall-video-el');v.src=WELCOME_VIDEO;v.autoplay=true;v.playsInline=true;v.loop=true;v.poster=KELFFREN_POSTER;tile.append(v);
  }else{
   const img=el('img',undefined,'kcall-video-img');img.src=KELFFREN_AVATAR;img.alt='Kelffren en videollamada';tile.append(img);
  }
  const tag=el('span',undefined,'kcall-nametag');tag.append(el('span',undefined,'kcall-mic-dot'),document.createTextNode('Kelffren · KELO Academy'));tile.append(tag);
  tileWrap.append(tile);
  const pip=el('div',undefined,'kcall-pip');
  pip.append(el('span','T','kcall-pip-initial'),el('span','Tú','kcall-pip-label'));
  tileWrap.append(pip);
  const react=el('div',undefined,'kcall-reaction');react.hidden=true;const rIc=el('span',undefined,'kcall-reaction-ic');rIc.innerHTML=ICONS.thumb;react.append(rIc);tileWrap.append(react);
  body.append(tileWrap);
  const caption=el('div',undefined,'kcall-captionbar');caption.hidden=true;body.append(caption);
  if(panel)body.append(panel);

  const pop=el('div',undefined,'kcall-pop');pop.hidden=true;s.append(pop);
  const hint=el('div',undefined,'kcall-hint');hint.hidden=true;s.append(hint);

  const bar=el('footer',undefined,'kcall-controls');
  const mic=iconBtn('Silencio',ICONS.mic);
  let muted=false;
  mic.onclick=()=>{muted=!muted;mic.classList.toggle('is-off',muted);mic.querySelector('.kcall-ctrl-label').textContent=muted?'Activar':'Silencio';playCallSound('click')};
  const vid=iconBtn('Video',ICONS.video);
  let camOff=false;
  vid.onclick=()=>{camOff=!camOff;vid.classList.toggle('is-off',camOff);pip.classList.toggle('is-off',camOff);vid.querySelector('.kcall-ctrl-label').textContent=camOff?'Encender':'Video';playCallSound('click')};
  const parts=iconBtn('Participantes',ICONS.users,{badge:2});
  parts.onclick=()=>{playCallSound('click');togglePop('Participantes · 2','Kelffren · KELO Academy (anfitrión)\nTú · Alumno')};
  const chat=iconBtn('Chat',ICONS.chat);
  chat.onclick=()=>{playCallSound('click');togglePop('Chat de la clase','Kelffren: Hola, soy Kelffren. Bienvenido a KELO Academy.')};
  const reactBtn=iconBtn('Reacciones',ICONS.thumb);
  reactBtn.onclick=()=>{playCallSound('click');react.hidden=false;react.classList.remove('is-pop');void react.offsetWidth;react.classList.add('is-pop');later(()=>{react.hidden=true},1300)};
  const hang=iconBtn('Colgar',ICONS.phoneDown,{cls:'is-hangup'});
  let armed=false,armTimer=null;
  hang.onclick=()=>{
   playCallSound('click');
   if(!armed){
    armed=true;hang.classList.add('is-armed');hang.querySelector('.kcall-ctrl-label').textContent='¿Seguro?';
    hint.hidden=false;hint.replaceChildren();
    hint.append(el('span','Tu avance se guarda. La llamada sigue donde ibas.'));
    const back=el('button','Volver','kcall-hint-btn');back.type='button';
    back.onclick=()=>{armed=false;hang.classList.remove('is-armed');hang.querySelector('.kcall-ctrl-label').textContent='Colgar';hint.hidden=true;if(armTimer)clearTimeout(armTimer)};
    hint.append(back);
    armTimer=setTimeout(()=>{if(armed)back.onclick()},4000);
    return;
   }
   if(armTimer)clearTimeout(armTimer);
   playCallSound('hangup');vibrate(30);
   draftStep={...step,answers:{...answers},testAnswers:[...testAnswers]};
   close();
  };
  function togglePop(title,text){
   if(!pop.hidden&&pop.dataset.title===title){pop.hidden=true;return}
   pop.dataset.title=title;pop.hidden=false;pop.replaceChildren();
   pop.append(el('strong',title,'kcall-pop-title'),el('p',text,'kcall-pop-text'));
  }
  bar.append(mic,vid,parts,chat,reactBtn,hang);s.append(bar);
  return {stage:s,tile,caption,setSpeaking:on=>tile.classList.toggle('is-speaking',!!on)};
 }
 function showCaption(meet,text){
  meet.caption.hidden=false;meet.caption.replaceChildren();
  meet.caption.append(el('p',text,'kcall-subtitle'));
 }

 /* --- 2) Videollamada de bienvenida + primera pregunta --- */
 function videocall(){
  step={kind:'video'};
  const panel=el('div',undefined,'kcall-panel kcall-inpanel');
  const meet=meeting({panel});
  playVoice1(VOICE1_GREETING_AUDIO);
  // Subtítulos por líneas (2,7 s/línea = audio Voz 1 real de 8,05 s), anillo encendido mientras habla.
  meet.setSpeaking(true);
  GREETING_LINES.forEach((line,i)=>{
   later(()=>showCaption(meet,line),i*2700);
  });
  later(()=>{meet.setSpeaking(false)},GREETING_LINES.length*2700);
  later(()=>playVoice1(VOICE1_QUESTION_AUDIO),GREETING_LINES.length*2700+400);
  const q=el('div',undefined,'kcall-firstq');
  q.append(el('h2','¿Ya sabes algo de inglés?'));
  const row=el('div',undefined,'kcall-chips is-big');
  const test=el('button','Quiero una prueba','kcall-chip');test.type='button';test.onclick=()=>{playCallSound('click');runTest(0)};
  const zero=el('button','Empezar de 0','kcall-chip');zero.type='button';
  zero.onclick=()=>{playCallSound('click');answers.level='cero';answers.levelTest=null;askGoal()};
  row.append(test,zero);q.append(row);panel.append(q);
 }

 /* --- 3) Prueba de nivel corta y real --- */
 function questionPanel(eyebrow){
  const panel=el('div',undefined,'kcall-panel kcall-inpanel');
  panel.append(el('p',eyebrow,'kcall-eyebrow'));
  return panel;
 }
 function runTest(i){
  step={kind:'test',i};
  if(i>=LEVEL_TEST.length){
   const panel=questionPanel('Prueba corta · resultado');
   const scored=scoreLevelTest(testAnswers);
   answers.levelTest={correct:scored.correct,answers:[...testAnswers]};
   answers.level=scored.level;
   panel.append(el('h2','Tu resultado'));
   panel.append(el('p','Acertaste '+scored.correct+' de '+LEVEL_TEST.length+'. '+scored.label,'kcall-result'));
   panel.append(el('p','Tu plan empieza en el día '+scored.startDay+' de Ganar Más. Sin examen grande, sin vergüenza.','kcall-note'));
   const b=el('button','Seguir con mi plan','kcall-btn is-accept');b.type='button';b.onclick=askGoal;panel.append(b);
   meeting({panel});
   return;
  }
  const q=LEVEL_TEST[i];
  const panel=questionPanel('Prueba corta · '+(i+1)+' de '+LEVEL_TEST.length);
  panel.append(el('h2',q.q));
  meeting({panel});
  chips(panel,q.options.map((label,idx)=>({label,idx})),opt=>{
   testAnswers[i]=opt.idx;
   step={kind:'test',i:i+1};
   const fb=questionPanel(opt.idx===q.correct?'¡Bien!':'Casi. Así se dice:');
   fb.append(el('h2',q.options[q.correct]));
   fb.append(el('p',q.why,'kcall-result'));
   const next=el('button','Seguir','kcall-btn is-accept');next.type='button';next.onclick=()=>runTest(i+1);fb.append(next);
   meeting({panel:fb});
  });
 }

 /* --- 4) Preguntas del plan (sin repetir nivel) --- */
 function askStep(kind,eyebrow,title,options,onPick){
  step={kind};
  const panel=questionPanel(eyebrow);
  panel.append(el('h2',title));
  meeting({panel});
  chips(panel,options,onPick,{big:true});
 }
 function askGoal(){askStep('goal','Tu plan · 1 de 4','¿Para qué necesitas inglés?',GOALS,opt=>{answers.goal=opt.id;askMinutes()})}
 function askMinutes(){askStep('minutes','Tu plan · 2 de 4','¿Cuántos minutos al día?',MINUTES.map(m=>({label:m+' minutos',id:m})),opt=>{answers.minutes=opt.id;askSituation()})}
 function askSituation(){askStep('situation','Tu plan · 3 de 4','¿Qué situación te urge primero?',SITUATIONS,opt=>{answers.situation=opt.id;askDeadline()})}
 function askDeadline(){askStep('deadline','Tu plan · 4 de 4','¿En cuánto tiempo lo necesitas?',DEADLINES,opt=>{answers.deadline=opt.id;showPlan()})}

 /* --- 5) Plan generado --- */
 function showPlan(){
  step={kind:'plan'};draftStep=null;
  const plan=buildPlan(answers);
  writePlan(storage,plan);
  playCallSound('chime');
  wrap.replaceChildren();
  const s=el('section',undefined,'kcall-stage kcall-plan');wrap.append(s);
  const brand=el('div',undefined,'kcall-brand');brand.append(kBadge('sm'),el('span','KELO Academy','kcall-brand-name'));s.append(brand);
  s.append(el('p','Tu plan, hecho en esta llamada','kcall-eyebrow'));
  s.append(el('h2',plan.goalLabel));
  s.append(el('p',plan.objective,'kcall-objective'));
  s.append(el('p',plan.minutes+' min al día · '+plan.deadlineLabel.toLowerCase()+' · empiezas en: '+plan.levelLabel,'kcall-note'));
  const list=el('div',undefined,'kcall-chapters');
  for(const ch of plan.chapters){const c=el('div',undefined,'kcall-chapter');c.append(el('strong',ch.title),el('span',ch.detail));list.append(c)}
  s.append(list);
  s.append(el('p','Primera lección: '+plan.firstLesson.title+' — «'+plan.firstLesson.phrase+'»','kcall-first'));
  const start=el('button','Empezar ahora','kcall-btn is-accept');start.type='button';
  start.onclick=()=>{close();onStartLesson?.(plan)};
  const laterBtn=el('button','Ahora no','kcall-btn');laterBtn.type='button';laterBtn.onclick=close;
  const actions=el('div',undefined,'kcall-actions');actions.append(laterBtn,start);s.append(actions);
 }
 function chips(parent,options,onPick,{big=false}={}){
  const box=el('div',undefined,'kcall-chips'+(big?' is-big':''));
  for(const opt of options){
   const b=el('button',opt.label,'kcall-chip');b.type='button';
   b.onclick=()=>{playCallSound('click');onPick(opt)};box.append(b);
  }
  parent.append(box);return box;
 }
 incoming();
}

/** Disparo automático: 1 vez al día como máximo, respetando el ajuste. Devuelve el motivo o null. */
export function maybeAutoCall({delayMs=3500,onStartLesson,onOpenTutor,canOpen}={}){
 const storage=storageOf();
 touchSeen(storage);
 const reason=autoCallReason(storage);
 if(!reason)return null;
 setTimeout(()=>{
  if(overlayOpen || (canOpen && !canOpen()))return;
  if(!autoCallReason(storage))return;
  writeCallState(storage,{lastAutoDay:dayKey(Date.now())});
  openKelffrenCall({reason,onStartLesson,onOpenTutor});
 },delayMs);
 return reason;
}

/** Panel para la vista Tutor: botón de llamada, plan guardado, rehacer y ajuste on/off. */
export function mountCallPanel(box,{onStartLesson,onOpenTutor}={}){
 const storage=storageOf();
 const panel=el('section',undefined,'reader tutor-panel kcall-panel');
 panel.append(el('h2','Tu llamada con Kelffren'),el('p','Kelffren te llama dentro de la app, te hace 5 preguntas y te deja tu plan listo. Sin llamada telefónica y sin coste.'));
 const callBtn=el('button','Que Kelffren me llame','primary');callBtn.type='button';
 callBtn.onclick=()=>openKelffrenCall({reason:'manual',onStartLesson,onOpenTutor});
 panel.append(callBtn);
 const plan=readPlan(storage);
 if(plan){
  const boxPlan=el('div',undefined,'kcall-plan-mini');
  boxPlan.append(el('strong','Tu plan: '+plan.goalLabel),el('p',plan.objective),el('p','Primera lección: '+plan.firstLesson.title));
  const start=el('button','Empezar ahora','primary');start.type='button';start.onclick=()=>onStartLesson?.(plan);
  const redo=el('button','Rehacer mi plan');redo.type='button';
  redo.onclick=()=>{draftStep=null;clearPlan(storage);openKelffrenCall({reason:'manual',onStartLesson,onOpenTutor})};
  boxPlan.append(start,redo);panel.append(boxPlan);
 }
 const state=readCallState(storage);
 const row=el('label',undefined,'tutor-memory-row');
 const check=el('input');check.type='checkbox';check.checked=state.enabled;
 check.onchange=()=>writeCallState(storage,{enabled:check.checked});
 row.append(check,document.createTextNode(' Permitir que Kelffren me llame (máximo 1 vez al día). Si lo apagas, nunca te llamará solo.'));
 panel.append(row);
 box.append(panel);
 return panel;
}
export {PLAN_KEY};
