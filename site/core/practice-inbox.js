import {sellers,stageFor} from './practice-requests.js';
import {action,node} from './community-home.js';

const products=['aretes de moissanita','un reloj clásico','el perfume Yara','una cadena de plata','el perfume Khamrah','un anillo halo','un set de regalo','una pulsera'];
const exchanges=[
 ['Entrega','¿Hacen entregas en {zona}? Me interesan {p}.','Sí, podemos coordinar un punto de encuentro.','¿Tendrían un horario después de las seis?'],
 ['Disponibilidad','Hola, ¿les quedan {p}?','Voy a comprobar las opciones disponibles.','Perfecto, quisiera verlo antes de decidir.'],
 ['Regalo','Busco {p} para un regalo. ¿Viene con caja?','Tenemos presentación de regalo.','Gracias. Es para este fin de semana.'],
 ['Catálogo','Vi {p} en el catálogo. ¿Hay más fotos?','Puedo enseñarte las opciones por aquí.','¿Me puedes mostrar el acabado de cerca?'],
 ['Recogida','Estoy en {zona}. Quería preguntar por {p}.','Podemos acordar una recogida.','Me queda mejor por la tarde.'],
 ['Precio','¿Qué precio tienen {p}?','Depende de la opción que elijas.','¿Qué opciones tienes dentro de mi presupuesto?'],
 ['Reserva','Quisiera apartar {p} para mañana.','Reviso disponibilidad para mañana.','Avísame cuando lo tengas confirmado.']
];
const zones=['Fordham','Riverdale','Yonkers','Queens','Kingsbridge'];
export function createPracticeInbox(){
  const now=Date.now();
  const model={seller:sellers[0],notices:[],orders:Object.fromEntries(sellers.map(s=>[s,[]]))};
  const chats=Array.from({length:100},(_,i)=>{
    const id=i+1,product=products[i%products.length],sample=exchanges[Math.floor(i/products.length)%exchanges.length],zone=zones[i%zones.length];
    const texts=sample.slice(1,i%3===0?2:4).map(s=>s.replace('{p}',product).replace('{zona}',zone));
    const messages=texts.map((text,j)=>({text,out:j===1,at:now-(i*37+texts.length-j)*60000}));
    const owner=id>=89?sellers[0]:null;if(owner)model.orders[owner].push(id);
    return {id,label:'Comprador '+id,topic:sample[0],product,owner,closed:false,pending:[],denied:{},get stage(){return stageFor(this,model.seller)},messages,draft:''};
  });
  return Object.assign(model,{chats,active:1,tab:'available',mobile:'all',query:''});
}
const stateText={available:'Disponible',pending:'Solicitado',assigned:'Aprobado',elsewhere:'Asignado a otro vendedor',closed:'Oferta cerrada',unqualified:'Solicitud rechazada'};
const clock=at=>new Date(at).toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit'});
function div(cls){const e=node('div');e.className=cls;return e}
function stamp(at){
  const d=new Date(at);return d.toDateString()===new Date().toDateString()?clock(at):d.toLocaleDateString('es',{weekday:'short',day:'numeric'});
}
function orderHandle(row,id,model,list,refresh){
  const handle=node('button','⠿');handle.type='button';handle.className='drag-grip';handle.setAttribute('aria-label','Mover Comprador '+id);handle.title='Arrastra o usa las flechas del teclado';
  function move(target){
    const from=model.orders[model.seller].indexOf(id),to=model.orders[model.seller].indexOf(target);
    if(from<0||to<0||from===to)return;
    model.orders[model.seller].splice(from,1);model.orders[model.seller].splice(to,0,id);refresh();
  }
  handle.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    e.preventDefault();const i=model.orders[model.seller].indexOf(id),to={ArrowUp:i-1,ArrowDown:i+1,Home:0,End:model.orders[model.seller].length-1}[e.key];
    move(model.orders[model.seller][to]);list.querySelector('[data-id="'+id+'"] .drag-grip')?.focus();
  };
  handle.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    e.preventDefault();handle.setPointerCapture(e.pointerId);row.classList.add('moving');
    let y=e.clientY,target=id,frame;
    function track(){
      const rect=list.getBoundingClientRect();
      if(y<rect.top+32)list.scrollTop-=8;else if(y>rect.bottom-32)list.scrollTop+=8;
      const rows=[...list.children];const hovered=rows.find(item=>y<=item.getBoundingClientRect().bottom)||rows.at(-1);
      if(hovered){target=Number(hovered.dataset.id);for(const item of rows)item.classList.toggle('drop-at',item===hovered && target!==id)}
    }
    function tick(){track();frame=requestAnimationFrame(tick)}tick();
    handle.onpointermove=ev=>{y=ev.clientY};
    function end(ok,ev){
      if(!row.classList.contains('moving'))return;
      if(ok){y=ev.clientY;track()}cancelAnimationFrame(frame);row.classList.remove('moving');
      for(const item of list.children)item.classList.remove('drop-at');
      handle.onpointermove=handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=null;
      if(ok)move(target);
    }
    handle.onpointerup=ev=>end(true,ev);handle.onpointercancel=handle.onlostpointercapture=ev=>end(false,ev);
  };
  row.append(handle);
}

