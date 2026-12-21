// La guía de pronunciación viene del curso. Las fichas son de ortografía.
function wrLesson(w){
  const beats=w[1].split('-').map(b=>'<span class="'+(/[A-ZÁÉÍÓÚ]/.test(b)?'stress':'')+'">'+esc(b)+'</span>').join('');
  return '<section class="wr-lab"><header><div><small>'+ (S.done.includes(w[0])?'REPASO':'PALABRA NUEVA')+
    '</small><h1>'+esc(w[0])+'</h1><div class="wr-beats">'+beats+'</div></div><img alt="" src="assets/img/kelffren-saluda-hero.webp"></header>'+
    '<div class="wr-audio"><button id="hear">▶︎ Escuchar</button><button id="hearSlow">×½ Lento</button></div>'+
    '<button class="wr-line" id="meanTap"><small>SIGNIFICA</small><strong>'+esc(w[2])+'</strong></button>'+
    '<button class="wr-line" id="example"><small>EN UNA FRASE</small><strong>'+esc(w[4])+'</strong><span>'+esc(w[5])+'</span><span>'+esc(w[6])+'</span></button></section>';
}
function wrTeach(w){
  const lab=app.querySelector('.wr-lab');
  let autoplay=setTimeout(()=>{if(lab.isConnected)speakWord(w,false)},250);
  const actions={hear:()=>speakWord(w,false),hearSlow:()=>speakWord(w,true),meanTap:()=>speakMeaning(w),example:()=>speakPhrase(w)};
  for(const [id,play] of Object.entries(actions)){
    lab.querySelector('#'+id).onclick=()=>{
      clearTimeout(autoplay);
      play();
      lab.querySelectorAll('.heard').forEach(el=>el.classList.remove('heard'));
      lab.querySelector('#'+id).classList.add('heard');
    };
  }
}
// Las frases con una flexión diferente se practican por significado.
function wrPrompt(w){
  const token=new RegExp("\\b"+w[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+"\\b","gi");
  const blank=w[4].replace(token,'_____');
  return blank===w[4]?'¿Cómo dices «'+w[2]+'» en inglés?':blank;
}
function wrPieces(word,final){
  const size=final?1:Math.ceil(word.length/4);
  const parts=[];
  for(let i=0;i<word.length;i+=size)parts.push(word.slice(i,i+size));
  return parts;
}
function wrForge(w,final){
  const parts=wrPieces(w[0],final);
  let step=0;
  roundShell(kfPick('pregunta'),final?'Último golpe · De memoria':'Taller de palabras',
    final?'Escribe la palabra sin verla':'Elige la pieza que sigue',
    '<section class="wr-forge"><div class="kicker">'+(final?'JEFE FINAL · 3 / 3':'CONSTRUYE')+'</div>'+
    '<h2>'+esc(w[2])+'</h2><button id="hear">▶︎ Escuchar</button>'+
    '<div class="wr-slots" aria-live="polite"></div><div class="wr-pad"></div></section>');
  const area=app.querySelector('.wr-forge');
  area.querySelector('#hear').onclick=()=>speakWord(w,!final);
  const slots=area.querySelector('.wr-slots'),pad=area.querySelector('.wr-pad');
  function draw(){
    slots.innerHTML=parts.map((p,i)=>'<span class="'+(i<step?'put':i===step?'current':'')+'">'+(i<step?esc(p):'·')+'</span>').join('');
    if(step===parts.length){pad.replaceChildren();return}
    const target=parts[step];
    const pool=shuffle([...new Set(parts)]).concat(shuffle(Array.from('etaoinshrdlucmpbfygwvkjxzq')).map(c=>c+target.slice(1)));
    const choices=shuffle([...new Set([target,...pool])].slice(0,3));
    pad.replaceChildren();
    choices.forEach(label=>{
      const btn=document.createElement('button');
      btn.textContent=label;
      btn.onclick=e=>{
        if(locked||!btn.isConnected)return;
        const ok=label===target;
        if(ok){step++;draw();if(step<parts.length){sfxPop();if(!e.detail)pad.querySelector('button').focus({preventScroll:true});return}}
        else{
          btn.classList.add('miss');
          pad.querySelectorAll('button').forEach(b=>{b.disabled=true;if(b.textContent===target)b.classList.add('hit')});
        }
        clearInterval(timer);locked=true;
        if(final){
          if(!ok)document.getElementById('fb').textContent='Se escribe '+w[0]+'. Inténtalo de nuevo.';
          bossHit(ok,w,e.clientX,e.clientY);
        }else answer(ok,'<b>'+esc(w[0])+'</b> · '+esc(w[2]),e.clientX,e.clientY);
      };
      pad.append(btn);
    });
  }
  draw();
  if(!final)speakWord(w,true);
  const fail=()=>{
    if(locked)return;
    if(!final)return timeout(w);
    locked=true;bossHit(false,w,0,0,true);
  };
  startPaceTimer('order',fail);
}
function wrDue(){
  return W.filter(w=>S.done.includes(w[0])&&S.reviews[w[0]]?.due<=Date.now())
    .sort((a,b)=>S.reviews[a[0]].due-S.reviews[b[0]].due);
}
function wrSchedule(w){
  const old=S.reviews[w[0]];
  if(old?.due>Date.now())return;
  const level=ses?.bad?0:Math.min(2,(Number(old?.level)||0)+(old?1:0));
  const due=new Date();
  due.setDate(due.getDate()+[1,3,7][level]);
  S.reviews[w[0]]={level,due:due.getTime()};
}
function wrReviewButton(){
  const due=wrDue();
  if(!due.length)return;
  const btn=document.createElement('button');
  btn.className='wr-review';
  btn.textContent='Repasar · '+due.length+' pendiente'+(due.length===1?'':'s')+' →';
  btn.onclick=()=>{sfxPop();startSession(due[0])};
  app.querySelector('.p1-nav').before(btn);
}
