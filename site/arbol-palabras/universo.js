// Vista lejana del árbol. Cada estrella conserva la referencia al nodo de práctica.
window.universo = (() => {
  const dialog = document.createElement('dialog');
  dialog.id = 'universo';
  dialog.setAttribute('aria-labelledby','u-titulo');
  dialog.innerHTML = `<header><button id="u-atras" aria-label="Volver al árbol">‹</button>
    <div><small>ÁRBOL DE PALABRAS</small><h2 id="u-titulo"></h2></div>
    <button id="u-salir" aria-label="Cerrar universo">×</button></header>
    <div id="u-total" aria-live="polite"></div>
    <div id="u-espacio"><canvas aria-hidden="true"></canvas><div id="u-nodos"></div></div>
    <footer><div id="u-pagina"><button aria-label="Página anterior">‹</button><span></span><button aria-label="Página siguiente">›</button></div>
    <input type="search" aria-label="Buscar palabra o significado" placeholder="Buscar palabra o significado" autocomplete="off"></footer>`;
  document.body.append(dialog);
  const find = s => dialog.querySelector(s);
  const sky=find('#u-espacio'), layer=find('#u-nodos'), canvas=find('canvas');
  const search=find('input'), nav=find('#u-pagina'), back=find('#u-atras');
  const colors=['#53ffc0','#42efff','#78aaff','#bb8aff','#ff76cb','#ffc456'];
  const byZone=new Map();
  for(const n of nodos.filter(n=>n.oficial)){
    const key=n.zone||'Otras';
    if(!byZone.has(key))byZone.set(key,[]);
    byZone.get(key).push(n);
  }
  const groups=Array.from(byZone,([name,words],i)=>{
    const theta=i*2*Math.PI/byZone.size-.22;
    return {name,words:words.sort((a,b)=>a.rank-b.rank),color:colors[i%colors.length],
      x:.5+.32*Math.sin(theta),y:.5-.34*Math.cos(theta)};
  });
  const palette=new Map(groups.map(g=>[g.name,g.color]));
  let zone=null,page=0,frame=0,layout=[],last=0,paths=[],stars=[],width,height;
  const reduced=()=>reducidoMov||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx=canvas.getContext('2d');
  const atlas=document.createElement('canvas');
  const base=atlas.getContext('2d');
  // Fondo estático en caché. Sólo los pulsos recorren los enlaces en cada cuadro.
  function glow(c,x,y,r,color,alpha){
    const gradient=c.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);gradient.addColorStop(.28,color+'66');gradient.addColorStop(1,color+'00');
    c.globalAlpha=alpha;c.fillStyle=gradient;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function shine(c,p,r){
    glow(c,p.x,p.y,r*8,p.color,.65);
    c.globalAlpha=.98;c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,r*.72,0,Math.PI*2);c.fill();
    c.strokeStyle=p.color;c.globalAlpha=.68;c.lineWidth=.65;
    c.beginPath();c.moveTo(p.x-r*4,p.y);c.lineTo(p.x+r*4,p.y);
    c.moveTo(p.x,p.y-r*4);c.lineTo(p.x,p.y+r*4);c.stroke();
  }
  // El impulso sale de la estrella más próxima al centro de la galaxia.
  // Se conecta por capas con las vecinas visibles, sin comparar todo el mazo.
  let neurons=[],synapses=[],epoch=0;
  function network(points,rand){
    if(!points.length)return;
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const origin={x:width*(zone?.x??.5),y:height*(zone?.y??.5)};
    points.sort((a,b)=>distance(a,origin)-distance(b,origin));
    const root=points[0];
    for(const [i,p] of points.entries()){
      p.delay=180+distance(p,root)/Math.hypot(width,height)*900;
      neurons.push(p);
      const near=points.slice(0,i).sort((a,b)=>distance(p,a)-distance(p,b)).slice(0,3);
      for(const a of near){
        const dx=p.x-a.x,dy=p.y-a.y;
        const bend=(rand()-.5)*.6;
        const mx=(p.x+a.x)/2+dy*bend,my=(p.y+a.y)/2-dx*bend;
        synapses.push({a,p,mx,my});
        for(let j=-2;j<=2;j++){
          base.strokeStyle=a.color;base.globalAlpha=j===0?.52:.16;
          base.lineWidth=j===0?1.2:.65;
          base.beginPath();base.moveTo(a.x,a.y);
          base.quadraticCurveTo(mx+dy*j*.085,my-dx*j*.085,p.x,p.y);base.stroke();
        }
      }
      glow(base,p.x,p.y,46,p.color,.37);
      // Dendritas cortas con terminales luminosos.
      for(let k=0;k<10;k++){
        const angle=rand()*Math.PI*2,r=13+rand()*34;
        const x=p.x+Math.cos(angle)*r,y=p.y+Math.sin(angle)*r;
        base.beginPath();base.moveTo(p.x,p.y);
        base.quadraticCurveTo((x+p.x)/2+rand()*17-8,(y+p.y)/2+rand()*17-8,x,y);
        base.strokeStyle=p.color;base.globalAlpha=.55;base.lineWidth=.7;base.stroke();
        glow(base,x,y,2.8,p.color,.88);
      }
    }
  }
  function propagate(time){
    const elapsed=time-epoch;
    for(const {a,p,mx,my} of synapses){
      const duration=Math.max(165,p.delay-a.delay);
      const t=(elapsed-a.delay)%3100;
      if(t<0||t>duration+110)continue;
      const u=Math.min(1,t/duration),v=1-u;
      const x=v*v*a.x+2*v*u*mx+u*u*p.x,y=v*v*a.y+2*v*u*my+u*u*p.y;
      ctx.globalAlpha=.95*Math.min(1,(duration+110-t)/110);
      ctx.strokeStyle=p.color;ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(v*a.x+u*mx,v*a.y+u*my,x,y);ctx.stroke();
      shine(ctx,{x,y,color:p.color},1.8);
    }
    for(const p of neurons){
      const t=(elapsed-p.delay)%3100;
      if(t<0||t>480)continue;
      const fade=1-t/480;
      glow(ctx,p.x,p.y,46,p.color,fade*.65);
      ctx.strokeStyle=p.color;ctx.lineWidth=1.5;ctx.globalAlpha=fade*.8;
      ctx.beginPath();ctx.arc(p.x,p.y,4+t*.08,0,Math.PI*2);ctx.stroke();
    }
  }
  // Mismo silencio persistente del árbol. Cortar la cola al iniciar otra acción.
  function sound(key){
    for(const name of ['sinapsis','cosmos','regreso','paso'])sfxCache[name]?.pause();
    if(key)suena(key);
  }
  function paint(){
    cancelAnimationFrame(frame);
    width=sky.clientWidth;height=sky.clientHeight;
    if(!width||!height)return;
    const ratio=Math.min(devicePixelRatio,2);
    for(const c of [base,ctx]){
      c.canvas.width=width*ratio;c.canvas.height=height*ratio;
      c.scale(ratio,ratio);c.globalCompositeOperation='lighter';
    }
    let seed=482;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const size=Math.min(width,height);
    paths=[];stars=[];neurons=[];synapses=[];epoch=performance.now();
    for(let j=0;j<420;j++){
      base.globalAlpha=rand()*.65;base.fillStyle='#a3d7ff';
      const r=rand()*1.4;base.fillRect(rand()*width,rand()*height,r,r);
    }
    function thread(a,b,bend,opacity,moving){
      const mx=(a.x+b.x)/2+(b.y-a.y)*bend,my=(a.y+b.y)/2-(b.x-a.x)*bend;
      const ink=base.createLinearGradient(a.x,a.y,b.x,b.y);
      ink.addColorStop(0,a.color);ink.addColorStop(1,b.color);
      base.strokeStyle=ink;base.lineWidth=.35+rand()*.55;base.globalAlpha=opacity;
      base.beginPath();base.moveTo(a.x,a.y);base.quadraticCurveTo(mx,my,b.x,b.y);base.stroke();
      if(moving)paths.push({a,b,mx,my,phase:rand(),speed:.00009+rand()*.0002});
    }
    const overview=!zone&&!search.value.trim();
    const clusters=layout.map((item,i)=>{
      const x=item.x*width,y=item.y*height-(overview?Math.min(18,height*.04):0),color=item.color;
      const radius=size*(overview ? .212 : .095);
      glow(base,x,y,radius*1.8,color,.19);
      const points=overview?item.words:[item];
      const nodes=points.map((word,j)=>{
        const t=rand()*Math.PI*2, dist=radius*(.15+.85*Math.sqrt(rand()));
        const spin=i*1.15+dist/radius*.72;
        const dx=dist*Math.cos(t),dy=dist*Math.sin(t)*.55;
        const p={x:x+dx*Math.cos(spin)-dy*Math.sin(spin),y:y+dy*Math.cos(spin)+dx*Math.sin(spin),color};
        if(!overview){p.x=x;p.y=y-23}
        base.fillStyle=color;base.globalAlpha=word.p>0?.99:.58;
        base.beginPath();base.arc(p.x,p.y,word.p>0?1.9:.85,0,Math.PI*2);base.fill();
        if(j<12||word.p>0)shine(base,p,j<12?2.3:1);
        if(j<5)stars.push(p);
        return p;
      });
      if(overview){
        for(let j=0;j<Math.min(215,nodes.length*5);j++){
          const a=nodes[j%nodes.length],b=nodes[Math.floor(rand()*nodes.length)];
          thread(a,b,(rand()-.5)*2.1,.16+rand()*.38,j%19===0);
        }
      }
      return nodes;
    });
    if(!overview)network(clusters.flat(),rand);
    else clusters.forEach((group,i)=>{
      for(let k=0;k<(overview?32:3);k++){
        const other=clusters[(i+1+Math.floor(rand()*(clusters.length-1)))%clusters.length];
        thread(group[k%group.length],other[Math.floor(rand()*other.length)],(rand()-.5)*.46,
          overview ? .235 : .34,k===0);
      }
    });
    last=0;draw(performance.now());
  }
  function draw(t){
    if(!dialog.open)return;
    if(!reduced())frame=requestAnimationFrame(draw);
    if(last&&t-last<32)return;
    last=t;
    ctx.clearRect(0,0,width,height);ctx.globalAlpha=1;
    ctx.drawImage(atlas,0,0,width,height);
    for(const {a,b,mx,my,phase,speed} of paths){
      const u=(t*speed+phase)%1,v=1-u;
      const x=v*v*a.x+2*u*v*mx+u*u*b.x,y=v*v*a.y+2*u*v*my+u*u*b.y;
      glow(ctx,x,y,4,a.color,.92);
    }
    if(!reduced())propagate(t);
    stars.forEach((p,i)=>shine(ctx,p,2.1+Math.sin(t*.002+i*31)*.88));
  }
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  function render(){
    const query=norm(search.value.trim());
    const overview=!zone&&!query;
    const words=zone?zone.words:groups.flatMap(g=>g.words);
    const results=query?words.filter(w=>norm(w.word+' '+w.meaning).includes(query)):words;
    const cols=sky.clientWidth<355?2:3, rows=Math.max(1,Math.min(5,Math.floor(sky.clientHeight/82)));
    const count=cols*rows,pages=Math.max(1,Math.ceil(results.length/count));
    page=Math.min(pages-1,Math.max(0,page));
    const title=zone?zone.name:query?'Resultados':'Universo';
    find('h2').textContent=title;
    find('#u-total').textContent=(esMuestra?'Ejemplo · ':'')+results.filter(n=>n.p>0).length+' de '+results.length+' encendidas';
    back.setAttribute('aria-label',overview?'Volver al árbol':'Volver al universo');
    nav.firstElementChild.disabled=page===0;
    nav.lastElementChild.disabled=page===pages-1;
    nav.classList.toggle('single',overview||pages===1);
    nav.querySelector('span').textContent=overview?'Toca una galaxia para explorar':!results.length?'Prueba con otra palabra':pages===1?'Toca una palabra':(page+1)+' / '+pages;
    layer.replaceChildren();
    layout=overview?groups:results.slice(page*count,(page+1)*count).map((n,i)=>({
      ...n,color:palette.get(n.zone||'Otras'),
      x:(i%cols+.5)/cols,y:(Math.floor(i/cols)+.54+(i%2?.07:-.07))/rows
    }));
    layout.forEach((item,i)=>{
      const button=document.createElement('button');
      button.className=overview?'galaxia':'astro';
      button.style.cssText='left:'+item.x*100+'%;top:'+item.y*100+'%;--star:'+item.color+';--i:'+i;
      if(!overview){
        const d=Math.hypot((item.x-(zone?.x??.5))*sky.clientWidth,(item.y-(zone?.y??.5))*sky.clientHeight);
        button.style.setProperty('--delay',Math.round(135+800*d/Math.hypot(sky.clientWidth,sky.clientHeight))+'ms');
      }
      if(overview)button.style.top='calc('+item.y*100+'% + '+Math.min(27,height*.045)+'px)';
      else if(item.word.length>9)button.style.fontSize='13px';
      const label=document.createElement('strong'),info=document.createElement('small');
      label.textContent=overview?(item.name==='Escuela de los niños'?'Escuela':item.name):item.word;
      info.textContent=overview?item.words.length+' palabras':item.p>0?'Nivel '+item.nv:'';
      button.append(label,info);
      button.onclick=()=>{
        if(overview)enter(item);
        else{dialog.close();elige(nodos[indice.get(item.clave)])}
      };
      layer.append(button);
    });
    paint();
  }
  function enter(g){
    sound('sinapsis');zone=g;page=0;
    canvas.style.transformOrigin=g.x*100+'% '+g.y*100+'%';
    if(!reduced()){
      const previous=atlas.cloneNode();
      previous.getContext('2d').drawImage(canvas,0,0);
      previous.style.transformOrigin=canvas.style.transformOrigin;
      sky.insertBefore(previous,canvas);
      const flight=previous.animate([{transform:'scale(1)',opacity:1},{transform:'scale(4.5)',opacity:0}],{duration:680,easing:'ease-out'});
      flight.onfinish=flight.oncancel=()=>previous.remove();
    }
    if(!reduced())canvas.animate([{transform:'scale(.35)',opacity:.2},{transform:'scale(1)',opacity:1}],{duration:520,easing:'ease-out'});
    render();
  }
  function retreat(){
    if(!zone&&!search.value){dialog.close();return}
    search.value='';zone=null;page=0;sound('regreso');render();
  }
  function turn(direction){
    const b=direction<0?nav.firstElementChild:nav.lastElementChild;
    if(!b.disabled){page+=direction;sound('paso');render()}
  }
  nav.firstElementChild.onclick=()=>turn(-1);
  nav.lastElementChild.onclick=()=>turn(1);
  back.onclick=retreat;find('#u-salir').onclick=()=>dialog.close();
  search.oninput=()=>{page=0;render()};
  dialog.oncancel=e=>{e.preventDefault();retreat()};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)sound(null)});
  dialog.onclose=()=>{sound(null);cancelAnimationFrame(frame);layer.replaceChildren();pointers.clear()};
  new ResizeObserver(()=>{if(dialog.open)render()}).observe(sky);
  const pointers=new Map();
  let distance,start,block=false;
  sky.onpointerdown=e=>{
    e.target.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
    if(pointers.size===1){start=e;block=false}
    if(pointers.size===2){
      const [a,b]=pointers.values();distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
      block=true;
    }
  };
  sky.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,e);
    if(pointers.size!==2||!distance)return;
    const [a,b]=pointers.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if(d<distance*.75&&(zone||search.value)){distance=0;retreat()}
    else if(d>distance*1.25&&!zone&&!search.value){
      distance=0;
      const box=sky.getBoundingClientRect();
      const dist=g=>Math.hypot(g.x*width+box.left-(a.clientX+b.clientX)/2,g.y*height+box.top-(a.clientY+b.clientY)/2);
      enter(groups.slice().sort((a,b)=>dist(a)-dist(b))[0]);
    }
  };
  sky.onpointerup=e=>{
    pointers.delete(e.pointerId);
    if(!block&&start&&Math.abs(start.clientX-e.clientX)>45){
      block=true;turn(Math.sign(start.clientX-e.clientX));
    }
  };
  sky.onclick=e=>{
    if(zone||search.value.trim()||e.target!==sky)return;
    const rect=sky.getBoundingClientRect();
    const dist=g=>Math.hypot(g.x*width+rect.left-e.clientX,g.y*height+rect.top-e.clientY-18);
    const nearest=groups.slice().sort((a,b)=>dist(a)-dist(b))[0];
    if(nearest&&dist(nearest)<Math.min(width,height)*.24)enter(nearest);
  };
  sky.onpointercancel=e=>pointers.delete(e.pointerId);
  sky.addEventListener('click',e=>{if(block&&e.detail){e.stopPropagation();block=false}},true);
  return {open(){
    if(dialog.open||!groups.length)return;
    if(cam.z<=.27||animCam?.z1<=.26)enfoca(seleccionada);
    zone=null;page=0;search.value='';sound('cosmos');dialog.showModal();render();back.focus();
  },get visible(){return dialog.open}};
})();
