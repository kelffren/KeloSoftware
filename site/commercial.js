import { localDateTime, reservationTimes } from './core/reservation-reminders.js';
import { windowList } from './core/turbo-window.js';
import { signatureFor } from './core/turbo-signature.js';
import { claimOutbox } from './core/turbo-claims.js';
const stages = {new:'Nuevo',contacted:'Contactado',interested:'Interesado',negotiation:'Negociación',delivery:'Entrega',won:'Vendido',lost:'Perdido'};
const attention = {answered:'Respondido',pending:'Pendiente',unattended:'Desatendido'};
const kinds = {call:'Llamada',delivery:'Entrega',follow_up:'Seguimiento'};
const actions = {reject:'Solicitud rechazada',claim:'Solicitud',approve:'Solicitud aprobada',assign:'Asignación',profile:'Ficha actualizada',note:'Nota',schedule:'Cita programada',complete:'Tarea completada'};
const date = value => new Date(value).toLocaleString('es-US');
const element = (tag,text) => Object.assign(document.createElement(tag),{textContent:text ?? ''});

export function commercialWorkspace({rpc,send,admin,team,status,actor,enableNotifications}) {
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
  const requests = document.getElementById('chatRequests');
  let requestEpoch = 0;
  async function refreshRequests() {
    const epoch = ++requestEpoch;
    if(!admin()){ requests.replaceChildren(); return; }
    let pending;
    try { pending=await rpc('requests'); }
    catch(error){if(epoch===requestEpoch && admin())requests.textContent='No se pudieron cargar las solicitudes. Pulsa Actualizar solicitudes.';throw error;}
    if(epoch!==requestEpoch || !admin())return;
    requests.replaceChildren();
    if(!pending.length)requests.append(element('p','Sin solicitudes pendientes.'));
    for(const item of pending){
      const line=element('div');
      line.append(element('span',item.label+' · '+item.seller_name+' · '+date(item.requested_at)+' '));
      button(line,'Aprobar',async()=>{
        try {
          await rpc('action_once',{p_id:item.opportunity_id,p_action:'approve',p_data:{seller:item.seller},p_request:crypto.randomUUID()});
          status('Chat asignado a '+item.seller_name+'.');
        } finally { await refreshRequests(); }
      });
      button(line,'Rechazar',async()=>{
        try {
          await rpc('reject',{p_id:item.opportunity_id,p_seller:item.seller});
          status('Solicitud rechazada.');
        } finally { await refreshRequests(); }
      });
      requests.append(line);
    }
  }
  document.getElementById('requestRefresh').onclick=()=>refreshRequests().catch(e=>status(e.message));
  // Reservation mode lists only editable clients; the server remains authoritative.
  const hint=document.getElementById('crmHint');
  // Buscador y título de la lista (2026-12-16): cada hoja abre en su
  // trabajo — Reservar elige cliente, Vender ve oportunidades, Agenda
  // ve citas — sin bajar entre bloques genéricos.
  let search=document.getElementById('crmSearch');
  if(!search){
    search=element('input');search.id='crmSearch';search.type='search';
    search.placeholder='Buscar cliente';search.setAttribute('aria-label','Buscar cliente');
    list.parentElement.before(search);
  }
  let queueTitle=document.getElementById('crmQueueTitle');
  if(!queueTitle){
    queueTitle=element('h3');queueTitle.id='crmQueueTitle';
    search.before(queueTitle);
  }
  const TITULOS={reserve:'Elige el cliente',agenda:'Citas y entregas'};
  const pintaTitulo=()=>{queueTitle.textContent=TITULOS[filter.value]||'Oportunidades';
    search.placeholder=filter.value==='agenda'?'Buscar cita o cliente':'Buscar cliente';};
  search.addEventListener('input',()=>renderQueue());
  const chooseFilter = value => {
    if(hint){hint.hidden=value!=='reserve';hint.textContent='1. Elige el cliente de la lista. 2. Completa y guarda la reserva.';}
    filter.value=value;selection++;selected='';dirty=false;card.textContent=value==='agenda'?'Selecciona una cita.':value==='reserve'?'Selecciona un cliente para crear la reserva.':'Selecciona una oportunidad.';
    search.value='';pintaTitulo();
    // Si la hoja está abierta, su modo y título siguen al filtro:
    // «+ Nueva reserva» dentro de Vender convierte la hoja en Reservar.
    const hoja=document.querySelector('.hoja-crm.open');
    if(hoja){
      const modo=value==='reserve'?'reservar':value==='agenda'?'agenda':'vender';
      const textos={reservar:['Reservar','Elige el cliente y guarda la reserva'],
        vender:['Vender','Clientes, reservas y agenda comercial'],
        agenda:['Agenda','Tus citas y entregas']}[modo];
      hoja.dataset.modo=modo;hoja.setAttribute('aria-label',textos[0]);
      const t=hoja.querySelector('.hoja-titulo'),sub=hoja.querySelector('.hoja-sub');
      if(t)t.textContent=textos[0];if(sub)sub.textContent=textos[1];
      const crmView=document.getElementById('crmView');if(crmView)crmView.dataset.modo=modo;
      hoja.querySelector('.hoja-cuerpo')?.scrollTo(0,0);
    }
    renderQueue();refresh().catch(e=>status(e.message));
  };
  document.getElementById('activeChats').onclick=()=>chooseFilter('mine');
  const startReservation=()=>chooseFilter('reserve');
  document.getElementById('crmReserve')?.addEventListener('click',startReservation);
  document.getElementById('crmAgenda')?.addEventListener('click',()=>chooseFilter('agenda'));
  document.getElementById('availableChats').onclick=()=>chooseFilter('available');
  function renderQueue() {
    pintaTitulo();
    const q=search.value.trim().toLowerCase();
    const casa=t=>!q||String(t||'').toLowerCase().includes(q);
    if (filter.value === 'agenda') {
      const citas=[...agenda].filter(t=>casa(t.label)).sort((a,b)=>Date.parse(a.due_at)-Date.parse(b.due_at));
      showRows(citas, t => button(null, date(t.due_at)+' · '+kinds[t.kind]+' · '+t.label, () => open(t.opportunity_id)),
        q?'Sin citas con ese nombre.':'Sin citas ni entregas próximas.');
      return;
    }
    const visible = rows.filter(o => (filter.value==='reserve' ? o.can_edit : !filter.value || o.attention===filter.value || o[filter.value]===true) && casa(o.label));
    showRows(visible, o => {
      const wait=o.waiting_since?' · '+Math.max(0,Math.floor((Date.now()-Date.parse(o.waiting_since))/60000))+' min':'';
      return button(null,[o.label,stages[o.stage],attention[o.attention]+wait,o.next_due?'Cita '+date(o.next_due):''].filter(Boolean).join(' · '),()=>open(o.id,filter.value==='reserve'));
    }, q?'Sin clientes con ese nombre.':filter.value==='reserve'?'No hay clientes asignados que puedas editar.':'Sin oportunidades en este filtro.');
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
    const previous = rows.find(o=>o.id===selected);
    [rows,agenda]=result;
    const next = rows.find(o=>o.id===selected);
    if(previous && next && (previous.can_edit!==next.can_edit || previous.requested!==next.requested))await open(selected);
    if(changed)renderQueue();
    if(selected && !rows.some(o=>o.id===selected)){selection++;selected='';card.replaceChildren()}
    if(!selected)card.textContent=filter.value==='reserve'?'Selecciona un cliente para crear la reserva.':filter.value==='agenda'?'Selecciona una cita.':'Selecciona una oportunidad.';
  }
  async function open(id,showReservation=false) {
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
      card.append(element('h3','Vista previa'),element('p',[stages[row.stage],attention[row.attention],row.waiting_since?'En espera desde '+date(row.waiting_since):''].filter(Boolean).join(' · ')));
      if(!row.requested && await rpc('my_rejection',{p_id:id})===true){
        if(current===selection)card.append(element('p','Tu solicitud de este chat fue rechazada.'));
        return;
      }
      if(current!==selection)return;
      card.append(element('p',row.requested?'Solicitud pendiente de aprobación.':'Oportunidad disponible.'));
      if(!row.requested) {
        const claim = button(card,'Solicitar este chat',async()=>{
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
    if(admin() && detail.phone)card.append(element('p','Teléfono: '+detail.phone));
    if(admin()){
      for(const c of detail.claims)button(card,'Aprobar a '+c.name,()=>update('approve',{seller:c.seller}));
      const people=Object.fromEntries(team().map(t=>[t.user_id,t.display_name]));
      if(Object.keys(people).length && !['won','lost'].includes(row.stage)){
        const form=element('form'), seller=field(form,'Vendedor','','',{'':'Seleccionar',...people});
        seller.required=true;submit(form,'Asignar',()=>update('assign',{seller:seller.value}));card.append(form);
      }
    }
    const form=element('form'),stage=field(form,'Etapa','',detail.stage,stages);
    const name=field(form,'Nombre del comprador','text',detail.name);
    name.maxLength=100;
    const tags=field(form,'Etiquetas','text',detail.tags),products=field(form,'Productos de interés','text',detail.products);
    tags.maxLength=products.maxLength=500;
    submit(form,'Guardar ficha',()=>update('profile',{name:name.value,stage:stage.value,tags:tags.value,products:products.value}));card.append(form);
    const noteForm=element('form'),note=field(noteForm,'Nota interna','text');
    note.required=true;note.maxLength=2000;submit(noteForm,'Añadir nota',()=>update('note',{text:note.value}));card.append(noteForm);
    // One-button reservation: existing buyer and product context, calendar preview, atomic RPC.
    const reservePanel=element('section');reservePanel.className='kc-reservation';
    reservePanel.append(element('h3','Reserva'),element('p','Programa la venta y KELO calcula la fecha de confirmación.'));
    button(reservePanel,'+ Registrar reserva',async()=>{
      reservation.hidden=!reservation.hidden;dirty=!reservation.hidden;
      if(!reservation.hidden)sale.focus();
    }).className='primary';
    const reservation=element('form');reservation.hidden=true;
    const item=field(reservation,'Producto','text',detail.products||'');item.required=true;item.maxLength=500;
    const amount=field(reservation,'Importe ($)','number');amount.min='0';amount.step='0.01';amount.required=true;
    const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);tomorrow.setHours(15,0,0,0);
    const sale=field(reservation,'Fecha y hora de venta','datetime-local',localDateTime(tomorrow));sale.required=true;
    const preview=element('p');preview.setAttribute('aria-live','polite');reservation.append(preview);
    let reservationId=crypto.randomUUID();
    const previewTimes=()=>{try{const t=reservationTimes(sale.value);preview.textContent='Confirmar: '+date(t.confirmation)+' · Venta: '+date(t.sale)}catch(e){preview.textContent=e.message}};
    reservation.addEventListener('input',()=>{reservationId=crypto.randomUUID();previewTimes()});
    previewTimes();
    submit(reservation,'Guardar reserva',async()=>{
      const t=reservationTimes(sale.value);
      const result=await rpc('reserve',{p_id:id,p_request:reservationId,p_product:item.value.trim(),p_amount:Number(amount.value),p_sale:t.sale,p_timezone:t.timezone});
      status('Reserva guardada. Confirmar: '+date(result.confirmation_at)+' · Venta: '+date(result.sale_at));
      if(selected===id){await refresh();if(selected===id)await open(id)}
    });
    reservePanel.append(reservation);
    button(reservePanel,'Activar avisos',async()=>document.getElementById('notificationPanel')?.showModal());
    card.querySelector('h2').after(reservePanel);
    if(showReservation){reservation.hidden=false;dirty=true;reservePanel.scrollIntoView({block:'start'});sale.focus({preventScroll:true});}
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
  filter.onchange=()=>chooseFilter(filter.value);
  document.getElementById('crmRefresh').onclick=async()=>{try{await refresh();if(selected)await open(selected)}catch(e){status(e.message)}};
  setInterval(async()=>{
    if(admin() && !document.hidden && !document.getElementById('workspace').hidden && !document.getElementById('adminView').hidden){
      try{await refreshRequests()}catch(e){status(e.message)}
    }
    if(document.getElementById('crmView').hidden || document.getElementById('workspace').hidden || document.hidden)return;
    try{
      await refresh();
      if(selected && !dirty && !card.contains(document.activeElement))await open(selected);
    }catch(e){status(e.message)}
  },10000);
  return {refresh,refreshRequests,startReservation,lookup:(account,peer)=>rpc('lookup',{p_account:account,p_peer:peer}),
    async openBuyer(id){await refresh();await open(id)},
    reset(){requestEpoch++;requests.replaceChildren();version++;selection++;rows=[];agenda=[];selected='';signature='';filter.value='';if(hint)hint.hidden=true;card.replaceChildren();showRows([],null)}};
}
