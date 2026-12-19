const root=new URL('./',import.meta.url),build=document.querySelector('meta[name=kelo-build]')?.content;let ready=null,retry=0,next=0;const conn=navigator.connection;const safe=()=>navigator.onLine;
try{const pending=sessionStorage.getItem('kelo-boot-pending');const crashes=Number(sessionStorage.getItem('kelo-boot-crashes')||0);if(build&&pending===build){const nextCrash=crashes+1;sessionStorage.setItem('kelo-boot-crashes',String(nextCrash));if(nextCrash>=2)navigator.serviceWorker?.controller?.postMessage({type:'KELO_BOOT_FAIL',build})}else if(build){sessionStorage.setItem('kelo-boot-pending',build);sessionStorage.setItem('kelo-boot-crashes','0')}}catch{}
window.addEventListener('load',()=>{try{sessionStorage.removeItem('kelo-boot-pending');sessionStorage.setItem('kelo-boot-crashes','0')}catch{}},{once:true});

// Never interrupt a draft, lesson or live call for a release.
function offerUpdate(container){
 if(!ready||ready!==latest)return;
 const apply=document.createElement('button');
 apply.type='button';apply.className='kelo-upd-btn';
 apply.textContent='Actualizar ahora';
 apply.onclick=()=>{
  if(!ready||ready!==latest)return;
  apply.disabled=true;apply.textContent='Actualizando…';
  if(window.dispatchEvent(new Event('kelo:before-update',{cancelable:true})))location.reload();
  else{apply.disabled=false;apply.textContent='Actualizar ahora'}
 };
 container.append(apply);
}
let reg;function bind(){navigator.serviceWorker.controller?.postMessage({type:'KELO_BIND',build})}
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('kelo-turbo-release'):null;channel?.addEventListener('message',e=>{if(e.data?.type==='stage-start')next=Math.max(next,Date.now()+45000)});
function check(){reg?.update().catch(()=>{});if(!reg?.active||!safe()||Date.now()<next)return;next=Date.now()+30000;channel?.postMessage({type:'stage-start'});reg.active.postMessage({type:'KELO_STAGE'})}
if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('controllerchange',bind);navigator.serviceWorker.addEventListener('message',e=>{const d=e.data;if(d?.type==='KELO_READY'){retry=0;ready=d.commit!==build?d.commit:null;console.info('KELO Turbo',d.bytes,'delta bytes',d.ms,'ms')}if(d?.type==='KELO_RETRY'){retry=Math.min(retry+1,5);next=Date.now()+30000*2**retry}});navigator.storage?.persist?.().catch(()=>{});navigator.serviceWorker.register(new URL('sw.js',root),{updateViaCache:'none'}).then(async r=>{reg=await navigator.serviceWorker.ready;bind();check();}).catch(console.warn);setInterval(check,30000);for(const e of ['online','focus'])window.addEventListener(e,check);document.addEventListener('visibilitychange',check);conn?.addEventListener?.('change',check);}

// Release status uses the deployed manifest, not the repository HEAD.
// Tarjeta de mármol que sube desde abajo; oculta cuando todo está al día.
const updStyle=document.createElement('style');
updStyle.textContent=`
#keloRelease{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:100000;max-width:430px;margin:0 auto;padding:16px 18px 14px;border-radius:22px;color:#2a2118;font:15px/1.4 system-ui,-apple-system,sans-serif;background:linear-gradient(155deg,#fdfbf7 0%,#f7f2e7 55%,#efe6d4 100%);border:1px solid #c9a86a;box-shadow:0 18px 44px rgba(60,40,10,.32),inset 0 1px 0 #fff,inset 0 0 0 4px rgba(201,168,106,.14)}
#keloRelease.kelo-upd-enter{animation:kelo-upd-in .45s cubic-bezier(.2,1.2,.3,1)}
#keloRelease::before{content:"";position:absolute;inset:0;border-radius:22px;pointer-events:none;opacity:.5;background:repeating-linear-gradient(115deg,transparent 0 46px,rgba(160,130,90,.10) 46px 47px,transparent 47px 96px),repeating-linear-gradient(25deg,transparent 0 70px,rgba(160,130,90,.07) 70px 71px,transparent 71px 140px)}
@keyframes kelo-upd-in{from{transform:translateY(130%);opacity:0}to{transform:translateY(0);opacity:1}}
#keloRelease .kelo-upd-title{font-family:Georgia,'Times New Roman',serif;font-size:19px;font-weight:700;color:#3d2c17;display:flex;align-items:center;gap:9px}
#keloRelease .kelo-upd-title::before{content:"✦";color:#b08a3e;font-size:17px}
#keloRelease .kelo-upd-sub{margin-top:3px;color:#6d5b40;font-size:14px}
#keloRelease .kelo-upd-bar{height:8px;margin-top:12px;border-radius:99px;background:rgba(120,90,40,.18);overflow:hidden;box-shadow:inset 0 1px 3px rgba(60,40,10,.25)}
#keloRelease .kelo-upd-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,#8a6420,#d9b45c,#f0d488);transition:width .35s ease}
#keloRelease .kelo-upd-pct{margin-top:6px;font-size:12.5px;color:#8a744e}
#keloRelease .kelo-upd-btn{display:block;width:100%;margin-top:13px;padding:13px;border:0;border-radius:15px;background:linear-gradient(180deg,#7a2436,#5c1626);color:#f7ead2;font:600 16px system-ui;box-shadow:0 8px 20px rgba(92,22,38,.35),inset 0 1px 0 rgba(255,255,255,.25);cursor:pointer}
#keloRelease .kelo-upd-btn:active{transform:scale(.98)}
#keloRelease .kelo-upd-x{position:absolute;top:8px;right:10px;border:0;background:none;color:#a68d5f;font-size:19px;line-height:1;padding:6px;cursor:pointer}`;
document.head.append(updStyle);
const status=document.createElement('aside');status.setAttribute('role','status');status.id='keloRelease';status.hidden=true;document.body.append(status);
let latest=null,phase='Comprobando',progress=null,dismissedUntil=0;
// CAUSA RAÍZ del aviso que volvía solo (corregido 2026-12-18): esta tarjeta se pintaba
// para CUALQUIER fase transitoria — un fetch fallido de version.json ponía la fase
// «Sin conexión con versiones» y cada KELO_RETRY del service worker ponía
// «Reintentando actualización»/«Esperando conexión» — y paint() mostraba la tarjeta
// grande en todos esos casos; el × solo la callaba 10 minutos. Una fase de conexión
// NO es una actualización lista: ahora la tarjeta existe únicamente para
// «Lista para recargar» (ready confirmado por el SW). Todo lo demás es un punto
// discreto (#keloConn) con reconexión automática silenciosa con backoff.
const PHASE_TEXT={
 'Lista para recargar':['Tu KELO ya se actualizó','Toca el botón y entras con lo nuevo.']};
