import {sfx as cue,stopCourseVoice,setEffects} from './ganar-mas-audio.mjs?v=madera7';
import {practiceEntry,practice} from './practica.mjs';
import {missionEntry,mountMissions} from './misiones.mjs';
import {lingoScreen} from './kelo-lingo.mjs';
import {mountVisualPractice} from './visual-practice.mjs';
import {discoverScreen,coursesScreen,libraryScreen} from './explore.mjs?v=launch2';
import {myCoursesScreen} from './my-courses-ui.mjs?v=launch1';
import {juegosScreen} from './juegos.mjs?v=launch1';
import {PAID_COURSE,readEnrollments,writeEnrollments,enroll,isEnrolled,unenroll} from './my-courses.mjs?v=ruta30';
import {markVisit} from './flow.mjs';
import {readCourseMeta,writeCourseMeta} from './ganar-mas-model.mjs';
import {loadProfile} from './profile.mjs';
import {sfx,isMuted} from './sfx.mjs';
import {mountCinema} from '../shared/kelo-cinematic/src/player.mjs';
import {AI_SCENES} from '../shared/kelo-cinematic/src/engine.mjs';
import {playSpeech,unlockAudio} from '../shared/kelo-visual/src/speech.js';
import {mediaScreen} from './media-ui.mjs';
import {tutorScreen} from './tutor-ui.mjs';
import {autoCallReason} from './kelffren-call.mjs';
import {openKelffrenCall,maybeAutoCall} from './kelffren-call-ui.mjs';
import {coursePercent,resumeLesson} from './learning-tools.mjs';
import {practiceScreen,achievementScreen,reflectionPanel,authorScreen} from './tools-ui.mjs';
import {original} from './original.mjs';
import {validateCatalog,searchCourses,createStore,courseProgress,lessonKey,recordAnswer,learningStats,reviewPhrase,duePhrases} from './engine.mjs';
import {el,button as btn,icon,avatar,badge,courseCard,courseCover,continueHero,emptyState,illustrationElement,sheen,progressBar,progressRing,segmentedControl,segmentedProgress,staggerIn,statChip,toneForSeed} from './ui.mjs';
import {mountNavigationWheel} from './navigation-wheel.mjs?v=atlas3';

const $=s=>document.querySelector(s), box=$('#content'), status=$('#status'), scroller=$('#scroll');
let storage;try{storage=localStorage}catch{storage={getItem(){throw Error()},setItem(){throw Error()}}}
const store=createStore(storage);
const KELO_BUILD=document.querySelector('meta[name=kelo-build]')?.content||'';
const gameSrc=(path,build=KELO_BUILD)=>build?path+(path.includes('?')?'&':'?')+'v='+encodeURIComponent(build):path;
const refreshGameFrame=(frame,build)=>{if(!frame)return;if(build){try{const url=new URL(frame.src);url.searchParams.set('v',build);frame.src=url.href;return}catch{}}frame.src=frame.src};
/* Pantallas pesadas de «Inglés para Ganar Más»: se bajan al entrar al curso, no al abrir la academia. */
let gmTok=0,gmUiMod,gmPlayerMod;
const gmUi=()=>gmUiMod?Promise.resolve(gmUiMod):import('./ganar-mas-ui.mjs?v=ruta2-escena2').then(m=>gmUiMod=m);
const gmPlayer=()=>gmPlayerMod?Promise.resolve(gmPlayerMod):import('./ganar-mas-player.mjs?v=practica7-escena2').then(m=>gmPlayerMod=m);
const FLOW_OF={lingo:'lingo',wordrush:'wordrush',tiktok:'tiktok',timerush:'timerush',library:'biblioteca'};
const visit=id=>{try{markVisit(storage,id)}catch{/* sin almacenamiento */}};
let courses=[], query='',category='',offset=0,active=null;
const SECTIONS=[
  {id:'tutor',label:'IA',icon:'ia'},
  {id:'discover',label:'Clase',icon:'compass'},
  {id:'juegos',label:'Juegos',icon:'play'},
  {id:'meet',label:'Llamadas',icon:'video'},
  {id:'mycourses',label:'Mis cursos',icon:'cap'},
  {id:'courses',label:'Cursos',icon:'presentation'},
  {id:'library',label:'Biblioteca',icon:'t-book'},
  {id:'mine',label:'Mi aprendizaje',icon:'book-open'},
  {id:'lingo',label:'KeloLingo',icon:'messages-square'},
  {id:'tiktok',label:'KeloTok',icon:'play'},
  {id:'timerush',label:'TimeRush',icon:'clock-3'},
  {id:'wordrush',label:'WordRush',icon:'languages'},
];
/* Navegación principal (Living Dock): solo grandes secciones. Los juegos ya
   no ocupan hueco en la rueda: viven en la pestaña «Juegos» (juegos.mjs).
   SECTIONS sigue siendo el registro completo de vistas enrutables, así las
   URLs ?view=… y los ids antiguos (timerush, wordrush, lingo, tiktok, meet,
   tutor, mycourses, library) siguen abriendo su pantalla como siempre. */
