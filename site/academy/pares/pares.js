
let turn=-1;
const panel=document.getElementById('panel'),duo='<div class="duo"><span class="face">🦊</span><span class="face">🐼</span></div>';
function show(body,label,go,back,leave,mode=''){
 panel.className=mode;
 panel.innerHTML=body+'<button id="ok">'+label+'</button>'+(back?'<button id="back">'+back+'</button>':'');
 el('ok').onclick=go;if(back)el('back').onclick=leave;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;el('ok').focus({preventScroll:true});
}
function resume(){panel.close()}
function reset(t){turn=t;level=0;play();resume()}
function invite(){
 if(locked)return;
 if(turn>=0){pauseGame();return}
 chime(523,659);
 show(duo+'<h2 id="heading">Desafío en pareja</h2><p>Compartan el móvil y jueguen dos rondas cada uno. Cada par suma 5 XP para abrir el cofre juntos.'+(level||n||selected?' Al empezar se reinicia tu práctica individual.':'')+'</p>','Aceptar desafío',()=>{turn=0;level=0;play();celebrate()},'Seguir practicando',resume)
}
function pauseGame(){
 if(locked)return;
 show('<small>Pausa</small><h2 id="heading">'+(turn<0?'¿Dejar la práctica?':'¿Salir del desafío?')+'</h2><p>Si sales, se reinicia la partida y conservas los XP. Puedes seguir justo donde te quedaste.</p>','Seguir jugando',resume,turn<0?'Reiniciar práctica':'Volver a práctica individual',()=>reset(-1))
}
document.getElementById('open').onclick=pauseGame;document.getElementById('team').onclick=invite;
function celebrate(){
 const won=turn===4,total=turn*25;
 chime(...(won?[523,659,784,1047,1319]:[523,659,784]));
 const sparks=Array.from({length:10},(_,j)=>'<b style="--a:'+j*36+'deg;animation-delay:'+(-j*.17)+'s">✦</b>').join('');
 show('<small>KELO · Desafío en pareja</small><h2 id="heading">'+(won?'¡Cofre desbloqueado!':turn?'¡Un paso más!':'¡Forman un equipo!')+'</h2><div class="treasure">'+sparks+'<div></div><div></div><strong>◆</strong></div><p>'+total+' de 100 XP</p><div class="track"><div style="width:'+total+'%"></div></div><div class="stats"><span><span class="face">🦊</span>'+Math.ceil(turn/2)*25+' XP</span><span><span class="face">🐼</span>'+Math.floor(turn/2)*25+' XP</span></div><p>'+(won?'20 pares completados entre los dos.':'Turno de '+(turn%2?'Panda':'Zorro')+' · Ronda '+(turn+1)+' de 4')+'</p>',won?'Volver a la práctica':'Jugar con '+(turn%2?'Panda':'Zorro'),()=>won?reset(-1):resume(),null,null,'party'+(won?' complete':''))
}
panel.oncancel=e=>{if(turn===4){e.preventDefault();reset(-1)}};
const extra=['En casa','mesa|table','silla|chair','puerta|door','llave|key','ventana|window'];
const rounds=[
['En la tienda','ayudar|help','precio|price','regalo|gift','talla|size','pagar|pay'],
['En el gimnasio','levantar|lift','flexión|push-up','saludable|healthy','rápido|fast','fuerza|strength'],
['En el aeropuerto','vuelo|flight','puerta|gate','equipaje|luggage','asiento|seat','abordar|board']];
const el=id=>document.getElementById(id),grid=el('grid'),foot=document.querySelector('footer'),section=document.querySelector('section'),motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
let level=0,selected=null,n=0,locked=false,ctx,on=true;
function chime(...notes){if(!on||!window.AudioContext)return;ctx??=new AudioContext();ctx.resume();notes.forEach((f,i)=>{let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.077;o.frequency.value=f;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.085,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.start(t);o.stop(t+.23)})}
el('sound').onclick=e=>{on=!on;e.currentTarget.setAttribute('aria-pressed',on);el('wave').setAttribute('d',on?'M16 9q3 3 0 6M19 6q6 6 0 12':'M16 9l6 6m0-6-6 6');chime(620)}
function bar(){el('fill').style.width=(level*5+n)*100/(turn>=0?20:15)+'%';el('count').textContent=(level*5+n)+(turn>=0?' / 20':' / 15')}
function play(){
 foot.hidden=true;selected=null;n=0;locked=false;bar();grid.replaceChildren();el('tip').textContent='';
 el('team').textContent=turn<0?'En pareja':turn%2?'🐼 Panda':'🦊 Zorro';
 const [title,...pairs]=level===3?extra:rounds[level];el('promptText').textContent=title+' · Une cada palabra con su traducción.';
 const order=[0,1,2,3,4];for(let j=4;j>0;j--){const k=Math.floor(Math.random()*j);[order[k],order[j]]=[order[j],order[k]]}
 for(let j=0;j<5;j++)for(let col=0;col<2;col++){
 let b=document.createElement('button'),id=col?order[j]:j;b.textContent=pairs[id].split('|')[col];b.lang=col?'en':'es';b.dataset.id=id;b.setAttribute('aria-pressed',false);b.onclick=()=>choose(b);grid.append(b)}
}
function choose(b){
 if(locked||b.disabled)return;
 let a=selected;
 if(a){a.className='';a.setAttribute('aria-pressed',false);selected=null}
 el('tip').textContent='';
 if(a===b)return;
 if(!a||a.lang===b.lang){selected=b;b.className='picked';b.setAttribute('aria-pressed',true);chime(490);return}
 if(a.dataset.id!==b.dataset.id){locked=true;chime(310,243);el('tip').textContent='Prueba otra pareja para «'+a.textContent+'».';a.className=b.className='wrong';setTimeout(()=>{a.className=b.className='';locked=false},380);return}
 for(const btn of [a,b]){btn.disabled=true;btn.className='won';setTimeout(()=>btn.className='done',600)}
 n++;bar();award();chime(...(n===5?[554,698,831,1109]:[659,880]));
 for(let j=0;j<8;j++){let dot=document.createElement('i');dot.style.setProperty('--x',Math.cos(j*.785)*20+'px');dot.style.setProperty('--y',Math.sin(j*.785)*20+'px');el('fill').append(dot);setTimeout(()=>dot.remove(),460)}
 if(n===5&&turn>=0){el('message').textContent='¡Bien hecho!';el('score').textContent='+25 XP';el('next').textContent=turn===3?'Abrir el cofre':'Ver progreso';foot.hidden=false;return}if(n===5){el('message').textContent=['¡Bien hecho!','¡Otra ronda lista!','¡Reto completo!'][level];el('score').textContent=(level+1)*5+' pares';el('next').textContent=level===2?'Volver a jugar':'Continuar →';foot.hidden=false;el('next').focus({preventScroll:true})}
}
el('next').onclick=async()=>{if(locked)return;locked=true;chime(580);if(motion){foot.animate([{transform:'none'},{transform:'translateY(110%)'}],{duration:140,fill:'forwards'});await section.animate([{transform:'none'},{transform:'translateX(-115%)'}],160).finished;foot.getAnimations().forEach(a=>a.cancel())}if(turn>=0){turn++;if(turn<4){level=turn;play()}else{locked=false}celebrate();return}level=(level+1)%3;play();if(motion)section.animate([{transform:'translateX(115%)'},{transform:'none'}],{duration:190,easing:'ease-out'});grid.firstChild.focus({preventScroll:true})}
play()
const tiers=['Bronce','Plata','Oro','Zafiro','Esmeralda','Rubí','Amatista','Diamante'];
const pal=['c4773e','859bb6','f7aa0c','1571e9','10ac7a','ee4268','9447ed','19bdda'];
const goals=[0,25,50,100,175,250,350,500];
let record={xp:0,history:[]},page='',index=0,seq=0;
try{
 const data=JSON.parse(localStorage.getItem('kelo.pares.v3'));
 if(data && Number.isSafeInteger(data.xp) && data.xp>=0 && Array.isArray(data.history)){
  record.xp=data.xp;
  record.history=data.history.filter(e=>e && Number.isInteger(e.tier)&&tiers[e.tier]&&typeof e.like==='boolean').slice(0,80);
  const wallet=data.wallet;
  if(wallet && [wallet.gems,wallet.boost].every(n=>Number.isSafeInteger(n)&&n>=0)
   && [wallet.recent,wallet.owned,wallet.done].every(a=>Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&i>=0&&i<5)))record.wallet=wallet;
 }
}catch{}
function save(){try{localStorage.setItem('kelo.pares.v3',JSON.stringify(record))}catch{}}
const rank=()=>goals.findLastIndex(x=>x<=record.xp);
function award(){
 const before=rank();record.xp+=5;w.gems+=w.boost>0?2:1;if(w.boost>0)w.boost--;
 function log(title){record.history.unshift({title,when:new Date().toLocaleDateString('es',{day:'numeric',month:'short'}),tier:rank(),like:false})}
 if(n===5)log('Completaste «'+(level===3?extra:rounds[level])[0]+'» · 25 XP');
 if(turn===3&&n===5)log('¡Cofre en pareja! 20 pares juntos');
 if(rank()>before){log('Subiste a '+tiers[rank()]);el('tip').textContent='¡División '+tiers[rank()]+'!';chime(784,988,1175)}
 record.history.length=Math.min(record.history.length,80);save()
}
function cup(k){
 const id='g'+seq++,color='#'+pal[k];
 return '<svg aria-hidden="true" viewBox="0 0 100 105"><defs><linearGradient id="'+id+'" x2=".82" y2="1"><stop stop-color="#fff"/><stop offset=".32" stop-color="'+color+'"/><stop offset=".68" stop-color="'+color+'"/><stop offset="1" stop-color="#28396e"/></linearGradient></defs><ellipse cx="50" cy="95" rx="32" ry="5" fill="#17335a" opacity=".1"/><g fill="url(#'+id+')"><path d="M46 56h8l3 20 14 6v5H29v-5l14-6Z"/><path fill="none" stroke="'+color+'" stroke-width="6" d="M25 24H9Q9 50 35 52M75 24h16Q91 50 65 52"/><rect x="23" y="83" width="54" height="10" rx="4"/><path d="M21 16H79Q78 58 50 68Q22 58 21 16"/><rect x="17" y="11" width="66" height="10" rx="5"/></g><path fill="#fff" opacity=".44" d="M27 23h8q0 24 10 35Q29 49 27 23"/><path fill="#fff8d5" d="M50 23l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z"/><path fill="#fff" d="M75 3l3 9 10 3-10 3-3 9-3-9-10-3 10-3Z"/></svg>'
}
const hub=el('hub'),main=document.querySelector('main');
function details(k){
 index=k;
 for(const [j,b] of [...el('shelf').children].entries()){b.classList.toggle('active',j===k);b.setAttribute('aria-pressed',j===k)}
 const goal=k>rank()?goals[k]:goals[rank()+1]||500;
 el('details').innerHTML=cup(k)+'<small>'+(k===rank()?'TU DIVISIÓN':k<rank()?'CONSEGUIDA':'POR DESBLOQUEAR')+'</small><h2>'+tiers[k]+'</h2><p>'+(record.xp>=500?'¡Conquistaste todas las copas!':'Te faltan '+(goal-record.xp)+' XP para llegar a '+tiers[goals.indexOf(goal)]+'.')+'</p><aside><div style="width:'+Math.min(100,record.xp*100/goal)+'%"></div></aside><b>'+record.xp+' / '+goal+' XP</b><button class="study">Practicar pares →</button>';
}
function view(which){
 if(locked)return;
 stopVoice();page=which;window.scrollTo(0,0);
 for(const b of el('dock').children){b.classList.toggle('active',b.id===page);b.setAttribute('aria-current',b.id===page?'page':'false')}
 main.hidden=which!=='train';hub.hidden=!main.hidden;
 if(hub.hidden){hub.replaceChildren();return}
 if(which==='shop')return store4();if(which==='tutor')return tutor();
 hub.innerHTML='<header>KELO ACADEMY <span>'+record.xp+' XP</span></header>';
 if(page==='league'){
 hub.innerHTML+='<h1>División '+tiers[rank()]+'</h1><p>Desliza las copas para explorar tu ruta.</p><div id="shelf">'+tiers.map((name,k)=>'<button class="'+(k>rank()?'locked':'')+'">'+cup(k)+name+'</button>').join('')+'</div><div id="details"></div>';
 const shelf=el('shelf');shelf.scrollLeft=92*rank();details(rank());
 [...shelf.children].forEach((b,k)=>b.onclick=()=>{shelf.scrollTo({left:92*k,behavior:motion?'smooth':'instant'})});
 shelf.onscroll=()=>{let k=Math.max(0,Math.min(7,Math.round(shelf.scrollLeft/92)));if(shelf.isConnected&&k!==index){details(k);chime(370+k*48)}}
 }else{
 hub.innerHTML+='<h1>Novedades</h1><p>Tu actividad en este navegador</p><div id="feed"><div class="welcome">'+cup(rank())+'<div>'+tiers[rank()]+' · '+record.xp+' XP<br>Gana 5 XP por cada par.</div></div>'+record.history.map((e,i)=>'<article>'+cup(e.tier)+'<div><small></small><h3></h3><button aria-label="Me gusta" aria-pressed="'+!!e.like+'">'+(e.like?'♥ 1':'♡')+'</button></div></article>').join('')+(record.history.length?'':'<h3>Tu primer logro te espera</h3><p>Completa una ronda de cinco pares para conseguir la copa de plata.</p>')+'<button class="study">Seguir practicando →</button></div>';
 el('feed').querySelectorAll('article').forEach((a,i)=>{const e=record.history[i],b=a.querySelector('button');a.querySelector('small').textContent=e.when;a.querySelector('h3').textContent=e.title;b.onclick=()=>{e.like=!e.like;b.setAttribute('aria-pressed',e.like);b.textContent=e.like?'♥ 1':'♡';save();if(e.like)chime(740,980)}})
 }
}
for(const b of el('dock').children)b.onclick=()=>view(b.id);
hub.onclick=e=>{if(e.target.closest('.study:not([data-go])'))view('train')};
const topics=[
['Gramática','Conecta dos ideas','conjunciones conectar unir oraciones and but because','Usa and para sumar información, but para introducir un contraste y because para explicar una razón.',
['I like this shirt, and it’s on sale.','Me gusta esta camisa y está en oferta.','and'],['The shoes are nice, but they’re expensive.','Los zapatos son bonitos, pero son caros.','but'],['I bought the jacket because it was warm.','Compré la chaqueta porque era abrigada.','because'],['We need milk and eggs.','Necesitamos leche y huevos.','and'],['I stayed home ___ I was sick.','because','but','Estar enfermo es la razón por la que me quedé en casa.']],
['Vocabulario','En el supermercado','comprar compras supermercado mercado tienda comida precio','Aisle es el pasillo de una tienda. Checkout es la caja donde pagas y receipt es el comprobante que recibes después.',
['Which aisle is the rice in?','¿En qué pasillo está el arroz?','aisle'],['Where is the checkout?','¿Dónde está la caja?','checkout'],['Can I have the receipt?','¿Me da el recibo?','receipt'],['The milk is in aisle five.','La leche está en el pasillo cinco.','aisle'],['Please keep your ___.','receipt','aisle','Después de pagar, lo que puedes guardar es el recibo.']],
['Verbos','Acciones con -ing','ing verbos presente continuo gerundio','Para describir lo que ocurre ahora, combina am, is o are con un verbo terminado en -ing. En make, la e final desaparece antes de añadir -ing.',
['I am working now.','Estoy trabajando ahora.','working'],['She is making coffee.','Ella está preparando café.','making'],['They are waiting outside.','Están esperando afuera.','waiting'],['We are learning English.','Estamos aprendiendo inglés.','learning'],['He is ___ dinner now.','making','make','Después de is usamos making para indicar que está preparando la cena ahora.']],
['Viajes','En el aeropuerto','viajes avion aeropuerto vuelo puerta embarque','Gate es la puerta de embarque. Boarding pass es la tarjeta que presentas para subir al avión. Flight es el vuelo.',
['Where is gate ten?','¿Dónde está la puerta diez?','gate'],['Here is my boarding pass.','Aquí está mi tarjeta de embarque.','boarding pass'],['My flight is delayed.','Mi vuelo está retrasado.','flight'],['The gate has changed.','La puerta de embarque ha cambiado.','gate'],['Please show your ___.','boarding pass','gate','Muestras la tarjeta de embarque para poder subir al avión.']],
['Trabajo','Atender a un cliente','trabajo atender cliente clientes servicio ayuda','Can I help you? ofrece ayuda. Are you looking for…? sirve para averiguar qué busca el cliente. Let me show you introduce una demostración.',
['How can I help you?','¿Cómo puedo ayudarle?','help'],['Are you looking for a gift?','¿Busca un regalo?','looking for'],['Let me show you.','Déjeme mostrarle.','show'],['Can I help you find a size?','¿Le ayudo a encontrar una talla?','help'],['Let me ___ you the new model.','show','showing','Después de let me va el verbo en su forma base.']]
];
record.wallet??={gems:0,owned:[],recent:[],done:[],boost:0};
const w=record.wallet;
function icon4(k){
 const d=['M6 4h36l6 13-24 28L0 17Z','M6 12h36v30H6z M4 12Q4 2 13 2h22q9 0 9 10','M26 1 5 28h15l-2 18 25-29H27Z','M3 6q10-4 21 3 10-7 21-3v33q-11-4-21 3-11-6-21-3Z'][k],id='paint'+seq++;
 return '<svg aria-hidden="true" viewBox="-2 -2 52 52"><defs><linearGradient id="'+id+'" x2=".45" y2="1"><stop stop-color="'+['#8cffff','#ffe279','#ffb2fa','#90beff'][k]+'"/><stop offset="1" stop-color="'+['#0672da','#ed7711','#833bdb','#215bd3'][k]+'"/></linearGradient></defs><path fill="url(#'+id+')" d="'+d+'"/><path fill="none" stroke="#fff" stroke-opacity=".72" stroke-width="2.3" d="'+['M1 17h46M12 5l12 37 12-37M13 16 24 5l11 11','M5 18h38M13 5v35M35 5v35M21 18h6v6h-6z','M24 8 13 24h9','M24 10v31M9 16l9 2M30 18l9-2'][k]+'"/></svg>'
}
const openTopic=i=>i<3||w.owned.includes(i);
function ring(){return '<button class="balance" data-go="shop" aria-label="Tienda de gemas">💎 '+w.gems+'</button>'}
function room(html){hub.innerHTML='<div class="room"><a class="back" href="../">‹ KELO Academy</a>'+html+'</div>';window.scrollTo(0,0)}
function store4(){
 const today=new Date().toDateString();
 room('<header>KELO · TIENDA '+ring()+'</header><div class="hero">'+icon4(1)+'<h2>Cofre diario</h2><p>Recoge 20 gemas para desbloquear lecciones.</p><button id="daily" '+(today===w.day?'disabled>Recogido por hoy':'>Abrir cofre · +20 💎')+'</button></div><h2>Mi inventario</h2><p>'+w.owned.length+(w.owned.length===1?' tema extra · ':' temas extra · ')+w.boost+' pares con doble gema</p><h2>Ofertas de práctica</h2>'+[3,4,5].map(i=>'<button class="row" data-buy="'+i+'">'+icon4(i===5?2:3)+'<span>'+(topics[i]?.[1]||'Doble gema')+'<small>'+(i===5?'Próximos 10 pares':'Lección con audio')+'</small></span><strong>'+(w.owned.includes(i)?'Abrir ›':i===5?'5 💎':'20 💎')+'</strong></button>').join('')+'<p class="hint">Cada par correcto te da una gema. Las gemas de Pares se guardan en tu navegador y no tienen valor monetario.</p><button class="study">Ganar gemas practicando →</button>');
 el('daily').onclick=()=>{if(w.day===today)return;w.day=today;w.gems+=20;save();store4();chime(523,659,784,1047);el('daily').textContent='¡20 gemas recibidas!';el('daily').style.animation='pop .6s'};
 hub.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{
 const i=+b.dataset.buy,cost=i===5?5:20;
 if(w.owned.includes(i)){view('tutor');lesson(i);return}
 const ok=w.gems>=cost;
 show('<h2 id="heading">'+(topics[i]?.[1]||'Doble gema')+'</h2><p>'+(ok?'Te quedarán '+(w.gems-cost)+' gemas.':'Te faltan '+(cost-w.gems)+' gemas. Gana más al resolver pares.')+'</p>',ok?'Canjear por '+cost+' gemas':'Practicar pares',()=>{resume();if(!ok){view('train');return}if(w.gems<cost||w.owned.includes(i))return;w.gems-=cost;if(i===5)w.boost+=10;else w.owned.push(i);save();chime(659,830,1047);store4();if(i!==5){view('tutor');lesson(i)}},'Cancelar',resume)
 })
}
function tutor(){
 room('<header>KELO · TUTOR '+ring()+'</header><div class="hero">'+icon4(3)+'<h2>¿Qué practicamos?</h2><p>Elige un tema y escucha cómo se usa en inglés.</p></div><h2>Tus lecciones</h2>'+topics.map((t,i)=>openTopic(i)?'<button class="topic" data-topic="'+i+'" style="--delay:'+i*50+'ms;--ink:'+['#145ac0','#008064','#8643be','#b75b0c','#075895'][i]+'">'+icon4([3,0,2,3,0][i])+'<span><small>'+t[0]+'</small>'+t[1]+'</span>'+(w.done.includes(i)?'✓':'›')+'</button>':'').join('')+'<form id="query"><input required aria-label="Buscar tema" placeholder="Busca un tema o una palabra"><button class="ask">Buscar</button></form><p class="hint" role="status" id="result"></p>'+(w.recent.length?'<h2>Recientes</h2>'+w.recent.map(i=>'<button class="row" data-topic="'+i+'">'+topics[i][1]+' →</button>').join(''):'')+'<button data-go="shop" class="study">Ver tienda de gemas</button>');
 el('query').onsubmit=e=>{e.preventDefault();const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const q=clean(e.target[0].value).match(/[a-z]+/g)||[];const i=topics.findIndex(t=>q.some(x=>x.length>2&&clean(t.slice(0,3).join(' ')).split(/[^a-z]+/).includes(x)));if(i<0)el('result').textContent='Prueba con «compras», «verbos» o «conectar». El tutor busca entre cinco lecciones preparadas.';else if(openTopic(i))lesson(i);else el('result').textContent='Puedes desbloquear «'+topics[i][1]+'» en la tienda.'}
 hub.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>lesson(+b.dataset.topic))
}
function stopVoice(){window.speechSynthesis?.cancel()}
function lesson(i){
 stopVoice();const t=topics[i];w.recent=[i,...w.recent.filter(j=>j!==i)];save();
 room('<header><button data-go="tutor">‹ Temas</button> TUTOR '+ring()+'</header><div class="bubble">'+t[1]+'</div><div class="lesson">'+t[3]+'</div><button style="margin:12px 0" data-say="3">▷ Escuchar explicación</button><div id="lines"></div><div id="voice" role="status"></div><div class="actions"><button class="ask" id="practice">Practicar'+(w.done.includes(i)?'':' · +5 💎')+'</button><button id="more">Otro ejemplo</button></div><div id="quiz"></div>');
 function example(j){const [en,es,key]=t[j];el('lines').insertAdjacentHTML('beforeend','<div class="example" style="--delay:'+(j===7?0:(j-4)*110)+'ms"><button aria-label="Escuchar ejemplo" data-say="'+j+'"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="M3 9h4l5-4v14l-5-4H3Z M16 9q3 3 0 6M19 6q6 6 0 12"/></svg></button><div><span lang="en">'+en.replace(key,'<mark>'+key+'</mark>')+'</span><small>'+es+'</small></div></div>')}
 ;[4,5,6].forEach(example);
 hub.querySelector('.room').onclick=e=>{
 const b=e.target.closest('[data-say]');if(!b)return;
 const status=el('voice');if(!window.speechSynthesis){status.textContent='La voz no está disponible en este navegador.';return}
 stopVoice();const j=+b.dataset.say,u=new SpeechSynthesisUtterance(j===3?t[3]:t[j][0]);u.lang=j===3?'es-ES':'en-US';u.rate=.9;
 b.classList.add('talking');status.textContent='';u.onend=()=>b.classList.remove('talking');u.onerror=ev=>{u.onend();if(!['interrupted','canceled'].includes(ev.error))status.textContent='No se pudo reproducir esta voz.'};speechSynthesis.speak(u)
 };
 el('more').onclick=()=>{example(7);el('more').remove();el('lines').lastChild.scrollIntoView({block:'nearest'})};
 el('practice').onclick=()=>{
 const q=el('quiz'),[ask,answer,other,why]=t[8];el('practice').disabled=true;
 q.innerHTML='<h2 lang="en">'+ask+'</h2><div class="actions">'+(Math.random()<.5?[answer,other]:[other,answer]).map(a=>'<button>'+a+'</button>').join('')+'</div><p role="status"></p>';
 q.querySelectorAll('button').forEach(b=>b.onclick=()=>{
 const ok=b.textContent===answer;b.className=ok?'right':'bad';b.disabled=true;
 if(!ok){chime(290,220);q.querySelector('p').textContent=why+' Inténtalo otra vez.';return}
 const fresh=!w.done.includes(i);if(fresh){w.done.push(i);w.gems+=5;save();hub.querySelector('.balance').textContent='💎 '+w.gems}
 q.querySelectorAll('button').forEach(btn=>btn.disabled=true);chime(620,780,970);
 q.querySelector('h2').textContent=ask.replace('___',answer);q.querySelector('p').className='reward';q.querySelector('p').textContent='¡Correcto! '+why+(fresh?' +5 gemas.':'');q.insertAdjacentHTML('beforeend','<button class="study" data-go="tutor">Seguir con otro tema</button>');q.scrollIntoView({block:'nearest'})
 });q.scrollIntoView({block:'nearest'})
 }
}
hub.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)view(b.dataset.go)});
view('tutor');
