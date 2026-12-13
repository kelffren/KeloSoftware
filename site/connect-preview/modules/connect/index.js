import { connectSocket } from './realtime.js';
import { initials, presenceLabel, reactions, sameId } from './format.js';
import { preparePhoto } from '../../../core/turbo-media.js';
import { CALL_TTL_MS, callLabel, callMessageBody, meetCallUrl, parseCallMessage, showIncomingCall } from './calls.js';

const el=(tag, text='')=>Object.assign(document.createElement(tag), {textContent:text});
const when=(value)=>value?new Date(value).toLocaleString('es-US'):'';

export function connectWorkspace({rpc, upload, download, status, live, meet}) {
  const root=document.getElementById('connectView');
  root.replaceChildren();
  root.className='kc-root';
  const shell=el('div'), nav=el('aside'), thread=el('section'), info=el('aside');
  shell.className='kc'; nav.className='kc-nav'; thread.className='kc-thread'; info.className='kc-info';
  const search=el('input'), list=el('div'), log=el('div'), title=el('h2','Selecciona una conversación'), sub=el('p'), composer=el('form'), field=el('textarea'), file=el('input'), send=el('button','Enviar');
  search.placeholder='Buscar personas o salas'; search.setAttribute('aria-label','Buscar en Connect');
  list.className='kc-list'; log.className='kc-log'; log.setAttribute('role','log'); sub.className='kc-sub';
  field.maxLength=4000; field.rows=1; field.placeholder='Mensaje'; field.setAttribute('aria-label','Mensaje');
  file.type='file'; file.hidden=true; file.accept='image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,.docx,.xlsx,audio/*';
  send.className='kc-send'; send.type='submit'; send.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-4.5 16-3.6-6.4z"/></svg>'; send.setAttribute('aria-label','Enviar mensaje');
  const tools=el('div'), replyBar=el('p'), back=el('button','‹'), details=el('button','···'), attach=el('button','＋'), emojiBar=el('div');
  const voiceBtn=el('button'), cameraBtn=el('button'), pill=el('div');
  voiceBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  cameraBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>';
  voiceBtn.type=cameraBtn.type='button'; voiceBtn.className='kc-mic'; cameraBtn.className='kc-camera'; pill.className='kc-pill';
  voiceBtn.setAttribute('aria-label','Nota de voz'); cameraBtn.setAttribute('aria-label','Enviar foto');
  attach.className='kc-attach'; attach.setAttribute('aria-label','Adjuntar archivo'); details.setAttribute('aria-label','Información y opciones del chat'); back.setAttribute('aria-label','Volver a conversaciones');
  tools.className='kc-tools'; replyBar.className='kc-reply'; replyBar.hidden=true; emojiBar.className='kc-emojis';
  back.type=details.type=attach.type='button'; back.className='kc-back'; details.className='kc-details';
  for (const emoji of reactions) { const b=el('button', emoji); b.type='button'; b.dataset.emoji=emoji; emojiBar.append(b); }
  const head=el('header'), sideHead=el('header');
  sideHead.className='kc-hero';
  const heroCopy=el('div'); heroCopy.className='kc-hero-copy';
  const company=el('button'); company.type='button'; company.className='kc-company';
  const companyName=el('span','Kelo Diamonds'); company.append(companyName, el('span','⌄'));
  company.setAttribute('aria-label','Empresa del chat de equipo');
  company.onclick=()=>{ dialogTitle.textContent=companyName.textContent; dialogBody.replaceChildren(el('p','Comunicación interna de tu equipo en KELO Connect.')); dialogStatus.textContent=''; if(!dialog.open)dialog.showModal(); };
  heroCopy.append(el('strong','KELO Connect'), company);
  const heroArt=el('img'); heroArt.alt=''; heroArt.className='kc-hero-art'; heroArt.src=new URL('../../assets/hero-people.webp', import.meta.url).href;
  sideHead.append(heroCopy, heroArt);
  const stack=el('div'); stack.className='kc-stack'; stack.setAttribute('aria-hidden','true');
  const voiceCallBtn=el('button'), videoCallBtn=el('button');
  voiceCallBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l1.5 4.5L8 10a12 12 0 0 0 6 6l1.5-2.5L20 15v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 6.2 2 2 0 0 1 5 4z"/></svg>';
  videoCallBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="12" height="10" rx="2.5"/><path d="m15 10.5 6-3.5v10l-6-3.5"/></svg>';
  voiceCallBtn.type=videoCallBtn.type='button'; voiceCallBtn.className=videoCallBtn.className='kc-call-btn';
  voiceCallBtn.setAttribute('aria-label','Llamada de voz'); videoCallBtn.setAttribute('aria-label','Videollamada');
  voiceCallBtn.onclick=()=>startCall('voice').catch(error=>status(error.message));
  videoCallBtn.onclick=()=>startCall('video').catch(error=>status(error.message));
  head.append(back, stack, Object.assign(el('div'), {className:'kc-heading'}), voiceCallBtn, videoCallBtn, details);
  head.querySelector('.kc-heading').append(title, sub);
  pill.append(field, cameraBtn);
  composer.append(replyBar, emojiBar, attach, pill, voiceBtn, send, file);
  tools.append();
  thread.append(head, log, composer);
  info.append(el('h2','Información'));
  const tabs=el('div'); tabs.className='kc-tabs'; let tab='general'; for(const [id,label] of [['general','General'],['dm','Privados'],['group','Mis grupos'],['community','Comunidad']]) { const b=el('button',label); b.type='button'; b.dataset.tab=id; b.onclick=()=>{tab=id; search.value=''; renderHome(); if(id==='general'){const general=home?.rooms.find(room=>room.kind==='channel'&&room.slug==='general'); if(general)openRoom(general.id).catch(error=>status(error.message)); else setMode('list');} else setMode('list');}; tabs.append(b); } const searchWrap=el('div'); searchWrap.className='kc-search'; searchWrap.append(el('span','⌕'), search);
  nav.append(sideHead, tabs, searchWrap, list);
  shell.append(nav, thread, info); root.append(shell);
  const dialog=el('dialog'), dialogForm=el('form'), dialogTitle=el('h2'), dialogBody=el('div'), dialogStatus=el('p');
  dialogForm.append(dialogTitle, dialogBody, dialogStatus, el('button','Cerrar'));
  dialog.append(dialogForm); root.append(dialog);
  dialogForm.querySelector('button').type='button';
  dialogForm.querySelector('button').onclick=()=>dialog.close();
  dialogForm.onsubmit=event=>event.preventDefault();

  let threadRequest=0, renderedRoom='', renderedSignature='', refreshing=false; let home=null, current=null, selected='', reply=null, editing=null, pendingFile=null, epoch=0, socket=null, typingSent=0, mode='list';
  const blobs=new Map(), avatars=new Map();
  async function compactAvatar(file){
    const bitmap=await createImageBitmap(file);try{const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const side=Math.min(bitmap.width,bitmap.height);canvas.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,128,128);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.78));if(!blob)throw Error('No se pudo comprimir la foto');return new File([blob],blob.type==='image/webp'?'avatar.webp':'avatar.png',{type:blob.type});}finally{bitmap.close();}
  }
  function avatarFor(user,name,path){
    const avatar=el('button',initials(name||'?'));avatar.type='button';avatar.className='kc-message-avatar';avatar.setAttribute('aria-label','Perfil de '+name);bindPerson(avatar,user,name);
    if(path&&download){if(!avatars.has(path))avatars.set(path,download(path).then(blob=>{const url=URL.createObjectURL(blob);blobs.set(url,url);return url;}).catch(()=>{avatars.delete(path);return null;}));avatars.get(path).then(url=>{if(url&&avatar.isConnected){const img=el('img');img.alt='';img.src=url;avatar.replaceChildren(img);}});}
    return avatar;
  }
  function setMode(next){ mode=next; shell.classList.toggle('show-list', next==='list'); shell.classList.toggle('show-info', next==='info'); shell.classList.toggle('show-thread', next==='thread'); }
  setMode(matchMedia('(max-width: 900px)').matches?'list':'thread');
  back.onclick=()=>setMode('list');
  if(!document.querySelector('.kc-olive')){
    const olive=el('img'); olive.alt=''; olive.className='kc-olive'; olive.src=new URL('../../assets/olive-branch.webp', import.meta.url).href;
    document.querySelector('body>header')?.append(olive);
    const headSearch=el('button','⌕'); headSearch.type='button'; headSearch.className='kc-head-search'; headSearch.setAttribute('aria-label','Buscar en Connect');
    headSearch.onclick=()=>{ setMode('list'); search.focus(); };
    document.querySelector('.kh-actions')?.prepend(headSearch);
  }
  // ---- Calls (WhatsApp style, Meet mesh underneath) ----
  const seenCalls=new Set(JSON.parse(localStorage.getItem('kelo-connect-call-seen')||'[]'));
  let callBaseline=false, ringing=null;
  function markCallSeen(key){ seenCalls.add(key); try{localStorage.setItem('kelo-connect-call-seen',JSON.stringify([...seenCalls].slice(-60)));}catch{} }
  async function joinCall(call){
    if(!meet)throw Error('Las llamadas no están disponibles en esta versión');
    if(meet.isLive()){status('Ya estás en una llamada');return;}
    meet.open(meetCallUrl(meet.origin,{id:call.room,key:call.guest,role:'guest',kind:call.kind,name:home?.me?.name||'KELO',title:call.title}), meet.origin+'/m/'+call.room);
  }
  async function startCall(kind){
    if(!current?.room){status('Abre una conversación para llamar');return;}
    if(!meet)throw Error('Las llamadas no están disponibles en esta versión');
    if(meet.isLive()){status('Ya estás en una llamada');return;}
    const room=current.room;
    status(kind==='voice'?'Creando llamada de voz…':'Creando videollamada…');
    const token=await meet.token();
    const response=await fetch(meet.origin+'/meet-api/create',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}'});
    if(!response.ok)throw Error(response.status===403?'Tu cuenta todavía no puede crear llamadas. Pide acceso al propietario.':'No se pudo crear la llamada ('+response.status+')');
    const created=await response.json();
    const myName=home?.me?.name||'KELO';
    await rpc('send',{room:room.id,body:callMessageBody({kind,room:created.id,guest:created.guest,host:myName,title:room.name}),client_id:crypto.randomUUID()});
    meet.open(meetCallUrl(meet.origin,{id:created.id,key:created.host,role:'host',kind,name:myName,title:room.name,guest:created.guest}), meet.origin+(created.guestPath||''));
    status(room.kind==='dm'?'Llamando…':'Llamada grupal creada · tu equipo puede unirse desde el chat');
    await openRoom(room.id,{keep:true});
  }
  function maybeRing(call,message,roomKind,roomName,roomId){
    const key=call.room+':'+message.id;
    if(seenCalls.has(key)||ringing||meet?.isLive())return;
    markCallSeen(key);
    if(Date.now()-new Date(message.created_at).getTime()>90000)return;
    ringing=showIncomingCall({call,roomKind,roomName,
      onAccept:()=>{ringing=null;joinCall(call).catch(error=>status(error.message));},
      onReject:async missed=>{ringing=null;if(!missed&&roomKind==='dm'&&roomId){try{await rpc('send',{room:roomId,body:'📞 Llamada rechazada',client_id:crypto.randomUUID()});}catch{}}}});
  }
  function scanCalls(messages,roomKind,roomName,roomId){
    for(const message of messages||[]){
      const call=parseCallMessage(message.body);
      if(!call||sameId(message.author,home?.me?.id))continue;
      if(!callBaseline){markCallSeen(call.room+':'+message.id);continue;}
      maybeRing(call,message,roomKind,roomName,roomId);
    }
  }
  details.onclick=()=>setMode(mode==='info'?'thread':'info');
  function infoBack() {
    const backTo=el('button', selected?'Conversación':'Conversaciones');
    backTo.type='button'; backTo.className='kc-back';
    backTo.onclick=()=>setMode(selected?'thread':'list');
    return backTo;
  }
  function button(parent, label, run, className='') {
    const b=el('button', label); b.type='button'; if (className) b.className=className;
    b.onclick=async()=>{ b.disabled=true; try { await run(); } catch(error){ status(error.message); } finally { b.disabled=false; } };
    parent.append(b); return b;
  }
  function ask(titleText, fields, submitLabel, run) {
    dialogTitle.textContent=titleText; dialogBody.replaceChildren(); dialogStatus.textContent='';
    const inputs={}; const form=el('div');
    for (const spec of fields) {
      const label=el('label', spec.label), input=el(spec.options?'select':'input');
      if (spec.options) for (const [value, text] of spec.options) input.add(new Option(text, value));
      else { input.type=spec.type||'text'; if (spec.maxLength) input.maxLength=spec.maxLength; }
      input.required=spec.required!==false; input.value=spec.value||'';
      label.append(input); form.append(label); inputs[spec.name]=input;
    }
    dialogBody.append(form);
    const go=el('button', submitLabel); go.type='button'; go.className='primary';
    go.onclick=async()=>{ go.disabled=true; dialogStatus.textContent=''; try { await run(inputs); dialog.close(); } catch(error){ dialogStatus.textContent=error.message; } finally { go.disabled=false; } };
    dialogBody.append(go); dialog.showModal();
  }
  function roomButton(room) {
    const b=el('button'); b.type='button'; b.classList.toggle('active', sameId(room.id, selected));
    const name=el('strong', room.name), meta=el('small', room.last_body||(room.kind==='channel'?'Canal':'Sin mensajes'));
    const avatar=el('span',initials(room.name)); avatar.className='kc-room-avatar'; const copy=el('span'); copy.className='kc-room-copy'; copy.append(name,meta); b.append(avatar,copy);
    if (Number(room.unread)) { const badge=el('em', String(room.unread)); b.append(badge); }
    b.onclick=()=>openRoom(room.id).catch(error=>status(error.message));
    return b;
  }
  function renderHome() {
    list.replaceChildren();
    if (!home) { list.append(el('p','Cargando conversaciones…')); return; }
    for(const b of tabs.children) b.setAttribute('aria-pressed',String(b.dataset.tab===tab)); search.placeholder=tab==='dm'?'Buscar chats privados':tab==='group'?'Buscar mis grupos':tab==='community'?'Buscar miembros o clanes':'Buscar chat general'; const q=search.value.trim().toLowerCase();
    const section=(label, nodes)=>{ if(!nodes.length) return; const h=el('h3', label); list.append(h); for (const node of nodes) list.append(node); };
    if(tab!=='general') section('Solicitudes', home.incoming.filter(item=>tab!=='dm'&&item.kind!=='dm').map(item=>{
      const box=el('div'); box.className='kc-request';
      box.append(el('p', item.kind==='dm'?item.name+' quiere escribirte':item.name+' te invitó a '+(item.room_name||'un grupo')));
      button(box,'Aceptar', async()=>{ const result=await rpc('accept',{id:item.id}); await refresh(); if(result.room) await openRoom(result.room); });
      button(box,'Rechazar', async()=>{ await rpc('reject',{id:item.id}); await refresh(); });
      return box;
    }));
    if(tab!=='general') section('Enviadas', home.outgoing.filter(item=>tab==='dm'?item.kind==='dm':item.kind!=='dm').map(item=>{
      const box=el('div'); box.className='kc-request'; box.append(el('p','Pendiente · '+item.name));
      button(box,'Cancelar', async()=>{ await rpc('cancel',{id:item.id}); await refresh(); }); return box;
    }));
    if(tab==='community'){section('Mis clanes',home.rooms.filter(room=>room.kind==='group'&&room.visibility==='public'&&(!q||room.name.toLowerCase().includes(q))).map(roomButton));section('Descubrir clanes',(home.discover||[]).filter(room=>!q||room.name.toLowerCase().includes(q)).map(room=>{const box=el('div');box.className='kc-request';box.append(el('strong',room.name),el('p',room.description||'Clan de KELO'));button(box,'Unirme',async()=>{const result=await rpc('join',{room:room.id});await refresh();await openRoom(result.room);});return box;}));}
    if(tab==='general') section('Chat de empresa', home.rooms.filter(room=>room.kind==='channel' && room.slug==='general' && (!q || room.name.toLowerCase().includes(q))).map(roomButton));
    if(tab==='dm') section('Conversaciones', home.rooms.filter(room=>room.kind==='dm' && (!q || room.name.toLowerCase().includes(q))).map(roomButton));
    if(tab==='group') section('Mis grupos', home.rooms.filter(room=>room.kind==='group' && room.visibility==='private' && (!q || room.name.toLowerCase().includes(q))).map(roomButton));
    if(tab==='community') section('Miembros', home.people.filter(person=>!q || person.name.toLowerCase().includes(q)).map(person=>{
      const b=el('button'); b.type='button'; b.append(el('strong', person.name), el('small', presenceLabel(person.presence)));
      bindPerson(b,person.id,person.name); return b;
    }));
    const actions=el('div'); actions.className='kc-actions';
    if(tab==='group'||tab==='community') button(actions,tab==='community'?'＋ Crear clan':'＋ Nuevo grupo privado', ()=>ask(tab==='community'?'Crear clan':'Crear grupo privado',[
      {name:'name', label:'Nombre', maxLength:80},
      {name:'description', label:'Descripción', maxLength:500, required:false}
    ], 'Crear', async inputs=>{
      const result=await rpc('group_create',{name:inputs.name.value, description:inputs.description.value, visibility:tab==='community'?'public':'private'});
      await refresh(); await openRoom(result.room);
      if(result.room){status('Grupo creado.');setMode('info');}
    }));
    if(tab==='community'&&home.me?.id)button(actions,'Mi perfil',()=>showProfile(home.me.id));
    if(tab==='dm'&&(home.blocks||[]).length)button(actions,'Usuarios bloqueados',()=>{setMode('info');info.replaceChildren(infoBack(),el('h2','Usuarios bloqueados'));for(const person of home.blocks){button(info,person.name+' · Desbloquear',async()=>{await rpc('unblock',{user:person.id});await refresh();setMode('list');});}});
    if(tab==='dm') button(actions,'Avisos'+(home.notifications.some(item=>!item.read)?' · nuevos':''), showNotes);
    
    if(tab==='community'||tab==='group')list.prepend(actions);else list.append(actions);
    if (!list.querySelector('button') && !list.querySelector('.kc-request')) list.append(el('p','No hay resultados.'));
  }
  async function showNotes() {
    setMode('info'); info.replaceChildren(infoBack(), el('h2','Avisos'));
    if (!home.notifications.length) info.append(el('p','No tienes avisos.'));
    for (const item of home.notifications) {
      const row=el('button', item.body); row.type='button'; if (item.read) row.className='read';
      row.onclick=async()=>{ await rpc('notify_read',{id:item.id}); if (item.room) await openRoom(item.room); else await refresh(); };
      info.append(row, el('small', when(item.created_at)));
    }
    button(info,'Marcar avisos como leídos', async()=>{ await rpc('notify_read',{}); await refresh(); });
  }
  async function showAudit() {
    const audit=await rpc('audit'); setMode('info'); info.replaceChildren(infoBack(), el('h2','Auditoría'));
    if (!audit.events.length) info.append(el('p','Sin eventos registrados.'));
    for (const event of audit.events) info.append(el('p', when(event.created_at)+' · '+event.actor+' · '+event.action+(event.target&&event.target!=='KELO'?' · '+event.target:'')));
  }
  async function invitePerson(user,name,visibility){
    const eligible=[];
    for(const room of (home?.rooms||[]).filter(r=>r.kind==='group'&&r.visibility===visibility&&['owner','admin','moderator'].includes(r.role))){
      const detail=await rpc('thread',{room:room.id});
      if(!detail.members.some(m=>sameId(m.id,user)))eligible.push([room.id,room.name]);
    }
    if(!eligible.length){dialogTitle.textContent='Invitar a '+name;dialogBody.replaceChildren(el('p',visibility==='public'?'No tienes clanes disponibles para invitar.':'No tienes grupos privados disponibles para invitar.'));dialogStatus.textContent='';if(!dialog.open)dialog.showModal();return;}
    if(dialog.open)dialog.close();
    ask('Invitar a '+name,[{name:'room',label:visibility==='public'?'Clan':'Grupo privado',options:eligible}], 'Enviar invitación',async inputs=>{await rpc('invite',{room:inputs.room.value,user});status('Invitación enviada');await refresh();});
  }
  async function personMenu(user,name){
    if(sameId(user,home?.me?.id))return showProfile(user);
    dialogTitle.textContent=name;dialogBody.replaceChildren();dialogStatus.textContent='';
    const actions=el('div');actions.style.cssText='display:grid;gap:10px';
    const action=(label,run)=>{const b=el('button',label);b.type='button';b.onclick=async()=>{b.disabled=true;try{await run()}catch(e){dialogStatus.textContent=e.message}finally{b.disabled=false}};actions.append(b)};
    action('Enviar mensaje privado',async()=>{const result=await rpc('request_dm',{user});if(!result.room)throw Error('El servidor no abrió el chat privado');dialog.close();tab='dm';await refresh();await openRoom(result.room)});
    action('Invitar a grupo privado',()=>invitePerson(user,name,'private'));
    action('Invitar a clan',()=>invitePerson(user,name,'public'));
    action('Ver perfil',async()=>{dialog.close();await showProfile(user)});
    action('Bloquear usuario',async()=>{if(!confirm('¿Bloquear a '+name+'?'))return;await rpc('block',{user});dialog.close();await refresh();status('Usuario bloqueado')});
    dialogBody.append(actions);if(!dialog.open)dialog.showModal();
  }
  function bindPerson(node,user,name){
    let timer,origin,held=false;
    const open=()=>personMenu(user,name).catch(e=>status(e.message));
    const cancel=()=>{clearTimeout(timer);timer=null};
    node.onclick=e=>{if(held){held=false;return}open()};
    node.addEventListener('contextmenu',e=>{e.preventDefault();cancel();held=true;open()});
    node.addEventListener('pointerdown',e=>{held=false;origin=[e.clientX,e.clientY];cancel();timer=setTimeout(()=>{held=true;open()},550)});
    node.addEventListener('pointermove',e=>{if(origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>10)cancel()});
    for(const event of ['pointerup','pointercancel','pointerleave'])node.addEventListener(event,cancel);
  }
  async function showProfile(user) {
    const profile=await rpc('profile',{user}); setMode('info');
    info.replaceChildren(infoBack());
    const card=el('article'); card.className='kc-profile';
    const avatar=el('div', initials(profile.name)); avatar.className='kc-avatar';
    if (profile.avatar_path && download) {
      const image=el('img'); image.alt=''; image.hidden=true; avatar.append(image);
      download(profile.avatar_path).then(blob=>{ image.src=URL.createObjectURL(blob); image.hidden=false; blobs.set(image.src, image.src); }).catch(()=>{});
    }
    card.append(avatar, el('h2', profile.name), el('p', presenceLabel(profile.presence)+(profile.status_text?' · '+profile.status_text:'')));
    card.append(el('p','Rol · '+profile.role_label));
    card.append(el('p','Rango de prestigio · sin reglas verificadas'));
    card.append(el('p', profile.bio||'Sin descripción personal.'));
    card.append(el('p','Fecha de incorporación · no registrada en el equipo'));
    const slots=el('div'); slots.className='kc-slots';
    for (let i=0;i<6;i++) slots.append(el('span', profile.showcase?.[i]?'Logro':'Vacío'));
    card.append(el('h3','Logros exhibidos'), slots, el('p','Medallas verificadas: ninguna. El prestigio comercial todavía no tiene reglas activas.'));
    if (profile.stats) card.append(el('p','Ventas cerradas · '+(profile.stats.won??'—')+' · Oportunidades abiertas · '+(profile.stats.open??'—')));
    else if (!profile.self) card.append(el('p','Estadísticas comerciales ocultas por esta persona.'));
    info.append(card);
    if (profile.self) {
      button(info,'Editar perfil', ()=>ask('Tu perfil',[
        {name:'bio', label:'Descripción', maxLength:280, required:false, value:profile.bio},
        {name:'status_text', label:'Estado', maxLength:80, required:false, value:profile.status_text},
        {name:'stats_visible', label:'Estadísticas comerciales', options:[['false','Ocultas'],['true','Visibles para el equipo']], value:String(profile.stats_visible)}
      ], 'Guardar', async inputs=>{
        await rpc('profile_set',{bio:inputs.bio.value, status_text:inputs.status_text.value, stats_visible:inputs.stats_visible.value==='true'});
        await showProfile(user);
      }));
      button(info,'Cambiar fotografía', async()=>{
        const picker=el('input'); picker.type='file'; picker.accept='image/jpeg,image/png,image/webp';
        picker.onchange=async()=>{
          const original=picker.files?.[0]; if(!original) return;
          const chosen=await compactAvatar(original);
          const ticket=await rpc('upload_ticket',{purpose:'avatar', name:chosen.name, mime:chosen.type, bytes:chosen.size});
          await upload(ticket.path, chosen); await rpc('profile_set',{avatar_path:ticket.path}); await showProfile(user);
        };
        picker.click();
      });
    } else {
      button(info,'Iniciar chat privado', async()=>{ const result=await rpc('request_dm',{user:profile.id}); if(!result.room)throw Error('No se pudo abrir el chat privado'); tab='dm'; await refresh(); await openRoom(result.room); }, 'primary');
      button(info,'Invitar a un grupo', async()=>{
        const groups=(home?.rooms||[]).filter(room=>room.kind==='group');
        const eligible=[];
        for(const room of groups){
          if(!['owner','admin','moderator'].includes(room.role))continue;
          const detail=await rpc('thread',{room:room.id});
          if(!detail.members.some(member=>sameId(member.id,profile.id)))eligible.push([room.id,room.name]);
        }
        if(!eligible.length){status('No tienes grupos disponibles para invitar a esta persona.');return;}
        ask('Invitar a '+profile.name,[{name:'room',label:'Selecciona un grupo',options:eligible}], 'Enviar invitación',async inputs=>{
          await rpc('invite',{room:inputs.room.value,user:profile.id});
          status('Invitación enviada');await refresh();
        });
      });
      button(info, profile.blocked?'Desbloquear':'Bloquear', async()=>{ await rpc(profile.blocked?'unblock':'block',{user:profile.id}); await refresh(); await showProfile(user); });
    }
  }
  function attachmentNode(file,row){
    const mime=file.mime||'';
    const load=async()=>{const blob=await download(file.path);const url=URL.createObjectURL(blob);blobs.set(url,url);return url;};
    if(mime.startsWith('image/')){
      const img=el('img');img.alt=file.name;img.className='kc-attach-img';
      load().then(url=>{img.src=url;}).catch(()=>{img.alt='Foto no disponible';});
      img.onclick=async()=>{const url=await load().catch(()=>null);if(url)window.open(url,'_blank','noopener');};
      return img;
    }
    if(mime.startsWith('audio/')){
      const box=el('div');box.className='kc-voice';
      const play=el('button','▶');play.type='button';play.className='kc-voice-play';play.setAttribute('aria-label','Escuchar nota de voz');
      const wave=el('span');wave.className='kc-wave';wave.setAttribute('aria-hidden','true');
      for(const h of [6,12,18,9,15,20,11,16,8,13,18,10,14,7]){const bar=el('i');bar.style.height=h+'px';wave.append(bar);}
      const dur=el('span','0:00');dur.className='kc-voice-dur';
      let audio=null;
      play.onclick=async()=>{
        if(!audio){audio=new Audio(await load());audio.onloadedmetadata=()=>{if(isFinite(audio.duration))dur.textContent=Math.floor(audio.duration/60)+':'+String(Math.round(audio.duration%60)).padStart(2,'0');};audio.onended=()=>{play.textContent='▶';};}
        if(audio.paused){await audio.play();play.textContent='⏸';}else{audio.pause();play.textContent='▶';}
      };
      box.append(play,wave,dur);return box;
    }
    const card=el('button');card.type='button';card.className='kc-file-card';
    const icon=el('span',mime==='application/pdf'?'PDF':'📄');icon.className='kc-file-icon'+(mime==='application/pdf'?' pdf':'');
    const copy=el('span');copy.className='kc-file-copy';
    const size=file.bytes?Math.max(1,Math.round(file.bytes/1024))+' KB':'Archivo';
    copy.append(el('strong',file.name),el('small',size));
    const down=el('span','↓');down.className='kc-file-down';down.setAttribute('aria-hidden','true');
    card.append(icon,copy,down);
    card.setAttribute('aria-label','Descargar '+file.name);
    card.onclick=async()=>{try{const url=await load();const anchor=el('a');anchor.href=url;anchor.download=file.name;anchor.click();}catch(error){status(error.message);}};
    return card;
  }
  function renderThread() {
    const room=current?.room; composer.hidden=!room;
    if (!room) { title.textContent='Selecciona una conversación'; sub.textContent='Canales, grupos y mensajes privados del equipo.'; log.replaceChildren(el('p','Elige una sala o solicita una conversación.')); info.replaceChildren(infoBack(), el('h2','Información'), el('p','Aquí verás miembros, lectura y permisos.')); return; }
    title.textContent=room.kind==='channel'&&room.slug==='general'?'Chat de empresa':room.name;
    const online=(current.members||[]).filter(member=>member.presence==='online').length;
    sub.replaceChildren();
    if(room.kind==='dm'){const other=(current.members||[]).find(member=>!sameId(member.id,home?.me?.id));sub.textContent=presenceLabel(other?.presence)+(room.muted?' · silenciado':'');}
    else{const dot=el('i');dot.className='kc-online-dot';sub.append(dot,document.createTextNode((online?online+' en línea':(current.members||[]).length+' miembros')+(room.muted?' · silenciado':'')));}
    stack.replaceChildren(...(current.members||[]).slice(0,3).map(member=>avatarFor(member.id,member.name,member.avatar_path)));
    voiceCallBtn.hidden=videoCallBtn.hidden=!meet;
    scanCalls(current.messages,room.kind,room.name,room.id);
    const previousTop=log.scrollTop, nearBottom=log.scrollHeight-log.clientHeight-previousTop<100, changedRoom=!sameId(renderedRoom,room.id); const signature=JSON.stringify([room.id,current.messages,current.typing,current.members]); if(signature===renderedSignature)return; renderedSignature=signature; renderedRoom=room.id;
    log.replaceChildren();
    let lastDay='';
    const pins=(current.messages||[]).filter(message=>message.pinned);
    if (pins.length) { const bar=el('div','Fijados · '+pins.map(message=>message.body).join(' · ')); bar.className='kc-pins'; log.append(bar); }
    if (!current.messages.length) log.append(el('p','Esta conversación todavía no tiene mensajes.'));
    for (const message of current.messages) {
      const day=new Date(message.created_at).toLocaleDateString('es-US');if(day!==lastDay){const divider=el('div',day===new Date().toLocaleDateString('es-US')?'Hoy':day);divider.className='kc-day';log.append(divider);lastDay=day;}
      const mine=sameId(message.author, home?.me.id);
      if(message.kind==='system'||message.system){const sys=el('div','👤＋ '+message.body);sys.className='kc-system';log.append(sys);continue;}
      const row=el('article'); row.className='kc-msg'+(mine?' mine':'')+(message.deleted_at?' deleted':'');
      const meta=el('div'); meta.className='kc-meta';
      const author=el(mine?'strong':'button',message.name);
      if(!mine){author.type='button';author.className='kc-author';author.setAttribute('aria-label','Abrir perfil y chat privado con '+message.name);bindPerson(author,message.author,message.name);}
      meta.append(author);
      const call=!message.deleted_at?parseCallMessage(message.body):null;
      if(call){
        row.classList.add('kc-call-card');
        const icon=el('span',call.kind==='voice'?'📞':'📹'); icon.className='kc-call-icon';
        const copy=el('div'); copy.className='kc-call-copy';
        copy.append(el('strong',callLabel(call,room.kind)),el('small',(mine?'La creaste tú':call.host)+' · hasta 5 personas'));
        const join=el('button','Unirse'); join.type='button'; join.className='kc-call-join';
        if(Date.now()-new Date(message.created_at).getTime()>CALL_TTL_MS){join.textContent='Finalizada';join.disabled=true;}
        join.onclick=()=>joinCall(call).catch(error=>status(error.message));
        row.append(icon,copy,join);
      } else {
        if(!mine)row.append(meta);
        if (message.reply) row.append(el('blockquote', message.reply.name+' · '+(message.reply.body||'Mensaje eliminado')));
        if(message.body&&!(message.attachments?.length&&message.body===message.attachments[0].name))row.append(el('p', message.deleted_at?'Mensaje eliminado':message.body));
        for (const file of message.attachments||[]) row.append(attachmentNode(file,row));
      }
      if (message.reactions?.length) { const pill=el('span', message.reactions.map(item=>item.emoji+' '+item.count).join('  ')); pill.className='kc-reaction-pill'; row.append(pill); }
      const foot=el('div'); foot.className='kc-foot';
      foot.append(el('time', new Date(message.created_at).toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit',hour12:false})+(message.edited_at?' · editado':'')));
      if(mine&&!message.deleted_at){const other=(current.members||[]).find(member=>!sameId(member.id,home?.me?.id));const read=room.kind==='dm'&&other&&Number(other.last_read_id)>=Number(message.id);const checks=el('span',read?'✓✓':'✓✓');checks.className='kc-checks'+(read?' read':'');checks.setAttribute('aria-label',read?'Leído':'Enviado');foot.append(checks);}
      row.append(foot);
      if (!message.deleted_at) {
        const menu=el('details'); menu.className='kc-message-menu'; const toggle=el('summary','⋯'); toggle.setAttribute('aria-label','Acciones del mensaje'); menu.append(toggle); const bar=el('div'); bar.className='kc-msg-actions';
        for (const emoji of reactions) button(bar, emoji, async()=>{ await rpc('react',{message:message.id, emoji}); await openRoom(selected, {keep:true}); });
        button(bar,'Responder', ()=>{ reply=message; editing=null; replyBar.hidden=false; replyBar.textContent='Respondiendo a '+message.name+' · '+message.body.slice(0,80); field.focus(); });
        if (mine) button(bar,'Editar', ()=>{ editing=message; reply=null; replyBar.hidden=false; replyBar.textContent='Editando tu mensaje'; field.value=message.body; });
        if (mine || ['owner','admin','moderator'].includes(room.role) || home?.me.admin) button(bar,'Eliminar', ()=>ask('Eliminar mensaje',[], 'Eliminar', async()=>{ await rpc('delete',{message:message.id}); await openRoom(selected,{keep:true}); }));
        if (['owner','admin','moderator'].includes(room.role)) button(bar, message.pinned?'Desfijar':'Fijar', async()=>{ await rpc('pin',{message:message.id, pinned:!message.pinned}); await openRoom(selected,{keep:true}); });
        menu.append(bar); row.append(menu);
      }
      if(!mine&&room.kind!=='dm'){const member=current.members.find(m=>sameId(m.id,message.author));const person=home?.people?.find(p=>sameId(p.id,message.author));const wrap=el('div');wrap.className='kc-message-line';wrap.append(avatarFor(message.author,message.name,message.avatar_path||member?.avatar_path||person?.avatar_path),row);log.append(wrap);}else log.append(row);
    }
    if (current.typing?.length) log.append(el('p', current.typing.map(person=>person.name).join(', ')+' está escribiendo…'));
    log.scrollTop=changedRoom||nearBottom?log.scrollHeight:previousTop;
    if(changedRoom||mode!=='info') renderInfo();
  }
  function renderInfo() {
    const room=current.room; info.replaceChildren(infoBack(), el('h2', room.name));
    if (room.description) info.append(el('p', room.description));
    info.append(el('p','Tu rol · '+room.role));
    button(info, room.muted?'Activar avisos':'Silenciar avisos', async()=>{ await rpc('mute',{room:room.id, muted:!room.muted}); await openRoom(room.id,{keep:true}); });
    const finder=el('input'); finder.placeholder='Buscar en el historial'; finder.setAttribute('aria-label','Buscar en el historial');
    info.append(finder);
    button(info,'Buscar', async()=>{
      const result=await rpc('search',{room:room.id, q:finder.value});
      const box=el('div'); box.replaceChildren();
      if (!result.messages.length) box.append(el('p','Sin coincidencias.'));
      for (const message of result.messages) button(box, message.name+' · '+message.body, async()=>openRoom(room.id,{keep:true}));
      info.append(box);
    });
    info.append(el('h3','Miembros'));
    for (const member of current.members) {
      const row=el('div'); row.className='kc-member';
      const personButton=button(row, member.name+' · '+member.role+' · '+presenceLabel(member.presence), ()=>{});bindPerson(personButton,member.id,member.name);
      if (room.kind==='group' && ['owner','admin'].includes(room.role) && !sameId(member.id, home.me.id) && member.role!=='owner') {
        button(row,'Moderador', async()=>{ await rpc('role',{room:room.id, user:member.id, role:'moderator'}); await openRoom(room.id,{keep:true}); });
        button(row,'Expulsar', async()=>{ await rpc('kick',{room:room.id, user:member.id}); await openRoom(room.id,{keep:true}); });
      }
      info.append(row);
    }
    if (room.kind==='group') {
      if (['owner','admin','moderator'].includes(room.role)) button(info,'Invitar', ()=>ask('Invitar',[{name:'user', label:'Persona', options:[['','Seleccionar'], ...home.people.filter(person=>!current.members.some(member=>sameId(member.id, person.id))).map(person=>[person.id, person.name])]}], 'Invitar', async inputs=>{ await rpc('invite',{room:room.id, user:inputs.user.value}); status('Invitación enviada'); await refresh(); }));
      if (['owner','admin'].includes(room.role)) {
        button(info,'Editar grupo', ()=>ask('Editar grupo',[{name:'name', label:'Nombre', value:room.name, maxLength:80},{name:'description', label:'Descripción', value:room.description, maxLength:500, required:false}], 'Guardar', async inputs=>{ await rpc('group_update',{room:room.id, name:inputs.name.value, description:inputs.description.value}); await openRoom(room.id); }));
        button(info,'Imagen del grupo', async()=>{
          const picker=el('input'); picker.type='file'; picker.accept='image/jpeg,image/png,image/webp';
          picker.onchange=async()=>{ const raw=picker.files?.[0]; if(!raw) return; const chosen=await preparePhoto(raw); const ticket=await rpc('upload_ticket',{purpose:'room', room:room.id, name:chosen.name, mime:chosen.type, bytes:chosen.size}); await upload(ticket.path, chosen); await rpc('group_update',{room:room.id, image_path:ticket.path}); await openRoom(room.id); };
          picker.click();
        });
      }
      if (room.role==='owner') button(info,'Transferir administración', ()=>ask('Transferir',[{name:'user', label:'Nuevo administrador', options:current.members.filter(member=>!sameId(member.id, home.me.id)).map(member=>[member.id, member.name])}], 'Transferir', async inputs=>{ await rpc('transfer',{room:room.id, user:inputs.user.value}); await openRoom(room.id); }));
      button(info,'Abandonar grupo', async()=>{ await rpc('leave',{room:room.id}); selected=''; current=null; await refresh(); renderThread(); setMode('list'); });
    }
  }
  async function refresh() {
    if(refreshing)return; refreshing=true; const version=epoch;
    try { const next=await rpc('home',{q:''}); if(version!==epoch)return; home=next; renderHome();
      if(callBaseline)for(const room of home.rooms||[]){const call=parseCallMessage(room.last_body);const at=room.last_at||room.last_message_at||room.updated_at;if(call&&at&&!sameId(room.id,selected)&&!sameId(room.last_author||room.last_sender,home?.me?.id))maybeRing(call,{id:'home-'+room.id+'-'+at,created_at:at},room.kind,room.name,room.id);}
      if(selected)await openRoom(selected,{keep:true,version}); } finally { refreshing=false; }
  }
  async function openRoom(id, options={}) {
    selected=id; if (!options.keep) { reply=null; editing=null; replyBar.hidden=true; field.value=''; }
    const version=options.version||epoch;
    const request=++threadRequest; const next=await rpc('thread',{room:id});
    if (version!==epoch || request!==threadRequest || !sameId(selected,id)) return; current=next;
    const last=current.messages.at(-1);
    if (last) rpc('read',{room:id, message:last.id}).catch(()=>{});
    renderHome(); renderThread(); if (!options.keep) setMode('thread');
  }
  search.oninput=renderHome;
  attach.onclick=()=>{file.accept='image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,.docx,.xlsx,audio/*';file.removeAttribute('capture');file.click();};
  cameraBtn.onclick=()=>{file.accept='image/*';file.setAttribute('capture','environment');file.click();};
  const syncComposer=()=>{const has=!!field.value.trim()||!!pendingFile;send.hidden=!has;voiceBtn.hidden=has;};
  field.addEventListener('input',syncComposer);syncComposer();
  let recorder=null,recChunks=[];
  voiceBtn.onclick=async()=>{
    if(recorder&&recorder.state==='recording'){recorder.stop();return;}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      recChunks=[];recorder=new MediaRecorder(stream);
      recorder.ondataavailable=event=>{if(event.data.size)recChunks.push(event.data);};
      recorder.onstop=async()=>{
        stream.getTracks().forEach(track=>track.stop());
        voiceBtn.classList.remove('recording');voiceBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
        const blob=new Blob(recChunks,{type:recorder.mimeType||'audio/webm'});
        if(blob.size<800){status('Nota de voz demasiado corta');return;}
        pendingFile=new File([blob],'nota-de-voz.webm',{type:blob.type});
        replyBar.hidden=false;replyBar.textContent='Nota de voz lista · toca enviar';
        syncComposer();composer.requestSubmit();
      };
      recorder.start();voiceBtn.classList.add('recording');voiceBtn.textContent='⏹';
      status('Grabando nota de voz… toca ⏹ para enviarla');
    }catch{status('No diste permiso de micrófono. Actívalo para mandar notas de voz.');}
  };
  file.onchange=async()=>{ const raw=file.files?.[0]||null; pendingFile=raw&&raw.type.startsWith('image/')&&raw.type!=='image/gif'?await preparePhoto(raw):raw; replyBar.hidden=false; replyBar.textContent=pendingFile?'Archivo listo · '+pendingFile.name:''; syncComposer(); };
  emojiBar.onclick=event=>{ if (event.target.dataset.emoji) field.value+=event.target.dataset.emoji; field.focus(); };
  field.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&matchMedia('(pointer:fine)').matches){event.preventDefault();if(!send.disabled)composer.requestSubmit();}});
  field.addEventListener('input', ()=>{
    if (!selected || Date.now()-typingSent<2000) return;
    typingSent=Date.now(); rpc('typing',{room:selected}).catch(()=>{});
  });
  composer.onsubmit=async event=>{
    event.preventDefault(); if (!selected || send.disabled) return;
    const roomAtSend=selected; const text=field.value.trim(); if (!text && !pendingFile) return;
    send.disabled=true;
    const optimistic=!editing&&!pendingFile;
    let pending;
    if(optimistic){pending=el('article');pending.className='kc-msg mine kc-pending';pending.append(el('p',text),el('small','Enviando…'));log.append(pending);log.scrollTop=log.scrollHeight;field.value='';}
    try {
      if (editing) { await rpc('edit',{message:editing.id, body:text}); editing=null; }
      else {
        let attachment;
        if (pendingFile) {
          const ticket=await rpc('upload_ticket',{room:selected, name:pendingFile.name, mime:pendingFile.type||'application/octet-stream', bytes:pendingFile.size});
          await upload(ticket.path, pendingFile);
          attachment={path:ticket.path, name:pendingFile.name, mime:pendingFile.type||'application/octet-stream', bytes:pendingFile.size};
        }
        await rpc('send',{room:selected, body:text||pendingFile.name, reply_to:reply?.id||null, client_id:crypto.randomUUID(), attachment});
      }
      if(sameId(selected,roomAtSend)){if(!optimistic)field.value=''; pendingFile=null; file.value=''; reply=null; replyBar.hidden=true; await openRoom(roomAtSend,{keep:true});}
    } catch(error) { if(optimistic&&sameId(selected,roomAtSend)){pending?.remove();if(!field.value)field.value=text;} status(error.message); }
    finally { pending?.remove(); send.disabled=false; syncComposer(); }
  };
  async function open() {
    await rpc('presence',{state:document.hidden?'away':'online'}).catch(error=>status(error.message));
    await refresh();
    callBaseline=true;
    if(home?.me?.company)companyName.textContent=home.me.company;
    if(!selected){const general=home?.rooms.find(room=>room.kind==='channel'&&room.slug==='general');if(general)await openRoom(general.id).catch(error=>status(error.message));}
    if (!socket && live && !root.hidden && home) socket=live(()=>{
      if (!root.hidden && !document.hidden) refresh().catch(error=>status(error.message));
    });
  }
  document.addEventListener('visibilitychange', ()=>{ if (!root.hidden) rpc('presence',{state:document.hidden?'away':'online'}).catch(()=>{}); });
  let lastPoll=0;
  setInterval(()=>{
    const interval=socket?.subscribed?.()?60000:4000;
    if (document.hidden || root.hidden || !home || Date.now()-lastPoll<interval) return;
    lastPoll=Date.now();refresh().catch(error=>status(error.message));
  },4000);
  renderThread();
  return {
    open,
    async leave(){ try { await rpc('presence',{state:'offline'}); } catch {} finally { socket?.close(); socket=null; } },
    reset(){ epoch++; threadRequest++; renderedRoom=''; renderedSignature=''; selected=''; current=null; home=null; reply=null; editing=null; pendingFile=null; socket?.close(); socket=null; for (const url of blobs.values()) URL.revokeObjectURL(url); blobs.clear(); avatars.clear(); list.replaceChildren(); log.replaceChildren(); info.replaceChildren(el('h2','Información')); title.textContent='Selecciona una conversación'; field.value=''; }
  };
}
export function startLive({base, apikey, token, onChange}) { return connectSocket({base, apikey, token, onChange}); }
