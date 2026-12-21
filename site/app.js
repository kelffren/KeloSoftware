import { enableMobile, disableMobile } from './core/reservation-reminders.js';
import {mountApiCenter} from './core/api-center.js';
import {mountSalesCoach} from './core/sales-coach.js?v=sin-guia-ventas-1';
import {mountComputerPower} from './core/computer-power.js';
import {drawHome,homeAction,demoEnabled,homeSkeleton} from './core/community-home.js';
import { windowList } from './core/turbo-window.js';
import { scopedDraft } from './core/turbo-session.js';
import { virtualThread } from './core/turbo-thread.js';
import {createMessageSync} from './core/turbo-message-sync.js';
const messageSync=createMessageSync();
import { createNavigation } from './core/navigation.js?v=clear-menus-1';
import { createAuthState } from './core/auth-state.js';
import { createSessionStorage, authorized } from './core/session-storage.js';
import { adminMetrics as renderMetrics, drawAnalytics as renderCharts } from './modules/analytics/index.js';
import { request, loginIdentifier } from './core/api-client.js';
import { bindWhatsappConnect } from './core/whatsapp-connect.js';
import { commercialWorkspace } from './commercial.js?v=formularios-3-1';
import { openHojaCrm } from './dashboard/hoja-crm.mjs?v=hoja-2';
import { mountMeetDock } from './core/meet-float.js';
import {base,pub,candidateSessionKey} from './core/seller-config.js';
import {mountRequests} from './core/seller-requests.js';
import {createSellerWithRole,promoteSellerToAdmin} from './core/team-create.js?v=vendedor-admin-1';
let refreshRequests;
const $=id=>document.getElementById(id);let demo=false,demoMessages=[],account='',peer='',messages=[],generation=0,busy=false;const status=t=>$('status').textContent=t;
const sessionStorage=createSessionStorage({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)},status);const auth=createAuthState({storage:sessionStorage,onToken:token=>{try{if(token)window.sessionStorage.setItem('kelo.office.access',token);else window.sessionStorage.removeItem('kelo.office.access')}catch{}},requestToken:token=>request(base+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:pub,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:token})})});
const computerPanels=['homeComputerPower','adminComputerPower'].map(id=>mountComputerPower($(id),{isAdmin:()=>auth.isAdmin(),readState:()=>computerRequest('/status'),sendCommand:body=>computerRequest('/commands',body)}));
async function computerRequest(path,body){
 await ensureSession();
 if(!auth.isAdmin())throw Error('Solo el propietario puede controlar el equipo');
 const response=await fetch('https://kelo-software-inbox.onrender.com/computer-api'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth.token(),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(20000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(data.error||'No se pudo confirmar la orden. Actualiza la conexión antes de repetirla.');
 return data;
}
const ensureSession=()=>auth.ensure();
const salesCoach=mountSalesCoach({auth,ensureSession});
const apiCenter=mountApiCenter({auth,ensureSession});
$('logout').addEventListener('click',()=>apiCenter.reset());
$('logout').addEventListener('click',()=>salesCoach.reset());
const updateSessionKey='kelo-update-session-v1';
window.addEventListener('kelo:before-update',e=>{
  if($('workspace').hidden)return;
  if(!$('remember').checked||busy||meet.isLive()||document.querySelector('form button:disabled,dialog[open]')){e.preventDefault();return}
  try{window.sessionStorage.setItem(updateSessionKey,JSON.stringify({user:auth.userId(),view:document.querySelector('[data-view][aria-current="page"]')?.dataset.view,account,peer,scroll:window.scrollY,at:Date.now()}))}catch{e.preventDefault()}
});
function readUpdateSession(){try{const s=JSON.parse(window.sessionStorage.getItem(updateSessionKey)||'null');window.sessionStorage.removeItem(updateSessionKey);return s&&s.user===auth.userId()&&Date.now()-s.at<600000?s:null}catch{return null}}
async function enter(){$('studyAdmin').hidden=!admin();const saved=readUpdateSession();mountTeam();computerPanels.forEach(panel=>panel.reset());$('adminMetrics').hidden=!admin();navigation.applyRole();showView(admin()&&location.hash==='#solicitudes-chat'?'admin':'home');$('key').value='';$('welcome').hidden=true;$('workspace').hidden=false;$('logout').hidden=false;$('add').disabled=false;status('Sesión activa');if(new URLSearchParams(location.search).get('keloAI')==='embed')$('openKeloAI')?.click();if(saved?.view&&document.querySelector('[data-view="'+CSS.escape(saved.view)+'"]:not([hidden])'))showView(saved.view);if(admin()){if(saved?.account)account=saved.account;try{await accounts();if(saved?.account===account&&messages.some(m=>m.peer===saved.peer)){peer=saved.peer;render()}}catch(e){status('WhatsApp: '+e.message)}}if(saved)requestAnimationFrame(()=>window.scrollTo(0,saved.scroll||0));if(location.hash==='#agenda-recordatorios'){showView('crm');$('crmFilter').value='agenda';$('crmFilter').dispatchEvent(new Event('change'))}}
async function restore(){try{const saved=auth.readSaved();if(!saved?.refresh_token)return;auth.setRemember(true);$('remember').checked=true;status('Abriendo tu espacio…');$('login').inert=true;await auth.renew(saved.refresh_token);await enter()}catch{auth.clear();status('Inicia sesión nuevamente')}finally{$('login').inert=false}}
const headers=()=>({apikey:pub,Authorization:'Bearer '+auth.token(),'Content-Type':'application/json'});
async function login(){const j=await request(base+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:pub,'Content-Type':'application/json'},body:JSON.stringify({email:loginIdentifier($('email').value),password:$('key').value})});if(!authorized(j.user)){if(j.user.role==='kelo_candidate'){window.sessionStorage.setItem(candidateSessionKey,j.refresh_token);location.assign('./registro/?sesion=1')}throw Error('Acceso pendiente de autorización')}return j}
async function api(path,body){await ensureSession();if(path==='accounts'&&!body)return request(base+'/rest/v1/kelo_accounts?select=id,label',{headers:headers()});if(path.endsWith('/messages')&&!body)return messageSync.read(generation+':'+path,async cursor=>request(base+'/rest/v1/kelo_messages?select=account,id,peer,body,direction,ts&account=eq.'+path.split('/')[1]+'&order=ts.desc,id.desc&limit=1000'+(cursor?'&ts=gte.'+encodeURIComponent(cursor):''),{headers:headers(),priority:'low'}));if(path.endsWith('/send')&&body){try{return await request(base+'/functions/v1/whatsapp-send',{method:'POST',headers:headers(),body:JSON.stringify({to:body.peer,text:body.body})})}catch(error){if(window.keloIsUncertain?.(error))await window.keloNoteUncertain?.({scope:'whatsapp-send',key:crypto.randomUUID(),reason:error.message});throw error}};throw Error('Operación no disponible');}
function button(parent,label,fn,active){const b=document.createElement('button');b.textContent=label;b.classList.toggle('active',!!active);b.onclick=()=>Promise.resolve().then(fn).catch(e=>status(e.message));parent?.append(b);return b}
async function health(){$('health').textContent='Supabase · Acceso privado'}
const draft=scopedDraft($('body'),window.sessionStorage);
const showPeers=windowList($('peers'),82);
const showContacts=windowList($('contactRows'),72);
const showThread=virtualThread($('chat'));
const buyerLabels = new Map();
const buyerLabel = phone => buyerLabels.get(phone) || 'Ficha pendiente';
function matchesBuyer(phone, query) {
  return buyerLabel(phone).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) ||
    (admin() && phone.includes(query.trim()));
}

