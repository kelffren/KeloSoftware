import {lingoScreen} from './kelo-lingo.mjs';
import {mountVisualPractice} from './visual-practice.mjs';
import {discoverScreen,coursesScreen,libraryScreen} from './explore.mjs';
import {ganarMasScreen,ganarMasCover} from './ganar-mas-ui.mjs';
import {readCourseMeta} from './ganar-mas-model.mjs';
import {loadProfile} from './profile.mjs';
import {sfx,isMuted} from './sfx.mjs';
import {mountCinema} from '../shared/kelo-cinematic/src/player.mjs';
import {AI_SCENES} from '../shared/kelo-cinematic/src/engine.mjs';
import {playSpeech,unlockAudio} from '../shared/kelo-visual/src/speech.js';
import {mediaScreen} from './media-ui.mjs';
import {tutorScreen} from './tutor-ui.mjs';
import {coursePercent,resumeLesson} from './learning-tools.mjs';
import {practiceScreen,achievementScreen,reflectionPanel,authorScreen} from './tools-ui.mjs';
import {original} from './original.mjs';
import {validateCatalog,searchCourses,createStore,courseProgress,lessonKey,recordAnswer,learningStats,reviewPhrase,duePhrases} from './engine.mjs';
import {el,button as btn,icon,avatar,badge,courseCard,courseCover,continueHero,emptyState,illustrationElement,sheen,loaderWithTextSequence,progressBar,progressRing,segmentedControl,segmentedProgress,skeleton,staggerIn,statChip,toneForSeed} from './ui.mjs';
import {mountNavigationWheel} from './navigation-wheel.mjs';

const $=s=>document.querySelector(s), box=$('#content'), status=$('#status'), scroller=$('#scroll');
let storage;try{storage=localStorage}catch{storage={getItem(){throw Error()},setItem(){throw Error()}}}
const store=createStore(storage);
let courses=[], query='',category='',offset=0,active=null;
const SECTIONS=[
  {id:'discover',label:'Explorar',icon:'compass'},
  {id:'courses',label:'Cursos',icon:'presentation'},
  {id:'library',label:'Biblioteca',icon:'t-book'},
  {id:'mine',label:'Mi aprendizaje',icon:'book-open'},
  {id:'lingo',label:'KeloLingo',icon:'messages-square'},
  {id:'timerush',label:'TimeRush',icon:'clock-3'},
];
const requestedView=new URLSearchParams(location.search).get('view');
let remembered='';
try{remembered=sessionStorage.getItem('kelo.academy.view')||''}catch{remembered=''}
let view=SECTIONS.some(item=>item.id===requestedView)?requestedView:SECTIONS.some(item=>item.id===remembered)?remembered:'discover';
document.addEventListener('pointerdown',()=>unlockAudio(window),{once:true,capture:true});
status.title='Pulsa para ver el aviso completo';status.onclick=()=>status.classList.toggle('open');
staggerIn(box);

