export const views=Object.freeze(['inbox','crm','contacts','overview','roadmap','admin']);
export function createNavigation({getElement,getButtons,isAdmin,onCRM,onError}){
 function show(name){
  if(!views.includes(name)||(!isAdmin()&&name!=='crm'))return false;
  if(name==='crm')Promise.resolve().then(onCRM).catch(onError);
  for(const v of views)getElement(v+'View').hidden=v!==name;
  for(const b of getButtons()){if(b.dataset.view===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
  return true;
 }
 function applyRole(){for(const b of getButtons())b.hidden=!isAdmin()&&b.dataset.view!=='crm'}
 function bind(){for(const b of getButtons())b.onclick=()=>show(b.dataset.view)}
 return {show,applyRole,bind};
}
