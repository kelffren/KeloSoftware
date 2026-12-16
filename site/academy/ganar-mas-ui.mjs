// «Inglés para Ganar Más» screens: the single course card for Explorar and the PREMIUM course screen (rediseño 2026-12-10).
// La portada antigua (cerdito/audífonos, «Empezar gratis») se borró el 2026-12-14 por orden del fundador:
// hero con anillo de progreso y «Día X de 30», panel de presión «Ya deberías saber», la RUTA DE 30 DÍAS jugable
// (ganar-mas-days.mjs + ganar-mas-player.mjs), repasos SRS vencidos, documentación de la metodología, panel del
// ecosistema (curso serio vs apps de práctica). Los módulos «Profundiza» salieron de Curso (orden 2026-12-12).
// El progreso clásico viene de ganar-mas-model.mjs (solo LEE el estado histórico); el de la ruta 30 vive en su
// propia clave (ganar-mas-days.mjs). Nada se migra y nadie pierde progreso.
import {el,button as btn,icon,artImage} from './ui.mjs';
import {COURSE_TITLE,MODULES,pathItems,courseProgress,nextItem,planDay,readCourseMeta} from './ganar-mas-model.mjs';
import {DAYS,MILESTONES,shouldKnow,readPlan,writePlan,currentDay,dueCards,VOICE_PASS,personalizeText,routeStreak,readActivity} from './ganar-mas-days.mjs?v=escena-premium-1';
import {EPISODES,ACTS,actOf,THEMES,KELFFREN,setArt} from './ganar-mas-cine.mjs?v=escena-premium-1';
import {sfx, courseVoice, stopCourseVoice, prepareMic, warmEffects, leaveCourseAudio} from './ganar-mas-audio.mjs?v=1';
export {leaveCourseAudio}; /* mejora 38/50 enganche: sonido oficial CC0 al voltear tarjetas */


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
 volumeX:'<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="m16 9 6 6M22 9l-6 6"/></svg>'};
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
function gmeHome(page,{cur,doneDays,due,onBack,onOpenDay,scrollToId,onShowMap}){
  warmEffects();
  audioStatus(page);
  const day=Math.min(Math.max(cur,1),30), week=Math.ceil(day/7), dayCur=DAYS[day-1];
  const top=el('header',undefined,'gme-top');
  const menu=btn(undefined,()=>onShowMap?onShowMap():scrollToId('gme-ruta'),'gme-menu');menu.setAttribute('aria-label','Ir al mapa de las 30 conversaciones');menu.innerHTML=GME_SVG.menu;
  const brand=el('p',undefined,'gme-brand');brand.innerHTML=GME_SVG.temple;brand.append(el('span','KELO ACADEMY'));
  const avatar=btn(undefined,onBack,'gme-avatar');avatar.setAttribute('aria-label','Kelffren, tu mentor: volver a la Academia');
  const avImg=el('img');avImg.src='./assets/ganar-mas-espacio/kelffren-avatar.webp';avImg.alt='Kelffren, tu mentor';avatar.append(avImg);
  top.append(menu,brand,avatar);page.append(top);
  const hero=el('section',undefined,'gme-hero');hero.setAttribute('aria-label','Tu día en el curso');
  const heroImg=el('img');heroImg.src='./assets/ganar-mas-espacio/hero-atenea.webp';heroImg.alt='Estatua de mármol de Atenea junto a columnas corintias, con el Empire State y Nueva York en hora dorada, fundidos en el mármol marfil';
  const heroText=el('div',undefined,'gme-hero-text');
  heroText.append(el('p','Día '+(cur>30?30:day)+' de 30  ·  '+(cur>30?'B1 funcional':GME_WEEKS[week-1][1]),'gme-eyebrow'));
  const h1=el('h1');h1.innerHTML='Inglés para<br>la vida real';heroText.append(h1,el('p',cur>30?'Temporada completa':'Semana '+week+' · '+GME_WEEKS[week-1][0]));
  try{const streak=routeStreak(localStorage);const veteran=readActivity(localStorage).length>0;heroText.append(el('p',streak>0?'🔥 '+streak+(streak===1?' día seguido':' días seguidos')+' · tu racha sigue viva':veteran?'Tu historia sigue ahí: hoy sumas un día más, sin presión':'Hoy sumas tu primer día seguido, sin presión','gme-eyebrow'));}catch{} /* ciclo 26: racha rota no es tu primer día */
  hero.append(heroImg,el('div',undefined,'gme-hero-shade'),el('div',undefined,'gme-hero-fade'),heroText);page.append(hero);
  if(cur<=30){
    const ep=el('section',undefined,'gme-episode');ep.setAttribute('aria-label','Tu conversación de hoy');
    const epImg=el('img');epImg.src='./assets/ganar-mas-espacio/thumb-dia-'+day+'.webp';epImg.alt='Escena de tu episodio de hoy, día '+day+' del curso'; /* ciclo 27: miniatura propia del día, la misma del mapa (armonía) */
    const epText=el('div',undefined,'gme-episode-text');
    epText.append(el('p','EPISODIO '+String(day).padStart(2,'0'),'gme-ep-kicker'),el('h2',GME_TITLES[day-1]),el('p',day===1?'Hoy atiendes a tu primer cliente en inglés.':dayCur.hook.split('. ')[0]+'.','gme-ep-hook'));
    /* mejora 8/50 enganche: continuar donde ibas en un toque desde la portada, con tu punto exacto */
    let resumeStep=0;try{const v=JSON.parse(localStorage.getItem('kelo-ganar-mas-resume-v1')||'null');if(v&&v.day===day&&v.step>0&&v.step<9)resumeStep=v.step}catch{}
    const start=btn(undefined,()=>onOpenDay?.(day,'day'),'gme-start'+(resumeStep?' gme-resume':''));start.innerHTML=GME_SVG.play;
    start.append(el('span',resumeStep?'Seguir donde ibas · paso '+(resumeStep+1)+' de 10':'Empezar lección'));
    if(resumeStep)epText.append(el('p','Saliste a mitad y tu punto exacto te espera. Un toque y sigues.','gme-ep-hook'));
    epText.append(start);ep.append(epImg,el('div',undefined,'gme-episode-shade'),epText);page.append(ep);
    const phrase=day===1?['How can I help you today?','¿En qué puedo ayudarle hoy?']:dayCur.phrases[0];
    const ph=el('section',undefined,'gme-phrase');ph.setAttribute('aria-label','Frase del día');
    const phText=el('div');phText.append(el('p','Frase del día','gme-eyebrow'),el('p',phrase[0],'gme-phrase-en'+(phrase[0].length>27?' long':'')),el('p',phrase[1],'gme-phrase-es'));
    phText.children[1].lang='en';
    const speak=btn(undefined,()=>gmeSpeak(phrase[0]),'gme-speak');speak.setAttribute('aria-label','Escuchar la frase del día en inglés: '+phrase[0]);speak.innerHTML=GME_SVG.volume;
    ph.append(phText,speak);page.append(ph);
    /* mejora 41/50 enganche: frase del día en portada con Escuchar, cambia cada día del calendario */
    {const pool=DAYS.slice(0,Math.max(1,day)).flatMap(d=>d.phrases);
     const now=new Date();const doy=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5);
     const daily=pool[doy%pool.length],tomorrow=pool[(doy+1)%pool.length];
     const weekday=now.toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'});
     const box=el('section',undefined,'gm-daily');box.setAttribute('aria-label','Frase del día, '+weekday+': '+daily[0]);
     const hear=btn(undefined,()=>{sfx('tap');gmeSpeak(daily[0])},'gme-start gm-daily-hear');
     hear.append(el('span','▶ Escuchar la de hoy'));
     box.append(el('p','📅 Frase del día · '+weekday,'gm-daily-title'),
       el('strong',daily[0],'gm-daily-phrase'),el('p',daily[1],'gm-daily-es'),hear,
       el('p','Mañana cambia sola: empieza con «'+tomorrow[0].split(' ')[0]+' …» y el resto te espera aquí.','gm-daily-next'));
     page.append(box);}
  }
  const ruta=el('section',undefined,'gme-route');ruta.id='gme-ruta';ruta.setAttribute('aria-label','Tu ruta');
  const rHead=el('div',undefined,'gme-route-head');rHead.append(el('h2','Tu ruta'));
  const verMapa=btn(undefined,()=>onShowMap?onShowMap():scrollToId('gme-ruta-completa'));verMapa.append(el('span','Ver mapa'));verMapa.insertAdjacentHTML('beforeend',GME_SVG.chev);rHead.append(verMapa);
  const row=el('div',undefined,'gme-route-row');
  const lockNote=el('p','','gme-week-sub');lockNote.setAttribute('role','status');lockNote.hidden=true; /* ciclo 33: tocar un candado explica, no calla */
  const startDay=Math.min(Math.max(1,day-2),25);
  for(let d=startDay;d<startDay+6;d++){
    const isDone=d<cur,isNext=d===cur&&cur<=30;
    const node=btn(undefined,()=>{if(d<=cur)onOpenDay?.(d,'day');else{sfx('locked');lockNote.hidden=false;lockNote.textContent='El Día '+d+' se abre al terminar el Día '+cur+' de hoy. Sin saltos: una conversación por día y la historia se entiende.'}},'gme-node'+(isDone||isNext?' on':''));
    if(d>cur)node.setAttribute('aria-disabled','true');node.setAttribute('aria-label','Día '+d+': '+GME_TITLES[d-1]+(isDone?' (completado)':isNext?' (hoy)':' (bloqueado)'));
    if(isDone&&!isNext)node.innerHTML=GME_SVG.check;else node.textContent=String(d);
    row.append(node);
  }
  const mic=btn(undefined,()=>onOpenDay?.(day,'day'),'gme-mic');mic.setAttribute('aria-label',cur>30?'Hablar en voz alta: repasar tu conversación final del Día 30':'Hablar en voz alta: entrar a la lección de hoy'); /* ciclo 38: al terminar el curso el micrófono no muere, repasa el Día 30 hablando */mic.innerHTML=GME_SVG.mic;row.append(mic);
  ruta.append(rHead,row,lockNote);page.append(ruta);
  const nav=el('nav',undefined,'gme-tabbar');nav.setAttribute('aria-label','Navegación del curso');
  const navInner=el('div');
  const mkTab=(label,svg,on,fn,badge)=>{
    const b=btn(undefined,fn,'gme-tab'+(on?' on':''));if(on)b.setAttribute('aria-current','page');
    const pill=el('span',undefined,'pill');pill.innerHTML=svg;b.append(pill,el('span',label));
    if(badge){const bd=el('span',String(badge),'gme-badge');bd.setAttribute('aria-label',badge+' repasos vencidos');b.append(bd)}
    return b;
  };
  navInner.append(
    mkTab('Curso',GME_SVG.temple,true,()=>onShowMap?onShowMap():scrollToId('gme-ruta')),
    mkTab('Repaso',GME_SVG.repeat,false,()=>{if(due.length)scrollToId('gme-repaso');else{sfx('locked');lockNote.hidden=false;lockNote.textContent='Sin repasos vencidos hoy: tu memoria va al día. Sigue con la conversación de hoy y vuelve mañana.';scrollToId('gme-ruta')}},due.length), /* ciclo 37: Repaso sin vencidos lo dice, no calla */
    mkTab('Método',GME_SVG.book,false,()=>scrollToId('gme-metodo',true)));
  nav.append(navInner);page.append(nav);
  top.id='gme-top';
}

