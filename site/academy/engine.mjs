import {recordDay} from './learning-tools.mjs';
// Shared pure domain logic; the UI and the Evergreen capability adapters use the same functions.
// `phrases` and `episodes` belong to the KELO Cinematic English series but live in the same guest
// state so XP, activity days and spaced review stay in one place. Older saved states simply get
// empty objects through the spread in createStore.
export const emptyProgress = () => ({ version: 1, lessons: {}, notes: {}, bookmarks: {}, last: null, activityDays: [], practice: {}, reflections: {}, phrases: {}, episodes: {} });
const idPattern = /^[a-z0-9-]{1,80}$/;
const own = (o,k) => Object.hasOwn(o,k);
const plain = v => v!==null && typeof v==='object' && !Array.isArray(v);
const text = v => typeof v==='string' && !!v.trim();
const dayMs = 86400000;
/** XP granted once per approved cinematic episode; retries never duplicate it. */
export const EPISODE_XP = 10;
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
/** XP of the interactive trainer (site/academy/learn): best run of each lesson + smart-review sessions. Never double counted. */
export function learnXp(state){const l=state.learn;if(!l||typeof l!=='object')return 0;return Object.values(l.lessons||{}).reduce((n,r)=>n+(Number.isFinite(r?.bestXp)?r.bestXp:0),0)+(Number.isFinite(l.reviewXp)?l.reviewXp:0)}
/** XP of Academy lessons (10 each, once) and of passed cinematic episodes. */
export function academyXp(state,courses){const keys=courses.flatMap(c=>c.lessons.map(l=>lessonKey(c,l)));const passed=keys.filter(k=>state.lessons[k]?.mastered).length;const episodes=Object.values(state.episodes||{}).filter(e=>e&&typeof e==='object');return passed*10+episodes.reduce((n,e)=>n+(Number.isFinite(e.xpAwarded)?e.xpAwarded:0),0)}
export function learningStats(state,courses,now=Date.now()){
  const keys=courses.flatMap(c=>c.lessons.map(l=>lessonKey(c,l)));
  const passed=keys.filter(k=>state.lessons[k]?.mastered).length;
  const due=keys.filter(k=>state.lessons[k]?.due<=now);
  const phrasesDue=duePhrases(state,now);
  const episodes=Object.values(state.episodes||{}).filter(e=>e&&typeof e==='object');
  const episodeXp=episodes.reduce((n,e)=>n+(Number.isFinite(e.xpAwarded)?e.xpAwarded:0),0);
  const xp=passed*10+episodeXp+learnXp(state); // ONE counter: Academy + cinematic episodes + interactive trainer
  return {passed,xp,academyXp:passed*10+episodeXp,learnXp:learnXp(state),level:1+Math.floor(xp/50),due,phrasesDue,episodesPassed:episodes.filter(e=>e.passed).length,completed:courses.filter(c=>courseProgress(state,c)===c.lessons.length).length};
}

/** Stable identity for an earned phrase inside one episode: retries update it instead of duplicating it. */
export function phraseId(episodeId,en){
  if(!idPattern.test(String(episodeId||''))||!text(en))throw Error('Frase inválida');
  return episodeId+'#'+en.trim().toLowerCase();
}

/**
 * Records one finished cinematic episode. Pure function: the caller persists the returned state.
 * - Episode XP is granted once, only when `passed` is true; retries keep the best grade/meter.
 * - Earned phrases enter the existing spaced-review state due one day later (same first interval
 *   as a mastered lesson). Re-earning them updates text/pronunciation without resetting the schedule.
 */
