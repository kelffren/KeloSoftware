// KELO AI: session-only conversation workspace. No credentials or conversation storage.
export function mountKeloAI({auth,api}){
 const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node};
 const btn=(t,fn,cls)=>{const b=el('button',t,cls);b.type='button';b.onclick=fn;return b};
 const dialog=el('dialog',undefined,'kelo-ai');dialog.setAttribute('aria-label','KELO AI');
 const shell=el('div',undefined,'kai-shell'),side=el('aside',undefined,'kai-side'),main=el('section',undefined,'kai-main');
 const brand=el('div','✦  KELO / AI','kai-brand'),history=el('nav',undefined,'kai-history');history.setAttribute('aria-label','Conversaciones de esta sesión');
 const top=el('header',undefined,'kai-top'),title=el('strong','KELO AI'),model=el('select');model.setAttribute('aria-label','Seleccionar modelo');
 const catalog=el('p','Catálogo pendiente','kai-catalog'),notice=el('p','','kai-notice');notice.setAttribute('role','status');
 const close=btn('Cerrar',()=>{hideChat()},'kai-plain'),toggle=btn('Historial',()=>side.classList.toggle('kai-visible'),'kai-plain');
 const log=el('div',undefined,'kai-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');
 const welcome=el('div',undefined,'kai-welcome');welcome.append(el('span','✦','kai-mark'),el('h1','¿Qué vamos a crear hoy?'),el('p','Tu espacio para aprender, resolver y construir. Elige un modelo y empieza.'));
 const prompts=el('div',undefined,'kai-prompts');for(const t of ['Explícame un tema paso a paso','Ayúdame a organizar una idea de negocio','Escribe y mejora un texto','Ayúdame a programar'])prompts.append(btn(t,()=>{input.value=t;input.focus()},'kai-prompt'));welcome.append(prompts);
 const form=el('form',undefined,'kai-form'),input=el('textarea');input.rows=2;input.maxLength=4000;input.placeholder='Escribe un mensaje…';input.setAttribute('aria-label','Mensaje');
 const send=el('button','Enviar ↑','kai-send');send.type='submit';
 const composer=el('div',undefined,'kai-composer');composer.append(input,send);
 const consentText=el('p',undefined,'kai-consent');
 const retry=btn('Reintentar',()=>{const c=active();if(c?.failed)void submit(c.failed,true)},'kai-plain');retry.hidden=true;
 form.append(composer,notice,retry);
 let toolMode=false;
 let chats=[],current=null,serial=0,epoch=0,loading=false,lastCatalogAt=0;const drafts=new Map();
 const active=()=>chats.find(c=>c.id===current);
 const personalKeys=new Map(),personalRows=new Map(),activeModels=new Set(auth.isAdmin()?['groq|auto']:[]),observed=new Map();let catalogRows=[];
 function canChat(){return !!auth.token()}
 const guide={groq:['Groq','https://console.groq.com/keys'],gemini:['Google Gemini','https://aistudio.google.com/apikey'],openai:['OpenAI','https://platform.openai.com/api-keys']};
 function tier(id){if(/120b|70b|pro|opus|gpt-5(?!.*mini|.*nano)|^o[134](?!.*mini)/i.test(id))return 'Avanzada';if(/8b|mini|nano|flash|instant|lite|gemma/i.test(id))return 'Ligera';return 'General'}
 function speed(id){return /instant|flash|nano|8b|lite/i.test(id)?'Rápida':/120b|70b|pro|reason|thinking/i.test(id)?'Variable':'Sin medir'}
 function cost(provider){return provider==='groq'||provider==='gemini'?'Plan gratuito posible':'Pago posible'}
 function rebuildSelector(preferred=model.value){model.replaceChildren();choices=new Map();for(const r of catalogRows.filter(r=>activeModels.has(r.value)).slice(0,10)){choices.set(r.value,r);addOption(r.value,r.name+' · '+r.model,!r.available)}if(choices.has(preferred))model.value=preferred;else model.selectedIndex=0;consentCopy();updateCaption()}
 function mergeCatalog(shared=[]){catalogRows=[...shared,...personalRows.values()].flat();for(const v of [...activeModels])if(!catalogRows.some(r=>r.value===v))activeModels.delete(v);rebuildSelector()}
 let sharedRows=auth.isAdmin()?[{value:'groq|auto',provider:'groq',model:'auto',name:'Groq',available:true}]:[];
 catalogRows=sharedRows.slice();
 let choices=new Map([['groq|auto',{provider:'groq',model:'auto',name:'Groq'}]]);
 function addOption(value,label,disabled=false){const o=el('option',label);o.value=value;o.disabled=disabled;model.append(o)}
 addOption('groq|auto','Groq · Automático');
 function selected(){return choices.get(model.value)||{provider:'',model:'',name:'Sin modelo'}}
 function consentCopy(){consentText.textContent='Al enviar, el mensaje y contexto reciente se comparten con '+selected().name+'. No incluyas datos privados ni llaves.';send.title='Enviar a '+selected().name;send.setAttribute('aria-label','Enviar mensaje a '+selected().name)}
 consentCopy();model.onchange=()=>{consentCopy()};
 function newChat(){if(chats.length>=20){const idx=chats.findIndex(c=>!c.busy&&c.id!==current);if(idx<0)return;chats.splice(idx,1)}const c={id:++serial,title:'Nueva conversación',messages:[],busy:false,failed:null,status:''};drafts.set(current,input.value);chats.push(c);current=c.id;input.value='';render();side.classList.remove('kai-visible');input.blur()}
 let renderedChat=null,renderedMessages=[],historyKey='',thinking=null,scrollFrame=0;
 function render(){
  const c=active(),key=JSON.stringify(chats.map(item=>[item.id,item.title,item.id===current]));
  if(key!==historyKey){historyKey=key;const fragment=document.createDocumentFragment();for(const item of [...chats].reverse()){const b=btn(item.title,()=>{drafts.set(current,input.value);current=item.id;input.value=drafts.get(current)||'';input.style.height='auto';render();side.classList.remove('kai-visible')},'kai-history-item');b.setAttribute('aria-current',item.id===current?'true':'false');fragment.append(b)}history.replaceChildren(fragment)}
  const messages=c?.messages||[],changed=renderedChat!==current,nearBottom=log.scrollHeight-log.scrollTop-log.clientHeight<100;
  const rebuild=changed||renderedMessages.length>messages.length||renderedMessages.some((m,i)=>m!==messages[i]);
  if(changed){log.classList.remove('kai-switch');requestAnimationFrame(()=>{if(renderedChat===current)log.classList.add('kai-switch')})}if(rebuild){log.replaceChildren();renderedMessages=[];thinking=null;renderedChat=current}
  if(thinking){thinking.remove();thinking=null}
  if(!messages.length){if(!log.contains(welcome))log.append(welcome)}else{welcome.remove();const fragment=document.createDocumentFragment();for(const m of messages.slice(renderedMessages.length)){const row=el('article',undefined,'kai-msg kai-'+m.role);row.append(el('div',m.role==='user'?'Tú':'✦  KELO AI','kai-msg-label'),el('div',m.content,'kai-text'));if(m.role==='assistant'){const foot=el('div',undefined,'kai-msg-foot');foot.append(el('span',m.model||''),btn('Copiar',async()=>{try{await navigator.clipboard.writeText(m.content);notice.textContent='Respuesta copiada.'}catch{notice.textContent='Selecciona el texto para copiarlo.'}},'kai-plain'));if(m.job)foot.append(btn('Ver trabajo en PC',()=>void openTools(),'kai-plain'));if(m.artifact)foot.append(btn('Descargar '+m.artifact.name,()=>downloadArtifact(m.artifact),'kai-plain'));row.append(foot)}fragment.append(row)}log.append(fragment)}
  const added=messages.length>renderedMessages.length;renderedMessages=messages.slice();
  if(c?.busy){thinking=el('div','✦  Preparando respuesta…','kai-thinking');log.append(thinking)}
  notice.textContent=c?.status||'';retry.hidden=!c?.failed||!!c.busy;send.disabled=!!c?.busy||!canChat()||!model.value;input.disabled=!canChat();model.disabled=!!c?.busy;
  if(changed||nearBottom||added&&messages[messages.length-1]?.role==='user'){cancelAnimationFrame(scrollFrame);scrollFrame=requestAnimationFrame(()=>{log.scrollTop=log.scrollHeight})}
 }
 async function refresh(){
  if(loading||!auth.isAdmin())return;loading=true;const e=epoch;catalog.textContent='Consultando catálogo…';
  try{const data=await api('models');if(e!==epoch)return;sharedRows=[];
 for(const p of data.providers||[]){if(!p.configured)continue;sharedRows.push({value:p.id+'|auto',provider:p.id,model:'auto',name:p.name,available:p.available});for(const m of p.models||[])sharedRows.push({value:p.id+'|'+m.id,provider:p.id,model:m.id,name:p.name,available:p.available})}
 mergeCatalog(sharedRows);lastCatalogAt=Date.now();catalog.textContent='Modelos activos: '+activeModels.size+'/10';return;

  }catch{if(e===epoch)catalog.textContent='Catálogo no disponible · puedes utilizar Groq'}finally{if(e===epoch)loading=false}
 }
 async function submit(text,retrying=false){
  const c=active();if(!c||!text||c.busy||!canChat()||!model.value)return;
  if(!retrying){if(c.failed){notice.textContent='Reintenta el mensaje anterior o abre un chat nuevo.';return}c.messages.push({role:'user',content:text});if(c.messages.length===1)c.title=text.slice(0,42);input.value='';input.style.height='auto'}
  const chosen=selected(),e=epoch;if(toolMode&&chosen.personal){toolMode=false;modeButton.textContent='Activar creación con IA'}if(chosen.personal&&!personalKeys.has(chosen.provider)){notice.textContent='Conecta tu cuenta primero';return}c.failed=null;c.busy=true;c.status=chosen.name+' está pensando…';render();
  const messages=c.messages.slice(-11).map(({role,content})=>({role,content:content.slice(0,4000)}));while(messages.reduce((n,m)=>n+m.content.length,0)>16000)messages.shift();
  try{const d=(chosen.personal?await api('personal-chat',{messages,consent:true,provider:chosen.provider,model:chosen.model,key:personalKeys.get(chosen.provider),costConsent:true}):await api('free-chat',{messages,consent:true,provider:chosen.provider,model:chosen.model,toolMode}));observed.set(chosen.value,d.latencyMs);if(e!==epoch)return;if(d.mode!=='cloud-chat'||d.provider!==chosen.provider)throw Error('No hubo respuesta del proveedor elegido');c.messages.push({role:'assistant',content:d.text,model:d.model,artifact:d.artifact,job:d.job});c.status=d.model+' · '+d.latencyMs+' ms';if(c.messages.length>100)c.messages.splice(0,2)}
  catch(err){if(e===epoch){c.failed=text;c.status=err.message}}
  finally{if(e===epoch){c.busy=false;if(current===c.id)render()}}
 }
 form.onsubmit=e=>{e.preventDefault();void submit(input.value.trim())};
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}});
 toggle.textContent='☰';toggle.setAttribute('aria-label','Historial');const capsule=el('div',undefined,'kai-glass');const options=el('div',undefined,'kai-glass-options');options.hidden=true;const more=btn('•••',()=>{options.hidden=!options.hidden;more.setAttribute('aria-expanded',String(!options.hidden))},'kai-plain');more.setAttribute('aria-label','Más opciones');more.setAttribute('aria-expanded','false');const fresh=btn('＋',newChat,'kai-plain');fresh.setAttribute('aria-label','Nuevo chat');const controls=el('div',undefined,'kai-glass-controls');const minimizeButton=btn('−',()=>minimizeChat(),'kai-plain');minimizeButton.setAttribute('aria-label','Minimizar KELO AI');const catalogButton=btn('Catálogo',openCatalog,'kai-plain kai-direct-catalog');catalogButton.setAttribute('aria-label','Catálogo IA');controls.append(minimizeButton,fresh,catalogButton,more);options.append(btn('Minimizar',()=>minimizeChat(),'kai-plain'),btn('Ventana ajustable / pantalla completa',()=>toggleFloating(),'kai-plain'),model,btn('Herramientas',()=>{options.hidden=true;void openTools()},'kai-plain'),close);capsule.append(controls,options);top.append(toggle,title,capsule);dialog.addEventListener('click',e=>{if(!capsule.contains(e.target)){options.hidden=true;more.setAttribute('aria-expanded','false')}});function downloadArtifact(a){
 if(!a||!['image/svg+xml','text/markdown'].includes(a.type)||typeof a.content!=='string'||a.content.length>20000)return;
 const u=URL.createObjectURL(new Blob([a.content],{type:a.type}));const link=el('a');link.href=u;link.download=a.name;link.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 }
 function downloadRemote(a){
  if(!a||!['image/png','video/mp4'].includes(a.type)||!/^kelo-[a-f0-9]{12}\.(png|mp4)$/.test(a.name)||typeof a.base64!=='string'||a.base64.length>2800000)throw Error('Archivo inválido');
  const raw=atob(a.base64),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));const u=URL.createObjectURL(new Blob([bytes],{type:a.type})),link=el('a');link.href=u;link.download=a.name;link.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 }
 const toolPanel=el('dialog');toolPanel.setAttribute('aria-label','Herramientas KELO');toolPanel.style.cssText='width:min(92vw,560px);max-height:80dvh;overflow:auto;border:1px solid #999;border-radius:20px;background:var(--kai-panel);color:var(--kai-fg);padding:20px;box-sizing:border-box';
 const toolState=el('p','Consultando herramientas…');toolState.setAttribute('role','status');
 const modeButton=btn('Activar creación con IA',()=>{toolMode=!toolMode;modeButton.textContent=toolMode?'Desactivar creación con IA':'Activar creación con IA';toolPanel.close();notice.textContent=toolMode?'Modo creación: pide un diseño, un documento o un reel.':'Modo conversación.'});
 const toolSelect=el('select');toolSelect.setAttribute('aria-label','Herramienta');
 const toolArgs=el('textarea');toolArgs.rows=5;toolArgs.setAttribute('aria-label','Argumentos JSON');toolArgs.style.cssText='width:100%;min-height:110px';
 const toolResult=el('div');toolResult.setAttribute('role','status');toolResult.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
 const toolList=el('div');let toolChoices=new Map();
 const runTool=btn('Ejecutar herramienta',async()=>{
  const choice=toolChoices.get(toolSelect.value);if(!choice||!auth.isAdmin())return;
  let args;try{args=JSON.parse(toolArgs.value)}catch{toolResult.textContent='Argumentos JSON inválidos.';return}
  const e=epoch;runTool.disabled=true;toolResult.textContent='Ejecutando…';
  try{const result=await api('tools-run',{...choice,args,consent:true});if(e!==epoch)return;toolResult.textContent=result.text;if(result.artifact)toolResult.append(btn('Descargar archivo',()=>downloadArtifact(result.artifact)))}
  catch(err){if(e===epoch)toolResult.textContent=err.message}finally{runTool.disabled=false}
 });
 toolSelect.onchange=()=>{toolArgs.value=JSON.stringify(toolChoices.get(toolSelect.value)?.example||{},null,2)};
 const localSection=el('section');localSection.style.cssText='border:1px solid #8886;border-radius:12px;padding:12px;margin:10px 0';
 const localStatus=el('p','Comprobando PC…'),localJobs=el('div'),localForm=el('div');let localSignature='',localTimer=null,localRefreshing=false,localState=null;const localDrafts=new Map();
 const installer=el('a','Descargar KELO Herramientas para Windows');installer.href=new URL('../tools/KELO-Herramientas.zip',import.meta.url).href;installer.download='KELO-Herramientas.zip';
 function localPaint(d){
  localState=d;localStatus.textContent=d.online?'🟢 Computadora conectada':'Computadora desconectada · abre el trabajador KELO en Windows.';
  const signature=JSON.stringify([d.tools,d.jobs.filter(j=>j.status==='completed'&&j.mime==='image/png').map(j=>j.filename)]);
  if(signature!==localSignature){
   localSignature=signature;localForm.replaceChildren();
   for(const t of d.tools){const form=el('form');form.style.cssText='display:grid;gap:8px;margin:12px 0';const inputs={};form.append(el('strong',t.name));
    for(const [key,value] of Object.entries(t.example)){const label=el('label',({title:'Título',subtitle:'Subtítulo',text:'Texto',seconds:'Segundos',image:'Imagen generada'})[key]||key);
     const input=el(key==='image'?'select':'input');if(key==='image'){for(const j of d.jobs.filter(x=>x.status==='completed'&&x.mime==='image/png')){const o=el('option',j.filename);o.value=j.filename;input.append(o)}}else{input.type=typeof value==='number'?'number':'text';input.value=localDrafts.get(t.id+'|'+key)??String(value);input.addEventListener('input',()=>localDrafts.set(t.id+'|'+key,input.value));if(key==='seconds'){input.min='1';input.max=t.id==='promo_video'?'10':'15'}}input.required=true;label.append(input);inputs[key]=input;form.append(label)}
    const execute=el('button','Crear en mi PC');execute.type='submit';form.append(execute);form.onsubmit=async e=>{e.preventDefault();execute.disabled=true;const old=epoch;try{const args=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,k==='seconds'?Number(v.value):v.value]));await api('local-tools-job',{tool:t.id,args,consent:true});if(old===epoch)await refreshLocal()}catch(err){if(old===epoch)localStatus.textContent=err.message}finally{execute.disabled=false}};localForm.append(form)}
  }
  localJobs.replaceChildren();for(const j of d.jobs){const row=el('div');row.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap';row.append(el('span',j.tool+' · '+({queued:'En cola',running:'Ejecutando',completed:'Terminado',failed:'Fallido',expired:'Vencido',cancelled:'Cancelado'})[j.status]));
   if(j.status==='queued')row.append(btn('Cancelar',async()=>{try{await api('local-tools-cancel',{id:j.id});await refreshLocal()}catch(err){localStatus.textContent=err.message}}));
   if(j.status==='completed')row.append(btn('Descargar',async()=>{try{downloadRemote(await api('local-tools-result',{id:j.id}))}catch(err){localStatus.textContent=err.message}}));localJobs.append(row)}
 }
 async function refreshLocal(){if(localRefreshing||!toolPanel.open||!auth.isAdmin())return;localRefreshing=true;const e=epoch;try{const d=await api('local-tools');if(e===epoch&&toolPanel.open)localPaint(d)}catch{if(e===epoch){localStatus.textContent='Puente de PC no disponible o reservado al propietario.';localSignature='';localForm.replaceChildren();localJobs.replaceChildren()}}finally{localRefreshing=false}}
 localSection.append(el('h3','Mi computadora'),localStatus,installer,btn('Actualizar conexión',()=>void refreshLocal()),localForm,localJobs);
 toolPanel.addEventListener('close',()=>{clearInterval(localTimer);localTimer=null;localSignature='';localForm.replaceChildren();localJobs.replaceChildren();localDrafts.clear()});
 toolPanel.append(el('h2','Herramientas KELO'),localSection,modeButton,el('p','Modo creación puede generar SVG, documentos o solicitar trabajos creativos a tu computadora conectada. Las demás operaciones requieren selección explícita.'),toolState,toolList,toolSelect,toolArgs,runTool,toolResult,btn('Cerrar',()=>toolPanel.close()));
 dialog.append(toolPanel);
 async function openTools(){
  if(!auth.isAdmin())return;if(!toolPanel.open)toolPanel.showModal();void refreshLocal();clearInterval(localTimer);localTimer=setInterval(()=>void refreshLocal(),5000);toolState.textContent='Consultando herramientas…';runTool.disabled=true;const e=epoch;
  try{const d=await api('tools');if(e!==epoch)return;toolChoices=new Map();toolList.replaceChildren();toolSelect.replaceChildren();
   const add=(key,label,value)=>{const o=el('option',label);o.value=key;toolSelect.append(o);toolChoices.set(key,value)};
   for(const t of d.native||[])add(t.id,t.name,{tool:t.id,example:t.example});
   for(const c of d.connectors||[]){toolList.append(el('p',c.name+' · '+(c.configured?'Configurado; se verifica al ejecutar':'Pendiente de configurar')));if(c.configured)for(const name of c.allowed)add(c.id+'|'+name,c.name+' · '+name,{tool:c.id,name})}
   toolSelect.onchange();toolState.textContent='Herramientas disponibles';runTool.disabled=!toolChoices.size;
  }catch(err){if(e===epoch)toolState.textContent=err.message}
 }