const dot=document.createElement('div');dot.id='keloConn';dot.setAttribute('role','status');dot.setAttribute('aria-label','Estado de conexión de actualizaciones');dot.hidden=true;dot.title='KELO se está reconectando solo';document.body.append(dot);
const dotStyle=document.createElement('style');dotStyle.textContent='#keloConn{position:fixed;right:12px;bottom:calc(104px + env(safe-area-inset-bottom));z-index:99999;width:11px;height:11px;border-radius:50%;background:#d9a83e;box-shadow:0 0 0 3px rgba(217,168,62,.25),0 2px 8px rgba(60,40,10,.35);pointer-events:none}#keloConn[hidden]{display:none}';document.head.append(dotStyle);
function paint(){
 const show=phase==='Lista para recargar'&&!!ready&&Date.now()>dismissedUntil;
 dot.hidden=!(phase==='Reintentando actualización'||phase==='Esperando conexión');
 status.classList.toggle('kelo-upd-enter',!!show&&status.hidden);
 status.hidden=!show;if(!show)return;
 status.textContent='';
 const[title,sub]=PHASE_TEXT[phase];
 const h=document.createElement('div');h.className='kelo-upd-title';h.textContent=title;
 const p=document.createElement('div');p.className='kelo-upd-sub';p.textContent=sub;
 const x=document.createElement('button');x.type='button';x.className='kelo-upd-x';x.textContent='×';x.setAttribute('aria-label','Cerrar aviso');
 x.onclick=()=>{dismissedUntil=Date.now()+10*60*1000;status.hidden=true};
 status.append(x,h,p);
 if(phase==='Lista para recargar'&&progress&&progress.total>0){
  const pct=Math.floor(100*progress.done/progress.total);
  const bar=document.createElement('div');bar.className='kelo-upd-bar';
  const fill=document.createElement('div');fill.className='kelo-upd-fill';fill.style.width=pct+'%';
  bar.append(fill);
  const label=document.createElement('div');label.className='kelo-upd-pct';label.textContent=pct+'% descargado';
  status.append(bar,label);
 }
 offerUpdate(status);
}
paint();
let retryDelay=5000,retryTimer=0;
function scheduleRetry(){clearTimeout(retryTimer);retryTimer=setTimeout(()=>{retryDelay=Math.min(retryDelay*2,60000);releaseStatus()},retryDelay)}
async function releaseStatus(){try{const r=await fetch(new URL('version.json',root),{cache:'no-store'});if(!r.ok)throw Error('version');const v=await r.json();if(!/^[a-f0-9]{40}$/.test(v.commit))throw Error('version');latest=v.commit;retryDelay=5000;clearTimeout(retryTimer);phase=latest===build?'Al día':ready===latest?'Lista para recargar':'Actualización pendiente';}catch{phase=navigator.onLine?'Reintentando actualización':'Esperando conexión';scheduleRetry();}paint();}
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='KELO_PROGRESS'&&e.data.commit!==build){progress=e.data.total>0?e.data:null;latest=e.data.commit;phase='Descargando actualización';paint()}if(e.data?.type==='KELO_READY'){progress=null;latest=e.data.commit;phase=latest===build?'Al día':'Lista para recargar';paint()}if(e.data?.type==='KELO_RETRY'){progress=null;phase=navigator.onLine?'Reintentando actualización':'Esperando conexión';paint()}});
releaseStatus();setInterval(()=>{if(phase!=='Reintentando actualización'&&phase!=='Esperando conexión')releaseStatus()},30000);window.addEventListener('focus',releaseStatus);window.addEventListener('online',()=>{retryDelay=5000;releaseStatus()});