// Conversaciones premium (imagen B adaptada): último mensaje, hora corta,
// Filtros del fundador: Todos (clientes privados), Chat interno (Equipo)
// y Tus Chat (WhatsApp asignados a ti en kelo_assignments).
let ibFilter='all';
function ibWhen(m){if(!m)return'';const t=Number(m.ts),d=new Date(t>1e12?t:t*1000),now=new Date(),day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()),diff=Math.round((day(now)-day(d))/864e5);if(diff===0)return d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});if(diff===1)return'Ayer';return d.toLocaleDateString([],{day:'numeric',month:'short'})}
function ibSummary(){const map=new Map();for(const m of messages){let x=map.get(m.peer);if(!x){x={peer:m.peer,last:m,pending:0,seenOut:false};map.set(m.peer,x)}if(!x.seenOut){if(m.direction==='out')x.seenOut=true;else x.pending++}}return[...map.values()]}
const ibInitials=name=>name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'K';
function ibRow(x){const name=buyerLabel(x.peer),b=document.createElement('button');b.type='button';b.className='ib-row'+(x.peer===peer?' active':'');if(x.peer===peer)b.setAttribute('aria-current','true');
const ava=document.createElement('span');ava.className='ib-ava';ava.textContent=ibInitials(name);
const main=document.createElement('span');main.className='ib-main';
const strong=document.createElement('strong');strong.textContent=name;
const prev=document.createElement('small');prev.textContent=(x.last.direction==='out'?'✓✓ ':'')+(x.last.body||'');
main.append(strong,prev);
const meta=document.createElement('span');meta.className='ib-meta';
const time=document.createElement('time');time.textContent=ibWhen(x.last);meta.append(time);
if(x.pending){const badge=document.createElement('b');badge.className='ib-badge';badge.textContent=x.pending;badge.title=x.pending+' sin responder';meta.append(badge)}

b.append(ava,main,meta);
b.onclick=()=>{peer=x.peer;$('inboxView').classList.add('ib-open');render()};
return b}
async function loadBuyerLabels(rows, currentGeneration) {
  if (!admin()) return false;
  const missing = [...new Set(rows.map(message => message.peer))].filter(phone => !buyerLabels.has(phone));
  if (!missing.length) return false;
  const labels = await request(base+'/rest/v1/rpc/kelo_inbox_buyer_labels', {
    method:'POST', headers:headers(), body:JSON.stringify({p_account:account,p_peers:missing})
  });
  if (generation !== currentGeneration) return false;
  for (const entry of labels) buyerLabels.set(entry.peer,entry.label);
  return labels.length > 0;
}
function render(){const peers=[...new Set(messages.map(m=>m.peer))];if(!peers.includes(peer))peer=peers.at(-1)||'';const ibMine=new Set(assignmentRows.filter(r=>r.account===account&&r.seller_id===auth.userId()).map(r=>r.peer));const ibAll=ibSummary(),ibShown=ibAll.filter(x=>matchesBuyer(x.peer,$('search').value)&&(ibFilter==='all'||ibMine.has(x.peer)));showPeers(ibShown,ibRow);$('ibMineCount').textContent=ibAll.filter(x=>ibMine.has(x.peer)).length||'';$('peersEmpty').hidden=ibShown.length>0;$('peersEmpty').textContent=ibFilter==='mine'?'Todavía no tienes chats de WhatsApp asignados.':'Sin conversaciones con ese nombre o número.';$('ibAvatar').textContent=peer?ibInitials(buyerLabel(peer)):'';$('contact').textContent=peer?buyerLabel(peer):'Sin conversaciones';$('openBuyerProfile').hidden=!admin()||!buyerLabels.has(peer);draft.select(auth.userId(),account,peer);showThread(JSON.stringify([generation,account,peer]),messages.filter(m=>m.peer===peer),account?'Esperando mensajes reales':'Conecta un número para comenzar');$('reply').hidden=!peer;renderCRM();adminMetrics();drawAnalytics()}
async function refresh(){if((!auth.token()&&!demo)||!account||busy)return;busy=true;const g=generation;try{const m=await api('accounts/'+encodeURIComponent(account)+'/messages');if(g!==generation)return;if(messages!==m){messages=m;render()}if(await loadBuyerLabels(m,g))render()}finally{busy=false;if(g!==generation&&auth.token()&&account)refresh().catch(e=>status(e.message))}}
async function loadAssignments(){try{assignmentRows=await request(base+'/rest/v1/kelo_assignments?select=account,peer,seller_id',{headers:headers()});render()}catch{/* sin permiso de lectura: Tus Chat queda vacío */}}
async function accounts(){loadAssignments();const a=await api('accounts');if(!a.some(x=>x.id===account))account=a[0]?.id||'';$('tabs').replaceChildren();for(const x of a)button($('tabs'),/cloud api|whatsapp/i.test(x.label)?'Kelo Software':x.label,async()=>{account=x.id;peer='';messages=[];generation++;buyerLabels.clear();$('ibAccountMenu').hidden=true;render();await accounts()},x.id===account);const ibCur=a.find(x=>x.id===account);$('ibAccountName').textContent=!ibCur||/cloud api|whatsapp/i.test(ibCur.label)?'Kelo Software':ibCur.label;render();await refresh()}
$('login').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{auth.setRemember($('remember').checked);auth.save(await login());await enter()}catch(e){auth.clear();status(e.message)}finally{b.disabled=false}};$('logout').onclick=async()=>{await disableMobile().catch(()=>{});try{window.sessionStorage.removeItem(updateSessionKey)}catch{}connect?.reset();draft.clear();homeEpoch++;homeSignature='';$('communityBody').replaceChildren();refreshRequests?.reset();const token=auth.clear();computerPanels.forEach(panel=>panel.reset());messageSync.reset();crm.reset();$('analyticsCharts').replaceChildren();teamRows=[];assignmentRows=[];if($('teamPanel')){$('teamPanel').hidden=true;$('teamForm').reset();$('teamNames').replaceChildren()}account='';peer='';messages=[];generation++;buyerLabels.clear();$('tabs').replaceChildren();render();$('workspace').hidden=true;$('welcome').hidden=false;$('logout').hidden=true;status('Sesión cerrada');if(token)try{await fetch(base+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:pub,Authorization:'Bearer '+token}})}catch{}};$('search').oninput=render;document.querySelectorAll('.ib-filters button').forEach(b=>b.onclick=()=>{if(b.dataset.filter==='internal'){document.querySelector('[data-view="connect"]')?.click();return}ibFilter=b.dataset.filter;document.querySelectorAll('.ib-filters button').forEach(x=>x.classList.toggle('active',x===b));render()});$('ibBack').onclick=()=>$('inboxView').classList.remove('ib-open');$('ibAccountBtn').onclick=()=>{const m=$('ibAccountMenu');m.hidden=!m.hidden;$('ibAccountBtn').setAttribute('aria-expanded',String(!m.hidden))};
$('ibNewChat').onclick=()=>{document.querySelector('.ib-filters [data-filter="all"]')?.click();$('search').value='';render();$('search').focus({preventScroll:false});$('search').scrollIntoView({behavior:'smooth',block:'center'})};
$('ibSliders').onclick=()=>{const order=['all','mine'],next=order[(order.indexOf(ibFilter)+1)%order.length];document.querySelector('.ib-filters [data-filter="'+next+'"]')?.click()};
$('add').onclick=()=>$('connect').showModal();$('close').onclick=()=>$('connect').close();$('connect').onclose=()=>{$('token').value='';$('connectStatus').textContent=''};$('enroll').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const a=await api('accounts',{phoneId:$('phone').value,wabaId:$('waba').value,token:$('token').value});account=a.id;generation++;buyerLabels.clear();peer='';messages=[];$('connect').close();await accounts();status('Número registrado; falta probar recepción real')}catch(e){$('connectStatus').textContent=e.message}finally{b.disabled=false}};$('reply').onsubmit=async e=>{e.preventDefault();if(!peer)return;const submittedKey=draft.current(),text=$('body').value;const b=e.submitter;b.disabled=true;try{const sent=await api('accounts/'+encodeURIComponent(account)+'/send',{peer,body:text});if(sent.stored===false)throw Error('Meta aceptó el mensaje, pero no se guardó. No reenviar automáticamente.');draft.sent(submittedKey,text);status(demo?'Mensaje simulado · No enviado':'Aceptado por Meta');await refresh()}catch(e){status(e.message)}finally{b.disabled=false}};health();setInterval(()=>{if(!document.hidden && navigator.onLine && auth.token())refresh().catch(e=>status(e.message))},5000);
const navigation=createNavigation({getElement:$,getButtons:()=>document.querySelectorAll('[data-view]'),isAdmin:admin,onHome:refreshHome,onCRM:()=>crm.refresh(),onAdmin:()=>Promise.all([crm.refreshRequests(),loadTeam()]),onConnect:openConnect,onError:e=>status(e.message)});
// La pantalla completa de Ventas ya no existe (orden del fundador
// 2026-12-13): cualquier ruta vieja a 'crm' despliega la hoja de Vender
// sobre la pantalla actual, igual que Contabilidad.
function showView(name){if(name==='crm'){if(openHojaCrm('Vender','Clientes, reservas y agenda comercial','vender'))crm.refresh().catch(e=>status(e.message));return true}return navigation.show(name)}
$('openBuyerProfile').onclick=async()=>{
  const g=generation,phone=peer;
  try {
    const id=await crm.lookup(account,phone);
    if(g!==generation || phone!==peer || !id)return;
    showView('crm');
    await Promise.resolve();
    await crm.openBuyer(id);
  }catch(error){status(error.message)}
};
function renderCRM(){const counts=new Map();for(const m of messages)counts.set(m.peer,(counts.get(m.peer)||0)+1);const peers=[...counts.keys()];showContacts(peers.filter(p=>matchesBuyer(p,$('contactFilter').value)),p=>{const line=document.createElement('div');line.className='contact-row';const label=document.createElement('span');label.textContent=buyerLabel(p)+' · '+counts.get(p)+' mensajes';line.append(label);button(line,'Abrir conversación',()=>{peer=p;showView('inbox');render()});return line},'No hay contactos en el historial cargado.');$('detailPeer').textContent=peer?buyerLabel(peer)+(admin()?' · '+peer:''):'Sin selección';$('detailStats').textContent=peer?(counts.get(peer)||0)+' mensajes en historial cargado':'Selecciona un contacto.';$('mPeers').textContent=account?peers.length:'—';$('mIn').textContent=account?messages.filter(m=>m.direction==='in').length:'—';$('mOut').textContent=account?messages.filter(m=>m.direction==='out').length:'—'}
navigation.bind();window.addEventListener('hashchange',()=>{if(location.hash==='#solicitudes-chat'&&admin())showView('admin')});$('contactFilter').oninput=renderCRM;

