// Ruta opcional de práctica. Los sellos y la racha son locales, independientes
// de los pagos y del progreso oficial. Los intentos fallidos vuelven al repaso.
import {el,button as btn,icon,celebrate} from './ui.mjs';
import {courseVoice,stopCourseVoice,sfx} from './ganar-mas-audio.mjs?v=madera7';
import {scenes,exercises,types} from './misiones-datos.mjs';

const KEY='kelo.misiones.v1';
const cover=i=>'./assets/ganar-mas-espacio/thumb-dia-'+(i+1)+'.webp';
const dayNumber=()=>{
  const d=new Date();
  return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
};
function read(storage){
  try{
    const data=JSON.parse(storage.getItem(KEY));
    if(data&&['won','review','dates'].every(k=>Array.isArray(data[k])))return data;
  }catch{}
  return {won:[],review:[],dates:[]};
}
const finished=(state,i)=>types.every((_,n)=>state.won.includes(i*5+n));
const count=state=>scenes.filter((_,i)=>finished(state,i)).length;
const daily=state=>state.today===dayNumber()?(state.unique?.length||0):0;
function streak(state){
  let n=dayNumber(),days=0;
  if(!state.dates.includes(n))n--;
  while(state.dates.includes(n--))days++;
  return days;
}
const streakLabel=state=>streak(state)+(streak(state)===1?' día':' días')+' de racha';
const trophies=['equipo-botas','nav-aprender','especial-llama','cofre','palabra-aa','trofeo'];
const goals=['Supera tu primer reto','Termina una misión','Cumple la meta tres días seguidos','Completa diez misiones','Supera los 30 retos de oído','Termina las 30 misiones'];
function trophy(index){
  const img=el('img');img.src='../rpg/assets/r7/ui/iconos/'+trophies[index]+'.webp';img.alt='';return img;
}
function medals(state){
  return [['Primer paso',state.won.length>=1],['Una conversación',count(state)>0],['Tres días',streak(state)>=3||state.triple],['Diez escenas',count(state)>=10],['Oído fino',scenes.every((_,i)=>state.won.includes(5*i))],['Ruta completa',count(state)===30]];
}
/** Una respuesta solo cuenta una vez por reto y día. Un error se retira al repasarlo. */
function record(storage,state,id,ok,review){
  const today=dayNumber();
  if(state.today!==today){state.today=today;state.unique=[]}
  if(!review)state.last=Math.floor(id/5);
  if(!ok){
    if(!state.review.includes(id))state.review.push(id);
  }else{
    if(!state.won.includes(id))state.won.push(id);
    if(review)state.review=state.review.filter(k=>k!==id);
    if(!state.unique.includes(id))state.unique.push(id);
    if(state.unique.length>=5&&!state.dates.includes(today))state.dates.push(today);
    if(streak(state)>=3)state.triple=true;
  }
  try{storage.setItem(KEY,JSON.stringify(state));return true}catch{return false}
}
function shuffle(items){
  const a=items.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
function meter(value,max){
  const p=el('progress');p.max=max;p.value=value;p.setAttribute('aria-label','Avance de misiones');return p;
}
function art(i){
  const img=el('img');img.src=cover(i);img.alt='';img.loading='lazy';return img;
}
function nextScene(state){
  if(Number.isInteger(state.last)&&scenes[state.last]&&!finished(state,state.last))return state.last;
  const i=scenes.findIndex((_,n)=>!finished(state,n));
  return i<0?dayNumber()%scenes.length:i;
}
/** Una entrada contextual en cada pestaña. Conserva los filtros del catálogo de juegos. */
export function missionEntry(box,view,storage,open){
  const anchor=box.querySelector(({discover:'.hm1-prog',courses:'.at-card',mycourses:'.mc-lead',mine:'.at-level',juegos:'.jg-grid'})[view]||'.km-none');
  if(!anchor)return;
  const state=read(storage),i=nextScene(state);
  const b=btn(undefined,()=>open(view==='discover'?i:null),'km-entry');
  const copy=el('span');
  const title={discover:'Misión de hoy',courses:'Ruta de conversación',mycourses:'Inglés en acción',mine:'Mis logros',juegos:'Inglés en acción'}[view];
  copy.append(el('small',title),el('strong',view==='discover'?scenes[i][0]:view==='mine'?medals(state).filter(m=>m[1]).length+' de 6 insignias':count(state)+' de 30 misiones'));
  copy.append(el('span',view==='mine'?streakLabel(state)+' · '+state.won.length+' de 150 retos':view==='discover'?Math.min(5,daily(state))+'/5 retos hoy · '+streakLabel(state):'150 retos · Audio y diálogo'));
  b.append(view==='mine'?trophy(5):art(i),copy,icon('next',20));
  if(view==='juegos'){b.dataset.game='misiones';anchor.prepend(b)}
  else anchor.after(b);
}

/** Abre el mapa o reanuda el siguiente reto. El shell de Academy gestiona el tiempo. */
export function mountMissions(box,{storage,initial,exit}){
  const state=read(storage),page=el('section',undefined,'km');
  box.append(page);
  let saved=true,voiceId=0;
  function stop(){voiceId++;stopCourseVoice('mission')}
  function start(title,back){
    stop();page.replaceChildren();
    const head=el('header');
    head.append(btn('‹  '+(back===exit?'Volver':'Misiones'),back),el('strong',title),el('span',Math.min(5,daily(state))+'/5 hoy'));
    page.append(head);
    if(!saved)page.append(el('small','Tu progreso solo durará esta sesión.'));
    box.closest('#scroll')?.scrollTo(0,0);
  }
  function map(){
    delete box.dataset.studying;
    start('Inglés en acción',exit);
    const summary=el('div',undefined,'km-summary');
    summary.append(el('small','META DIARIA · 5 RETOS DISTINTOS'),el('h2',streakLabel(state)),meter(daily(state),5),
      el('span',state.won.length+' de 150 retos · '+count(state)+' de 30 misiones'));
    const days=el('div',undefined,'km-week');
    const today=dayNumber();
    for(let n=today-6;n<=today;n++){
      const date=new Date(n*86400000);
      const day=el('span',n===today?'Hoy':date.toLocaleDateString('es',{weekday:'short',timeZone:'UTC'}));
      const done=state.dates.includes(n);
      day.append(el('b',done?'✓':date.getUTCDate(),done?'won':''));
      day.setAttribute('aria-label',date.toLocaleDateString('es',{timeZone:'UTC'})+(done?' meta cumplida':''));
      days.append(day);
    }
    summary.append(days);
    page.append(summary,btn('Continuar · '+scenes[nextScene(state)][0],()=>play(nextScene(state)),'km-main'));
    if(state.review.length)page.append(btn('Repasar mis errores · '+state.review.length,()=>play(null,true)));
    const awards=el('div',undefined,'km-awards');
    medals(state).forEach(([name,won],index)=>{
      const badge=el('div',undefined,won?'won':'');
      badge.append(trophy(index),el('strong',name),el('small',won?'Conseguida':goals[index]));
      awards.append(badge);
    });
    page.append(el('h3','Tus insignias'),awards,el('h3','Elige una conversación'));
    scenes.forEach(([name],i)=>{
      const b=btn(undefined,()=>play(i),'km-row');
      b.append(art(i),el('strong',(i+1)+'. '+name),el('span',finished(state,i)?'✓':types.filter((_,n)=>state.won.includes(5*i+n)).length+'/5'));
      page.append(b);
    });
  }
  function play(i,review=false){
    box.dataset.studying='true';
    const all=types.map((_,n)=>i*5+n);
    const pending=all.filter(id=>!state.won.includes(id));
    const queue=review?state.review.slice(0,5):pending.length?pending:all;
    let pos=0,misses=0;
    function ask(){
      const id=queue[pos],index=Math.floor(id/5),n=id%5;
      const q=exercises(index)[n];
      start(review?'Repaso':types[n],map);
      const scene=el('div',undefined,'km-scene');
      scene.append(art(index),el('small',review?'REPASO · '+(pos+1)+'/'+queue.length:'MISIÓN '+(index+1)+' · RETO '+(n+1)+'/5'),el('strong',scenes[index][0]));
      page.append(scene,meter(review?pos+1:n+1,review?queue.length:5));
      const content=el('div',undefined,'km-content');
      const status=el('small');status.setAttribute('role','status');
      // El audio se inicia con un toque. Si falta la voz, queda el guion completo.
      function sound(text,lang,label,rate=1){
        const b=btn(label,async()=>{
          if(b.classList.contains('km-speaking')){stop();return}
          const serial=++voiceId;
          status.textContent='';
          const ok=await courseVoice(text,{lang,rate,owner:'mission',
            onPlaying:playing=>b.classList.toggle('km-speaking',playing)});
          b.classList.remove('km-speaking');
          if(serial===voiceId&&!ok&&status.isConnected)status.textContent=text;
        },'km-audio');
        b.prepend(icon('volume-2',17));return b;
      }
      const title=el('h2',q.title);
      const controls=el('div',undefined,'km-controls');
      const phrase=q.prompt||q.en;
      controls.append(sound(phrase,'en','Escuchar'),sound(phrase,'en','Lento',.73));
      content.append(title,controls,status);
      if(q.listen){
        const transcript=el('details');
        transcript.append(el('summary','Ver transcripción'),el('p',q.en));content.append(transcript);
      }else if(n===1)content.append(el('p','Responde en inglés · '+q.es));
      else if(n===2)content.append(el('p',q.es));
      else if(n===3)content.append(el('p','Toca las palabras en orden. Toca una elegida para quitarla.'));
      else content.append(el('p','¿Qué significa en este contexto?'));
      const answers=el('div',undefined,'km-answers');
      const help=el('details',undefined,'km-help');
      help.append(el('summary','Explicación de Kelffren'),el('p',q.tip),sound(q.tip,'es','Oír explicación'));
      page.append(content,answers,help);
      let answered=false;
      function resolve(ok){
        if(answered)return;
        answered=true;stop();
        if(!ok)misses++;
        const before=medals(state);
        saved=record(storage,state,id,ok,review);
        page.querySelector('header span').textContent=Math.min(5,daily(state))+'/5 hoy';
        sfx(ok?'correct':'wrong');
        const result=el('section',undefined,ok?'km-good':'km-again');
        result.setAttribute('role','status');
        result.append(el('strong',ok?'¡Bien hecho!':'Vamos a corregirlo'),el('h2',q.en),el('p',q.es),sound(q.en,'en','Oír la frase',.92));
        medals(state).forEach(([name,won],k)=>{
          if(won&&!before[k][1])result.append(el('strong','★ Nueva insignia · '+name));
        });
        content.replaceWith(result);answers.remove();help.open=true;
        page.append(btn(ok?(pos+1===queue.length?'Ver resultado':'Siguiente reto'):'Intentar de nuevo',()=>{
          if(ok)pos++;
          if(pos<queue.length)ask();else done();
        },'km-main'));
        box.closest('#scroll')?.scrollTo(0,0);
      }
      if(q.words){
        const built=el('div',undefined,'km-built'),bank=el('div',undefined,'km-bank');
        const check=btn('Comprobar',()=>resolve([...built.children].every((b,j)=>b.textContent===q.words[j])),'km-main');
        check.disabled=true;
        const mixed=shuffle(q.words);
        if(mixed.join(' ')===q.en)mixed.push(mixed.shift());
        for(const word of mixed){
          const piece=btn(word,()=>{
            (piece.parentElement===bank?built:bank).append(piece);
            check.disabled=!!bank.childElementCount;sfx('tap');
          });
          bank.append(piece);
        }
        answers.append(built,bank,check);
      }else{
        shuffle(q.choices).forEach((choice,k)=>{
          const b=btn(choice,()=>resolve(choice===q.choices[0]),'km-choice');
          b.prepend(el('span','ABC'[k]));answers.append(b);
        });
      }
    }
    function done(){
      delete box.dataset.studying;start('Resultado',map);sfx('finish');
      const card=el('div',undefined,'km-summary km-finish');
      card.append(el('small',review?'REPASO COMPLETO':'MISIÓN COMPLETA'),el('h2',review?'¡Lo recuperaste!':scenes[i][0]),
        el('span',queue.length+(queue.length===1?' reto superado':' retos superados')+' · '+misses+(misses===1?' reintento':' reintentos')),meter(5,5));
      card.append(trophy(5));
      page.append(card,el('h3','Lo que ya puedes decir'));
      const lines=review?queue.map(id=>exercises(Math.floor(id/5))[id%5]):[0,1,4].map(n=>exercises(i)[n]);
      for(const q of lines){
        const b=btn(q.en,()=>courseVoice(q.en,{owner:'mission'}),'km-line');
        b.prepend(icon('volume-2',18));b.append(el('small',q.es));page.append(b);
      }
      if(state.review.length)page.append(btn('Reforzar mis errores · '+state.review.length,()=>play(null,true)));
      const next=nextScene(state);
      page.append(btn(count(state)===scenes.length?'Practicar · '+scenes[next][0]:'Siguiente · '+scenes[next][0],()=>play(next),'km-main'),btn('Ver mis insignias',map));
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)celebrate(card,{pieces:28});
    }
    ask();
  }
  if(initial==null)map();else play(initial);
  return stop;
}
