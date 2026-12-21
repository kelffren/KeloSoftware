import {sheet,node,button,products,label,money,rpc} from '../core/study-time.mjs';

export async function studyAdmin(auth){
  const {d,body,note}=sheet('Academy · Tiempo y ventas');
  d.onclose=()=>d.remove();
  d.showModal();
  let busy=false;
  async function send(action,data){
    if(busy)return;
    busy=true;body.inert=true;note.textContent='Consultando…';
    try{
      await auth.ensure();
      const result=await rpc(action,data,auth.token());
      render(result);
      note.textContent=action==='panel'?'':'Panel actualizado.';
    }catch(e){
      note.textContent=e.message;
      if(!body.childElementCount)body.append(button('Reintentar',()=>send('panel')));
    }finally{body.inert=false;busy=false}
  }
  function field(parent,text,value,type='number',max=100000){
    const l=node('label',text),i=node(type==='textarea'?'textarea':'input');
    if(type!=='textarea')i.type=type;
    if(type==='number'){i.min=0;i.max=max;i.required=true}
    i.value=value;l.append(i);parent.append(l);return i;
  }
  function render({config:c,orders}){
    body.replaceChildren(node('h3','Solicitudes pendientes · '+orders.length),button('Actualizar',()=>send('panel')));
    for(const order of orders){
      const card=node('article');
      card.append(node('strong',label(order.sku)+' · '+money(order.cents)+' USD'),node('small','Pedido '+order.id),
        node('small','Alumno '+order.student),node('small',new Date(order.created).toLocaleString('es')));
      const ref=field(card,'Referencia del pago verificado','', 'text');
      card.append(button('Confirmar pago y acreditar',()=>{
        if(ref.value.trim().length<4){note.textContent='Indica una referencia única de al menos 4 caracteres.';return}
        if(confirm('¿Verificaste el pago de '+money(order.cents)+' USD para '+order.id+'?'))send('approve',{id:order.id,receipt:ref.value});
      },'st-main'),button('Rechazar',()=>{if(confirm('¿Rechazar este pedido?'))send('reject',{id:order.id})}));
      body.append(card);
    }
    body.append(node('h3','Ajustar tiempo gratis'));
    const grid=node('div',null,'st-grid');body.append(grid);
    const fields={};
    for(const [k,name,max] of [['daily','Minutos al día',1440],['weekly','Minutos por semana',10080],['gems','Gemas por canje',100000],['bonus','Minutos por canje',60]]){
      fields[k]=field(grid,name,c[k],'number',max);fields[k].min=k==='bonus'?0:1;
    }
    body.append(node('small','Un canje al día. Usa 0 minutos por canje para desactivarlo. El tiempo ya consumido se conserva.'));
    const instructions=field(body,'Cómo pagar y comunicar el código del pedido',c.instructions,'textarea');
    instructions.maxLength=350;
    body.append(node('h3','Precios en USD'));
    const prices=node('div',null,'st-grid'),inputs={};body.append(prices);
    for(const sku of products){
      const i=field(prices,label(sku),(c.prices[sku]/100).toFixed(2),'number',10000);
      i.step='.01';i.min='.01';inputs[sku]=i;
    }
    body.append(button('Guardar límites y precios',()=>{
      const values={prices:{},instructions:instructions.value.trim()};
      for(const [k,i] of Object.entries({...fields,...inputs})){
        if(!i.reportValidity())return;
        if(fields[k])values[k]=Number(i.value);else values.prices[k]=Math.round(Number(i.value)*100);
      }
      if(values.prices.d30>=2*values.prices.d14){note.textContent='El mensual debe costar menos que dos pases de dos semanas.';return}
      send('save',values);
    },'st-main'));
    const gift=node('article');body.append(gift);
    const code=field(gift,'Código del alumno','','text'),minutes=field(gift,'Minutos de cortesía',5,'number',1440);
    minutes.min=1;
    const id=crypto.randomUUID();
    gift.append(button('Regalar minutos',()=>{
      if(!code.value.trim()||!minutes.reportValidity())return;
      if(confirm('¿Sumar '+minutes.value+' minutos al alumno '+code.value+'?'))send('grant',{id,code:code.value.trim(),minutes:Number(minutes.value)});
    }));
  }
  await send('panel');
}