/* Mapa «Tu ruta» calcado del espacio (MapView): hero columnas+puente NY, tabs de semana,
   timeline numerada con miniaturas cinematográficas y cierre con micrófono vintage. */
const GME_WEEK1_TITLES={1:'Saludar y preguntar',2:'Hola, me llamo…',3:'Precio y entrega',4:'Pedir comida',5:'Viajar en metro',6:'Pedir direcciones'};
const GME_WEEK_SUB=['Esta semana aprendes a atender a un cliente.','Cuentas tu día, tu pasado y tus planes.','Conversas, opinas y negocias.','Todo mezclado, a velocidad real.'];
function gmeTabbar({onCurso,onRepaso,onMetodo,due=0}){
  const nav=el('nav',undefined,'gme-tabbar');nav.setAttribute('aria-label','Navegación del curso');
  const inner=el('div');
  const mk=(label,svg,on,fn,badge)=>{const b=btn(undefined,fn,'gme-tab'+(on?' on':''));if(on)b.setAttribute('aria-current','page');
    const pill=el('span',undefined,'pill');pill.innerHTML=svg;b.append(pill,el('span',label));
    if(badge){const bd=el('span',String(badge),'gme-badge');bd.setAttribute('aria-label',badge+' repasos vencidos');b.append(bd)}return b};
  inner.append(mk('Curso',GME_SVG.temple,true,onCurso),mk('Repaso',GME_SVG.repeat,false,onRepaso,due),mk('Método',GME_SVG.book,false,onMetodo));
  nav.append(inner);return nav;
}
function gmeMap({cur,plan30d,due,onBack,onOpenDay,scrollToId}){
  const wrap=el('div',undefined,'gme-map');wrap.setAttribute('aria-label','Tu ruta de 30 conversaciones');
  const top=el('header',undefined,'gme-top');
  const back=btn(undefined,onBack,'gme-menu');back.setAttribute('aria-label','Volver al curso');back.innerHTML=GME_SVG.chevLeft;
  const brand=el('p',undefined,'gme-brand');brand.innerHTML=GME_SVG.temple;brand.append(el('span','KELO ACADEMY'));
  const avatar=btn(undefined,onBack,'gme-avatar');avatar.setAttribute('aria-label','Kelffren, tu mentor: volver al curso');
  const avImg=el('img');avImg.src='./assets/ganar-mas-espacio/kelffren-avatar.webp';avImg.alt='Kelffren, tu mentor';avatar.append(avImg);
  top.append(back,brand,avatar);wrap.append(top);
  const hero=el('section',undefined,'gme-map-hero');
  const heroImg=el('img');heroImg.src='./assets/ganar-mas-espacio/hero-mapa.webp';heroImg.alt='Columnas corintias con el puente de Brooklyn y Manhattan al amanecer, fundidos en el mármol marfil';
  const heroText=el('div',undefined,'gme-map-hero-text');
  heroText.append(el('p','30 conversaciones','gme-eyebrow'),el('h1','Tu ruta'),el('p','Día '+Math.min(Math.max(cur,1),30)+' de 30'));
  hero.append(heroImg,el('div',undefined,'gme-hero-shade'),heroText);wrap.append(hero);
  /* mejora 36/50 enganche: mapa Tu ruta — camino iluminado en oro hasta tu día, resto en penumbra */
  {const goldDone=Object.values(plan30d.days).filter(x=>x?.done).length;
   const gold=el('section',undefined,'gm-gold-path');gold.setAttribute('aria-label','Tu camino en oro: '+goldDone+' de 30 días iluminados');
   const track=el('div',undefined,'gm-gold-track');const fill=el('span',undefined,'gm-gold-fill');
   fill.style.width=Math.round(goldDone/30*100)+'%';track.append(fill);
   gold.append(el('p','✨ Tu camino en oro · '+goldDone+' de 30 días iluminados','gm-gold-title'),track,
     el('p',goldDone>=30?'Toda la ruta brilla: la iluminaste tú.':'Lo dorado ya es tuyo. Lo que sigue espera en penumbra, a un día de encenderse.','gm-gold-txt'));
   wrap.append(gold);}
  let week=Math.min(4,Math.ceil(Math.min(Math.max(cur,1),30)/7));
  const lockNote=el('p','','gme-week-sub');lockNote.setAttribute('role','status');lockNote.hidden=true; /* ciclo 33 */
  const tabs=el('div',undefined,'gme-week-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Semanas del curso');
  const body=el('div');
  const paint=()=>{
    [...tabs.children].forEach((t,i)=>{t.classList.toggle('on',i===week-1);t.setAttribute('aria-selected',String(i===week-1))});
    body.replaceChildren();
    const head=el('div',undefined,'gme-week-head');
    head.append(el('h2',GME_WEEKS[week-1][0]),el('span',GME_WEEKS[week-1][1],'gme-week-level'));
    body.append(head,el('p',GME_WEEK_SUB[week-1],'gme-week-sub'));
    const list=el('ol',undefined,'gme-timeline');list.setAttribute('aria-label','Conversaciones de la semana '+week);
    const from=(week-1)*7+1,to=week===4?30:week*7;
    for(let d=from;d<=to;d++){
      const done=!!plan30d.days[d]?.done,isNext=d===cur&&cur<=30,locked=!done&&!isNext,isClosing=d===to;
      const title=isClosing?(week===1?'Tu primera conversación':week===2?'HITO 2 · Hablar con tu jefe sin miedo':week===3?'HITO 3 · Contar tu historia':'HITO FINAL · Tu conversación de 10 minutos'):(week===1?GME_WEEK1_TITLES[d]:GME_TITLES[d-1]);
      const li=el('li');
      const row=btn(undefined,()=>{if(!locked)onOpenDay?.(d,'day');else{sfx('locked');lockNote.hidden=false;lockNote.textContent='El Día '+d+' se abre al terminar el Día '+cur+' de hoy. Sin saltos: una conversación por día y la historia se entiende.';lockNote.scrollIntoView({behavior:'smooth',block:'center'})}},'gme-tl-row' /* ciclo 42: aviso de candado visible donde tocas, no arriba fuera de pantalla */+(isClosing?' closing':''));
      row.classList.add(done?'gm-gold-done':isNext?'gm-gold-now':'gm-dim'); /* mejora 36/50 enganche: oro hasta tu día, penumbra después */
      if(locked)row.setAttribute('aria-disabled','true');
      row.setAttribute('aria-label','Día '+d+': '+title+(done?' (completado, repasar)':isNext?' (hoy)':' (bloqueado)'));
      const num=el('span',undefined,'gme-tl-num'+(isNext?' on':done?' done':''));if(done&&!isNext)num.innerHTML=GME_SVG.check;else num.textContent=String(d);
      const card=el('span',undefined,'gme-tl-card');
      const thumb=el('img');thumb.src='./assets/ganar-mas-espacio/'+'thumb-dia-'+d+'.webp';thumb.alt='';thumb.loading='lazy';
      const texts=el('span',undefined,'gme-tl-texts');texts.append(el('strong',title));
      if(isClosing)texts.append(el('span',week===1?'Graba de 1 a 2 minutos':'Graba tu conversación de la semana','gme-tl-sub'));
      else if(locked){/* Deuda abierta: el día bloqueado enseña la escena que espera (hook real, fuente única), sin desbloquear nada. */
        const hookParts=DAYS[d-1].hook.split('. ');const joined=hookParts.slice(0,2).join('. ');let teaser=hookParts[0].length<28&&joined.length<=85?joined:hookParts[0];
        if(!/[.!?…»]$/.test(teaser))teaser+='.';
        texts.append(el('span',teaser,'gme-tl-sub gme-tl-teaser'));
        row.setAttribute('aria-label','Día '+d+': '+title+' (bloqueado). '+teaser);
      }
      card.append(thumb,texts);
      const state=el('span',undefined,'gme-tl-state'+(isNext?' play':''));
      state.innerHTML=isNext?GME_SVG.play:locked?GME_SVG.lock:GME_SVG.chev;
      card.append(state);row.append(num,card);li.append(row);if(d===1){const dia1A=el('a',undefined,'gme-tl-card');dia1A.href='https://youtu.be/vYg-ygLOsIo';dia1A.target='_blank';dia1A.rel='noopener';dia1A.setAttribute('aria-label','Ver en YouTube: Casi pagas $150 por no saber saludar en inglés');const dia1Img=el('img');dia1Img.src='https://i.ytimg.com/vi/vYg-ygLOsIo/hqdefault.jpg';dia1Img.alt='';dia1Img.loading='lazy';const dia1Texts=el('span',undefined,'gme-tl-texts');dia1Texts.append(el('strong','Casi pagas $150 por no saber saludar en inglés'),el('span','Video en YouTube · Día 1','gme-tl-sub'));dia1A.append(dia1Img,dia1Texts,el('span','▶','gme-tl-state'));li.append(dia1A);}if(d===2){const dia2A=el('a',undefined,'gme-tl-card');dia2A.href='https://youtu.be/iZcUVatl7QE';dia2A.target='_blank';dia2A.rel='noopener';dia2A.setAttribute('aria-label','Ver en YouTube: No digas "I call me": así suenas en tu primer día');const dia2Img=el('img');dia2Img.src='https://i.ytimg.com/vi/iZcUVatl7QE/hqdefault.jpg';dia2Img.alt='';dia2Img.loading='lazy';const dia2Texts=el('span',undefined,'gme-tl-texts');dia2Texts.append(el('strong','No digas "I call me": así suenas en tu primer día'),el('span','Video en YouTube · Día 2','gme-tl-sub'));dia2A.append(dia2Img,dia2Texts,el('span','▶','gme-tl-state'));li.append(dia2A);}if(d===3){const dia3A=el('a',undefined,'gme-tl-card');dia3A.href='https://youtu.be/pyi_rJkVmks';dia3A.target='_blank';dia3A.rel='noopener';dia3A.setAttribute('aria-label','Ver en YouTube: El cliente no quiso pagarme la entrega y pasó esto');const dia3Img=el('img');dia3Img.src='https://i.ytimg.com/vi/pyi_rJkVmks/hqdefault.jpg';dia3Img.alt='';dia3Img.loading='lazy';const dia3Texts=el('span',undefined,'gme-tl-texts');dia3Texts.append(el('strong','El cliente no quiso pagarme la entrega y pasó esto'),el('span','Video en YouTube · Día 3','gme-tl-sub'));dia3A.append(dia3Img,dia3Texts,el('span','▶','gme-tl-state'));li.append(dia3A);}if(d===4){const dia4A=el('a',undefined,'gme-tl-card');dia4A.href='https://youtu.be/TQBBN3VYcZI';dia4A.target='_blank';dia4A.rel='noopener';dia4A.setAttribute('aria-label','Ver en YouTube: No digas I want al mesero: pide así en inglés sin sonar grosero');const dia4Img=el('img');dia4Img.src='https://i.ytimg.com/vi/TQBBN3VYcZI/hqdefault.jpg';dia4Img.alt='';dia4Img.loading='lazy';const dia4Texts=el('span',undefined,'gme-tl-texts');dia4Texts.append(el('strong','No digas “I want” al mesero: pide así en inglés'),el('span','Video en YouTube · Día 4','gme-tl-sub'));dia4A.append(dia4Img,dia4Texts,el('span','▶','gme-tl-state'));li.append(dia4A);}if(d===15){const a15=el('a',undefined,'gme-tl-card');a15.href='https://youtu.be/zcg2phVURwc';a15.target='_blank';a15.rel='noopener';a15.setAttribute('aria-label','Ver en YouTube: Rentar un apartamento en inglés: casi firma sin entender');const i15=el('img');i15.src='https://i.ytimg.com/vi/zcg2phVURwc/hqdefault.jpg';i15.alt='';i15.loading='lazy';const t15=el('span',undefined,'gme-tl-texts');t15.append(el('strong','Rentar un apartamento en inglés: casi firma sin entender'),el('span','Video en YouTube · Día 15','gme-tl-sub'));a15.append(i15,t15,el('span','▶','gme-tl-state'));li.append(a15);}if(d===24){const a24=el('a',undefined,'gme-tl-card');a24.href='https://youtu.be/lhS251bO3E0';a24.target='_blank';a24.rel='noopener';a24.setAttribute('aria-label','Ver en YouTube: Pide el viernes libre a tu jefe en inglés');const i24=el('img');i24.src='https://i.ytimg.com/vi/lhS251bO3E0/hqdefault.jpg';i24.alt='';i24.loading='lazy';const t24=el('span',undefined,'gme-tl-texts');t24.append(el('strong','Pide el viernes libre a tu jefe en inglés'),el('span','Video en YouTube · Día 24','gme-tl-sub'));a24.append(i24,t24,el('span','▶','gme-tl-state'));li.append(a24);}if(d===5){const dia5A=el('a',undefined,'gme-tl-card');dia5A.href='https://youtu.be/DUp0jcfO0eM';dia5A.target='_blank';dia5A.rel='noopener';dia5A.setAttribute('aria-label','Ver en YouTube: ¿Este tren va para Manhattan? Casi todos se equivocan');const dia5Img=el('img');dia5Img.src='https://i.ytimg.com/vi/DUp0jcfO0eM/hqdefault.jpg';dia5Img.alt='';dia5Img.loading='lazy';const dia5Texts=el('span',undefined,'gme-tl-texts');dia5Texts.append(el('strong','¿Este tren va para Manhattan? Casi todos se equivocan'),el('span','Video en YouTube · Día 5','gme-tl-sub'));dia5A.append(dia5Img,dia5Texts,el('span','▶','gme-tl-state'));li.append(dia5A);}if(d===6){const dia6A=el('a',undefined,'gme-tl-card');dia6A.href='https://youtu.be/RIgrsI_qSkA';dia6A.target='_blank';dia6A.rel='noopener';dia6A.setAttribute('aria-label','Ver en YouTube: Me perdí en el Bronx y nadie me entendía');const dia6Img=el('img');dia6Img.src='https://i.ytimg.com/vi/RIgrsI_qSkA/hqdefault.jpg';dia6Img.alt='';dia6Img.loading='lazy';const dia6Texts=el('span',undefined,'gme-tl-texts');dia6Texts.append(el('strong','Me perdí en el Bronx y nadie me entendía'),el('span','Video en YouTube · Día 6','gme-tl-sub'));dia6A.append(dia6Img,dia6Texts,el('span','▶','gme-tl-state'));li.append(dia6A);}if(d===7){const dia7A=el('a',undefined,'gme-tl-card');dia7A.href='https://youtu.be/LMVFz4uXNW0';dia7A.target='_blank';dia7A.rel='noopener';dia7A.setAttribute('aria-label','Ver en YouTube: Tu primera conversación en inglés sin decir solo yes');const dia7Img=el('img');dia7Img.src='https://i.ytimg.com/vi/LMVFz4uXNW0/hqdefault.jpg';dia7Img.alt='';dia7Img.loading='lazy';const dia7Texts=el('span',undefined,'gme-tl-texts');dia7Texts.append(el('strong','Tu primera conversación en inglés sin decir solo yes'),el('span','Video en YouTube · Día 7','gme-tl-sub'));dia7A.append(dia7Img,dia7Texts,el('span','▶','gme-tl-state'));li.append(dia7A);}if(d===17){const a=el('a',undefined,'gme-tl-card');a.href='https://youtu.be/mDB5r4c37Ok';a.target='_blank';a.rel='noopener';a.setAttribute('aria-label','Ver en YouTube: Aprende 10 frases y en un mes le explicas todo al doctor en inglés');const vi=el('img');vi.src='https://i.ytimg.com/vi/mDB5r4c37Ok/hqdefault.jpg';vi.alt='';vi.loading='lazy';const vt=el('span',undefined,'gme-tl-texts');vt.append(el('strong','Aprende 10 frases y en un mes le explicas todo al doctor en inglés (no digas "I have pain in my...")'),el('span','Video en YouTube · Día 17','gme-tl-sub'));a.append(vi,vt);li.append(a);}list.append(li);
    }
    body.append(list);if(week===4){const bonusHead=el('div',undefined,'gme-week-head');bonusHead.append(el('h2','Bonus empleo'));const a=el('a',undefined,'gme-tl-card');a.href='https://youtu.be/s68h5QU5NtI';a.target='_blank';a.rel='noopener';a.setAttribute('aria-label','Ver en YouTube: Si te aprendes estas 10 frases, en 30 días pasas tu entrevista en inglés (no digas "I need job")');const img=el('img');img.src='https://i.ytimg.com/vi/s68h5QU5NtI/hqdefault.jpg';img.alt='';img.loading='lazy';const texts=el('span',undefined,'gme-tl-texts');texts.append(el('strong','Si te aprendes estas 10 frases, en 30 días pasas tu entrevista en inglés (no digas "I need job")'),el('span','Video en YouTube · Bonus empleo'));a.append(img,texts,el('span','▶','gme-tl-state'));body.append(bonusHead,a);const bonusDineroHead=el('div',undefined,'gme-week-head');bonusDineroHead.append(el('h2','Bonus dinero'));const dineroA=el('a',undefined,'gme-tl-card');dineroA.href='https://youtu.be/PdROZfI3LIQ';dineroA.target='_blank';dineroA.rel='noopener';dineroA.setAttribute('aria-label','Ver en YouTube: 10 frases y en un mes abres tu cuenta de banco en inglés sin pagar de más');const dineroImg=el('img');dineroImg.src='https://i.ytimg.com/vi/PdROZfI3LIQ/hqdefault.jpg';dineroImg.alt='';dineroImg.loading='lazy';const dineroTexts=el('span',undefined,'gme-tl-texts');dineroTexts.append(el('strong','10 frases y en un mes abres tu cuenta de banco en inglés sin pagar de más'),el('span','Video en YouTube · Bonus dinero'));dineroA.append(dineroImg,dineroTexts,el('span','▶','gme-tl-state'));body.append(bonusDineroHead,dineroA);const bonusFamiliaHead=el('div',undefined,'gme-week-head');bonusFamiliaHead.append(el('h2','Bonus familia'));const familiaA=el('a',undefined,'gme-tl-card');familiaA.href='https://youtu.be/aq0VvJhqDaY';familiaA.target='_blank';familiaA.rel='noopener';familiaA.setAttribute('aria-label','Ver en YouTube: 10 frases y en un mes hablas inglés en la escuela de tu hijo (no digas "my son is in problem")');const familiaImg=el('img');familiaImg.src='https://i.ytimg.com/vi/aq0VvJhqDaY/hqdefault.jpg';familiaImg.alt='';familiaImg.loading='lazy';const familiaTexts=el('span',undefined,'gme-tl-texts');familiaTexts.append(el('strong','10 frases y en un mes hablas inglés en la escuela de tu hijo (no digas "my son is in problem")'),el('span','Video en YouTube · Bonus familia'));familiaA.append(familiaImg,familiaTexts,el('span','▶','gme-tl-state'));body.append(bonusFamiliaHead,familiaA);}
  };
  for(let wk=1;wk<=4;wk++){const t=btn(undefined,()=>{week=wk;paint()},'gme-week-tab');t.setAttribute('role','tab');t.append(el('span','Semana '+wk),el('span',undefined,'gme-week-bar'));tabs.append(t)}
  wrap.append(tabs,lockNote,body);
  wrap.append(gmeTabbar({due,onCurso:()=>document.querySelector('#scroll')?.scrollTo({top:0,behavior:'smooth'}),onRepaso:()=>{if(due){onBack();scrollToId('gme-repaso')}else{sfx('locked');lockNote.hidden=false;lockNote.textContent='Sin repasos vencidos hoy: tu memoria va al día. Sigue con la conversación de hoy y vuelve mañana.';lockNote.scrollIntoView({behavior:'smooth',block:'center'})}} /* ciclo 46: Repaso sin vencidos en el mapa también lo dice, no calla ni te saca del mapa */,onMetodo:()=>{onBack();scrollToId('gme-metodo',true)}}));
  paint();
  return wrap;
}