const TOOLS=[
  ['review','Repasar','review','Lo que toca hoy'],
  ['achievements','Logros','achievements','Lo que ya hiciste'],
  ['author','Crear curso','author','Una ruta nueva'],
  ['media','Multimedia','media','Audio y video'],
  ['tutor','Tutor','tutor','Ayuda para escribir'],
];
const nav=$('#nav'),menu=$('#menu'),meBtn=$('#me'),bell=$('#bell'),bellDot=el('span',undefined,'bell-dot');
bell.append(icon('bell',24),bellDot);bellDot.hidden=true;
let wheelSync=false;
const wheel=mountNavigationWheel(nav,{
  items:SECTIONS,
  renderIcon:item=>icon(item.icon,26),
  initialId:view,
  onSelect:id=>{if(id===view)return;sfx('kelo.sfx.tap');wheelSync=true;show(id);wheelSync=false},
  onReselect:()=>{scroller.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})},
});
const menuHead=el('div',undefined,'menu-head'),menuTools=el('div',undefined,'menu-tools');
menuTools.append(el('p','Herramientas','ac-sec-sub'));
for(const [value,label,iconName,sub] of TOOLS){
  const b=btn(undefined,()=>show(value),'menu-item');b.dataset.view=value;
  const copy=el('span',undefined,'menu-copy');copy.append(el('strong',label),el('span',sub));
  b.append(icon(iconName,18),copy);menuTools.append(b);
}
const callLink=el('a',undefined,'menu-item');callLink.href='./conversation/?from=academy';
const callCopy=el('span',undefined,'menu-copy');callCopy.append(el('strong','KELO Call'),el('span','Conversación, en prueba'));
callLink.append(icon('messages-square',18),callCopy);menuTools.append(callLink);
menu.append(menuHead,el('p','Modo invitado · tu progreso se guarda solo en este navegador; no guardes datos privados. Sin cuenta ni pago.','menu-note'),menuTools);
if(window.parent===window){const a=el('a','Volver a KELO','menu-back');a.href='../';menu.append(a)}else document.documentElement.classList.add('embedded');
function openMenu(){menu.hidden=false;meBtn.setAttribute('aria-expanded','true');menu.classList.remove('kelo-motion-pop-in');void menu.offsetWidth;menu.classList.add('kelo-motion-pop-in')}
function closeMenu(){if(menu.hidden)return;menu.hidden=true;meBtn.setAttribute('aria-expanded','false')}
meBtn.onclick=e=>{e.stopPropagation();menu.hidden?openMenu():closeMenu()};
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!meBtn.contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();meBtn.focus()}});
bell.onclick=()=>show('review');
const lockTabs=on=>{wheel.lock(on);for(const b of [meBtn,bell])b.disabled=on};lockTabs(true); // no navigation until the catalog has loaded (avoids a late first render replacing the current screen)

