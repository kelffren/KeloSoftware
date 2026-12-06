// KELO live layer for the public shell: busy state and visible errors on the login, without touching the auth flow.
// app.js keeps every call, redirect and session rule; this file only listens (submit in capture phase, attribute
// observers) and adds presentation. The Dark Connect visuals (art, fog, light, status pill) live in dark-connect.js.
import {el} from './shared/kelo-ui/src/index.js';

const $=id=>document.getElementById(id);

export function decorateLogin(){
  const welcome=$('welcome'),form=$('login');
  if(!welcome||!form||welcome.dataset.live)return;
  welcome.dataset.live='1';welcome.classList.add('live-login');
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
