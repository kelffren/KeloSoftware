import {base,pub} from './seller-config.js';

export const products=['m5','m10','m20','m30','m40','m50','m60','d1','d2','d3','d7','d14','d30'];
export const label=sku=>({d1:'1 día',d2:'2 días',d3:'3 días',d7:'1 semana',d14:'2 semanas',d30:'Mensual · 30 días'}[sku]||sku.slice(1)+' min');
export const money=cents=>'$'+(cents/100).toFixed(2);
export async function rpc(action,data={},token=''){
  const headers={apikey:pub,'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  const r=await fetch(base+'/rest/v1/rpc/kelo_study_time',{method:'POST',headers,
    body:JSON.stringify({action,data}),signal:AbortSignal.timeout(12000),keepalive:action==='tick'});
  if(!r.ok)throw Error(r.status===401?'Vuelve a iniciar sesión en KELO.':'No se confirmó la operación. Actualiza el saldo antes de repetirla.');
  return r.json();
}

export function remaining(state,seconds=0){
  const day=Math.max(0,state.config.daily*60-state.today);
  const week=Math.max(0,state.config.weekly*60-state.week);
  const free=Math.min(day,week),take=Math.min(free,seconds);
  return {day:day-take,week:week-take,available:Math.max(0,free+state.reward+state.paid-seconds)};
}
export function node(tag,text,cls){
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
export function button(text,onClick,cls){
  const b=node('button',text,cls);b.type='button';b.onclick=onClick;return b;
}
export function sheet(title){
  if(!document.querySelector('#studyCSS')){
    const link=node('link');link.id='studyCSS';link.rel='stylesheet';link.href=new URL('study-time.css',import.meta.url);
    document.head.append(link);
  }
  const d=node('dialog',null,'study-panel');
  d.setAttribute('aria-label',title);
  const head=node('header'),body=node('section'),note=node('div',null,'st-notice');
  note.setAttribute('role','status');
  const close=button('×',()=>d.close());close.setAttribute('aria-label','Cerrar');
  head.append(node('strong',title),close);
  d.append(head,note,body);document.body.append(d);
  return {d,body,note,close};
}
