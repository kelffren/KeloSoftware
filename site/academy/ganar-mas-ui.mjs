// «Inglés para Ganar Más» screens: the single course card for Explorar and the PREMIUM course screen (rediseño 2026-12-10).
// La portada antigua (cerdito/audífonos, «Empezar gratis») se borró el 2026-12-14 por orden del fundador:
// portada con progreso del episodio, próxima meta y ruta de 30 días jugable
// (ganar-mas-days.mjs + ganar-mas-player.mjs), repasos SRS vencidos, documentación de la metodología, panel del
// ecosistema (curso serio vs apps de práctica). Los módulos «Profundiza» salieron de Curso (orden 2026-12-12).
// El progreso clásico viene de ganar-mas-model.mjs (solo LEE el estado histórico); el de la ruta 30 vive en su
// propia clave (ganar-mas-days.mjs). Nada se migra y nadie pierde progreso.
import {el,button as btn,icon,artImage,celebrate,pathOffset} from './ui.mjs';
import {COURSE_TITLE,MODULES,pathItems,courseProgress,nextItem,planDay,readCourseMeta} from './ganar-mas-model.mjs';
import {DAYS,MILESTONES,shouldKnow,readPlan,writePlan,currentDay,dueCards,VOICE_PASS,personalizeDay,personalizeText,routeStreak,readActivity,recordRouteActivity} from './ganar-mas-days.mjs?v=escena-premium-1';
import {EPISODES,ACTS,actOf,THEMES,KELFFREN,setArt} from './ganar-mas-cine.mjs?v=escena-premium-2';
import {sfx, wireCourseButtons, setEffects, courseVoice, stopCourseVoice, prepareMic, warmEffects, leaveCourseAudio} from './ganar-mas-audio.mjs?v=habito-1';
import {OFICIOS,readOficio,writeOficio,oficioById} from './ganar-mas-oficios.mjs';
import {renderReminderControl,scheduleLocalReminder} from './ganar-mas-recordatorio.mjs';
import {renderHomeRetentionStrip} from './ganar-mas-retencion.mjs?v=habito-1';
import {renderExpress60s,renderPhraseBank} from './ganar-mas-habito.mjs?v=habito-3';
import {renderNewYorkMap} from './ganar-mas-cine-w1.mjs?v=cine-w1-2';
import {readMeta,openSignificadoOnboarding,renderMetaStrip,renderWeeklySimRow,openWeeklySimulator,renderEmergencyPocket} from './ganar-mas-significado.mjs?v=significado-1';
import {renderLondonHub} from './ganar-mas-london.mjs?v=london-1';
export {leaveCourseAudio};


function bar(percent,label){
  const row=el('div',undefined,'ac-progress');const track=el('div',undefined,'ac-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label',label);
  track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(percent));
  const fill=el('span');fill.style.width=percent+'%';track.append(fill);row.append(track,el('span',percent+' %','ac-pct'));return row;
}

/** Explorar: one card for the whole English course, one button (Empezar / Continuar). */
export function ganarMasCard(state,{onOpen,compact}={}){
  const p=courseProgress(state),next=nextItem(state),total=pathItems().length;
  const card=el('section',undefined,'ac-continue gm-card'+(compact?' is-compact':''));card.setAttribute('aria-label',COURSE_TITLE);
  const text=el('div',undefined,'ac-continue-text');
  const sub=p.started?(next?'Siguiente: '+next.title:'Curso completado')+' · '+p.done+' de '+p.total:total+' lecciones · '+MODULES.filter(m=>!m.extra).length+' módulos · 30 días';
  text.append(el('span','Inglés','ac-eyebrow'),el('h3',COURSE_TITLE),el('p',sub,'ac-sub'));
  const go=btn(undefined,()=>onOpen(),'ac-cta');go.append(el('span',p.started?'Seguir la clase':'Entrar a clase'));
  const face=el('img',undefined,'gm-card-face');face.src=KELFFREN.saludo;face.alt='Kelffren, tu mentor';face.loading='lazy';
  card.append(text,bar(p.percent,'Progreso de '+COURSE_TITLE),go,face);
  if(!compact){const art=el('div',undefined,'ac-continue-art');art.append(artImage('headset',{size:200}));card.append(art)}
  return card;
}

/* ——— PORT EXACTO del espacio ingles-para-ganar-mas v7 (muestra previa) ———
 * TopBar/Home/tabbar de client/src/App.tsx + theme.css, assets del espacio en
 * ./assets/ganar-mas-espacio/. Títulos/semanas/frase día 1: course.ts del espacio. */
const GME_WEEKS=[['Supervivencia','A1'],['Rutina y trabajo','A2'],['Historias y opiniones','Núcleo B1'],['Mundo real sin guion','B1 funcional']];
const GME_TITLES=DAYS.map(d=>d.title); // fuente única: título de ruta = título de lección (armonía ciclo 5)
const GME_SVG={
 menu:'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 17h16"/></svg>',
 temple:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M4 18h16M6 18v-7M10 18v-7M14 18v-7M18 18v-7M2 11l10-7 10 7H2z"/></svg>',
 play:'<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
 volume:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.4 5.6a9 9 0 0 1 0 12.8"/></svg>',
 repeat:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
 book:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/></svg>',
 check:'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
 mic:'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/></svg>',
 chev:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
 chevLeft:'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
 lock:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
 gauge:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0z"/></svg>',
 volumeX:'<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="m16 9 6 6M22 9l-6 6"/></svg>',
 crown:'<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18v2H3v-2zm0-2 2-9 5 4 2-6 2 6 5-4 2 9H3z"/></svg>'};
function gmeSpeak(text,rate=.95,host){
  if(text.includes('{'))text=personalizeText(text,readPlan(globalThis.localStorage).profile);
  return courseVoice(text,{rate,host});
}
function audioStatus(page){
  const note=el('div',undefined,'gme-audio-status');
  note.setAttribute('role','status');
  page.append(note);
  return note;
}
// mejora 8/50 enganche · un único punto de reanudación en Inicio y Ruta.
function savedStep(storage,day){
  try{
    const v=JSON.parse(storage.getItem('kelo-ganar-mas-resume-v1'));
    return v?.day===day&&Number.isInteger(v.step)&&v.step>0&&v.step<10?v.step:0;
  }catch{return 0}
}
function consumeUnlockDay(storage,plan){
  try{
    const raw=storage?.getItem?.('kelo-ganar-mas-unlock-v1');
    if(!raw)return 0;
    storage.removeItem('kelo-ganar-mas-unlock-v1');
    const n=Number(raw);
    return Number.isInteger(n)&&n>=1&&n<=30&&plan?.days?.[n]?.done?n:0;
  }catch{return 0}
}
function openOficioSheet(page,storage,onPicked,{canClose=false}={}){
  page.querySelector('.gm-oficio-sheet')?.remove();
  const sheet=el('div',undefined,'gm-oficio-sheet');
  sheet.setAttribute('role','dialog');
  sheet.setAttribute('aria-modal','true');
  sheet.setAttribute('aria-label','¿En qué trabajas?');
  const inner=el('div',undefined,'gm-oficio-inner');
  const head=el('div',undefined,'gm-oficio-head');
  const av=el('img');av.src='./assets/ganar-mas-espacio/kelffren-avatar.webp';av.alt='Kelffren, tu mentor';av.className='gm-oficio-av';
  const titleWrap=el('div');
  titleWrap.append(el('p','PERSONALIZA TU CURSO','gm-oficio-kicker'),el('h2','¿En qué trabajas?','gm-oficio-title'),el('p','Adaptamos frases útiles y tu conversación final a tu trabajo real.','gm-oficio-sub'));
  head.append(av,titleWrap);
  const current=readOficio(storage);
  const grid=el('div',undefined,'gm-oficio-grid');
  for(const o of OFICIOS){
    const b=btn(undefined,()=>{
      writeOficio(storage,o.id);
      sfx('tab');
      sheet.remove();
      onPicked?.(o);
    },'gm-oficio-opt'+(current===o.id?' is-picked':''));
    b.append(el('span',o.emoji,'gm-oficio-emoji'),el('span',o.label,'gm-oficio-label'));
    grid.append(b);
  }
  inner.append(head,grid);
  if(canClose){
    const close=btn('Cerrar',()=>sheet.remove(),'gm-oficio-skip');
    inner.append(close);
  } else {
    const skip=btn('Elegir después (usar inglés general)',()=>{writeOficio(storage,'otro');sheet.remove();onPicked?.(oficioById('otro'));},'gm-oficio-skip');
    inner.append(skip);
  }
  sheet.append(inner);
  page.append(sheet);
}

