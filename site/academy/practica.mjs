import {bank,grade,key,load,mix,modes,round} from './practica-model.mjs';
import {sfx,courseVoice,stopCourseVoice} from './ganar-mas-audio.mjs?v=madera7';
import {el,button,icon} from './ui.mjs';

const total=2772;
const mentor='../assets/kelffren-alfa/videos-lite/kelffren-';
const btn=(label,run,cls='')=>button(label,run,'px-btn '+cls);
const day=()=>new Date().toDateString();
function daily(state){
 if(state.day!==day()){state.day=day();state.today=[]}
 return state.today.length;
}
export function practiceEntry(box,view,storage,open){
 const entry=box.querySelector('.km-entry');
 if(!entry)return;
 const st=load(storage),b=button(undefined,open,'km-entry px-open'),text=el('span');
 const image=el('img');image.src='./assets/ganar-mas-espacio/kelffren-retos.webp';image.alt='';
 text.append(el('small','Práctica diaria · '+total.toLocaleString('es-DO')+' retos'),
  el('strong',st.queue.length?'Continuar mi ronda':'Entrena con Kelffren'),
  el('span',Math.min(daily(st),5)+'/5 hoy · '+(st.review.length?st.review.length+' para repasar':'Audio, frases y dictado')));
 b.append(image,text,icon('next',18));b.dataset.game='practica';entry.after(b);
}
export function practice(box,storage,exit){
 const st=load(storage),page=el('section',undefined,'px');
 const audio=new Audio(),warning=el('p','','px-warning');
 let cards,byId,gone=false,version=0;
 box.append(page);
 function stop(){version++;audio.pause();stopCourseVoice('practica')}
 function store(){
  try{storage.setItem(key,JSON.stringify(st))}
  catch{warning.textContent='Este navegador no permite guardar el avance. Sigue en esta sesión.'}
 }
 function screen(title,back){
  stop();delete box.dataset.studying;
  const head=el('div',undefined,'px-head');
  head.append(btn('‹ Volver',back),el('strong',title));
  page.replaceChildren(head,warning);document.querySelector('#scroll').scrollTop=0;
 }
 function lobby(){
  screen('Práctica diaria',exit);
  const hero=el('div',undefined,'px-banner');
  hero.append(el('small','META DIARIA · '+Math.min(5,daily(st))+' DE 5'),el('h1','Inglés en la vida real'),
   el('p',st.won.length+' de '+cards.length+' retos completados'));
  const bar=el('progress');bar.max=cards.length;bar.value=st.won.length;hero.append(bar);page.append(hero);
  function launch(zone,review=false){
   st.queue=round(cards,st,zone,review);st.size=st.queue.length;st.missed=false;
   st.zone=zone;st.reviewing=review;store();question();
  }
  if(st.queue.length)page.append(btn('Continuar · faltan '+st.queue.length,question,'px-primary'));
  else{
   if(st.won.length<cards.length)page.append(btn('Ronda mixta · '+Math.min(5,cards.length-st.won.length)+' retos',()=>launch(''),'px-primary'));
   if(st.review.length)page.append(btn('Repasar errores · '+st.review.length,()=>launch('',true)));
  }
  page.append(el('h2','Elige una situación'));
  if(st.queue.length)page.append(el('p','Termina tu ronda o cámbiala para elegir otro tema.'),btn('Cambiar ronda',()=>{st.queue=[];store();lobby()}));
  const zones=el('div',undefined,'px-zones'),completed=new Set(st.won);
  for(const zone of new Set(cards.map(c=>c.w.zone))){
   const group=cards.filter(c=>c.w.zone===zone),done=group.filter(c=>completed.has(c.id)).length;
   const b=btn(zone,()=>launch(zone));b.append(el('small',done+' / '+group.length));b.disabled=!!st.queue.length||done===group.length;zones.append(b);
  }
  page.append(zones);
  if(st.won.length===cards.length&&!st.queue.length)page.append(btn('Practicar de nuevo',()=>{st.queue=mix(cards).slice(0,5).map(c=>c.id);st.size=5;st.missed=false;st.reviewing=true;store();question()}));
  page.append(el('p','Cada acierto nuevo suma al Árbol de palabras. El progreso se guarda en este navegador.','px-note'),
    el('p','Vocabulario NGSL-Spoken 1.2 · Browne y Culligan (2017) · CC BY-SA 4.0','px-note'));
 }
 function result(){
  screen('Ronda completa',lobby);sfx('finish');
  const img=el('img',undefined,'px-prize');
  img.src=mentor+'baile-'+(matchMedia('(prefers-reduced-motion: reduce)').matches?'poster':'alfa')+'.webp';img.alt='';
  page.append(img,el('h1',daily(st)>=5?'¡Meta diaria cumplida!':'¡Buen trabajo!'),el('p',st.won.length+' retos completados · '+st.review.length+' para repasar'));
  if(st.review.length)page.append(el('p','Vuelve a acertar sin ayuda para sacar una frase del repaso.'));
  page.append(btn('Elegir otra ronda',lobby,'px-primary'),btn('Volver a la academia',exit));
 }
 function question(){
  if(!st.queue.length)return result();
  const {w,mode,pos,parts,id}=byId.get(st.queue[0]);
  screen(modes[mode]+' · '+(st.size-st.queue.length+1)+' de '+st.size,lobby);
  box.dataset.studying='true';
  const v=version,face=el('img'),stage=el('div',undefined,'px-stage'),prompt=el('div'),actions=el('div',undefined,'px-actions');
  const feedback=el('div',undefined,'px-feedback');feedback.setAttribute('role','status');
  const note=el('p','','px-note');let closed=false;
  function react(name){face.src=mentor+name+'-'+(matchMedia('(prefers-reduced-motion: reduce)').matches?'poster':'alfa')+'.webp'}
  face.alt='';react('idle-loop');
  const gap=parts.map((s,j)=>j===pos?s.replace(/[A-Za-z]+/,'___'):s).join(' ');
  prompt.append(el('small',w.zone),el('h2',[w.phrase,w.phraseEs,gap,w.phraseEs][mode]));
  if(mode===2)prompt.append(el('p',w.phraseEs));
  stage.append(prompt,face);
  async function listen(rate){
   stopCourseVoice('practica');audio.pause();audio.currentTime=0;
   const src=new URL('../kelo-audio/'+w.audio.enPhrase,document.baseURI).href;
   if(audio.src!==src)audio.src=src;
   audio.playbackRate=rate;
   try{await audio.play()}catch(e){
    if(e.name==='AbortError'||v!==version)return;
    const ok=await courseVoice(w.phrase,{owner:'practica',rate});
    if(!ok&&v===version)note.textContent='Sin audio disponible. Lee la frase: '+w.phrase;
   }
  }
  const sound=el('div',undefined,'px-audio');
  sound.append(btn('▶ Escuchar',()=>listen(1)),btn('Lento',()=>listen(.72)));
  page.append(stage,sound,note,el('h2',['¿Qué significa?','¿Cómo lo dirías en inglés?','Escribe la palabra que falta','Ordena la frase que escuchas'][mode]),actions,feedback);
  function check(ok){
   if(closed||v!==version)return;
   daily(st);
   const fresh=grade(st,id,ok);store();stopCourseVoice('practica');audio.pause();
   if(!ok){
    react('anima');sfx('wrong');feedback.className='px-feedback px-try';
    feedback.textContent='Pista · '+w.word+' significa «'+w.meaning+'». Inténtalo otra vez.';
    window.KeloArbolBus?.registrarFallo(w.word,'Práctica');return;
   }
   closed=true;delete box.dataset.studying;react('celebra');sfx('correct');
   if(fresh)window.KeloArbolBus?.registrarAcierto(w.word,'Práctica');
   actions.replaceChildren();feedback.className='px-feedback px-pass';
   feedback.replaceChildren(el('strong','¡Bien! '+w.word+' · '+w.meaning),el('p',w.phrase),el('p',w.phraseEs),
    btn(st.queue.length?'Continuar →':'Ver resultado',question,'px-primary'));
   document.querySelector('#scroll').scrollTop=0;
  }
  if(mode<2){
   const field=mode===0?'phraseEs':'phrase';
   const others=mix(cards.filter(c=>c.mode===mode&&c.w.zone===w.zone&&c.id!==id)).slice(0,2);
   for(const a of mix([w,...others.map(x=>x.w)])){
    const b=btn(a[field],()=>{if(a!==w){b.disabled=true;b.classList.add('px-no')}check(a===w)});
    actions.append(b);
   }
  }else if(mode===2){
   const form=el('form'),input=el('input');
   input.placeholder='Escribe en inglés';input.setAttribute('aria-label',input.placeholder);input.autocomplete='off';input.autocapitalize='off';input.spellcheck=false;
   const submit=el('button','Comprobar','px-btn px-primary');submit.type='submit';
   form.onsubmit=e=>{e.preventDefault();if(input.value.trim())check(input.value.trim().toLowerCase()===w.word.toLowerCase())};
   form.append(input,submit);actions.append(form);
  }else{
   const picked=[],line=el('div',undefined,'px-words'),pool=el('div',undefined,'px-words'),verify=btn('Comprobar',()=>check(picked.map(b=>b.textContent).join(' ')===parts.join(' ')),'px-primary');
   function update(){
    line.replaceChildren(...picked.map((b,j)=>btn(b.textContent,()=>{b.disabled=false;picked.splice(j,1);update()})));
    verify.disabled=picked.length!==parts.length;
   }
   const words=mix(parts);if(words.join(' ')===parts.join(' '))words.reverse();
   for(const word of words){const b=btn(word,()=>{b.disabled=true;picked.push(b);update()});pool.append(b)}
   update();actions.append(line,pool,verify);
  }
 }
 screen('Práctica diaria',exit);
 page.append(el('p','Preparando tus ejercicios…'));
 import('../kelo-audio/words-data.js').then(()=>{
  if(gone)return;
  cards=bank(window.KELO_WORDS);byId=new Map(cards.map(c=>[c.id,c]));
  st.queue=st.queue.filter(id=>byId.has(id));st.review=st.review.filter(id=>byId.has(id));st.won=st.won.filter(id=>byId.has(id));
  lobby();
 }).catch(()=>{if(!gone){screen('Práctica diaria',exit);page.append(el('p','No pudimos cargar las frases. Comprueba la conexión y vuelve a entrar.'))}});
 return ()=>{gone=true;stop();audio.removeAttribute('src');audio.load()};
}
