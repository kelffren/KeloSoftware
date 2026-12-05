import {studyGuide,tutorContext} from './tutor.mjs';
import {el,liveDot,illustrationElement} from './ui.mjs';
export function tutorScreen(box,courses,state,initialCourse,initialLesson){
 const intro=el('div',undefined,'tutor-hero'),art=illustrationElement('tutor');art.classList.add('kelo-motion-wave');const stage=el('span',undefined,'tutor-art'),halo=el('span',undefined,'tutor-halo kelo-motion-halo-pulse');halo.setAttribute('aria-hidden','true');stage.append(halo,art);const words=el('div'),live=el('span',undefined,'tutor-status');live.append(liveDot(),document.createTextNode('Guía local lista'));words.append(el('h1','Tutor de aprendizaje'),el('p','Usa la guía gratuita local o prepara una consulta contextual para KELO AI. No se envían tus apuntes, resultados ni credenciales.'),live);intro.append(stage,words);
 box.replaceChildren(intro);
 const panel=el('section',undefined,'reader tutor-panel'),courseSelect=el('select'),lessonSelect=el('select'),guide=el('div',undefined,'tutor-guide'),action=el('select'),question=el('textarea'),status=el('p','','muted'),launch=el('button','Abrir consulta en KELO AI','primary');
 courseSelect.setAttribute('aria-label','Curso para tutor');lessonSelect.setAttribute('aria-label','Lección para tutor');action.setAttribute('aria-label','Tipo de ayuda');question.setAttribute('aria-label','Pregunta para el tutor');question.placeholder='Escribe tu pregunta (no incluyas datos privados)';question.maxLength=500;question.hidden=true;status.setAttribute('role','status');launch.type='button';
 function option(select,id,title){const o=el('option',title);o.value=id;select.append(o)}
 for(const c of courses)option(courseSelect,c.id,c.title);
 for(const [id,title] of [['explain','Explícame paso a paso'],['practice','Dame un ejercicio práctico'],['review','Ayúdame a repasar'],['question','Resolver mi pregunta']])option(action,id,title);
 const current=()=>{const c=courses.find(c=>c.id===courseSelect.value);return [c,c?.lessons.find(l=>l.id===lessonSelect.value)]};
 function renderGuide(){const [c,l]=current();guide.replaceChildren();guide.classList.remove('kelo-motion-fade-in');void guide.offsetWidth;guide.classList.add('kelo-motion-fade-in');if(!l)return;const g=studyGuide(c,l,state);guide.append(el('h2','Guía gratuita · '+g.title),el('p',g.source));const ul=el('ul');for(const t of g.topics)ul.append(el('li',t));guide.append(ul);const list=el('ol');for(const s of g.steps)list.append(el('li',s));guide.append(list,el('strong','Pregunta de práctica: '+g.question))}
 function lessons(preferred){lessonSelect.replaceChildren();const c=courses.find(c=>c.id===courseSelect.value);for(const l of c?.lessons||[])option(lessonSelect,l.id,l.title);if(preferred)lessonSelect.value=preferred;renderGuide()}
 if(initialCourse)courseSelect.value=initialCourse.id;lessons(initialLesson?.id);
 courseSelect.onchange=()=>lessons();lessonSelect.onchange=renderGuide;action.onchange=()=>question.hidden=action.value!=='question';
 launch.onclick=()=>{try{const [c,l]=current();const {prompt}=tutorContext(c,l,action.value,question.value);openAI(panel,prompt,status)}catch(e){status.textContent=e.message}};
 panel.append(courseSelect,lessonSelect,guide,el('h2','Tutor con IA opcional'),el('p','Se abre el chat de KELO en esta pantalla. Revisa el borrador antes de enviarlo; usa una cuenta y proveedor autorizado. Tu proveedor puede tener cuotas o costes.'),action,question,launch,status);box.append(panel);
}
function openAI(panel,prompt,status){
 // Reuse the existing embedded KELO AI UI, not a new provider or credential store.
 panel.querySelector('.tutor-frame-wrap')?.remove();
 // In the normal office, use the already mounted chat and its active provider session.
 try{if(window.parent!==window&&window.parent.location.origin===location.origin&&window.parent.document.getElementById('openKeloAI')){
   window.parent.postMessage({type:'KELO_ACADEMY_TUTOR_PREPARE',prompt},location.origin);status.textContent='Consulta preparada para el chat de tu oficina. Revisa el mensaje antes de enviarlo.';return;
 }}catch{}
 const wrap=el('section',undefined,'tutor-frame-wrap'),close=el('button','Cerrar chat IA');close.type='button';
 const frame=el('iframe');frame.title='Chat KELO AI para la lección';frame.src='../?keloAI=embed';frame.loading='eager';frame.referrerPolicy='no-referrer';
 const origin=window.location.origin;
 function send(){frame.contentWindow?.postMessage({type:'KELO_ACADEMY_TUTOR_PREPARE',prompt},origin)}
 frame.addEventListener('load',send);
 const ack=e=>{if(e.origin!==origin||e.source!==frame.contentWindow||e.data?.type!=='KELO_ACADEMY_TUTOR_READY')return;status.textContent='Consulta preparada. Revisa y pulsa Enviar en KELO AI.';};
 window.addEventListener('message',ack);
 const observer=new MutationObserver(()=>{if(!wrap.isConnected){window.removeEventListener('message',ack);observer.disconnect()}});observer.observe(panel.parentNode||document.body,{childList:true,subtree:true});
 close.onclick=()=>{wrap.remove();window.removeEventListener('message',ack);observer.disconnect();status.textContent='Chat cerrado; la guía local sigue disponible.'};
 wrap.append(close,frame);panel.append(wrap);observer.disconnect();observer.observe(document.body,{childList:true,subtree:true});status.textContent='Abriendo KELO AI. Si no tienes sesión, inicia sesión dentro del marco.';
}
