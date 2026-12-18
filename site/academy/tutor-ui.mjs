/**
 * KELO Academy — pantalla del Tutor IA (conversación directa dentro de Academy).
 *
 * Qué cambió (2026-12-18): antes esta pantalla obligaba a elegir curso y lección en
 * dos selectores y preparaba un borrador que el estudiante debía revisar y enviar a
 * mano en el chat general de KELO AI (iframe/postMessage). Ahora el estudiante
 * conversa aquí mismo con el tutor:
 * - POST https://kelo-software-inbox.onrender.com/academy-api/tutor/chat-stream
 *   (NDJSON, mismo lector `readKeloStream` del chat general; botón Detener con
 *   AbortController; historial local opt-in con `createChatMemory`).
 * - La lección actual llega como contexto cuando existe (desde la lección abierta o
 *   `state.last`); ya no hay formulario obligatorio.
 * - Sin sesión de KELO o sin proveedor disponible, responde la guía local gratuita
 *   (`studyGuide`) y lo dice: nunca finge ser IA.
 * - Identidad visual KELO: esfera dorada animada con CSS/SVG (sin 3D) con estados
 *   reposo/pensando/hablando; acciones rápidas; botón Escuchar por respuesta.
 *
 * Entrada: tutorScreen(box, courses, state, initialCourse?, initialLesson?).
 * Pruebas: tests/academy-tutor.test.mjs (servidor) y tests/academy.test.mjs (pantalla).
 */
import {studyGuide} from './tutor.mjs';
import {el,liveDot} from './ui.mjs';
import {readKeloStream} from '../core/kelo-ai-stream.js';
import {createChatMemory} from '../core/kelo-ai-memory.js';
import {learningStats,lessonKey} from './engine.mjs';
import {playSpeech} from '../shared/kelo-visual/src/speech.js';
import {mountCallPanel} from './kelffren-call-ui.mjs';

const API='https://kelo-software-inbox.onrender.com/academy-api/tutor/chat-stream';

/** Sesión Supabase del mismo origen (Academy sola o dentro de la oficina KELO). */
function findSession(){
 for(const win of [window,window.parent]){
  try{
   if(!win||!win.localStorage)continue;
   for(let i=0;i<win.localStorage.length;i++){
    const k=win.localStorage.key(i);
    if(!/^sb-.*-auth-token$/.test(k||''))continue;
    const data=JSON.parse(win.localStorage.getItem(k)||'null');
    if(typeof data?.access_token==='string'&&typeof data?.user?.id==='string')return {token:data.access_token,userId:data.user.id};
   }
  }catch{/* origen distinto o almacenamiento bloqueado: se sigue en modo local */}
 }
 return null;
}

/** Foto acotada del progreso del propio estudiante para las herramientas del tutor. */
function progressSnapshot(courses,state){
 try{
  const stats=learningStats(state,courses),now=Date.now(),titles=new Map();
  for(const c of courses)for(const l of c.lessons)titles.set(lessonKey(c,l),l.title);
  const entries=Object.entries(state.lessons||{});
  return {
   xp:stats.xp,level:stats.level,
   mastered:entries.filter(([,v])=>v?.mastered).map(([k])=>titles.get(k)).filter(Boolean).slice(0,20),
   due:stats.due.map(k=>titles.get(k)).filter(Boolean).slice(0,20),
   weak:entries.filter(([,v])=>!v?.mastered&&(v?.attempts||0)>=2).sort((a,b)=>(b[1].attempts||0)-(a[1].attempts||0)).map(([k])=>titles.get(k)).filter(Boolean).slice(0,20),
   phrases:Object.values(state.phrases||{}).filter(p=>typeof p?.en==='string').slice(0,20).map(p=>({en:p.en,es:typeof p.es==='string'?p.es:'',due:Number.isFinite(p.due)&&p.due<=now}))
  };
 }catch{return null}
}

/** Guía local con el mismo formato que devuelve el servidor cuando no hay IA. */
function localGuideText(course,lesson,state){
 if(course&&lesson){
  try{
   const g=studyGuide(course,lesson,state);
   return ['Guía local de KELO (sin IA):',g.title,'Temas: '+g.topics.join(' · '),'Pasos: '+g.steps.join(' '),'Pregunta de práctica: '+g.question].join('\n');
  }catch{/* guía general */}
 }
 return ['Guía local de KELO (sin IA):','1. Elige una frase de la vida real que puedas usar hoy y repítela en voz alta tres veces.','2. Escribe un ejemplo propio con esa frase, corto y verdadero.','3. Abre una lección y responde su pregunta sin mirar la explicación.'].join('\n');
}

