// «Explorar» screen of KELO Academy, built to the iPhone mockup (t55u): title, search pill with filters, «Continúa
// aprendiendo» card, category chips and a 2–4 column course grid with 3D art. Data: real catalog + real local progress.
import {el,button as btn,icon,artImage,staggerIn} from './ui.mjs';
import {lessonKey,courseProgress} from './engine.mjs';
import {coursePercent} from './learning-tools.mjs';
import {learnCard} from './learn-card.mjs';
import {chipsFor,artFor,ART_TONES,lessonsLabel,filterCourses,academyContinue,lingoContinue,courseStarted} from './explore-model.mjs';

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

async function lingoState(storage){
  try{
    const raw=JSON.parse(storage.getItem('kelo-lingo-v2')||'null');if(!raw||!raw.completed||!Object.keys(raw.completed).length)return null;
    const [{COURSES},engine]=await Promise.all([import('../lingo/content.mjs'),import('../lingo/engine.mjs')]);
    return lingoContinue(raw,[...COURSES,...(Array.isArray(raw.custom)?raw.custom.filter(c=>c&&Array.isArray(c.units)):[])],engine);
  }catch{return null}
}

function continueCard(model,{onContinue,onStart,courses}){
  const card=el('section',undefined,'ac-continue kelo-motion-rise');card.setAttribute('aria-label','Continúa aprendiendo');
  const text=el('div',undefined,'ac-continue-text');
  const art=el('div',undefined,'ac-continue-art');
  if(model){
    text.append(el('span',model.label,'ac-eyebrow'),el('h3',model.title),el('p',model.subtitle,'ac-sub'));
    art.append(artImage(model.art,{size:200}));
    const row=el('div',undefined,'ac-progress');const track=el('div',undefined,'ac-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Progreso de '+model.title);track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(model.percent));
    const fill=el('span');fill.style.width=model.percent+'%';track.append(fill);row.append(track,el('span',model.percent+' %','ac-pct'));
    const go=btn(undefined,onContinue,'ac-cta');go.append(icon('play',18),el('span','Continuar lección'));
    card.append(text,art,row,go);
  }else{
    const lessons=courses.reduce((n,c)=>n+c.lessons.length,0), first=courses[0];
    text.append(el('span','KELO ACADEMY','ac-eyebrow'),el('h3','Empieza tu primer curso'),el('p',courses.length+' rutas gratuitas · '+lessons+' lecciones','ac-sub'));
    art.append(artImage(first?artFor(first):'headset',{size:200}));
    const row=el('div',undefined,'ac-progress');const track=el('div',undefined,'ac-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Progreso total');track.setAttribute('aria-valuenow','0');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.append(el('span'));row.append(track,el('span','0 %','ac-pct'));
    const go=btn(undefined,onStart,'ac-cta');go.append(icon('play',18),el('span','Comenzar ruta recomendada'));
    card.append(text,art,row,go);
  }
  return card;
}

function cinematicCard(state){
  const card=el('section',undefined,'ac-continue kelo-motion-rise');card.setAttribute('aria-label','Inglés cinematográfico');
  const text=el('div',undefined,'ac-continue-text');
  const ep=state?.episodes?.t1e01;
  const phrases=Object.values(state?.phrases||{}).filter(p=>p?.episode==='t1e01').length;
  const detail=ep?(ep.passed?'Completado':'En curso')+(ep.bestGrade?' · Nota '+ep.bestGrade:'')+' · '+phrases+(phrases===1?' frase en repaso':' frases en repaso'):'Temporada 1 · Episodio 1 · Tú eres el vendedor: decide en inglés cada pocos segundos y cierra la venta';
  text.append(el('span','INGLÉS CINEMATOGRÁFICO','ac-eyebrow'),el('h3','El cliente que entra'),el('p',detail,'ac-sub'));
  const art=el('div',undefined,'ac-continue-art');art.append(artImage('headset',{size:200}));
  const go=btn(undefined,()=>{location.href='./cinematic-english/'},'ac-cta');go.append(icon('play',18),el('span',ep?'Repetir episodio':'Jugar episodio'));
  const goVideo=btn(undefined,()=>{location.href='./cinematic-english/video/'},'ac-cta');goVideo.append(icon('play',18),el('span','Episodio 1 en video'));
  const goVideo2=btn(undefined,()=>{location.href='./cinematic-english/video/episodio-02/'},'ac-cta');goVideo2.append(icon('play',18),el('span','Episodio 2 en video'));
  card.append(text,art,go,goVideo,goVideo2);
  return card;
}

