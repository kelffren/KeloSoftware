import {lingoScreen} from './kelo-lingo.mjs';
import {mediaScreen} from './media-ui.mjs';
import {tutorScreen} from './tutor-ui.mjs';
import {coursePercent,resumeLesson} from './learning-tools.mjs';
import {practiceScreen,achievementScreen,reflectionPanel,authorScreen} from './tools-ui.mjs';
import {original} from './original.mjs';
import {validateCatalog,searchCourses,createStore,courseProgress,lessonKey,recordAnswer,learningStats} from './engine.mjs';
import {el,button as btn,icon,avatar,badge,courseCard,courseCover,continueHero,emptyState,illustrationElement,sheen,loaderWithTextSequence,progressBar,progressRing,segmentedControl,segmentedProgress,skeleton,staggerIn,statChip,toneForSeed} from './ui.mjs';

const $=s=>document.querySelector(s), box=$('#content'), status=$('#status'), scroller=$('#scroll');
let storage;try{storage=localStorage}catch{storage={getItem(){throw Error()},setItem(){throw Error()}}}
const store=createStore(storage);
let courses=[], view='discover',query='',category='',offset=0,active=null;
if(window.parent!==window){$('#back').hidden=true;document.documentElement.classList.add('embedded')}
status.title='Pulsa para ver el aviso completo';status.onclick=()=>status.classList.toggle('open');
staggerIn(box);

const TABS=[['lingo','KeloLingo','learning'],['discover','Explorar','explore'],['mine','Mi aprendizaje','learning'],['review','Repasar','review'],['achievements','Logros','achievements'],['author','Crear curso','author'],['media','Multimedia','media'],['tutor','Tutor','tutor']];
const tabs=segmentedControl(TABS.map(([value,label,iconName])=>({value,label,icon:iconName})),{value:view,label:'Academia',onChange:show});
$('#tabs').append(tabs.element);
const lockTabs=on=>{for(const b of tabs.element.querySelectorAll('button'))b.disabled=on};lockTabs(true); // no navigation until the catalog has loaded (avoids a late first render replacing the current screen)

function persist(s){if(!store.save(s))status.textContent='No se pudo guardar el progreso; seguirá disponible durante esta sesión.'}
if(!store.persistent())status.textContent='Modo invitado · almacenamiento local no disponible.';
function show(name){view=name;active=null;tabs.set(name);tabs.scrollActiveIntoView();render()}
function clear(){box.replaceChildren()}
function top(){scroller.scrollTo({top:0})}
const levelProgress=stats=>Math.round(((stats.passed%5)/5)*100);

/* header: avatar with level + progress to next level */
function paintMe(stats){
 const me=$('#me');me.replaceChildren(avatar('Invitado KELO',{size:32,level:stats.level}));
 const xp=el('div',undefined,'me-xp');xp.append(el('span','Nivel '+stats.level),progressBar(levelProgress(stats),{label:'Progreso al siguiente nivel'}));me.append(xp);
}
function head(title,subtitle,iconName){
 const row=el('div',undefined,'screen-head');
 if(iconName){const art=el('span',undefined,'ku-empty-art');art.append(icon(iconName,24));row.append(art)}
 const text=el('div');text.append(el('h1',title));if(subtitle)text.append(el('p',subtitle));row.append(text);return row;
}

function card(c){
 const done=courseProgress(store.get(),c);
 return courseCard({title:c.title,category:c.category,description:c.description,tone:toneForSeed(c.category),percent:coursePercent(done,c.lessons.length),done,total:c.lessons.length,
  meta:['Gratis · '+(c.language==='en'?'Inglés':'Español'),done+' de '+c.lessons.length+' lecciones dominadas',c.kind==='adapted'?'Lecturas adaptadas de Microsoft':'Contenido original KELO'],
  actionLabel:done?'Continuar':'Empezar',onAction:()=>openCourse(c)});
}
function cards(list){const grid=el('div',undefined,'grid');for(const c of list)grid.append(card(c));return grid}

