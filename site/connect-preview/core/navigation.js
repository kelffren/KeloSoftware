export const views=Object.freeze(['inbox','crm','contacts','overview','roadmap','admin','connect']);
const shared=new Set(['crm','connect']);
export function createNavigation({getElement,getButtons,isAdmin,onCRM,onConnect,onAdmin,onError}){
 function allowed(name){return views.includes(name)&&(isAdmin()||shared.has(name))}
 function show(name){
  if(!allowed(name))return false;
  if(name==='admin'&&onAdmin)Promise.resolve().then(onAdmin).catch(onError);
  if(name==='crm')Promise.resolve().then(onCRM).catch(onError);
  if(name==='connect'&&onConnect)Promise.resolve().then(onConnect).catch(onError);
  for(const v of views)getElement(v+'View').hidden=v!==name;
  for(const b of getButtons()){if(b.dataset.view===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
  return true;
 }
 function applyRole(){for(const b of getButtons())b.hidden=!allowed(b.dataset.view)}
 function bind(){for(const b of getButtons())b.onclick=()=>show(b.dataset.view)}
 return {show,applyRole,bind};
}