function gmeHome(page,{cur,due,onBack,onOpenDay,onShowMap,openMenu,storage,resumeStep,unlockDay=0}){
  warmEffects();
  audioStatus(page);
  const day=Math.min(Math.max(cur,1),30), week=Math.min(4,Math.ceil(day/7)), dayCur=DAYS[day-1];
  const top=el('header',undefined,'gme-top');
  const menu=btn(undefined,()=>openMenu('menu'),'gme-menu');
  menu.setAttribute('aria-label','Menú del curso');menu.setAttribute('aria-haspopup','dialog');menu.innerHTML=GME_SVG.menu;
  const brand=el('p',undefined,'gme-brand');brand.innerHTML=GME_SVG.temple;brand.append(el('span','KELO ACADEMY'));
  const avatar=btn(undefined,onBack,'gme-avatar');avatar.setAttribute('aria-label','Kelffren, tu mentor: volver a la Academia');
  const avImg=el('img');avImg.src='./assets/ganar-mas-espacio/kelffren-avatar.webp';avImg.alt='Kelffren, tu mentor';avatar.append(avImg);
  top.append(menu,brand,avatar);page.append(top);
  const hero=el('section',undefined,'gme-hero');hero.setAttribute('aria-label','Tu día en el curso');
  const heroText=el('div',undefined,'gme-hero-text');
  const streak=routeStreak(storage);
  const kicker=cur>30?'Curso completado':'Día '+day+' de 30 · '+GME_WEEKS[week-1][1];
  const h1=el('h1');h1.innerHTML='Inglés para<br>la vida real';
  heroText.append(el('p',kicker,'gme-eyebrow'),h1,el('p',streak>0?streak+(streak===1?' día seguido':' días seguidos'):'Semana '+week+' · '+GME_WEEKS[week-1][0]));
  scheduleLocalReminder(storage);
  const planHome=readPlan(storage);
  const doneCountHome=DAYS.filter(x=>planHome.days?.[x.n]?.done).length;
  let refreshExtras=()=>{};
  const openMetaEditor=({canClose=true}={})=>openSignificadoOnboarding(page,storage,()=>{
    metaStrip._refresh?.();
    refreshExtras();
  },{canClose});
  const metaStrip=renderMetaStrip({storage,doneCount:doneCountHome,onEdit:()=>openMetaEditor({canClose:true})});
  heroText.append(metaStrip);
  hero.append(heroText);page.append(hero);
  page.append(renderHomeRetentionStrip(storage,readActivity(storage),{cur,onStartToday:()=>onOpenDay?.(day,resumeStep?'resume':'day')}));
  let refreshPhrase;
  const refreshHabits=[];
  if(cur<=30){
    const ep=el('section',undefined,'gme-episode');ep.setAttribute('aria-label','Tu conversación de hoy');
    const epImg=el('img');epImg.src='./assets/ganar-mas-espacio/thumb-dia-'+day+'.webp';epImg.alt='Escena de tu episodio de hoy, día '+day+' del curso'; /* ciclo 27: miniatura propia del día, la misma del mapa (armonía) */
    const epText=el('div',undefined,'gme-episode-text');
    epText.append(el('p','Episodio '+String(day).padStart(2,'0')+(resumeStep?' · En curso':''),'gme-ep-kicker'),el('h2',GME_TITLES[day-1]));
    if(day===1&&!resumeStep)epText.append(el('p','Hoy atiendes a tu primer cliente en inglés.','path-hook'));
    if(resumeStep){
      const steps=el('div',undefined,'path-steps');
      steps.setAttribute('aria-label','Paso '+(resumeStep+1)+' de 10');
      for(let i=0;i<10;i++)steps.append(el('span',undefined,i<resumeStep?'done':i===resumeStep?'here':''));
      epText.append(steps);
    }
    const start=btn(undefined,()=>onOpenDay?.(day,resumeStep?'resume':'day'),'gme-start'+(resumeStep?' gme-resume':''));
    start.innerHTML=GME_SVG.play;
    if(resumeStep)start.setAttribute('aria-label','Seguir donde ibas · paso '+(resumeStep+1)+' de 10');
    start.append(el('span',resumeStep?'Continuar · Paso '+(resumeStep+1)+' de 10':'Empezar lección'));
    ep.append(epImg,epText,start);page.append(ep);
    const distractors=DAYS.filter(x=>x.n!==day&&x.phrases?.[0]?.[1]).slice(0,4).map(x=>x.phrases[0][1]);
    const makeExpress=profile=>renderExpress60s({
      storage,
      dayObj:dayCur,
      distractors,
      profile,
      onSpeak:(txt,rate)=>{courseVoice(txt,{rate});},
      onComplete:({firstToday})=>{
        sfx('finish');
        if(firstToday){
          recordRouteActivity(storage);
          const pNow=readPlan(storage);pNow.xp=(pNow.xp||0)+10;writePlan(storage,pNow);
        }
      },
    });
    let expressEl=makeExpress(readPlan(storage).profile);page.append(expressEl);
    refreshHabits.push(profile=>{const nextEl=makeExpress(profile);expressEl.replaceWith(nextEl);expressEl=nextEl;});
    const phrase=day===1?['How can I help you today?','¿En qué puedo ayudarle hoy?']:dayCur.phrases[0];
    const ph=el('section',undefined,'gme-phrase');ph.setAttribute('aria-label','Frase del día');
    const english=el('p',undefined,'gme-phrase-en');english.lang='en';
    const translation=el('p',undefined,'gme-phrase-es');
    const phText=el('div');phText.append(el('p','Frase del día','gme-eyebrow'),english,translation);
    const speak=btn(undefined,()=>gmeSpeak(english.textContent),'gme-speak');
    speak.innerHTML=GME_SVG.volume;
    refreshPhrase=profile=>{
      english.textContent=personalizeText(phrase[0],profile);
      translation.textContent=personalizeText(phrase[1],profile);
      speak.setAttribute('aria-label','Escuchar la frase del día en inglés: '+english.textContent);
    };
    refreshPhrase(readPlan(storage).profile);
    const updateDailyPhrase=refreshPhrase;
    refreshPhrase=profile=>{updateDailyPhrase(profile);refreshHabits.forEach(fn=>fn(profile));};
    const reveal=btn('Ver traducción',()=>{
      translation.hidden=!translation.hidden;
      reveal.textContent=translation.hidden?'Ver traducción':'Ocultar traducción';
      reveal.setAttribute('aria-expanded',String(!translation.hidden));
    },'path-reveal');
    translation.hidden=true;reveal.setAttribute('aria-expanded','false');
    phText.append(reveal);ph.append(speak,phText);page.append(ph);
  }
  const ruta=el('section',undefined,'gme-route');ruta.id='gme-ruta';ruta.setAttribute('aria-label','Tu ruta');
  const rHead=el('div',undefined,'gme-route-head');rHead.append(el('h2','Tu ruta'));
  const verMapa=btn(undefined,onShowMap);verMapa.setAttribute('aria-label','Ver Tu ruta completa');verMapa.append(el('span','Ver mapa'));verMapa.insertAdjacentHTML('beforeend',GME_SVG.chev);rHead.append(verMapa);
  const row=el('div',undefined,'gme-route-row');
  const lockNote=el('p','','gme-week-sub');lockNote.setAttribute('role','status');lockNote.hidden=true; /* ciclo 33: tocar un candado explica, no calla */
  const startDay=Math.min(Math.max(1,day-2),25);
  for(let d=startDay;d<startDay+6;d++){
    const isDone=d<cur,isNext=d===cur&&cur<=30,isLocked=d>cur,isMile=Boolean(MILESTONES[d]);
    const cls='gme-node'+(isDone||isNext?' on':'')+(isDone?' completed':'')+(isNext?' is-current':'')+(isLocked?' is-locked':'')+(isMile?' is-milestone':'')+(unlockDay===d?' is-just-done':'')+(unlockDay&&d===unlockDay+1?' is-unlocking':'');
    const node=btn(undefined,()=>{if(d<=cur)onOpenDay?.(d,isNext&&resumeStep?'resume':'day');else{sfx('locked');lockNote.hidden=false;lockNote.textContent='El Día '+d+' se abre al terminar el Día '+(d-1)+'.';lockNote.scrollIntoView({block:'nearest'})}},cls);
    if(isLocked)node.setAttribute('aria-disabled','true');
    if(isNext)node.setAttribute('aria-current','step');
    node.setAttribute('aria-label','Día '+d+': '+GME_TITLES[d-1]+(isDone?' (completado)':isNext?' (hoy)':' (bloqueado)'));
    if(isDone&&!isNext){node.innerHTML=isMile?GME_SVG.crown:GME_SVG.check;}
    else if(isLocked){node.innerHTML='<span class="gme-node-num">'+d+'</span><span class="gme-node-lock" aria-hidden="true">'+GME_SVG.lock+'</span>';}
    else{node.innerHTML='<span class="gme-node-num">'+d+'</span><span class="gme-node-tag" aria-hidden="true">Hoy</span>';}
    row.append(node);
  }
  const mic=btn(undefined,()=>onOpenDay?.(day,'day'),'gme-mic');mic.setAttribute('aria-label',cur>30?'Hablar en voz alta: repasar tu conversación final del Día 30':'Hablar en voz alta: entrar a la lección de hoy'); /* ciclo 38: al terminar el curso el micrófono no muere, repasa el Día 30 hablando */mic.innerHTML=GME_SVG.mic;row.append(mic);
  ruta.append(rHead,row,lockNote);page.append(ruta);
  const simSlot=el('div',undefined,'gms-slot gms-sim-slot');
  const pocketSlot=el('div',undefined,'gms-slot gms-pocket-slot');
  const launchSim=(wk)=>openWeeklySimulator({
    page,
    week:wk,
    storage,
    onSpeak:(txt,rate)=>courseVoice(txt,{rate}),
    onAwardXp:(bonus)=>{const pNow=readPlan(storage);pNow.xp=(pNow.xp||0)+bonus;writePlan(storage,pNow);},
    onDone:()=>refreshExtras(),
  });
  refreshExtras=()=>{
    simSlot.replaceChildren(renderWeeklySimRow({week,storage,onOpen:launchSim}));
    pocketSlot.replaceChildren(renderEmergencyPocket({storage,onSpeak:(txt,rate)=>courseVoice(txt,{rate})}));
    if(typeof londonHub!=='undefined')londonHub._refresh?.();
  };
  refreshExtras();
  page.append(simSlot,pocketSlot);
  const planNow=readPlan(storage);const doneDayNums=DAYS.filter(x=>planNow.days?.[x.n]?.done).map(x=>x.n);
  const makeBank=profile=>renderPhraseBank({
    storage,
    days:DAYS,
    doneDayNums,
    curDay:day,
    profile,
    onSpeak:(txt,rate)=>{courseVoice(txt,{rate});},
    onPractice:()=>{sfx('shadow');},
  });
  let bankEl=makeBank(planNow.profile);page.append(bankEl);
  refreshHabits.push(profile=>{const nextEl=makeBank(profile);bankEl.replaceWith(nextEl);bankEl=nextEl;});
  const londonHub=renderLondonHub({storage,dayObj:dayCur,onSpeak:(txt,rate)=>courseVoice(txt,{rate}),onProgressChanged:()=>{metaStrip._refresh?.();refreshExtras();}});
  page.append(londonHub);
  page.append(renderReminderControl(storage,{compact:true}));
  const onHome=()=>{sfx('tab');document.querySelector('#scroll')?.scrollTo(0,0)};
  page.append(gmeTabbar({map:false,onHome,onRoute:onShowMap,openMenu,due:due.length}));
  if(!readMeta(storage)&&!readOficio(storage)){
    openMetaEditor({canClose:false});
  }
  top.id='gme-top';
  return refreshPhrase;
}

