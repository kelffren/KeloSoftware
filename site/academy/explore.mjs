// «Explorar» screen of KELO Academy, built to the iPhone mockup (t55u): title, search pill with filters, «Continúa
// aprendiendo» card (since t66u: the single «Inglés para Ganar Más» card), category chips and a 2–4 column course grid with 3D art. Data: real catalog + real local progress.
import {el,button as btn,icon} from './ui.mjs';
import {courseProgress} from './engine.mjs';
import {coursePercent} from './learning-tools.mjs';
import {COURSE} from '../lingo/content.mjs';
import {lessonStates,loadState} from '../lingo/engine.mjs';
import {lingoContinue,chipsFor,lessonsLabel,filterCourses,courseStarted} from './explore-model.mjs';
import {readPlan,currentDay,routeStreak,DAYS} from './ganar-mas-days.mjs?v=escena-premium-1';
import {courseProgress as englishProgress,nextItem,planDay,readCourseMeta} from './ganar-mas-model.mjs';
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
  const page=el('div',undefined,'hm-home');box.append(page);
  const next=nextItem(state);
  const progress=englishProgress(state);
  let day=1;try{const meta=readCourseMeta(localStorage);if(meta.startedAt!=null)day=planDay(meta.startedAt)}catch{}
  let who='',streak=0,cur=1;try{const plan=readPlan(localStorage);who=(plan.profile?.name||'').trim().slice(0,14);cur=currentDay(plan);streak=routeStreak(localStorage)}catch{/* almacenamiento privado */}
  day=Math.min(cur,30);// «Día X de 30» = el día real de la ruta del alumno, no el calendario
  const today=DAYS[cur-1];
  const level=day<=7?'A1':day<=14?'A2':day<=21?'B1':'B1';
  const search=el('div',undefined,'hm-search');
  const input=el('input');
  input.type='text';input.enterKeyHint='search';input.placeholder='Buscar en la academia';input.setAttribute('aria-label','Buscar en la academia');input.autocomplete='off';
  search.append(icon('search',19),input);
  page.append(search);
  const hero=el('section',undefined,'hm-hero');
  const heroImg=el('img');heroImg.src='./assets/ganar-mas-espacio/hero-atenea-v2.webp';heroImg.alt='Estatua de Atenea entre columnas con el Empire State detrás';
  const heroCopy=el('div',undefined,'hm-hero-copy');
  let modo=leerModo(storage);aplicarModo(modo);
  heroCopy.append(el('span','DÍA '+day+' · DE 30 · '+(modo==='tranquilo'?'SIN PRISA':(streak>=2?'RACHA '+streak:level)),'hm-eyebrow'),el('h1',who?('Hola, '+who):'Tu clase'),
    el('p',today?('Hoy · día '+cur+': '+today.title):(next?('Lección siguiente: '+next.title):'Ruta completada. Repasa cuando quieras.')));
  hero.append(heroImg,heroCopy);
  page.append(hero);
  /* Selector de ritmo: dos opciones, memoria de la última elección (diseño 30 min). */
  const modoBox=el('div',undefined,'hm-modo');modoBox.setAttribute('role','radiogroup');modoBox.setAttribute('aria-label','Tu ritmo de hoy');
  const modoBtns=[];
  for(const [valor,txt] of [['energia','Con energía ⚡'],['tranquilo','Modo tranquilo 🌙']]){
    const b=btn(undefined,()=>{
      modo=valor;aplicarModo(modo);
      try{storage?.setItem(MODO_KEY,modo)}catch{/* almacenamiento privado */}
      for(const x of modoBtns){const on=x.dataset.modo===modo;x.classList.toggle('is-on',on);x.setAttribute('aria-checked',String(on))}
      const eb=page.querySelector('.hm-eyebrow');if(eb)eb.textContent='DÍA '+day+' · DE 30 · '+(modo==='tranquilo'?'SIN PRISA':(streak>=2?'RACHA '+streak:level));
    },'hm-modo-btn'+(modo===valor?' is-on':''));
    b.dataset.modo=valor;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(modo===valor));
    b.append(el('span',txt));modoBtns.push(b);modoBox.append(b);
  }
  page.append(modoBox);
  const sug=sugerirTranquilo(storage);
  if(sug&&modo!=='tranquilo')page.append(el('p',sug+' Tú eliges.','hm-modo-tip'));
  const card=el('section',undefined,'hm-card');
  const track=el('div',undefined,'hm-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Progreso del curso');
  track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(progress.percent));
  const fill=el('i');fill.style.width=Math.max(progress.percent,2)+'%';track.append(fill);
  const prog=el('div',undefined,'hm-progress');prog.append(track,el('span',progress.percent+' %','hm-pct'));
  /* Puerta principal (decisión del fundador 2026-12-18, B-07): el botón grande
   * lleva a JUGAR — la ruta de palabras, que ya era la buena de 2 toques — y el
   * curso/venta queda como acceso secundario, visible pero sin secuestrar la
   * entrada del alumno nuevo. Quien ya empezó conserva «Seguir la clase» como
   * principal y «Jugar» como secundario. */
  const jugar=onWords||openGanarMas;
  const cta=btn(undefined,()=>{progress.started?openGanarMas():jugar()},'hm-cta');
  cta.append(el('span',progress.started?'Seguir la clase':'Jugar'));
  const cta2=btn(undefined,()=>{progress.started?jugar():openGanarMas()},'hm-cta-ghost');
  cta2.append(el('span',progress.started?'Jugar · Palabras':'Ver el curso'));
  card.append(el('span','INGLÉS','hm-seal'),el('h2','Inglés para Ganar Más'),
    el('p','22 lecciones · 7 módulos · 30 días','hm-meta'),prog,cta,cta2);
  page.append(card);
  const ruta=storage&&goCourse?flowRows(storage,goCourse,progress.percent):[];
  if(ruta.length)page.append(hmSection('Tu ruta','Sigue donde lo dejaste y pasa al siguiente curso.',ruta));
  let resume;
  try{resume=lingoContinue(loadState(localStorage),COURSE,{lessonStates})}catch{/* almacenamiento privado */}
  const practice=[
    onTok&&!ruta.ids?.has('tiktok')&&hmRow({title:'Frases en video',sub:'Cinco clases cortas',ico:'play',onClick:onTok}),
    onLingo&&!ruta.ids?.has('lingo')&&hmRow({title:'Repaso oral',sub:resume?resume.subtitle+' · '+resume.percent+'%':'El camino de hoy, en voz',ico:'mic',onClick:onLingo}),
    onWords&&!ruta.ids?.has('wordrush')&&hmRow({title:'Palabras',sub:wordRushLine(),ico:'list',onClick:onWords}),
    !ruta.ids?.has('ciudadania')&&hmRow({title:'Ciudadanía',sub:'128 preguntas, una cada vez',ico:'book',href:'./ciudadania/'}),
  ].filter(Boolean);
  page.append(hmSection('Práctica','Para fijar lo que viste en clase.',practice));
  page.append(hmSection('La escuela','Cursos, los tuyos y la biblioteca.',[
    hmRow({title:'Cursos',sub:'Lecciones y formación',ico:'book',onClick:onCourses}),
    hmRow({title:'Biblioteca',sub:'Libros, guías y escucha',ico:'books',onClick:onLibrary}),
  ]));
  const empty=el('p','Nada con esa palabra.','hm-empty');empty.hidden=true;page.append(empty);
  input.oninput=()=>{
    const q=input.value.trim().toLowerCase();
    const rows=[...page.querySelectorAll('.hm-row')];
    for(const row of rows)row.hidden=!!q&&!(row.textContent||'').toLowerCase().includes(q);
    for(const sec of page.querySelectorAll('.hm-sec')){
      const own=[...sec.querySelectorAll('.hm-row')];
      if(own.length)sec.hidden=own.every(r=>r.hidden);
    }
    empty.hidden=!q||rows.some(r=>!r.hidden);
  };
}