function discover(state){
 const hero=el('div',undefined,'hero'),o1=el('span',undefined,'hero-orbit kelo-motion-orbit'),o2=el('span',undefined,'hero-orbit inner kelo-motion-orbit');
 hero.append(o1,o2,sheen(),el('span','TU FUTURO EMPIEZA AQUÍ','chip'),el('h1','Aprende habilidades reales'),el('p',courses.length+' rutas gratuitas · '+courses.reduce((s,c)=>s+c.lessons.length,0)+' lecciones internas · sin salir de KELO'));
 box.append(hero);
 if(state.last){
  const [ci,li]=state.last.split('/');const c=courses.find(x=>x.id===ci),l=c?.lessons.find(x=>x.id===li);
  if(l){const done=courseProgress(state,c);box.append(continueHero({title:c.title,category:c.category,tone:toneForSeed(c.category),subtitle:'Última lección: '+l.title,percent:coursePercent(done,c.lessons.length),actionLabel:'Continuar última lección',onAction:()=>openLesson(c,l)}))}
 }
 const filters=el('div',undefined,'filters'), input=el('input');input.placeholder='Buscar una habilidad…';input.setAttribute('aria-label','Buscar cursos');input.value=query;
 const sel=el('select');sel.setAttribute('aria-label','Categoría');for(const k of ['',...new Set(courses.map(c=>c.category))]){const o=el('option',k||'Todas las categorías');o.value=k;sel.append(o)}sel.value=category;
 filters.append(input,sel);box.append(filters);
 const results=el('div');box.append(results);
 function paint(){
  results.replaceChildren();const r=searchCourses(courses,{query,category,offset,limit:6});
  results.append(el('p',r.total+' resultados','muted result-count'));
  results.append(cards(r.items.map(item=>courses.find(c=>c.id===item.id))));
  if(!r.total)results.append(emptyState({illustration:'empty-library',title:'No hay cursos con estos filtros.',description:'Prueba con otra palabra o elige todas las categorías.'}));
  const pager=el('div',undefined,'pager');
  if(offset>0)pager.append(btn('Anterior',()=>{offset-=6;paint()}));
  if(offset+6<r.total)pager.append(btn('Siguiente',()=>{offset+=6;paint()}));
  if(pager.children.length)results.append(pager);
 }
 input.oninput=()=>{query=input.value;offset=0;paint()};sel.onchange=()=>{category=sel.value;offset=0;paint()};paint();
}

function mine(state,stats){
 box.append(head('Mi aprendizaje',null,'learning'));
 const level=el('div',undefined,'card level-card');
 const ring=progressRing(levelProgress(stats),{size:72,label:'Progreso al siguiente nivel',children:[el('span','Nv '+stats.level)]});
 const text=el('div');text.append(el('strong','Nivel '+stats.level),el('p',stats.xp+' XP · Nivel '+stats.level+' · '+stats.completed+' rutas completadas','muted'),el('p','El progreso y los logros son locales, no certificaciones verificadas.','muted'));
 level.append(ring,text);box.append(level);
 const chips=el('div',undefined,'stat-grid');
 chips.append(statChip(stats.xp,'puntos de experiencia',{icon:'bolt',tone:'gold'}),statChip(stats.passed,'lecciones dominadas',{icon:'done'}),statChip(stats.completed,'rutas completas',{icon:'trophy',tone:'info'}),statChip(stats.due.length,'repasos pendientes',{icon:'review'}));
 box.append(chips);
 const mineCourses=courses.filter(c=>c.lessons.some(l=>state.lessons[lessonKey(c,l)]||state.bookmarks[lessonKey(c,l)]||state.last===lessonKey(c,l)));
 if(mineCourses.length)box.append(cards(mineCourses));
 else box.append(emptyState({illustration:'empty-library',title:'Aún no has empezado ninguna ruta',description:'Elige una y tu avance aparecerá aquí.',action:btn('Explorar cursos',()=>show('discover'),'primary')}));
}