export function renderPracticeInbox(root,model,{role,change,record,reviewRequest}){
  const shell=div('practice-inbox'),nav=div('inbox-switch'),all=div('inbox-column'),queue=div('inbox-column'),thread=div('inbox-thread');
  const list=div('chat-list'),work=div('chat-list');let mobile=model.mobile;
  const byId=id=>model.chats[id-1];
  const select=(id)=>{model.active=id;mobile='thread';paint()};
  const search=node('input');search.type='search';search.placeholder='Buscar comprador o producto';search.setAttribute('aria-label',search.placeholder);search.value=model.query;
  all.append(node('h2','Todos los chats · 100'),search,list);
  const tabs=div('inbox-tabs');queue.append(node('h2','Bandeja del vendedor'),tabs,work);
  function row(c,ordered=false){
    const r=div('chat-row');r.dataset.id=c.id;
    const b=node('button');b.type='button';b.className='chat-item';b.setAttribute('aria-current',String(c.id===model.active));b.onclick=()=>select(c.id);
    const meta=div('chat-meta'),last=c.messages.at(-1);meta.append(node('strong',c.label),node('small',ordered?'#'+(model.orders[model.seller].indexOf(c.id)+1):stamp(last.at)));
    b.append(meta,node('span',c.stage==='assigned'||role==='admin'?last.text:c.topic+' · '+c.product),node('small',stateText[c.stage]));
    if(ordered)orderHandle(r,c.id,model,work,drawQueue);r.append(b);return r;
  }
  function drawAll(){const q=model.query.trim().toLocaleLowerCase();list.replaceChildren(...model.chats.filter(c=>(c.label+' '+c.product+' '+c.topic).toLocaleLowerCase().includes(q)).map(c=>row(c)));if(!list.children.length)list.textContent='Sin coincidencias.'}
  search.oninput=()=>{model.query=search.value;drawAll()};
  function drawQueue(){
    tabs.replaceChildren();
    for(const [key,name] of [['available','Solicitar chat'],['pending','Pendientes'],['assigned','Aprobados']]){
      const b=action(name,()=>{model.tab=key;drawQueue()});b.setAttribute('aria-pressed',String(model.tab===key));tabs.append(b);
    }
    const assigned=model.tab==='assigned',items=assigned?model.orders[model.seller].map(byId):model.chats.filter(c=>c.stage===model.tab);
    work.replaceChildren(...items.map(c=>row(c,assigned)));if(!items.length)work.textContent=assigned?'Aún no tienes chats aprobados.':model.tab==='pending'?'No tienes solicitudes pendientes de aprobación.':'No quedan chats disponibles.';
  }
  function drawThread(){
    const c=byId(model.active);thread.replaceChildren();
    const head=div('thread-head');head.append(node('small',stateText[c.stage]),node('h2',c.label),node('p',c.topic+' · '+c.product));thread.append(head);
    if(role!=='admin' && c.stage!=='assigned'){
      const preview=div('thread-empty');preview.append(node('h3','Vista previa'),node('p',c.stage==='pending'?'Tu solicitud espera aprobación.':c.stage==='elsewhere'?'Este chat está asignado a otro vendedor.':c.stage==='closed'?'La oferta está cerrada porque el comprador no califica.':c.stage==='unqualified'?'Requisito de esta oferta: '+c.denied[model.seller]:'Solicita la conversación para acceder al historial y responder.'));
      if(c.stage==='available')preview.append(action('Solicitar este chat',()=>{change(c,'pending');paint()}));thread.append(preview);return;
    }
    if(role==='admin'){
      if(c.owner)head.append(node('p','Asignado a '+c.owner));
      for(const who of c.pending)thread.append(reviewRequest(c,who,paint));
    }
    const log=div('message-list');log.setAttribute('role','log');
    for(const m of c.messages){const bubble=div('chat-bubble'+(m.out?' outgoing':''));bubble.append(node('span',m.text),node('small',clock(m.at)));log.append(bubble)}
    const form=node('form'),input=node('input'),send=node('button','Enviar en la demo');form.className='thread-compose';input.required=true;input.maxLength=4096;input.placeholder='Escribe un mensaje…';input.setAttribute('aria-label','Mensaje de práctica');input.value=c.draft;input.oninput=()=>{c.draft=input.value};
    form.onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;c.messages.push({text:input.value.trim(),at:Date.now(),out:true});c.draft='';record('Enviaste una respuesta a '+c.label);paint();thread.querySelector('input')?.focus()};
    form.append(input,send);thread.append(log,form);log.scrollTop=log.scrollHeight;
  }
  function paint(){
    model.mobile=mobile;shell.dataset.mobile=mobile;nav.replaceChildren();
    for(const [key,label] of [['all','Todos'],['queue','Mi bandeja'],['thread','Conversación']]){
      const b=action(label,()=>{mobile=key;paint()});b.setAttribute('aria-pressed',String(mobile===key));nav.append(b);
    }
    drawAll();drawQueue();drawThread();
  }
  shell.append(nav,all,queue,thread);root.append(shell);paint();
}