/* Mapa «Tu ruta» calcado del espacio (MapView): hero columnas+puente NY, tabs de semana,
   timeline numerada con miniaturas cinematográficas y cierre con micrófono vintage. */
/* Videos de YouTube agrupados por semana para no cortar el camino serpenteante de niveles. */
const GME_WEEK_VIDEOS={
  1:[
    {url:'https://youtu.be/vYg-ygLOsIo',img:'https://i.ytimg.com/vi/vYg-ygLOsIo/hqdefault.jpg',title:'Casi pagas $150 por no saber saludar en inglés',sub:'Video en YouTube · Día 1'},
    {url:'https://youtu.be/iZcUVatl7QE',img:'https://i.ytimg.com/vi/iZcUVatl7QE/hqdefault.jpg',title:'No digas "I call me": así suenas en tu primer día',sub:'Video en YouTube · Día 2'},
    {url:'https://youtu.be/pyi_rJkVmks',img:'https://i.ytimg.com/vi/pyi_rJkVmks/hqdefault.jpg',title:'El cliente no quiso pagarme la entrega y pasó esto',sub:'Video en YouTube · Día 3'},
    {url:'https://youtu.be/TQBBN3VYcZI',img:'https://i.ytimg.com/vi/TQBBN3VYcZI/hqdefault.jpg',title:'No digas “I want” al mesero: pide así en inglés',sub:'Video en YouTube · Día 4'},
    {url:'https://youtu.be/DUp0jcfO0eM',img:'https://i.ytimg.com/vi/DUp0jcfO0eM/hqdefault.jpg',title:'¿Este tren va para Manhattan? Casi todos se equivocan',sub:'Video en YouTube · Día 5'},
    {url:'https://youtu.be/RIgrsI_qSkA',img:'https://i.ytimg.com/vi/RIgrsI_qSkA/hqdefault.jpg',title:'Me perdí en el Bronx y nadie me entendía',sub:'Video en YouTube · Día 6'},
    {url:'https://youtu.be/LMVFz4uXNW0',img:'https://i.ytimg.com/vi/LMVFz4uXNW0/hqdefault.jpg',title:'Tu primera conversación en inglés sin decir solo yes',sub:'Video en YouTube · Día 7'}
  ],
  3:[
    {url:'https://youtu.be/zcg2phVURwc',img:'https://i.ytimg.com/vi/zcg2phVURwc/hqdefault.jpg',title:'Rentar un apartamento en inglés: casi firma sin entender',sub:'Video en YouTube · Día 15'},
    {url:'https://youtu.be/mDB5r4c37Ok',img:'https://i.ytimg.com/vi/mDB5r4c37Ok/hqdefault.jpg',title:'Aprende 10 frases y en un mes le explicas todo al doctor en inglés (no digas "I have pain in my...")',sub:'Video en YouTube · Día 17'}
  ],
  4:[
    {url:'https://youtu.be/lhS251bO3E0',img:'https://i.ytimg.com/vi/lhS251bO3E0/hqdefault.jpg',title:'Pide el viernes libre a tu jefe en inglés',sub:'Video en YouTube · Día 24'},
    {url:'https://youtu.be/s68h5QU5NtI',img:'https://i.ytimg.com/vi/s68h5QU5NtI/hqdefault.jpg',title:'Si te aprendes estas 10 frases, en 30 días pasas tu entrevista de trabajo en inglés',sub:'Video en YouTube · Bonus empleo'},
    {url:'https://youtu.be/PdROZfI3LIQ',img:'https://i.ytimg.com/vi/PdROZfI3LIQ/hqdefault.jpg',title:'10 frases y en un mes abres tu cuenta de banco en inglés sin pagar de más',sub:'Video en YouTube · Bonus dinero'},
    {url:'https://youtu.be/aq0VvJhqDaY',img:'https://i.ytimg.com/vi/aq0VvJhqDaY/hqdefault.jpg',title:'10 frases y en un mes hablas inglés en la escuela de tu hijo (no digas "my son is in problem")',sub:'Video en YouTube · Bonus familia'}
  ]
};
const GME_WEEK_SUB=['Esta semana aprendes a atender a un cliente.','Cuentas tu día, tu pasado y tus planes.','Conversas, opinas y negocias.','Todo mezclado, a velocidad real.'];
// Una sola barra para el curso y el mapa. Los diálogos conservan la posición de origen.
function gameIcon(index){
  const frame=el('span',undefined,'gme-toy');
  frame.setAttribute('aria-hidden','true');
  const img=el('img');img.alt='';img.draggable=false;
  img.src='./assets/ganar-mas-espacio/menu-retos.webp';
  img.style.left=-(index%3)*100+'%';
  img.style.top=-Math.floor(index/3)*100+'%';
  frame.append(img);return frame;
}
function gmeTabbar({map,onHome,onRoute,openMenu,due}){
  const nav=el('nav',undefined,'gme-tabbar');nav.setAttribute('aria-label','Navegación del curso');
  const inner=el('div');
  const entries=[
    ['Inicio',onHome],['Ruta',onRoute],
    ['Repaso',()=>openMenu('review')],['Método',()=>openMenu('guide')]
  ];
  entries.forEach(([name,run],i)=>{
    const b=btn(undefined,run,'gme-tab');
    b.append(gameIcon(i),el('span',name));
    if(i===(map?1:0)){b.classList.add('on');b.setAttribute('aria-current','page')}
    if(i>1)b.setAttribute('aria-haspopup','dialog');
    if(i===2&&due)b.append(el('span',String(due),'gme-badge'));
    inner.append(b);
  });
  nav.append(inner);return nav;
}

function courseMenu(page,{type,day,due,onOpenDay,storage,showMap,onBack,showMethod}){
  stopCourseVoice();sfx('modalOpen');
  const dialog=el('dialog',undefined,'gme-sheet');
  const heading=el('h2',type==='review'?'Elige un reto':type==='guide'?'Cómo aprender':'Menú del curso');
  heading.id='gme-sheet-title';dialog.setAttribute('aria-labelledby',heading.id);
  const close=btn('×',()=>dialog.close(),'gme-dismiss');close.setAttribute('aria-label','Cerrar menú');
  const head=el('header');head.append(heading,close);dialog.append(head);
  function item(icon,label,detail,run){
    const row=btn(undefined,()=>{dialog.close('go');run()},'gme-choice');
    const text=el('span');text.append(el('strong',label),el('small',detail));
    row.append(gameIcon(icon),text);row.insertAdjacentHTML('beforeend',GME_SVG.chev);dialog.append(row);
    return row;
  }
  const challenges=()=>{
    item(6,'Une las parejas','Conecta cuatro traducciones',()=>onOpenDay(day,'pairs'));
    item(4,'Afina el oído','Escucha y elige la frase',()=>onOpenDay(day,'ear'));
  };
  if(type==='review'){
    dialog.append(el('p',due.length?'Repasos pendientes · '+due.length:'Sin repasos vencidos hoy. Practica a tu ritmo.'));
    for(const card of due.slice(0,5))item(2,'Repasar el día '+card.day,GME_TITLES[card.day-1],()=>onOpenDay(card.day,'review'));
    challenges();
  }else if(type==='guide'){
    for(const [index,question,answer] of [
      [5,'¿Cómo escucho una frase?','Toca Escuchar o Más lento. En Por partes puedes oír cada fragmento por separado.'],
      [6,'¿Qué pasa si fallo?','Prueba otra vez. En los retos, la última frase que fallaste vuelve primero al jugar otra ronda.'],
      [2,'¿Qué se guarda?','Los retos sirven para practicar. Al completar un episodio por primera vez recibes sus XP y avanzas en la ruta.']
    ]){
      const tip=el('details');const summary=el('summary',question);
      summary.prepend(gameIcon(index));tip.append(summary,el('p',answer));
      tip.ontoggle=()=>{if(tip.open)sfx('pop')};dialog.append(tip);
    }
    item(3,'Ver el método completo','Aprendizaje, memoria y voz',showMethod);
  }else{
    item(1,'Tu ruta','Ver las 30 conversaciones',showMap);
    challenges();
    let enabled=true;
    try{enabled=storage.getItem('kelo-ganar-mas-cine-sound')!=='off'}catch{}
    const sound=btn(undefined,()=>{
      enabled=!enabled;setEffects(enabled);
      try{storage.setItem('kelo-ganar-mas-cine-sound',enabled?'on':'off')}catch{}
      paint();if(enabled)sfx('matchOk');
    },'gme-choice');
    const toggle=el('strong',undefined,'gme-toggle');
    sound.setAttribute('role','switch');sound.setAttribute('aria-label','Efectos de sonido');
    function paint(){toggle.textContent=enabled?'Sí':'No';sound.setAttribute('aria-checked',String(enabled))}
    sound.append(gameIcon(5),el('strong','Efectos de sonido'),toggle);paint();dialog.append(sound);
    item(0,'Volver a la Academia','Salir del curso',onBack);
  }
  dialog.addEventListener('close',()=>{if(dialog.returnValue!=='go')sfx('modalClose');dialog.remove()});
  dialog.addEventListener('click',event=>{
    if(event.target===dialog&&event.clientY<dialog.getBoundingClientRect().top)dialog.close();
  });
  page.append(dialog);dialog.showModal();
}
function gmeZigzagSvg(count, progressIdx, unlocking){
  const NS='http://www.w3.org/2000/svg';
  const pitch=112, topY=50, cx=56, stepX=14;
  const h=Math.max(120, topY*2+(count-1)*pitch);
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('class','gme-zz-svg'+(unlocking?' is-unlocking':''));
  svg.setAttribute('viewBox','0 0 340 '+h);
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  const pts=[];
  for(let i=0;i<count;i++)pts.push([cx+pathOffset(i)*stepX, topY+i*pitch]);
  const buildD=(endIdx)=>{
    if(endIdx<=0)return '';
    let d='M '+pts[0][0]+' '+pts[0][1];
    for(let i=0;i<endIdx;i++){
      const [x1,y1]=pts[i],[x2,y2]=pts[i+1],my=(y1+y2)/2;
      d+=' C '+x1+' '+my+', '+x2+' '+my+', '+x2+' '+y2;
    }
    return d;
  };
  const track=document.createElementNS(NS,'path');
  track.setAttribute('class','gme-zz-track');
  track.setAttribute('d',buildD(count-1));
  svg.append(track);
  if(progressIdx>0){
    const prog=document.createElementNS(NS,'path');
    prog.setAttribute('class','gme-zz-progress'+(unlocking?' is-drawing':''));
    prog.setAttribute('d',buildD(Math.min(progressIdx,count-1)));
    svg.append(prog);
  }
  return svg;
}

