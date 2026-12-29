/**
 * KELO Academy — Llamada de Kelffren + Plan en 1 llamada (mecanismos adaptados de Rozum, 2026-12-18).
 *
 * Qué es: lógica pura, sin DOM, de dos piezas:
 *  1) La llamada entrante dentro de la app (no es llamada telefónica ni push del sistema):
 *     decide si toca mostrarla hoy según ajustes, frecuencia y última actividad.
 *  2) El plan en 1 llamada: bifurcación obligatoria «¿Ya sabes algo de inglés?»
 *     (prueba corta real o empezar de 0) + 4 preguntas táctiles y un plan generado
 *     por reglas deterministas a partir de contenido REAL de KELO:
 *     - Curso «Inglés para Ganar Más» (30 días, ganar-mas-days.mjs) — sus días,
 *       decisiones y exámenes alimentan la prueba de nivel.
 *     - KeloLingo / las 721 palabras (Word Rush + Árbol, clave kelo-arbol-v1).
 *     - KELO Call (práctica de llamada) y Biblioteca, vía el registro de flow.mjs.
 *  Todo funciona en local aunque el backend del tutor responda 404: este módulo
 *  no hace red. La UI vive en kelffren-call-ui.mjs; los estilos en kelffren-call.css.
 *
 * Claves propias (versionadas):
 *  - PLAN_KEY  kelo.academy.plan-llamada.v1  → el plan del alumno.
 *  - CALL_KEY  kelo.academy.llamada.v1       → ajustes y control de frecuencia.
 * Monetización: función gratuita de activación/retención (80% gratuito, Constitución);
 *  coste cero (sin proveedores, sin claves). KPI: % de primeras visitas que terminan
 *  con plan y primera lección empezada el mismo día.
 */
import {DAYS} from './ganar-mas-days.mjs?v=escena-premium-1';

export const PLAN_KEY='kelo.academy.plan-llamada.v1';
export const CALL_KEY='kelo.academy.llamada.v1';
/** Vídeo real de bienvenida del fundador. Vacío = se usa su foto/avatar con
 *  subtítulos grandes (nunca un vídeo falso con su cara, nunca su voz ni una
 *  «onda de voz» suya: vetado por el fundador el 2026-12-18). Cuando grabe su
 *  bienvenida vertical, poner aquí su ruta, p. ej. '../assets/kelffren-bienvenida.mp4'. */
export const WELCOME_VIDEO='';
/** Insignia K oficial de KELO (site/icons/kelo.svg, la del icono de la app).
 *  Va visible en la llamada entrante Y en la videollamada en curso, como marca
 *  de la llamada (corrección del fundador 2026-12-18: «en ambas va mi K»). */
export const KELO_K_ICON='../icons/kelo.svg';
export const KELFFREN_AVATAR='./assets/ganar-mas-espacio/kelffren-avatar.webp';
export const KELFFREN_POSTER='../assets/kelffren-escena/kelffren-escena-poster-v1.webp';
export const GREETING='Hola, soy Kelffren. Bienvenido a KELO Academy. Aquí vas a hablar inglés de verdad, paso a paso, desde hoy.';
/** El saludo por líneas: los subtítulos de la videollamada aparecen línea a
 *  línea, sincronizados con el anillo de «hablando» (y con el audio Voz 1 si existe). */
export const GREETING_LINES=Object.freeze(['Hola, soy Kelffren.','Bienvenido a KELO Academy.','Aquí vas a hablar inglés de verdad, paso a paso, desde hoy.']);
/** Audio en VOZ 1 oficial de KELO (avocado_v2:vdc_12430_es_mx, velocidad 88 — REGLAS-VOZ-KELO.md,
 *  la misma de ganar-mas-clips-voces.mjs). PENDIENTE de generar con esa vía: en este alcance
 *  no hay claves ni gasto autorizado, así que los MP3 aún no existen y la videollamada va
 *  con subtítulos; cuando se generen, se dejan en estas rutas exactas y suenan solos.
 *  NUNCA sustituir por voz del fundador (clon cancelado), Voz 2 (solo en vivo) ni síntesis del navegador. */
export const VOICE1_GREETING_AUDIO='./assets/voces/voz1-bienvenida-llamada.mp3';
export const VOICE1_QUESTION_TEXT='¿Ya sabes algo de inglés?';
export const VOICE1_QUESTION_AUDIO='./assets/voces/voz1-pregunta-nivel.mp3';

