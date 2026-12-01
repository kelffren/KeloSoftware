import { windowList } from '../core/turbo-window.js';
import { scopedDraft } from '../core/turbo-session.js';
import { virtualThread } from '../core/turbo-thread.js';
import { connectWorkspace, startLive } from './modules/connect/index.js';
import { createMessageSync } from '../core/turbo-message-sync.js';
const messageSync=createMessageSync();
import { createNavigation } from './core/navigation.js';
import { createAuthState } from './core/auth-state.js';
import { createSessionStorage, authorized } from './core/session-storage.js';
import { adminMetrics as renderMetrics, drawAnalytics as renderCharts } from './modules/analytics/index.js';
import { request, loginIdentifier } from './core/api-client.js';
import { commercialWorkspace } from './commercial.js';
const base='https://ypsxzgblhgoadofzqdzc.supabase.co',pub='sb_publishable_QUp1EJ2AzpDkoWcniDeWoQ_u7FBhvlb';const $=id=>document.getElementById(id);let demo=false,demoMessages=[],account='',peer='',messages=[],generation=0,busy=false;const status=t=>$('status').textContent=t;
const sessionStorage=createSessionStorage({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)},status);const auth=createAuthState({storage:sessionStorage,requestToken:token=>request(base+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:pub,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:token})})});
const ensureSession=()=>auth.ensure();
async function enter(){mountTeam();$('adminMetrics').hidden=!admin();navigation.applyRole();showView(admin() && (location.hash==='#solicitudes-chat' || new URLSearchParams(location.search).get('view')!=='connect')?'admin':new URLSearchParams(location.search).get('view')==='connect'?'connect':'crm');$('key').value='';$('welcome').hidden=true;$('workspace').hidden=false;$('logout').hidden=false;$('add').disabled=true;status('Sesión activa');if(admin())accounts().catch(e=>status(e.message))}
async function restore(){try{const saved=auth.readSaved();if(!saved?.refresh_token)return;auth.setRemember(true);$('remember').checked=true;status('Abriendo tu espacio…');$('login').inert=true;await auth.renew(saved.refresh_token);await enter()}catch{auth.clear();status('Inicia sesión nuevamente')}finally{$('login').inert=false}}
const headers=()=>({apikey:pub,Authorization:'Bearer '+auth.token(),'Content-Type':'application/json'});
async function login(){const j=await request(base+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:pub,'Content-Type':'application/json'},body:JSON.stringify({email:loginIdentifier($('email').value),password:$('key').value})});if(!authorized(j.user))throw Error('Acceso no autorizado');return j}
async function api(path,body){await ensureSession();if(path==='accounts'&&!body)return request(base+'/rest/v1/kelo_accounts?select=id,label',{headers:headers()});if(path.endsWith('/messages')&&!body)return messageSync.read(generation+':'+path,async cursor=>request(base+'/rest/v1/kelo_messages?select=account,id,peer,body,direction,ts&account=eq.'+path.split('/')[1]+'&order=ts.desc,id.desc&limit=1000'+(cursor?'&ts=gte.'+encodeURIComponent(cursor):''),{headers:headers(),priority:'low'}));if(path.endsWith('/send')&&body){try{return await request(base+'/functions/v1/whatsapp-send',{method:'POST',headers:headers(),body:JSON.stringify({to:body.peer,text:body.body})})}catch(error){if(window.keloIsUncertain?.(error))await window.keloNoteUncertain?.({scope:'whatsapp-send',key:crypto.randomUUID(),reason:error.message});throw error}};throw Error('Operación no disponible');}
function button(parent,label,fn,active){const b=document.createElement('button');b.textContent=label;b.classList.toggle('active',!!active);b.onclick=()=>Promise.resolve().then(fn).catch(e=>status(e.message));parent?.append(b);return b}
async function health(){$('health').textContent='Supabase · Acceso privado'}
const draft=scopedDraft($('body'),window.sessionStorage);
const showPeers=windowList($('peers'),48);
const showContacts=windowList($('contactRows'),72);
const showThread=virtualThread($('chat'));
function render(){const peers=[...new Set(messages.map(m=>m.peer))];if(!peers.includes(peer))peer=peers.at(-1)||'';showPeers(peers.filter(p=>p.includes($('search').value)),p=>button(null,p,()=>{peer=p;render()},p===peer));$('contact').textContent=peer||'Sin conversaciones';draft.select(auth.userId(),account,peer);showThread(JSON.stringify([generation,account,peer]),messages.filter(m=>m.peer===peer),account?'Esperando mensajes reales':'Conecta un número para comenzar');$('reply').hidden=!peer;renderCRM();adminMetrics();drawAnalytics()}
async function refresh(){if((!auth.token()&&!demo)||!account||busy)return;busy=true;const g=generation;try{const m=await api('accounts/'+encodeURIComponent(account)+'/messages');if(g===generation && messages!==m){messages=m;render()}}finally{busy=false;if(g!==generation&&auth.token()&&account)refresh().catch(e=>status(e.message))}}
async function accounts(){const a=await api('accounts');if(!a.some(x=>x.id===account))account=a[0]?.id||'';$('tabs').replaceChildren();for(const x of a)button($('tabs'),x.label,async()=>{account=x.id;peer='';messages=[];generation++;render();await accounts()},x.id===account);render();await refresh()}
$('login').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{auth.setRemember($('remember').checked);auth.save(await login());await enter()}catch(e){auth.clear();status(e.message)}finally{b.disabled=false}};$('logout').onclick=async()=>{try{await connect.leave()}catch{} draft.clear();const token=auth.clear();messageSync.reset();crm.reset();connect.reset();$('analyticsCharts').replaceChildren();teamRows=[];assignmentRows=[];account='';peer='';messages=[];generation++;$('tabs').replaceChildren();render();$('workspace').hidden=true;$('welcome').hidden=false;$('logout').hidden=true;status('Sesión cerrada');if(token)try{await fetch(base+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:pub,Authorization:'Bearer '+token}})}catch{}};$('search').oninput=render;$('add').onclick=()=>$('connect').showModal();$('close').onclick=()=>$('connect').close();$('connect').onclose=()=>{$('token').value='';$('connectStatus').textContent=''};$('enroll').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const a=await api('accounts',{phoneId:$('phone').value,wabaId:$('waba').value,token:$('token').value});account=a.id;generation++;peer='';messages=[];$('connect').close();await accounts();status('Número registrado; falta probar recepción real')}catch(e){$('connectStatus').textContent=e.message}finally{b.disabled=false}};$('reply').onsubmit=async e=>{e.preventDefault();if(!peer)return;const submittedKey=draft.current(),text=$('body').value;const b=e.submitter;b.disabled=true;try{const sent=await api('accounts/'+encodeURIComponent(account)+'/send',{peer,body:text});if(sent.stored===false)throw Error('Meta aceptó el mensaje, pero no se guardó. No reenviar automáticamente.');draft.sent(submittedKey,text);status(demo?'Mensaje simulado · No enviado':'Aceptado por Meta');await refresh()}catch(e){status(e.message)}finally{b.disabled=false}};health();setInterval(()=>{if(!document.hidden && navigator.onLine && auth.token())refresh().catch(e=>status(e.message))},5000);
const navigation=createNavigation({getElement:$,getButtons:()=>document.querySelectorAll('[data-view]'),isAdmin:admin,onCRM:()=>crm.refresh(),onAdmin:()=>crm.refreshRequests(),onConnect:()=>connect.open(),onError:e=>status(e.message)});
function showView(name){return navigation.show(name)}
function renderCRM(){const counts=new Map();for(const m of messages)counts.set(m.peer,(counts.get(m.peer)||0)+1);const peers=[...counts.keys()];showContacts(peers.filter(p=>p.includes($('contactFilter').value)),p=>{const line=document.createElement('div');line.className='contact-row';const label=document.createElement('span');label.textContent=p+' · '+counts.get(p)+' mensajes';line.append(label);button(line,'Abrir conversación',()=>{peer=p;showView('inbox');render()});return line},'No hay contactos en el historial cargado.');$('detailPeer').textContent=peer||'Sin selección';$('detailStats').textContent=peer?(counts.get(peer)||0)+' mensajes en historial cargado':'Selecciona un contacto.';$('mPeers').textContent=account?peers.length:'—';$('mIn').textContent=account?messages.filter(m=>m.direction==='in').length:'—';$('mOut').textContent=account?messages.filter(m=>m.direction==='out').length:'—'}
navigation.bind();window.addEventListener('hashchange',()=>{if(location.hash==='#solicitudes-chat'&&admin())showView('admin')});$('contactFilter').oninput=renderCRM;