function gmePathBoard({cur,plan30d,resumeStep,onOpenDay,unlockDay=0,storage,onOpenSim}){
  const board=el('div',undefined,'gme-path-board');
  board.addEventListener('error',event=>{
    const img=event.target;
    if(img.matches?.('a.gme-tl-card img')&&img.src.startsWith('https://i.ytimg.com/')){
      img.src='./assets/ganar-mas-espacio/thumb-dia-1.webp';
    }
  },true);
  let week=Math.min(4,Math.ceil(Math.min(Math.max(cur,1),30)/7));
  const lockNote=el('p','','gme-week-sub');lockNote.setAttribute('role','status');lockNote.hidden=true; /* ciclo 33 */
  const tabs=el('div',undefined,'gme-week-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Semanas del curso');
  const body=el('div',undefined,'gme-path-body');
  const paint=()=>{
    [...tabs.children].forEach((t,i)=>{t.classList.toggle('on',i===week-1);t.setAttribute('aria-selected',String(i===week-1))});
    body.replaceChildren();
    const head=el('div',undefined,'gme-week-head');
    head.append(el('h2',GME_WEEKS[week-1][0]),el('span',GME_WEEKS[week-1][1],'gme-week-level'));
    body.append(head,el('p',GME_WEEK_SUB[week-1],'gme-week-sub'));
    const from=(week-1)*7+1,to=week===4?30:week*7,count=to-from+1;
    let progressIdx=0;
    for(let d=from;d<=to;d++){
      if(plan30d.days[d]?.done||d===cur)progressIdx=d-from;
    }
    const hasUnlock=unlockDay>=from&&unlockDay<to;
    if(week===1){body.append(renderNewYorkMap({cur,plan30d,resumeStep,unlockDay,onOpenDay}));}
    const stage=el('div',undefined,'gme-zz-stage');
    stage.append(gmeZigzagSvg(count,progressIdx,hasUnlock));
    const list=el('ol',undefined,'gme-timeline gme-zigzag');list.setAttribute('aria-label','Conversaciones de la semana '+week);
    for(let d=from;d<=to;d++){
      const idx=d-from;
      const done=!!plan30d.days[d]?.done,isNext=d===cur&&cur<=30,locked=!done&&!isNext,isClosing=d===to,isMile=Boolean(MILESTONES[d]);
      const title=isClosing?(week===1?'Tu primera conversación':week===2?'HITO 2 · Hablar con tu jefe sin miedo':week===3?'HITO 3 · Contar tu historia':'HITO FINAL · Tu conversación de 10 minutos'):GME_TITLES[d-1];
      const li=el('li',undefined,'gme-zz-item'+(isNext?' is-current':'')+(isMile?' is-milestone':''));
      li.style.setProperty('--zz-offset',String(pathOffset(idx)));
      const row=btn(undefined,()=>{if(!locked)onOpenDay?.(d,isNext&&resumeStep?'resume':'day');else{sfx('locked');lockNote.hidden=false;lockNote.textContent='El Día '+d+' se abre al terminar el Día '+(d-1)+'.';li.append(lockNote);lockNote.scrollIntoView({block:'nearest'})}},'gme-tl-row' /* ciclo 42: aviso de candado visible donde tocas, no arriba fuera de pantalla */+(isClosing?' closing':''));
      row.classList.add(done?'gm-gold-done':isNext?'gm-gold-now':'gm-dim'); /* mejora 36/50 enganche: oro hasta tu día, penumbra después */
      if(locked)row.setAttribute('aria-disabled','true');
      if(isNext)row.setAttribute('aria-current','step');
      row.setAttribute('aria-label','Día '+d+': '+title+(done?' (completado, repasar)':isNext?' (hoy)':' (bloqueado)'));
      const nodeWrap=el('span',undefined,'gme-zz-node-wrap');
      if(isNext){
        const tag=el('span',resumeStep?'Seguir':'Empezar','gme-zz-tag');
        tag.setAttribute('aria-hidden','true');
        nodeWrap.append(tag);
      }
      const numCls='gme-tl-num'+(isNext?' on':done?' done':' locked')+(isMile?' gme-zz-crown':'')+(unlockDay===d?' is-just-done':'')+(unlockDay&&d===unlockDay+1?' is-unlocking':'');
      const num=el('span',undefined,numCls);
      if(isMile){
        num.innerHTML=GME_SVG.crown+'<span class="gme-zz-num-sub">'+d+'</span>';
      }else if(done&&!isNext){
        num.innerHTML=GME_SVG.check;
      }else if(locked){
        num.innerHTML='<span class="gme-zz-num-sub">'+d+'</span>';
      }else{
        num.textContent=String(d);
      }
      nodeWrap.append(num);
      const card=el('span',undefined,'gme-tl-card');
      const thumb=el('img');thumb.src='./assets/ganar-mas-espacio/'+'thumb-dia-'+d+'.webp';thumb.alt='';thumb.loading='lazy';
      const texts=el('span',undefined,'gme-tl-texts');texts.append(el('strong',title));
      if(isClosing)texts.append(el('span',week===1?'Hito · Graba de 1 a 2 minutos':'Hito · Graba tu conversación de la semana','gme-tl-sub'));
      else if(locked){/* Deuda abierta: el día bloqueado enseña la escena que espera (hook real, fuente única), sin desbloquear nada. */
        const hookParts=DAYS[d-1].hook.split('. ');const joined=hookParts.slice(0,2).join('. ');let teaser=hookParts[0].length<28&&joined.length<=85?joined:hookParts[0];
        if(!/[.!?…»]$/.test(teaser))teaser+='.';
        texts.append(el('span',teaser,'gme-tl-sub gme-tl-teaser'));
        row.setAttribute('aria-label','Día '+d+': '+title+' (bloqueado). '+teaser);
      }
      card.append(thumb,texts);
      const state=el('span',undefined,'gme-tl-state'+(isNext?' play':''));
      state.innerHTML=isNext?GME_SVG.play:locked?GME_SVG.lock:GME_SVG.chev;
      card.append(state);row.append(nodeWrap,card);li.append(row);list.append(li);
    }
    stage.append(list);
    body.append(stage);
    if(storage&&onOpenSim){
      body.append(renderWeeklySimRow({week,storage,compact:true,onOpen:wk=>onOpenSim(wk,paint)}));
    }
    const vids=GME_WEEK_VIDEOS[week]||[];
    if(vids.length){
      const vidBox=el('details',undefined,'gme-week-videos');
      vidBox.append(el('summary','🎬 Videos extra de la Semana '+week+' ('+vids.length+' en YouTube)'));
      const vidList=el('div',undefined,'gme-week-videos-list');
      for(const v of vids){
        const a=el('a',undefined,'gme-tl-card gme-yt-card');
        a.href=v.url;a.target='_blank';a.rel='noopener';
        a.setAttribute('aria-label','Ver en YouTube: '+v.title);
        const vi=el('img');vi.src=v.img;vi.alt='';vi.loading='lazy';
        const vt=el('span',undefined,'gme-tl-texts');
        vt.append(el('strong',v.title),el('span',v.sub,'gme-tl-sub'));
        a.append(vi,vt,el('span','▶','gme-tl-state'));
        vidList.append(a);
      }
      vidBox.append(vidList);
      body.append(vidBox);
    }
  };
  for(let wk=1;wk<=4;wk++){const t=btn(undefined,()=>{sfx('tab');lockNote.hidden=true;week=wk;paint()},'gme-week-tab');t.setAttribute('role','tab');t.append(el('span','Semana '+wk),el('span',undefined,'gme-week-bar'));tabs.append(t)}
  tabs.addEventListener('keydown',event=>{
    const jump=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:0;
    if(!jump)return;
    event.preventDefault();
    const tab=tabs.children[(week-1+jump+4)%4];tab.focus();tab.click();
  });
  let origin;
  body.addEventListener('touchstart',e=>{origin=e.touches.length===1?e.touches[0]:null},{passive:true});
  body.addEventListener('touchend',e=>{
    if(!origin||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-origin.clientX,dy=e.changedTouches[0].clientY-origin.clientY;
    origin=null;
    if(Math.abs(dx)<60||Math.abs(dx)<2*Math.abs(dy))return;
    const tab=tabs.children[week-1+(dx<0?1:-1)];
    if(tab){tab.click();tabs.scrollIntoView({block:'nearest'})}
  },{passive:true});
  board.append(tabs,lockNote,body);
  paint();
  return board;
}

function gmeMap({cur,plan30d,resumeStep,due,onBack,onOpenDay,openMenu,unlockDay=0,storage}){
  const wrap=el('div',undefined,'gme-map');
  wrap.setAttribute('aria-label','Tu ruta de 30 conversaciones');
  const top=el('header',undefined,'gme-top');
  const back=btn(undefined,onBack,'gme-menu');back.setAttribute('aria-label','Volver al curso');back.innerHTML=GME_SVG.chevLeft;
  const brand=el('p',undefined,'gme-brand');brand.innerHTML=GME_SVG.temple;brand.append(el('span','KELO ACADEMY'));
  const avatar=btn(undefined,onBack,'gme-avatar');avatar.setAttribute('aria-label','Kelffren, tu mentor: volver al curso');
  const avImg=el('img');avImg.src='./assets/ganar-mas-espacio/kelffren-avatar.webp';avImg.alt='Kelffren, tu mentor';avatar.append(avImg);
  top.append(back,brand,avatar);wrap.append(top);
  const hero=el('section',undefined,'gme-map-hero');
  const heroText=el('div',undefined,'gme-map-hero-text');
  // mejora 36/50 enganche · la barra cuenta días aprobados, no días transcurridos.
  const goldDone=DAYS.filter(d=>plan30d.days[d.n]?.done).length;
  heroText.append(el('p','30 conversaciones','gme-eyebrow'),el('h1','Tu ruta'),el('p',goldDone+' de 30 completadas'));
  const track=el('progress',undefined,'path-meter');track.max=30;track.value=goldDone;
  track.setAttribute('aria-label','Tu camino en oro');
  heroText.append(track);hero.append(heroText);wrap.append(hero);
  const today=btn(undefined,()=>onOpenDay?.(Math.min(cur,30),cur<=30&&resumeStep?'resume':'day'),'path-today');
  today.innerHTML=GME_SVG.play;
  today.append(el('span',cur>30?'Repasar la conversación final':(resumeStep?'Continuar':'Empezar')+' el día '+cur));
  if(storage){
    const mapMeta=renderMetaStrip({storage,doneCount:goldDone,compact:true,onEdit:()=>openSignificadoOnboarding(wrap,storage,()=>mapMeta._refresh?.(),{canClose:true})});
    wrap.append(mapMeta);
  }
  const onOpenSim=(wk,repaint)=>openWeeklySimulator({
    page:wrap,
    week:wk,
    storage,
    onSpeak:(txt,rate)=>courseVoice(txt,{rate}),
    onAwardXp:(bonus)=>{const pNow=readPlan(storage);pNow.xp=(pNow.xp||0)+bonus;writePlan(storage,pNow);},
    onDone:()=>repaint?.(),
  });
  wrap.append(today,gmePathBoard({cur,plan30d,resumeStep,onOpenDay,unlockDay,storage,onOpenSim}));
  const onRoute=()=>{sfx('tab');document.querySelector('#scroll')?.scrollTo(0,0)};
  wrap.append(gmeTabbar({map:true,onHome:onBack,onRoute,openMenu,due}));
  return wrap;
}

/* Lección Paso 2 pro para los 30 días (muestra Día 2 aprobada por el fundador 2026-12-15:
   «Así sí: extiéndelo a los días 2-30»). Plantilla parametrizada desde DAYS (fuente única):
   título, explicación de Kelffren desde el hook real, frase de voz EN/ES, Por partes y
   Grabar mi voz (grabación real local). Día 1 conserva sus textos exactos de la foto. */
export function gmePaso2Data(day,profile){
  const d=DAYS[day-1],t=s=>personalizeText(s,profile);
  if(day===1)return{title:d.title,say:'Entra un cliente. Salúdalo y ofrécele ayuda.',
    phrase:'How can I help you today?',phraseEs:'¿En qué puedo ayudarle hoy?',
    parts:[['How can I','Cómo puedo'],['help you','ayudarle'],['today','hoy']]};
  const voice=t(d.voice),phrases=d.phrases.map(([en,es])=>[t(en),t(es)]);
  const hit=phrases.filter(([en])=>voice.includes(en.replace(/[.!?]$/,'')));
  const phraseEs=hit.length?hit.map(([,es])=>es).join(' '):phrases[0][1];
  let parts;
  if(hit.length>=2)parts=hit.slice(0,3);
  else{/* una sola frase: se parte en 3 trozos EN/ES por palabras */
    const chunk=s=>{const w=s.replace(/[¿?¡!]/g,'').split(/\s+/),n=Math.ceil(w.length/3);
      return[w.slice(0,n).join(' '),w.slice(n,2*n).join(' '),w.slice(2*n).join(' ')].filter(Boolean)};
    const en=chunk(voice),es=chunk(phraseEs);
    parts=en.map((x,i)=>[x,es[i]||'']);
  }
  const hook=t(d.hook),sent=hook.split(/(?<=[.!?])\s+/);
  let say=sent[0]||hook;
  if(say.length<70&&sent[1]&&(say+' '+sent[1]).length<=112)say+=' '+sent[1];
  return{title:d.title,say,phrase:voice,phraseEs,parts};
}
// Las rondas son opcionales. Sólo el reproductor de la lección acredita XP.
function practiceGame(phrases,play,hear,stop,voiceEnabled,entry){
  const practice=el('details',undefined,'gme-practice');
  const summary=el('summary');
  const art=el('img');art.src='./assets/ganar-mas-espacio/kelffren-retos.webp';art.alt='';
  const label=el('span',undefined,'gme-challenge-label');
  const title=el('strong');
  const action=el('span',undefined,'gme-challenge-action');
  summary.append(art,label,title,action);
  const panel=el('section',undefined,'gme-pairs');
  const modes=el('div',undefined,'gme-modes');
  const pairs=btn('Parejas',()=>{if(mode!=='pairs')round('pairs')});
  const ear=btn('De oído',()=>{if(mode!=='ear')round('ear')});
  pairs.prepend(gameIcon(6));ear.prepend(gameIcon(4));modes.append(pairs,ear);
  const meter=el('div',undefined,'gme-pair-meter');
  meter.setAttribute('aria-hidden','true');
  const score=el('p',undefined,'gme-pair-score');score.setAttribute('role','status');
  const board=el('div',undefined,'gme-board');
  function feedback(good,message){
    if(!good)panel.dataset.chain='0';
    if(good&&!won&&Number(panel.dataset.chain)>1)message=panel.dataset.chain+' seguidas · '+message;
    score.dataset.result=good?'yes':'no';
    score.replaceChildren(gameIcon(good?7:8),el('span',message));
  }
  const next=btn('Otra ronda',()=>round(mode),'gme-start');
  const switchMode=btn('',()=>round(mode==='pairs'?'ear':'pairs'),'gme-switch');
  panel.append(modes,meter,score,board,next,switchMode);
  practice.append(summary,panel);

  let mode='pairs',reserve,hits,errors,firstTry,won=false;
  const difficult=new Map();
  let attempt=0;
  function retry(item){difficult.set(item,++attempt)}
  function shuffle(items){
    const out=[...items];
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function banner(){
    summary.dataset.art=won?'win':mode;
    label.textContent=won?'RETO SUPERADO':'RETO RÁPIDO';
    title.textContent=won?(errors?'¡Lo lograste!':'¡Perfecto!'):mode==='ear'?'Afina el oído':'Une las parejas';
    action.textContent=practice.open?'Cerrar −':won?'Ver resultado':hits?'Continuar ›':'Jugar ›';
  }
  // La ficha viaja al medidor sin mover el botón que se acaba de tocar.
  function reward(source,goal){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches || !source.animate)return;
    const start=source.getBoundingClientRect(), end=goal.getBoundingClientRect();
    const x=start.left+start.width/2, y=start.top+start.height/2;
    const badge=gameIcon(7);
    badge.classList.add('gme-flying');
    badge.style.left=(x-17)+'px';badge.style.top=(y-17)+'px';
    panel.append(badge);
    const dx=end.left+end.width/2-x,dy=end.top+end.height/2-y;
    const flight=badge.animate([
      {transform:'scale(.4)',opacity:0},
      {transform:'translateY(-12px) scale(1.2)',opacity:1,offset:.2},
      {transform:'translate('+dx*.65+'px,'+dy*.65+'px) scale(1)',opacity:1,offset:.69},
      {transform:'translate('+dx+'px,'+dy+'px) scale(.3)',opacity:0}
    ],{duration:520,easing:'ease-out'});
    flight.onfinish=flight.oncancel=()=>badge.remove();
  }
  function advance(item,clean,source){
    if(clean){firstTry++;difficult.delete(item)}
    const goal=meter.children[hits++];
    goal.classList.add('filled');
    if(hits<meter.childElementCount)reward(source,goal);
    if(clean)panel.dataset.chain=String(Number(panel.dataset.chain||0)+1);
    play(hits===meter.childElementCount?(errors?'finish':'levelUp'):'correct');
  }
  function finish(){
    won=true;banner();
    celebrate(practice,{pieces:errors?20:40});
    feedback(true,firstTry+' de '+hits+' al primer intento. '+(errors?'Las más difíciles vuelven primero.':'¡Todas a la primera!'));
    next.hidden=switchMode.hidden=false;
    switchMode.textContent=mode==='pairs'?'Probar de oído':'Jugar a las parejas';
    practice.scrollIntoView({block:'start'});
  }
  function round(type){
    if(practice.isConnected)stop();
    panel.dataset.chain='0';
    mode=type;won=false;hits=errors=firstTry=0;
    pairs.setAttribute('aria-pressed',String(type==='pairs'));
    ear.setAttribute('aria-pressed',String(type==='ear'));
    delete score.dataset.result;board.replaceChildren();
    next.hidden=switchMode.hidden=true;
    const pool=shuffle(phrases).sort((a,b)=>(difficult.get(b)||0)-(difficult.get(a)||0));
    // Cuatro de las cinco frases del episodio. Rotar la que quedó fuera.
    if(reserve&&pool[4]===reserve)[pool[3],pool[4]]=[pool[4],pool[3]];
    reserve=pool[4];
    const set=pool.slice(0,4);
    meter.replaceChildren(...set.map(()=>el('span')));
    banner();
    if(type==='pairs')pairBoard(set);else listenBoard(set);
    if(practice.open){play('select');practice.scrollIntoView({block:'start'})}
  }
  function pairBoard(set){
    const grid=el('div',undefined,'gme-pair-grid');
    const right=shuffle(set);
    if(right.every((item,i)=>item===set[i]))right.push(right.shift());
    let picked=null;
    const missed=new Set();
    score.textContent='Toca una frase y su traducción.';
    function tile(pair,side){
      const b=btn(pair[side],()=>{
        grid.querySelectorAll('.miss').forEach(x=>x.classList.remove('miss'));
        picked?.b.setAttribute('aria-pressed','false');
        if(!picked||picked.side===side){
          picked=picked?.b===b?null:{b,pair,side};
          b.setAttribute('aria-pressed',String(!!picked));
          if(!picked){stop();play('tokenRemove')}
          else if(side===0)hear(pair[0]);else play('tokenPlace');
          return;
        }
        if(pair===picked.pair){
          for(const node of [picked.b,b]){node.disabled=true;node.classList.add('matched')}
          advance(pair,!missed.has(pair),b);
          feedback(true,hits+' / '+set.length+' · '+pair[1]);
          if(hits===set.length){
            // Dejar una guía bilingüe en lugar del tablero desordenado.
            for(const pair of set)grid.append(...rows.get(pair));
            finish();
          }
        }else{
          errors++;play('wrong');
          for(const value of [pair,picked.pair]){missed.add(value);retry(value)}
          b.classList.add('miss');picked.b.classList.add('miss');
          feedback(false,'No coinciden. Prueba otra pareja.');
        }
        if(side===0)hear(pair[0]);
        picked=null;
      },'gme-pair');
      b.lang=side?'es':'en';b.setAttribute('aria-pressed','false');
      return b;
    }
    const rows=new Map(set.map(pair=>[pair,[tile(pair,1),tile(pair,0)]]));
    set.forEach((pair,i)=>grid.append(rows.get(pair)[0],rows.get(right[i])[1]));
    board.append(grid);
  }
  function listenBoard(set){
    delete score.dataset.result;
    const current=set[hits];
    let failed=false,answered=false,ready=false;
    score.textContent='¿Qué significa lo que escuchas?';
    const prompt=el('div',undefined,'gme-ear-controls');
    const transcript=el('strong','','gme-transcript');transcript.lang='en';
    const choices=el('div',undefined,'gme-ear-choices');
    function listen(rate){
      if(!voiceEnabled()){delete score.dataset.result;score.textContent='Voz silenciada. Actívala arriba o toca «Ver frase».';return}
      ready=true;
      if(!answered){delete score.dataset.result;score.textContent='¿Qué significa lo que escuchas?'}
      const token=++request;
      hear(current[0],rate).then(ok=>{
        if(!ok&&token===request&&practice.open&&prompt.isConnected&&!answered)
          score.textContent='Prueba otra vez o toca «Ver frase».';
      });
    }
    let request=0;
    const normal=btn('Escuchar',()=>listen(.95));
    normal.prepend(gameIcon(5));
    const slow=btn('Más lento',()=>listen(.65));
    const hint=btn('Ver frase',()=>{ready=true;transcript.textContent=current[0];hint.hidden=true},'gme-hint');
    prompt.append(normal,slow);
    board.replaceChildren(prompt,hint,transcript,choices);
    const options=shuffle([current,...shuffle(phrases.filter(x=>x!==current)).slice(0,2)]);
    for(const item of options){
      const choice=btn(item[1],()=>{
        if(answered)return;
        if(!ready){feedback(false,'Toca Escuchar o Ver frase antes de elegir.');return}
        if(item!==current){
          failed=true;errors++;retry(current);
          choice.disabled=true;choice.classList.add('miss');play('wrong');
          feedback(false,'Esa sería «'+item[0]+'». Escucha otra vez.');
          return;
        }
        answered=true;advance(current,!failed,choice);
        for(const option of choices.children)option.disabled=true;
        choice.classList.add('matched');hint.hidden=true;
        transcript.textContent=current[0];
        if(hits===set.length){finish();return}
        feedback(true,'¡Correcto! '+hits+' de '+set.length);
        const more=btn('Siguiente frase',()=>{stop();listenBoard(set)},'gme-start gme-ear-next');
        board.append(more);more.scrollIntoView({block:'nearest'});
      },'gme-pair');
      choices.append(choice);
    }
    if(practice.open){practice.scrollIntoView({block:'start'});normal.focus({preventScroll:true})}
  }
  round(entry==='ear'?'ear':'pairs');
  practice.addEventListener('toggle',()=>{
    stop();banner();
    if(practice.open){play('select');practice.scrollIntoView({block:'start'})}
  });
  return practice;
}

export function ganarMasLessonPaso2(box,{day=1,storage,onExit,onContinue,entry='day'}){
  const data=gmePaso2Data(day,storage?readPlan(storage).profile:null);
  const flip=day%2===0; /* Kelffren alterna de lado día a día (Día 2 aprobado: izquierda) */
  const page=el('div',undefined,'gm-course gm-espacio gme-lesson');box.append(page);wireCourseButtons(page);
  let voiceOn=true;
  warmEffects();
  sfx('select');
  function stopPlayback(){
    stopCourseVoice();
    status.querySelector('audio')?.pause();
  }
  const top=el('header',undefined,'gme-lesson-top');
  const back=btn(undefined,()=>{gone=true;stopPlayback();clearTimeout(recTimer); /* ciclo 53: salir o seguir de Paso 2 apaga la voz que suena, no te persigue a otra pantalla */recTimer=null;if(recorder&&recorder.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop());onExit?.()},'gme-menu');back.setAttribute('aria-label','Salir de la lección'); /* ciclo 45: salir de Paso 2 grabando apaga el micrófono, igual que seguir */back.innerHTML=GME_SVG.chevLeft;
  const brand=el('p',undefined,'gme-brand');brand.innerHTML=GME_SVG.temple;brand.append(el('span','KELO ACADEMY'));
  const mute=btn(undefined,()=>{voiceOn=!voiceOn;mute.innerHTML=voiceOn?GME_SVG.volume:GME_SVG.volumeX;mute.setAttribute('aria-pressed',String(!voiceOn));if(!voiceOn)stopPlayback();
    note.textContent=voiceOn?'':'Voz silenciada. Toca el altavoz de arriba para volver a escuchar.';
    for(const button of page.querySelectorAll('.gme-narrate,.gme-outline-btn,.gme-part-row'))button.disabled=!voiceOn;
    mute.setAttribute('aria-label',voiceOn?'Silenciar la voz':'Activar la voz');},'gme-mute');
  mute.setAttribute('aria-label','Silenciar la explicación de Kelffren');mute.innerHTML=GME_SVG.volume;
  top.append(back,brand,mute);page.append(top);
  const meta=el('div',undefined,'gme-lesson-meta');
  meta.append(el('p',day===1?'EPISODIO 01':'EPISODIO '+String(day).padStart(2,'0'),'gme-eyebrow'),el('p','Práctica rápida · Día '+day,'gme-lesson-step'));
  page.append(meta);
  const segs=el('div',undefined,'gme-segments');segs.setAttribute('role','progressbar');segs.setAttribute('aria-valuenow','2');segs.setAttribute('aria-valuemin','1');segs.setAttribute('aria-valuemax','4');segs.setAttribute('aria-label','Práctica rápida · Día '+day);
  for(let i=1;i<=4;i++)segs.append(el('span',undefined,i<=2?'on':''));
  page.append(segs,el('h1',data.title,'gme-lesson-title'));
  const card=el('section',undefined,'gme-kelffren-card'+(flip?' gme-flip':''));card.setAttribute('aria-label','Kelffren te explica');
  const cardImg=el('img');cardImg.src='./assets/ganar-mas-espacio/kelffren-leccion.webp';cardImg.alt='Kelffren extendiendo la mano entre columnas corintias, con el Empire State al fondo';
  /* pose/encuadre rota por día: lado alterno + encuadre distinto en ciclo de 4 */
  const enc=[82,70,88,76][day%4];cardImg.style.objectPosition=(flip?100-enc:enc)+'% center';
  const cardText=el('div',undefined,'gme-kelffren-text');
  const kHead=el('p',undefined,'gme-kelffren-head');kHead.append(el('span','KELFFREN','gme-eyebrow'));
  const wave=el('span',undefined,'gme-wave');wave.setAttribute('aria-hidden','true');
  for(let i=0;i<4;i++){const b=el('span');b.style.animationDelay=(i*140)+'ms';wave.append(b)}
  kHead.append(wave);
  cardText.append(kHead,el('p',data.say,'gme-kelffren-say'));
  const explainHost=el('div',undefined,'gme-audio-host');
  const explain=btn('Oír explicación',()=>{
    if(!voiceOn)return;
    stopPlayback();
    courseVoice(data.say,{lang:'es',speaker:'kelffren',host:explainHost,onPlaying(active){
      wave.classList.toggle('speaking',active);
      explain.textContent=active?'Repetir explicación':'Oír explicación';
    }});
  },'gme-narrate');
  cardText.append(explain);
  card.append(cardImg,el('div',undefined,'gme-kelffren-shade'),cardText);page.append(card,explainHost);
  const note=audioStatus(page);
  const phrase=el('p',data.phrase,'gme-lesson-phrase');phrase.lang='en';
  /* frase larga envuelve en 2 líneas, sin nowrap (nota de la muestra aprobada) */
  phrase.style.whiteSpace='normal';
  phrase.style.fontSize=(data.phrase.length>55?23:data.phrase.length>38?25:27)+'px';
  page.append(phrase,el('p',data.phraseEs,'gme-lesson-phrase-es'));
  const host=el('div',undefined,'gme-audio-host');
  const listenRow=el('div',undefined,'gme-listen-row');
  const listen=btn(undefined,()=>{if(voiceOn)gmeSpeak(data.phrase,.95,host)},'gme-outline-btn'); /* ciclo 52: silenciar en Paso 2 silencia de verdad, Escuchar no suena tras silenciar */listen.innerHTML=GME_SVG.volume;listen.append(el('span','Escuchar'));
  const slower=btn(undefined,()=>{if(voiceOn)gmeSpeak(data.phrase,.65,host)},'gme-outline-btn');slower.innerHTML=GME_SVG.gauge;slower.append(el('span','Más lento'));
  listenRow.append(listen,slower);page.append(listenRow,host);
  /* ciclo 57 enganche: entrada tipo KeloLingo, la frase suena sola al entrar al Paso 2 (tras el toque que abrió la lección) y Kelffren te pide repetirla; si silencias o sales antes, no suena */
  const autoChip=el('p','Escucha y repite en voz alta.','gm-autoplay-chip');autoChip.setAttribute('role','status');page.append(autoChip);
  const welcome=setTimeout(()=>{if(voiceOn&&page.isConnected){phrase.classList.add('gm-autoplay-pulse');gmeSpeak(data.phrase,.95,host);setTimeout(()=>phrase.classList.remove('gm-autoplay-pulse'),2600)}},450);
  page.addEventListener('click',()=>clearTimeout(welcome),{capture:true,once:true});
  const practice=practiceGame(personalizeDay(DAYS[day-1],storage?readPlan(storage).profile:null).phrases,
    effect=>{if(voiceOn)sfx(effect)},
    (en,rate=.95)=>{
      if(!voiceOn)return Promise.resolve(false);
      stopPlayback();return gmeSpeak(en,rate);
    },stopPlayback,()=>voiceOn,entry);
  page.append(practice);
  page.append(el('h2','Por partes','gme-parts-title'));
  const parts=el('ol',undefined,'gme-parts');
  for(const [en,es] of data.parts){
    const li=el('li');
    const partHost=el('div',undefined,'gme-audio-host');
    const row=btn(undefined,()=>{if(voiceOn)gmeSpeak(en,.8,partHost)},'gme-part-row');
    row.setAttribute('aria-label',en+': '+es+'. Toca para oírla');
    const enEl=el('strong',en);enEl.lang='en';
    const sp=el('span',undefined,'gme-part-sp');sp.innerHTML=GME_SVG.volume;
    row.append(enEl,el('span',es,'gme-part-es'),sp);li.append(row,partHost);parts.append(li);
  }
  page.append(parts);
  const status=el('p','','gme-rec-status');status.setAttribute('role','status');
  let recorder=null,chunks=[],stream=null,audioUrl=null,recTimer=null,starting=false,gone=false; /* ciclo 51: salir de Paso 2 mientras pide permiso no abre el micrófono después */ /* ciclo 34: la grabación se para sola; ciclo 48: doble toque en Paso 2 no abre dos micrófonos */
  const rec=btn(undefined,async()=>{
    if(recorder&&recorder.state==='recording'){recorder.stop();return}
    if(starting)return;starting=true;stopPlayback();prepareMic(); /* ciclo 48: mientras pide permiso, el segundo toque no abre otro stream huérfano */
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(gone){stream?.getTracks().forEach(t=>t.stop());stream=null;starting=false;return} /* ciclo 51: ya saliste, las pistas se paran y no se graba */
      chunks=[];recorder=new MediaRecorder(stream);
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.onstop=()=>{
        clearTimeout(recTimer);recTimer=null;
        stream?.getTracks().forEach(t=>t.stop());
        if(gone)return;
        if(audioUrl)URL.revokeObjectURL(audioUrl);
        audioUrl=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType||'audio/webm'}));
        rec.classList.remove('recording');recLabel.textContent='Grabar mi voz';
        status.replaceChildren(document.createTextNode('Tu grabación: '));
        const audio=document.createElement('audio');audio.controls=true;audio.src=audioUrl;audio.setAttribute('aria-label','Escuchar tu grabación');
        status.append(audio);
      };
      recorder.start();rec.classList.add('recording');recLabel.textContent='Grabando… Detener';status.textContent='Te escucho. La grabación se para sola a los 20 segundos: tu micrófono nunca queda abierto sin límite.';
      recTimer=setTimeout(()=>{if(recorder&&recorder.state==='recording')recorder.stop()},20000);starting=false;
    }catch{starting=false;stream?.getTracks().forEach(t=>t.stop());stream=null;recorder=null;status.textContent='No pude grabar ahora: si fue el permiso, permítelo en tu navegador y toca otra vez; si tu equipo no pudo, puedes seguir la lección y decirla en tu repaso. Tu micrófono quedó apagado.'} /* ciclo 43: si la grabadora falla en Paso 2, el micrófono se apaga, no queda abierto */
  },'gme-record');
  rec.setAttribute('aria-label','Grabar mi voz repitiendo la frase');
  const recIcon=el('span',undefined,'gme-rec-icon');recIcon.innerHTML=GME_SVG.mic;
  const recLabel=el('span','Grabar mi voz');rec.append(recIcon,recLabel);
  page.append(rec,el('p','Escucha tu grabación y compárala con la mía.','gme-rec-caption'),status);
  const cont=btn(undefined,()=>{gone=true;stopPlayback();clearTimeout(recTimer);recTimer=null;if(recorder&&recorder.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop());onContinue?.()},'gme-continue'); /* ciclo 36: seguir la lección apaga el micrófono, nunca queda abierto en otra pantalla */cont.append(el('span','Seguir la lección'));cont.insertAdjacentHTML('beforeend',GME_SVG.chev);
  practice.after(cont);
  if(entry==='pairs'||entry==='ear'){
    clearTimeout(welcome);
    practice.open=true;
    requestAnimationFrame(()=>{if(practice.isConnected)practice.scrollIntoView({block:'start'})});
  }
  page.addEventListener('click',event=>{
    if(event.target.closest('.gme-part-row,.gme-outline-btn')) status.querySelector('audio')?.pause();
  },true);
  status.addEventListener('play',()=>stopCourseVoice(),true);
  return ()=>{gone=true;clearTimeout(recTimer);stream?.getTracks().forEach(t=>t.stop());if(audioUrl)URL.revokeObjectURL(audioUrl);};

}

