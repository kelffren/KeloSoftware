// «Inglés para Ganar Más» screens (t66u): the single course card for Explorar, the sales cover (owner's text, lines
// appear one by one; reduced motion shows them all at once) and the course screen (modules, one progress bar, 30-day plan).
// Progress comes from ganar-mas-model.mjs, which only READS the existing Academy state.
import {el,button as btn,icon,artImage} from './ui.mjs';
import {COVER,COURSE_TITLE,MODULES,pathItems,courseProgress,moduleProgress,nextItem,itemDone,itemStarted,plan30,planDay,readCourseMeta,writeCourseMeta,checkoutTarget} from './ganar-mas-model.mjs';

const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const KIND={academy:'Lección',learn:'Entrenamiento',episode:'Episodio interactivo',video:'Video'};

function bar(percent,label){
  const row=el('div',undefined,'ac-progress');const track=el('div',undefined,'ac-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label',label);
  track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(percent));
  const fill=el('span');fill.style.width=percent+'%';track.append(fill);row.append(track,el('span',percent+' %','ac-pct'));return row;
}

/** Explorar: one card for the whole English course, one button (Empezar / Continuar). */
export function ganarMasCard(state,{onOpen}){
  const p=courseProgress(state),next=nextItem(state),total=pathItems().length;
  const card=el('section',undefined,'ac-continue gm-card kelo-motion-rise');card.setAttribute('aria-label',COURSE_TITLE);
  const text=el('div',undefined,'ac-continue-text');
  const sub=p.started?(next?'Siguiente: '+next.title:'Curso completado')+' · '+p.done+' de '+p.total+' lecciones':total+' lecciones · '+MODULES.filter(m=>!m.extra).length+' módulos · plan de 30 días';
  text.append(el('span','KELO ACADEMY · INGLÉS','ac-eyebrow'),el('h3',COURSE_TITLE),el('p',sub,'ac-sub'));
  const art=el('div',undefined,'ac-continue-art');art.append(artImage('headset',{size:200}));
  const go=btn(undefined,()=>onOpen(),'ac-cta');go.append(icon('play',18),el('span',p.started?'Continuar':'Empezar'));
  card.append(text,art,bar(p.percent,'Progreso de '+COURSE_TITLE),go);return card;
}

/** Sales cover. onStart() runs after the CTA when there is no checkout URL (the button does not charge). */
export function ganarMasCover(box,{storage,onStart,onClose}){
  const meta=readCourseMeta(storage);writeCourseMeta(storage,{...meta,introSeen:true});
  const page=el('div',undefined,'gm-cover');page.setAttribute('role','region');page.setAttribute('aria-label','Presentación de '+COURSE_TITLE);
  const close=btn(undefined,onClose,'gm-close');close.setAttribute('aria-label','Cerrar presentación');close.append(icon('t-x',20));
  const hero=el('header',undefined,'gm-hero');
  const arts=el('div',undefined,'gm-arts');arts.append(artImage('headset',{size:150}),artImage('economy',{size:120}));
  hero.append(el('p',COVER.eyebrow,'gm-eyebrow'),el('h1',COVER.title,'gm-title'),el('p',COVER.tagline,'gm-tagline'),arts,el('p',COVER.promise,'gm-promise'));
  const story=el('div',undefined,'gm-story');
  const lines=COVER.story.map((t,i)=>{const p=el('p',t,'gm-line'+(i===0?' gm-q':'')+(t===COVER.story[8]?' gm-brand':''));story.append(p);return p});
  const cta=btn(undefined,()=>{
    const m=readCourseMeta(storage);writeCourseMeta(storage,{...m,introSeen:true,startedAt:m.startedAt??Date.now()});
    const url=checkoutTarget();if(url)location.href=url;else onStart();
  },'ac-cta gm-cta');cta.append(el('span',COVER.cta));
  const foot=el('footer',undefined,'gm-foot');foot.append(cta,el('p',COVER.closing,'gm-closing'));
  page.append(close,hero,story,foot);box.append(page);
  let timer=null;
  const showAll=()=>{clearTimeout(timer);for(const l of lines)l.classList.add('on');skip.hidden=true};
  const skip=btn('Ver todo',showAll,'gm-skip');story.append(skip);
  if(reduced()){showAll();page.classList.add('gm-static')}
  else{let i=0;const step=()=>{lines[i]?.classList.add('on');i++;if(i<lines.length)timer=setTimeout(step,1100);else skip.hidden=true};timer=setTimeout(step,500)}
  return ()=>clearTimeout(timer);
}

