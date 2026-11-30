import { connectSocket } from './realtime.js';
import { initials, presenceLabel, reactions, sameId } from './format.js';
import { preparePhoto } from '../../../core/turbo-media.js';

const el=(tag, text='')=>Object.assign(document.createElement(tag), {textContent:text});
const when=(value)=>value?new Date(value).toLocaleString('es-US'):'';

export function connectWorkspace({rpc, upload, download, status, live}) {
  const root=document.getElementById('connectView');
  root.replaceChildren();
  root.className='kc-root';
  const shell=el('div'), nav=el('aside'), thread=el('section'), info=el('aside');
  shell.className='kc'; nav.className='kc-nav'; thread.className='kc-thread'; info.className='kc-info';
  const search=el('input'), list=el('div'), log=el('div'), title=el('h2','Selecciona una conversación'), sub=el('p'), composer=el('form'), field=el('textarea'), file=el('input'), send=el('button','Enviar');
  search.placeholder='Buscar personas o salas'; search.setAttribute('aria-label','Buscar en Connect');
  list.className='kc-list'; log.className='kc-log'; log.setAttribute('role','log'); sub.className='kc-sub';
  field.maxLength=4000; field.rows=2; field.placeholder='Escribe un mensaje. Usa @todos o @nombre'; field.setAttribute('aria-label','Mensaje');
  file.type='file'; file.hidden=true; file.accept='image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,.docx,.xlsx';
  send.className='primary'; send.type='submit';
  const tools=el('div'), replyBar=el('p'), back=el('button','Atrás'), details=el('button','Info'), attach=el('button','Archivo'), emojiBar=el('div');
  tools.className='kc-tools'; replyBar.className='kc-reply'; replyBar.hidden=true; emojiBar.className='kc-emojis';
  back.type=details.type=attach.type='button'; back.className='kc-back'; details.className='kc-back';
  for (const emoji of reactions) { const b=el('button', emoji); b.type='button'; b.dataset.emoji=emoji; emojiBar.append(b); }
  const head=el('header'), sideHead=el('header');
  sideHead.append(el('strong','KELO Connect'), el('span','Comunicación interna'));
  head.append(back, Object.assign(el('div'), {className:'kc-heading'}), details);
  head.querySelector('.kc-heading').append(title, sub);
  composer.append(replyBar, field, emojiBar, tools);
  tools.append(attach, file, send);
  thread.append(head, log, composer);
  info.append(el('h2','Información'));
  const tabs=el('div'); tabs.className='kc-tabs'; let tab='general'; for(const [id,label] of [['general','General'],['dm','Privados'],['group','Mis grupos'],['community','Comunidad']]) { const b=el('button',label); b.type='button'; b.dataset.tab=id; b.onclick=()=>{tab=id; search.value=''; renderHome();}; tabs.append(b); } nav.append(sideHead, tabs, search, list);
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
  function renderThread() {
    const room=current?.room; composer.hidden=!room;
    if (!room) { title.textContent='Selecciona una conversación'; sub.textContent='Canales, grupos y mensajes privados del equipo.'; log.replaceChildren(el('p','Elige una sala o solicita una conversación.')); info.replaceChildren(infoBack(), el('h2','Información'), el('p','Aquí verás miembros, lectura y permisos.')); return; }
    title.textContent=room.name; sub.textContent=(room.kind==='channel'?'Canal':room.kind==='group'?'Grupo':'Conversación privada')+(room.muted?' · silenciado':'');
    const previousTop=log.scrollTop, nearBottom=log.scrollHeight-log.clientHeight-previousTop<100, changedRoom=!sameId(renderedRoom,room.id); const signature=JSON.stringify([room.id,current.messages,current.typing,current.members]); if(signature===renderedSignature)return; renderedSignature=signature; renderedRoom=room.id;
    log.replaceChildren();
    let lastDay='';
    const pins=(current.messages||[]).filter(message=>message.pinned);
    if (pins.length) { const bar=el('div','Fijados · '+pins.map(message=>message.body).join(' · ')); bar.className='kc-pins'; log.append(bar); }
    if (!current.messages.length) log.append(el('p','Esta conversación todavía no tiene mensajes.'));
    for (const message of current.messages) {
      const day=new Date(message.created_at).toLocaleDateString('es-US');if(day!==lastDay){const divider=el('div',day===new Date().toLocaleDateString('es-US')?'Hoy':day);divider.className='kc-day';log.append(divider);lastDay=day;}
      const mine=sameId(message.author, home?.me.id);
      const row=el('article'); row.className='kc-msg'+(mine?' mine':'')+(message.deleted_at?' deleted':'');
      const meta=el('div'); meta.className='kc-meta';
      const author=el(mine?'strong':'button',message.name);
      if(!mine){author.type='button';author.className='kc-author';author.setAttribute('aria-label','Abrir perfil y chat privado con '+message.name);bindPerson(author,message.author,message.name);}
      meta.append(author, el('time', new Date(message.created_at).toLocaleTimeString('es-US',{hour:'2-digit',minute:'2-digit'})+(message.edited_at?' · editado':'')));
      row.append(meta);
      if (message.reply) row.append(el('blockquote', message.reply.name+' · '+(message.reply.body||'Mensaje eliminado')));
      row.append(el('p', message.deleted_at?'Mensaje eliminado':message.body));
      for (const file of message.attachments||[]) {
        const link=el('button', file.name); link.type='button';
        link.onclick=async()=>{ const blob=await download(file.path); const url=URL.createObjectURL(blob); blobs.set(url,url); if (file.mime.startsWith('image/')) { const image=el('img'); image.alt=file.name; image.src=url; row.append(image); } else { const anchor=el('a', 'Descargar '+file.name); anchor.href=url; anchor.download=file.name; anchor.click(); } };
        row.append(link);
      }
      if (message.reactions?.length) row.append(el('small', message.reactions.map(item=>item.emoji+' '+item.count).join('  ')));
      if (!message.deleted_at) {
        const menu=el('details'); menu.className='kc-message-menu'; const toggle=el('summary','⋯'); toggle.setAttribute('aria-label','Acciones del mensaje'); menu.append(toggle); const bar=el('div'); bar.className='kc-msg-actions';
        for (const emoji of reactions) button(bar, emoji, async()=>{ await rpc('react',{message:message.id, emoji}); await openRoom(selected, {keep:true}); });
        button(bar,'Responder', ()=>{ reply=message; editing=null; replyBar.hidden=false; replyBar.textContent='Respondiendo a '+message.name+' · '+message.body.slice(0,80); field.focus(); });
        if (mine) button(bar,'Editar', ()=>{ editing=message; reply=null; replyBar.hidden=false; replyBar.textContent='Editando tu mensaje'; field.value=message.body; });
        if (mine || ['owner','admin','moderator'].includes(room.role) || home?.me.admin) button(bar,'Eliminar', ()=>ask('Eliminar mensaje',[], 'Eliminar', async()=>{ await rpc('delete',{message:message.id}); await openRoom(selected,{keep:true}); }));
        if (['owner','admin','moderator'].includes(room.role)) button(bar, message.pinned?'Desfijar':'Fijar', async()=>{ await rpc('pin',{message:message.id, pinned:!message.pinned}); await openRoom(selected,{keep:true}); });
        menu.append(bar); row.append(menu);
      }
      if (room.kind==='dm' && mine) {
        const other=current.members.find(member=>!sameId(member.id, home.me.id));
        if (other && Number(other.last_read_id)>=Number(message.id)) row.append(el('small','Leído'));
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
    try { const next=await rpc('home',{q:''}); if(version!==epoch)return; home=next; renderHome(); if(selected)await openRoom(selected,{keep:true,version}); } finally { refreshing=false; }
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
  attach.onclick=()=>file.click();
  file.onchange=async()=>{ const raw=file.files?.[0]||null; pendingFile=raw&&raw.type.startsWith('image/')&&raw.type!=='image/gif'?await preparePhoto(raw):raw; replyBar.hidden=false; replyBar.textContent=pendingFile?'Archivo listo · '+pendingFile.name:''; };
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
    finally { pending?.remove(); send.disabled=false; }
  };
  async function open() {
    await rpc('presence',{state:document.hidden?'away':'online'}).catch(error=>status(error.message));
    await refresh();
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
