// KELO AI: session-only conversation workspace. No credentials or conversation storage.
export function mountKeloAI({auth,api}){
 const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node};
 const btn=(t,fn,cls)=>{const b=el('button',t,cls);b.type='button';b.onclick=fn;return b};
 const dialog=el('dialog',undefined,'kelo-ai');dialog.setAttribute('aria-label','KELO AI');
 const shell=el('div',undefined,'kai-shell'),side=el('aside',undefined,'kai-side'),main=el('section',undefined,'kai-main');
 const brand=el('div','✦  KELO / AI','kai-brand'),history=el('nav',undefined,'kai-history');history.setAttribute('aria-label','Conversaciones de esta sesión');
 const top=el('header',undefined,'kai-top'),title=el('strong','KELO AI'),model=el('select');model.setAttribute('aria-label','Seleccionar modelo');
 const catalog=el('p','Catálogo pendiente','kai-catalog'),notice=el('p','','kai-notice');notice.setAttribute('role','status');
 const close=btn('Cerrar',()=>dialog.close(),'kai-plain'),toggle=btn('Historial',()=>side.classList.toggle('kai-visible'),'kai-plain');
 const log=el('div',undefined,'kai-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');
 const welcome=el('div',undefined,'kai-welcome');welcome.append(el('span','✦','kai-mark'),el('h1','¿Qué vamos a crear hoy?'),el('p','Tu espacio para aprender, resolver y construir. Elige un modelo y empieza.'));
 const prompts=el('div',undefined,'kai-prompts');for(const t of ['Explícame un tema paso a paso','Ayúdame a organizar una idea de negocio','Escribe y mejora un texto','Ayúdame a programar'])prompts.append(btn(t,()=>{input.value=t;input.focus()},'kai-prompt'));welcome.append(prompts);
 const form=el('form',undefined,'kai-form'),input=el('textarea');input.rows=2;input.maxLength=4000;input.placeholder='Escribe un mensaje…';input.setAttribute('aria-label','Mensaje');
 const send=el('button','Enviar ↑','kai-send');send.type='submit';
 const composer=el('div',undefined,'kai-composer');composer.append(input,send);
 const consent=el('input');consent.type='checkbox';const consentText=el('span'),consentLabel=el('label',undefined,'kai-consent');consentLabel.append(consent,consentText);
 const retry=btn('Reintentar',()=>{const c=active();if(c?.failed)void submit(c.failed,true)},'kai-plain');retry.hidden=true;
 form.append(composer,consentLabel,notice,retry);
 let chats=[],current=null,serial=0,epoch=0,loading=false;
 const active=()=>chats.find(c=>c.id===current);
 let choices=new Map([['groq|auto',{provider:'groq',model:'auto',name:'Groq'}]]);
 function addOption(value,label,disabled=false){const o=el('option',label);o.value=value;o.disabled=disabled;model.append(o)}
 addOption('groq|auto','Groq · Automático');
 function selected(){return choices.get(model.value)||choices.get('groq|auto')}
 function consentCopy(){consentText.textContent='Autorizo enviar este mensaje y el contexto reciente a '+selected().name+'. No incluyas datos privados ni llaves.'}
 consentCopy();model.onchange=()=>{consent.checked=false;consentCopy()};
 function newChat(){if(chats.length>=20){const idx=chats.findIndex(c=>!c.busy&&c.id!==current);if(idx<0)return;chats.splice(idx,1)}const c={id:++serial,title:'Nueva conversación',messages:[],busy:false,failed:null,status:''};chats.push(c);current=c.id;input.value='';render();side.classList.remove('kai-visible');input.focus()}
 function render(){
  const c=active();history.replaceChildren();for(const item of [...chats].reverse()){const b=btn(item.title,()=>{current=item.id;input.value='';render();side.classList.remove('kai-visible')},'kai-history-item');b.setAttribute('aria-current',item.id===current?'true':'false');history.append(b)}
  log.replaceChildren();if(!c?.messages.length)log.append(welcome);else for(const m of c.messages){const row=el('article',undefined,'kai-msg kai-'+m.role);row.append(el('div',m.role==='user'?'Tú':'✦  KELO AI','kai-msg-label'),el('div',m.content,'kai-text'));if(m.role==='assistant'){const foot=el('div',undefined,'kai-msg-foot');foot.append(el('span',m.model||''),btn('Copiar',async()=>{try{await navigator.clipboard.writeText(m.content);notice.textContent='Respuesta copiada.'}catch{notice.textContent='Selecciona el texto para copiarlo.'}},'kai-plain'));row.append(foot)}log.append(row)}
  if(c?.busy)log.append(el('div','✦  Preparando respuesta…','kai-thinking'));
  notice.textContent=c?.status||'';retry.hidden=!c?.failed||!!c.busy;send.disabled=!!c?.busy||!auth.isAdmin();input.disabled=!auth.isAdmin();model.disabled=!!c?.busy;log.scrollTop=log.scrollHeight;
 }
 async function refresh(){
  if(loading||!auth.isAdmin())return;loading=true;const e=epoch;catalog.textContent='Consultando catálogo…';
  try{const data=await api('models');if(e!==epoch)return;const prior=model.value;model.replaceChildren();choices=new Map([['groq|auto',{provider:'groq',model:'auto',name:'Groq'}]]);
   addOption('groq|auto','Groq · Automático');
   for(const p of data.providers||[]){const group=el('optgroup');group.label=p.name;model.append(group);
    if(!p.configured){const o=el('option','Sin conexión');o.disabled=true;group.append(o);continue}
    if(p.id!=='groq'){const v=p.id+'|auto',o=el('option','Automático · '+p.remaining+' restantes');o.value=v;o.disabled=!p.available;choices.set(v,{provider:p.id,model:'auto',name:p.name});group.append(o)}
    for(const m of p.models||[]){const v=p.id+'|'+m.id,o=el('option',m.name+(p.catalogVerified?' · verificado':' · configurado'));o.value=v;o.disabled=!p.available;choices.set(v,{provider:p.id,model:m.id,name:p.name});group.append(o)}
   }
   model.value=choices.has(prior)?prior:'groq|auto';if(model.value!==prior)consent.checked=false;consentCopy();catalog.textContent=data.catalog?.available?'Models.dev · '+data.catalog.providers+' proveedores · '+data.catalog.models+' modelos registrados':'Catálogo externo no disponible · puedes utilizar Groq'; 
  }catch{if(e===epoch)catalog.textContent='Catálogo no disponible · puedes utilizar Groq'}finally{if(e===epoch)loading=false}
 }
 async function submit(text,retrying=false){
  const c=active();if(!c||!text||c.busy||!auth.isAdmin())return;if(!consent.checked){notice.textContent='Autoriza el envío al proveedor seleccionado.';return}
  if(!retrying){if(c.failed){notice.textContent='Reintenta el mensaje anterior o abre un chat nuevo.';return}c.messages.push({role:'user',content:text});if(c.messages.length===1)c.title=text.slice(0,42);input.value=''}
  const chosen=selected(),e=epoch;c.failed=null;c.busy=true;c.status=chosen.name+' está pensando…';render();
  const messages=c.messages.slice(-11).map(({role,content})=>({role,content:content.slice(0,4000)}));while(messages.reduce((n,m)=>n+m.content.length,0)>16000)messages.shift();
  try{const d=await api('free-chat',{messages,consent:true,provider:chosen.provider,model:chosen.model});if(e!==epoch)return;if(d.mode!=='cloud-chat'||d.provider!==chosen.provider)throw Error('No hubo respuesta del proveedor elegido');c.messages.push({role:'assistant',content:d.text,model:d.model});c.status=d.model+' · '+d.latencyMs+' ms';if(c.messages.length>100)c.messages.splice(0,2)}
  catch(err){if(e===epoch){c.failed=text;c.status=err.message}}
  finally{if(e===epoch){c.busy=false;if(current===c.id)render()}}
 }
 form.onsubmit=e=>{e.preventDefault();void submit(input.value.trim())};
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}});
 toggle.textContent='☰';toggle.setAttribute('aria-label','Historial');const capsule=el('div',undefined,'kai-glass');const options=el('div',undefined,'kai-glass-options');options.hidden=true;const more=btn('•••',()=>{options.hidden=!options.hidden;more.setAttribute('aria-expanded',String(!options.hidden))},'kai-plain');more.setAttribute('aria-label','Más opciones');more.setAttribute('aria-expanded','false');const fresh=btn('＋',newChat,'kai-plain');fresh.setAttribute('aria-label','Nuevo chat');const controls=el('div',undefined,'kai-glass-controls');controls.append(fresh,more);options.append(model,close);capsule.append(controls,options);top.append(toggle,title,capsule);dialog.addEventListener('click',e=>{if(!capsule.contains(e.target)){options.hidden=true;more.setAttribute('aria-expanded','false')}});const style=el('style',`
.kelo-ai .kai-main{position:relative}.kelo-ai .kai-top{position:absolute;inset:0 0 auto;z-index:4;display:flex;justify-content:space-between;align-items:flex-start;background:transparent;border:0;padding: max(12px,env(safe-area-inset-top)) 16px 12px;pointer-events:none}.kelo-ai .kai-top>*{pointer-events:auto}.kelo-ai .kai-top>strong{opacity:0}.kelo-ai .kai-top>button,.kelo-ai .kai-glass{border:1px solid #8885;border-radius:30px;background:rgba(245,245,245,.8);backdrop-filter:blur(24px) saturate(160%);-webkit-backdrop-filter:blur(24px) saturate(160%);box-shadow:inset 0 1px 2px #fff4,0 3px 14px #0002}.kelo-ai .kai-top>button{width:46px;height:46px;font-size:22px}.kai-glass-controls{display:flex;justify-content:flex-end}.kai-glass-controls button{min-width:46px;min-height:46px;font-size:21px}.kai-glass-options:not([hidden]){display:grid;gap:8px;padding:8px 12px;max-width:70vw}.kai-glass-options[hidden]{display:none!important}.kelo-ai .kai-log{padding-top:calc(84px + env(safe-area-inset-top))}.kelo-ai .kai-composer{border-radius:32px}.kelo-ai .kai-user .kai-text{border-radius:24px}.kelo-ai .kai-side.kai-visible{z-index:6}@media(prefers-color-scheme:dark){.kelo-ai,.kelo-ai .kai-main{background:#000;color:#eee}.kelo-ai .kai-top>button,.kelo-ai .kai-glass{background:rgba(42,42,42,.78);color:#fff;border-color:#ffffff25}.kelo-ai .kai-composer{background:#202020;border-color:#ffffff25}}
`);dialog.append(style);side.append(brand,btn('+ Nueva conversación',newChat,'kai-new'),history,catalog,btn('Actualizar modelos',()=>void refresh(),'kai-plain'));main.append(top,log,form);shell.append(side,main);dialog.append(shell);document.body.append(dialog);
 const entry=document.getElementById('openKeloAI');if(entry)entry.onclick=()=>{if(!dialog.open)dialog.showModal();if(!auth.isAdmin()){notice.textContent='Disponible para administración.';send.disabled=true;input.disabled=true;return}if(!active())newChat();else render();void refresh();input.focus()};
 dialog.addEventListener('close',()=>{consent.checked=false;side.classList.remove('kai-visible')});
 return {reset(){epoch++;loading=false;chats=[];current=null;consent.checked=false;model.value='groq|auto';consentCopy();input.value='';render();if(dialog.open)dialog.close()}};
}

