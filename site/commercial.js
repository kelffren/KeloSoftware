import { windowList } from './core/turbo-window.js';
import { signatureFor } from './core/turbo-signature.js';
import { claimOutbox } from './core/turbo-claims.js';
const stages = {new:'Nuevo',contacted:'Contactado',interested:'Interesado',negotiation:'Negociación',delivery:'Entrega',won:'Vendido',lost:'Perdido'};
const attention = {answered:'Respondido',pending:'Pendiente',unattended:'Desatendido'};
const kinds = {call:'Llamada',delivery:'Entrega',follow_up:'Seguimiento'};
const actions = {claim:'Solicitud',approve:'Solicitud aprobada',assign:'Asignación',profile:'Ficha actualizada',note:'Nota',schedule:'Cita programada',complete:'Tarea completada'};
const date = value => new Date(value).toLocaleString('es-US');
const element = (tag,text) => Object.assign(document.createElement(tag),{textContent:text ?? ''});

export function commercialWorkspace({rpc,send,admin,team,status,actor}) {
  const list=document.getElementById('crmQueue'), card=document.getElementById('crmCard'), filter=document.getElementById('crmFilter');
  const showRows = windowList(list);
  let rows=[], agenda=[], selected='', version=0, selection=0, dirty=false, signature='';
  card.addEventListener('input',()=>{dirty=true});
  const action=(id,name,data={})=>rpc('action',{p_id:id,p_action:name,p_data:data});
  const claims = claimOutbox({actor, storage:localStorage, status,
    send:(owner,id) => rpc('action',{p_id:id,p_action:'claim',p_data:{}},owner)});
  window.addEventListener('online', () => { if (actor()) refresh().catch(e=>status(e.message)); });
  window.addEventListener('storage',event=>{
    const owner=actor();
    if (owner && event.key?.startsWith('kelo.claim.'+owner+'.') && event.newValue===null &&
        !document.hidden && !document.getElementById('crmView').hidden) refresh().catch(e=>status(e.message));
  });
  function button(parent,label,run) {
    const b=element('button',label);
    b.type='button';
    b.onclick=async()=>{b.disabled=true;try{await run()}catch(e){status(e.message)}finally{b.disabled=false}};
    parent?.append(b);
    return b;
  }
  function field(form,label,type,value='',options) {
    const wrap=element('label',label), input=element(options?'select':'input');
    if(options) for(const [key,text] of Object.entries(options))input.add(new Option(text,key));
    else input.type=type;
    input.setAttribute('aria-label',label);
    input.value=value;
    wrap.append(input);form.append(wrap);return input;
  }
  function submit(form,label,run) {
    const b=element('button',label);form.append(b);
    form.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await run()}catch(err){status(err.message)}finally{b.disabled=false}};
  }
  function renderQueue() {
    if (filter.value === 'agenda') {
      showRows(agenda, t => button(null, date(t.due_at)+' · '+kinds[t.kind]+' · '+t.label, () => open(t.opportunity_id)), 'Sin resultados.');
      return;
    }
    const visible = rows.filter(o => !filter.value || o.attention===filter.value || o[filter.value]===true);
    showRows(visible, o => {
      const wait=o.waiting_since?' · '+Math.max(0,Math.floor((Date.now()-Date.parse(o.waiting_since))/60000))+' min':'';
      return button(null,[o.label,stages[o.stage],attention[o.attention]+wait,o.next_due?'Cita '+date(o.next_due):''].filter(Boolean).join(' · '),()=>open(o.id));
    }, 'Sin resultados.');
  }
  // PostgREST applies a per-page limit even to table-valued functions.
  async function refresh() {
    const epoch=++version;
    await claims.flush();
    if (epoch!==version) return;
    const result=await Promise.all([rpc('queue'),rpc('agenda')]);
    if(epoch!==version)return;
    const nextSignature=await signatureFor(result);
    if(epoch!==version)return;
    const changed=nextSignature!==signature;
    signature=nextSignature;
    [rows,agenda]=result;
    if(changed)renderQueue();
    if(selected && !rows.some(o=>o.id===selected)){selection++;selected='';card.replaceChildren()}
    if(!selected)card.textContent='Selecciona una oportunidad.';
  }
  async function open(id) {
    const current=++selection;
    selected=id;dirty=false;card.replaceChildren();
    const row=rows.find(o=>o.id===id);
    if(!row)return;
    card.append(element('h2',row.label));
    const receipts=new Map();
    async function update(name,data={}) {
      const input=JSON.stringify([name,data]);
      if (!receipts.has(input)) receipts.set(input,crypto.randomUUID());
      card.inert=true;
      try {
        await rpc('action_once',{p_id:id,p_action:name,p_data:data,p_request:receipts.get(input)});
        if(selected!==id)return;
        await refresh();if(selected===id)await open(id);
      } finally { card.inert=false }
    }
    if(!row.can_edit){
      card.append(element('p',row.requested?'Solicitud pendiente de aprobación.':'Oportunidad disponible.'));
      if(!row.requested) {
        const claim = button(card,'Solicitar oportunidad',async()=>{
          claim.hidden=true;
          const feedback=element('p','Solicitud pendiente de sincronización.');
          card.append(feedback);
          try {
            await claims.claim(id);
            if(current===selection && navigator.onLine){await refresh();if(current===selection)await open(id);}
          } catch(error) {feedback.remove();claim.hidden=false;throw error;}
        });
      }
      return;
    }
    const detail=await action(id,'detail');
    if(current!==selection)return;
    if(admin()){
      for(const c of detail.claims)button(card,'Aprobar a '+c.name,()=>update('approve',{seller:c.seller}));
      const people=Object.fromEntries(team().map(t=>[t.user_id,t.display_name]));
      if(Object.keys(people).length && !['won','lost'].includes(row.stage)){
        const form=element('form'), seller=field(form,'Vendedor','','',{'':'Seleccionar',...people});
        seller.required=true;submit(form,'Asignar',()=>update('assign',{seller:seller.value}));card.append(form);
      }
    }
    const form=element('form'),stage=field(form,'Etapa','',detail.stage,stages);
    const tags=field(form,'Etiquetas','text',detail.tags),products=field(form,'Productos de interés','text',detail.products);
    tags.maxLength=products.maxLength=500;
    submit(form,'Guardar ficha',()=>update('profile',{stage:stage.value,tags:tags.value,products:products.value}));card.append(form);
    const noteForm=element('form'),note=field(noteForm,'Nota interna','text');
    note.required=true;note.maxLength=2000;submit(noteForm,'Añadir nota',()=>update('note',{text:note.value}));card.append(noteForm);
    const taskForm=element('form'),kind=field(taskForm,'Agenda','','follow_up',kinds),due=field(taskForm,'Fecha y hora local','datetime-local');
    due.required=true;submit(taskForm,'Programar',()=>update('schedule',{kind:kind.value,due:new Date(due.value).toISOString()}));card.append(taskForm);
    for(const t of detail.tasks)button(card,'Completar · '+kinds[t.kind]+' · '+date(t.due_at),()=>update('complete',{task:t.id}));
    card.append(element('h3','WhatsApp'));
    for(const m of detail.messages)card.append(element('p',date(m.at_time)+' · '+(m.direction==='in'?'Cliente':'Equipo')+' · '+m.body));
    const reply=element('form'),body=field(reply,'Respuesta','text');
    body.required=true;body.maxLength=4096;
    let requestId=crypto.randomUUID();
    body.oninput=()=>{requestId=crypto.randomUUID()};
    submit(reply,'Enviar por WhatsApp',async()=>{
      const result=await send({id,request_id:requestId,text:body.value});
      if(selected!==id)return;
      body.value='';requestId=crypto.randomUUID();
      status(result.stored?'Aceptado por Meta':'Meta aceptó el envío. Falta el registro en el historial.');
      await refresh();if(selected===id)await open(id);
    });card.append(reply);
    card.append(element('h3','Historial comercial'));
    for(const e of detail.events){
      const info=e.kind==='profile'?stages[e.data.stage]:e.kind==='note'?e.data.text:e.data.due_at?date(e.data.due_at):'';
      card.append(element('p',[date(e.created_at),actions[e.kind]||e.kind,info].filter(Boolean).join(' · ')));
    }
  }
  filter.onchange=renderQueue;
  document.getElementById('crmRefresh').onclick=async()=>{try{await refresh();if(selected)await open(selected)}catch(e){status(e.message)}};
  setInterval(async()=>{
    if(document.getElementById('crmView').hidden || document.getElementById('workspace').hidden || document.hidden)return;
    try{
      await refresh();
      if(selected && !dirty && !card.contains(document.activeElement))await open(selected);
    }catch(e){status(e.message)}
  },30000);
  return {refresh,reset(){version++;selection++;rows=[];agenda=[];selected='';signature='';filter.value='';card.replaceChildren();showRows([],null)}};
}
