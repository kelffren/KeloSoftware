// Pure model behind the «Explorar» screen (mockup t55u): category chips, course art, filtering/sorting and the
// «Continúa aprendiendo» card. No DOM, no storage: everything here is derived from the real catalog and real progress.
import {lessonKey,courseProgress,searchCourses} from './engine.mjs';

/** Chip groups shown in the mockup order. A catalog category not listed here gets its own chip. */
export const GROUPS = Object.freeze([
  ['Idiomas', ['Inglés','Idiomas','Español','Francés','Portugués','Alemán']],
  ['Ventas', ['Ventas','Marketing']],
  ['Tecnología', ['Tecnología','Programación','Inteligencia artificial','Datos']],
  ['Negocios', ['Economía','Finanzas','Negocios','Emprendimiento']],
]);
const fold = s => String(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
export function groupOf(category){
  for (const [name,members] of GROUPS) if (members.some(m=>fold(m)===fold(category))) return name;
  return String(category||'Otros');
}
/** Chips that have at least one real course, in mockup order, then any extra categories. */
export function chipsFor(courses){
  const present=new Set(courses.map(c=>groupOf(c.category)));
  const fixed=GROUPS.map(([g])=>g).filter(g=>present.has(g));
  const extra=[...present].filter(g=>!fixed.includes(g)).sort((a,b)=>a.localeCompare(b,'es'));
  return ['Todos',...fixed,...extra];
}
const ART_BY_CATEGORY = {'ventas':'megaphone','marketing':'marketing','economia':'economy','ingles':'headset','programacion':'code','tecnologia':'data','inteligencia artificial':'robot'};
const ART_BY_GROUP = {Idiomas:'headset',Ventas:'megaphone',Tecnología:'code',Negocios:'economy'};
/** Which 3D illustration (packages/kelo-assets art) represents a course. */
export function artFor(course){return ART_BY_CATEGORY[fold(course?.category)]||ART_BY_GROUP[groupOf(course?.category)]||'data'}
/** Card colours per illustration (top half of the course card), tuned to the mockup. */
export const ART_TONES = Object.freeze({
  megaphone:['#ffb07a','#f0834a'], robot:['#9bb8ff','#6488ee'], headset:['#a68cf5','#6c4bd0'], marketing:['#ffa9c4','#ea6d98'],
  economy:['#8fe3c9','#3fb894'], code:['#ffd27a','#f2a93b'], data:['#b4b4ff','#7b7cef'],
});
export const lessonsLabel = n => n===1?'1 lección':n+' lecciones';

const started=(state,c)=>c.lessons.some(l=>{const k=lessonKey(c,l);return state.lessons[k]||state.bookmarks?.[k]||state.last===k});
/** Search (accent-insensitive, engine) + chip group + sort + «solo en progreso». */
export function filterCourses(courses,{query='',group='Todos',sort='recommended',onlyStarted=false,state}={}){
  const ids=new Set(searchCourses(courses,{query,limit:50}).items.map(i=>i.id));
  let list=courses.filter(c=>ids.has(c.id)&&(group==='Todos'||groupOf(c.category)===group)&&(!onlyStarted||(state&&started(state,c))));
  if(sort==='az')list=[...list].sort((a,b)=>a.title.localeCompare(b.title,'es'));
  else if(sort==='short')list=[...list].sort((a,b)=>a.lessons.length-b.lessons.length||a.title.localeCompare(b.title,'es'));
  return list;
}
export {started as courseStarted};

/** Academy course percent for the card: mastered lessons, plus half a lesson for the one opened and not yet mastered. */
export function continuePercent(state,course,lesson){
  const total=course.lessons.length;if(!total)return 0;
  const done=courseProgress(state,course), inProgress=lesson&&!state.lessons[lessonKey(course,lesson)]?.mastered?0.5:0;
  return Math.max(0,Math.min(100,Math.round((done+inProgress)*100/total)));
}
/** The user's real latest Academy lesson, or null. */
export function academyContinue(state,courses){
  if(!state?.last)return null;
  const [ci,li]=String(state.last).split('/');const course=courses.find(c=>c.id===ci),lesson=course?.lessons.find(l=>l.id===li);
  if(!lesson)return null;
  return {source:'academy',course,lesson,label:String(course.category).toUpperCase(),title:course.title,subtitle:lesson.title,percent:continuePercent(state,course,lesson),art:artFor(course)};
}
/** The user's real KeloLingo position (site/lingo state), or null if nothing has been practised yet. */
export function lingoContinue(state,course,{lessonStates}){
  if(!state?.lessonsDone||!state.exerciseDone)return null;
  const path=lessonStates(course,state);
  const practiced=lesson=>lesson.exercises.filter(e=>state.exerciseDone[e.id]).length;
  if(!path.some(({lesson,state})=>state==='done'||practiced(lesson)))return null;
  const current=path.find(step=>step.state==='current');
  const lesson=(current||path.at(-1)).lesson;
  const percent=current?Math.round(100*practiced(lesson)/lesson.exercises.length):100;
  return {source:'lingo',course,lesson,label:'KELOLINGO',title:course.title,subtitle:lesson.title,percent,art:'headset'};
}
