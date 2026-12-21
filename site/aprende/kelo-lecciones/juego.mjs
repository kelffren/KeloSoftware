import {lessons} from './catalogo.mjs?v=4';
import samples from './madera.mjs';
import {createSounds} from '../../lingo/sounds.mjs';
import {svgIcon} from '../../shared/kelo-assets/src/icons.js';

const host=document.getElementById('kelo-game');
const index=lessons.findIndex(l=>l.slug===host.dataset.lesson);
const mixed=index<0&&new URLSearchParams(location.search).get('modo')==='mezcla';
const deck=lessons.flatMap(l=>l.lines.map((line,i)=>({lesson:l,line,i})));
const lesson=mixed?{title:'Reto mixto',slug:'mezcla',lines:deck.map(item=>item.line)}:lessons[index];
const mixUrl='../kelo-lecciones/?modo=mezcla';
const hub='../kelo-lecciones/';
const url=l=>l.slug==='mezcla'?mixUrl:'../'+l.slug+'/';
const asset=path=>new URL(path,import.meta.url).href;
const key='kelo-lecciones-v1';
// Ruta actual de Kelo Lecciones: fundamentos de nivel A1 (Cambridge pide 90-100 h guiadas acumuladas para A1).
const cambridge={level:'A1',range:'90–100'};
let state={}, temporary=false;
try {state=JSON.parse(localStorage.getItem(key))||{}} catch {}
if(typeof state!=='object'||Array.isArray(state))state={};
function save(){
  try{localStorage.setItem(key,JSON.stringify(state))}catch{temporary=true}
}
// Si el primer toque abre la guía, evita iniciar descargas en la página saliente.
let pack;
function effect(name,n){
  if(state.muted)return;
  if(!pack){
    pack=createSounds(window,{
      muted:()=>state.muted,volume:()=>.64,
      fetchImpl:async src=>{
        const sample=samples[new URL(src).pathname.split('/').pop()];
        if(!sample)return new Response(null,{status:404});
        return new Response(Uint8Array.from(atob(sample),char=>char.charCodeAt(0)));
      }
    });
    pack.unlockAudio();
  }
  pack[name](n);
}
const audio=new Audio();
const coach=new Audio();
coach.preload='none';
const icon=(name,size=20)=>svgIcon(name,{size});
function el(tag,cls='',...children){
  const node=document.createElement(tag);
  node.className=cls;
  node.append(...children);
  return node;
}
function button(cls,label,action,...children){
  const b=el('button',cls,...(children.length?children:[label]));
  b.type='button';
  b.setAttribute('aria-label',label);
  b.onclick=action;
  return b;
}
function link(href,cls,...children){
  const a=el('a',cls,...children);a.href=href;
  a.onclick=()=>pack?.select();
  return a;
}
function shuffle(list){
  const copy=[...list];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
const app=el('main');
const dialog=el('dialog');
const active=new URLSearchParams(location.search);
const guide=document.getElementById('kl-return');
if(guide&&(active.has('guia')||location.hash)){
  guide.hidden=false;
  guide.style.cssText='display:block;text-align:center;background:#153962;color:#ffffff;padding:14px;position:relative;z-index:2';
}else{
  // El artículo oficial sigue disponible si no carga el juego.
  const sheet=el('link');
  sheet.rel='stylesheet';sheet.href=asset('estilo.css?v=9');
  const shadow=host.attachShadow({mode:'open'});
  const ready=new Promise((resolve,reject)=>{sheet.onload=resolve;sheet.onerror=reject});
  shadow.append(sheet,app,dialog);
  await ready;
  if(guide)document.querySelector('head style').disabled=true;
  for(const node of document.body.children)if(node!==host)node.hidden=true;
  document.documentElement.style.background='#faf6ef';
  document.body.style.cssText='margin:0;background:#faf6ef;color:#172f54';
  window.addEventListener('pagehide',stop);
  start();
}

function stop(){
  coach.pause();
  audio.pause();
  audio.onended=audio.onerror=null;
  pack?.stop();
}
function progress(l){
  const saved=state[l.slug];
  return saved&&typeof saved==='object'?saved:{};
}
function openPanel(title,...items){
  effect('modalOpen');
  dialog.replaceChildren(el('div','row',el('h2','',title),button('round','Cerrar',()=>dialog.close(),icon('t-x'))),...items);
  dialog.showModal();
  dialog.onclose=()=>effect('modalClose');
}
function nextClass(){
  stop();
  if(dialog.open)dialog.close();
  openPanel('Siguiente clase',
    el('p','','Terminaste esta lección y ya sumaste minutos a tu A1. La siguiente clase se abre por una de estas dos puertas:'),
    el('h3','','Puerta 1 · Suscripción'),
    el('p','','Sigue al instante con todas las lecciones, sin buscar códigos. La suscripción en línea está en camino: todavía no hay ningún pago activo.'),
    link('../../academy/trailer/?desde=lecciones#oferta','primary','Quiero que me avisen',icon('t-chevronRight')),
    link('https://ig.me/m/keloacademy','text','Pedirla por Instagram · @keloacademy'),
    el('h3','','Puerta 2 · Gratis'),
    el('p','','El código de la siguiente clase está escondido en un video nuestro de YouTube. Encuéntralo, coméntalo en el video y pide tu clase por DM.'),
    link('https://www.youtube.com/@keloenglish','secondary','Buscar el código en YouTube',icon('play')),
    el('small','fine','La clase gratis solo te cuesta tiempo de vista, un comentario y un DM.'));
}
function subscribe(title){
  stop();
  if(dialog.open)dialog.close();
  openPanel('Sigue con KELO Academy',
    el('div','prize'),el('h3','','Siguiente · '+title),
    el('p','','Suscríbete para continuar con las lecciones. Puedes repetir tu práctica gratis.'),
    link('../../academy/trailer/?desde=lecciones#oferta','primary','Ver suscripción',icon('t-chevronRight')),
    link('https://ig.me/m/keloacademy','secondary','Solicitar por Instagram'),
    el('small','fine','El pago en línea aún no está activo. Puedes pedir tu suscripción a @keloacademy.'));
}
function routeLink(l,cls,...content){
  if(l===lesson||progress(l).complete||(!lesson&&!lessons.some(item=>progress(item).complete)))return link(url(l),cls,...content);
  return button(cls,'Suscripción · '+l.title,()=>subscribe(l.title),...content);
}
function routes(){
  return lessons.map((l,i)=>{
    const p=progress(l);
    const badge=p.complete?icon('circle-check',25):icon('t-chevronRight');
    return routeLink(l,'route',el('span','number',String(i+1).padStart(2,'0')),
      el('span','grow',el('b','',l.title),el('small','',l.topic+(p.complete?' · Completada':p.step?' · '+p.step+'/6':''))),badge);
  });
}
function header(){
  const mute=button('round','Efectos de sonido',()=>{
    state.muted=!state.muted;save();
    if(state.muted)pack?.stop();else effect('release');
    paint();
  },icon('volume-2'));
  function paint(){
    mute.classList.toggle('muted',!!state.muted);
    mute.setAttribute('aria-pressed',String(!state.muted));
  }
  paint();
  const logo=el('div','logo','KELO',el('small','','LECCIONES'));
  return el('header','row',button('round','Ver lecciones',()=>openPanel('Kelo Lecciones',...routes()),icon('t-menu')),logo,mute);
}
function share(){
  const href=new URL(url(lesson),location.href).href;
  const data={url:href,title:'Kelo Lecciones · '+lesson.title};
  effect('press');
  if(navigator.share){
    navigator.share(data).catch(e=>{if(e.name!=='AbortError')copy()});
  }else copy();
  async function copy(){
    try{await navigator.clipboard.writeText(href);openPanel('Enlace copiado',el('p','',lesson.title))}
    catch{
      const input=el('input');input.readOnly=true;input.value=href;
      openPanel('Copia este enlace',input);input.select();
    }
  }
}
function footer(current=lesson){
  const tool=(label,name,fn)=>button('tool',label,fn,icon(name,21),label);
  const nav=el('nav','',
    tool('Lecciones','book-open',()=>openPanel('Tu ruta',...routes())),
    tool('Reglas','circle-help',()=>openPanel('Reglas',...(mixed?lessons:[current]).map(l=>el('p','',el('b','',l.title+' · '),l.tip)))),
    tool('Compartir','share-2',share));
  if(guide)nav.append(link('?guia=1','tool',icon('file-text',21),'Guía'));
  else if(!mixed)nav.append(tool('Mezcla','bolt',()=>subscribe('Reto mixto')));
  else nav.append(link(hub,'tool',icon('compass',21),'Mi ruta'));
  return nav;
}
function start(){
  if(!lesson){
    const next=lessons.find(l=>progress(l).step&&!progress(l).complete)||lessons.find(l=>!progress(l).complete)||lessons[0];
    const done=lessons.filter(l=>progress(l).complete).length;
    app.append(header(),el('section','cover',el('small','label','INGLÉS COTIDIANO'),el('h1','','Tu ruta'),el('p','',done+' de '+lessons.length+' lecciones')),
      routeLink(next,'primary',done===lessons.length?'Volver a jugar':'Continuar · '+next.title,icon('t-chevronRight')),...routes(),button('secondary','Reto mixto',()=>subscribe('Reto mixto'),icon('bolt'),'Reto mixto · 6 preguntas'));
    return;
  }
  const p=progress(lesson);
  state[lesson.slug]=p;
  const {lines}=lesson;
  const valid=i=>Number.isInteger(i)&&i>=0&&i<lines.length;
  const ids=lines.map((_,i)=>i);
  const fresh=()=>mixed?shuffle(ids).slice(0,6):[0,1,2,3,4,shuffle(ids.slice(5))[0]];
  if(!Array.isArray(p.queue)||!p.queue.length||!p.queue.every(valid)||!Number.isInteger(p.step)||p.step<0||p.step>=p.queue.length){
    p.queue=fresh();p.step=0;p.errors=[];p.review=false;
  }
  p.errors=Array.isArray(p.errors)?p.errors.filter(i=>p.queue.includes(i)):[];
  let speed=1;
  // Tiempo activo en esta lección (solo cuenta con la página visible): alimenta la barra Cambridge.
  if(!Number.isFinite(p.activeSec)||p.activeSec<0)p.activeSec=0;
  let tick=null,pendingSec=0;
  function paintClock(){
    const mins=String(Math.floor((p.activeSec||0)/60));
    for(const node of app.querySelectorAll('.cb-mins'))node.textContent=mins;
  }
  function startClock(){
    if(tick)return;
    tick=setInterval(()=>{
      if(document.visibilityState!=='visible')return;
      pendingSec++;
      if(pendingSec>=5){p.activeSec+=pendingSec;pendingSec=0;save();paintClock()}
    },1000);
  }
  function stopClock(){
    if(tick){clearInterval(tick);tick=null}
    if(pendingSec){p.activeSec+=pendingSec;pendingSec=0;save()}
  }
  function cambridgeBar(solvedNow){
    const total=p.queue?p.queue.length:6;
    const done=p.complete?total:Math.min(total,(p.step||0)+(solvedNow?1:0));
    const fill=el('i');fill.style.width=Math.round(done/total*100)+'%';
    return el('section','cambridge',
      el('div','cb-top',el('span','cb-label',cambridge.level+' · Tiempo para ser '+cambridge.level+' según Cambridge'),el('span','cb-hours',cambridge.range+' horas')),
      el('div','cb-track',fill),
      el('p','cb-text','Esta lección suma minutos a tu '+cambridge.level+'. Progreso de esta lección: ',el('b','',done+' de '+total),' · Llevas ',el('b','',el('span','cb-mins',String(Math.floor((p.activeSec||0)/60))),' min'),' activo aquí'+(p.complete?' · ¡Lección completada!':'')));
  }
  function goGame(){
    effect('tap');
    app.querySelector('.card')?.scrollIntoView({behavior:'smooth',block:'start'});
  }
  // Explicación interactiva de la plantilla (orden del fundador 2026-12-19):
  // va ARRIBA, antes del ejercicio. El alumno toca y decide cada pocos
  // segundos; equivocarse aquí NO suma errores a la lección (primera pasada
  // sin castigo). El avance vive en exState para sobrevivir a los repintados
  // de cada reto. Solo se pinta si la lección trae datos `explain`.
  const exState={step:0,choice:null};
  function explainSection(){
    const data=lesson.explain;
    const box=el('section','explica');
    box.append(el('small','ex-label','Explicación · primero entiende esto'));
    const rule=(word,cls,text,examples)=>{
      const block=el('div','ex-rule');
      block.append(el('span','ex-word '+cls,word),el('p','ex-text',text));
      const chips=el('div','ex-chips');
      for(const ex of examples)chips.append(el('span','ex-chip',ex));
      block.append(chips);
      return block;
    };
    box.append(rule('ON','on',data.onText,data.onExamples),rule('IN','in',data.inText,data.inExamples));
    const taps=data.taps;
    const play=el('div','ex-play');
    box.append(play);
    function paint(){
      play.replaceChildren();
      if(exState.step>=taps.length){
        play.append(el('p','ex-done','Ya lo tienes: ON encima, IN dentro. Ahora mira el video y a jugar.'));
        return;
      }
      const [phrase,answer,why]=taps[exState.step];
      const chosen=exState.choice;
      play.append(el('div','row',el('b','ex-ask','Toca y prueba: ¿IN o ON?'),el('span','count',(exState.step+1)+' de '+taps.length)));
      const blank=el('span','blank'+(chosen?' filled':''),chosen?answer.toUpperCase():'?');
      const sentence=el('p','ex-sentence',blank,' '+phrase);
      sentence.lang='en';
      play.append(sentence);
      const opts=el('div','ex-opts');
      for(const word of ['in','on']){
        const b=button('ex-opt',word.toUpperCase(),()=>{
          if(exState.choice)return;
          exState.choice=word;
          effect(word===answer?'correct':'pop');
          paint();
        });
        b.textContent=word.toUpperCase();
        if(chosen){
          b.disabled=true;
          if(word===answer)b.classList.add('right');
          else if(word===chosen)b.classList.add('wrong');
        }
        opts.append(b);
      }
      play.append(opts);
      if(chosen){
        const ok=chosen===answer;
        const fb=el('div','feedback '+(ok?'good':'retry'));
        fb.setAttribute('role','status');
        fb.textContent=(ok?'¡Eso es! ':'Era '+answer.toUpperCase()+'. Sin castigo: así se aprende. ')+why;
        play.append(fb);
        play.append(button('primary ex-next',exState.step===taps.length-1?'Terminar explicación':'Siguiente',()=>{
          exState.step++;exState.choice=null;effect('tap');paint();
        },exState.step===taps.length-1?'Terminar explicación':'Siguiente',icon('t-chevronRight')));
      }
    }
    paint();
    return box;
  }
  function lessonVideo(){
    const frame=el('iframe','vl-frame');
    frame.src='https://www.youtube-nocookie.com/embed/WpLOQ_1VaKk';
    frame.title='Video de la lección · IN vs ON: la prueba de 1 segundo que nunca falla (KELO Academy)';
    frame.loading='lazy';
    frame.setAttribute('allow','accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share');
    frame.setAttribute('allowfullscreen','');
    // Aviso pegado al video: que se entienda que abajo está el juego (orden del fundador 2026-12-19).
    const note=button('vl-game-note','Ir al juego de esta lección',goGame,
      el('span','vl-game-txt',
        el('b','','Abajo tienes el JUEGO de esta lección'),
        el('small','','6 retos · completa y suma a tu A1')),
      el('span','vl-arrow','↓'));
    return el('section','video-leccion',
      el('small','vl-label','Video de la lección'),
      el('div','vl-box',el('div','vl-wrap',frame)),
      note);
  }
  // Botón flotante «Ir al juego»: vive en el shadow (fuera de `app`, que se
  // repinta en cada reto). Visible mientras el juego no está en pantalla;
  // se oculta cuando el juego se ve o la lección ya está completada.
  const fab=button('go-game','Ir al juego',goGame,'Jugar ahora',el('span','go-arrow','↓'));
  fab.classList.add('oculto');
  host.shadowRoot.append(fab);
  let cardSeen=false;
  const watcher=new IntersectionObserver(entries=>{
    cardSeen=entries.some(e=>e.isIntersecting);
    paintFab();
  },{threshold:.5});
  function paintFab(){
    fab.classList.toggle('oculto',cardSeen||!!p.complete||!app.querySelector('.card'));
  }
  function watchCard(){
    watcher.disconnect();
    cardSeen=false;
    const cardEl=app.querySelector('.card');
    if(cardEl)watcher.observe(cardEl);
    paintFab();
  }
  function begin(queue,review=false){
    Object.assign(p,{queue,step:0,errors:[],review});
    save();render();
  }
  function finish(){
    stop();stopClock();effect('finish');
    const next=lessons[(index+1)%lessons.length];
    const last=mixed||index===lessons.length-1;
    const mistakes=p.errors.filter(valid);
    p.complete=true;
    delete p.queue;
    delete p.step;
    save();
    const result=el('section','result',el('div','prize'),el('small','label',lesson.title),
      el('h1','',p.review?'¡Repaso completo!':'¡Lección completa!'),
      el('p','', (mistakes.length?'Has corregido '+mistakes.length+(mistakes.length===1?' reto':' retos')+'.':'¡Todo a la primera!')+' '+lessons.filter(l=>progress(l).complete).length+' de '+lessons.length+' lecciones.'),
      cambridgeBar(false),
      button('primary','Siguiente clase',()=>nextClass(),'Siguiente clase',icon('t-chevronRight')));
    if(mistakes.length)result.append(button('secondary','Repasar mis errores',()=>begin(mistakes,true)));
    result.append(button('secondary','Volver a jugar',()=>begin(fresh())),link(hub,'text','Ver mi ruta'),link('https://www.youtube.com/@keloenglish','text','Sigue sumando horas en YouTube · @keloenglish'));
    app.replaceChildren(header(),result,footer());watchCard();startClock();window.scrollTo(0,0);
  }
  function render(){
    stop();stopClock();
    const n=p.queue[p.step];
    const current=mixed?deck[n].lesson:lesson;
    const lineIndex=mixed?deck[n].i:n;
    const {options}=current;
    const [en,es,answer,why]=lines[n];
    const kind=p.review||mixed?'gap':(['gap','listen','order','chat','gap','gap'][p.step]||'gap');
    const label={gap:'¿Qué pieza falta?',listen:'¿Qué escuchaste?',order:'Ordena las palabras',chat:'Tu turno'}[kind];
    const counter=el('span','count',(p.step+1)+' de '+p.queue.length);
    const bars=el('div','bars',...p.queue.map((_,i)=>el('i',i<=p.step?'lit':'')));
    const card=el('section','card '+kind);
    const scene=el('div','scene');
    const banner=el('div','banner',el('small','','PRÁCTICA · '+counter.textContent),el('h2','',label));
    const intro=button('intro','Escuchar explicación de Kelffren',()=>{
      if(!coach.paused){coach.pause();return}
      audio.pause();resetPlay();
      coach.src=asset('audio/'+current.slug+'-intro.mp3');
      coach.play().catch(e=>{if(e.name!=='AbortError')note.textContent='Lee la explicación de Kelffren arriba.'});
    },icon('volume-2'),el('span','',el('b','','Kelffren'),current.intro));
    coach.onplaying=()=>intro.classList.add('talking');
    coach.onpause=coach.onended=()=>intro.classList.remove('talking');
    const toggle=button('listen','Escuchar',play,icon('play'),el('strong','','Escuchar'));
    const rate=button('rate','Cambiar velocidad',()=>{
      speed=speed===1 ? .72 : 1;rate.textContent=speed===1?'1×':'0,72×';
      audio.playbackRate=speed;
      if(audio.paused)play();
    },speed===1?'1×':'0,72×');
    const wave=el('span','speed','Velocidad');
    const media=el('div','media',toggle,wave,rate);
    scene.append(media);
    const note=el('small','note');note.setAttribute('role','status');
    audio.src=asset('audio/'+current.slug+'-'+lineIndex+'.mp3');
    audio.playbackRate=speed;
    function resetPlay(){
      scene.classList.remove('playing');toggle.lastChild.textContent='Escuchar';
      toggle.setAttribute('aria-label','Escuchar');
    }
    function failed(){resetPlay();note.textContent='Audio no disponible. Lee la frase: '+en}
    function play(){
      coach.pause();
      if(!audio.paused){audio.pause();resetPlay();return}
      note.textContent='';audio.currentTime=0;audio.playbackRate=speed;
      scene.classList.add('playing');toggle.lastChild.textContent='Pausar';toggle.setAttribute('aria-label','Pausar');
      audio.play().catch(e=>{if(e.name!=='AbortError')failed()});
    }
    audio.onended=resetPlay;audio.onerror=failed;
    const prompt=el('div','prompt');
    const bank=el('div','bank');
    const fb=el('div','feedback');fb.setAttribute('role','status');
    const actions=el('div','actions');
    let solved=false;
    function check(ok,b){
      if(solved)return;
      if(!ok){
        if(!p.errors.includes(n))p.errors.push(n);
        save();effect('wrong');
        if(b){b.disabled=true;b.classList.add('wrong')}
        fb.className='feedback retry';fb.textContent=kind==='order'?'Revisa la ficha marcada. Tócala para devolverla.':why;
        return;
      }
      solved=true;
      const barNow=app.querySelector('.cambridge');
      if(barNow)barNow.replaceWith(cambridgeBar(true));
      effect('correct',Math.min(p.step,4));
      const full=el('h2');
      full.lang='en';
      en.split(' ').forEach((word,i)=>{
        if(i)full.append(' ');
        full.append(word.toLowerCase()===answer?el('mark','',word):word);
      });
      prompt.replaceChildren(el('p','',es),full);
      if(b){
        b.classList.add('right');
        for(const item of bank.querySelectorAll('button'))item.disabled=true;
        bank.querySelector('.clue')?.remove();
      }else bank.replaceChildren();
      fb.className='feedback good';
      fb.replaceChildren(icon('circle-check',23),el('span','',el('b','','¡Muy bien! '),why));
      actions.append(button('primary','Continuar',()=>{
        if(++p.step>=p.queue.length)finish();
        else{save();render();effect('tap')}
      },'Continuar',icon('t-chevronRight')));
      actions.firstChild.focus({preventScroll:true});
      actions.scrollIntoView({block:'nearest'});
    }
    if(kind==='gap'){
      const words=en.split(' ');
      const at=words.findIndex(w=>w.toLowerCase()===answer);
      const sentence=el('h2','',words.slice(0,at).join(' ')+' ',el('span','blank','?'),' '+words.slice(at+1).join(' '));
      sentence.lang='en';
      prompt.append(el('p','',es),sentence);
      for(const word of options){
        const b=button('choice',word.toUpperCase(),()=>check(word===answer,b));
        bank.append(b);
      }
    }else if(kind==='order'){
      const target=en.split(' '), picked=[];
      const tray=el('div','tray');tray.setAttribute('aria-live','polite');
      prompt.append(el('p','',es),tray);
      const order=shuffle(target);
      if(order.join(' ')===en)order.push(order.shift());
      const tiles=order.map((word,i)=>button('tile',word,()=>{
        picked.push(i);
        paint();
        if(picked.length<target.length)effect('tokenPlace');
      }));
      bank.append(...tiles);
      function paint(){
        fb.replaceChildren();tray.replaceChildren();
        if(!picked.length)tray.append('Toca las fichas en orden');
        tiles.forEach((t,i)=>t.disabled=picked.includes(i));
        picked.forEach((i,pos)=>tray.append(button('tile','Quitar '+order[i],()=>{picked.splice(pos,1);effect('tokenRemove');paint()},order[i])));
        if(picked.length===target.length){
          const first=picked.findIndex((i,j)=>order[i]!==target[j]);
          if(first>=0)tray.children[first].classList.add('wrong');
          check(first===-1);
        }
      }
      paint();
    }else{
      const listening=kind==='listen';
      prompt.append(el('p','',listening?'Toca «Escuchar» y elige la traducción.':lesson.chat));
      bank.classList.add('list');
      const choices=shuffle([n,...shuffle(lines.map((_,i)=>i).filter(i=>i!==n)).slice(0,2)]);
      for(const i of choices){
        const text=lines[i][listening?1:0];
        const b=button('choice',text,()=>check(n===i,b));
        bank.append(b);
      }
    }
    const clue=button('clue','Mostrar pista',()=>{
      effect('pop');
      clue.replaceWith(el('p','clue',icon('circle-help'),current.tip));
    },icon('circle-help',18),'Mostrar pista');
    if(kind==='gap')bank.append(clue);
    card.append(banner,prompt,scene,note,bank,fb,actions);
    app.replaceChildren(header(),el('div','row',el('h1','',lesson.title),counter),...(lesson.slug==='in-vs-on-en-ingles'?[lessonVideo()]:[]),bars,cambridgeBar(false),intro,...(!mixed&&lesson.explain?[explainSection()]:[]),card,footer(current));
    if(temporary)app.append(el('small','note','No se pudo guardar en este navegador.'));
    watchCard();startClock();window.scrollTo(0,0);
  }
  render();
}
