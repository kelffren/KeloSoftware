import {courseVoice,stopCourseVoice} from './ganar-mas-audio.mjs?v=madera7';
// «Explorar» screen of KELO Academy, built to the iPhone mockup (t55u): title, search pill with filters, «Continúa
// aprendiendo» card (since t66u: the single «Inglés para Ganar Más» card), category chips and a 2–4 column course grid with 3D art. Data: real catalog + real local progress.
import {el,button as btn,icon} from './ui.mjs';
import {courseProgress} from './engine.mjs';
import {coursePercent} from './learning-tools.mjs';
import {COURSE} from '../lingo/content.mjs';
import {lessonStates,loadState} from '../lingo/engine.mjs';
import {lingoContinue,chipsFor,lessonsLabel,filterCourses,courseStarted} from './explore-model.mjs';
import {readPlan,currentDay,routeStreak,DAYS} from './ganar-mas-days.mjs?v=escena-premium-1';
import {routeProgress} from './progreso-ruta.mjs';
import {courseProgress as englishProgress,MODULES,itemDone,moduleProgress,planDay,readCourseMeta} from './ganar-mas-model.mjs';
import {suggest} from './flow.mjs';

const SVG='http://www.w3.org/2000/svg';
/** Sliders icon (own drawing, 3 lines with knobs) for the filter button. */
function slidersIcon(size=20){
  const s=document.createElementNS(SVG,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('width',size);s.setAttribute('height',size);s.setAttribute('aria-hidden','true');
  s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.9');s.setAttribute('stroke-linecap','round');
  for(const [y,x] of [[6,15],[12,8],[18,13]]){const l=document.createElementNS(SVG,'path');l.setAttribute('d',`M4 ${y}h16`);const c=document.createElementNS(SVG,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r','2.2');c.setAttribute('fill','var(--ac-bg, #0e1316)');s.append(l,c)}
  return s;
}
let ui={query:'',group:'Todos',sort:'recommended',onlyStarted:false,filtersOpen:false};
export const resetExplore=()=>{ui={...ui,query:'',group:'Todos',onlyStarted:false}};

function courseRows(list,state,onOpen){
  return inset(list.map(c=>{
    const done=courseProgress(state,c),begun=courseStarted(state,c);
    const pct=coursePercent(done,c.lessons.length);
    const sub=lessonsLabel(c.lessons.length)+(begun?' · '+pct+' %':' · Sin empezar');
    return insetRow({title:c.title,sub,iconName:'book-open',onClick:()=>onOpen(c)});
  }));
}

/* Biblioteca: tres libros reales, agrupados por tipo. */
function sectionHead(title,sub){
  const head=el('div',undefined,'ac-sec');
  head.append(el('h2',title,'ac-h2'));
  if(sub)head.append(el('p',sub,'ac-sec-sub'));
  return head;
}
function group(title, sub, body){
  const block=el('section',undefined,'ac-block');
  block.append(sectionHead(title, sub), body);
  return block;
}
function insetRow({title, sub, iconName, href, onClick, leading}){
  const row=href?el('a',undefined,'ac-inset-row'):btn(undefined,onClick,'ac-inset-row');
  if(href)row.href=href;
  const copy=el('span',undefined,'ac-inset-copy');
  copy.append(el('strong',title),el('span',sub));
  row.append(leading||icon(iconName,22),copy,icon('next',16));
  row.addEventListener('pointerdown',()=>{try{navigator.vibrate?.(6)}catch{}},{passive:true});
  return row;
}
function inset(rows){
  const list=el('div',undefined,'ac-inset');
  list.setAttribute('role','list');
  for(const row of rows){row.setAttribute('role','listitem');list.append(row)}
  return list;
}

const LIBRARY = Object.freeze([
  ['codigo','portada-codigo.webp','El código del inglés','Libro'],
  ['mapa','portada-mapa.webp','El mapa completo del inglés','Guía'],
  ['escucha','portada-escucha.webp','El secreto del inglés rápido','Recurso de escucha'],
]);

function hourLine(){
  const h=new Date().getHours();
  if(h<12)return 'Buenos días. Empieza por la lección de hoy.';
  if(h<19)return 'Sigue donde lo dejaste.';
  return 'Una frase basta para cerrar el día.';
}
function dayLine(){
  const name=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][new Date().getDay()];
  try{
    const meta=readCourseMeta(localStorage);
    if(meta.startedAt!=null)return name+' · día '+planDay(meta.startedAt)+' de 30';
  }catch{/* el día sigue sin el plan */}
  return name;
}
function wordRushLine(){
  try{
    const s=JSON.parse(localStorage.getItem('kelo-word-rush')||'{}');
    const n=Array.isArray(s.done)?s.done.length:0;
    return n+' de 721 palabras'+(s.streak?' · racha de '+s.streak+(s.streak===1?' día':' días'):'');
  }catch{return '721 palabras de Nueva York'}
}

const HM_ICONS={
 play:'<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',
 book:'<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>',
 books:'<path d="M5 4h4v16H5zM11 4h4v16h-4zM17.5 5.5l3.8 1-3.6 13.8-3.8-1z"/>',
 spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
};
function hmIcon(name){
  const s=document.createElementNS(SVG,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('width',22);s.setAttribute('height',22);
  s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.8');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');
  s.innerHTML=HM_ICONS[name]||'';return s;
}
function hmRow({title,sub,ico,href,onClick}){
  const row=href?el('a',undefined,'hm-row'):btn(undefined,onClick,'hm-row');
  if(href)row.href=href;
  const disc=el('span',undefined,'hm-ico');disc.append(hmIcon(ico));
  const copy=el('span',undefined,'hm-copy');copy.append(el('strong',title),el('span',sub));
  row.append(disc,copy,el('span','›','hm-chev'));
  return row;
}
function hmSection(title,sub,rows){
  const sec=el('section',undefined,'hm-sec');
  sec.append(el('h2',title),el('p',sub));
  const list=el('div',undefined,'hm-rows');list.append(...rows);sec.append(list);
  return sec;
}

/* «Tu ruta»: dónde lo dejó y lo que sigue, para pasar de un curso a otro sin volver al inicio (flow.mjs). */
function flowRows(storage,goCourse,percent){
  let s;try{s=suggest(storage,{overrides:{ganar:{percent}}})}catch{return []}
  const row=(c,tag,info)=>{
    const sub=tag+(info?.detail?' · '+info.detail:' · '+c.sub);
    return c.view||c.id==='ganar'?hmRow({title:c.title,sub,ico:c.ico,onClick:()=>goCourse(c)}):hmRow({title:c.title,sub,ico:c.ico,href:c.href});
  };
  const rows=[],ids=new Set();
  if(s.resume&&s.resume.id!=='ganar'){rows.push(row(s.resume,'Sigue aquí',s.resumeInfo));ids.add(s.resume.id)}
  if(s.next&&s.next.id!==s.resume?.id&&s.next.id!=='ganar'){rows.push(row(s.next,s.resume?'Siguiente':'Para empezar',s.nextInfo));ids.add(s.next.id)}
  rows.ids=ids;return rows;
}

/* ——— Modo de ritmo del alumno (oleada 2, Misión Maestra) ———
 * Selector de energía de la home: «Con energía ⚡» / «Modo tranquilo 🌙».
 * La elección se guarda en localStorage y la leen las superficies del mismo
 * origen (hoy: KeloLingo — sin corazones ni portón de corazones). El shell lo
 * anuncia en body[data-kelo-modo] para las superficies que lo adopten.
 * Sugerir nunca es imponer: de noche (21:00–05:00) o tras una última sesión de
 * KeloLingo con 3+ errores se muestra la sugerencia, pero el modo solo cambia
 * si el alumno lo toca. */
export const MODO_KEY='kelo-academy-modo';
export function leerModo(storage){
  try{const v=storage?.getItem(MODO_KEY);if(v==='tranquilo'||v==='energia')return v}catch{/* almacenamiento privado */}
  return 'energia';
}
export function sugerirTranquilo(storage){
  const h=new Date().getHours();
  if(h>=21||h<5)return 'Es tarde: el modo tranquilo quita relojes y corazones.';
  try{if(storage?.getItem('kelo-lingo-ultima-con-fallos')==='1')return 'La última vez costó: el modo tranquilo quita relojes y corazones.'}catch{/* sin historial */}
  return null;
}
function aplicarModo(modo){
  try{document.body.dataset.keloModo=modo}catch{/* sin DOM */}
}

export function discoverScreen(box,{state,storage,goCourse,openGanarMas,onCourses,onLibrary,onMine,onTok,onLingo,onWords}){
  document.body.classList.add('ac-home-muestra');
  const menuBtn=document.querySelector('.hm-menu-btn');
  if(menuBtn&&!menuBtn.dataset.wired){menuBtn.dataset.wired='1';menuBtn.addEventListener('click',()=>document.querySelector('#me')?.click())}
  const page=el('div',undefined,'hm-home hm1');box.append(page);
  const progress=routeProgress(storage);
  let day=1;try{const meta=readCourseMeta(localStorage);if(meta.startedAt!=null)day=planDay(meta.startedAt)}catch{}
  let streak=0,cur=1;try{const plan=readPlan(localStorage);cur=currentDay(plan);streak=routeStreak(localStorage)}catch{/* almacenamiento privado */}
  day=Math.min(cur,30);// «Día X de 30» = el día real de la ruta del alumno, no el calendario
  const today=DAYS[cur-1];
  const level=day<=7?'A1':day<=14?'A2':day<=21?'B1':'B1';
  /* Fila de stats (referencia 1:1 del fundador): racha, XP, gemas y corazones
   * reales del estado de KeloLingo (kelolingo-v3); sin estado aún, los valores
   * iniciales del propio motor (gemas 20, corazones 5). La racha usa la mayor
   * entre la ruta de 30 días y KeloLingo. */
  let xp=0,gems=20,hearts=5,lingoStreak=0;
  try{const ls=loadState(localStorage);xp=ls.xp||0;gems=Number.isFinite(ls.gems)?ls.gems:20;hearts=Number.isFinite(ls.hearts)?ls.hearts:5;lingoStreak=ls.streak||0}catch{/* valores iniciales */}
  const racha=Math.max(streak,lingoStreak);
  const stats=el('div',undefined,'hm1-stats');
  const help=el('p',undefined,'ap-stat-help');
  help.hidden=true;
  help.id='ap-stat-help';
  help.setAttribute('role','status');
  const tips={
    flame:'Tu mejor racha entre la ruta de inglés y KeloLingo. Practica hoy para mantenerla.',
    xp:'Estos puntos son de KeloLingo. En Perfil puedes consultar tus puntos de Academy.',
    gem:'Tus gemas de KeloLingo sirven para recargar corazones.',
    heart:'Son tus vidas en KeloLingo. Puedes seguir practicando en el curso.'
  };
  const stat=(name,txt,label)=>{
    const s=btn(undefined,()=>{
      const open=s.getAttribute('aria-expanded')!=='true';
      for(const item of stats.children)item.setAttribute('aria-expanded',String(open&&item===s));
      help.hidden=!open;
      help.textContent=open?tips[name]:'';
    },'hm1-stat');
    s.setAttribute('aria-label',label+', '+txt);
    s.setAttribute('aria-expanded','false');
    s.setAttribute('aria-controls',help.id);
    const ico=el('span',undefined,'hm1-stat-ico hm1-ico-'+name);ico.append(hm1Icon(name));
    s.append(ico,el('strong',txt));return s;
  };
  stats.append(
    stat('flame',racha+' '+(racha===1?'día':'días'),'Racha de días'),
    stat('xp',xp.toLocaleString('es-ES')+' XP','Puntos XP'),
    stat('gem',String(gems),'Gemas KELO'),
    stat('heart',String(hearts),'Corazones'),
  );
  page.append(stats,help);
  /* Tarjeta héroe única: la clase de hoy y la frase que el alumno sale diciendo. */
  const hero=el('section',undefined,'hm-hero hm1-hero');
  const heroImg=el('img');heroImg.src='./assets/ganar-mas-espacio/hero-atenea-v2.webp';heroImg.alt='Estatua de Atenea entre columnas con el Empire State detrás';
  const heroBody=el('div',undefined,'hm1-hero-body');
  const heroCopy=el('div',undefined,'hm-hero-copy hm1-hero-copy');
  heroCopy.append(el('span','DÍA '+day+' DE 30 · NIVEL '+level,'hm-eyebrow'),
    el('h1','Tu clase de hoy'),
    el('p',today?today.title:'Ruta completada. Repasa cuando quieras.'));
  const [phrase,meaning]=(today||DAYS[29]).phrases[0];
  const translation=el('p',meaning,'ap-meaning');
  translation.hidden=true;
  translation.setAttribute('aria-live','polite');
  const chip=btn(undefined,async()=>{
    if(chip.classList.contains('is-speaking')){stopCourseVoice('home');return}
    chip.classList.add('is-speaking');
    chip.setAttribute('aria-label','Detener audio');
    translation.hidden=false;
    try{
      const heard=await courseVoice(phrase,{rate:.92,owner:'home'});
      if(!heard&&chip.isConnected)chip.title='Toca para volver a escuchar';
    }finally{
      chip.classList.remove('is-speaking');
      chip.setAttribute('aria-label','Escuchar la frase de hoy: '+phrase);
    }
  },'hm1-phrase');
  chip.setAttribute('aria-label','Escuchar la frase de hoy: '+phrase);
  const chipIco=el('span',undefined,'hm1-phrase-ico');chipIco.append(hm1Icon('speaker'));
  chip.append(chipIco,el('span','\u201C'+phrase+'\u201D','hm1-phrase-txt'));
  heroBody.append(heroCopy,chip);
  hero.append(heroImg,heroBody);
  page.append(hero,translation);
  /* UNA sola CTA: JUGAR, al flujo real de la clase («Entrar a clase»). */
  const cta=btn(undefined,()=>{openGanarMas&&openGanarMas()},'hm1-cta');
  const ctaIco=el('span',undefined,'hm1-cta-ico');ctaIco.append(hm1Icon('play'));
  cta.append(ctaIco,el('span',progress.completed?'REPASAR':progress.started?'CONTINUAR':'JUGAR'));
  page.append(cta);
  const total=progress.total;
  const prog=el('div',undefined,'hm1-prog');
  const track=el('div',undefined,'hm1-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Progreso del curso');
  track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(progress.percent));
  const fill=el('i');fill.style.width=progress.percent+'%';track.append(fill);
  prog.append(track,el('p',progress.percent+'% · '+progress.done+' de '+total+' días','hm1-prog-txt'));
  const extra=englishProgress(state);
  if(extra.done)prog.append(el('p',extra.done+' de '+extra.total+' actividades complementarias','hm1-prog-txt'));
  page.append(prog);
  /* «Tu ruta»: mapa de 3 nodos con línea dorada (Clase de hoy / Word Rush /
   * KeloLingo). Ciudadanía ya no va en la home (orden del fundador 2026-12-18). */
  let resume;try{resume=lingoContinue(loadState(localStorage),COURSE,{lessonStates})}catch{/* almacenamiento privado */}
  const sec=el('section',undefined,'hm1-ruta');
  sec.append(el('h2','Tu ruta'),el('p','Continúa donde lo dejaste','hm1-ruta-sub'));
  const path=el('div',undefined,'hm1-path');
  const node=(cls,disc,label,sub,onClick,aria)=>{
    const n=btn(undefined,onClick,'hm1-node '+cls);n.setAttribute('aria-label',aria||label);
    const d=el('span',undefined,'hm1-disc');d.append(disc);
    n.append(d,el('strong',label),el('span',sub,'hm1-node-sub'));return n;
  };
  const discBook=el('span',undefined,'hm1-disc-ico');discBook.append(hmIcon('book'));
  const discList=el('span',undefined,'hm1-disc-ico');discList.append(hmIcon('list'));
  const lingoImg=icon('messages-square',30);
  path.append(
    node('is-active',discBook,'Clase de hoy','AHORA',()=>{openGanarMas&&openGanarMas()},'Clase de hoy, ahora'),
    node('',discList,'Word Rush','5 min',()=>{onWords?onWords():(location.href='../word-rush/')},'Word Rush'),
    node('',lingoImg,'KeloLingo',resume?('Hecho '+resume.percent+'%'):'En voz',()=>{onLingo?onLingo():(location.href='../lingo/')},'KeloLingo'),
  );
  sec.append(path);
  page.append(sec);
}

/* Iconos de la home 1:1 (rellenos, un solo color por icono vía currentColor
 * salvo la moneda XP y la gema, que llevan su degradado en CSS). */
const HM1_PATHS={
  flame:'M12 2.2c.9 3.2-1.9 4.9-1.9 7.4 0 1.1.9 2.1 2 2.1 1.2 0 2.1-1.1 2.2-2.6C15.6 10.2 17.5 12 17.5 14.6a5.5 5.5 0 0 1-11 0C6.5 9.9 10.6 7.6 12 2.2z',
  star:'M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.5l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7L12 3.6z',
  gem:'M7.2 3.5h9.6L20.6 9 12 20.8 3.4 9 7.2 3.5zm-1 2.3L5.4 7.4h3.6L7.9 5.8H6.2zm3.4 0L11 7.4h2L14.4 5.8H9.6zm6.5 0L15.1 7.4h3.6L17.8 5.8h-1.7zM8.6 9l2.3 7.4L13.6 9H8.6zm5.9 0l-1.2 4.2L16.9 9H14.5zm-7.4 0l3.5 4.2L9.4 9H7.1z',
  heart:'M12 20.6C6.2 16.3 3 12.8 3 9.4 3 6.5 5.2 4.4 7.8 4.4c1.7 0 3.3.9 4.2 2.4.9-1.5 2.5-2.4 4.2-2.4C18.8 4.4 21 6.5 21 9.4c0 3.4-3.2 6.9-9 11.2z',
  speaker:'M4 9.5v5h3.5L12 18.6V5.4L7.5 9.5H4z',
  play:'M8.5 5.8v12.4c0 .8.9 1.3 1.6.9l9.3-6.2c.6-.4.6-1.4 0-1.8L10.1 4.9c-.7-.4-1.6.1-1.6.9z',
};
function hm1Icon(name){
  const s=document.createElementNS(SVG,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
  s.setAttribute('fill','currentColor');
  let inner='<path d="'+(HM1_PATHS[name]||'')+'"/>';
  if(name==='speaker')inner+='<path d="M15.5 9.4a3.8 3.8 0 0 1 0 5.2M18.2 7a7.4 7.4 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>';
  s.innerHTML=inner;
  return s;
}

export function coursesScreen(box,{courses,state,storage,openLesson,openGanarMas}){
  document.body.classList.add('ac-home-muestra');
  const menuBtn=document.querySelector('.hm-menu-btn');
  if(menuBtn&&!menuBtn.dataset.wired){menuBtn.dataset.wired='1';menuBtn.addEventListener('click',()=>document.querySelector('#me')?.click())}
  const page=el('div',undefined,'at-route');box.append(page);
  const progress=routeProgress(storage);
  const modules=MODULES.filter(m=>!m.extra);
  let day=1;
  try{day=Math.min(30,currentDay(readPlan(localStorage)))}catch{}
  page.append(el('h1','Tu ruta'));
  const search=el('label',undefined,'at-search');
  const input=el('input');input.type='search';input.placeholder='Buscar cursos y módulos';
  input.setAttribute('aria-label',input.placeholder);
  search.append(icon('search',20),input);page.append(search);
  const card=el('article',undefined,'at-card');
  const art=el('header',undefined,'at-art');
  art.append(el('span','INGLÉS  ·  DÍA '+day+' DE 30'),el('h2','Inglés para Ganar Más'));
  const meta=el('div',undefined,'at-meta');
  meta.append(el('strong',progress.done+' de '+progress.total+' días'),el('strong',progress.percent+' %'));
  const bar=el('progress');bar.max=100;bar.value=progress.percent;bar.setAttribute('aria-label','Progreso del curso');
  const cta=btn(progress.started?'Seguir la clase':'Entrar a clase',openGanarMas,'at-btn');
  cta.append(icon('t-chevronRight',20));
  card.append(art,meta,bar,el('p',DAYS[day-1].title),cta);
  const outline=el('details',undefined,'at-outline');
  const extra=englishProgress(state);
  outline.append(el('summary','Material complementario · '+extra.done+' de '+extra.total+' actividades'));
  const sections=modules.map((m,i)=>{
    const part=el('details');
    const summary=el('summary');
    const img=el('img');img.alt='';img.loading='lazy';img.src='./assets/ganar-mas-espacio/thumb-dia-'+(1+i*4)+'.webp';
    const labels=el('span');
    const {done,total}=moduleProgress(state,m);
    labels.append(el('small','MÓDULO '+(i+1)+(total?'  ·  '+done+'/'+total:'')),el('strong',m.title.split(' · ').pop()));
    summary.append(img,labels);
    const lessons=el('ol');
    for(const item of m.items){
      const label=item.title+(itemDone(state,item)?' ✓':'');
      const li=el('li');
      if(item.kind==='academy'){
        const course=courses.find(c=>c.id===item.course);
        const lesson=course?.lessons.find(l=>l.id===item.lesson);
        li.append(lesson?btn(label,()=>openLesson(course,lesson)):label);
      }else{
        const link=el('a',label);link.href=item.href;li.append(link);
      }
      lessons.append(li);
    }
    part.append(summary,lessons);outline.append(part);
    return part;
  });
  card.append(outline);page.append(card);
  const more=el('section',undefined,'at-more');
  more.append(el('h2','Más para practicar'));
  const links=[
    ['Ciudadanía','128 preguntas','./ciudadania/','at-liberty'],
    ['KELO Call','Simula una llamada','./?view=call','at-call'],
    ['Árbol de conocimiento','Tu vocabulario','../arbol-palabras/','at-tree']
  ].map(([title,sub,href,style])=>{
    const a=el('a',undefined,'at-art '+style);a.href=href;
    a.append(el('strong',title),el('span',sub+'  →'));more.append(a);return a;
  });
  const empty=el('p','No encontramos ese curso o módulo.');empty.hidden=true;
  page.append(more,empty);
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  input.oninput=()=>{
    const q=normalize(input.value.trim());
    const matches=node=>normalize(node.textContent).includes(q);
    card.hidden=!matches(card);
    const filterModules=!!q&&!matches(art)&&sections.some(matches);
    outline.open=filterModules;
    for(const part of sections)part.hidden=filterModules&&!matches(part);
    for(const link of links)link.hidden=!matches(link);
    more.hidden=links.every(link=>link.hidden);
    empty.hidden=!card.hidden||!more.hidden;
  };
}

/** Libros, guías y el recurso de escucha. No lista cursos: esos viven en coursesScreen. */
export function libraryScreen(box,{onOpen}){
  document.body.classList.remove('ac-home-muestra');
  const page=el('div',undefined,'ac-explore');box.append(page);
  page.append(el('h1','Biblioteca','ac-title'),el('p','Lectura, aparte de los cursos.','ac-lead'));
  const kinds=[...new Set(LIBRARY.map(([,,,kind])=>kind))];
  for(const kind of kinds){
    const items=LIBRARY.filter(([,,,k])=>k===kind);
    const shelf=inset(items.map(([id,img,title])=>{
      const im=el('img');im.className='ac-thumb';im.src='./biblioteca/'+img;im.alt='';im.loading='lazy';
      return insetRow({title,sub:'Abrir el lector',leading:im,onClick:()=>onOpen?.(id)});
    }));
    page.append(group(kind,items.length+(items.length===1?' título':' títulos'),shelf));
  }
  page.append(el('p','El lector se abre aquí mismo.','ac-sec-sub'));
}