const DAY_MS=24*60*60*1000, HOUR_MS=60*60*1000;
const json=(storage,key,fallback)=>{try{const v=JSON.parse(storage?.getItem(key)||'null');return v==null?fallback:v}catch{return fallback}};

/* ---------- Ajustes y frecuencia de la llamada (fail-closed) ---------- */
export function readCallState(storage){
 const s=json(storage,CALL_KEY,{});
 return {
  enabled:s.enabled!==false,               // el ajuste existe; si el alumno lo apaga, se respeta siempre
  lastAutoDay:typeof s.lastAutoDay==='string'?s.lastAutoDay:'',
  lastDeclinedAt:Number.isFinite(s.lastDeclinedAt)?s.lastDeclinedAt:0,
  lastSeenAt:Number.isFinite(s.lastSeenAt)?s.lastSeenAt:0,
 };
}
export function writeCallState(storage,patch){
 const next={...readCallState(storage),...patch};
 try{storage.setItem(CALL_KEY,JSON.stringify(next));return true}catch{return false}
}
export const dayKey=now=>new Date(now).toISOString().slice(0,10);

/** ¿Toca llamada automática? Motivos: 'welcome' (sin plan) o 'return' (≥20 h sin estudiar).
 *  Nunca si: llamadas desactivadas, ya hubo automática hoy, declinó hoy, o ya hizo su plan hoy. */
export function autoCallReason(storage,now=Date.now()){
 const s=readCallState(storage);
 if(!s.enabled)return null;
 if(s.lastAutoDay===dayKey(now))return null;
 if(s.lastDeclinedAt&&dayKey(s.lastDeclinedAt)===dayKey(now))return null;
 const plan=readPlan(storage);
 if(plan&&dayKey(plan.createdAt)===dayKey(now))return null;
 if(!plan)return 'welcome';
 if(s.lastSeenAt&&now-s.lastSeenAt>=20*HOUR_MS)return 'return';
 return null;
}
export function touchSeen(storage,now=Date.now()){
 const s=readCallState(storage);
 if(s.lastSeenAt&&now-s.lastSeenAt<DAY_MS)return; // basta una marca al día
 writeCallState(storage,{lastSeenAt:now});
}

/* ---------- Prueba de nivel corta y real (contenido de Ganar Más) ---------- */
/** 5 decisiones reales: examen/decisión de los días 1, 2, 3, 4 y 5 de Ganar Más.
 *  Cada pregunta trae su explicación del propio curso. Nada inventado. */
export const LEVEL_TEST=Object.freeze([1,2,3,4,5].map(n=>{
 const d=DAYS[n-1];
 return Object.freeze({day:n,q:d.exam.q,options:Object.freeze([...d.exam.options]),correct:d.exam.correct,why:d.exam.why,phrase:d.voice});
}));
/** Resultado en lenguaje simple. 0-1: desde cero · 2-3: ya sabes lo básico · 4-5: empiezas más adelante. */
export function scoreLevelTest(answers){
 const correct=LEVEL_TEST.reduce((n,q,i)=>n+(answers[i]===q.correct?1:0),0);
 if(correct<=1)return {correct,level:'cero',label:'Empiezas desde el principio, sin prisa y sin vergüenza.',startDay:1};
 if(correct<=3)return {correct,level:'algo',label:'Ya sabes lo básico: saludar, presentarte y pedir cosas simples.',startDay:3};
 return {correct,level:'poco',label:'Ya sabes más de lo que creías: saludos, precios, comida y direcciones.',startDay:6};
}

