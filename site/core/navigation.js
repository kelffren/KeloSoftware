export const views=Object.freeze(['home','inbox','crm','contacts','overview','roadmap','admin','connect']);
export function createNavigation({getElement,getButtons,isAdmin,onHome,onCRM,onConnect,onAdmin,onError}){
 const menu=()=>getElement('workspaceMenu');
 const dashboardTrigger=()=>menu()?.ownerDocument?.querySelector('#kdNav [data-act="menu"]');
 function setMenu(open){
  menu()?.setAttribute('aria-expanded',String(open));
  dashboardTrigger()?.setAttribute('aria-expanded',String(open));
 }
 function show(name){
  if(!views.includes(name)||(!isAdmin()&&!['home','crm','connect'].includes(name)))return false;
  if(name==='home'&&onHome)Promise.resolve().then(onHome).catch(onError);
  if(name==='connect')Promise.resolve().then(onConnect).catch(onError);
  if(name==='admin'&&onAdmin)Promise.resolve().then(onAdmin).catch(onError);
  if(name==='crm')Promise.resolve().then(onCRM).catch(onError);
  for(const v of views)getElement(v+'View').hidden=v!==name;
  for(const b of getButtons()){if(b.dataset.view===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
  setMenu(false);
  return true;
 }
 function applyRole(){for(const b of getButtons())b.hidden=!isAdmin()&&!['home','crm','connect'].includes(b.dataset.view);const meet=getElement('workspaceMeet');if(meet)meet.hidden=!isAdmin();setMenu(false)}
 function bind(){for(const b of getButtons())b.onclick=()=>{const wasOpen=menu()?.getAttribute('aria-expanded')==='true';if(show(b.dataset.view)){if(wasOpen&&b.closest?.('#workspaceMore'))menu()?.focus();globalThis.scrollTo?.(0,0)}};const toggle=menu();
  if(!toggle)return;
  const doc=toggle.ownerDocument;
  const proxy=dashboardTrigger();
  setMenu(false);
  toggle.onclick=()=>setMenu(toggle.getAttribute('aria-expanded')!=='true');
  // The dashboard delegates to toggle.click(). Its original click also reaches document.
  doc?.addEventListener('click',e=>{
   if(toggle.getAttribute('aria-expanded')==='true'&&!e.target.closest('#workspaceMenu,#workspaceMore,nav.bos-dock,#kdNav [data-act="menu"]'))setMenu(false);
  });
  doc?.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||toggle.getAttribute('aria-expanded')!=='true')return;
   setMenu(false);
   const dock=doc.querySelector('nav.bos-dock .is-center');
   (dock||(proxy?.getClientRects().length?proxy:toggle)).focus();
  });
 }
 return {show,applyRole,bind};
}