export function tutorScreen(box,courses,state,initialCourse,initialLesson,callOpts={}){
 const session=findSession();
 const memory=createChatMemory(localStorage);
 const memoryKey=session?.userId||'academy-guest';
 let course=initialCourse||null,lesson=initialLesson||null;
 if(!lesson&&state?.last){
  for(const c of courses){const found=c.lessons.find(l=>lessonKey(c,l)===state.last);if(found){course=c;lesson=found;break}}
 }
 const catalog=courses.flatMap(c=>c.lessons.map(l=>({course:c.title,lesson:l.title})));

 // Cabecera: esfera dorada KELO (CSS/SVG, sin 3D) + estado del tutor.
 const hero=el('div',undefined,'tutor-hero');
 const orb=el('span',undefined,'tutor-orb kelo-motion-wave');orb.setAttribute('aria-hidden','true');
 orb.innerHTML='<svg viewBox="0 0 48 48" focusable="false"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".45"/><circle cx="17" cy="21" r="2.2" fill="currentColor"/><circle cx="31" cy="21" r="2.2" fill="currentColor"/><path d="M15 27.5Q24 35.5 33 27.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
 const words=el('div'),status=el('span',undefined,'tutor-status');
 const setStatus=(text,orbState)=>{status.replaceChildren(liveDot(),document.createTextNode(text));orb.className='tutor-orb kelo-motion-wave'+(orbState?' is-'+orbState:'')};
 setStatus(session?'Tutor listo: pregunta lo que quieras':'Modo local: inicia sesión en KELO para el tutor con IA');
 words.append(el('h1','Tutor KELO'),el('p','Tu profesor dentro de Academy. Conversa directo aquí: sin formularios ni pasos extra. La guía local sigue gratis y sin cuenta.'),status);
 hero.append(orb,words);
 box.replaceChildren(hero);
 if(!initialLesson)mountCallPanel(box,{onStartLesson:callOpts.onStartLesson,onOpenTutor:callOpts.onOpenTutor});

 const panel=el('section',undefined,'reader tutor-panel tutor-chat-panel kelo-motion-fade-in');
 if(lesson&&course){
  const chip=el('p','Lección actual: '+lesson.title+' · '+course.title,'tutor-context-chip');
  const details=el('details',undefined,'tutor-guide-details'),summary=el('summary','Guía local gratuita de esta lección');
  const guideBox=el('div',undefined,'tutor-guide');
  try{
   const g=studyGuide(course,lesson,state);
   guideBox.append(el('p',g.source));const ul=el('ul');for(const t of g.topics)ul.append(el('li',t));guideBox.append(ul);
   const ol=el('ol');for(const s of g.steps)ol.append(el('li',s));guideBox.append(ol,el('strong','Pregunta de práctica: '+g.question));
  }catch{guideBox.append(el('p','Guía no disponible para esta lección.'))}
  details.append(summary,guideBox);panel.append(chip,details);
 }

 const log=el('div',undefined,'tutor-chat-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.setAttribute('aria-label','Conversación con el tutor');
 const chips=el('div',undefined,'tutor-chips');
 const composer=el('form',undefined,'tutor-composer');
 const input=el('textarea');input.setAttribute('aria-label','Mensaje para el tutor');input.placeholder='Pregunta lo que sea de tu lección o de inglés…';input.maxLength=4000;input.rows=2;input.setAttribute('enterkeyhint','send');
 const sendBtn=el('button','Enviar','primary');sendBtn.type='submit';
 const stopBtn=el('button','Detener');stopBtn.type='button';stopBtn.hidden=true;
 composer.append(input,stopBtn,sendBtn);
 const note=el('p','','muted tutor-note');
 const memoryRow=el('label',undefined,'tutor-memory-row'),memoryCheck=el('input');memoryCheck.type='checkbox';
 memoryRow.append(memoryCheck,document.createTextNode(' Recordar esta conversación en este dispositivo'));
 const saved=memory.read(memoryKey);
 if(saved.enabled)memoryCheck.checked=true;
 const messages=[];
 let controller=null,busy=false,agentNext=false;

 function addMessage(role,text,meta){
  const bubble=el('div',undefined,'tutor-msg tutor-msg-'+role);
  bubble.append(el('p',text));
  if(meta)bubble.append(el('span',meta,'tutor-msg-meta'));
  if(role==='assistant'&&text){
   const listen=el('button','Escuchar','tutor-listen');listen.type='button';
   listen.onclick=()=>{try{playSpeech(text.slice(0,280),'es-ES')}catch{note.textContent='El audio no está disponible en este dispositivo.'}};
   bubble.append(listen);
  }
  log.append(bubble);log.scrollTop=log.scrollHeight;
  return bubble;
 }
 function persist(){
  if(!memoryCheck.checked)return;
  memory.save(memoryKey,[{id:1,title:'Tutor KELO',messages:messages.slice(-40)}]);
 }
 function push(role,text,meta){messages.push({role,content:text});addMessage(role,text,meta);persist()}
 if(saved.enabled&&saved.chats[0]?.messages.length){
  for(const m of saved.chats[0].messages){messages.push(m);addMessage(m.role,m.content)}
 }else{
  push('assistant',lesson?('Estoy en tu lección «'+lesson.title+'». Pídeme que te la explique, un ejercicio o repasa conmigo.'):'Hola, soy tu tutor de KELO Academy. Pregúntame cualquier tema de inglés o abre una lección y te acompaño dentro de ella.');
 }

 async function ask(text,{mode='chat',agent=false}={}){
  const clean=text.trim();if(!clean||busy)return;
  push('user',clean);input.value='';
  if(!session){
   push('assistant',localGuideText(course,lesson,state),'Guía local · sin sesión');
   setStatus('Modo local: la guía no necesita cuenta ni IA');
   return;
  }
  busy=true;sendBtn.disabled=true;stopBtn.hidden=false;setStatus('El tutor está pensando…','thinking');
  controller=new AbortController();
  const bubble=addMessage('assistant','');
  const textNode=bubble.querySelector('p');
  let received='';
  const payload={
   messages:messages.slice(-12),mode,agent,
   context:lesson&&course?{courseTitle:course.title,lessonTitle:lesson.title,lessonBody:lesson.body,quiz:lesson.quiz?{question:lesson.quiz.question,options:lesson.quiz.options,correct:lesson.quiz.correct,explanation:lesson.quiz.explanation}:null}:null,
   progress:progressSnapshot(courses,state),catalog
  };
  try{
   const response=await fetch(API,{method:'POST',headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
   const result=await readKeloStream(response,delta=>{received+=delta;textNode.textContent=received;log.scrollTop=log.scrollHeight;if(received)setStatus('El tutor está respondiendo…','speaking')},controller.signal);
   if(!received)textNode.textContent=result.text;
   messages.push({role:'assistant',content:result.text});
   if(result.mode==='local-guide')bubble.append(el('span','Guía local · el tutor con IA no estaba disponible','tutor-msg-meta'));
   setStatus('Tutor listo: pregunta lo que quieras');
   persist();
  }catch(e){
   if(controller.signal.aborted){
    textNode.textContent=received?received+'\n(Respuesta detenida)':'(Respuesta detenida)';
    if(received)messages.push({role:'assistant',content:received});
   }else{
    textNode.textContent=localGuideText(course,lesson,state);
    messages.push({role:'assistant',content:textNode.textContent});
    bubble.append(el('span','Guía local · sin conexión con el tutor','tutor-msg-meta'));
   }
   setStatus('Tutor listo: pregunta lo que quieras');persist();
  }finally{
   busy=false;sendBtn.disabled=false;stopBtn.hidden=true;controller=null;input.focus();
  }
 }

 const chipDefs=[
  ['Explícame','explain',false,'Explícame la lección actual paso a paso, con un ejemplo de la vida real.'],
  ['Dame un ejercicio','practice',true,'Créame un ejercicio de práctica sobre lo que estoy estudiando y espera mi respuesta.'],
  ['Repasar','review',false,'Ayúdame a repasar con preguntas, una por una, sin darme la respuesta.'],
  ['Recomiéndame','chat',true,'Según mi progreso, ¿qué actividad me recomiendas hacer ahora y por qué?'],
  ['Evaluar mi respuesta','practice',true,null]
 ];
 for(const [label,mode,agent,canned] of chipDefs){
  const b=el('button',label,'tutor-chip');b.type='button';
  b.onclick=()=>{
   if(canned){ask(canned,{mode,agent});return}
   agentNext=true;input.placeholder='Escribe tu respuesta a la pregunta de la lección y te la evalúo…';input.focus();
   note.textContent='Escribe tu respuesta y pulsa Enviar: el tutor la evalúa con la herramienta educativa.';
  };
  chips.append(b);
 }
 composer.addEventListener('submit',e=>{
  e.preventDefault();
  const agent=agentNext;agentNext=false;input.placeholder='Pregunta lo que sea de tu lección o de inglés…';
  ask(input.value,{mode:'chat',agent});
 });
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();composer.requestSubmit()}});
 stopBtn.onclick=()=>controller?.abort();
 note.textContent=session?'Con sesión: tus mensajes van al tutor de KELO (proveedor autorizado, con cuota diaria). Nada de tu progreso sale de este dispositivo salvo la foto resumida que el tutor necesita.':'Sin sesión solo funciona la guía local. Inicia sesión en KELO desde la pantalla principal para conversar con el tutor.';
 panel.append(log,chips,composer,memoryRow,note);
 box.append(panel);
}