let teamRows=[], assignmentRows=[];
function admin(){return auth.isAdmin()}
function mountTeam(){let panel=$('teamPanel');if(!panel){panel=document.createElement('section');panel.id='teamPanel';panel.style.cssText='background:white;border:1px solid #e1e6eb;border-radius:16px;padding:18px;margin:16px 0';$('solicitudes-chat').after(panel);panel.innerHTML='<div class="eyebrow">KELO ADMIN CENTER</div><div style="margin-top:20px"><span class="eyebrow">ADMINISTRACIÓN / DIRECTORIO</span><h1 style="margin:8px 0">Gestión de vendedores</h1><p>Administra las incorporaciones y consulta el estado del equipo registrado.</p><div class="metric-grid"><div>Registrados<strong id="teamTotal">—</strong></div><div>Activos<strong id="teamActive">—</strong></div><div>Inactivos<strong id="teamInactive">—</strong></div></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin:16px 0"><input id="teamSearch" placeholder="Buscar por nombre" aria-label="Buscar vendedor"><select id="teamFilter" aria-label="Estado"><option value="">Todos los estados</option><option value="active">Activos</option><option value="inactive">Inactivos</option></select><button id="teamRefresh" type="button">Actualizar</button></div><div id="teamNames" style="display:grid;gap:8px" aria-live="polite"></div><h2 style="margin-top:24px">Nuevo vendedor</h2><form id="teamForm" autocomplete="off" style="display:grid;gap:12px;max-width:560px"><label>Nombre<input name="name" autocomplete="off" placeholder="Nombre completo" required></label><label>Usuario, teléfono o correo<input name="email" type="text" autocomplete="off" minlength="2" placeholder="Ej. A1" required></label><label>Contraseña temporal<input name="password" type="password" autocomplete="new-password" minlength="12" placeholder="Mínimo 12 caracteres" required></label><label>Permiso<select name="permission" id="teamPermission"><option value="seller" selected>Vendedor</option><option value="admin">Administrador</option></select><small>Administrador puede gestionar vendedores y accesos.</small></label><button type="button" id="teamGenerate">Generar contraseña</button><button type="button" id="teamCopy">Copiar contraseña</button><button class="primary">Crear vendedor</button><p id="teamResult" role="status"></p><button type="button" id="teamRetryAdmin" hidden>Reintentar dar permiso de administrador</button></form></div>';const form=$('teamForm');$('teamSearch').oninput=renderTeamDirectory;$('teamFilter').onchange=renderTeamDirectory;$('teamRefresh').onclick=()=>loadTeam().catch(e=>$('teamResult').textContent=e.message);$('teamGenerate').onclick=()=>{form.elements.password.value='K!'+Array.from(crypto.getRandomValues(new Uint8Array(18)),x=>x.toString(16).padStart(2,'0')).join('');$('teamResult').textContent='Contraseña generada'};$('teamCopy').onclick=async()=>{try{if(!form.elements.password.value)throw Error('Genera o introduce una contraseña');await navigator.clipboard.writeText(form.elements.password.value);$('teamResult').textContent='Contraseña copiada'}catch(e){$('teamResult').textContent=e.message}};let pendingAdminId=null;const teamEdit=body=>request(base+'/functions/v1/kelo-team-edit',{method:'POST',headers:headers(),body:JSON.stringify(body)});const promote=id=>teamEdit({id,action:'manage',operation:'promote'});const getSeller=id=>teamEdit({id,action:'get'});$('teamRetryAdmin').onclick=async()=>{if(!pendingAdminId)return;const retry=$('teamRetryAdmin');retry.disabled=true;$('teamResult').textContent='Dando permiso de administrador…';try{await ensureSession();await promoteSellerToAdmin({id:pendingAdminId,promote,getSeller});pendingAdminId=null;retry.hidden=true;$('teamResult').textContent='Permiso de administrador dado y verificado';await loadTeam()}catch(err){$('teamResult').textContent='Sigue como vendedor: el permiso de administrador falló ('+err.message+'). Puedes reintentarlo aquí o desde Editar.'}finally{retry.disabled=false}};form.onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;const role=form.elements.permission.value;const payload=Object.fromEntries(new FormData(form));delete payload.permission;$('teamResult').textContent=role==='admin'?'Creando vendedor como administrador…':'Creando vendedor…';try{await ensureSession();const result=await createSellerWithRole({role,payload,create:data=>request(base+'/functions/v1/kelo-team-create',{method:'POST',headers:headers(),body:JSON.stringify(data)}),list:async()=>(await teamEdit({action:'list'})).rows||[],promote,getSeller});form.reset();if(role!=='admin'){$('teamResult').textContent='Vendedor creado'}else if(result.admin){pendingAdminId=null;$('teamRetryAdmin').hidden=true;$('teamResult').textContent='Vendedor creado como administrador'}else{pendingAdminId=result.id;$('teamRetryAdmin').hidden=!result.id;$('teamResult').textContent='Vendedor creado, pero quedó como vendedor: el permiso de administrador falló ('+result.error+').'+(result.id?' Reinténtalo con el botón de abajo, sin recrear la cuenta.':' Dale el permiso desde Editar en su tarjeta.')}await loadTeam()}catch(err){$('teamResult').textContent=err.message}finally{b.disabled=false}}}if(admin()){refreshRequests??=mountRequests(panel,{ensure:ensureSession,headers,reload:loadTeam,active:()=>admin()&&!demo});refreshRequests.refresh()}panel.hidden=!admin();if(!admin()){$('teamForm').reset();$('teamNames').replaceChildren()}else loadTeam().catch(e=>status(e.message))}
function renderTeamDirectory(){if(!admin())return;const q=$('teamSearch').value.toLowerCase(),f=$('teamFilter').value;const rows=$('teamNames');rows.replaceChildren();$('teamTotal').textContent=teamRows.length;$('teamActive').textContent=teamRows.filter(t=>t.active).length;$('teamInactive').textContent=teamRows.filter(t=>!t.active).length;for(const t of teamRows.filter(t=>(t.display_name||'').toLowerCase().includes(q)&&(!f||(f==='active')===!!t.active))){const card=document.createElement('div');card.style.cssText='display:flex;align-items:center;gap:12px;border:1px solid #e1e6eb;border-radius:12px;padding:12px';const avatar=document.createElement('strong');avatar.style.cssText='background:#edf4f2;color:#087f69;border-radius:50%;width:42px;height:42px;display:grid;place-items:center;flex-shrink:0';avatar.textContent=(t.display_name||'?').slice(0,2).toUpperCase();const name=document.createElement('span');name.textContent=t.display_name||'Sin nombre';name.style.flex='1';const state=document.createElement('small');state.textContent=t.active?'Activo':'Inactivo';const edit=document.createElement('button');edit.type='button';edit.textContent='Editar';edit.onclick=()=>openSellerEditor(t.user_id);card.append(avatar,name,state,edit);rows.append(card)}if(!rows.children.length)rows.textContent='No hay vendedores que coincidan.'}
async function openSellerEditor(id){if(!admin())return;let d=$('sellerEditor');if(!d){d=document.createElement('dialog');d.id='sellerEditor';d.style.cssText='width:min(92vw,480px);border:1px solid #e1e6eb;border-radius:16px;padding:22px';d.innerHTML='<form id="sellerEditForm" style="display:grid;gap:12px"><h2>Editar vendedor</h2><label>Nombre<input name="name" required maxlength="100"></label><label>Usuario o correo<input name="identifier" required minlength="2"></label><label>Nueva contraseña (opcional)<input name="password" type="password" autocomplete="new-password" minlength="12" placeholder="Dejar vacío para conservar"></label><p id="sellerEditStatus" role="status"></p><button class="primary" type="submit">Guardar cambios</button><hr><h3>Permisos y acceso</h3><p id="sellerAccessState"></p><label>Acción<select id="sellerOperation"><option value="">Seleccionar acción</option><option value="promote">Dar permiso de administrador</option><option value="demote">Quitar permiso de administrador</option><option value="suspend">Suspender temporalmente</option><option value="ban">Bloquear cuenta</option><option value="archive">Eliminar del equipo (archivar)</option><option value="restore">Reactivar cuenta</option></select></label><label>Días de suspensión<input id="sellerDays" type="number" min="1" max="365" value="7"></label><button type="button" id="sellerManage" disabled>Aplicar acción</button><button type="button" id="sellerEditClose">Cancelar</button></form>';document.body.append(d);$('sellerEditClose').onclick=()=>d.close();d.addEventListener('close',()=> $('sellerEditForm').reset())}const f=$('sellerEditForm'),msg=$('sellerEditStatus'),save=f.querySelector('[type=submit]');f.reset();$('sellerManage').disabled=true;$('sellerAccessState').textContent='';save.disabled=true;msg.textContent='Cargando ficha…';d.showModal();const call=async body=>{await ensureSession();return request(base+'/functions/v1/kelo-team-edit',{method:'POST',headers:headers(),body:JSON.stringify({id,...body})})};try{const data=await call({action:'get'});f.elements.name.value=data.name;f.elements.identifier.value=data.identifier;$('sellerAccessState').textContent=(data.role==='admin'?'Administrador':'Vendedor')+' · '+(data.archived?'Archivado':data.banned_until&&new Date(data.banned_until)>new Date()?'Bloqueado hasta '+new Date(data.banned_until).toLocaleString():'Sin bloqueo');$('sellerManage').disabled=false;$('sellerManage').onclick=async()=>{const operation=$('sellerOperation').value;if(!operation)return;if(!confirm(operation==='archive'?'¿Estás seguro de que quieres eliminar este vendedor? Su acceso quedará bloqueado y se conservará su historial comercial para fines contables y de auditoría.':'¿Confirmar '+$('sellerOperation').selectedOptions[0].textContent+'?'))return;$('sellerManage').disabled=true;try{await call({action:'manage',operation,days:Number($('sellerDays').value)});if(operation==='archive'){teamRows=teamRows.filter(t=>t.user_id!==id);renderTeamDirectory()}await loadTeam();d.close();status('Acceso actualizado')}catch(e){msg.textContent=e.message}finally{$('sellerManage').disabled=false}};msg.textContent='';save.disabled=false}catch(e){msg.textContent=e.message;return}f.onsubmit=async e=>{e.preventDefault();save.disabled=true;msg.textContent='Guardando…';try{await call({action:'update',...Object.fromEntries(new FormData(f))});f.elements.password.value='';msg.textContent='Cambios guardados';await loadTeam();d.close();status('Vendedor actualizado')}catch(e){msg.textContent=e.message}finally{save.disabled=false}}}
async function loadTeam(){await ensureSession();const directory=await request(base+'/functions/v1/kelo-team-edit',{method:'POST',headers:headers(),body:JSON.stringify({action:'list'})});teamRows=directory.rows;renderTeamDirectory();assignmentRows=await request(base+'/rest/v1/kelo_assignments?select=account,peer,seller_id',{headers:headers()});adminMetrics();drawAnalytics()}
function adminMetrics(){renderMetrics({$,admin,teamRows,assignmentRows,account,messages})}
function drawAnalytics(){renderCharts({$,admin,assignmentRows,account,messages})}
/** Shared push activation: called directly by a user gesture from the notification panel. */
async function enableNotifications(){
  const owner=auth.userId();
  if(!owner||$('workspace').hidden)throw Error('Inicia sesión para activar avisos.');
  const checkOwner=()=>{if(auth.userId()!==owner)throw Error('La sesión cambió.')};
  const endpoint=await enableMobile({
    owner,isCurrent:owner=>!!owner&&auth.userId()===owner,
    key:async()=>{await ensureSession();checkOwner();const result=await request(base+'/functions/v1/kelo-reminders',{method:'POST',headers:headers(),body:JSON.stringify({action:'key'})});return result.publicKey},
    subscribe:async subscription=>{await ensureSession();checkOwner();return request(base+'/rest/v1/rpc/kelo_crm_push_subscribe',{method:'POST',headers:headers(),body:JSON.stringify({p_subscription:subscription})})}
  });
  await ensureSession();checkOwner();
  const result=await request(base+'/functions/v1/kelo-reminders',{method:'POST',headers:headers(),body:JSON.stringify({action:'test',endpoint})});
  if(!result.accepted)throw Error('Dispositivo registrado, pero el aviso de prueba no fue aceptado.');
}
// Local feedback persists in the panel; never claim delivery before the phone receives it.
$('notificationEnable').onclick=async()=>{
  const button=$('notificationEnable'),message=$('notificationStatus'),owner=auth.userId();
  button.disabled=true;message.textContent='Activando avisos…';
  try{await enableNotifications();if(auth.userId()===owner)message.textContent='Prueba aceptada por el servicio push. Comprueba tu celular.'}
  catch(error){if(auth.userId()===owner)message.textContent=error.message}
  finally{button.disabled=false}
};
$('logout').addEventListener('click',()=>{if($('notificationPanel').open)$('notificationPanel').close();$('notificationStatus').textContent='Activa los avisos en este dispositivo.'});
const crm=commercialWorkspace({
  actor:()=>auth.userId(),
  enableNotifications,
  rpc: async(name, data={}, owner)=>{
    await ensureSession();
    if(owner && auth.userId()!==owner)throw Error('Sesión cambiada');
    const endpoint=base+'/rest/v1/rpc/kelo_crm_'+name;
    const opts={method:'POST',headers:headers(),body:JSON.stringify(data)};
    if(name==='my_rejection'||name==='reject'||name==='action'||name==='action_once'||name==='lookup'||name==='reserve')return request(endpoint,opts);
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
// Reservar se despliega como hoja sobre Inicio, igual que Contabilidad
// (orden del fundador 2026-12-12); dentro va el CRM real en modo reserva:
// solo clientes que el usuario puede editar.
$('homeReserve').onclick=()=>{if(openHojaCrm('Reservar','Elige el cliente y guarda la reserva','reservar'))crm.startReservation()};
let connect;
async function openConnect() {
  if (!document.querySelector('#connectStyles')) {
    const sheet=Object.assign(document.createElement('link'),{id:'connectStyles',rel:'stylesheet',href:new URL('./connect-preview/connect.css?v=connect-overdrive-1',import.meta.url).href});
    document.head.append(sheet);
  }
  const {connectWorkspace,startLive}=await import('./connect-preview/modules/connect/index.js?v=connect-overdrive-1');
  if ($('connectView').hidden || !auth.token()) return;
  connect ??= connectWorkspace({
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
  meet:{origin:meetOrigin,token:async()=>{await ensureSession();return auth.token();},open:(src,guest)=>{meet.open({src,guest});setMeetMini(false);},isLive:()=>meet.isLive()},
  live:onChange=>startLive({base,apikey:pub,token:()=>auth.token(),onChange})
});
  return connect.open();
}
let homeEpoch=0,homeSignature='';
async function refreshHome(){
  const epoch=++homeEpoch,host=$('communityBody');
  if(!auth.token()||$('homeView').hidden)return;
  if(!host.children.length)homeSkeleton(host);
  try{
    await ensureSession();
    const data=await request(base+'/rest/v1/rpc/kelo_home',{method:'POST',headers:headers(),body:'{}'});
    if(epoch!==homeEpoch||$('homeView').hidden)return;
    const signature=JSON.stringify(data);
    window.dispatchEvent(new CustomEvent('kelo:home-data',{detail:{requests:Number(data?.requests)||0,admin:admin()}}));
    if(homeSignature===signature)return;
    const task=homeAction(data,admin());
    drawHome(host,{...data,...task},{team:()=>showView(admin()?'admin':'connect'),primary:async()=>{
      try{
        if(task.route==='admin'||task.route==='connect'){showView(task.route);return}
        if(task.route==='claim'){
          await ensureSession();
          await request(base+'/rest/v1/rpc/kelo_crm_action_once',{method:'POST',headers:headers(),body:JSON.stringify({p_id:data.candidate.id,p_action:'claim',p_data:{},p_request:crypto.randomUUID()})});
          status('Solicitud registrada.');await refreshHome();return;
        }
        showView('crm');await Promise.resolve();await crm.openBuyer(data.candidate.id);
      }catch(error){status(error.message);await refreshHome()}
    }});
    homeSignature=signature;
  }catch(error){
    if(epoch!==homeEpoch)return;
    homeSignature='';host.textContent='No se pudo cargar Inicio. ';
    button(host,'Reintentar',refreshHome);status(error.message);
  }
}
setInterval(()=>{if(!document.hidden&&!$('homeView').hidden&&!$('practiceDialog').open&&auth.token())refreshHome()},30000);
async function practice(){
  const dialog=$('practiceDialog');
  if(!demoEnabled||dialog.open)return;
  const {startPractice}=await import('./core/community-demo.js');
  if(!dialog.open)startPractice(dialog,()=>{if(['#demo','#demo-chats'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)},location.hash==='#demo-chats'?'inbox':'home');
}
for(const btn of document.querySelectorAll('[data-practice]')){
  btn.hidden=!demoEnabled;btn.onclick=()=>practice().catch(e=>status(e.message));
}
if(['#demo','#demo-chats'].includes(location.hash)&&demoEnabled)practice().catch(e=>status(e.message));
window.addEventListener('hashchange',()=>{if(location.hash==='#agenda-recordatorios'&&auth.token()){showView('crm');$('crmFilter').value='agenda';$('crmFilter').dispatchEvent(new Event('change'))}});
restore();

bindWhatsappConnect({button:$('waConnect'),status:$('waConnectStatus'),phones:$('waPhones'),isAdmin:()=>auth.isAdmin(),token:()=>auth.token(),loadOrigin:async()=>{try{const r=await fetch('./inbox-origin.json',{cache:'no-store'});return r.ok?await r.json():{origin:''}}catch{return {origin:''}}}});

/* KELO Meet: floating window. The iframe src changes only when a call starts or ends. */
const meetButton=document.createElement('button');meetButton.type='button';meetButton.textContent='Crear videollamada';meetButton.className='workspace-meet';meetButton.id='workspaceMeet';meetButton.hidden=true;meetButton.dataset.adminNav='';meetButton.innerHTML='<svg class="kelo-nav-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/></svg><span>Videollamada</span>';$('workspaceTools').append(meetButton);
const meetOrigin='https://kelo-software-inbox.onrender.com';
const meet=mountMeetDock({parent:document.body,origin:meetOrigin,storage:localStorage});
const meetDock=meet.dock, meetFrame=meet.frame, miniButton=meet.miniButton;
let meetMini=false;
function setMeetMini(value){meetMini=!!value;meet.setMini(meetMini)}
function closeMeeting(){meetMini=false;meet.end()}
meet.onPhase(phase=>{meetMini=phase==='IDLE'||phase==='PRESSING'||phase==='DRAGGING'||phase==='SNAPPING'});
$('logout').addEventListener('click',closeMeeting);
window.addEventListener('message',e=>{if(e.origin===meetOrigin&&e.data?.type==='kelo-meet-hangup')closeMeeting();});
meetButton.onclick=async()=>{if(meet.isLive()){setMeetMini(false);return}meetButton.disabled=true;try{await ensureSession();const response=await fetch(meetOrigin+'/meet-api/create',{method:'POST',headers:{Authorization:'Bearer '+auth.token(),'Content-Type':'application/json'},body:'{}'});if(!response.ok)throw Error('No se pudo crear reunión ('+response.status+')');const room=await response.json();const guest=meetOrigin+(room.guestPath||'/meet-mesh.html#'+new URLSearchParams({id:room.id,key:room.guest,role:'guest',call:'1'}));const host=meetOrigin+'/meet-mesh.html#'+new URLSearchParams({id:room.id,key:room.host,role:'host',call:'1',guest:room.guest,title:'KELO Connect'});meet.open({src:host,guest});}catch(e){status(e.message)}finally{meetButton.disabled=false}};

// Release: authoritative archived seller directory.

$('studyAdmin').onclick=async()=>{
 if(!admin())return;
 const {studyAdmin}=await import('./dashboard/study-admin.mjs');
 await studyAdmin(auth);
};
