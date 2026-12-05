// Adapted from Euron Open LMS domain/quiz.ts and progress.ts (MIT; see LICENSE-EURON.txt).
// Headless LMS derives progress from lesson statuses; no server or framework dependency.
const bounded=(n,min,max)=>Math.max(min,Math.min(max,n));
const dayMs=86400000;
export function shuffle(items,random=Math.random){
 const a=items.slice();
 for(let i=a.length-1;i>0;i--){const r=random();if(!Number.isFinite(r)||r<0||r>=1)throw Error('Aleatoriedad inválida');const j=Math.floor(r*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
export function buildPractice(course,random=Math.random){
 if(!course?.lessons?.length||course.lessons.length>100)throw Error('Ruta inválida');
 // Option identities remain stable even when their presentation order changes.
 return shuffle(course.lessons,random).map(l=>({id:l.id,title:l.title,prompt:l.quiz.question,points:1,options:shuffle(l.quiz.options.map((text,i)=>({id:String(i),text,correct:i===l.quiz.correct})),random),explanation:l.quiz.explanation}));
}
export function gradePractice(snapshot,answers,passPercent=80){
 if(!Array.isArray(snapshot)||!snapshot.length||snapshot.length>100||!Number.isFinite(passPercent)||passPercent<0||passPercent>100||!answers||typeof answers!=='object')throw Error('Evaluación inválida');
 const seen=new Set();
 const perQuestion=snapshot.map(q=>{
   if(!q.id||seen.has(q.id)||!Array.isArray(q.options)||q.options.filter(o=>o.correct).length!==1||!Number.isFinite(q.points)||q.points<=0)throw Error('Pregunta inválida');
   seen.add(q.id);
   const selected=Object.hasOwn(answers,q.id)?answers[q.id]:null;
   const correct=typeof selected==='string'&&q.options.some(o=>o.id===selected&&o.correct);
   return {id:q.id,correct,earnedPoints:correct?q.points:0,explanation:q.explanation};
 });
 const maxPoints=snapshot.reduce((n,q)=>n+q.points,0),scorePoints=perQuestion.reduce((n,q)=>n+q.earnedPoints,0);
 const percent=Math.floor(scorePoints*100/maxPoints);
 return {scorePoints,maxPoints,percent,passed:percent>=passPercent,perQuestion};
}
export function coursePercent(done,total){return total>0?bounded(Math.floor(done*100/total),0,100):0}
export function calendarDay(now=Date.now()){
 const d=new Date(now);if(!Number.isFinite(+d))throw Error('Fecha inválida');
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function activityStreak(days,today){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(today))throw Error('Fecha inválida');
 const d=new Date(today+'T00:00:00Z');if(!Number.isFinite(+d))throw Error('Fecha inválida');
 const set=new Set(Array.isArray(days)?days:[]),iso=()=>d.toISOString().slice(0,10);
 if(!set.has(iso()))d.setUTCDate(d.getUTCDate()-1);
 let count=0;while(set.has(iso())&&count<3660){count++;d.setUTCDate(d.getUTCDate()-1)}return count;
}
export function recordDay(state,now){const days=Array.isArray(state.activityDays)?state.activityDays:[];return [...new Set([...days,calendarDay(now)])].sort().slice(-3660)}
export function resumeLesson(course,state){
 const last=course.lessons.find(l=>state.last===course.id+'/'+l.id);
 return last && !state.lessons[course.id+'/'+last.id]?.mastered?last:course.lessons.find(l=>!state.lessons[course.id+'/'+l.id]?.mastered)||last||course.lessons[0];
}
export function recordPractice(state,course,result,now=Date.now()){
 const previous=state.practice?.[course.id]||{};
 return {...state,activityDays:recordDay(state,now),practice:{...state.practice,[course.id]:{lastPercent:result.percent,bestPercent:Math.max(previous.bestPercent||0,result.percent),attempts:(previous.attempts||0)+1,lastAt:now,passed:!!previous.passed||result.passed}}};
}
export function achievements(state,courses,now=Date.now()){
 const mastered=courses.reduce((n,c)=>n+c.lessons.filter(l=>state.lessons[c.id+'/'+l.id]?.mastered).length,0);
 const completed=courses.filter(c=>c.lessons.every(l=>state.lessons[c.id+'/'+l.id]?.mastered));
 const streak=activityStreak(state.activityDays,calendarDay(now));
 return {streak,mastered,completed:completed.map(c=>({id:c.id,title:c.title,examPassed:!!state.practice?.[c.id]?.passed})),badges:[{id:'first',title:'Primer paso',earned:mastered>=1},{id:'five',title:'Aprendiz constante',earned:mastered>=5},{id:'route',title:'Ruta completada',earned:completed.length>0},{id:'streak',title:'Tres días seguidos',earned:streak>=3},{id:'exam',title:'Examen aprobado',earned:courses.some(c=>state.practice?.[c.id]?.passed)}]};
}
// Self-reflection criteria inspired by Paper LMS rubric_service.go; no official grade.
export function scoreRubric(criteria,ratings){
 if(!Array.isArray(criteria)||!criteria.length||criteria.length>30||!ratings||typeof ratings!=='object')throw Error('Rúbrica inválida');
 const seen=new Set();
 let score=0,max=0;const items=criteria.map(c=>{
  if(!c.id||seen.has(c.id)||!Number.isInteger(c.max)||c.max<1||c.max>100)throw Error('Criterio inválido');seen.add(c.id);
  const points=Object.hasOwn(ratings,c.id)?ratings[c.id]:null;
  if(!Number.isInteger(points)||points<0||points>c.max)throw Error('Puntuación inválida');
  score+=points;max+=c.max;return {id:c.id,points,max:c.max};
 });return {score,max,percent:coursePercent(score,max),items};
}