/** Course screen (premium): hero + próxima meta + ruta 30 días jugable + SRS + metodología + ecosistema. Sin módulos: fuera por orden del fundador 2026-12-12. */
/* Orden fundador 2026-12-16 01:17 ET: mejoras DENTRO de la lección sí; fuera del curso (álbum, liga, duelo, bolsillo, memoria, cofre, insignias, árbol, recordatorio, frase del día en portada) NO. Home limpia y legible. */
export function ganarMasScreen(box,{state,storage,courses,openLesson,onBack,onOpenDay}){
  const meta=readCourseMeta(storage),today=planDay(meta.startedAt);
  const plan30d=readPlan(storage), cur=currentDay(plan30d);
  const due=dueCards(plan30d,Math.min(cur,30));
  const page=el('div',undefined,'gm-course gm-espacio');box.append(page);wireCourseButtons(page);
  const scrollToId=(id,openIt)=>{const n=page.querySelector('#'+id);if(!n)return;if(openIt&&n.tagName==='DETAILS')n.open=true;n.scrollIntoView({behavior:'smooth',block:'start'})};
  const resumeStep=savedStep(storage,cur);
  const unlockDay=consumeUnlockDay(storage,plan30d);
  page.classList.add('path-course');
  let mapEl=null;
  const hideMap=()=>{sfx('clickNav');mapEl?.remove();mapEl=null;[...page.children].forEach(c=>c.style.display='');document.querySelector('#scroll')?.scrollTo(0,0)};
  const showMap=()=>{if(mapEl)return;stopCourseVoice();sfx('tab');[...page.children].forEach(c=>c.style.display='none');
    mapEl=gmeMap({cur,plan30d,resumeStep,due:due.length,onBack:hideMap,onOpenDay,openMenu,unlockDay,storage});page.append(mapEl);
    document.querySelector('#scroll')?.scrollTo(0,0)};
  function openMenu(type){
    const showMethod=()=>{if(mapEl)hideMap();scrollToId('gme-metodo',true)};
    courseMenu(page,{type,day:Math.min(cur,30),due,onOpenDay,storage,showMap,onBack,showMethod});
  }
  const refreshPhrase=gmeHome(page,{cur,due,onBack,onOpenDay,onShowMap:showMap,openMenu,storage,resumeStep,unlockDay});
  const deskGrid=el('div',undefined,'gme-desk-grid');
  const deskMap=el('section',undefined,'gme-desk-map');
  deskMap.setAttribute('aria-label','Tu ruta de 30 conversaciones');
  const goldDoneDesk=DAYS.filter(d=>plan30d.days[d.n]?.done).length;
  const deskHead=el('div',undefined,'gme-desk-map-head');
  deskHead.append(el('h2','Tu ruta de niveles'),el('span',goldDoneDesk+' de 30 completadas','gme-desk-map-count'));
  const onOpenDeskSim=(wk,repaint)=>openWeeklySimulator({
    page,
    week:wk,
    storage,
    onSpeak:(txt,rate)=>courseVoice(txt,{rate}),
    onAwardXp:(bonus)=>{const pNow=readPlan(storage);pNow.xp=(pNow.xp||0)+bonus;writePlan(storage,pNow);},
    onDone:()=>repaint?.(),
  });
  deskMap.append(deskHead,gmePathBoard({cur,plan30d,resumeStep,onOpenDay,unlockDay,storage,onOpenSim:onOpenDeskSim}));
  const deskRight=el('div',undefined,'gme-desk-right');
  const heroNode=page.querySelector('.gme-hero');
  const tabbarNode=page.querySelector('.gme-tabbar');
  for(const sel of ['.gmr-strip','.gme-episode','.gme-phrase','.gme-route','.gms-sim-slot','.gms-pocket-slot']){
    const n=page.querySelector(sel);
    if(n)deskRight.append(n);
  }
  deskGrid.append(deskMap,deskRight);
  if(heroNode)heroNode.after(deskGrid);
  else if(tabbarNode)tabbarNode.before(deskGrid);
  else page.append(deskGrid);

  const pressure=el('section',undefined,'gm-pressure path-goal');
  const nextMile=[7,14,21,30].find(m=>m>=cur);
  const know=shouldKnow(cur); // El graduado no va por el día 31.
  const goal=el('div');
  goal.append(el('p',nextMile?'Próxima meta · Día '+nextMile:'Curso completado','gme-eyebrow'),
    el('h2',nextMile?MILESTONES[nextMile]:'30 conversaciones en inglés','ac-h2'));
  if(know.days)goal.append(el('p',know.phrases+' frases en '+know.days+(know.days===1?' conversación':' conversaciones'),'ac-sub'));
  const details=el('details',undefined,'path-recap');
  details.append(el('summary','Mi avance'));
  const streak=routeStreak(storage), veteran=readActivity(storage).length>0;
  const recap=cur>30?'Ruta completada: ya son tuyas las 30 conversaciones.':
    streak?streak+(streak===1?' día':' días')+' de práctica, tu racha sigue viva.':
    veteran?'Tu historia sigue ahí: hoy sumas un día más, sin presión.':'Empieza a tu ritmo, sin presión.';
  details.append(el('p',recap));
  if(meta.startedAt!=null&&today>cur&&cur<=30)details.append(el('p','Vuelves sin deuda: hoy una conversación y sigues a tu ritmo.'));
  for(const name of know.conversations.slice(-4))details.append(el('p','✓ '+name));
  pressure.append(goal,details);page.append(pressure);
  /* ——— PERSONALIZACIÓN: la ruta habla de ti (nombre y país reales en tus frases) ——— */
  const prof=el('section',undefined,'gm-pressure gm-profile');prof.setAttribute('aria-label','Personaliza tu ruta');
  const paintProfile=()=>{
    const cur2=readPlan(storage).profile;
    const editor=el('details');
    const summary=el('summary',cur2?.name?'Editar mi presentación':'Personalizar mis frases');
    summary.prepend(gameIcon(6));editor.append(summary);
    const intro=el('p',cur2?.name?'My name is '+cur2.name+'. I am from '+cur2.country+'.':'Usa tu nombre y tu país en los diálogos.','ac-sub');
    prof.replaceChildren(intro,editor);
    const form=el('div',undefined,'gm-profile-form');
    const inName=el('input',undefined,'gm-input');inName.type='text';inName.placeholder='Tu nombre (ej.: María)';inName.value=cur2?.name||'';inName.setAttribute('aria-label','Tu nombre');
    const inCountry=el('input',undefined,'gm-input');inCountry.type='text';inCountry.placeholder='Tu país, en inglés (ej.: Mexico)';inCountry.value=cur2?.country||'';inCountry.setAttribute('aria-label','Tu país en inglés');
    const inCountryEs=el('input',undefined,'gm-input');inCountryEs.type='text';inCountryEs.placeholder='Tu país, en español (ej.: México)';inCountryEs.value=cur2?.countryEs||'';inCountryEs.setAttribute('aria-label','Tu país en español');
    const profNote=el('p','','ac-sub');profNote.setAttribute('role','status');profNote.hidden=true; /* ciclo 30: guardar nunca en silencio */
    const save=btn(undefined,()=>{
      const name=inName.value.trim(),country=inCountry.value.trim(),countryEs=inCountryEs.value.trim();
      if(!name){profNote.hidden=false;profNote.textContent='Escribe tu nombre para guardar: tus frases dirán tu nombre, no el de un personaje.';inName.focus();return}
      if(!country||!countryEs){profNote.hidden=false;profNote.textContent='Escribe tu país en inglés y en español: no te pondremos un país que no es el tuyo.';(country?inCountryEs:inCountry).focus();return}
      const p2=readPlan(storage);
      if(!writePlan(storage,{...p2,profile:{name,country,countryEs}})){
        profNote.hidden=false;profNote.textContent='No se pudo guardar en este navegador.';return;
      }
      refreshPhrase?.({name,country,countryEs});
      paintProfile();
      prof.querySelector('summary').focus({preventScroll:true});
    },'gm-ghost');save.append(icon('done',16),el('span',cur2?.name?'Actualizar mis datos':'Guardar y hacerla mía'));
    form.append(inName,inCountry,inCountryEs,save,profNote);editor.append(form);
    if(cur2?.name){
      intro.lang='en';
      const hear=btn('Escuchar mi presentación',()=>gmeSpeak(intro.textContent),'path-reveal');
      intro.after(hear);
    }
  };
  paintProfile();page.append(prof);

  if(due.length){
    const srs=el('section',undefined,'gm-srs');srs.id='gme-repaso';srs.setAttribute('aria-label','Repaso espaciado de hoy');
    srs.append(el('h2','Repaso de hoy','ac-h2'),el('p','Tu memoria olvida en curva: estas frases vuelven justo antes de que las pierdas (días +1, +3, +7 y +14). Repásalas en voz alta.','ac-sub'));
    for(const c of due.slice(0,5)){
      const d=DAYS[c.day-1];if(!d)continue;
      const b=btn(undefined,()=>onOpenDay?.(c.day,'review'),'gm-ghost gm-srs-btn');
      b.append(icon('refresh',16),el('span','Día '+c.day+' · «'+personalizeText(d.voice,plan30d.profile)+'»'));
      srs.append(b);
    }
    if(due.length>5)srs.append(el('p','Y '+(due.length-5)+' repasos más esperando hoy: al terminar estos, los siguientes aparecen aquí. Nada se pierde.','ac-sub')); // ciclo 19: ningún repaso queda invisible
    page.append(srs);
  }

  /* ——— METODOLOGÍA (documentación adjunta) ——— */
  const method=el('details',undefined,'gm-method');method.id='gme-metodo';
  method.append(el('summary','Documentación de la metodología'));
  const mBody=el('div',undefined,'gm-method-body');
  mBody.append(
    el('p','La fórmula: frecuencia (las 721 palabras de la NGSL-Spoken, Browne & Culligan 2017, hasta ~90% del inglés hablado) × frases completas, nunca palabras sueltas × recuperación espaciada × hablar desde el día 1 con corrección.'),
    el('p','La evidencia manda: recordar sin mirar y espaciar son las técnicas de alta utilidad (Dunlosky et al., 2013); releer y subrayar, las de baja. Por eso aquí primero se explica pieza por pieza y recién después se decide, se habla y se examina de memoria, dentro de una temporada con historia y personajes que vuelven.'),
    el('p','Tiempos honestos (Cambridge): A1 ≈ 90–100 h guiadas, A2 ≈ 180–200, B1 ≈ 350–400, B2 ≈ 500–600, C1 ≈ 700–800. Este curso no promete C1 en un mes: promete que en 30 días conversas de forma útil y real en los temas de tu vida (A2 sólido, B1 funcional en ellos) mientras sigues aprendiendo. La investigación completa vive en el repositorio (docs/KELO-INGLES-GANAR-MAS.md).'),
    el('p','Tu voz se procesa solo en tu dispositivo: la grabación no se sube a ningún servidor y el puntaje (0–100, umbral '+VOICE_PASS+') es aproximado: sirve para obligarte a hablar y medir tu progreso, no es una certificación fonética.'));
  method.append(mBody);page.append(method);

  /* ——— ECOSISTEMA ——— */
  const eco=el('section',undefined,'gm-eco');eco.setAttribute('aria-label','El curso y las apps de práctica');
  eco.append(el('h2','Aquí se aprende. Fuera, se practica.','ac-h2'),
    el('p','Este curso es la parte seria de KELO: explica, exige y comprueba. Word Rush, Time Rush y KeloLingo son práctica voluntaria y ligera: juego y refuerzo, sin obligación de hablar ni bloqueos. La práctica recomendada refuerza lo del día; nunca sustituye a la lección.','ac-sub'));
  page.append(eco);
  for(const n of [...page.children]){if(n.matches('.gm-pressure,.gm-srs,.gm-method,.gm-eco'))deskRight.append(n);}

  /* UX portada: una sola acción principal (la lección de hoy) arriba; lo demás agrupado debajo. */
  page.classList.add('gm-ux');
  const uxRight=page.querySelector('.gme-desk-right');
  if(uxRight){
    const uxLabel=(text,cls)=>{const h=el('h2',text,'gm-ux-label '+cls);return h};
    const uxEpisode=uxRight.querySelector('.gme-episode');
    const uxExpress=page.querySelector(':scope > .gmh-express');
    const uxBank=page.querySelector(':scope > .gmh-bank');
    const uxReminder=[...page.children].find(n=>n.classList.contains('gm-'+'reminder'));
    const uxHero=page.querySelector(':scope > .gme-hero');
    if(uxEpisode){
      uxRight.prepend(uxEpisode);
      if(uxExpress)uxEpisode.after(uxExpress);
    }else if(uxExpress){
      uxRight.prepend(uxExpress);
    }
    const progress=uxLabel('Tu progreso','gm-ux-progress');
    const practice=uxLabel('Practica en 1 minuto','gm-ux-practice');
    const more=uxLabel('Más del curso','gm-ux-more');
    const afterExpress=uxExpress||uxEpisode;
    if(afterExpress)afterExpress.after(progress); else uxRight.prepend(progress);
    if(uxHero)progress.after(uxHero);
    uxHero?.querySelector('h1 br')?.replaceWith(' ');
    const anchorProgress=uxHero||progress;
    const strip=uxRight.querySelector('.gmr-strip');
    if(strip)anchorProgress.after(strip);
    const phrase=uxRight.querySelector('.gme-phrase');
    const simSlot=uxRight.querySelector('.gms-sim-slot');
    if(simSlot)simSlot.before(practice);
    if(phrase&&simSlot)simSlot.before(phrase);
    if(uxBank){
      const pocket=uxRight.querySelector('.gms-pocket-slot');
      (pocket||simSlot||practice).after(uxBank);
    }
    const goal=uxRight.querySelector('.path-goal');
    if(goal)goal.before(more);
    else uxRight.append(more);
    if(uxReminder)uxRight.append(uxReminder);
  }

  /* El plan clásico de 30 días se retiró de esta pantalla (auditoría premium: duplicaba la ruta día a día).
   * El modelo plan30() sigue vivo para quien lo necesite; la ruta seria ES el plan ahora. */

  /* Los módulos de siempre («Profundiza») salieron de esta pantalla por orden del fundador
   * 2026-12-12 16:29 ET («Quítalos de Curso del todo»): duplicaban «Tu ruta» con otros nombres
   * y el alumno veía dos caminos. El modelo MODULES sigue vivo en ganar-mas-model.mjs para
   * progreso y demás pantallas; aquí ya no se renderiza. */
}