/* Lección Paso 2 pro para los 30 días (muestra Día 2 aprobada por el fundador 2026-12-15:
   «Así sí: extiéndelo a los días 2-30»). Plantilla parametrizada desde DAYS (fuente única):
   título, explicación de Kelffren desde el hook real, frase de voz EN/ES, Por partes y
   Grabar mi voz (grabación real local). Día 1 conserva sus textos exactos de la foto. */
export function gmePaso2Data(day,profile){
  const d=DAYS[day-1],t=s=>personalizeText(s,profile);
  if(day===1)return{title:'Saludar y preguntar',say:'Entra un cliente. Salúdalo y ofrécele ayuda.',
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
export function ganarMasLessonPaso2(box,{day=1,storage,onExit,onContinue}){
  const data=gmePaso2Data(day,storage?readPlan(storage).profile:null);
  const flip=day%2===0; /* Kelffren alterna de lado día a día (Día 2 aprobado: izquierda) */
  const page=el('div',undefined,'gm-course gm-espacio gme-lesson');box.append(page);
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
  meta.append(el('p',day===1?'EPISODIO 01':'EPISODIO '+String(day).padStart(2,'0'),'gme-eyebrow'),el('p','Paso 2 de 4','gme-lesson-step'));
  page.append(meta);
  const segs=el('div',undefined,'gme-segments');segs.setAttribute('role','progressbar');segs.setAttribute('aria-valuenow','2');segs.setAttribute('aria-valuemin','1');segs.setAttribute('aria-valuemax','4');segs.setAttribute('aria-label','Paso 2 de 4');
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
    courseVoice(data.say,{lang:'es',host:explainHost,onPlaying(active){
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
  const autoChip=el('p','Escúchala: suena sola al entrar. Repítela en voz alta.','gm-autoplay-chip');autoChip.setAttribute('role','status');page.append(autoChip);
  setTimeout(()=>{if(voiceOn&&page.isConnected){phrase.classList.add('gm-autoplay-pulse');gmeSpeak(data.phrase,.95,host);setTimeout(()=>phrase.classList.remove('gm-autoplay-pulse'),2600)}},450);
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
  page.append(cont);
  page.addEventListener('click',event=>{
    if(event.target.closest('.gme-part-row,.gme-outline-btn')) status.querySelector('audio')?.pause();
  },true);
  status.addEventListener('play',()=>stopCourseVoice(),true);
  return ()=>{gone=true;clearTimeout(recTimer);stream?.getTracks().forEach(t=>t.stop());if(audioUrl)URL.revokeObjectURL(audioUrl);};

}

/** Course screen (premium): hero + presión + ruta 30 días jugable + SRS + metodología + ecosistema. Sin módulos: fuera por orden del fundador 2026-12-12. */
export function ganarMasScreen(box,{state,storage,courses,openLesson,onBack,onOpenDay}){
  const meta=readCourseMeta(storage),today=planDay(meta.startedAt);
  const plan30d=readPlan(storage), cur=currentDay(plan30d);
  const doneDays=Object.values(plan30d.days).filter(x=>x?.done).length;
  const due=dueCards(plan30d,Math.min(cur,30));
  const page=el('div',undefined,'gm-course gm-espacio');box.append(page);
  const scrollToId=(id,openIt)=>{const n=page.querySelector('#'+id);if(!n)return;if(openIt&&n.tagName==='DETAILS')n.open=true;n.scrollIntoView({behavior:'smooth',block:'start'})};
  let mapEl=null;
  const hideMap=()=>{sfx('clickNav');mapEl?.remove();mapEl=null;[...page.children].forEach(c=>c.style.display='');document.querySelector('#scroll')?.scrollTo(0,0)};
  const showMap=()=>{if(mapEl)return;stopCourseVoice();sfx('tab');[...page.children].forEach(c=>c.style.display='none');
    mapEl=gmeMap({cur,plan30d,due:due.length,onBack:hideMap,onOpenDay,scrollToId});page.append(mapEl);
    document.querySelector('#scroll')?.scrollTo(0,0)};
  gmeHome(page,{cur,doneDays,due,onBack,onOpenDay,scrollToId,onShowMap:showMap});

  /* ——— PRESIÓN: ya deberías saber + atraso ——— */
  const pressure=el('section',undefined,'gm-pressure');pressure.setAttribute('aria-label','Lo que ya deberías saber');
  pressure.append(el('h2','Ya deberías saber…','ac-h2'));
  if(cur===1)pressure.append(el('p','Hoy empiezas de cero y hoy ya hablas: tu primera conversación sale en esta primera sesión. Sin prisa falsa y sin pausa: un día, una conversación.','ac-sub'));
  else{
    const know=shouldKnow(Math.min(cur,30));
    pressure.append(el('p',(cur>30?'Ruta completada: ya son tuyas ':'Vas por el día '+cur+': ya son tuyas ') // ciclo 39: graduado no va por el día 31
      +know.phrases+' frases y '+know.conversations.length+' conversaciones completas. El curso lo comprueba hablando, sin apuntes, antes de dejarte avanzar.','ac-sub'));
    const ul=el('ul',undefined,'gm-know-list');
    for(const t of know.conversations.slice(-4))ul.append(el('li','✓ '+t));
    pressure.append(ul);
    const lastMile=[7,14,21,30].filter(m=>m<cur).pop();
    if(lastMile)pressure.append(el('p','Hito superado · día '+lastMile+': '+MILESTONES[lastMile],'gm-mile-line'));
  }
  if(meta.startedAt!=null&&today>cur&&cur<=30)pressure.append(el('p','Tu ruta te espera en el día '+cur+', sin deuda: hoy una conversación y sigues, a tu ritmo. Lo que ya hablaste sigue siendo tuyo.','gm-late')) // ciclo 20: atraso sin culpa, enganche sano;
  const nextMile=[7,14,21,30].find(m=>m>=cur);
  if(nextMile)pressure.append(el('p','Próximo hito · día '+nextMile+': '+MILESTONES[nextMile],'gm-mile-next'));
  page.append(pressure);

  /* ciclo 55 enganche: frase de bolsillo de hoy — usarla en la calle y celebrarlo */
  {const pocketDay=DAYS[Math.max(0,Math.min(cur,30)-1)]||DAYS[0];
   const [pEn,pEs]=pocketDay.phrases[0];
   const POCKET_KEY='kelo.gm.pocket.'+new Date().toISOString().slice(0,10);
   let pocketUsed=false;try{pocketUsed=localStorage.getItem(POCKET_KEY)==='1'}catch{}
   const pocket=el('section',undefined,'gm-pocket'+(pocketUsed?' is-used':''));pocket.setAttribute('aria-label','Frase de bolsillo de hoy');
   const pocketBtn=btn(undefined,()=>{if(pocketUsed)return;pocketUsed=true;
     try{localStorage.setItem(POCKET_KEY,'1')}catch{}
     pocket.classList.add('is-used');sfx('kelo.sfx.finish');
     pocketBtn.querySelector('span').textContent='✓ ¡La usaste hoy en la calle!';
     try{navigator.vibrate?.(40)}catch{}},'gme-start gm-pocket-go');
   pocketBtn.append(el('span',pocketUsed?'✓ ¡La usaste hoy en la calle!':'✋ La usé hoy en la calle'));
   const pocketHear=btn(undefined,()=>{sfx('tap');gmeSpeak(pEn)},'gm-pocket-hear');
   pocketHear.append(el('span','▶ Escucharla'));
   pocket.append(el('p','👖 FRASE DE BOLSILLO DE HOY','gm-pocket-kicker'),
     el('strong','«'+pEn+'»','gm-pocket-en'),
     el('p',pEs+' — llévala contigo y úsala una vez hoy, donde sea. Sin examen: en la vida real.','gm-pocket-txt'),
     pocketHear,pocketBtn);
   page.append(pocket);}

  /* ——— PERSONALIZACIÓN: la ruta habla de ti (nombre y país reales en tus frases) ——— */
  const prof=el('section',undefined,'gm-pressure gm-profile');prof.setAttribute('aria-label','Personaliza tu ruta');
  const paintProfile=()=>{
    prof.replaceChildren(el('h2','Tu ruta habla de ti','ac-h2'));
    const cur2=readPlan(storage).profile;
    if(cur2?.name)prof.append(el('p','Tus frases de presentación ya dicen: «My name is '+cur2.name+'. I am from '+(cur2.country||'')+'». Así se practica: con tu vida, no con la de otro.','ac-sub'));
    else prof.append(el('p','Dinos tu nombre y tu país y las frases de presentación e historia del curso dirán tu nombre y tu país, no los de un personaje.','ac-sub'));
    const form=el('div',undefined,'gm-profile-form');
    const inName=el('input',undefined,'gm-input');inName.type='text';inName.placeholder='Tu nombre (ej.: María)';inName.value=cur2?.name||'';inName.setAttribute('aria-label','Tu nombre');
    const inCountry=el('input',undefined,'gm-input');inCountry.type='text';inCountry.placeholder='Tu país, en inglés (ej.: Mexico)';inCountry.value=cur2?.country||'';inCountry.setAttribute('aria-label','Tu país en inglés');
    const inCountryEs=el('input',undefined,'gm-input');inCountryEs.type='text';inCountryEs.placeholder='Tu país, en español (ej.: México)';inCountryEs.value=cur2?.countryEs||'';inCountryEs.setAttribute('aria-label','Tu país en español');
    const profNote=el('p','','ac-sub');profNote.setAttribute('role','status');profNote.hidden=true; /* ciclo 30: guardar nunca en silencio */
    const save=btn(undefined,()=>{
      const name=inName.value.trim(),country=inCountry.value.trim(),countryEs=inCountryEs.value.trim();
      if(!name){profNote.hidden=false;profNote.textContent='Escribe tu nombre para guardar: tus frases dirán tu nombre, no el de un personaje.';inName.focus();return}
      if(!country||!countryEs){profNote.hidden=false;profNote.textContent='Escribe tu país en inglés y en español: no te pondremos un país que no es el tuyo.';(country?inCountryEs:inCountry).focus();return}
      const p2=readPlan(storage);writePlan(storage,{...p2,profile:{name,country,countryEs}});
      paintProfile();
    },'gm-ghost');save.append(icon('done',16),el('span',cur2?.name?'Actualizar mis datos':'Guardar y hacerla mía'));
    form.append(inName,inCountry,inCountryEs,save,profNote);prof.append(form);
  };
  paintProfile();page.append(prof);

  /* ——— TU RUTA: la pestaña Curso abre el mapa exacto; aquí queda su entrada visible,
     sin la lista vieja de episodios por actos que el fundador rechazó en sus capturas. ——— */
  const ruta=el('section',undefined,'gm-ruta gme-route-entry');ruta.id='gme-ruta-completa';ruta.setAttribute('aria-label','Tu ruta de 30 conversaciones');
  ruta.append(el('h2','Tu ruta · 30 conversaciones','ac-h2'),el('p','Semana a semana, con miniaturas, candados y tu conversación de cierre. Toca un día para entrar a su episodio.','ac-sub'));
  const verRuta=btn(undefined,showMap,'gme-start gme-route-open');verRuta.append(el('span','Ver Tu ruta'));verRuta.insertAdjacentHTML('beforeend',GME_SVG.chev);
  ruta.append(verRuta);page.append(ruta);
  /* mejora 37/50 enganche: cofre semanal al completar 5 días, premio frase de la calle */
  {const STREET=[['You got it.','Entendido, cuenta conmigo.'],['No worries.','No te preocupes, todo bien.'],['Sounds good to me.','Me suena bien.'],['Let me check real quick.','Déjame revisar rapidito.'],['I appreciate you.','Te lo agradezco, de verdad.'],['We are good.','Estamos bien, sin problema.']];
   const opened=Math.floor(doneDays/5),prog=doneDays%5;
   const box=el('section',undefined,'gm-weekchest');box.setAttribute('aria-label','Cofre semanal: '+prog+' de 5 días para el próximo cofre');
   const pips=el('div',undefined,'gm-weekchest-pips');
   for(let i=0;i<5;i++)pips.append(el('span',i<prog||(opened>0&&prog===0)?'●':'○','gm-weekchest-pip'+(i<prog||(opened>0&&prog===0)?' on':'')));
   box.append(el('p','🧰 Cofre semanal · frase de la calle','gm-weekchest-title'),pips);
   if(opened>0){const prize=STREET[Math.min(opened,STREET.length)-1];
     box.append(el('p','Completaste 5 días y abriste tu cofre. Tu frase de la calle:','gm-weekchest-txt'),
       el('strong',prize[0],'gm-weekchest-phrase'),el('p',prize[1],'gm-weekchest-es'));
     const hear=btn(undefined,()=>gmeSpeak(prize[0]),'gme-start gm-weekchest-hear');
     hear.append(el('span','▶ Escuchar mi frase'));box.append(hear);
     if(prog>0)box.append(el('p','Y ya llevas '+prog+' de 5 para el siguiente cofre.','gm-weekchest-txt'));
   }else box.append(el('p','Llevas '+doneDays+' de 5 días. Al completar 5 se abre tu cofre con una frase de la calle que no sale en la lección.','gm-weekchest-txt'),
     el('strong','🔒 «••• ••• •••»','gm-weekchest-phrase'));
   page.append(box);}

  /* mejora 38/50 enganche: tarjetas de repaso como juego de memoria, volteo y sonido oficial */
  {const srcDay=DAYS[Math.max(0,Math.min(cur,30)-1)]||DAYS[0];
   const box=el('section',undefined,'gm-mem');box.id='gme-memoria';box.setAttribute('aria-label','Juego de memoria: voltea la tarjeta y di la frase');
   const score=el('p','Voltea, dilo en voz alta y comprueba. Sin castigo si no sale: se queda para tu repaso.','gm-mem-txt');
   const grid=el('div',undefined,'gm-mem-grid');let flipped=0;
   srcDay.phrases.slice(0,4).forEach(([en,es])=>{
     const card=btn(undefined,()=>{const on=card.classList.toggle('is-flipped');
       if(on){flipped++;sfx('tokenPlace');gmeSpeak(en);
         score.textContent='Memoria: '+flipped+' de 4 volteadas. '+(flipped>=4?'¡Mesa limpia, protagonista! Mañana vuelven a esconderse.':'Sigue, tu memoria está despertando.');}
       else {sfx('tokenRemove');flipped=Math.max(0,flipped-1);}},'gm-mem-card');
     card.setAttribute('aria-label','Tarjeta de memoria: ¿cómo se dice «'+es+'»? Toca para voltear');
     const inner=el('span',undefined,'gm-mem-inner');
     const front=el('span',undefined,'gm-mem-face gm-mem-front');
     front.append(el('span','🃏 ¿Cómo se dice…?','gm-mem-kicker'),el('strong',es,'gm-mem-es'),el('span','Toca y voltea','gm-mem-hint'));
     const back=el('span',undefined,'gm-mem-face gm-mem-back');
     back.append(el('span','✓ Así se dice','gm-mem-kicker'),el('strong',en,'gm-mem-en'),el('span','🔊 Escúchala y repítela','gm-mem-hint'));
     inner.append(front,back);card.append(inner);grid.append(card);});
   box.append(el('h2','🃏 Memoria de hoy','ac-h2'),score,grid);page.append(box);}
  /* mejora 39/50 enganche: duelo contra tu yo de ayer — mismo reto, tu tiempo anterior a batir.
   * Clave separada: nunca toca el progreso del curso. Sin culpa si hoy tardas más. */
  {const DUEL_KEY='kelo-ganar-mas-duelo-v1';
   const srcDay=DAYS[Math.max(0,Math.min(cur,30)-1)]||DAYS[0];
   const [en,es]=srcDay.phrases[0];
   let prev=null;try{prev=JSON.parse(localStorage.getItem(DUEL_KEY)||'null')}catch{}
   const box=el('section',undefined,'gm-duel');box.setAttribute('aria-label','Duelo contra tu yo de ayer');
   const clock=el('p',prev?.sec?'Tu yo de ayer: '+prev.sec.toFixed(1)+' s':'Tu yo de ayer aún no tiene marca: hoy la dejas tú.','gm-duel-clock');
   const msg=el('p','Di la frase en voz alta, completa y clara. El reloj solo te reta a ti.','gm-duel-txt');
   let t0=0,timer=null;
   const go=btn(undefined,()=>{
     if(!t0){t0=Date.now();go.querySelector('span').textContent='¡Ya la dije!';
       timer=setInterval(()=>{clock.textContent='⏱ '+((Date.now()-t0)/1000).toFixed(1)+' s'+(prev?.sec?' · a batir: '+prev.sec.toFixed(1)+' s':'');},100);
       gmeSpeak(en);return;}
     clearInterval(timer);const sec=(Date.now()-t0)/1000;t0=0;
     go.querySelector('span').textContent='Otra vez contra mi yo de ayer';
     if(prev?.sec&&sec<prev.sec){sfx('kelo.sfx.finish');msg.textContent='🏆 '+sec.toFixed(1)+' s. Le ganaste a tu yo de ayer ('+prev.sec.toFixed(1)+' s). Esa es la única liga que importa.';}
     else msg.textContent=sec.toFixed(1)+' s. '+(prev?.sec?'Tu yo de ayer hizo '+prev.sec.toFixed(1)+' s: mañana le cobras la revancha, sin culpa.':'Marca guardada: mañana tu yo de hoy será el rival a batir.');
     clock.textContent='Tu marca de hoy: '+sec.toFixed(1)+' s';
     try{localStorage.setItem(DUEL_KEY,JSON.stringify({date:new Date().toDateString(),sec}))}catch{}
     prev={sec};
   },'gme-start gm-duel-go');go.append(el('span','Empezar el duelo'));
   box.append(el('h2','⚔️ Duelo contra tu yo de ayer','ac-h2'),
     el('strong',en,'gm-duel-phrase'),el('p',es,'gm-duel-es'),clock,msg,go);
   page.append(box);}
  /* mejora 40/50 enganche: liga semanal sana contra tu propio récord, sin humillar a nadie */
  {let act=[];try{act=readActivity(localStorage)}catch{}
   const now=new Date();now.setHours(12,0,0,0);
   const monday=new Date(now);monday.setDate(now.getDate()-((now.getDay()+6)%7));
   const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
   const thisWeek=act.filter(s=>s>=key(monday)).length;
   const byWeek={};act.forEach(s=>{const d=new Date(s+'T12:00:00');const m=new Date(d);m.setDate(d.getDate()-((d.getDay()+6)%7));byWeek[key(m)]=(byWeek[key(m)]||0)+1});
   const record=Math.max(thisWeek,...Object.values(byWeek),0);
   const league=thisWeek>=6?'Liga Oro':thisWeek>=4?'Liga Plata':thisWeek>=2?'Liga Bronce':'Liga de arranque';
   const box=el('section',undefined,'gm-league');box.setAttribute('aria-label','Liga semanal contra tu propio récord');
   const row=(label,n,gold)=>{const r=el('div',undefined,'gm-league-row');
     const track=el('div',undefined,'gm-league-track');const fill=el('span',undefined,'gm-league-fill'+(gold?' is-gold':''));
     fill.style.width=Math.round(n/7*100)+'%';track.append(fill);
     r.append(el('span',label,'gm-league-label'),track,el('strong',n+' días','gm-league-num'));return r};
   box.append(el('h2','🏆 Liga semanal · '+league,'ac-h2'),
     el('p','Aquí no compites contra nadie: compites contra tu mejor semana.','gm-league-txt'),
     row('Tú, esta semana',thisWeek,true),row('Tu récord semanal',record,false),
     el('p',thisWeek>=record&&record>0?'Estás en tu récord. Un día más y lo rompes tú solo.':
       'Te faltan '+(record-thisWeek+1)+' días activos para romper tu récord. A tu ritmo, sin culpa.','gm-league-txt'));
   page.append(box);}
  /* mejora 42/50 enganche: álbum de escenas completadas, colección que se llena */
  {const box=el('section',undefined,'gm-album');box.setAttribute('aria-label','Álbum de escenas: '+doneDays+' de 30 coleccionadas');
   const grid=el('div',undefined,'gm-album-grid');
   for(let d=1;d<=30;d++){const done=!!plan30d.days[d]?.done;
     const cell=btn(undefined,()=>{if(done)onOpenDay?.(d,'day')},'gm-album-cell'+(done?' is-done':''));
     cell.setAttribute('aria-label','Día '+d+': '+GME_TITLES[d-1]+(done?' (en tu álbum, toca para revivirla)':' (aún sin coleccionar)'));
     const img=el('img');img.src='./assets/ganar-mas-espacio/thumb-dia-'+d+'.webp';img.alt='';img.loading='lazy';
     cell.append(img,el('span',done?'✓ '+d:String(d),'gm-album-num'));grid.append(cell);}
   box.append(el('h2','🖼️ Tu álbum de escenas','ac-h2'),
     el('p','Coleccionadas '+doneDays+' de 30. Cada escena que vives se queda en tu álbum: toca una dorada y revívela.','gm-album-txt'),grid);
   page.append(box);}
  /* mejora 43/50 enganche: insignias por hitos reales de tu vida, no por puntos vacíos */
  {const BADGES=[[1,'🤝','Primer cliente'],[7,'🗣️','Primera conversación completa'],[9,'💼','Primera entrevista'],
     [14,'👔','Primer jefe, sin miedo'],[15,'🏠','Primer landlord'],[17,'🏥','Primera clínica'],
     [18,'📞','Primera llamada'],[24,'💵','Primer aumento pedido'],[30,'👑','Conversación de 10 minutos']];
   const earned=BADGES.filter(([d])=>plan30d.days[d]?.done).length;
   const box=el('section',undefined,'gm-badges');box.setAttribute('aria-label','Insignias de hitos reales: '+earned+' de '+BADGES.length);
   const grid=el('div',undefined,'gm-badges-grid');
   BADGES.forEach(([d,icon,label])=>{const got=!!plan30d.days[d]?.done;
     const cell=el('div',undefined,'gm-badge'+(got?' is-got':''));
     cell.append(el('span',got?icon:'🔒','gm-badge-icon'),el('strong',label,'gm-badge-label'),
       el('span',got?'Ganada · Día '+d:'Se gana en el Día '+d,'gm-badge-sub'));
     grid.append(cell);});
   box.append(el('h2','🏅 Insignias de tu vida real','ac-h2'),
     el('p','Ganadas '+earned+' de '+BADGES.length+'. No son puntos: son escenas que ya viviste en inglés.','gm-badges-txt'),grid);
   page.append(box);}
  /* mejora 44/50 enganche: árbol de palabras — cada frase dominada enciende una rama en oro */
  {const lit=new Set(),all=new Set();
   DAYS.forEach(d=>d.words.forEach(w=>{all.add(w.toLowerCase());if(plan30d.days[d.n]?.done)lit.add(w.toLowerCase())}));
   const box=el('section',undefined,'gm-tree');box.setAttribute('aria-label','Árbol de palabras: '+lit.size+' palabras encendidas en oro de '+all.size+' del curso');
   box.append(el('h2','🌳 Tu árbol de palabras','ac-h2'),
     el('p',lit.size+' palabras encendidas en oro de '+all.size+' del curso. Cada día que dominas, una rama más se enciende.','gm-tree-txt'));
   for(let wk=1;wk<=4;wk++){const from=(wk-1)*7+1,to=wk===4?30:wk*7;
     const branchWords=new Set(),branchLit=new Set();
     DAYS.slice(from-1,to).forEach(d=>d.words.forEach(w=>{branchWords.add(w.toLowerCase());if(plan30d.days[d.n]?.done)branchLit.add(w.toLowerCase())}));
     const branch=el('div',undefined,'gm-tree-branch'+(branchLit.size?' is-lit':''));
     const leaves=el('div',undefined,'gm-tree-leaves');
     [...branchLit].slice(0,8).forEach(w=>leaves.append(el('span',w,'gm-tree-leaf is-gold')));
     [...branchWords].filter(w=>!branchLit.has(w)).slice(0,4).forEach(w=>leaves.append(el('span',w,'gm-tree-leaf')));
     branch.append(el('strong','Rama semana '+wk+' · '+branchLit.size+'/'+branchWords.size+' en oro','gm-tree-branch-title'),leaves);
     box.append(branch);}
   box.append(el('div',undefined,'gm-tree-trunk'));
   page.append(box);}
  /* mejora 45/50 enganche: recordatorio a tu hora con la frase tapada.
   * Misma clave de hora que la mejora 35; sin promesa de notificación que no existe. */
  {const HOUR_KEY='kelo-ganar-mas-hora-v1';
   let hour='19:00';try{hour=localStorage.getItem(HOUR_KEY)||hour}catch{}
   const srcDay=DAYS[Math.max(0,Math.min(cur,30)-1)]||DAYS[0];
   const [en,es]=srcDay.phrases[0];
   const box=el('section',undefined,'gm-remind');box.setAttribute('aria-label','Recordatorio a tu hora con la frase tapada');
   const title=el('p','','gm-remind-title');
   const paint=()=>{title.textContent='⏰ A las '+hour+' te espero con esta frase tapada:'};
   const hidden=el('strong','«'+es+'» en inglés se dice… ?','gm-remind-hidden');
   const reveal=btn(undefined,()=>{hidden.textContent=en;hidden.classList.add('is-open');
     sfx('tap');gmeSpeak(en);
     reveal.querySelector('span').textContent='▶ Escucharla otra vez';},'gme-start gm-remind-go');
   reveal.append(el('span','¿Te acuerdas? Destapar y escuchar'));
   const picks=el('div',undefined,'gm-goal-picks');
   ['7:00','12:00','19:00'].forEach(h=>{
     const p=btn(h,()=>{hour=h;try{localStorage.setItem(HOUR_KEY,h)}catch{}paint();
       picks.querySelectorAll('button').forEach(x=>x.classList.toggle('is-on',x===p));},
       'gm-goal-pick'+(hour===h?' is-on':''));
     picks.append(p);});
   box.append(title,hidden,
     el('p','Dilo en voz alta antes de destapar. Tu hora queda apuntada aquí, contigo.','gm-remind-txt'),
     reveal,el('p','Elige tu hora:','gm-remind-txt'),picks);
   paint();page.append(box);}
  /* ——— SRS vencido ——— */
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

  /* El plan clásico de 30 días se retiró de esta pantalla (auditoría premium: duplicaba la ruta día a día).
   * El modelo plan30() sigue vivo para quien lo necesite; la ruta seria ES el plan ahora. */

  /* Los módulos de siempre («Profundiza») salieron de esta pantalla por orden del fundador
   * 2026-12-12 16:29 ET («Quítalos de Curso del todo»): duplicaban «Tu ruta» con otros nombres
   * y el alumno veía dos caminos. El modelo MODULES sigue vivo en ganar-mas-model.mjs para
   * progreso y demás pantallas; aquí ya no se renderiza. */
}