export function recordEpisode(state,episode,result,now=Date.now()){
  if(!plain(episode)||!idPattern.test(episode.id)||!text(episode.title))throw Error('Episodio inválido');
  if(!plain(result)||typeof result.passed!=='boolean')throw Error('Resultado inválido');
  const old=state.episodes?.[episode.id]||null;
  const firstPass=result.passed&&!old?.passed;
  const grades=['C','B','A','S'];
  const rank=g=>grades.indexOf(text(g)?g.trim().toUpperCase():'');
  const grade=text(result.grade)?result.grade.trim().toUpperCase():null;
  const bestGrade=rank(grade)>rank(old?.bestGrade)?grade:(old?.bestGrade||null);
  const meter=Number.isFinite(result.meter)?Math.max(0,Math.min(100,result.meter)):null;
  const accuracy=Number.isFinite(result.accuracy)?Math.max(0,Math.min(100,result.accuracy)):null;

  const nextPhrases={...(state.phrases||{})};
  let phrasesAdded=0;
  for(const phrase of Array.isArray(result.phrases)?result.phrases:[]){
    if(!plain(phrase)||!text(phrase.en)||!text(phrase.es))throw Error('Frase inválida');
    const id=phraseId(episode.id,phrase.en), previous=nextPhrases[id];
    if(!previous)phrasesAdded++;
    nextPhrases[id]={
      ...previous,id,episode:episode.id,episodeTitle:episode.title,
      en:phrase.en.trim(),es:phrase.es.trim(),pron:text(phrase.pron)?phrase.pron.trim():'',
      streak:previous?.streak||0,
      due:Number.isFinite(previous?.due)?previous.due:now+dayMs,
      attempts:previous?.attempts||0,
      lastAt:previous?.lastAt||null,
      earnedAt:previous?.earnedAt||now,
    };
  }

  const next={
    ...state,
    activityDays:recordDay(state,now),
    phrases:nextPhrases,
    episodes:{
      ...(state.episodes||{}),
      [episode.id]:{
        id:episode.id,
        season:Number.isInteger(episode.season)?episode.season:1,
        number:Number.isInteger(episode.number)?episode.number:1,
        title:episode.title.trim(),
        lesson:text(episode.lesson)?episode.lesson.trim():'',
        attempts:(old?.attempts||0)+1,
        passed:!!old?.passed||result.passed,
        bestMeter:Math.max(old?.bestMeter||0,meter??0),
        bestGrade,
        lastGrade:grade,
        lastMeter:meter,
        lastAccuracy:accuracy,
        xpAwarded:(old?.xpAwarded||0)+(firstPass?EPISODE_XP:0),
        lastAt:now,
        phraseCount:Object.values(nextPhrases).filter(p=>p?.episode===episode.id).length,
      },
    },
  };
  return {state:next,firstPass,xpAward:firstPass?EPISODE_XP:0,phrasesAdded,episode:next.episodes[episode.id]};
}

/** Schedules a phrase with the same 1/2/4/8…30-day progression used by lessons. */
export function reviewPhrase(state,id,known,now=Date.now()){
  const phrase=state.phrases?.[id];
  if(!phrase)throw Error('Frase desconocida');
  const streak=known?Math.min(8,(phrase.streak||0)+1):0;
  const due=now+(known?Math.min(30,2**(streak-1)):1)*dayMs;
  return {
    ...state,
    activityDays:recordDay(state,now),
    phrases:{...state.phrases,[id]:{...phrase,streak,due,attempts:(phrase.attempts||0)+1,lastAt:now}},
  };
}

/** Phrases whose review date has arrived, oldest first. */
export function duePhrases(state,now=Date.now()){
  return Object.entries(state.phrases||{})
    .filter(([,p])=>plain(p)&&Number.isFinite(p.due)&&p.due<=now)
    .map(([id,p])=>({...p,id}))
    .sort((a,b)=>a.due-b.due);
}
export function createStore(storage,key='kelo-academy-guest-v1'){
  let state=emptyProgress(), persistent=true;
  try{
    const raw=storage.getItem(key);
    if(raw){
      const x=JSON.parse(raw);
      if(x.version===1 && x.lessons && x.notes && x.bookmarks && [x.lessons,x.notes,x.bookmarks].every(plain) && (x.last===null || typeof x.last==='string')) state={...emptyProgress(),...x,phrases:plain(x.phrases)?x.phrases:{},episodes:plain(x.episodes)?x.episodes:{},activityDays:Array.isArray(x.activityDays)?x.activityDays:[],practice:plain(x.practice)?x.practice:{},reflections:plain(x.reflections)?x.reflections:{}};
      else persistent=false;
    }
  }catch{persistent=false}
  return {get:()=>state,save(next){state=next;try{storage.setItem(key,JSON.stringify(state));persistent=true}catch{persistent=false}return persistent},persistent:()=>persistent};
}
