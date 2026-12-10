// «Explorar» screen of KELO Academy, built to the iPhone mockup (t55u): title, search pill with filters, «Continúa
// aprendiendo» card (since t66u: the single «Inglés para Ganar Más» card), category chips and a 2–4 column course grid with 3D art. Data: real catalog + real local progress.
import {el,button as btn,icon,artImage} from './ui.mjs';
import {lessonKey,courseProgress} from './engine.mjs';
import {coursePercent} from './learning-tools.mjs';
import {ganarMasCard} from './ganar-mas-ui.mjs';
import {chipsFor,artFor,ART_TONES,lessonsLabel,filterCourses,courseStarted} from './explore-model.mjs';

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

function courseTile(c,state,onOpen){
  const art=artFor(c),[a,b]=ART_TONES[art],done=courseProgress(state,c),begun=courseStarted(state,c);
  const tile=el('article',undefined,'ac-course');tile.style.setProperty('--art-a',a);tile.style.setProperty('--art-b',b);
  const top=el('div',undefined,'ac-course-art');top.append(artImage(art,{size:180}),el('span','Gratis','ac-free'));
  const body=el('div',undefined,'ac-course-body');const id='ac-t-'+c.id;const h=el('h3',c.title);h.id=id;
  body.append(h,el('p',lessonsLabel(c.lessons.length)+(begun?' · '+coursePercent(done,c.lessons.length)+'%':''),'ac-meta'));
  const hit=btn(undefined,()=>onOpen(c),'ac-hit');hit.append(el('span',begun?'Continuar':'Empezar','sr-only'));hit.setAttribute('aria-describedby',id);
  tile.append(top,body,hit);return tile;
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
function insetRow({title, sub, iconName, href, onClick}){
  const row=href?el('a',undefined,'ac-inset-row'):btn(undefined,onClick,'ac-inset-row');
  if(href)row.href=href;
  const copy=el('span',undefined,'ac-inset-copy');
  copy.append(el('strong',title),el('span',sub));
  row.append(icon(iconName,22),copy,icon('next',16));
  return row;
}
function inset(rows){
  const list=el('div',undefined,'ac-inset');
  list.setAttribute('role','list');
  for(const row of rows){row.setAttribute('role','listitem');list.append(row)}
  return list;
}

const LIBRARY = Object.freeze([
  ['portada-codigo.webp','El código del inglés','Libro'],
  ['portada-mapa.webp','El mapa completo del inglés','Guía'],
  ['portada-escucha.webp','El secreto del inglés rápido','Recurso de escucha'],
]);

export function discoverScreen(box,{state,openGanarMas,onCourses,onLibrary}){
  const page=el('div',undefined,'ac-explore');box.append(page);
  page.append(el('h1','Explorar','ac-title'),el('p','Tres sitios. Elige uno.','ac-lead'));
  const rows=[
    insetRow({title:'Cursos',sub:'Lecciones y formación',iconName:'book-open',onClick:onCourses}),
    insetRow({title:'Biblioteca',sub:'Libros, guías y escucha',iconName:'book-open',onClick:onLibrary}),
    insetRow({title:'Ciudadanía',sub:'128 preguntas',iconName:'book-open',href:'./ciudadania/'}),
  ];
  page.append(group('Ir a un sitio','Cada cosa vive en su pantalla.',inset(rows)));
  page.append(group('Hoy','El curso que sigues.',ganarMasCard(state,{onOpen:openGanarMas})));
}

export function coursesScreen(box,{courses,state,openCourse}){
  const page=el('div',undefined,'ac-explore');box.append(page);
  page.append(el('h1','Cursos','ac-title'),el('p','Lecciones. El avance queda en este navegador.','ac-lead'));
  const search=el('div',undefined,'ac-search');const input=el('input');input.type='text';input.enterKeyHint='search';input.placeholder='Buscar cursos';input.setAttribute('aria-label','Buscar cursos');input.value=ui.query;input.autocomplete='off';
  const filt=btn(undefined,()=>{ui.filtersOpen=!ui.filtersOpen;panel.hidden=!ui.filtersOpen;filt.setAttribute('aria-expanded',String(ui.filtersOpen))},'ac-filter');filt.setAttribute('aria-label','Filtros y orden');filt.setAttribute('aria-expanded',String(ui.filtersOpen));filt.setAttribute('aria-controls','ac-filters');filt.append(slidersIcon());
  search.append(icon('search',20),input,el('span',undefined,'ac-divider'),filt);page.append(search);
  const panel=el('div',undefined,'ac-filters');panel.id='ac-filters';panel.hidden=!ui.filtersOpen;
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
  function tiles(list){
    const grid=el('div',undefined,'ac-grid');
    grid.append(...list.map(c=>courseTile(c,state,openCourse)));
    return grid;
  }
  function paint(){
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
  const page=el('div',undefined,'ac-explore');box.append(page);
  page.append(el('h1','Biblioteca','ac-title'),el('p','Lectura, aparte de los cursos.','ac-lead'));
  const kinds=[...new Set(LIBRARY.map(([, ,kind])=>kind))];
  for(const kind of kinds){
    const items=LIBRARY.filter(([, ,k])=>k===kind);
    const shelf=el('div',undefined,'ac-shelf');
    for(const [img,title] of items){
      const open=()=>onOpen?.(title);
      const a=onOpen?btn(undefined,open,'ac-book'):el('a',undefined,'ac-book');
      if(!onOpen)a.href='./biblioteca/';
      const im=el('img');im.src='./biblioteca/'+img;im.alt=title;im.loading='lazy';
      a.append(im,el('span',title,'ac-book-kind'));
      shelf.append(a);
    }
    page.append(group(kind,items.length+(items.length===1?' título':' títulos'),shelf));
  }
  page.append(el('p','El lector se abre aquí mismo.','ac-sec-sub'));
}