const style=el('style',`
.kelo-ai .kai-main{position:relative}.kelo-ai .kai-top{position:absolute;inset:0 0 auto;z-index:4;display:flex;justify-content:space-between;align-items:flex-start;background:transparent;border:0;padding: max(12px,env(safe-area-inset-top)) 16px 12px;pointer-events:none}.kelo-ai .kai-top>*{pointer-events:auto}.kelo-ai .kai-top>strong{opacity:0}.kelo-ai .kai-top>button,.kelo-ai .kai-glass{border:1px solid #8885;border-radius:30px;background:rgba(245,245,245,.8);backdrop-filter:blur(24px) saturate(160%);-webkit-backdrop-filter:blur(24px) saturate(160%);box-shadow:inset 0 1px 2px #fff4,0 3px 14px #0002}.kelo-ai .kai-top>button{width:46px;height:46px;font-size:22px}.kai-glass-controls{display:flex;justify-content:flex-end}.kai-glass-controls button{min-width:46px;min-height:46px;font-size:21px}.kai-glass-options:not([hidden]){display:grid;gap:8px;padding:8px 12px;max-width:70vw}.kai-glass-options[hidden]{display:none!important}.kelo-ai .kai-log{padding-top:calc(84px + env(safe-area-inset-top))}.kelo-ai .kai-composer{border-radius:32px}.kelo-ai .kai-user .kai-text{border-radius:24px}.kelo-ai .kai-side.kai-visible{z-index:6}@media(prefers-color-scheme:dark){.kelo-ai,.kelo-ai .kai-main{background:#000;color:#eee}.kelo-ai .kai-top>button,.kelo-ai .kai-glass{background:rgba(42,42,42,.78);color:#fff;border-color:#ffffff25}.kelo-ai .kai-composer{background:#202020;border-color:#ffffff25}}
`);dialog.append(style);const back=btn('‹ KELO AI',()=>side.classList.remove('kai-visible'),'kai-side-back');const bottom=el('div',undefined,'kai-side-bottom');bottom.append(btn('＋ Nueva',newChat,'kai-new'),btn('⚙',()=>{side.classList.remove('kai-visible');openCatalog()},'kai-side-settings'));side.append(back,el('div','Chats','kai-side-heading'),history,bottom);options.append(consentText,catalog,btn('＋ Explorar y conectar IA',openCatalog,'kai-plain'),btn('Actualizar modelos',()=>void refresh(),'kai-plain'));
 const panel=el('section',undefined,'kai-model-panel');panel.hidden=true;const panelTitle=el('h2','Modelos y conexiones'),panelStatus=el('p','','kai-catalog');panelStatus.setAttribute('role','status');const providerPick=el('select');providerPick.setAttribute('aria-label','Proveedor de IA');for(const [id,[name]] of Object.entries(guide)){const o=el('option',name);o.value=id;providerPick.append(o)}providerPick.value='groq';
 const keyLink=el('a','1. Obtener API key');keyLink.target='_blank';keyLink.rel='noopener noreferrer';const keyInput=el('input');keyInput.type='password';keyInput.autocomplete='off';keyInput.placeholder='2. Pega aquí tu API key';keyInput.setAttribute('aria-label','API key');const costOk=el('input');costOk.type='checkbox';const costLabel=el('label');costLabel.append(costOk,el('span',' Entiendo que el proveedor puede cobrar según mi plan.'));const connection=btn('Conectar',connect,'kai-plain'),disconnect=btn('Desconectar',()=>{const id=providerPick.value;personalKeys.delete(id);personalRows.delete(id);mergeCatalog(sharedRows);drawCatalog();paintGlobal();panelStatus.textContent='Cuenta desconectada.'},'kai-plain');
 const search=el('input');search.type='search';search.placeholder='Buscar modelo o proveedor';search.setAttribute('aria-label','Buscar modelos');function filterSelect(label,values){const out=el('select');out.setAttribute('aria-label',label);for(const name of values){const o=el('option',name);o.value=name;out.append(o)}out.onchange=drawCatalog;return out}
 const intelligence=filterSelect('Inteligencia',['Todas','Avanzada','General','Ligera']),velocity=filterSelect('Velocidad',['Todas','Rápida','Variable','Sin medir']),pricing=filterSelect('Acceso gratuito',['Todos','Plan gratuito posible','Pago posible']),rows=el('div',undefined,'kai-model-rows');
 function updateProvider(){if(!Object.hasOwn(guide,providerPick.value))providerPick.value='groq';keyLink.href=guide[providerPick.value][1];keyLink.textContent='1. Obtener API key de '+guide[providerPick.value][0];for(const b of providerCards.querySelectorAll('button[data-provider]'))b.setAttribute('aria-pressed',String(b.dataset.provider===providerPick.value));keyInput.value='';costOk.checked=false;panelStatus.textContent=personalKeys.has(providerPick.value)?'Cuenta conectada en esta sesión.':'Obtén tu llave en la página oficial.'}
 providerPick.onchange=updateProvider;search.oninput=drawCatalog;
 function drawCatalog(){rows.replaceChildren();const query=search.value.toLowerCase();const filtered=catalogRows.filter(r=>(r.name+' '+r.model).toLowerCase().includes(query)&&(intelligence.value==='Todas'||tier(r.model)===intelligence.value)&&(velocity.value==='Todas'||speed(r.model)===velocity.value)&&(pricing.value==='Todos'||cost(r.provider)===pricing.value));for(const r of filtered){const item=el('article',undefined,'kai-model-row'),meta=el('div');meta.append(el('strong',r.model),el('p',r.name+' · '+tier(r.model)+' · '+speed(r.model)+' · '+cost(r.provider)+(observed.has(r.value)?' · '+observed.get(r.value)+' ms última respuesta':'')));const installed=activeModels.has(r.value);const action=btn(installed?'Quitar':'Activar',()=>{if(installed)activeModels.delete(r.value);else{if(activeModels.size>=10){panelStatus.textContent='Quita un modelo antes de activar otro (máximo 10).';return}activeModels.add(r.value)}rebuildSelector(installed?model.value:r.value);drawCatalog();render()},'kai-plain');action.disabled=!installed&&!r.available;item.append(meta,action);rows.append(item)}if(!filtered.length)rows.append(el('p','No hay modelos que coincidan. Conecta un proveedor.'));catalog.textContent='Modelos activos: '+activeModels.size+'/10'}
 async function connect(){const id=providerPick.value,k=keyInput.value.trim(),e=epoch;if(!k||!costOk.checked){panelStatus.textContent='Introduce la llave y confirma el posible coste.';return}connection.disabled=true;panelStatus.textContent='Validando cuenta…';try{const d=await api('personal-models',{provider:id,key:k});if(e!==epoch)return;personalKeys.set(id,k);personalRows.set(id,d.models.map(m=>({value:'personal:'+id+'|'+m.id,provider:id,model:m.id,name:guide[id][0]+' · Personal',personal:true,available:true})));mergeCatalog(sharedRows);if(activeModels.size<10&&d.models.length){activeModels.add('personal:'+id+'|'+d.models[0].id);rebuildSelector('personal:'+id+'|'+d.models[0].id)}keyInput.value='';panelStatus.textContent='Conectado · '+d.models.length+' modelos compatibles';syncFavorites();paintGlobal();drawCatalog();render()}catch(err){if(e===epoch)panelStatus.textContent=err.message}finally{connection.disabled=false}}
 function openCatalog(){side.classList.remove('kai-visible');options.hidden=true;more.setAttribute('aria-expanded','false');input.blur();panel.hidden=false;panel.scrollTop=0;updateProvider();drawCatalog();void loadGlobal();void refresh().then(()=>{syncFavorites();drawCatalog();paintGlobal()})}
 const discovery=el('section',undefined,'kai-discovery'),discoveryStatus=el('p','Cargando catálogo global…'),discoveryRows=el('div'),favoritesStatus=el('p','0/10 favoritos'),favoriteIds=new Set();let globalRows=[],globalLoading=false,globalAt=0,limit=40;const globalSearch=el('input');globalSearch.type='search';globalSearch.placeholder='Buscar entre todos los modelos y proveedores';globalSearch.setAttribute('aria-label','Buscar catálogo global');
 const globalPrice=filterSelect('Precio del catálogo',['Todos','Sin coste por token publicado','Precio publicado','No informado']);const globalAccess=filterSelect('Compatibilidad',['Todos','Conexión personal compatible','Disponible ahora','Favoritos']);const globalTier=filterSelect('Inteligencia orientativa',['Todas','Avanzada','General','Ligera']);const globalSpeed=filterSelect('Velocidad orientativa',['Todas','Rápida','Variable','Sin medir']);const globalFilters=el('div',undefined,'kai-model-filters');globalFilters.append(globalPrice,globalAccess,globalTier,globalSpeed);
 const aliases={google:'gemini'};function matchGlobal(r){return catalogRows.find(x=>x.provider===r.provider&&x.model===r.id&&x.available&&x.personal)||catalogRows.find(x=>x.provider===r.provider&&x.model===r.id&&x.available)}
 function syncFavorites(){for(const r of globalRows){if(!favoriteIds.has(r.key))continue;const m=matchGlobal(r);if(m&&!activeModels.has(m.value)){if(activeModels.size>=10&&activeModels.has('groq|auto'))activeModels.delete('groq|auto');if(activeModels.size<10)activeModels.add(m.value)}}rebuildSelector()}
 function paintGlobal(){favoritesStatus.textContent=favoriteIds.size+'/10 favoritos · '+activeModels.size+'/10 modelos activos';const q=globalSearch.value.trim().toLowerCase();const matches=globalRows.filter(r=>(r.name+' '+r.id+' '+r.label).toLowerCase().includes(q)&&(globalPrice.value==='Todos'||r.cost===globalPrice.value)&&(globalTier.value==='Todas'||tier(r.id)===globalTier.value)&&(globalSpeed.value==='Todas'||speed(r.id)===globalSpeed.value)&&(globalAccess.value==='Todos'||(globalAccess.value==='Favoritos'?favoriteIds.has(r.key):globalAccess.value==='Disponible ahora'?!!matchGlobal(r):Object.hasOwn(guide,r.provider))));discoveryRows.replaceChildren();discoveryStatus.textContent=globalLoading?'Cargando catálogo global…':globalRows.length?matches.length.toLocaleString()+' resultados · '+globalRows.length.toLocaleString()+' modelos en catálogo':'Catálogo global no disponible. Reintentar.';
 for(const r of matches.slice(0,limit)){const card=el('article',undefined,'kai-model-row'),info=el('div');info.append(el('strong',r.name),el('p',r.label+' · '+r.id),el('p',r.cost+' · '+tier(r.id)+' · '+speed(r.id)));const m=matchGlobal(r),supported=Object.hasOwn(guide,r.provider);info.append(el('p',m?'Disponible ahora':supported?'Requiere conexión y validación del modelo':'Integración personal pendiente'));const actions=el('div',undefined,'kai-provider-actions');const selected=favoriteIds.has(r.key);actions.append(btn(selected?'★ Quitar':'☆ Favorito',()=>{if(selected){favoriteIds.delete(r.key);if(m)activeModels.delete(m.value)}else{if(favoriteIds.size>=10){discoveryStatus.textContent='Máximo 10 favoritos. Quita uno primero.';return}favoriteIds.add(r.key)}syncFavorites();paintGlobal();drawCatalog();render()},'kai-plain'));if(supported)actions.append(btn('Conectar',()=>{providerPick.value=r.provider;updateProvider();providerPick.scrollIntoView({block:'center',behavior:'smooth'})},'kai-plain'));if(r.url){const a=el('a',supported?'Obtener API key':'Web / documentación');a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';actions.append(a)}card.append(info,actions);discoveryRows.append(card)}if(matches.length>limit)discoveryRows.append(btn('Mostrar 40 más',()=>{limit+=40;paintGlobal()},'kai-plain'))}
 async function loadGlobal(){if(globalLoading||Date.now()-globalAt<3600000)return;globalLoading=true;const e=epoch;paintGlobal();try{const data=await api('catalog');if(e!==epoch)return;const result=[];for(const [pid,p] of Object.entries(data)){if(!p||typeof p!=='object')continue;const provider=aliases[pid]||pid;let url=guide[provider]?.[1]||'';if(!url&&typeof p.doc==='string'){try{const u=new URL(p.doc);if(u.protocol==='https:'&&!u.username&&!u.password)url=u.href}catch{}}for(const [id,m] of Object.entries(p.models||{})){if(!m||typeof m!=='object')continue;const c=m.cost;const cost=c&&Number.isFinite(c.input)&&Number.isFinite(c.output)?c.input===0&&c.output===0?'Sin coste por token publicado':'Precio publicado':'No informado';result.push({key:pid+'|'+id,provider,id,name:typeof m.name==='string'?m.name:id,label:typeof p.name==='string'?p.name:pid,cost,url})}}globalRows=result.sort((a,b)=>a.label.localeCompare(b.label)||a.name.localeCompare(b.name));globalAt=Date.now();syncFavorites()}catch{}finally{if(e===epoch){globalLoading=false;paintGlobal()}}}
 globalSearch.oninput=()=>{limit=40;paintGlobal()};for(const f of [globalPrice,globalAccess,globalTier,globalSpeed])f.onchange=()=>{limit=40;paintGlobal()};discovery.append(el('h3','Catálogo IA global'),favoritesStatus,globalSearch,globalFilters,el('p','Fuente: Models.dev. Precio cero publicado no garantiza acceso gratuito; inteligencia y velocidad son orientativas, no benchmarks.'),discoveryStatus,btn('Actualizar catálogo',()=>{globalAt=0;void loadGlobal()},'kai-plain'),discoveryRows);
 const providerCards=el('div',undefined,'kai-provider-cards');
 const directory=[['groq','Groq','https://console.groq.com/keys','Plan gratuito posible'],['gemini','Google Gemini','https://aistudio.google.com/apikey','Plan gratuito posible'],['cloudflare','Cloudflare','https://dash.cloudflare.com/','Consulta cuota gratuita'],['sambanova','SambaNova','https://cloud.sambanova.ai/','Consulta acceso y cuota'],['cohere','Cohere','https://dashboard.cohere.com/','Consulta acceso de prueba'],['nvidia','NVIDIA NIM','https://build.nvidia.com/','Consulta créditos de prueba'],['ibm','IBM watsonx','https://www.ibm.com/products/watsonx-ai','Consulta planes'],['horde','AI Horde','https://aihorde.net/','Acceso comunitario'],['openai','OpenAI','https://platform.openai.com/api-keys','Pago posible']];
 for(const [id,name,url,pricing] of directory){const card=el('article',undefined,'kai-provider-card'),info=el('div');info.append(el('strong',name),el('p',pricing));const actions=el('div',undefined,'kai-provider-actions'),link=el('a','Obtener API key');link.href=url;link.target='_blank';link.rel='noopener noreferrer';actions.append(link);if(Object.hasOwn(guide,id)){const choose=btn('Elegir',()=>{providerPick.value=id;updateProvider();providerPick.scrollIntoView({block:'nearest',behavior:'smooth'})},'kai-plain');choose.dataset.provider=id;choose.setAttribute('aria-pressed','false');actions.append(choose)}else actions.append(el('small','Conexión personal pendiente'));card.append(info,actions);providerCards.append(card)}
 dialog.append(el('style',`.kai-provider-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:8px}.kai-provider-card{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--kai-border);border-radius:14px;background:var(--kai-panel);min-width:0}.kai-provider-card p{font-size:13px;color:var(--kai-muted);margin:4px 0}.kai-provider-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;justify-content:space-between}.kai-provider-actions a,.kai-provider-actions small{font-size:12px}.kai-provider-actions button[aria-pressed=true]{border-color:#249ee8!important;color:#249ee8!important}.kai-model-panel select option{background:var(--kai-panel);color:var(--kai-fg)}.kai-model-panel label input[type=checkbox]{width:20px!important;height:20px!important;min-width:20px!important;vertical-align:middle}.kai-model-panel h3{font-size:17px;margin:8px 0 0}`));
 const filters=el('div',undefined,'kai-model-filters');filters.append(intelligence,velocity,pricing);panel.append(btn('‹ Volver al chat',()=>{panel.hidden=true;keyInput.value='';render()},'kai-plain'),panelTitle,discovery,el('h3','Proveedores destacados'),el('p','Explora los proveedores antes de conectar. Las cuotas y planes dependen de cada proveedor.'),providerCards,el('h3','Conectar mi cuenta'),providerPick,keyLink,keyInput,costLabel,connection,disconnect,panelStatus,el('h3','Modelos disponibles y activos'),search,filters,el('p','Categorías orientativas por familia de modelo; velocidad real solo tras responder. El acceso gratuito depende de tu plan.'),rows);shell.append(panel);
 dialog.append(el('style',`.kai-model-panel:not([hidden]){position:absolute;inset:0;z-index:12;overflow:auto;background:var(--kai-bg);padding:max(22px,env(safe-area-inset-top)) 18px 24px;display:grid;align-content:start;gap:12px}.kai-model-panel[hidden]{display:none!important}.kai-model-panel input:not([type=checkbox]),.kai-model-panel select{min-width:0;width:100%;padding:12px;border:1px solid var(--kai-border);border-radius:12px;background:var(--kai-panel);color:var(--kai-fg)}.kai-model-panel a{color:#249ee8!important}.kai-model-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px}.kai-model-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border-bottom:1px solid var(--kai-border)}.kai-model-row>div{min-width:0;overflow-wrap:anywhere}.kai-model-row p{font-size:12px;color:var(--kai-muted);margin:4px 0}.kai-model-row button{flex:none}.kai-model-panel button{border-radius:12px;min-height:40px;border:1px solid var(--kai-border);background:var(--kai-panel)}`));main.append(top,log,form);shell.prepend(side,main);dialog.append(shell);const isolated=el('style',`
.kelo-ai.kelo-ai{--kai-bg:#fff;--kai-fg:#171717;--kai-muted:#777;--kai-panel:#f5f5f5;--kai-border:#ddd;position:fixed!important;inset:0!important;margin:0!important;padding:0!important;width:100%!important;height:100dvh!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:0!important;background:var(--kai-bg)!important;color:var(--kai-fg)!important;font:16px/1.5 -apple-system,BlinkMacSystemFont,system-ui,sans-serif!important;color-scheme:light}
.kelo-ai.kelo-ai *{box-sizing:border-box;font-family:inherit;color:inherit}.kelo-ai.kelo-ai .kai-shell,.kelo-ai.kelo-ai .kai-main{height:100%;min-height:0;background:var(--kai-bg)!important;color:var(--kai-fg)!important}.kelo-ai.kelo-ai .kai-main{display:flex;flex-direction:column;min-width:0}.kelo-ai.kelo-ai .kai-log{flex:1;min-height:0;overflow:auto;background:transparent!important;padding:90px max(20px,calc((100% - 740px)/2)) 24px!important}.kelo-ai.kelo-ai .kai-welcome{display:grid;place-content:center;min-height:100%;text-align:center;background:transparent!important}.kelo-ai.kelo-ai .kai-welcome h1{font:600 27px/1.3 -apple-system,BlinkMacSystemFont,system-ui,sans-serif!important;color:var(--kai-fg)!important;letter-spacing:-.6px}.kelo-ai.kelo-ai .kai-welcome>p,.kelo-ai.kelo-ai .kai-mark,.kelo-ai.kelo-ai .kai-prompts{display:none!important}.kelo-ai.kelo-ai .kai-form{background:var(--kai-bg)!important;border:0!important;padding:8px 18px max(12px,env(safe-area-inset-bottom))!important;width:min(100%,780px);margin:0 auto!important}.kelo-ai.kelo-ai .kai-composer{display:flex;align-items:center;gap:8px;background:var(--kai-panel)!important;border:1px solid var(--kai-border)!important;border-radius:32px!important;padding:6px 8px 6px 16px!important;box-shadow:inset 0 1px 2px #8882}.kelo-ai.kelo-ai textarea{flex:1;min-width:0;resize:none;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;outline:none!important;color:var(--kai-fg)!important;font:16px/1.5 inherit;padding:10px 0!important;max-height:150px}.kelo-ai.kelo-ai textarea::placeholder{color:var(--kai-muted)!important}.kelo-ai.kelo-ai button{font-family:inherit;color:var(--kai-fg)!important}.kelo-ai.kelo-ai .kai-send{background:var(--kai-fg)!important;color:var(--kai-bg)!important;border:0!important;border-radius:50%!important;width:38px!important;height:38px!important;min-width:38px!important;padding:0!important;font-size:23px!important}.kelo-ai.kelo-ai .kai-consent,.kelo-ai.kelo-ai .kai-notice{font-size:11px!important;color:var(--kai-muted)!important;background:transparent!important}.kelo-ai.kelo-ai .kai-top button{background:transparent!important;color:var(--kai-fg)!important;border:0!important;box-shadow:none!important}.kelo-ai.kelo-ai .kai-top>button,.kelo-ai.kelo-ai .kai-glass{background:var(--kai-panel)!important;border:1px solid var(--kai-border)!important}.kelo-ai.kelo-ai .kai-side{background:var(--kai-panel)!important;color:var(--kai-fg)!important}.kelo-ai.kelo-ai .kai-msg{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}.kelo-ai.kelo-ai .kai-msg-label{display:none!important}.kelo-ai.kelo-ai .kai-text{color:var(--kai-fg)!important;background:transparent!important;font-size:16px!important;line-height:1.6!important;white-space:pre-wrap;overflow-wrap:anywhere}.kelo-ai.kelo-ai .kai-user .kai-text{background:var(--kai-panel)!important;border-radius:24px!important;padding:10px 16px!important;margin-left:auto;max-width:85%;width:fit-content}.kelo-ai.kelo-ai .kai-msg-foot{color:var(--kai-muted)!important}.kelo-ai.kelo-ai select{background:var(--kai-panel)!important;color:var(--kai-fg)!important;border-color:var(--kai-border)!important}@media(prefers-color-scheme:dark){.kelo-ai.kelo-ai{--kai-bg:#000;--kai-fg:#f5f5f5;--kai-muted:#aaa;--kai-panel:#222;--kai-border:#444;color-scheme:dark}}
`);dialog.append(isolated);send.textContent='↑';consentCopy();input.placeholder='Envía un mensaje';input.rows=1;welcome.querySelector('h1').textContent='¿En qué puedo ayudarte?';input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,150)+'px'});dialog.append(el('style',`
/* Adapted interaction patterns from imported ChatGPT-UI-Clone and neutral theme from gptClone. */
.kelo-ai.kelo-ai .kai-shell{display:block!important;position:relative;overflow:hidden;isolation:isolate}
.kelo-ai.kelo-ai .kai-main{position:absolute!important;inset:0;width:100%!important;max-width:none!important;transition:transform .32s cubic-bezier(.22,.8,.25,1),opacity .25s}
.kelo-ai.kelo-ai .kai-top{position:absolute!important}
.kelo-ai.kelo-ai .kai-top>button:first-child{display:grid!important;place-items:center}
.kelo-ai.kelo-ai .kai-side{display:flex!important;position:absolute!important;inset:0!important;width:100%!important;max-width:none!important;height:100%!important;z-index:8!important;border:0!important;box-shadow:none!important;padding:max(24px,env(safe-area-inset-top)) 26px max(24px,env(safe-area-inset-bottom))!important;transform:translateX(-100%);visibility:hidden;transition:transform .32s cubic-bezier(.22,.8,.25,1),visibility 0s linear .32s;background:var(--kai-bg)!important}
.kelo-ai.kelo-ai .kai-side.kai-visible{transform:translateX(0);visibility:visible;transition-delay:0s}
.kelo-ai.kelo-ai .kai-side.kai-visible~.kai-main{transform:translateX(24%) scale(.96);opacity:.35;pointer-events:none}
.kelo-ai.kelo-ai .kai-side-back,.kelo-ai.kelo-ai .kai-history-item{background:transparent!important;border:0!important;box-shadow:none!important;text-align:left;font-size:17px!important;font-weight:400!important;padding:14px 0!important;min-height:48px}
.kelo-ai.kelo-ai .kai-history-item[aria-current=true]{background:transparent!important;border:0!important}
.kelo-ai.kelo-ai .kai-side-heading{font-size:18px;font-weight:600;margin-top:24px}
.kelo-ai.kelo-ai .kai-side-bottom{display:flex;justify-content:space-between;align-items:center;gap:12px}
.kelo-ai.kelo-ai .kai-side-bottom .kai-new{background:#009fe8!important;color:white!important;border-radius:40px!important;padding:12px 22px!important;font-size:17px!important}
.kelo-ai.kelo-ai .kai-side-settings{background:var(--kai-panel)!important;border:1px solid var(--kai-border)!important;border-radius:40px!important;font-size:24px!important;min-width:80px}
.kelo-ai.kelo-ai .kai-user{max-width:85%!important;width:fit-content!important;min-width:0!important}
.kelo-ai.kelo-ai .kai-user .kai-text{max-width:100%!important;word-break:normal!important;overflow-wrap:break-word!important}
.kelo-ai.kelo-ai .kai-glass-options:not([hidden]){animation:kai-pop .2s ease-out}
@keyframes kai-pop{from{opacity:0;transform:scale(.95)}to{opacity:1;transform:scale(1)}}
@media(prefers-color-scheme:dark){.kelo-ai.kelo-ai .kai-side{background:radial-gradient(ellipse at 70% 5%,#09212c 0%,transparent 32%),linear-gradient(110deg,#242424,#050505 80%)!important}}
@media(prefers-reduced-motion:reduce){.kelo-ai.kelo-ai .kai-side,.kelo-ai.kelo-ai .kai-main{transition:none!important}.kelo-ai.kelo-ai .kai-glass-options{animation:none!important}}
`));dialog.append(el('style',`
.kelo-ai.kelo-ai button{transition:transform .16s cubic-bezier(.2,.8,.2,1),background-color .18s,opacity .18s}
.kelo-ai.kelo-ai button:active:not(:disabled){transform:scale(.94)}
.kelo-ai.kelo-ai .kai-composer{transition:box-shadow .22s,border-color .22s}
.kelo-ai.kelo-ai .kai-composer:focus-within{border-color:var(--kai-muted)!important;box-shadow:0 3px 18px #8882}
.kelo-ai.kelo-ai .kai-send:disabled{transform:scale(.9);opacity:.45}
.kelo-ai.kelo-ai .kai-thinking{animation:kai-breathe 1.5s ease-in-out infinite;color:var(--kai-muted)!important}
.kelo-ai.kelo-ai .kai-history-item{transition:background-color .18s,transform .16s}
.kelo-ai.kelo-ai .kai-side.kai-visible .kai-side-heading,.kelo-ai.kelo-ai .kai-side.kai-visible .kai-side-bottom{animation:kai-rise .32s cubic-bezier(.22,.8,.25,1) both}
.kelo-ai.kelo-ai .kai-log .kai-enter{animation:kai-rise .24s cubic-bezier(.22,.8,.25,1) both}
@keyframes kai-rise{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
@keyframes kai-breathe{0%,100%{opacity:.45}50%{opacity:1}}
@media(prefers-reduced-motion:reduce){.kelo-ai.kelo-ai *{animation:none!important;transition:none!important}}
`));let lastChat=null,lastCount=0;const animateNew=new MutationObserver(()=>{const c=active();if(!c)return;const count=c.messages.length;if(lastChat===c.id&&count>lastCount){const rows=log.querySelectorAll('.kai-msg');rows[rows.length-1]?.classList.add('kai-enter')}lastChat=c.id;lastCount=count});animateNew.observe(log,{childList:true});let gesture=null;dialog.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;const t=e.touches[0];gesture={x:t.clientX,y:t.clientY,open:side.classList.contains('kai-visible')}},{passive:true});dialog.addEventListener('touchcancel',()=>{gesture=null},{passive:true});dialog.addEventListener('touchend',e=>{if(!gesture)return;const g=gesture;gesture=null;const t=e.changedTouches[0];if(!t)return;const dx=t.clientX-g.x,dy=t.clientY-g.y;if(Math.abs(dy)>Math.abs(dx)*.65)return;if(g.open&&dx< -65){side.classList.remove('kai-visible');toggle.focus()}else if(!g.open&&g.x<28&&dx>65){input.blur();side.classList.add('kai-visible')}},{passive:true});dialog.append(el('style',`
.kelo-ai.kelo-ai{inset:0 auto auto 0!important;top:var(--kai-vtop,0px)!important;left:var(--kai-vleft,0px)!important;height:var(--kai-vheight,100dvh)!important;width:var(--kai-vwidth,100vw)!important;overflow:hidden!important}
.kelo-ai.kelo-ai::backdrop{background:var(--kai-bg,#000)!important}
.kelo-ai.kelo-ai .kai-main{min-height:0!important;padding-bottom:0!important}
.kelo-ai.kelo-ai .kai-log{overscroll-behavior:contain;min-height:0!important}
.kelo-ai.kelo-ai .kai-form{flex-shrink:0!important}
.kelo-ai.kelo-ai.kai-keyboard .kai-form{padding-bottom:8px!important}
.kelo-ai.kelo-ai textarea{font-size:16px!important}
`));const vv=window.visualViewport;let viewportFrame=0;let scrollState=null;function syncViewport(){if(dialog.classList.contains('kai-floating')){fitWindow();return}cancelAnimationFrame(viewportFrame);viewportFrame=requestAnimationFrame(()=>{if(!dialog.open)return;const h=vv?.height||window.innerHeight;dialog.style.setProperty('--kai-vheight',h+'px');dialog.style.setProperty('--kai-vwidth',(vv?.width||window.innerWidth)+'px');dialog.style.setProperty('--kai-vtop',(vv?.offsetTop||0)+'px');dialog.style.setProperty('--kai-vleft',(vv?.offsetLeft||0)+'px');dialog.classList.toggle('kai-keyboard',window.innerHeight-h>100)})}function lockPage(){if(scrollState)return;const root=document.documentElement,body=document.body;scrollState={y:window.scrollY,rootStyle:root.getAttribute('style'),bodyStyle:body.getAttribute('style')};root.classList.add('kai-page-locked');body.style.setProperty('position','fixed','important');body.style.setProperty('inset','0','important');body.style.setProperty('overflow','hidden','important');syncViewport()}function unlockPage(){if(!scrollState)return;const root=document.documentElement,body=document.body;root.classList.remove('kai-page-locked');for(const [node,value] of [[root,scrollState.rootStyle],[body,scrollState.bodyStyle]]){if(value===null)node.removeAttribute('style');else node.setAttribute('style',value)}window.scrollTo(0,scrollState.y);scrollState=null;dialog.classList.remove('kai-keyboard')}vv?.addEventListener('resize',syncViewport);vv?.addEventListener('scroll',syncViewport);window.addEventListener('resize',syncViewport);dialog.addEventListener('focusin',syncViewport);dialog.addEventListener('focusout',syncViewport);dialog.addEventListener('close',()=>{if(!dialog.open||floating)unlockPage()});dialog.append(el('style',`
.kelo-ai.kelo-ai{--kai-ease:cubic-bezier(.22,.8,.25,1)}
.kelo-ai.kelo-ai[open] .kai-shell{animation:kai-open .26s var(--kai-ease) both}
.kelo-ai.kelo-ai .kai-log.kai-switch{animation:kai-switch .22s var(--kai-ease) both}
.kelo-ai.kelo-ai .kai-thinking{display:flex;align-items:center;gap:9px;animation:none}
.kelo-ai.kelo-ai .kai-thinking::before{content:'';width:9px;height:9px;border-radius:50%;background:currentColor;animation:kai-pulse 1.2s ease-in-out infinite;flex:none}
.kelo-ai.kelo-ai .kai-notice{min-height:1.4em}
.kelo-ai.kelo-ai .kai-log{scrollbar-width:thin;scrollbar-color:#8884 transparent}
.kelo-ai.kelo-ai .kai-side,.kelo-ai.kelo-ai .kai-main{backface-visibility:hidden}
@keyframes kai-open{from{opacity:0;transform:translateY(10px) scale(.99)}to{opacity:1;transform:none}}
@keyframes kai-switch{from{opacity:.35;transform:translateY(5px)}to{opacity:1;transform:none}}
@keyframes kai-pulse{0%,100%{opacity:.45;transform:scale(.75)}50%{opacity:1;transform:scale(1)}}
@media(prefers-reduced-motion:reduce){.kelo-ai.kelo-ai[open] .kai-shell,.kelo-ai.kelo-ai .kai-log.kai-switch,.kelo-ai.kelo-ai .kai-thinking::before{animation:none!important}}
`));log.addEventListener('animationend',e=>{if(e.target===log)log.classList.remove('kai-switch')});dialog.append(el('style',`
.kelo-ai.kelo-ai button{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.kelo-ai.kelo-ai .kai-log,.kelo-ai.kelo-ai .kai-history{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.kelo-ai.kelo-ai .kai-msg{flex-shrink:0}
.kelo-ai.kelo-ai .kai-notice{overflow-wrap:anywhere}
`));const pageShield=el('style',`
html.kai-page-locked,html.kai-page-locked body{background:#000!important;overflow:hidden!important;overscroll-behavior:none!important;color-scheme:dark!important}
html.kai-page-locked body>*:not(.kelo-ai):not(style):not(script){visibility:hidden!important}
html.kai-page-locked .kelo-ai[open]{visibility:visible!important;color-scheme:dark!important;background:#000!important;margin:0!important;position:fixed!important;max-height:none!important;max-width:none!important}
html.kai-page-locked .kelo-ai::backdrop{background:#000!important;opacity:1!important}
html.kai-page-locked .kelo-ai textarea{color-scheme:dark!important}
`);document.head.append(pageShield);const composerTools=el('div',undefined,'kai-composer-tools');const modelShortcut=btn('＋',()=>{input.blur();options.hidden=false;more.setAttribute('aria-expanded','true')},'kai-composer-plus');modelShortcut.setAttribute('aria-label','Opciones del chat');const modelCaption=el('span','','kai-composer-model');const updateCaption=()=>{modelCaption.textContent=selected().name+' · '+(selected().model==='auto'?'Automático':selected().model)};model.addEventListener('change',updateCaption);updateCaption();composerTools.append(modelShortcut,modelCaption);composer.append(composerTools);input.addEventListener('focus',()=>{updateCaption();dialog.classList.add('kai-writing')});input.addEventListener('blur',()=>{dialog.classList.remove('kai-writing')});dialog.addEventListener('close',()=>dialog.classList.remove('kai-writing'));dialog.append(el('style',`
.kelo-ai.kelo-ai .kai-composer{position:relative!important;display:grid!important;grid-template-columns:minmax(0,1fr) 44px;grid-template-rows:auto 0px;align-items:center!important;gap:0 8px!important;border-radius:36px!important;padding:8px 12px!important;transition:border-radius .28s cubic-bezier(.22,.8,.25,1),grid-template-rows .28s cubic-bezier(.22,.8,.25,1),padding .28s cubic-bezier(.22,.8,.25,1),background-color .2s!important;overflow:hidden}
.kelo-ai.kelo-ai .kai-composer textarea{grid-column:1;grid-row:1;width:100%!important;min-height:36px!important;max-height:120px!important;text-align:center;transition:padding .25s!important}
.kelo-ai.kelo-ai .kai-composer .kai-send{grid-column:2;grid-row:1;align-self:center;transition:transform .28s cubic-bezier(.22,.8,.25,1),opacity .2s!important}
.kelo-ai.kelo-ai .kai-composer-tools{grid-column:1;grid-row:2;display:flex;align-items:center;gap:12px;min-height:0;overflow:hidden;opacity:0;transform:translateY(8px);pointer-events:none;visibility:hidden;transition:opacity .2s,transform .28s,visibility 0s linear .28s}
.kelo-ai.kelo-ai.kai-writing .kai-composer{grid-template-rows:auto 38px;border-radius:24px!important;padding:12px!important}
.kelo-ai.kelo-ai.kai-writing .kai-composer textarea{text-align:left}
.kelo-ai.kelo-ai.kai-writing .kai-composer .kai-send{transform:translateY(19px)}
.kelo-ai.kelo-ai.kai-writing .kai-composer-tools{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition-delay:0s}
.kelo-ai.kelo-ai .kai-composer-plus{background:transparent!important;border:0!important;color:inherit!important;font-size:24px!important;padding:0 6px!important;min-height:32px!important}
.kelo-ai.kelo-ai .kai-composer-model{font-size:13px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(prefers-reduced-motion:reduce){.kelo-ai.kelo-ai .kai-composer,.kelo-ai.kelo-ai .kai-composer-tools,.kelo-ai.kelo-ai .kai-composer .kai-send{transition:none!important}}
`));dialog.append(el('style',`
.kelo-ai.kelo-ai .kai-composer{transition-duration:460ms,460ms,460ms,240ms!important;transition-timing-function:cubic-bezier(.22,.72,.22,1)!important}
.kelo-ai.kelo-ai .kai-composer-tools{transition-duration:300ms,460ms,0s!important}
.kelo-ai.kelo-ai .kai-composer .kai-send{transition-duration:460ms,240ms!important}
.kelo-ai.kelo-ai.kai-keyboard .kai-form{padding-bottom:3px!important;gap:3px!important}
.kelo-ai.kelo-ai.kai-keyboard .kai-notice:empty{display:none!important;min-height:0!important}
.kelo-ai.kelo-ai.kai-keyboard .kai-consent{font-size:11px!important;line-height:1.2!important}
@media(prefers-reduced-motion:reduce){.kelo-ai.kelo-ai .kai-composer,.kelo-ai.kelo-ai .kai-composer-tools,.kelo-ai.kelo-ai .kai-composer .kai-send{transition:none!important}}
`));document.body.append(dialog);
 const embedded=new URLSearchParams(location.search).get('keloAI')==='embed';if(embedded){minimizeButton.hidden=true;for(const b of options.querySelectorAll('button'))if(b.textContent==='Minimizar'||b.textContent==='Ventana ajustable / pantalla completa')b.hidden=true}
 let floating=false,mini=false,geometry={x:24,y:48,w:460,h:560},dockXY={x:16,y:72};
 const dock=btn('✦ IA',()=>restoreChat(),'kai-dock');dock.hidden=true;dock.setAttribute('aria-label','Restaurar KELO AI');document.body.append(dock);
 const grip=el('div',undefined,'kai-window-grip');grip.setAttribute('aria-hidden','true');const dragBar=el('div',undefined,'kai-window-bar');dragBar.append(el('strong','✦ KELO AI'),btn('−',()=>minimizeChat(),'kai-plain'),btn('□',()=>toggleFloating(),'kai-plain'),btn('×',()=>hideChat(),'kai-plain'));dialog.append(dragBar,grip);
 const bounds=()=>({w:window.innerWidth,h:window.innerHeight});
 function clamp(n,min,max){return Math.max(min,Math.min(max,n))}
 function magnet(n,max){const a=[0,max/2,max].sort((a,b)=>Math.abs(a-n)-Math.abs(b-n))[0];return Math.abs(a-n)<=24?a:n}
 function fitWindow(settle=false){const b=bounds();geometry.w=clamp(geometry.w,Math.min(270,b.w),b.w);geometry.h=clamp(geometry.h,Math.min(240,b.h),b.h);geometry.x=clamp(geometry.x,0,b.w-geometry.w);geometry.y=clamp(geometry.y,0,b.h-geometry.h);if(settle){geometry.x=magnet(geometry.x,b.w-geometry.w);geometry.y=magnet(geometry.y,b.h-geometry.h)}for(const [k,v] of Object.entries(geometry))dialog.style.setProperty('--kai-f'+k,v+'px')}
 function positionDock(settle=false){const b=bounds(),w=dock.offsetWidth||72,h=dock.offsetHeight||48;dockXY.x=clamp(dockXY.x,0,Math.max(0,b.w-w));dockXY.y=clamp(dockXY.y,0,Math.max(0,b.h-h));if(settle){dockXY.x=magnet(dockXY.x,Math.max(0,b.w-w));dockXY.y=magnet(dockXY.y,Math.max(0,b.h-h))}dock.style.left=dockXY.x+'px';dock.style.top=dockXY.y+'px'}
 function drag(node,read,move,finish){node.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||(node!==dock&&e.target.closest('button')))return;const start=read(),x=e.clientX,y=e.clientY;let moved=false;node.setPointerCapture(e.pointerId);const onmove=v=>{const dx=v.clientX-x,dy=v.clientY-y;if(Math.hypot(dx,dy)>5)moved=true;if(moved)move(start,dx,dy)};const end=()=>{node.removeEventListener('pointermove',onmove);node.removeEventListener('pointerup',end);node.removeEventListener('pointercancel',end);if(moved){finish();if(node===dock){const stop=e=>{e.preventDefault();e.stopImmediatePropagation()};dock.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>dock.removeEventListener('click',stop,true),300)}}};node.addEventListener('pointermove',onmove);node.addEventListener('pointerup',end);node.addEventListener('pointercancel',end)})}
 drag(dragBar,()=>({...geometry}),(g,dx,dy)=>{geometry.x=g.x+dx;geometry.y=g.y+dy;fitWindow()},()=>fitWindow(true));
 drag(grip,()=>({...geometry}),(g,dx,dy)=>{geometry.w=Math.min(bounds().w-g.x,g.w+dx);geometry.h=Math.min(bounds().h-g.y,g.h+dy);fitWindow()},()=>fitWindow(true));
 drag(dock,()=>({...dockXY}),(g,dx,dy)=>{dockXY={x:g.x+dx,y:g.y+dy};positionDock()},()=>positionDock(true));
 function showMode(){if(dialog.open)dialog.close();unlockPage();dialog.classList.toggle('kai-floating',floating);if(floating){fitWindow();dialog.show()}else{dialog.showModal();lockPage()}syncViewport()}
 function toggleFloating(){if(embedded)return;floating=!floating;showMode()}
 function minimizeChat(){if(embedded)return;mini=true;input.blur();if(dialog.open)dialog.close();unlockPage();dock.hidden=false;positionDock(true)}
 function hideChat(){mini=false;dock.hidden=true;if(dialog.open)dialog.close();unlockPage()}
 function restoreChat(){mini=false;dock.hidden=true;floating=true;openChat()}
 window.addEventListener('resize',()=>{if(floating)fitWindow();if(mini)positionDock()});
 dialog.append(el('style',`
.kai-dock{position:fixed;z-index:2147483001;min-width:70px;min-height:48px;border:1px solid #777;border-radius:24px;background:#24282f;color:white;font:600 15px system-ui;touch-action:none;box-shadow:0 5px 18px #0005}.kai-dock[hidden]{display:none!important}
.kelo-ai .kai-window-bar,.kelo-ai .kai-window-grip{display:none}
.kelo-ai.kelo-ai.kai-floating{position:fixed!important;inset:auto!important;left:var(--kai-fx)!important;top:var(--kai-fy)!important;width:var(--kai-fw)!important;height:var(--kai-fh)!important;max-width:none!important;max-height:none!important;z-index:2147483000!important;border:1px solid #777!important;border-radius:18px!important;box-shadow:0 12px 36px #0006!important;overflow:hidden!important}
.kelo-ai.kai-floating .kai-shell{height:calc(100% - 40px)!important;top:40px}
.kelo-ai.kai-floating .kai-window-bar{position:absolute;inset:0 0 auto;height:40px;display:flex;align-items:center;gap:6px;padding:0 8px;background:var(--kai-panel);touch-action:none;cursor:grab;z-index:20}.kai-window-bar strong{flex:1;font-size:13px}.kai-window-bar button{min-width:36px;min-height:34px}
.kelo-ai.kai-floating .kai-window-grip{display:block;position:absolute;right:0;bottom:0;width:28px;height:28px;z-index:21;touch-action:none;cursor:nwse-resize;background:linear-gradient(135deg,transparent 65%,#888 66%,#888 70%,transparent 71%,transparent 80%,#888 81%,#888 85%,transparent 86% )}
`));
 dialog.append(el('style',`
/* Window-relative layout: also applies inside the virtual-office iframe. */
.kelo-ai.kelo-ai .kai-shell{container-type:size;container-name:kai-window}
.kelo-ai.kelo-ai .kai-top{align-items:flex-start;gap:6px;min-width:0;padding:clamp(6px,3cqw,16px)!important}
.kelo-ai.kelo-ai .kai-top>strong{display:none!important}
.kelo-ai.kelo-ai .kai-glass{min-width:0;max-width:calc(100% - 52px);max-height:calc(100cqh - 16px);display:flex;flex-direction:column;overflow:hidden}
.kelo-ai.kelo-ai .kai-glass-controls{flex:none;gap:0}
.kelo-ai.kelo-ai .kai-glass-controls button{min-width:36px;min-height:40px;padding:4px 8px}
.kelo-ai.kelo-ai .kai-glass-options:not([hidden]){min-height:0;overflow:auto;overscroll-behavior:contain;max-width:100%;width:min(290px,100%);gap:4px;padding:6px 8px 12px;align-content:start}
.kelo-ai.kelo-ai .kai-glass-options>*{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}
.kelo-ai.kelo-ai .kai-glass-options select{width:100%!important;max-width:100%!important;margin:0;font-size:14px}
.kelo-ai.kelo-ai .kai-glass-options button{text-align:left;min-height:40px;padding:6px 8px;line-height:1.25}
.kelo-ai.kelo-ai .kai-log{padding:clamp(58px,20cqw,90px) clamp(12px,4cqw,32px) 12px!important}
.kelo-ai.kelo-ai .kai-form{min-width:0;padding:6px clamp(8px,3cqw,18px) 8px!important}
.kelo-ai.kelo-ai .kai-msg-foot{flex-wrap:wrap;overflow-wrap:anywhere}
.kelo-ai.kelo-ai .kai-notice:empty{display:none!important;min-height:0!important}
.kelo-ai.kelo-ai .kai-window-bar strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@container kai-window (max-width:480px){
 .kelo-ai.kelo-ai .kai-welcome h1{font-size:clamp(18px,6cqw,24px)!important}
 .kelo-ai.kelo-ai .kai-top>button{width:40px;height:40px;min-height:40px;padding:0;font-size:18px}
 .kelo-ai.kelo-ai .kai-glass-controls button{font-size:18px}
 .kelo-ai.kelo-ai .kai-glass-options button{font-size:14px}
 .kelo-ai.kelo-ai .kai-text{font-size:14px!important;line-height:1.5!important}
 .kelo-ai.kelo-ai .kai-side{padding:12px!important;gap:6px}
 .kelo-ai.kelo-ai .kai-side-heading{margin-top:4px}
 .kelo-ai.kelo-ai .kai-composer{gap:0 4px!important;padding:5px 8px!important}
 .kelo-ai.kelo-ai .kai-model-panel{padding:10px!important;gap:8px}
 .kelo-ai.kelo-ai .kai-model-filters{grid-template-columns:1fr}
}
@container kai-window (max-height:320px){
 .kelo-ai.kelo-ai .kai-log{padding-top:54px!important;gap:8px}
 .kelo-ai.kelo-ai .kai-welcome h1{font-size:18px!important;margin:0}
 .kelo-ai.kelo-ai .kai-composer textarea{max-height:48px!important;padding:4px 0!important}
 .kelo-ai.kelo-ai.kai-writing .kai-composer{grid-template-rows:auto 30px}
 .kelo-ai.kelo-ai.kai-writing .kai-composer .kai-send{transform:translateY(15px)}
 .kelo-ai.kelo-ai .kai-notice:not(:empty){max-height:2.8em;overflow:auto}
 .kelo-ai.kelo-ai .kai-side{padding:8px!important;gap:4px}
 .kelo-ai.kelo-ai .kai-side-heading{margin-top:0}
}
`));
 dialog.append(el('style',`
/* Compact floating layout: reserve separate rows for navigation, chat and composer. */
.kelo-ai.kelo-ai.kai-floating .kai-main{display:grid!important;grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden}
.kelo-ai.kelo-ai.kai-floating .kai-top{position:relative!important;inset:auto!important;min-height:0!important;padding:6px 10px!important;align-items:center}
.kelo-ai.kelo-ai.kai-floating .kai-log{padding:8px 12px!important;gap:clamp(8px,3cqh,18px);min-height:0!important;max-height:100%;overflow:auto!important;scroll-padding-block:8px}
.kelo-ai.kelo-ai.kai-floating .kai-glass{overflow:visible;max-height:none;position:relative}
.kelo-ai.kelo-ai.kai-floating .kai-glass-options:not([hidden]){position:absolute;top:calc(100% + 4px);right:0;width:min(270px,calc(100cqw - 20px));max-width:none;max-height:max(60px,calc(100cqh - 64px));overflow:auto;background:var(--kai-panel);border:1px solid var(--kai-border);border-radius:16px;box-shadow:0 8px 20px #0004;display:flex;flex-direction:column}
.kelo-ai.kelo-ai.kai-floating .kai-glass-options>*{flex:none}
.kelo-ai.kelo-ai.kai-floating .kai-form{width:100%!important;min-height:0!important;padding:4px 10px 10px!important;gap:3px!important}
.kelo-ai.kelo-ai.kai-floating .kai-composer{padding:4px 8px!important;grid-template-columns:minmax(0,1fr) 36px;gap:0 4px!important}
.kelo-ai.kelo-ai.kai-floating .kai-composer textarea{min-height:32px!important;max-height:min(90px,24cqh)!important;padding:4px 0!important;text-align:left;line-height:1.3!important}
.kelo-ai.kelo-ai.kai-floating .kai-send{width:34px!important;height:34px!important;min-width:34px!important;min-height:34px!important;font-size:20px!important}
.kelo-ai.kelo-ai.kai-floating .kai-notice:not(:empty){max-height:2.6em;overflow:auto;line-height:1.2!important;margin:0!important}
.kelo-ai.kelo-ai.kai-floating .kai-msg-foot{gap:4px;margin-top:3px}
.kelo-ai.kelo-ai.kai-floating .kai-msg-foot button{min-height:30px;padding:3px 6px}
.kelo-ai.kelo-ai.kai-floating .kai-user .kai-text{padding:6px 10px!important}
@container kai-window (max-height:340px){
 .kelo-ai.kelo-ai.kai-floating .kai-top{padding:4px 8px!important}
 .kelo-ai.kelo-ai.kai-floating .kai-glass-controls button,.kelo-ai.kelo-ai.kai-floating .kai-top>button{min-height:34px;height:34px}
 .kelo-ai.kelo-ai.kai-floating .kai-form{padding-bottom:6px!important}
 .kelo-ai.kelo-ai.kai-floating .kai-log{gap:8px}
 .kelo-ai.kelo-ai.kai-floating .kai-msg-foot{font-size:10px}
}
`));
 // Keep the latest message in view when a resize or keyboard changes the scroll area.
 let followLatest=true;log.addEventListener('scroll',()=>{followLatest=log.scrollHeight-log.scrollTop-log.clientHeight<32},{passive:true});
 if(typeof ResizeObserver==='function'){const resizeLog=new ResizeObserver(()=>{if(dialog.open&&followLatest){log.scrollTop=log.scrollHeight}});resizeLog.observe(log)}
 dialog.append(el('style',`.kelo-ai.kelo-ai .kai-direct-catalog{font-size:12px!important;white-space:nowrap;padding:4px 6px!important;min-width:0!important}.kelo-ai.kelo-ai .kai-model-panel:not([hidden]){position:absolute!important;inset:0!important;max-height:100%!important;overflow:auto!important;overscroll-behavior:contain;z-index:30!important;box-sizing:border-box}.kelo-ai.kelo-ai .kai-model-panel>button:first-child{position:sticky;top:0;z-index:2;background:var(--kai-panel)!important}.kelo-ai.kelo-ai .kai-model-panel select{color:var(--kai-fg)!important}.kelo-ai.kelo-ai .kai-model-panel input[type=checkbox]{width:20px!important;height:20px!important;min-width:20px!important}`));
 const entry=document.getElementById('openKeloAI');function openChat(){dock.hidden=true;mini=false;if(!dialog.open)showMode();if(!canChat()){notice.textContent='Inicia sesión para conectar tu IA.';send.disabled=true;input.disabled=true;return}if(!auth.isAdmin()&&!personalRows.size){sharedRows=[];mergeCatalog(sharedRows);openCatalog()}if(!active())newChat();else render();if(auth.isAdmin()&&!activeModels.size){activeModels.add('groq|auto');sharedRows=[{value:'groq|auto',provider:'groq',model:'auto',name:'Groq',available:true}];mergeCatalog(sharedRows)}if(Date.now()-lastCatalogAt>120000)void refresh();input.blur();syncViewport()}if(entry)entry.onclick=openChat;
 dialog.addEventListener('close',()=>{if(dialog.open)return;side.classList.remove('kai-visible');panel.hidden=true;keyInput.value=''});
 return {open:openChat,reset(){hideChat();floating=false;toolMode=false;modeButton.textContent="Activar creación con IA";if(toolPanel.open)toolPanel.close();localDrafts.clear();toolResult.replaceChildren();epoch++;loading=false;personalKeys.clear();personalRows.clear();favoriteIds.clear();globalRows=[];globalAt=0;globalLoading=false;activeModels.clear();observed.clear();sharedRows=[];catalogRows=[];choices.clear();model.replaceChildren();panel.hidden=true;keyInput.value='';chats=[];drafts.clear();lastCatalogAt=0;current=null;model.value='';consentCopy();updateCaption();input.value='';render();if(dialog.open)dialog.close()}};
}
