// KELO Inicio: buscador de herramientas, modo Editar, aforo real de la oficina,
// campana y menú de cuenta. Sin dependencias; cada parte falla de forma aislada.
const $=id=>document.getElementById(id);
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const HIDDEN_KEY='kelo.home.hiddenTools.v1';
const ORDER_KEY='kelo.home.toolOrder.v1';
const OFFICE_API='https://kelo-office-shared.onrender.com/api/workspaces';

function readHidden(){try{const v=JSON.parse(localStorage.getItem(HIDDEN_KEY)||'[]');return new Set(Array.isArray(v)?v.filter(x=>typeof x==='string'):[])}catch{return new Set()}}
function saveHidden(set){try{localStorage.setItem(HIDDEN_KEY,JSON.stringify([...set]))}catch{}}

export function filterTools(root,query){
  const q=norm(query),words=q.split(/\s+/).filter(Boolean);let shown=0;
  for(const el of root.querySelectorAll('[data-tool]')){
    const text=norm(el.dataset.tool+' '+el.textContent);
    const match=!words.length||words.every(w=>text.includes(w));
    el.classList.toggle('is-filtered',!match);
    if(match&&el.classList.contains('kh-tool')&&!el.classList.contains('is-off'))shown++;
  }
  return shown;
}

function mountSearch(){
  const input=$('homeToolSearch'),home=$('homeView'),empty=$('homeToolEmpty');if(!input||!home)return;
  const run=()=>{const shown=filterTools(home,input.value);const anyVisible=home.querySelector('[data-tool]:not(.is-filtered)');if(empty)empty.hidden=!input.value.trim()||!!anyVisible;};
  input.addEventListener('input',run);
  input.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';run()}if(e.key==='Enter'){const first=home.querySelector('.kh-grid .kh-tool:not(.is-filtered):not(.is-off),.kh-office:not(.is-filtered) .kh-enter,.kh-phone:not(.is-filtered)');if(first){e.preventDefault();first.click()}}});
  run();
}

function note(text){const n=$('homeNote');if(!n)return;n.textContent=text;n.hidden=false;clearTimeout(note.t);note.t=setTimeout(()=>{n.hidden=true},4000)}

