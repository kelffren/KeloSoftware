import {rpc,remaining,products,label,money,node,button,sheet} from '../core/study-time.mjs';
import {loadState,saveState} from '../lingo/engine.mjs';

const root = document.querySelector('.shell > #scroll > #content');
let nested=false;
try{nested=parent!==window && (!!parent.__keloStudyClock||!!parent.document.querySelector('script[src$="study-clock.mjs"]'))}catch{}
if(!nested)start();

function start(){
  window.__keloStudyClock=true;
  const deviceKey='kelo-study-device-v1';
  let key,token,storage;
  try{
    storage=localStorage;
    token=sessionStorage.getItem('kelo.office.access')||'';
    key=storage.getItem(deviceKey);
    if(!key){
      key=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
      storage.setItem(deviceKey,key);
    }
  }catch{return} // La edición local sin almacenamiento no ofrece compras.
  const {d,body,note,close}=sheet('Tiempo de estudio');
  const bar=button('',()=>open(),'st-clock'+(root?'':' st-floating'));
  bar.setAttribute('aria-label','Tiempo de estudio y pases');
  bar.hidden=true;
  if(root)root.parentElement.before(bar);else document.body.append(bar);
  let state=null,pending=0,activeAt=0,last=performance.now(),clockOffset=0,locked=false;
  let queue=Promise.resolve(),offline=false,screen='home',refreshAt=0,lastActivity=0;
  const now=()=>Date.now()+clockOffset;
  const unlimited=()=>state && Date.parse(state.until)>now();
  const balance=()=>remaining(state,Math.floor(pending));
  // Minutos acumulados y segundos, incluso para semanas de más de una hora.
  const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  const seconds=s=>Math.floor(s/60)+' min '+String(Math.floor(s%60)).padStart(2,'0')+' s';
  const request=(action,data={})=>rpc(action,{...data,key},token);
  const practicing=()=>!root||root.dataset.studying==='true'||!!root.querySelector('.gm30-player,.gme-pairs,.reader,.knw-reader,.kl-embed,.knw-game,.knw-frame');
  const activity=()=>{lastActivity=performance.now();activeAt=lastActivity+60000};
  const sources=new WeakSet();
  function watch(doc){
    if(!doc||sources.has(doc))return;
    sources.add(doc);
    for(const event of ['pointerdown','keydown','wheel','touchmove','input']){
      doc.addEventListener(event,e=>{if(!d.open&&!bar.contains(e.target))activity()},{capture:true,passive:true});
    }
  }
  watch(document);
  function visible(){
    if(document.hidden)return false;
    try{if(frameElement && !frameElement.getClientRects().length)return false}catch{}
    return true;
  }
  // Mantén la misma pista entre ticks para interpolar incluso fracciones de píxel.
  function meter(title,left,max){
    const line=node('span',null,'st-meter');
    const track=node('i',null,'st-track');
    track.setAttribute('role','progressbar');
    track.setAttribute('aria-label',title+' disponible');
    track.append(node('i'));
    line.append(document.createTextNode(''),track);
    drawMeter(line,title,left,max);
    return line;
  }
  function drawMeter(line,title,left,max){
    const ratio=Math.min(1,Math.max(0,left/max));
    const percent=(ratio*100).toFixed(2).replace('.',',')+'%';
    const track=line.lastChild;
    line.firstChild.data=title+' '+fmt(left)+' · '+percent;
    track.setAttribute('aria-valuemax',max);
    track.setAttribute('aria-valuenow',left);
    track.setAttribute('aria-valuetext',seconds(left)+' · '+percent);
    track.firstChild.style.transform='scaleX('+ratio+')';
  }
  function paint(){
    bar.classList.toggle('st-in-lesson', !!(root && root.querySelector('.gm30-player')));
    if(!state){bar.hidden=false;bar.textContent='Consultar tiempo de estudio';return}
    const {day,week,available}=balance();
    const c=state.config;
    const stamp=[day,week,c.daily,c.weekly,available,offline,unlimited(),state.until].join('-');
    if(bar.dataset.stamp===stamp)return;
    bar.dataset.stamp=stamp;
    bar.hidden=false;
    if(!offline&&!unlimited()&&day&&week){
      if(bar.firstElementChild?.classList.contains('st-meter')){
        drawMeter(bar.children[0],'Hoy',day,c.daily*60);
        drawMeter(bar.children[1],'Semana',week,c.weekly*60);
      }else{
        bar.replaceChildren(meter('Hoy',day,c.daily*60),meter('Semana',week,c.weekly*60),node('b','＋'));
      }
      return;
    }
    const message=offline?'Sin conexión · Reintentar':
      unlimited()?'∞ Pase activo · '+new Date(state.until).toLocaleDateString('es'):
      available?'Saldo extra · '+fmt(available):'Tiempo gratis agotado';
    bar.replaceChildren(node('span',message),node('b','＋'));
  }
  function update(next){
    state=next;offline=false;clockOffset=Date.parse(state.now)-Date.now();
    refreshAt=performance.now()+60000;
    if(unlimited()||balance().available>0||state.admin)locked=false;
    paint();
  }
  function serialize(fn){
    queue=queue.then(fn).catch(e=>{
      if(!state && token && sessionStorage.getItem('kelo.office.access')!==token)token=sessionStorage.getItem('kelo.office.access')||'';
      offline=true;note.textContent=e.message||'No se pudo conectar. Reintenta en un momento.';
      refreshAt=performance.now()+15000;paint();
    });
    return queue;
  }
  let unsent=null;
  async function flush(force=false){
    const n=Math.min(30,Math.floor(pending));
    if(n>0||unsent){
      unsent??={id:crypto.randomUUID(),seconds:n};
      const next=await request('tick',unsent);
      pending=Math.max(0,pending-unsent.seconds);unsent=null;update(next);
    }else if(force)update(await request('status'));
  }
  function sync(){
    return serialize(async()=>{await flush(true);reconcile();if(d.open && screen==='home')home()});
  }
  function open(){
    if(!d.open)d.showModal();
    home();sync();
  }
  function home(){
    screen='home';body.replaceChildren();close.hidden=locked;
    if(!state||offline){
      body.append(node('p','No se pudo verificar tu saldo. No compres ni repitas un pago.'),button('Consultar saldo',sync));
      if(locked)body.append(exit());
      return;
    }
    const c=state.config,{day,week,available}=balance();
    note.textContent=locked?'Tu tiempo se agotó. Puedes volver al inicio o añadir minutos.':'';
    const banner=node('div',null,'st-banner');
    banner.append(node('strong',unlimited()?'Pase ilimitado':seconds(available)+' disponibles'),
      meter('Hoy',day,c.daily*60),meter('Semana',week,c.weekly*60),
      node('small','Gratis · '+c.daily+' min al día y '+c.weekly+' a la semana'),
      node('small','Extra · '+seconds(state.paid)+' de saldo + '+seconds(state.reward)+' por gemas'));
    if(unlimited())banner.append(node('small','Hasta '+new Date(state.until).toLocaleString('es')));
    body.append(banner,node('small','Se usa primero el tiempo gratis, después las gemas y al final tus tokens. 1 token = 1 minuto. El día cambia a medianoche en Nueva York y la semana el lunes.'));
    if(locked)body.append(exit());
    else body.append(button('Continuar',()=>d.close(),'st-main'));
    if(state.admin)body.append(node('small','Vista de administración · acceso sin bloqueo.'));
    const gems=loadState(storage).gems;
    if(c.bonus){
      const redeem=button(state.claimed?'Ya canjeaste hoy':'Canjear '+c.gems+' gemas por '+c.bonus+' min',()=>claim(c));
      redeem.disabled=state.claimed||gems<c.gems||unlimited();
      body.append(node('h3','Gemas de KeloLingo · '+gems),redeem,node('small','Una vez al día. El bono vence al terminar el día.'));
    }
    const order=state.order;
    if(order?.status==='pending'){
      const card=node('article');
      card.append(node('strong','Pendiente · '+label(order.sku)+' · '+money(order.cents)+' USD'),
        node('p','Código de pedido '+order.id),node('p',c.instructions||'Comparte el código con la administración de KELO para acordar el pago.'),
        node('small','No compartas datos de tarjeta. El saldo se activa tras verificar el pago.'),
        button('Verificar estado',sync),button('Cancelar solicitud',()=>{if(confirm('¿Cancelar este pedido sin pagar?'))change('cancel',{id:order.id})}));
      body.append(card);
    }else{
      if(order)body.append(node('small','Última solicitud · '+label(order.sku)+' · '+({approved:'acreditada',cancelled:'cancelada',rejected:'rechazada'}[order.status]||order.status)));
      body.append(node('h3','Añadir minutos'),node('small','Tiempo de estudio activo sin vencimiento. Precios en USD.'));
      for(const type of ['m','d']){
        if(type==='d')body.append(node('h3','Pases ilimitados'),node('small','Desde la aprobación. Si ya tienes un pase, el tiempo se suma. El mensual se renueva manualmente.'));
        const grid=node('div',null,'st-grid');
        for(const sku of products.filter(x=>x[0]===type)){
          const price=c.prices[sku],b=button(label(sku),()=>offer(sku,price));
          b.append(node('b',money(price)));
          if(sku==='d30')b.append(node('small','Ahorras '+money(2*c.prices.d14-price)+' frente a 2 pases de 14 días'));
          grid.append(b);
        }
        body.append(grid);
      }
    }
    body.append(node('small',(token?'Cuenta KELO':'Este navegador · Si borras los datos perderás el acceso al saldo')+' · Código de alumno '+state.code));
  }
  function exit(){
    return button('Volver al inicio',()=>{location.href=new URL('./?view=discover',import.meta.url).href});
  }
  function offer(sku,cents){
    screen='offer';body.replaceChildren(node('h3',label(sku)+' · '+money(cents)+' USD'),
      node('p','Solicitud de pago manual. Aquí no se realiza ningún cobro ni se renueva automáticamente.'),
      node('p',token?'Se acreditará a tu cuenta.':'El saldo queda en este navegador. Conserva tu código de pedido y no borres los datos del sitio.'),
      button('Solicitar compra',()=>change('order',{sku,cents}),'st-main'),button('Volver',home));
    d.scrollTop=0;
  }
  function change(action,data){
    serialize(async()=>{body.inert=true;try{
      await flush();update(await request(action,data));home();d.scrollTop=0;
    }finally{body.inert=false}});
  }
  // Persistir el débito local antes de enviar el canje. Si se pierde la respuesta,
  // reconciliar por ID en el siguiente acceso sin repetir el descuento.
  const receiptKey='kelo-study-gems-v1';
  function notifyGame(){
    window.dispatchEvent(new Event('kelo-study-gems'));
    for(const frame of document.querySelectorAll('.is-lingo')){
      try{frame.contentWindow.dispatchEvent(new Event('kelo-study-gems'))}catch{}
    }
  }
  function reconcile(){
    const record=JSON.parse(storage.getItem(receiptKey)||'null');
    if(!record||record.code!==state.code)return;
    if(state.claimId!==record.id){
      const game=loadState(storage);game.gems+=record.gems;
      if(!saveState(storage,game))return;
    }
    notifyGame();storage.removeItem(receiptKey);
  }
  function claim(c){
    if(!confirm('¿Gastar '+c.gems+' gemas por '+c.bonus+' minutos para hoy?'))return;
    serialize(async()=>{
      await flush(true);
      const game=loadState(storage);
      if(state.claimed||game.gems<c.gems||storage.getItem(receiptKey))return home();
      const record={id:crypto.randomUUID(),gems:c.gems,bonus:c.bonus,code:state.code};
      game.gems-=c.gems;
      storage.setItem(receiptKey,JSON.stringify(record));
      if(!saveState(storage,game)){storage.removeItem(receiptKey);throw Error('No se pudo guardar el canje.')}
      notifyGame();update(await request('redeem',record));reconcile();home();
    });
  }
  d.oncancel=e=>{if(locked)e.preventDefault()};
  d.onclose=()=>{if(locked)open();else activity()};
  function tick(){
    const t=performance.now(),elapsed=(t-last)/1000;last=t;
    if(!visible())return;
    const fresh=sessionStorage.getItem('kelo.office.access')||'';
    if(token!==fresh){
      // Solo para detectar un cambio de cuenta. El servidor valida ambos tokens.
      const subject=jwt=>{
        try{return JSON.parse(atob(jwt.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub}catch{return null}
      };
      if(!subject(fresh)||subject(fresh)!==subject(token)){location.reload();return}
      token=fresh;sync();
    }
    if(t>=refreshAt){refreshAt=t+60000;sync()}
    if(!state||!practicing())return;
    if(d.open){
      if(!state.admin&&!unlimited()&&balance().available<=0&&!locked){
        locked=true;close.hidden=true;if(screen==='home')home();
      }
      return;
    }
    for(const frame of document.querySelectorAll('iframe')){
      try{if(frame.getClientRects().length)watch(frame.contentDocument)}catch{}
    }
    if(state.admin||unlimited())return;
    if(activeAt>t && elapsed<2.5 && lastActivity>0 && !offline){
      pending+=elapsed;
      if(pending>=10 && !unsent)serialize(()=>flush());
      paint();
    }
    if(balance().available<=0){
      locked=true;document.querySelectorAll('video,audio').forEach(a=>a.pause());
      window.speechSynthesis?.cancel();open();
    }
  }
  document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)serialize(()=>flush());else sync()});
  window.addEventListener('pagehide',()=>{if(!unsent&&pending>=1)serialize(()=>flush())});
  setInterval(tick,1000);
  refreshAt=performance.now()+60000;
  serialize(async()=>{await flush(true);reconcile()});
}