/* ---------- Preguntas del plan (la de nivel se salta si hubo prueba) ---------- */
export const GOALS=Object.freeze([
 {id:'ganar-mas',label:'Ganar más en mi trabajo',phrase:'I want a better job.'},
 {id:'trabajo-nuevo',label:'Un trabajo nuevo / entrevista',phrase:'I am looking for a job.'},
 {id:'viajar',label:'Viajar tranquilo',phrase:'I need help, please.'},
 {id:'mudarme',label:'Mudarme / vivir fuera',phrase:'I live in New York.'},
 {id:'familia-clientes',label:'Hablar con familia o clientes',phrase:'Nice to meet you.'},
]);
export const LEVELS=Object.freeze([
 {id:'cero',label:'Empiezo de cero',startDay:1},
 {id:'algo',label:'Entiendo algo',startDay:3},
 {id:'poco',label:'Hablo un poco',startDay:6},
]);
export const MINUTES=Object.freeze([5,10,20]);
export const SITUATIONS=Object.freeze([
 {id:'trabajo',label:'En el trabajo',day:2,view:'ganar'},
 {id:'tienda',label:'En la tienda',day:1,view:'ganar'},
 {id:'restaurante',label:'En el restaurante',day:4,view:'ganar'},
 {id:'calle',label:'En la calle / taxi',day:5,view:'ganar'},
 {id:'entrevista',label:'En una entrevista',day:2,view:'ganar'},
]);
export const DEADLINES=Object.freeze([
 {id:'semana',label:'Esta semana'},
 {id:'mes',label:'Este mes'},
 {id:'sin-prisa',label:'Sin prisa, pero constante'},
]);
const byId=(list,id,fallback)=>list.find(x=>x.id===id)||fallback;

/* ---------- Generación del plan (determinista, solo contenido real) ---------- */
/**
 * Entrada: {goal, level, levelTest?{correct}, minutes, situation, deadline}
 * Salida: plan guardable con objetivo usable hoy, capítulos con días reales de
 * Ganar Más, primera lección concreta y destino real dentro de Academy.
 */
export function buildPlan(input,now=Date.now()){
 const goal=byId(GOALS,input?.goal,GOALS[0]);
 const situation=byId(SITUATIONS,input?.situation,SITUATIONS[0]);
 const deadline=byId(DEADLINES,input?.deadline,DEADLINES[2]);
 const minutes=MINUTES.includes(input?.minutes)?input.minutes:10;
 let level=byId(LEVELS,input?.level,LEVELS[0]),startDay=level.startDay,test=null;
 if(input?.levelTest&&Number.isFinite(input.levelTest.correct)){
  const scored=scoreLevelTest(LEVEL_TEST.map((q,i)=>input.levelTest.answers?.[i]));
  test={correct:input.levelTest.correct};
  startDay=scored.startDay;
  level={id:scored.level,label:scored.label,startDay};
 }
 const firstDay=DAYS[Math.max(0,Math.min(DAYS.length-1,Math.max(startDay,situation.day)-1))]||DAYS[0];
 const chapters=[
  {title:'Capítulo 1 · Empezar hablando',detail:'Días '+startDay+' a '+(startDay+2)+' de Ganar Más: saludar, presentarte y atender a tu primer cliente.',days:[startDay,startDay+1,startDay+2]},
  {title:'Capítulo 2 · Tu situación primero: '+situation.label.toLowerCase(),detail:'Día '+situation.day+' de Ganar Más («'+(DAYS[situation.day-1]?.title||'')+'») y su repaso hablado.',days:[situation.day]},
  {title:'Capítulo 3 · Las 721 palabras que más se usan',detail:'KeloLingo y Word Rush, unos minutos al día: las palabras de Nueva York que salen en todas las conversaciones.',days:[]},
  {title:'Capítulo 4 · Hablar de verdad',detail:'KELO Call: practica una llamada real con lo aprendido, sin miedo a equivocarte.',days:[]},
 ];
 return {
  v:1,createdAt:now,
  goal:goal.id,goalLabel:goal.label,level:level.id,levelLabel:level.label,test,
  minutes,situation:situation.id,situationLabel:situation.label,deadline:deadline.id,deadlineLabel:deadline.label,
  todayPhrase:goal.phrase,
  objective:'Hoy ya puedes decir: «'+goal.phrase+'» Úsala en voz alta tres veces.',
  chapters,
  firstLesson:{title:'Día '+firstDay.n+' · '+firstDay.title,detail:firstDay.hook,phrase:firstDay.voice,view:'ganar',day:firstDay.n},
 };
}
export function readPlan(storage){const p=json(storage,PLAN_KEY,null);return p&&p.v===1&&Number.isFinite(p.createdAt)?p:null}
export function writePlan(storage,plan){try{storage.setItem(PLAN_KEY,JSON.stringify(plan));return true}catch{return false}}
export function clearPlan(storage){try{storage.removeItem(PLAN_KEY);return true}catch{return false}}