function mountTools(){
  // Herramientas tipo Apple sobre los iconos originales: mantener pulsado entra
  // en edición (tiemblan, insignia −/+), arrastrar recoloca, tocar quita o
  // vuelve a poner, tocar fuera o «Listo» sale. Orden y ocultas se recuerdan.
  const grid=$('homeTools'),edit=$('homeEdit');if(!grid)return;
  const hidden=readHidden();
  const tools=()=>[...grid.querySelectorAll('.kh-tool:not(.kd-drag-ghost)')];
  try{const order=JSON.parse(localStorage.getItem(ORDER_KEY)||'[]');
    if(Array.isArray(order)&&order.length){const rank=id=>{const i=order.indexOf(id);return i<0?order.length:i};
      tools().sort((a,b)=>rank(a.dataset.id)-rank(b.dataset.id)).forEach(t=>grid.appendChild(t))}}catch{}
  const paint=()=>{for(const t of tools())t.classList.toggle('is-off',hidden.has(t.dataset.id))};
  const saveOrder=()=>{try{localStorage.setItem(ORDER_KEY,JSON.stringify(tools().map(t=>t.dataset.id)))}catch{}};
  paint();
  let suppressClickUntil=0;
  const setEditing=on=>{
    grid.classList.toggle('is-editing',on);
    if(edit){edit.textContent=on?'Listo':'Editar';edit.setAttribute('aria-pressed',String(on))}
    for(const t of tools()){if(on)t.setAttribute('aria-label',(hidden.has(t.dataset.id)?'Mostrar ':'Ocultar ')+t.textContent.trim());else t.removeAttribute('aria-label')}
    if(on){navigator.vibrate?.(18);note('Arrastra para recolocar. Toca una herramienta para quitarla o volverla a poner. Toca fuera para terminar.')}
  };
  grid.addEventListener('click',e=>{
    if(Date.now()<suppressClickUntil){e.preventDefault();e.stopPropagation();return}
    const tool=e.target.closest('.kh-tool');if(!tool)return;
    if(grid.classList.contains('is-editing')){
      e.preventDefault();e.stopPropagation();
      const id=tool.dataset.id;if(hidden.has(id))hidden.delete(id);else hidden.add(id);saveHidden(hidden);paint();
      tool.setAttribute('aria-label',(hidden.has(id)?'Mostrar ':'Ocultar ')+tool.textContent.trim());
      navigator.vibrate?.(10);tool.classList.remove('is-pop');void tool.offsetWidth;tool.classList.add('is-pop');setTimeout(()=>tool.classList.remove('is-pop'),340);
      return;
    }
    if(tool.dataset.go){e.preventDefault();document.querySelector('[data-view="'+CSS.escape(tool.dataset.go)+'"]')?.click();return}
    if(tool.dataset.soon){e.preventDefault();note(tool.dataset.soon+' llegará pronto a KELO. Mientras tanto, gestiona tus ventas desde CRM.')}
  },true);
  edit?.addEventListener('click',()=>setEditing(!grid.classList.contains('is-editing')));
  document.addEventListener('pointerdown',e=>{
    if(grid.classList.contains('is-editing')&&!e.target.closest('#homeTools,#homeEdit'))setEditing(false);
  },true);
  grid.addEventListener('contextmenu',e=>{if(e.target.closest('.kh-tool'))e.preventDefault()});
  // Pulsación larga para entrar; en edición, arrastrar recoloca en vivo.
  let pressTimer=0,candidate=null,drag=null;
  const beginDrag=(tool,x,y)=>{
    const r=tool.getBoundingClientRect(),ghost=tool.cloneNode(true);
    ghost.classList.add('kd-drag-ghost');ghost.removeAttribute('id');
    ghost.style.cssText='left:0;top:0;width:'+r.width+'px;height:'+r.height+'px';
    // El fantasma vive en body (fixed real); copia el aspecto original del icono
    // porque fuera de la pantalla perdería los estilos y se vería como texto raro.
    const srcTile=tool.querySelector('.tile'),dstTile=ghost.querySelector('.tile');
    if(srcTile&&dstTile){const cs=getComputedStyle(srcTile),tr=srcTile.getBoundingClientRect();
      dstTile.style.cssText='width:'+tr.width+'px;height:'+tr.height+'px;flex:none;display:flex;align-items:center;justify-content:center;overflow:hidden;background:'+cs.background+';border:'+cs.border+';border-radius:'+cs.borderRadius+';box-shadow:'+cs.boxShadow;
      const img=dstTile.querySelector('img');if(img)img.style.cssText='width:100%;height:100%;object-fit:contain;pointer-events:none'}
    const label=ghost.querySelector('span:last-child');if(label)label.style.visibility='hidden';
    document.body.appendChild(ghost);tool.classList.add('is-dragging');tool.classList.remove('is-pressing');
    drag={tool,ghost,dx:x-r.left,dy:y-r.top,x:r.left,y:r.top,tx:r.left,ty:r.top,vx:0,vy:0,last:performance.now()};
    ghost.style.transform='translate('+r.left+'px,'+r.top+'px) scale(1.13)';
    const step=now=>{if(!drag||drag.ghost!==ghost)return;
      const dt=Math.min(.032,(now-drag.last)/1000||.016);drag.last=now;
      drag.vx+=((drag.tx-drag.x)*420-drag.vx*38)*dt;drag.vy+=((drag.ty-drag.y)*420-drag.vy*38)*dt;
      drag.x+=drag.vx*dt;drag.y+=drag.vy*dt;
      const tilt=Math.max(-6,Math.min(6,drag.vx*.012));
      ghost.style.transform='translate('+drag.x+'px,'+drag.y+'px) scale(1.13) rotate('+tilt+'deg)';maybeSwap();
      drag.raf=requestAnimationFrame(step)};
    drag.raf=requestAnimationFrame(step);
    navigator.vibrate?.(15);
  };
  const maybeSwap=()=>{if(!drag)return;
    const slot=drag.tool.getBoundingClientRect(),cx=drag.x+slot.width/2,cy=drag.y+slot.height/2;
    const over=tools().find(t=>t!==drag.tool&&!t.classList.contains('is-filtered')&&(()=>{const r=t.getBoundingClientRect();
      return cx>r.left&&cx<r.right&&cy>r.top&&cy<r.bottom})());
    if(!over)return;
    const kids=tools(),before=new Map(kids.map(t=>[t,t.getBoundingClientRect()]));
    grid.insertBefore(drag.tool,kids.indexOf(drag.tool)<kids.indexOf(over)?over.nextSibling:over);
    for(const t of tools()){if(t===drag.tool)continue;const a=before.get(t),b=t.getBoundingClientRect(),dx=a.left-b.left,dy=a.top-b.top;
      if(dx||dy){t._glide?.cancel();
        t._glide=t.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],
          {duration:340,easing:'cubic-bezier(.2,1.35,.3,1)'})}}
    navigator.vibrate?.(6)};
  grid.addEventListener('pointerdown',e=>{
    const tool=e.target.closest('.kh-tool');if(!tool||e.button>0)return;
    candidate={tool,x:e.clientX,y:e.clientY};
    if(!grid.classList.contains('is-editing'))tool.classList.add('is-pressing');
    if(!grid.classList.contains('is-editing')){
      clearTimeout(pressTimer);
      pressTimer=setTimeout(()=>{if(candidate?.tool===tool){setEditing(true);suppressClickUntil=Date.now()+700;beginDrag(tool,candidate.x,candidate.y)}},450);
    }
  });
  addEventListener('pointermove',e=>{
    if(candidate&&!drag&&Math.hypot(e.clientX-candidate.x,e.clientY-candidate.y)>10){
      clearTimeout(pressTimer);
      if(grid.classList.contains('is-editing'))beginDrag(candidate.tool,e.clientX,e.clientY);
      else{candidate.tool.classList.remove('is-pressing');candidate=null}
    }
    if(!drag)return;
    e.preventDefault();
    const rawX=e.clientX-drag.dx,rawY=e.clientY-drag.dy,slot=drag.tool.getBoundingClientRect();
    const dist=Math.hypot(rawX-slot.left,rawY-slot.top),pull=Math.max(0,1-dist/120)*.22;
    drag.tx=rawX+(slot.left-rawX)*pull;drag.ty=rawY+(slot.top-rawY)*pull;
    if(e.clientY<70)scrollBy(0,-10);else if(e.clientY>innerHeight-90)scrollBy(0,10);
    maybeSwap();
  },{passive:false});
  const endPointer=()=>{
    clearTimeout(pressTimer);candidate?.tool.classList.remove('is-pressing');candidate=null;
    if(drag){saveOrder();const{tool,ghost,x,y}=drag;cancelAnimationFrame(drag.raf);drag=null;suppressClickUntil=Date.now()+400;
      const r=tool.getBoundingClientRect();
      ghost.animate([{transform:'translate('+x+'px,'+y+'px) scale(1.13)'},
                     {transform:'translate('+r.left+'px,'+r.top+'px) scale(1)'}],
        {duration:300,easing:'cubic-bezier(.2,1.35,.3,1)',fill:'forwards'});
      setTimeout(()=>{ghost.remove();tool.classList.remove('is-dragging')},310)}
  };
  addEventListener('pointerup',endPointer);addEventListener('pointercancel',endPointer);
  // iPhone: sin esto Safari se roba el gesto para hacer scroll a mitad de arrastre.
  document.addEventListener('touchmove',e=>{
    if(drag||(grid.classList.contains('is-editing')&&e.target.closest?.('#homeTools')))e.preventDefault();
  },{passive:false});
}