let teamRows=[], assignmentRows=[];
function admin(){return auth.isAdmin()}
function mountTeam(){let panel=$('teamPanel');if(!panel){panel=document.createElement('section');panel.id='teamPanel';$('adminView').append(panel);panel.innerHTML='<h3>Equipo comercial</h3><form id="teamForm" autocomplete="off"><input name="name" autocomplete="off" placeholder="Nombre" required><input name="email" type="text" autocomplete="off" placeholder="Usuario, teléfono o correo" required><input name="password" type="password" autocomplete="new-password" minlength="12" placeholder="Contraseña temporal" required><button>Crear vendedor</button></form><p id="teamNames"></p>';panel.querySelector('form').onsubmit=async e=>{e.preventDefault();try{await ensureSession();await request(base+'/functions/v1/kelo-team-create',{method:'POST',headers:headers(),body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});e.target.reset();await loadTeam();status('Vendedor creado')}catch(err){status(err.message)}}}panel.hidden=!admin();if(admin())loadTeam().catch(e=>status(e.message))}
async function loadTeam(){await ensureSession();teamRows=await request(base+'/rest/v1/kelo_team?select=user_id,display_name,active',{headers:headers()});assignmentRows=await request(base+'/rest/v1/kelo_assignments?select=account,peer,seller_id',{headers:headers()});$('teamNames').textContent=teamRows.map(t=>t.display_name).join(' · ')||'Sin vendedores';adminMetrics();drawAnalytics()}
function adminMetrics(){renderMetrics({$,admin,teamRows,assignmentRows,account,messages})}
function drawAnalytics(){renderCharts({$,admin,assignmentRows,account,messages})}
const crm=commercialWorkspace({
  actor:()=>auth.userId(),
  rpc: async(name, data={}, owner)=>{
    await ensureSession();
    if(owner && auth.userId()!==owner)throw Error('Sesión cambiada');
    const endpoint=base+'/rest/v1/rpc/kelo_crm_'+name;
    const opts={method:'POST',headers:headers(),body:JSON.stringify(data)};
    if(name==='my_rejection'||name==='reject'||name==='action'||name==='action_once')return request(endpoint,opts);
    const all=[];
    for(let offset=0;;offset+=250){
      const page=await request(endpoint+'?limit=250&offset='+offset,opts);
      all.push(...page);
      if(page.length<250)return all;
    }
  },
  send: async data=>{await ensureSession();try{return await request(base+'/functions/v1/kelo-crm-send',{method:'POST',headers:headers(),body:JSON.stringify(data)})}catch(error){if(window.keloIsUncertain?.(error))await window.keloNoteUncertain?.({scope:'crm-send',key:String(data.request_id||crypto.randomUUID()),reason:error.message});throw error}},
  admin, team:()=>teamRows.filter(t=>t.active), status
});
const connect=connectWorkspace({
  rpc: async(action, data={})=>{
    await ensureSession();
    return request(base+'/rest/v1/rpc/kelo_connect',{method:'POST',headers:headers(),body:JSON.stringify({p_action:action,p_data:data})});
  },
  upload: async(path, file)=>{
    await ensureSession();
    const response=await fetch(base+'/storage/v1/object/kelo-connect/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{apikey:pub,Authorization:'Bearer '+auth.token(),'content-type':file.type||'application/octet-stream','x-upsert':'false'},body:file});
    if(!response.ok){const payload=await response.json().catch(()=>({}));throw Error(payload.message||payload.error||'No se pudo subir el archivo')}
  },
  download: async path=>{
    await ensureSession();
    const response=await fetch(base+'/storage/v1/object/authenticated/kelo-connect/'+path.split('/').map(encodeURIComponent).join('/'),{headers:{apikey:pub,Authorization:'Bearer '+auth.token()}});
    if(!response.ok)throw Error('Archivo no disponible');
    return response.blob();
  },
  status,
  live:onChange=>startLive({base,apikey:pub,token:()=>auth.token(),onChange})
});
restore();
