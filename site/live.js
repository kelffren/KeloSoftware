// KELO live layer for the public shell: decorates the login (animated backdrop + community side panel, busy state,
// visible errors) without touching the auth flow. app.js keeps every call, redirect and session rule; this file only
// listens (submit in capture phase, attribute/text observers) and adds presentation. Data shown is real:
// the Academy catalogue shipped with the site and this browser's own Academy progress. No users or numbers are invented.
import {backdrop,brandPanel,presencePill,el} from './shared/kelo-ui/src/index.js';
import {academyProgress} from './core/community-home.js';

const $=id=>document.getElementById(id);

async function academyCatalog(){
  try{
    const [{original},{validateCatalog}]=await Promise.all([import('./academy/original.mjs'),import('./academy/engine.mjs')]);
    let extra=[];try{const r=await fetch(new URL('./academy/imported.json',import.meta.url));if(r.ok)extra=await r.json()}catch{}
    let courses;try{courses=validateCatalog([...original,...extra])}catch{courses=validateCatalog(original)}
    return {routes:courses.length,lessons:courses.reduce((n,c)=>n+c.lessons.length,0)};
  }catch{return null}
}

export function decorateLogin(){
  const welcome=$('welcome'),form=$('login');
  if(!welcome||!form||welcome.dataset.live)return;
  welcome.dataset.live='1';welcome.classList.add('live-login');
  welcome.prepend(backdrop());
  const academy=academyProgress();
  const footer=academy.mastered?presencePill('En este navegador ya dominas '+academy.mastered+(academy.mastered===1?' lección':' lecciones')):presencePill('Sé el primero de tu equipo en entrar hoy');
  const rows=[{icon:'users',text:'Oficina virtual: coincide con tu equipo en tiempo real'},{icon:'learning',text:'KELO Academy: rutas gratuitas dentro de KELO'},{icon:'sparkles',text:'KELO AI: tu asistente para ventas y operaciones'},{icon:'t-message',text:'WhatsApp, CRM y agenda en un solo lugar'}];
  const panel=brandPanel({eyebrow:'COMUNIDAD KELO',headline:'Un espacio vivo para todo tu equipo',subcopy:'Entra para ver quién está en línea, tus chats y lo que tu equipo va logrando.',rows,footer});
  panel.classList.add('login-community');
  welcome.append(panel);
  const academyRow=panel.querySelectorAll('.ku-brand-rows li')[1]?.lastChild;
  academyCatalog().then(c=>{if(c&&academyRow)academyRow.textContent='KELO Academy: '+c.routes+' rutas y '+c.lessons+' lecciones gratuitas'});
  // busy + error presentation
  const button=form.querySelector('button.primary')||form.querySelector('button');
  const error=el('p',undefined,'login-error');error.setAttribute('role','alert');error.hidden=true;form.append(error);
  let attempted=false;
  form.addEventListener('submit',()=>{attempted=true;error.hidden=true},true);
  form.addEventListener('input',()=>{error.hidden=true});
  if(button)new MutationObserver(()=>{
    const busy=button.disabled;form.classList.toggle('is-busy',busy);form.setAttribute('aria-busy',String(busy));
    if(!busy&&attempted&&!welcome.hidden){const text=($('status')?.textContent||'').trim();if(text){error.textContent=text;error.hidden=false}}
  }).observe(button,{attributes:true,attributeFilter:['disabled']});
}
decorateLogin();