let lastOnline=0;
export async function refreshOnline(fetcher=globalThis.fetch){
  const box=$('officeOnline'),count=$('officeOnlineCount');if(!box||!count)return;
  if(Date.now()-lastOnline<30000)return;lastOnline=Date.now();
  try{
    // La oficina exige staff: sin Bearer responde 403 y el aforo salía «—».
    let officeToken='';try{officeToken=sessionStorage.getItem('kelo.office.access')||''}catch{}
    const r=await fetcher(OFFICE_API,{cache:'no-store',signal:AbortSignal.timeout(20000),headers:officeToken?{Authorization:'Bearer '+officeToken}:{}});
    if(!r.ok)throw Error(String(r.status));
    const data=await r.json();
    const total=(Array.isArray(data?.workspaces)?data.workspaces:[]).reduce((n,w)=>n+(Number.isFinite(+w?.online)?Math.max(0,+w.online):0),0);
    count.textContent=String(total);box.classList.remove('is-off');box.title='Personas conectadas ahora en la oficina virtual';
  }catch{
    count.textContent='—';box.classList.add('is-off');box.title='No se pudo consultar la oficina ahora mismo';lastOnline=0;
  }
}

function mountHeader(){
  const avatar=$('homeAvatar'),bell=$('homeBell'),dot=$('homeBellDot');
  let admin=false;
  avatar?.addEventListener('click',()=>avatar.setAttribute('aria-expanded',String(avatar.getAttribute('aria-expanded')!=='true')));
  document.addEventListener('click',e=>{if(avatar&&!e.target.closest('#homeAvatar,#homeAccount'))avatar.setAttribute('aria-expanded','false')});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&avatar?.getAttribute('aria-expanded')==='true'){avatar.setAttribute('aria-expanded','false');avatar.focus()}});
  $('logout')?.addEventListener('click',()=>avatar?.setAttribute('aria-expanded','false'));
  const panel=$('notificationPanel'),team=$('notificationTeam');
  // A real modal supplies Escape, focus management and background isolation.
  const openAlerts=()=>{if(!$('workspace')?.hidden&&panel&&!panel.open){avatar?.setAttribute('aria-expanded','false');panel.showModal()}};
  for(const id of ['homeBell','homeAlerts','crmAlerts'])$(id)?.addEventListener('click',openAlerts);
  $('notificationClose')?.addEventListener('click',()=>panel?.close());
  window.addEventListener('kelo:home-data',e=>{
    const d=e.detail||{};admin=!!d.admin;const n=Number(d.requests)||0;
    if(dot)dot.hidden=n<=0;
    if(bell)bell.setAttribute('aria-label',n>0?'Notificaciones: '+n+' solicitudes pendientes':'Notificaciones');
    if($('notificationTeamCount'))$('notificationTeamCount').textContent=n>0?n+' solicitudes pendientes':'Ver solicitudes';
  });
  team?.addEventListener('click',()=>{
    panel?.close();
    // Existing role-gated team destination is preserved.
    const target=document.querySelector(admin?'[data-view="admin"]':'[data-view="connect"]');
    target?.click();
    if(admin)requestAnimationFrame(()=>$('solicitudes-chat')?.scrollIntoView({block:'start'}));
  });
}

function watchHome(){
  const home=$('homeView');if(!home)return;
  const onShow=()=>{if(!home.hidden&&!$('workspace')?.hidden)refreshOnline()};
  new MutationObserver(onShow).observe(home,{attributes:true,attributeFilter:['hidden']});
  const ws=$('workspace');if(ws)new MutationObserver(onShow).observe(ws,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)onShow()});
  onShow();
}

for(const part of [mountSearch,mountTools,mountHeader,watchHome]){try{part()}catch(error){console.warn('KELO Inicio:',part.name,error)}}
