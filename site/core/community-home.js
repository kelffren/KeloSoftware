import {activityFeed,avatar,avatarStack,backdrop,emptyState,greeting,liveCounter,presencePill,skeleton} from '../shared/kelo-ui/src/index.js';
export const demoEnabled = false;
const titles = {claim:'Un vendedor solicitó un chat',approve:'Solicitud de chat aprobada',assign:'Chat asignado',schedule:'Seguimiento programado',complete:'Seguimiento completado'};
export function node(tag,text) {
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  return el;
}
export function action(label,run) {
  const btn=node('button',label);btn.type='button';btn.onclick=async()=>{
    btn.disabled=true;
    try{await run()}finally{btn.disabled=false}
  };return btn;
}
// Visual layer: @kelo/ui community components (site/shared copy). Only real data from kelo_home and this browser's Academy progress.
const ICONS={claim:'t-message',approve:'done',assign:'user',schedule:'clock-3',complete:'t-circleCheck'};
/** Real Academy progress stored by this browser (no network, no other users). */
export function academyProgress(storage=globalThis.localStorage){
  try{const s=JSON.parse(storage?.getItem('kelo-academy-guest-v1')||'null');const lessons=Object.values(s?.lessons||{});return {mastered:lessons.filter(l=>l?.mastered).length,started:lessons.length}}catch{return {mastered:0,started:0}}
}
export function homeSkeleton(root){
  const wrap=node('div');wrap.className='community-home community-loading';wrap.setAttribute('aria-busy','true');
  const label=node('span','Cargando tu comunidad…');label.className='sr-only';wrap.append(label);
  for(const cls of ['home-next','home-team','home-feed']){const a=node('article');a.className=cls+' skeleton-card';a.setAttribute('aria-hidden','true');for(const w of ['40%','85%','60%'])a.append(skeleton({width:w,height:14}));wrap.append(a)}
  root.replaceChildren(wrap);
}
export function drawHome(root,data,handlers){
  const team=(data.team||[]).filter(n=>String(n||'').trim()),activity=data.activity||[],academy=academyProgress();
  const panel=node('section');panel.className='community-home';
  const hello=node('div');hello.className='home-hello';
  const greet=node('p',greeting());greet.className='home-greeting';
  hello.append(greet,team.length?presencePill(team.length===1?'1 persona en tu equipo':team.length+' personas en tu equipo'):presencePill('Sé el primero de tu equipo'));
  const next=node('article');next.className='home-next';
  next.append(backdrop(),node('h2',data.title),node('p',data.description),action(data.primary,handlers.primary));
  const people=node('article');people.className='home-team';people.append(node('h2','Tu equipo'));
  const stack=avatarStack(team,{max:6,label:'Tu equipo'});
  if(stack){const list=node('ul');list.className='home-people';for(const name of team.slice(0,8)){const li=node('li');li.append(avatar(name,{size:30}),document.createTextNode(name));list.append(li)}people.append(stack,list)}
  else people.append(emptyState({icon:'users',title:'Sé el primero',description:'Todavía no hay miembros en el directorio.',compact:true}));
  people.append(action('Abrir chat del equipo',handlers.team));
  const pulse=node('div');pulse.className='home-counters';
  pulse.append(liveCounter(team.length,'miembros del equipo',{icon:'users'}),liveCounter(activity.length,'novedades recientes',{icon:'sparkles'}),liveCounter(academy.mastered,'lecciones dominadas en este navegador',{icon:'learning'}));
  if(data.requests)pulse.append(liveCounter(data.requests,'solicitudes pendientes',{icon:'t-message'}));
  const feed=node('article');feed.className='home-feed';feed.append(node('h2','Actividad reciente'));
  const items=activity.map(item=>({text:item.text||titles[item.kind]||'Actividad comercial',at:item.at,icon:ICONS[item.kind]||'sparkles',tone:item.kind==='complete'?'gold':item.kind==='claim'?'info':''}));
  if(academy.mastered)items.push({text:'Llevas '+academy.mastered+(academy.mastered===1?' lección dominada':' lecciones dominadas')+' en KELO Academy',icon:'achievements',tone:'gold'});
  feed.append(activityFeed(items,{max:8})||emptyState({icon:'inbox',title:'Aquí aparecerán las novedades de tus conversaciones.',description:'Cuando tu equipo atienda chats o completes lecciones, lo verás en este muro.',compact:true}));
  panel.append(hello,next,people,pulse,feed);root.replaceChildren(panel);
}
export function homeAction(data,boss){
  const c=data.candidate;
  if(boss && data.requests) return {title:'Solicitudes de chat',description:data.requests+' pendientes de revisión.',primary:'Revisar solicitudes',route:'admin'};
  if(c?.mine)return {title:c.label,description:'Tienes una conversación asignada.',primary:'Continuar mi chat',route:'open'};
  if(c && !boss)return {title:c.label,description:c.requested?'Tu solicitud está pendiente de aprobación.':'Esta conversación está disponible para ti.',primary:c.requested?'Ver mi solicitud':'Solicitar este chat',route:c.requested?'open':'claim'};
  return boss?{title:'Tu espacio de administración',description:'Estás al día con las solicitudes de chat.',primary:'Abrir administración',route:'admin'}:
    {title:'Conoce a tu equipo',description:'Puedes presentarte mientras llega la próxima oportunidad.',primary:'Presentarme al equipo',route:'connect'};
}