export function coursesScreen(box,{courses,state,openCourse,openGanarMas}){
  document.body.classList.add('ac-home-muestra');
  const menuBtn=document.querySelector('.hm-menu-btn');
  if(menuBtn&&!menuBtn.dataset.wired){menuBtn.dataset.wired='1';menuBtn.addEventListener('click',()=>document.querySelector('#me')?.click())}
  const page=el('div',undefined,'cp-home');box.append(page);
  const next=nextItem(state);
  const progress=englishProgress(state);
  let day=1;try{const meta=readCourseMeta(localStorage);if(meta.startedAt!=null)day=planDay(meta.startedAt)}catch{}
  const level=day<=7?'A1':day<=14?'A2':'B1';
  const search=el('div',undefined,'cp-search');
  const input=el('input');
  input.type='text';input.enterKeyHint='search';input.placeholder='Buscar un curso';input.setAttribute('aria-label','Buscar un curso');input.autocomplete='off';
  search.append(icon('search',19),input);
  page.append(search);
  page.append(el('span','DÍA '+day+' · DE 30 · '+level,'cp-eyebrow'),el('h1','Cursos'),
    el('p','Elige tu curso. Solo uno activo a la vez.','cp-sub'));
  const card=el('section',undefined,'cp-card');
  const seals=el('div',undefined,'cp-seals');
  seals.append(el('span','INGLÉS','cp-seal'),el('span','CURSO ACTIVO','cp-seal cp-seal-wine'));
  const img=el('img');img.className='cp-card-img';img.src='./assets/ganar-mas-espacio/hero-atenea-v2.webp';
  img.alt='Estatua de Atenea entre columnas con el Empire State detrás';
  const track=el('div',undefined,'cp-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Progreso del curso');
  track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(progress.percent));
  const fill=el('i');fill.style.width=Math.max(progress.percent,2)+'%';track.append(fill);
  const prog=el('div',undefined,'cp-progress');prog.append(track,el('span',progress.percent+' %','cp-pct'));
  const cta=btn(undefined,()=>openGanarMas&&openGanarMas(),'cp-cta');
  cta.append(el('span',progress.started?'Seguir la clase':'Entrar a clase'));
  card.append(seals,img,el('h2','Inglés para Ganar Más'),
    el('p','22 lecciones · 7 módulos · 30 días','cp-meta'),
    el('p','Día '+day+' de 30'+(next?' · Lección siguiente: '+next.title:''),'cp-meta'),prog,cta);
  page.append(card);
  const soonRow=({title,sub,ico,href,tag='MUY PRONTO'})=>{
    const row=href?el('a',undefined,'cp-row'):el('div',undefined,'cp-row');
    if(href)row.href=href;
    const disc=el('span',undefined,'cp-ico');disc.append(hmIcon(ico));
    const copy=el('span',undefined,'cp-copy');copy.append(el('strong',title),el('span',sub));
    row.append(el('span',tag,'cp-soon'),disc,copy);
    return row;
  };
  const sec=el('section',undefined,'cp-sec');
  sec.append(el('h2','Más cursos'),el('p','Los que ya puedes abrir y los que vienen en camino.'));
  const rows=el('div',undefined,'cp-rows');
  rows.append(
    soonRow({title:'Ciudadanía',sub:'128 preguntas, una cada vez',ico:'book',href:'./ciudadania/',tag:'DISPONIBLE'}),
    soonRow({title:'KELO Call',sub:'Practica una llamada real, en prueba',ico:'mic',href:'./conversation/?from=academy',tag:'DISPONIBLE'}),
    soonRow({title:'Nuevos cursos en camino',sub:'La academia crecerá curso a curso',ico:'spark'}),
  );
  sec.append(rows);page.append(sec);
  const empty=el('p','Nada con esa palabra.','cp-empty');empty.hidden=true;page.append(empty);
  input.oninput=()=>{
    const q=input.value.trim().toLowerCase();
    card.hidden=!!q&&!(card.textContent||'').toLowerCase().includes(q);
    const soon=[...rows.querySelectorAll('.cp-row')];
    for(const row of soon)row.hidden=!!q&&!(row.textContent||'').toLowerCase().includes(q);
    sec.hidden=soon.every(r=>r.hidden);
    empty.hidden=!q||!card.hidden||soon.some(r=>!r.hidden);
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