function courseTile(c,state,onOpen){
  const art=artFor(c),[a,b]=ART_TONES[art],done=courseProgress(state,c),begun=courseStarted(state,c);
  const tile=el('article',undefined,'ac-course');tile.style.setProperty('--art-a',a);tile.style.setProperty('--art-b',b);
  const top=el('div',undefined,'ac-course-art');top.append(artImage(art,{size:180}),el('span','Gratis','ac-free'));
  const body=el('div',undefined,'ac-course-body');const id='ac-t-'+c.id;const h=el('h3',c.title);h.id=id;
  body.append(h,el('p',lessonsLabel(c.lessons.length)+(begun?' · '+coursePercent(done,c.lessons.length)+'%':''),'ac-meta'));
  const hit=btn(undefined,()=>onOpen(c),'ac-hit');hit.append(el('span',begun?'Continuar':'Empezar','sr-only'));hit.setAttribute('aria-describedby',id);
  tile.append(top,body,hit);return tile;
}

export function discoverScreen(box,{courses,state,storage,openCourse,openLesson,showLingo}){
  const page=el('div',undefined,'ac-explore');box.append(page);
  page.append(el('h1','Explorar','ac-title'));
  /* search pill */
  const search=el('div',undefined,'ac-search');const input=el('input');input.type='text';input.enterKeyHint='search';input.placeholder='Buscar cursos';input.setAttribute('aria-label','Buscar cursos');input.value=ui.query;input.autocomplete='off';
  const filt=btn(undefined,()=>{ui.filtersOpen=!ui.filtersOpen;panel.hidden=!ui.filtersOpen;filt.setAttribute('aria-expanded',String(ui.filtersOpen))},'ac-filter');filt.setAttribute('aria-label','Filtros y orden');filt.setAttribute('aria-expanded',String(ui.filtersOpen));filt.setAttribute('aria-controls','ac-filters');filt.append(slidersIcon());
  search.append(icon('search',20),input,el('span',undefined,'ac-divider'),filt);page.append(search);
  const panel=el('div',undefined,'ac-filters');panel.id='ac-filters';panel.hidden=!ui.filtersOpen;
  const sort=el('select');sort.setAttribute('aria-label','Ordenar cursos');for(const [v,t] of [['recommended','Recomendados'],['az','Título (A–Z)'],['short','Menos lecciones']]){const o=el('option',t);o.value=v;sort.append(o)}sort.value=ui.sort;
  const only=el('label',undefined,'ac-check');const box1=el('input');box1.type='checkbox';box1.checked=ui.onlyStarted;only.append(box1,el('span','Solo cursos empezados'));
  panel.append(sort,only);page.append(panel);
  /* continue learning */
  page.append(el('h2','Continúa aprendiendo','ac-h2'));
  const slot=el('div',undefined,'ac-continue-slot');page.append(slot);
  const academy=academyContinue(state,courses);
  const paintContinue=model=>slot.replaceChildren(continueCard(model,{courses,onContinue:()=>model.source==='academy'?openLesson(model.course,model.lesson):showLingo(),onStart:()=>courses[0]&&openCourse(courses[0])}));
  if(academy)paintContinue(academy);else{paintContinue(null);lingoState(storage).then(m=>{if(m&&slot.isConnected)paintContinue(m)})}
  /* kelo-learn interactive training entry */
  page.append(el('h2','Entrenamiento interactivo','ac-h2'),learnCard(state));
  /* cinematic english entry */
  page.append(el('h2','Serie interactiva','ac-h2'));
  page.append(cinematicCard(state));
  /* chips + grid */
  const head=el('div',undefined,'ac-row');head.append(el('h2','Explora cursos','ac-h2'));
  const all=btn(undefined,()=>{ui.group='Todos';ui.query='';ui.onlyStarted=false;input.value='';box1.checked=false;paint();grid.scrollIntoView({block:'nearest'})},'ac-link');all.append(el('span','Ver todos'),icon('next',16));head.append(all);page.append(head);
  const chips=el('div',undefined,'ac-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','Categorías');page.append(chips);
  const count=el('p',undefined,'sr-only');count.setAttribute('role','status');page.append(count);
  const grid=el('div',undefined,'ac-grid');page.append(grid);staggerIn(grid);
  const empty=el('div',undefined,'ac-empty');empty.hidden=true;empty.append(el('strong','No hay cursos con estos filtros.'),el('p','Prueba con otra palabra o pulsa «Ver todos».'));page.append(empty);
  function paint(){
    chips.replaceChildren(...chipsFor(courses).map(g=>{const b=btn(g,()=>{ui.group=g;paint()},'ac-chip'+(ui.group===g?' on':''));b.setAttribute('aria-pressed',String(ui.group===g));return b}));
    const list=filterCourses(courses,{query:ui.query,group:ui.group,sort:ui.sort,onlyStarted:ui.onlyStarted,state});
    grid.replaceChildren(...list.map(c=>courseTile(c,state,openCourse)));
    empty.hidden=list.length>0;count.textContent=list.length+(list.length===1?' curso':' cursos');
  }
  input.oninput=()=>{ui.query=input.value;paint()};sort.onchange=()=>{ui.sort=sort.value;paint()};box1.onchange=()=>{ui.onlyStarted=box1.checked;paint()};
  paint();
}
