import {recordDay} from './learning-tools.mjs';
// Shared pure domain logic; the UI and the Evergreen capability adapters use the same functions.
export const emptyProgress = () => ({ version: 1, lessons: {}, notes: {}, bookmarks: {}, last: null, activityDays: [], practice: {}, reflections: {} });
const idPattern = /^[a-z0-9-]{1,80}$/;
const own = (o,k) => Object.hasOwn(o,k);
export const lessonKey = (course, lesson) => course.id + '/' + lesson.id;
export function validateCatalog(courses) {
  const ids = new Set();
  if (!Array.isArray(courses)) throw Error('Catálogo inválido');
  for (const course of courses) {
    if (!idPattern.test(course.id) || ids.has(course.id) || !course.title || course.access !== 'free' || !Array.isArray(course.lessons) || !course.lessons.length) throw Error('Curso inválido');
    ids.add(course.id);
    const seen = new Set();
    for (const l of course.lessons) {
      if (!idPattern.test(l.id) || seen.has(l.id) || !l.title || typeof l.body !== 'string' || l.body.length < 80 || !Number.isFinite(l.minutes) || l.minutes <= 0) throw Error('Lección inválida');
      seen.add(l.id);
      const q = l.quiz;
      if (!q || !q.question || !Array.isArray(q.options) || q.options.length < 2 || !q.options.every(x=>typeof x==='string') || !Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length || !q.explanation) throw Error('Evaluación inválida');
      if (course.kind === 'adapted' && (!l.source || l.source.license !== 'MIT' || !l.source.licenseNotice?.includes('Permission is hereby granted') || !/^([a-f0-9]{40})$/.test(l.source.blob) || !l.source.reviewed || !l.source.author || !l.source.repository || !l.source.path || !l.source.adaptation)) throw Error('Fuente no autorizada');
      if (!['original','adapted'].includes(course.kind)) throw Error('Procedencia inválida');
    }
  }
  return courses;
}
export function searchCourses(courses, {query='', category='', offset=0, limit=12} = {}) {
  const normalize = s => s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const terms=normalize(String(query)).trim().split(/\s+/).filter(Boolean);
  const found=courses.filter(c=>(!category || c.category===category) && terms.every(t=>normalize(c.title+' '+c.description+' '+c.category).includes(t)));
  const start=Math.max(0,Math.floor(Number(offset)||0)), count=Math.min(50,Math.max(1,Math.floor(Number(limit)||12)));
  return {total:found.length,items:found.slice(start,start+count).map(({lessons,...c})=>({...c,lessonCount:lessons.length,minutes:lessons.reduce((n,l)=>n+l.minutes,0)}))};
}
export function assess(lesson, selection) {
  if (!Number.isInteger(selection) || selection < 0 || selection >= lesson.quiz.options.length) throw Error('Respuesta inválida');
  return {passed:selection===lesson.quiz.correct, explanation:lesson.quiz.explanation};
}
export function recordAnswer(state, course, lesson, selection, now=Date.now()) {
  if (!course.lessons.some(l=>l.id===lesson.id)) throw Error('Lección fuera del curso');
  const result=assess(lesson,selection), key=lessonKey(course,lesson), old=own(state.lessons,key)?state.lessons[key]:null;
  const mastered=!!old?.mastered || result.passed;
  const streak=result.passed?Math.min(8,(old?.streak||0)+1):0;
  const due=now+(result.passed?Math.min(30,2**(streak-1)):1)*86400000;
  return {result,state:{...state,activityDays:recordDay(state,now),last:key,lessons:{...state.lessons,[key]:{mastered,streak,due,attempts:(old?.attempts||0)+1,lastAt:now}}}};
}
export function courseProgress(state,course) {
  return course.lessons.filter(l=>state.lessons[lessonKey(course,l)]?.mastered).length;
}
export function learningStats(state,courses,now=Date.now()){
  const keys=courses.flatMap(c=>c.lessons.map(l=>lessonKey(c,l)));
  const passed=keys.filter(k=>state.lessons[k]?.mastered).length;
  const due=keys.filter(k=>state.lessons[k]?.due<=now);
  return {passed,xp:passed*10,level:1+Math.floor(passed/5),due,completed:courses.filter(c=>courseProgress(state,c)===c.lessons.length).length};
}
export function createStore(storage,key='kelo-academy-guest-v1'){
  let state=emptyProgress(), persistent=true;
  try{
    const raw=storage.getItem(key);
    if(raw){
      const x=JSON.parse(raw);
      if(x.version===1 && x.lessons && x.notes && x.bookmarks && [x.lessons,x.notes,x.bookmarks].every(v=>v!==null && typeof v==='object' && !Array.isArray(v)) && (x.last===null || typeof x.last==='string')) state={...emptyProgress(),...x};
      else persistent=false;
    }
  }catch{persistent=false}
  return {get:()=>state,save(next){state=next;try{storage.setItem(key,JSON.stringify(state));persistent=true}catch{persistent=false}return persistent},persistent:()=>persistent};
}