function persist(s){if(!store.save(s))status.textContent='No se pudo guardar el progreso; seguirá disponible durante esta sesión.'}
if(!store.persistent())status.textContent='Modo invitado · almacenamiento local no disponible.';
function markNav(){for(const b of menuTools.children){const on=b.dataset.view===view;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
function show(name){view=name;active=null;closeMenu();try{if(SECTIONS.some(item=>item.id===name))sessionStorage.setItem('kelo.academy.view',name)}catch{}render();if(!wheelSync&&SECTIONS.some(item=>item.id===name))wheel.setActive(name,{animate:true,silent:true})}
let disposeCinema;
function clear(){disposeCinema?.();disposeCinema=null;scroller.classList.remove('knw-fill');box.replaceChildren()}
function top(){scroller.scrollTo({top:0})}
const levelProgress=stats=>Math.round(((stats.xp%50)/50)*100);

/* header: real KELO account avatar when signed in (profile.mjs), otherwise a neutral guest avatar; bell dot = real due reviews */
let profile=null;
function guestAvatar(size){const s=el('span',undefined,'me-guest');s.style.setProperty('--me-size',size+'px');s.append(icon('user-round',Math.round(size*.55)));return s}
function avatarNode(size){
 if(profile?.avatar){const i=el('img',undefined,'me-img');i.src=profile.avatar;i.alt='';i.referrerPolicy='no-referrer';i.width=i.height=size;i.onerror=()=>i.replaceWith(profile.name?avatar(profile.name,{size}):guestAvatar(size));return i}
 return profile?.name?avatar(profile.name,{size}):guestAvatar(size);
}
function paintMe(stats){
 meBtn.replaceChildren(avatarNode(38));meBtn.setAttribute('aria-label',(profile?.name?profile.name+' · ':'')+'Perfil y herramientas');
 const text=el('div',undefined,'menu-who');text.append(el('strong',profile?.name||'Invitado KELO'),el('span','Nivel '+stats.level,'muted'),progressBar(levelProgress(stats),{label:'Progreso al siguiente nivel'}));
 menuHead.replaceChildren(avatarNode(44),text);
 const n=stats.due.length+stats.phrasesDue.length;bellDot.hidden=!n;bell.setAttribute('aria-label',n?'Avisos: '+n+(n===1?' repaso pendiente':' repasos pendientes'):'Avisos: no hay repasos pendientes');
}
loadProfile().then(p=>{if(p){profile=p;paintMe(learningStats(store.get(),courses))}});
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

function discover(state){discoverScreen(box,{state,openGanarMas:()=>readCourseMeta(storage).introSeen?openGanarMas():openGanarMasCover(),onCourses:()=>show('courses'),onLibrary:()=>show('library')})}
/* «Inglés para Ganar Más» (t66u): course screen and sales cover; both render inside the Explorar tab. */
function openGanarMas(){clear();view='discover';markNav();wheel.setActive('discover',{animate:true,silent:true});ganarMasScreen(box,{state:store.get(),storage,courses,openLesson,onCover:openGanarMasCover,onBack:()=>show('discover')});top()}
function openGanarMasCover(){clear();view='discover';markNav();wheel.setActive('discover',{animate:false,silent:true});disposeCinema=ganarMasCover(box,{storage,onStart:openGanarMas,onClose:openGanarMas});top()}

function mine(state,stats){
 box.append(head('Mi aprendizaje',null,'learning'));
 const level=el('div',undefined,'card level-card');
 const ring=progressRing(levelProgress(stats),{size:72,label:'Progreso al siguiente nivel',children:[el('span','Nv '+stats.level)]});
 const text=el('div');text.append(el('strong','Nivel '+stats.level),el('p',stats.xp+' XP · Nivel '+stats.level+' · '+stats.completed+' rutas completadas','muted'),el('p',stats.academyXp+' XP de Academy y series + '+stats.learnXp+' XP de Entrenamiento: un solo contador.','muted'),el('p','El progreso y los logros son locales, no certificaciones verificadas.','muted'));
 level.append(ring,text);box.append(level);
 const chips=el('div',undefined,'stat-grid');
 chips.append(statChip(stats.xp,'puntos de experiencia',{icon:'bolt',tone:'gold'}),statChip(stats.passed,'lecciones dominadas',{icon:'done'}),statChip(stats.completed,'rutas completas',{icon:'trophy',tone:'info'}),statChip(stats.due.length+stats.phrasesDue.length,'repasos pendientes',{icon:'review'}));
 box.append(chips);
 mountVisualPractice(box, storage);
 const episodes=Object.values(state.episodes||{}).filter(e=>e&&typeof e==='object');
 if(episodes.length){
  box.append(head('Serie interactiva','KELO Cinematic English comparte tu XP y tu repaso.','headset'));
  const list=el('div',undefined,'lesson-list');
  for(const ep of episodes.sort((a,b)=>(b.lastAt||0)-(a.lastAt||0))){
   const row=btn(undefined,()=>{location.href='./cinematic-english/'},'lesson-row'+(ep.passed?' done':''));
   row.append(icon('headset',18),el('span',ep.title+' · '+(ep.passed?'Completado':'En curso')+(ep.bestGrade?' · Nota '+ep.bestGrade:'')+' · '+ep.phraseCount+' frases','lesson-title'));
   list.append(row);
  }
  box.append(list);
 }
 const mineCourses=courses.filter(c=>c.lessons.some(l=>state.lessons[lessonKey(c,l)]||state.bookmarks[lessonKey(c,l)]||state.last===lessonKey(c,l)));
 if(mineCourses.length)box.append(cards(mineCourses));
 else if(!episodes.length)box.append(emptyState({illustration:'empty-library',title:'Aún no has empezado ninguna ruta',description:'Elige una y tu avance aparecerá aquí.',action:btn('Explorar cursos',()=>show('courses'),'primary')}));
}

function review(state,stats){
 box.append(head('Repaso espaciado','Vuelve a practicar cuando las preguntas estén programadas.','review'));
 let pending=false;
 if(stats.phrasesDue.length){
  pending=true;
  box.append(el('h2','Frases de KELO Cinematic English'));
  const list=el('div',undefined,'lesson-list');
  for(const p of stats.phrasesDue){
   const row=btn(undefined,()=>openPhrase(p),'lesson-row');
   row.append(icon('headset',18),el('span',p.en+' — '+p.es,'lesson-title'));
   list.append(row);
  }
  box.append(list);
 }
 if(stats.due.length){
  pending=true;
  if(stats.phrasesDue.length)box.append(el('h2','Lecciones'));
  const list=el('div',undefined,'lesson-list');
  for(const c of courses)for(const l of c.lessons)if(stats.due.includes(lessonKey(c,l))){const row=btn(undefined,()=>openLesson(c,l),'lesson-row');row.append(icon('review',18),el('span',c.title+' · '+l.title,'lesson-title'));list.append(row)}
  box.append(list);
 }
 if(!pending)box.append(emptyState({illustration:'lesson-done',title:'No hay repasos pendientes.',description:'Cuando domines lecciones o ganes frases en la serie, aquí aparecerá lo que toca repasar.'}));
}

/* Active-recall card for one earned phrase. The meaning stays hidden until the learner asks for it. */
function openPhrase(p){
 clear();box.append(back('Repaso',()=>show('review')));
 const article=el('article',undefined,'reader');
 article.append(el('span','KELO Cinematic English · frase ganada','chip'),el('h1',p.en));
 const say=btn(undefined,()=>{unlockAudio(window);playSpeech(p.en,'en-US')},'primary');
 say.append(icon('volume-2',18),el('span','Oír la frase'));article.append(say);
 const answer=el('div');answer.hidden=true;
 answer.append(el('p',p.es),el('p','🔊 '+(p.pron||'Sin guía de pronunciación'),'muted'));
 const actions=el('div',undefined,'actions');actions.hidden=true;
 actions.append(
  btn('Otra vez',()=>ratePhrase(p.id,false)),
  btn('Ya la sé',()=>ratePhrase(p.id,true),'primary'),
 );
 const reveal=btn('Mostrar significado y pronunciación',()=>{answer.hidden=false;reveal.hidden=true;actions.hidden=false});
 article.append(reveal,answer,actions);box.append(article);top();
}
function ratePhrase(id,known){
 const state=reviewPhrase(store.get(),id,known,Date.now());persist(state);
 paintMe(learningStats(state,courses));
 const next=duePhrases(state).find(p=>p.id!==id);
 if(next)openPhrase(next);else show('review');
}

function coursesView(state){coursesScreen(box,{courses,state,openCourse})}
function library(){libraryScreen(box,{onOpen:openLibraryReader})}
function openLibraryReader(){
 clear();view='library';markNav();wheel.setActive('library',{animate:false,silent:true});
 scroller.classList.add('knw-fill');
 const wrap=el('div',undefined,'knw-reader');
 const back=btn(undefined,()=>show('library'),'back-btn');
 back.append(icon('previous',16),el('span','Biblioteca'));
 const frame=el('iframe',undefined,'knw-frame');
 frame.src='./biblioteca/';frame.title='Biblioteca del Inglés Esencial';
 frame.onload=()=>{try{const bar=frame.contentDocument?.querySelector('nav');if(bar)bar.hidden=true}catch{/* la página sigue usable con su propia cabecera */}};
 wrap.append(back,frame);box.append(wrap);top();
}
function timeRush(){
 scroller.classList.add('knw-fill');
 const frame=el('iframe',undefined,'knw-frame');
 frame.src='./time-rush/';frame.title='TimeRush';
 box.append(frame);
}
function render(){
 clear();const state=store.get(), stats=learningStats(state,courses);paintMe(stats);markNav();
 if(view==='lingo')lingoScreen(box,storage);
 else if(view==='discover')discover(state);
 else if(view==='courses')coursesView(state);
 else if(view==='library')library();
 else if(view==='timerush')timeRush();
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
function phraseRow(line){
 const i=line.indexOf(' — '); if(i<0)return el('p',line);
 const en=line.slice(0,i).trim(), es=line.slice(i+3).trim();
 const row=el('p',undefined,'ac-phrase');
 const say=btn(undefined,()=>{unlockAudio(window);playSpeech(en,'en-US')},'ac-listen');
 say.append(icon('volume-2',18),el('span','Oír')); say.setAttribute('aria-label','Escuchar «'+en+'»');
 row.append(say,el('strong',en),el('span',' — '+es,'muted'));
 return row;
}
// Markdown tables are built with DOM nodes, never interpreted as HTML.
function renderText(body,parent){
 let code=false,lines=[];
 const rows=body.split('\n');
 const cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
 const tableDivider=line=>line && line.includes('|') && cells(line).every(x=>/^:?-{3,}:?$/.test(x));

 function flush(){if(lines.length){parent.append(el(code?'pre':'p',lines.join('\n')));lines=[]}}
 for(let i=0;i<rows.length;i++){
  const line=rows[i];
  if(!code&&line.includes('|')&&tableDivider(rows[i+1])){
   flush();const wrap=el('div',undefined,'md-table-wrap'),table=el('table'),thead=el('thead'),tr=el('tr');
   cells(line).forEach(x=>tr.append(el('th',x)));thead.append(tr);table.append(thead);const tbody=el('tbody');
   i+=2;for(;i<rows.length&&rows[i].includes('|')&&rows[i].trim();i++){const r=el('tr');cells(rows[i]).forEach(x=>r.append(el('td',x)));tbody.append(r)}
   i--;table.append(tbody);wrap.append(table);parent.append(wrap);continue;
  }
  if(/^\s*```/.test(line)){flush();code=!code;continue}
  if(!code&&/^#{1,6} /.test(line)){flush();parent.append(el('h2',line.replace(/^#+\s+/,'')));continue}
  if(!code&&!line.trim()){flush();continue}
  if(!code&&line.includes(' — ')){flush();parent.append(phraseRow(line));continue}
  lines.push(line);
 }
 flush();
}

function openLesson(c,l,dir,reading=false){
 clear();const k=lessonKey(c,l);persist({...store.get(),last:k});active=k;
 box.append(back('Temario',()=>openCourse(c)));
 const pilot=c.id==='ai-basics'&&l.id==='lesson-7';
 if(pilot&&!reading){
  disposeCinema=mountCinema(box,{scenes:AI_SCENES,muted:isMuted,onExit:()=>openLesson(c,l,undefined,true),onComplete:()=>{
   // The final authored scene tests the same learning outcome as this existing quiz.
   const {state}=recordAnswer(store.get(),c,l,l.quiz.correct);persist(state);paintMe(learningStats(state,courses));
  }});top();return;
 }
 const reader=el('article',undefined,'reader'+(dir==='left'?' kelo-motion-slide-in-left':dir==='right'?' kelo-motion-slide-in-right':''));if(dir)reader.dataset.in='1';
 const meta=el('div',undefined,'reader-meta');meta.append(el('span',c.language==='en'?'Lectura en inglés · evaluación en español':'Lección en español','chip'),badge('Lección '+(c.lessons.indexOf(l)+1)+' de '+c.lessons.length,{icon:'learning'}));
 reader.append(meta,segmentedProgress(c.lessons.indexOf(l)+1,c.lessons.length,{label:'Posición en la ruta'}),el('h1',l.title));
 if(pilot)reader.append(btn('Entrar en la experiencia cinematográfica',()=>openLesson(c,l),'cin-launch'));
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
  sfx(result.passed?'kelo.sfx.correct':'kelo.sfx.wrong');submit.disabled=result.passed;paintMe(learningStats(state,courses));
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
try{const response=await fetch('./imported.json');if(!response.ok)throw Error('No se pudo cargar material externo');courses=validateCatalog([...original,...await response.json()]);}catch{courses=validateCatalog(original);status.textContent=[status.textContent,'Material externo temporalmente no disponible.'].filter(Boolean).join(' · ')}
globalThis.__academyLoader?.();
const pending=box.firstElementChild;
if(pending&&!matchMedia('(prefers-reduced-motion: reduce)').matches){pending.classList.add('kelo-motion-fade-out');pending.style.animationFillMode='forwards';await new Promise(r=>setTimeout(r,130))}
// ?view= recupera una sección de la rueda, o la portada de Inglés para Ganar Más, sin recargar el resto.
if(requestedView==='ganar-mas')openGanarMas();
else render();
lockTabs(false);
