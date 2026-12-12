// «Explorar» screen of KELO Academy, built to the iPhone mockup (t55u): title, search pill with filters, «Continúa
// aprendiendo» card (since t66u: the single «Inglés para Ganar Más» card), category chips and a 2–4 column course grid with 3D art. Data: real catalog + real local progress.
import {el,button as btn,icon} from './ui.mjs';
import {courseProgress} from './engine.mjs';
import {coursePercent} from './learning-tools.mjs';
import {ganarMasCard} from './ganar-mas-ui.mjs?v=3pantallas-1';
import {PAID_COURSE,readActiveCourse} from './my-courses.mjs?v=3pantallas-1';
import {COURSE} from '../lingo/content.mjs';
import {lessonStates,loadState} from '../lingo/engine.mjs';
import {lingoContinue,chipsFor,lessonsLabel,filterCourses,courseStarted} from './explore-model.mjs';
import {courseProgress as englishProgress,nextItem,planDay,readCourseMeta} from './ganar-mas-model.mjs';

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

export function discoverScreen(box,{state,openGanarMas,onCourses,onLibrary,onMine,onTok,onLingo,onWords,storage,activeId}){
  const page=el('div',undefined,'ac-explore k3-menu');box.append(page);
  const next=nextItem(state);
  const progress=englishProgress(state);
  const search=el('div',undefined,'ac-search k3-search');
  const input=el('input');
  input.type='text';input.enterKeyHint='search';input.placeholder='Buscar en la academia';input.setAttribute('aria-label','Buscar en la academia');input.autocomplete='off';
  search.append(icon('search',18),input);
  page.append(search);
  /* «Tu clase» = curso ACTIVO (solo uno a la vez). Hoy el único curso disponible es
   * Inglés para Ganar Más; cuando haya más, esta tarjeta muestra el activo elegido en «Cursos». */
  let day=1;
  try{const meta=readCourseMeta(storage||localStorage);if(meta.startedAt!=null)day=Math.min(30,planDay(meta.startedAt))}catch{/* día 1 */}
  const hero=el('section',undefined,'k3-hero');
  const heroImg=el('img',undefined,'k3-hero-img');heroImg.src='../rpg/assets/fiel/fondo-atenas.webp';heroImg.alt='';heroImg.loading='eager';
  const heroText=el('div',undefined,'k3-hero-text');
  heroText.append(el('p','DÍA '+day+' DE 30 · A1','k3-eyebrow'),el('h1','Tu clase','k3-serif'),
    el('p',next?('Lección siguiente: '+next.title+(next.minutes?' · '+next.minutes+' min':'')):'Empieza por la primera lección.','k3-hero-sub'));
  hero.append(heroImg,heroText,ganarMasCard(state,{onOpen:openGanarMas,compact:true}));
  const note=el('p',progress.started?progress.done+' de '+progress.total+' lecciones de la academia.':'Aún no hay clase empezada. El botón abre la primera.','ac-sec-sub k3-hero-note');
  hero.append(note);
  page.append(hero);
  let resume;
  try{resume=lingoContinue(loadState(localStorage),COURSE,{lessonStates})}catch{/* almacenamiento privado */}
  const now=[
    onTok&&insetRow({title:'Frases en video',sub:'Cinco clases cortas',iconName:'play',onClick:onTok}),
    onLingo&&insetRow({title:'Repaso oral',sub:resume?resume.subtitle+' · '+resume.percent+'%':'El camino de hoy, en voz',iconName:'messages-square',onClick:onLingo}),
    onWords&&insetRow({title:'Palabras',sub:wordRushLine(),iconName:'languages',onClick:onWords}),
    insetRow({title:'Ciudadanía',sub:'128 preguntas, una cada vez',iconName:'book-open',href:'./ciudadania/'}),
  ].filter(Boolean);
  const practica=group('Práctica','Para fijar lo que viste en clase.',inset(now));practica.classList.add('k3-group');
  page.append(practica);
  const escuela=group('La escuela','Cursos, los tuyos y la biblioteca.',inset([
    insetRow({title:'Mis cursos',sub:'Tus cursos, organizados',iconName:'cap',onClick:onMine}),
    insetRow({title:'Cursos',sub:'Lecciones y formación',iconName:'book-open',onClick:onCourses}),
    insetRow({title:'Biblioteca',sub:'Libros, guías y escucha',iconName:'book-open',onClick:onLibrary}),
  ]));escuela.classList.add('k3-group');
  page.append(escuela);
  const empty=el('p','Nada con esa palabra.','ac-sec-sub');empty.hidden=true;page.append(empty);
  input.oninput=()=>{
    const q=input.value.trim().toLowerCase();
    const rows=[...page.querySelectorAll('.ac-inset-row')];
    for(const row of rows)row.hidden=!!q&&!(row.textContent||'').toLowerCase().includes(q);
    for(const block of page.querySelectorAll('.ac-block')){
      const own=[...block.querySelectorAll('.ac-inset-row')];
      if(own.length)block.hidden=own.every(r=>r.hidden);
    }
    empty.hidden=!q||rows.some(r=>!r.hidden);
  };
}

