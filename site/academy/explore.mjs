// «Explorar» screen of KELO Academy, built to the iPhone mockup (t55u): title, search pill with filters, «Continúa
// aprendiendo» card (since t66u: the single «Inglés para Ganar Más» card), category chips and a 2–4 column course grid with 3D art. Data: real catalog + real local progress.
import {el,button as btn,icon} from './ui.mjs';
import {courseProgress} from './engine.mjs';
import {coursePercent} from './learning-tools.mjs';
import {ganarMasCard} from './ganar-mas-ui.mjs';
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

const HM_ICONS={
 play:'<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',
 book:'<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>',
 books:'<path d="M5 4h4v16H5zM11 4h4v16h-4zM17.5 5.5l3.8 1-3.6 13.8-3.8-1z"/>',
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

export function discoverScreen(box,{state,openGanarMas,onCourses,onLibrary,onMine,onTok,onLingo,onWords}){
  document.body.classList.add('ac-home-muestra');
  const menuBtn=document.querySelector('.hm-menu-btn');
  if(menuBtn&&!menuBtn.dataset.wired){menuBtn.dataset.wired='1';menuBtn.addEventListener('click',()=>document.querySelector('#me')?.click())}
  const page=el('div',undefined,'hm-home');box.append(page);
  const next=nextItem(state);
  const progress=englishProgress(state);
  let day=1;try{const meta=readCourseMeta(localStorage);if(meta.startedAt!=null)day=planDay(meta.startedAt)}catch{}
  const level=day<=7?'A1':day<=14?'A2':day<=21?'B1':'B1';
  const search=el('div',undefined,'hm-search');
  const input=el('input');
  input.type='text';input.enterKeyHint='search';input.placeholder='Buscar en la academia';input.setAttribute('aria-label','Buscar en la academia');input.autocomplete='off';
  search.append(icon('search',19),input);
  page.append(search);
  const hero=el('section',undefined,'hm-hero');
  const heroImg=el('img');heroImg.src='./assets/ganar-mas-espacio/hero-atenea-v2.webp';heroImg.alt='Estatua de Atenea entre columnas con el Empire State detrás';
  const heroCopy=el('div',undefined,'hm-hero-copy');
  heroCopy.append(el('span','DÍA '+day+' · DE 30 · '+level,'hm-eyebrow'),el('h1','Tu clase'),
    el('p',next?('Lección siguiente: '+next.title+(next.minutes?' · '+next.minutes+' min':'')):'Curso completado. Repasa cuando quieras.'));
  hero.append(heroImg,heroCopy);
  page.append(hero);
  const card=el('section',undefined,'hm-card');
  const track=el('div',undefined,'hm-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Progreso del curso');
  track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(progress.percent));
  const fill=el('i');fill.style.width=Math.max(progress.percent,2)+'%';track.append(fill);
  const prog=el('div',undefined,'hm-progress');prog.append(track,el('span',progress.percent+' %','hm-pct'));
  const cta=btn(undefined,()=>openGanarMas(),'hm-cta');cta.append(el('span',progress.started?'Seguir la clase':'Entrar a clase'));
  card.append(el('span','INGLÉS','hm-seal'),el('h2','Inglés para Ganar Más'),
    el('p','22 lecciones · 7 módulos · 30 días','hm-meta'),prog,cta);
  page.append(card);
  let resume;
  try{resume=lingoContinue(loadState(localStorage),COURSE,{lessonStates})}catch{/* almacenamiento privado */}
  const practice=[
    onTok&&hmRow({title:'Frases en video',sub:'Cinco clases cortas',ico:'play',onClick:onTok}),
    onLingo&&hmRow({title:'Repaso oral',sub:resume?resume.subtitle+' · '+resume.percent+'%':'El camino de hoy, en voz',ico:'mic',onClick:onLingo}),
    onWords&&hmRow({title:'Palabras',sub:wordRushLine(),ico:'list',onClick:onWords}),
    hmRow({title:'Ciudadanía',sub:'128 preguntas, una cada vez',ico:'book',href:'./ciudadania/'}),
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

export function coursesScreen(box,{courses,state,openCourse}){
  document.body.classList.remove('ac-home-muestra');
  const page=el('div',undefined,'ac-explore');box.append(page);
  page.append(el('h1','Cursos','ac-title'),el('p','Todos son gratis. El avance queda en este navegador.','ac-lead'));
  const search=el('div',undefined,'ac-search');const input=el('input');input.type='text';input.enterKeyHint='search';input.placeholder='Buscar';input.setAttribute('aria-label','Buscar cursos');input.value=ui.query;input.autocomplete='off';
  const clear=btn(undefined,()=>{ui.query='';input.value='';input.focus();paint()},'ac-clear');clear.setAttribute('aria-label','Borrar búsqueda');clear.textContent='Borrar';
  const filt=btn(undefined,()=>{ui.filtersOpen=!ui.filtersOpen;panel.hidden=!ui.filtersOpen;filt.setAttribute('aria-expanded',String(ui.filtersOpen))},'ac-filter');filt.setAttribute('aria-label','Orden');filt.setAttribute('aria-expanded',String(ui.filtersOpen));filt.setAttribute('aria-controls','ac-filters');filt.append(slidersIcon());
  search.append(icon('search',18),input,clear,filt);page.append(search);
  const panel=el('div',undefined,'ac-filters');panel.id='ac-filters';panel.hidden=!ui.filtersOpen;
  panel.append(el('p','Orden','ac-sec-sub'));
  const sort=el('select');sort.setAttribute('aria-label','Ordenar cursos');for(const [v,t] of [['recommended','Recomendados'],['az','Título (A–Z)'],['short','Menos lecciones']]){const o=el('option',t);o.value=v;sort.append(o)}sort.value=ui.sort;
  const only=el('label',undefined,'ac-check');const box1=el('input');box1.type='checkbox';box1.checked=ui.onlyStarted;only.append(box1,el('span','Solo cursos empezados'));
  panel.append(sort,only);page.append(panel);
  const chips=el('div',undefined,'ac-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','Temas');
  page.append(group('Tema','Una categoría a la vez.',chips));
  const head=el('div',undefined,'ac-row');
  head.append(sectionHead('Resultados'));
  const all=btn(undefined,()=>{ui.group='Todos';ui.query='';ui.onlyStarted=false;input.value='';box1.checked=false;paint()},'ac-link');
  all.append(el('span','Limpiar'));head.append(all);page.append(head);
  const tally=el('p',undefined,'ac-count');page.append(tally);
  const count=el('p',undefined,'sr-only');count.setAttribute('role','status');page.append(count);
  const stack=el('div',undefined,'ac-stack');page.append(stack);
  const empty=el('div',undefined,'ac-empty');empty.hidden=true;empty.append(el('strong','Nada con estos filtros.'),el('p','Otra palabra, u otro tema, o Limpiar.'));page.append(empty);
  function tiles(list){return courseRows(list,state,openCourse)}
  function paint(){
    clear.hidden=!input.value;
    chips.replaceChildren(...chipsFor(courses).map(g=>{const b=btn(g,()=>{ui.group=g;paint()},'ac-chip'+(ui.group===g?' on':''));b.setAttribute('aria-pressed',String(ui.group===g));return b}));
    const list=filterCourses(courses,{query:ui.query,group:ui.group,sort:ui.sort,onlyStarted:ui.onlyStarted,state});
    const plain=ui.query||ui.group!=='Todos'||ui.onlyStarted||ui.sort!=='recommended';
    const started=list.filter(c=>courseStarted(state,c));
    const fresh=list.filter(c=>!courseStarted(state,c));
    stack.replaceChildren();
    if(!plain&&started.length&&fresh.length){
      stack.append(group('En curso',started.length+(started.length===1?' empezado':' empezados'),tiles(started)));
      stack.append(group('Por empezar',fresh.length+' sin abrir',tiles(fresh)));
    }else stack.append(tiles(list));
    empty.hidden=list.length>0;
    const label=list.length+(list.length===1?' curso':' cursos');
    count.textContent=label;tally.textContent=label;
  }
  input.oninput=()=>{ui.query=input.value;paint()};sort.onchange=()=>{ui.sort=sort.value;paint()};box1.onchange=()=>{ui.onlyStarted=box1.checked;paint()};
  paint();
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
