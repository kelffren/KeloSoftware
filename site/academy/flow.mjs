/* KELO Academy · flujo entre cursos. Un solo registro de lo que hay en la academia, de dónde se entra,
 * dónde sigue el alumno y qué toca después. Sin dependencias, solo lectura del progreso que ya guardan los
 * cursos (nunca escribe en sus claves). Lo usan app.mjs (inicio) y shell.mjs (barra de las páginas sueltas). */
export const FLOW_KEY='kelo.academy.flow.v1';

/* Orden sugerido: la clase guía, luego voz, vocabulario, examen y ocio. href va relativo a site/academy/. */
export const COURSES=Object.freeze([
  {id:'ganar',title:'Inglés para Ganar Más',sub:'Tu clase de 30 días',href:'./index.html?view=ganar-mas',ico:'book'},
  {id:'call',title:'KELO Call',sub:'Practica una llamada real',href:'./conversation/?from=academy',ico:'mic'},
  {id:'lingo',title:'KeloLingo',sub:'Repaso oral, paso a paso',href:'./index.html?view=lingo',view:'lingo',ico:'mic'},
  {id:'wordrush',title:'Word Rush',sub:'721 palabras de Nueva York',href:'./index.html?view=wordrush',view:'wordrush',ico:'list'},
  {id:'ciudadania',title:'Ciudadanía',sub:'128 preguntas, una cada vez',href:'./ciudadania/',ico:'book'},
  {id:'tiktok',title:'KeloTok',sub:'Frases en video',href:'./index.html?view=tiktok',view:'tiktok',ico:'play'},
  {id:'cinematic',title:'Cinematic English',sub:'Inglés viviendo la historia',href:'./cinematic-english/',ico:'play'},
  {id:'biblioteca',title:'Biblioteca',sub:'Libros, guías y escucha',href:'./index.html?view=library',view:'library',ico:'books'},
  {id:'timerush',title:'Time Rush',sub:'Juego de decisiones en inglés',href:'./index.html?view=timerush',view:'timerush',ico:'spark'},
]);
export const courseById=id=>COURSES.find(c=>c.id===id)||null;

const json=(storage,key,fallback)=>{try{const v=JSON.parse(storage.getItem(key)||'null');return v==null?fallback:v}catch{return fallback}};
const count=v=>Array.isArray(v)?v.length:v&&typeof v==='object'?Object.keys(v).length:0;
const plural=(n,one,many)=>n+' '+(n===1?one:many);

/* Lectores de progreso: solo leen. Devuelven {started, percent|null, detail}. */
const READERS={
  ganar:(s,o)=>{const m=json(s,'kelo-ganar-mas-v1',{}),p=o?.ganar?.percent;const started=Number.isFinite(m?.startedAt)||p>0;
    return {started,percent:Number.isFinite(p)?p:null,detail:Number.isFinite(p)&&started?p+' % de la clase':started?'En curso':''}},
  lingo:s=>{const st=json(s,'kelolingo-v3',{}),n=count(st?.lessonsDone);return {started:n>0||st?.xp>0,percent:null,detail:n?plural(n,'lección hecha','lecciones hechas'):''}},
  wordrush:s=>{const n=count(json(s,'kelo-word-rush',{})?.done);return {started:n>0,percent:Math.min(100,Math.round(n*100/721)),detail:n?n+' de 721 palabras':''}},
  ciudadania:s=>{const n=count(json(s,'kelo-citizenship-pages-v1',{})?.cards);return {started:n>0,percent:Math.min(100,Math.round(n*100/128)),detail:n?plural(n,'pregunta practicada','preguntas practicadas'):''}},
  call:s=>{const n=count(json(s,'kelo-conversation-lab-v1',[]));return {started:n>0,percent:null,detail:n?plural(n,'llamada','llamadas'):''}},
  tiktok:s=>{const n=count(json(s,'kelo.tok.seen',{}));return {started:n>0,percent:null,detail:n?plural(n,'clase vista','clases vistas'):''}},
};
export function readFlow(storage){const f=json(storage,FLOW_KEY,{});return {last:courseById(f?.last)?f.last:null,seen:f&&typeof f.seen==='object'&&f.seen?f.seen:{}}}
export function markVisit(storage,id,now=Date.now()){
  if(!courseById(id))return false;
  const f=readFlow(storage);f.last=id;f.seen={...f.seen,[id]:now};
  try{storage.setItem(FLOW_KEY,JSON.stringify(f));return true}catch{return false}
}
export function progressOf(id,storage,overrides){
  let r={started:false,percent:null,detail:''};
  try{r=READERS[id]?.(storage,overrides)||r}catch{/* almacenamiento privado o dato viejo */}
  const seen=!!readFlow(storage).seen[id];
  return {...r,started:r.started||seen,detail:r.detail||(seen?'Ya lo abriste':'')};
}
/* resume = donde lo dejó (último curso abierto); next = el siguiente de la ruta que aún no empezó (o el que hace más que no abre). */
export function suggest(storage,{overrides,exclude}={}){
  const f=readFlow(storage),ids=COURSES.map(c=>c.id);
  const resume=f.last&&f.last!==exclude?courseById(f.last):null;
  const from=ids.indexOf(f.last||exclude||'');
  const order=(from<0?ids:[...ids.slice(from+1),...ids.slice(0,from+1)]).filter(id=>id!==f.last&&id!==exclude);
  const info=Object.fromEntries(order.map(id=>[id,progressOf(id,storage,overrides)]));
  const fresh=order.find(id=>!info[id].started&&id!=='biblioteca'&&id!=='timerush')||order.find(id=>!info[id].started);
  const oldest=[...order].sort((a,b)=>(f.seen[a]||0)-(f.seen[b]||0))[0];
  const next=courseById(fresh||oldest);
  return {resume,resumeInfo:resume?progressOf(resume.id,storage,overrides):null,next,nextInfo:next?info[next.id]:null};
}