/** Course screen: single progress bar, 30-day plan and modules with every English lesson. */
export function ganarMasScreen(box,{state,storage,courses,openLesson,onCover,onBack}){
  const p=courseProgress(state),next=nextItem(state),meta=readCourseMeta(storage),plan=plan30(),today=planDay(meta.startedAt);
  const open=item=>{
    const m=readCourseMeta(storage);if(m.startedAt==null)writeCourseMeta(storage,{...m,startedAt:Date.now()});
    if(item.kind==='academy'){const c=courses.find(x=>x.id===item.course),l=c?.lessons.find(x=>x.id===item.lesson);if(c&&l)openLesson(c,l);return}
    location.href=item.href;
  };
  const page=el('div',undefined,'gm-course');box.append(page);
  const back=btn(undefined,onBack,'back-btn');back.append(icon('previous',16),el('span','Explorar'));
  const head=el('header',undefined,'gm-head');
  head.append(el('span','KELO ACADEMY · INGLÉS','ac-eyebrow'),el('h1',COURSE_TITLE),el('p',p.done+' de '+p.total+' lecciones dominadas · tu progreso guardado cuenta aquí','ac-sub'),bar(p.percent,'Progreso del curso'));
  const actions=el('div',undefined,'gm-actions');
  if(next){const go=btn(undefined,()=>open(next),'ac-cta');go.append(icon('play',18),el('span',(p.started?'Continuar':'Empezar')+' · '+next.title));actions.append(go)}
  actions.append(btn('Ver presentación',onCover,'gm-ghost'));head.append(actions);
  page.append(back,head);
  /* 30-day plan */
  const planBox=el('section',undefined,'gm-plan');planBox.setAttribute('aria-label','Plan de 30 días');
  planBox.append(el('h2','Plan de 30 días','ac-h2'),el('p','Unos '+plan.averageMinutes+' minutos al día con las lecciones de este curso, en orden. Los días de repaso refuerzan lo ya visto.'+(meta.startedAt!=null?' Hoy: día '+today+'.':''),'ac-sub'));
  const days=el('ol',undefined,'gm-days');
  for(const d of plan.days){
    const li=el('li',undefined,'gm-day'+(meta.startedAt!=null&&d.day===today?' today':''));
    const done=d.items.length&&d.items.every(i=>itemDone(state,i)!==false);
    li.append(el('strong','Día '+d.day),el('span',d.review?'Repaso de lo visto':d.items.map(i=>i.title).join(' + '),'gm-day-what'),el('span',d.minutes+' min'+(done?' · hecho':''),'gm-day-min'));
    days.append(li);
  }
  const det=el('details',undefined,'gm-plan-list');det.append(el('summary','Ver los 30 días'),days);planBox.append(det);page.append(planBox);
  /* modules */
  for(const m of MODULES){
    const sec=el('section',undefined,'gm-module'+(m.extra?' extra':''));sec.setAttribute('aria-label',m.title);
    const mp=moduleProgress(state,m);
    sec.append(el('h2',m.title,'ac-h2'),el('p',m.subtitle+(m.extra?'':' · '+mp.done+'/'+mp.total),'ac-sub'));
    for(const item of m.items){
      const done=itemDone(state,item),started=itemStarted(state,item);
      const row=btn(undefined,()=>open(item),'lesson-row gm-row'+(done?' done':''));
      row.append(icon(done?'done':item.kind==='video'?'play':started?'review':'learning',18),el('span',item.title,'lesson-title'),el('span',KIND[item.kind]+' · '+item.minutes+' min','gm-kind'));
      sec.append(row);
    }
    page.append(sec);
  }
}