export function coursesScreen(box,{courses,state,openCourse,storage,activeId,onActivateCourse,openGanarMas}){
  const page=el('div',undefined,'ac-explore k3-courses');box.append(page);
  const active=activeId||(()=>{try{return readActiveCourse(storage||localStorage)}catch{return PAID_COURSE.id}})();
  page.append(el('h1','Cursos','ac-title k3-serif'),el('p','Elige tu curso. Solo uno activo a la vez.','ac-lead'));
  const search=el('div',undefined,'ac-search k3-search');
  const input=el('input');input.type='text';input.enterKeyHint='search';input.placeholder='Buscar un curso';input.setAttribute('aria-label','Buscar un curso');input.autocomplete='off';
  search.append(icon('search',18),input);page.append(search);
  /* Tarjeta protagonista: el curso disponible hoy. Tocarla lo deja ACTIVO y entra en él;
   * «Tu clase» del menú pasa a mostrarlo. Cambiar de curso no borra progreso. */
  const progress=englishProgress(state), next=nextItem(state);
  let day=1;
  try{const meta=readCourseMeta(storage||localStorage);if(meta.startedAt!=null)day=Math.min(30,planDay(meta.startedAt))}catch{/* día 1 */}
  const enter=()=>{onActivateCourse?.(PAID_COURSE.id);openGanarMas?.()};
  const card=el('section',undefined,'k3-course-card');card.dataset.search=(PAID_COURSE.title+' inglés').toLowerCase();
  card.setAttribute('aria-label',PAID_COURSE.title+(active===PAID_COURSE.id?' (curso activo)':''));
  const img=el('img',undefined,'k3-course-img');img.src='../rpg/assets/fiel/fondo-atenas.webp';img.alt='';img.loading='eager';
  const badges=el('div',undefined,'k3-badges');
  badges.append(el('span','INGLÉS','k3-badge-bronce'));
  if(active===PAID_COURSE.id)badges.append(el('span','CURSO ACTIVO','k3-badge-vino'));
  const body=el('div',undefined,'k3-course-body');
  body.append(el('h2',PAID_COURSE.title,'k3-serif'),
    el('p','22 lecciones · 7 módulos · 30 días','k3-course-meta'),
    el('p','Día '+day+' de 30'+(next?' · Lección siguiente: '+next.title:''),'k3-course-meta'));
  const barRow=el('div',undefined,'ac-progress k3-progress');
  const track=el('div',undefined,'ac-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Progreso de '+PAID_COURSE.title);
  track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(progress.percent));
  const fill=el('span');fill.style.width=progress.percent+'%';track.append(fill);
  barRow.append(track,el('span',progress.percent+' %','ac-pct'));
  const go=btn(undefined,enter,'ac-cta k3-cta');go.append(el('span','Entrar a clase'));
  body.append(barRow,go);
  card.append(img,badges,body);
  card.addEventListener('click',e=>{if(!e.target.closest('button'))enter()});
  page.append(card);
  /* Muy pronto: sin catálogo inventado ni precios; Ciudadanía ya existe como práctica. */
  const soon=group('Muy pronto','La academia crecerá curso a curso.',inset([
    (()=>{const r=el('div',undefined,'ac-inset-row k3-soon');r.dataset.search='ciudadanía ciudadania';
      const copy=el('span',undefined,'ac-inset-copy');copy.append(el('strong','Ciudadanía'),el('span','128 preguntas, una cada vez'));
      r.append(icon('book-open',22),copy,el('span','MUY PRONTO','k3-badge-bronce'));return r})(),
    (()=>{const r=el('div',undefined,'ac-inset-row k3-soon');r.dataset.search='nuevos cursos';
      const copy=el('span',undefined,'ac-inset-copy');copy.append(el('strong','Nuevos cursos en camino'),el('span','Se anunciarán aquí cuando estén listos'));
      r.append(icon('cap',22),copy,el('span','MUY PRONTO','k3-badge-bronce'));return r})(),
  ]));soon.classList.add('k3-group');
  page.append(soon);
  /* El catálogo gratuito real sigue accesible, plegado, sin competir con el curso activo. */
  if(courses?.length){
    const det=el('details',undefined,'k3-catalog');
    det.append(el('summary','Más cursos gratuitos de la academia'));
    det.append(courseRows(courses,state,openCourse));
    page.append(det);
  }
  const empty=el('p','Nada con esa palabra.','ac-sec-sub');empty.hidden=true;page.append(empty);
  input.oninput=()=>{
    const q=input.value.trim().toLowerCase();
    const items=[...page.querySelectorAll('[data-search],.k3-catalog .ac-inset-row')];
    for(const item of items){
      const text=(item.dataset.search||item.textContent||'').toLowerCase();
      item.hidden=!!q&&!text.includes(q);
    }
    empty.hidden=!q||items.some(i=>!i.hidden);
  };
}

/** Libros, guías y el recurso de escucha. No lista cursos: esos viven en coursesScreen. */
export function libraryScreen(box,{onOpen}){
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
