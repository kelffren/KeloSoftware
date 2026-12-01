export const sellers=['Vendedor de prueba','Ana','Luis'];
export function stageFor(c,seller){
  if(c.closed)return 'closed';
  if(c.owner)return c.owner===seller?'assigned':'elsewhere';
  if(c.denied[seller])return 'unqualified';
  return c.pending.includes(seller)?'pending':'available';
}
export function submitRequest(c,seller){
  if(stageFor(c,seller)!=='available')return false;
  c.pending.push(seller);return true;
}
export function decide(model,c,seller,decision,detail=''){
  if(!c.pending.includes(seller))return false;
  function notify(to,text){
    model.notices.unshift({to,chat:c.id,text,at:Date.now(),read:false});
  }
  if(decision==='unqualified'){
    if(!detail.trim())return false;
    c.denied[seller]=detail.trim();c.pending=c.pending.filter(p=>p!==seller);
    notify(seller,'Tu solicitud no fue aprobada. Requisito de esta oferta: '+detail.trim()+'. Puedes solicitar otro chat.');
    return true;
  }
  if(decision==='closed'){
    c.closed=true;
    for(const who of c.pending)notify(who,'Oferta cerrada: el comprador no cumple los criterios de esta oferta. Puedes solicitar otro chat.');
  }else if(decision==='assigned'||decision==='elsewhere'){
    const owner=decision==='assigned'?seller:detail;
    if(!sellers.includes(owner)||(decision==='elsewhere'&&owner===seller)||c.denied[owner])return false;
    c.owner=owner;model.orders[owner].push(c.id);
    notify(owner,'Tienes el chat aprobado. Ya puedes responder desde Aprobados.');
    for(const who of c.pending)if(who!==owner)notify(who,'El chat se asignó a otro vendedor. Puedes solicitar otra conversación disponible.');
  }else return false;
  c.pending=[];return true;
}