const WHEEL_SECTIONS=[
  {id:'discover',label:'Inicio',icon:'compass'},
  {id:'juegos',label:'Juegos',icon:'play'},
  {id:'courses',label:'Ruta',icon:'presentation'},
  {id:'mycourses',label:'Mis cursos',icon:'cap'},
  {id:'mine',label:'Perfil',icon:'user-round'},
];
/* A qué sección del dock pertenece cada vista al sincronizar la rueda. */
const WHEEL_OF={discover:'discover',juegos:'juegos',courses:'courses',mycourses:'mycourses',library:'courses',mine:'mine',lingo:'juegos',tiktok:'juegos',timerush:'juegos',wordrush:'juegos',meet:'discover',tutor:'discover',review:'mine',achievements:'mine',author:'courses',media:'courses'};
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
function menuSound(name) {
 if (!isMuted(storage)) cue(name);
}
document.addEventListener('click',event=>{
 const target=event.target.closest?.('button,a,summary');
 if(!target || target.disabled)return;
 if(target.matches('.hm1-cta,.hm1-node,.at-btn,.at-art[href],.mc-page button:not(.mc-iconbtn),.at-outline li :is(a,button)'))menuSound('select');
 else if(target.matches('.hm1-stat,.at-outline summary,.mc-iconbtn,.hm-menu-btn,#me,#bell,.menu-item'))menuSound('press');
},true);
let wheelSync=false;
const wheel=mountNavigationWheel(nav,{
  fixed:true,items:WHEEL_SECTIONS,
  renderIcon:item=>icon(item.icon,26),
  initialId:WHEEL_OF[view]||'discover',
  onSelect:id=>{if(id===view)return;menuSound('tab');wheelSync=true;navigated=true;show(id);wheelSync=false},
  onReselect:id=>{if(view!==id){show(id);return}scroller.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})},
});
const menuHead=el('div',undefined,'menu-head'),menuTools=el('div',undefined,'menu-tools');
menuTools.append(el('p','Herramientas','ac-sec-sub'));
for(const [value,label,iconName,sub] of TOOLS){
  const b=btn(undefined,()=>show(value),'menu-item');b.dataset.view=value;
  const copy=el('span',undefined,'menu-copy');copy.append(el('strong',label),el('span',sub));
  b.append(icon(iconName,18),copy);menuTools.append(b);
}
const callLink=el('a',undefined,'menu-item');callLink.href='./?view=call';
const callCopy=el('span',undefined,'menu-copy');callCopy.append(el('strong','KELO Call'),el('span','Conversación, en prueba'));
callLink.append(icon('messages-square',18),callCopy);menuTools.append(callLink);
menu.append(menuHead,el('p','Tu progreso se guarda en este navegador. Consulta tus minutos gratis y pases en la barra de tiempo.','menu-note'),menuTools);
if(window.parent===window){const a=el('a','Volver a KELO','menu-back');a.href='../';menu.append(a)}else document.documentElement.classList.add('embedded');
function openMenu(){menu.hidden=false;menuButton.setAttribute('aria-expanded','true');meBtn.setAttribute('aria-expanded','true');menu.classList.remove('kelo-motion-pop-in');requestAnimationFrame(()=>menu.classList.add('kelo-motion-pop-in'))}
function closeMenu(){if(menu.hidden)return;menu.hidden=true;menuButton.setAttribute('aria-expanded','false');meBtn.setAttribute('aria-expanded','false')}
const menuButton=$('.hm-menu-btn');
menuButton.dataset.wired='1';
menuButton.onclick=meBtn.onclick=e=>{e.stopPropagation();menu.hidden?openMenu():closeMenu()};
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!meBtn.contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();meBtn.focus()}});
bell.onclick=()=>show('review');
const lockTabs=on=>{wheel.lock(on);for(const b of [meBtn,bell,menuButton])b.disabled=on};
let navigated=false;

