export const views=Object.freeze(['home','inbox','crm','contacts','overview','roadmap','admin','connect']);
export function createNavigation({getElement,getButtons,isAdmin,onHome,onCRM,onConnect,onAdmin,onError}){
 function show(name){
  if(!views.includes(name)||(!isAdmin()&&!['home','crm','connect'].includes(name)))return false;
  if(name==='home'&&onHome)Promise.resolve().then(onHome).catch(onError);
  if(name==='connect')Promise.resolve().then(onConnect).catch(onError);
  if(name==='admin'&&onAdmin)Promise.resolve().then(onAdmin).catch(onError);
  if(name==='crm')Promise.resolve().then(onCRM).catch(onError);
  for(const v of views)getElement(v+'View').hidden=v!==name;
  for(const b of getButtons()){if(b.dataset.view===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
  return true;
 }
 function applyRole(){for(const b of getButtons())b.hidden=!isAdmin()&&!['home','crm','connect'].includes(b.dataset.view)}
 function bind(){for(const b of getButtons())b.onclick=()=>show(b.dataset.view)}
 return {show,applyRole,bind};
}
