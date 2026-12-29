import {sfx as cue,stopCourseVoice,setEffects} from './ganar-mas-audio.mjs?v=habito-1';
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
const gmUi=()=>gmUiMod?Promise.resolve(gmUiMod):import('./ganar-mas-ui.mjs?v=significado-1').then(m=>gmUiMod=m);
const gmPlayer=()=>gmPlayerMod?Promise.resolve(gmPlayerMod):import('./ganar-mas-player.mjs?v=significado-1').then(m=>gmPlayerMod=m);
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