function persist(s){for(const key of ['courses','mine','discover'])kept.delete(key);if(!store.save(s))status.textContent='No se pudo guardar el progreso; seguirá disponible durante esta sesión.'}
if(!store.persistent())status.textContent='Modo invitado · almacenamiento local no disponible.';
function markNav(){for(const b of menuTools.children){const on=b.dataset.view===view;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
let gameOrigin='discover';
function show(name){
 if(name==='timerush'&&view!=='timerush')gameOrigin=SECTIONS.some(s=>s.id===view)?view:'discover';
 if(SECTIONS.some(s=>s.id===name)){
  const url=new URL(location.href);
  url.searchParams.set('view',name);
  history.replaceState(history.state,'',url);
 }
 if(view==='lingo')kept.delete('discover');
 if(active){kept.delete('courses');kept.delete('mine');kept.delete('discover')}
 courseReturn=null;if(FLOW_OF[name])visit(FLOW_OF[name]);
 view=name;active=null;closeMenu();try{if(SECTIONS.some(item=>item.id===name))sessionStorage.setItem('kelo.academy.view',name)}catch{}render();if(!wheelSync&&SECTIONS.some(item=>item.id===name))wheel.setActive(WHEEL_OF[name]||'discover',{animate:true,silent:true})}
let disposeCinema;
function clear(){
 delete box.dataset.studying;
 if(box.querySelector('.hm1-phrase.is-speaking'))stopCourseVoice('home');
 gmTok++;
 if(box.querySelector('.gm-course,.gm30-player')){gmUiMod?.leaveCourseAudio();kept.delete('courses');kept.delete('discover')}
 const keptNode=box.querySelector(':scope > .ac-keep');
 if(keptNode?.dataset.keep){keptNode.dataset.scroll=String(scroller.scrollTop);kept.set(keptNode.dataset.keep,keptNode);}
 disposeCinema?.();disposeCinema=null;scroller.classList.remove('knw-fill');box.replaceChildren();
}
function top(){scroller.scrollTo({top:0,behavior:'auto'})}
const KEEP=new Set(['discover','courses','library','mine','lingo','tiktok','timerush','wordrush']);
const kept=new Map();
function showKept(name){
 const node=kept.get(name);
 if(!node)return false;
 scroller.classList.toggle('knw-fill',name==='timerush'||name==='wordrush'||name==='lingo'||name==='tiktok');
 box.replaceChildren(node);
 scroller.scrollTop=Number(node.dataset.scroll)||0;
 return true;
}
function seal(name){
 if(!KEEP.has(name)||box.querySelector(':scope > .ac-keep')||!box.firstChild)return;
 const wrap=el('div',undefined,'ac-keep');
 wrap.dataset.keep=name;
 while(box.firstChild)wrap.append(box.firstChild);
 box.append(wrap);
 kept.set(name,wrap);
}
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
function block(title,sub,body){
 const s=el('section',undefined,'ac-block');
 const h=el('div',undefined,'ac-sec');
 h.append(el('h2',title,'ac-h2'));
 if(sub)h.append(el('p',sub,'ac-sec-sub'));
 s.append(h,body);return s;
}
function listRows(rows){
 const list=el('div',undefined,'ac-inset');list.setAttribute('role','list');
 for(const row of rows){row.setAttribute('role','listitem');list.append(row)}
 return list;
}
function infoRow(title,sub){
 const row=el('div',undefined,'ac-inset-row');
 const copy=el('span',undefined,'ac-inset-copy');
 copy.append(el('strong',title),el('span',sub));
 row.append(copy);return row;
}
function goRow(title,sub,onClick){
 const row=btn(undefined,onClick,'ac-inset-row');
 const copy=el('span',undefined,'ac-inset-copy');
 copy.append(el('strong',title),el('span',sub));
 row.append(copy,icon('next',16));return row;
}
function note(title,text,action){
 const card=el('div',undefined,'ac-empty');
 card.append(el('strong',title),el('p',text));
 if(action)card.append(action);return card;
}

function card(c){
 const done=courseProgress(store.get(),c);
 return courseCard({title:c.title,category:c.category,description:c.description,tone:toneForSeed(c.category),percent:coursePercent(done,c.lessons.length),done,total:c.lessons.length,
  meta:['Gratis · '+(c.language==='en'?'Inglés':'Español'),done+' de '+c.lessons.length+' lecciones dominadas',c.kind==='adapted'?'Lecturas adaptadas de Microsoft':'Contenido original KELO'],
  actionLabel:done?'Continuar':'Empezar',onAction:()=>openCourse(c)});
}
function cards(list){const grid=el('div',undefined,'grid');for(const c of list)grid.append(card(c));return grid}

function goCourse(c){if(c.id==='call'){clear();mountGame('call',c.href,'KELO Call');return}if(c.id==='ganar')return openGanarMas();if(c.view)return show(c.view);visit(c.id);location.href=c.href}
function discover(state){discoverScreen(box,{state,storage,goCourse,openGanarMas,onCourses:()=>show('courses'),onLibrary:()=>show('library'),onMine:()=>show('mycourses'),onTok:()=>show('tiktok'),onLingo:()=>show('lingo'),onWords:()=>show('wordrush')})}
/* «Mis cursos»: inscripciones del estudiante (my-courses.mjs). Añadir/quitar nunca borra progreso. */
const myEnrollments=()=>readEnrollments(storage);
function saveEnrollments(items){if(!writeEnrollments(storage,items))status.textContent='No se pudo guardar tu lista de cursos; seguirá disponible durante esta sesión.'}
function enrollCourse(id,source){const items=myEnrollments();if(!isEnrolled(items,id))saveEnrollments(enroll(items,id,{source}))}
function myCourses(state){myCoursesScreen(box,{storage,state,courses,openCourse,openGanarMas,onExplore:()=>show('discover'),onCourses:()=>show('courses')})}
/* «Inglés para Ganar Más»: la entrada cae directo en el curso (Tu ruta). La portada antigua se borró (orden 2026-12-14). */
function openGanarMas(){const meta=readCourseMeta(storage);kept.delete('discover');kept.delete('courses');if(meta.startedAt==null){writeCourseMeta(storage,{...meta,introSeen:true,startedAt:Date.now()});enrollCourse(PAID_COURSE.id,'free')}clear();view='discover';markNav();wheel.setActive('discover',{animate:true,silent:true});visit('ganar');const t=gmTok;gmUi().then(m=>{if(t!==gmTok)return;m.ganarMasScreen(box,{state:store.get(),storage,courses,openLesson,onBack:()=>show('discover'),onOpenDay:openGanarMasDay});top()})}
/* Un día de la ruta seria de 30 días (ganar-mas-player.mjs). El dispose del reproductor vive en disposeCinema:
 * clear() lo apaga (micrófono, temporizadores y reconocimiento) al salir, como con el cine. */
function openGanarMasDay(dayN,mode='day'){clear();box.dataset.studying='true';view='discover';markNav();wheel.setActive('discover',{animate:false,silent:true});
 /* Todos los días: primero la pantalla Paso 2 pro (muestra Día 2 aprobada 2026-12-15, extendida a 2–30); «Seguir la lección» entra al reproductor real. */
 visit('ganar');const t=gmTok;
 Promise.all([gmUi(),gmPlayer()]).then(([ui,pl])=>{if(t!==gmTok)return;
  if(['day','pairs','ear'].includes(mode)){disposeCinema=ui.ganarMasLessonPaso2(box,{day:dayN,entry:mode,storage,onExit:openGanarMas,onContinue:()=>{clear();disposeCinema=pl.mountDayPlayer(box,{day:dayN,storage,mode,onExit:openGanarMas,onDone:openGanarMas,onNext:(n)=>openGanarMasDay(n),onReview:(n)=>openGanarMasDay(n,'review')});top()}});top();return}
  disposeCinema=pl.mountDayPlayer(box,{day:dayN,storage,mode,onExit:openGanarMas,onDone:openGanarMas,onNext:(n)=>openGanarMasDay(n),onReview:(n)=>openGanarMasDay(n,'review')});top()})}

function mine(state,stats){
 const profile=el('div',undefined,'at-profile');
 box.append(profile);
 renderProfile(profile,state,stats);
}
function renderProfile(box,state,stats){
 box.append(el('h1','Mi aprendizaje','ac-title'),el('p','Tu progreso se guarda en este navegador.','ac-lead'));
 const due=stats.due.length+stats.phrasesDue.length;
 const level=el('section',undefined,'at-level');
 const text=el('div',undefined,'ac-continue-text');
 text.append(el('span','Nivel '+stats.level,'ac-eyebrow'),el('h3',stats.xp+' XP'),el('p',stats.passed+' lecciones dominadas · '+stats.completed+' rutas completas','ac-sub'));
 level.append(text,progressBar(levelProgress(stats),{label:'Progreso al siguiente nivel'}));
 box.append(level);
 const facts=listRows([
  infoRow('Academy',stats.academyXp+' XP'),
  infoRow('Entrenamiento',stats.learnXp+' XP'),
  infoRow('Lecciones',stats.passed+' dominadas'),
  infoRow('Rutas',stats.completed+' completas'),
 ]);
 facts.classList.add('at-facts');box.append(facts,btn('Mis cursos',()=>show('mycourses'),'at-btn'));
 const effects=btn(undefined,()=>{
   const enabled=effects.getAttribute('aria-checked')!=='true';
   try{storage.setItem('kelo-ganar-mas-cine-sound',enabled?'on':'off')}catch{}
   setEffects(enabled);
   paintEffects(enabled);
   if(enabled)menuSound('release');
 },'ap-effects');
 effects.setAttribute('role','switch');
 effects.setAttribute('aria-label','Efectos de sonido');
 function paintEffects(enabled){
   effects.setAttribute('aria-checked',String(enabled));
   effects.replaceChildren(icon('volume-2',20),el('span','Efectos de sonido'),el('strong',enabled?'Sí':'No'));
 }
 let enabled=true;
 try{enabled=storage.getItem('kelo-ganar-mas-cine-sound')!=='off'}catch{}
 paintEffects(enabled);
 box.append(effects);
 const practice=el('div');mountVisualPractice(practice,storage);
 box.append(block('Práctica','Una imagen. Tres palabras.',practice));
 if(due)box.append(block('Hoy',due+(due===1?' repaso pendiente':' repasos pendientes'),listRows([goRow('Abrir repaso','Frases y lecciones que tocan',()=>show('review'))])));
 const episodes=Object.values(state.episodes||{}).filter(e=>e&&typeof e==='object');
 if(episodes.length){
  const rows=episodes.sort((a,b)=>(b.lastAt||0)-(a.lastAt||0)).map(ep=>goRow(ep.title||'Episodio',(ep.passed?'Completado':'En curso')+(ep.bestGrade?' · Nota '+ep.bestGrade:'')+' · '+ep.phraseCount+' frases',()=>{location.href='./cinematic-english/'}));
  box.append(block('Serie',episodes.length+(episodes.length===1?' episodio':' episodios'),listRows(rows)));
 }
 const mineCourses=courses.filter(c=>c.lessons.some(l=>state.lessons[lessonKey(c,l)]||state.bookmarks[lessonKey(c,l)]||state.last===lessonKey(c,l)));
 if(mineCourses.length){
  const rows=mineCourses.map(c=>{
   const done=courseProgress(state,c);
   return goRow(c.title,done+' de '+c.lessons.length+' lecciones',()=>openCourse(c));
  });
  box.append(block('Rutas empezadas',mineCourses.length+(mineCourses.length===1?' ruta':' rutas'),listRows(rows)));
 }else if(!episodes.length)box.append(note('Nada empezado','Cuando abras un curso, aparecerá aquí.',btn('Ver cursos',()=>show('courses'),'primary')));
}

function review(state,stats){
 box.append(el('h1','Repaso','ac-title'),el('p','Lo que toca volver a ver.','ac-lead'));
 let pending=false;
 if(stats.phrasesDue.length){
  pending=true;
  const rows=stats.phrasesDue.map(p=>goRow(p.en,p.es,()=>openPhrase(p)));
  box.append(block('Frases',stats.phrasesDue.length+(stats.phrasesDue.length===1?' frase':' frases'),listRows(rows)));
 }
 if(stats.due.length){
  pending=true;
  const rows=[];
  for(const c of courses)for(const l of c.lessons)if(stats.due.includes(lessonKey(c,l)))rows.push(goRow(l.title,c.title,()=>openLesson(c,l)));
  box.append(block('Lecciones',rows.length+(rows.length===1?' lección':' lecciones'),listRows(rows)));
 }
 if(!pending)box.append(note('Nada pendiente','Cuando domines una lección, el repaso aparece aquí.'));
}

/* Active-recall card for one earned phrase. The meaning stays hidden until the learner asks for it. */
function openPhrase(p){
 clear();box.append(back('Repaso',()=>show('review')));
 const article=el('article',undefined,'reader');
 article.append(el('span','Frase','ac-eyebrow'),el('h1',p.en));
 const say=btn(undefined,()=>{unlockAudio(window);playSpeech(p.en,'en-US')},'primary');
 say.append(el('span','Oír'));article.append(say);
 const answer=el('div');answer.hidden=true;
 answer.append(el('p',p.es),el('p',p.pron||'Sin guía de pronunciación','muted'));
 const actions=el('div',undefined,'actions');actions.hidden=true;
 actions.append(btn('Otra vez',()=>ratePhrase(p.id,false)),btn('Ya la sé',()=>ratePhrase(p.id,true),'primary'));
 const reveal=btn('Ver significado',()=>{answer.hidden=false;reveal.hidden=true;actions.hidden=false},'ac-link');
 article.append(reveal,answer,actions);box.append(article);top();
}
function ratePhrase(id,known){
 const state=reviewPhrase(store.get(),id,known,Date.now());persist(state);
 paintMe(learningStats(state,courses));
 const next=duePhrases(state).find(p=>p.id!==id);
 if(next)openPhrase(next);else show('review');
}

function coursesView(state){
 coursesScreen(box,{courses,state,storage,openLesson,openGanarMas});
}
function library(){libraryScreen(box,{onOpen:openLibraryReader})}
function openLibraryReader(book){
 clear();view='library';markNav();wheel.setActive('courses',{animate:false,silent:true});
 scroller.classList.add('knw-fill');
 const wrap=el('div',undefined,'knw-reader');
 const back=btn(undefined,()=>show('library'),'back-btn');
 back.append(icon('previous',16),el('span','Biblioteca'));
 const frame=el('iframe',undefined,'knw-frame');
 frame.src='./biblioteca/?libro='+encodeURIComponent(book);frame.title='Biblioteca del Inglés Esencial';
 frame.onload=()=>{try{const bar=frame.contentDocument?.querySelector('nav');if(bar)bar.hidden=true}catch{/* la página sigue usable con su propia cabecera */}};
 wrap.append(back,frame);box.append(wrap);top();
}
function juegosView(){juegosScreen(box,{show,enterTimeRush})}
/* Entrada a Time Rush desde la pestaña Juegos, con modo elegido.
   Time Rush y Berserker son el MISMO juego: Berserker y el Coliseo viven
   detrás de su puerta real («Retar a un amigo») en la portada del juego.
   Sin tocar el interior del juego: cuando el iframe ya cargó (mismo origen),
   pulsamos esa puerta y, para Berserker, su tarjeta dentro del Coliseo.
   Si la puerta no aparece (versión cacheada, otro origen), el estudiante
   queda en la portada de Time Rush y puede tocarla a mano. */
let trModeTimer=0;
function enterTimeRush(modo='rush'){
 show('timerush');
 if(modo!=='berserker'&&modo!=='coliseo')return;
 const frame=games.get('timerush')?.querySelector('iframe');
 if(!frame)return;
 clearInterval(trModeTimer);
 let tries=0;
 trModeTimer=setInterval(()=>{
  tries++;
  if(view!=='timerush'||!box.contains(frame)||tries>30){clearInterval(trModeTimer);return}
  try{
   const doc=frame.contentDocument;if(!doc)return;
   const berserkCard=doc.querySelector('[data-act="berserker"]');
   if(berserkCard){clearInterval(trModeTimer);if(modo==='berserker')berserkCard.click();return}
   if(doc.querySelector('.pvp-overlay')){if(modo==='coliseo')clearInterval(trModeTimer);return}
   doc.querySelector('#portadaRetar')?.click();
  }catch{clearInterval(trModeTimer)}
 },350);
}
function timeRush(){mountGame('timerush',gameSrc('./time-rush/'),'TimeRush')}
function wordRush(){mountGame('wordrush',gameSrc('../word-rush/'),'WordRush',' is-word')}
function keloTok(){mountGame('tiktok',gameSrc('./tiktok/'),'KELO TikTok',' is-tiktok')}
const games=new Map();
let keloSwBuild='';
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{
 if(e.data?.type!=='KELO_READY'||!e.data.commit)return;
 keloSwBuild=e.data.commit;
 for(const wrap of games.values()){
  if(wrap.dataset.keloBuild===e.data.commit)continue;
  const frame=wrap.querySelector('iframe');
  if(!frame)continue;
  if(box.contains(wrap))wrap.dataset.keloStale='1';
  else{refreshGameFrame(frame,e.data.commit);wrap.dataset.keloBuild=e.data.commit}
 }
});
function mountGame(id,src,title,extra=''){
 scroller.classList.add('knw-fill');
 if(!games.has(id))preloadGame(id,src,title,extra);
 const wrap=games.get(id);
 if(wrap.dataset.keloStale){
  const frame=wrap.querySelector('iframe');
  refreshGameFrame(frame,keloSwBuild||KELO_BUILD);
  delete wrap.dataset.keloStale;
  wrap.dataset.keloBuild=keloSwBuild||document.querySelector('meta[name=kelo-build]')?.content||'';
 }
 box.append(wrap);
}
function preloadGame(id,src,title,extra=''){
 if(games.has(id))return;
 const wrap=el('div',undefined,'knw-game');
 wrap.dataset.keloBuild=document.querySelector('meta[name=kelo-build]')?.content||'';
 const veil=el('div','Abriendo…','knw-veil');
 const frame=el('iframe',undefined,'knw-frame'+extra);
 frame.src=src;frame.title=title;frame.allow='autoplay; camera; microphone; encrypted-media; picture-in-picture';
 if(id==='timerush')frame.addEventListener('kelo:timerush-back',event=>{
  if(event.target!==frame||view!=='timerush'||!box.contains(frame))return;
  event.preventDefault();
  show(gameOrigin);
 });
 frame.addEventListener('load',()=>{
  veil.classList.add('kelo-motion-fade-out');
  setTimeout(()=>{veil.hidden=true},130);
  // Fallback for an older cached game document without the early handler.
  if(id==='timerush')frame.contentDocument?.querySelector('.tr-back')?.addEventListener('click',event=>{
   event.preventDefault();
   if(view==='timerush'&&box.contains(frame))show(gameOrigin);
  });
 });
 wrap.append(veil,frame);
 games.set(id,wrap);
}
function openPractice(){
 const origin=view;
 clear();
 for(const name of ['discover','courses','mine'])kept.delete(name);
 disposeCinema=practice(box,storage,()=>show(origin));
 top();
}
function render(){
 const state=store.get(), stats=learningStats(state,courses);paintMe(stats);markNav();
 clear();
 if(['lingo','tutor','media'].includes(view))box.dataset.studying='true';
 if(KEEP.has(view)&&showKept(view))return;
 if(view==='lingo'){scroller.classList.add('knw-fill');lingoScreen(box,storage);}
 else if(view==='tiktok')keloTok();
 else if(view==='discover')discover(state);
 else if(view==='juegos')juegosView();
 else if(view==='mycourses')myCourses(state);
 else if(view==='courses')coursesView(state);
 else if(view==='library')library();
 else if(view==='timerush')timeRush();
 else if(view==='wordrush')wordRush();
 else if(view==='meet')mountGame('meet','../meet.html','Videollamada');
 else if(view==='mine')mine(state,stats);
 else if(view==='achievements')achievementScreen(box,state,courses);
 else if(view==='author')authorScreen(box,storage);
 else if(view==='media')mediaScreen(box,storage);
 else if(view==='tutor')tutorScreen(box,courses,state,undefined,undefined,{onStartLesson:plan=>openGanarMasDay(plan.firstLesson.day),onOpenTutor:()=>show('tutor')});
 else review(state,stats);
 if(['discover','courses','juegos','mycourses','mine'].includes(view)){
  missionEntry(box,view,storage,initial=>{
   const origin=view;
   clear();
   for(const name of ['discover','mine','courses'])kept.delete(name);
   disposeCinema=mountMissions(box,{storage,initial,exit:()=>show(origin)});
  });
  if(view==='discover'&&autoCallReason(storage)==='welcome'){
   const welcome=btn('Armar mi plan con Kelffren',()=>openKelffrenCall({
    reason:'welcome',onStartLesson:plan=>openGanarMasDay(plan.firstLesson.day),onOpenTutor:()=>show('tutor')
   }),'at-btn');
   box.querySelector('.km-entry')?.after(welcome);
  }
  practiceEntry(box,view,storage,()=>{
   openPractice();
  });
 }
 top();
 seal(view);
}

function back(label,fn){const b=btn(undefined,fn,'back-btn');b.append(icon('previous',16),el('span',label));return b}
let courseReturn;
function captureList(){
 const node=box.querySelector(':scope > .ac-keep,.mc-page');
 if(!node)return;
 const buttons=[...node.querySelectorAll('button')];
 courseReturn={view,scroll:scroller.scrollTop,index:buttons.indexOf(document.activeElement)};
}
function returnToList(){
 const origin=courseReturn??{view,scroll:0,index:-1};
 kept.delete(origin.view);
 show(origin.view);
 scroller.scrollTop=origin.scroll;
 box.querySelectorAll('button')[origin.index]?.focus({preventScroll:true});
}
function openCourse(c){
 captureList();
 clear();const state=store.get(),done=courseProgress(state,c),total=c.lessons.length;
 box.append(back(SECTIONS.find(s=>s.id===view)?.label||'Cursos',returnToList));
 box.append(el('h1',c.title,'ac-title'),el('p',c.description,'ac-lead'));
 const bar=el('section',undefined,'ac-continue is-compact');
 const text=el('div',undefined,'ac-continue-text');
 text.append(el('span',c.category||'Ruta','ac-eyebrow'),el('h3',done+' de '+total),el('p',c.kind==='adapted'?'Lecturas adaptadas. No es un título de Microsoft.':'Ruta de KELO. No es un certificado.','ac-sub'));
 bar.append(text,progressBar(coursePercent(done,total),{label:'Progreso de la ruta'}));
 const actions=el('div',undefined,'actions');
 actions.append(btn('Continuar',()=>openLesson(c,resumeLesson(c,store.get())),'primary'),btn('Examen',()=>practiceScreen(box,c,store,persist,()=>openCourse(c)),'ac-link'));
 box.append(bar,actions);
 const mineActions=el('div',undefined,'actions');
 const enrolled=isEnrolled(myEnrollments(),c.id);
 const mineBtn=btn(enrolled?'En Mis cursos · Quitar':'Añadir gratis a Mis cursos',()=>{saveEnrollments(enrolled?unenroll(myEnrollments(),c.id):enroll(myEnrollments(),c.id,{source:'free'}));openCourse(c)},enrolled?'ac-link':'primary');
 mineActions.append(mineBtn);if(enrolled)mineActions.append(btn('Ir a Mis cursos',()=>show('mycourses'),'ac-link'));
 box.append(mineActions);
 const rows=c.lessons.map((l,i)=>{
  const mastered=!!state.lessons[lessonKey(c,l)]?.mastered;
  return goRow(l.title,mastered?'Dominada':'Lección '+(i+1),()=>openLesson(c,l));
 });
 box.append(block('Lecciones',done+' de '+total,listRows(rows)));
 top();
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
 captureList();
 enrollCourse(c.id,'started');
 clear();box.dataset.studying="true";const k=lessonKey(c,l);persist({...store.get(),last:k});active=k;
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

/* Primera pintura al momento, con el material de este archivo. El catálogo grande llega después y solo refresca la pantalla de cursos. */
courses=validateCatalog(original);
if(requestedView==='call')mountGame('call','./conversation/?from=academy','KELO Call');
else if(requestedView==='practica'){view='discover';markNav();wheel.setActive('discover',{animate:false,silent:true});openPractice()}
else if(requestedView==='ganar-mas')openGanarMas();
else render();
lockTabs(false);
/* Llamada de Kelffren (Rozum): automatica max. 1/dia, solo si no hay plan de hoy y el ajuste lo permite. */
try{maybeAutoCall({canOpen:()=>autoCallReason(storage)==='return'&&view==='discover'&&!!box.querySelector('.hm1')&&!box.dataset.studying,onStartLesson:plan=>openGanarMasDay(plan.firstLesson.day),onOpenTutor:()=>show('tutor')})}catch{/* sin almacenamiento: no se llama */}
const warm=()=>{preloadGame('timerush',gameSrc('./time-rush/'),'TimeRush','');preloadGame('wordrush',gameSrc('../word-rush/'),'WordRush',' is-word');preloadGame('tiktok',gameSrc('./tiktok/'),'KELO TikTok',' is-tiktok')};
if(typeof requestIdleCallback==='function')requestIdleCallback(warm,{timeout:700});
else setTimeout(warm,300);
(async()=>{
 try{
  const response=await fetch('./imported.json');
  if(!response.ok)throw Error('No se pudo cargar material externo');
  courses=validateCatalog([...original,...await response.json()]);
  for(const id of ['discover','mycourses','courses','library','mine'])kept.delete(id);
  const showing=box.querySelector(':scope > .ac-keep');
  if(showing&&['discover','mycourses','courses','library','mine'].includes(showing.dataset.keep)){delete showing.dataset.keep;render()}
 }catch{
  status.textContent=[status.textContent,'Material externo temporalmente no disponible.'].filter(Boolean).join(' · ');
 }
})();