function review(state,stats){
 box.append(head('Repaso espaciado','Vuelve a practicar cuando las preguntas estén programadas.','review'));
 const list=el('div',undefined,'lesson-list');
 for(const c of courses)for(const l of c.lessons)if(stats.due.includes(lessonKey(c,l))){const row=btn(undefined,()=>openLesson(c,l),'lesson-row');row.append(icon('review',18),el('span',c.title+' · '+l.title,'lesson-title'));list.append(row)}
 if(list.children.length)box.append(list);
 else box.append(emptyState({illustration:'lesson-done',title:'No hay repasos pendientes.',description:'Cuando domines lecciones, aquí aparecerá lo que toca repasar.'}));
}

function render(){
 clear();const state=store.get(), stats=learningStats(state,courses);paintMe(stats);
 if(view==='lingo')lingoScreen(box,storage);
 else if(view==='discover')discover(state);
 else if(view==='mine')mine(state,stats);
 else if(view==='achievements')achievementScreen(box,state,courses);
 else if(view==='author')authorScreen(box,storage);
 else if(view==='media')mediaScreen(box,storage);
 else if(view==='tutor')tutorScreen(box,courses,state);
 else review(state,stats);
 top();
}

function back(label,fn){const b=btn(undefined,fn,'back-btn');b.append(icon('previous',16),el('span',label));return b}
function openCourse(c){
 clear();const state=store.get(),done=courseProgress(state,c),total=c.lessons.length;
 box.append(back('Volver',render));
 const headBox=el('section',undefined,'course-head');
 headBox.append(courseCover({title:c.title,category:c.category,tone:toneForSeed(c.category)}));
 const info=el('div');info.append(el('h1',c.title),el('p',c.description),el('p',c.kind==='adapted'?'Ruta adaptada de lecturas MIT. No es el curso completo ni una acreditación de Microsoft.':'Ruta práctica original de KELO.','muted'));
 const row=el('div',undefined,'course-progress-row');
 row.append(progressRing(coursePercent(done,total),{size:56,label:'Progreso de la ruta',children:[el('span',coursePercent(done,total)+'%')]}),segmentedProgress(done,total,{label:'Lecciones dominadas'}));
 info.append(row);
 const actions=el('div',undefined,'actions');actions.append(btn('Retomar ruta',()=>openLesson(c,resumeLesson(c,store.get())),'primary'),btn('Examen de práctica',()=>practiceScreen(box,c,store,persist,()=>openCourse(c))));
 info.append(actions);headBox.append(info);box.append(headBox);
 const list=el('div',undefined,'lesson-list');
 c.lessons.forEach((l,i)=>{
  const mastered=!!state.lessons[lessonKey(c,l)]?.mastered;
  const r=btn(undefined,()=>openLesson(c,l),'lesson-row'+(mastered?' done':''));
  const no=el('span',undefined,'lesson-no');if(mastered)no.append(icon('done',16));else no.textContent=String(i+1);
  r.append(no,el('span',l.title,'lesson-title'));list.append(r);
 });
 box.append(list);top();
}
function renderText(body,parent){let code=false,lines=[];function flush(){if(lines.length){parent.append(el(code?'pre':'p',lines.join('\n')));lines=[]}}for(const line of body.split('\n')){if(/^\s*```/.test(line)){flush();code=!code;continue}if(!code&&/^#{1,6} /.test(line)){flush();parent.append(el('h2',line.replace(/^#+\s+/,'')))}else if(!code&&!line.trim())flush();else lines.push(line)}flush()}
function openLesson(c,l,dir){
 clear();const k=lessonKey(c,l);persist({...store.get(),last:k});active=k;
 box.append(back('Temario',()=>openCourse(c)));
 const reader=el('article',undefined,'reader'+(dir==='left'?' kelo-motion-slide-in-left':dir==='right'?' kelo-motion-slide-in-right':''));if(dir)reader.dataset.in='1';
 const meta=el('div',undefined,'reader-meta');meta.append(el('span',c.language==='en'?'Lectura en inglés · evaluación en español':'Lección en español','chip'),badge('Lección '+(c.lessons.indexOf(l)+1)+' de '+c.lessons.length,{icon:'learning'}));
 reader.append(meta,segmentedProgress(c.lessons.indexOf(l)+1,c.lessons.length,{label:'Posición en la ruta'}),el('h1',l.title));
 renderText(l.body,reader);
 reader.append(btn('Consultar tutor de esta lección',()=>tutorScreen(box,courses,store.get(),c,l),'primary'));
 if(l.source){const d=el('details'),sum=el('summary','Autoría y licencia MIT');d.append(sum,el('p',l.source.author+' · '+l.source.repository+' / '+l.source.path),el('p','Blob: '+l.source.blob+' · '+l.source.adaptation),el('pre',l.source.licenseNotice));reader.append(d)}
 const form=el('form',undefined,'quiz');
 const question=el('p',l.quiz.question,'kelo-motion-question-fade');
 form.append(el('h2','Comprueba lo aprendido'),question);
 l.quiz.options.forEach((o,i)=>{const label=el('label'),radio=el('input');radio.type='radio';radio.name='answer';radio.value=String(i);radio.required=true;label.append(radio,el('span',o));form.append(label)});
 const submit=el('button','Comprobar respuesta','primary');submit.type='submit';
 const feedback=el('div',undefined,'feedback');feedback.setAttribute('role','status');feedback.hidden=true;form.append(submit,feedback);
 form.onsubmit=e=>{
  e.preventDefault();const answer=form.querySelector('input:checked');if(!answer)return;
  const {state,result}=recordAnswer(store.get(),c,l,Number(answer.value));persist(state);
  feedback.hidden=false;feedback.className='feedback kelo-motion-pop-in '+(result.passed?'ok':'retry');
  feedback.replaceChildren(icon(result.passed?'done':'alert',18),document.createTextNode((result.passed?'Correcto. ':'Inténtalo de nuevo. ')+result.explanation));
  submit.disabled=result.passed;paintMe(learningStats(state,courses));
 };
 reader.append(form,reflectionPanel(k,store,persist));
 const notes=el('textarea');notes.placeholder='Apuntes de esta lección';notes.setAttribute('aria-label','Apuntes');notes.value=store.get().notes[k]||'';notes.maxLength=8000;
 notes.oninput=()=>persist({...store.get(),notes:{...store.get().notes,[k]:notes.value}});
 const mark=btn(store.get().bookmarks[k]?'Quitar marcador':'Guardar marcador',()=>{const s=store.get(),saved=!s.bookmarks[k];persist({...s,bookmarks:{...s.bookmarks,[k]:saved}});mark.textContent=saved?'Quitar marcador':'Guardar marcador'});
 reader.append(el('h2','Mis apuntes'),notes,mark);
 const next=c.lessons[c.lessons.indexOf(l)+1],prev=c.lessons[c.lessons.indexOf(l)-1];
 const nav=el('div',undefined,'actions');
 if(prev)nav.append(btn('Lección anterior',()=>openLesson(c,prev,'left')));
 nav.append(btn(next?'Siguiente lección':'Volver al temario',()=>next?openLesson(c,next,'right'):openCourse(c),'primary'));
 reader.append(nav);box.append(reader);top();
}

/* first paint: skeleton cards + a text that changes if loading is slow */
{const wait=el('div');const loader=loaderWithTextSequence([{time:2500,text:'Preparando tu academia…'},{time:0,text:'Tardando más de lo normal…'}]);wait.append(loader.element);const grid=el('div',undefined,'grid');for(let i=0;i<3;i++){const c=el('div',undefined,'card');c.append(skeleton({height:90,radius:'12px'}),skeleton({width:'70%',height:16}),skeleton({height:10}),skeleton({width:'45%',height:10}));c.style.display='grid';c.style.gap='10px';grid.append(c)}wait.append(grid);box.append(wait);globalThis.__academyLoader=loader.stop}
try{const response=await fetch('./imported.json');if(!response.ok)throw Error('No se pudo cargar material externo');courses=validateCatalog([...original,...await response.json()]);}catch{courses=validateCatalog(original);status.textContent+=' · Material externo temporalmente no disponible.'}
globalThis.__academyLoader?.();
const pending=box.firstElementChild;
if(pending&&!matchMedia('(prefers-reduced-motion: reduce)').matches){pending.classList.add('kelo-motion-fade-out');pending.style.animationFillMode='forwards';await new Promise(r=>setTimeout(r,130))}
render();lockTabs(false);
