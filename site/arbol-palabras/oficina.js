// Las etiquetas siguen la cámara y conservan el foco mientras estén visibles.
let ultimoPlano='', limiteFicha=0, limiteSuperior=0;
function mideMapa(){
  limiteFicha=$('#ficha').getBoundingClientRect().top;
  limiteSuperior=Math.max($('#contador').getBoundingClientRect().bottom,$('#ejemplo').getBoundingClientRect().bottom);
  ultimoPlano='';
}
new ResizeObserver(mideMapa).observe($('#ficha'));
new ResizeObserver(mideMapa).observe($('#ejemplo'));
addEventListener('resize',mideMapa);
mideMapa();
function pintaRamas(){
  const plano=[W,H,cam.x,cam.y,cam.z,seleccionada?.clave,seleccionada?.pts].join('/');
  if(plano===ultimoPlano)return;
  ultimoPlano=plano;
  const areas=[], visibles=new Set();
  if(cam.z>.26){
    const candidatos=nodos.filter(n=>{
      const [x,y]=aPantalla(n);
      return x>0&&x<W&&y>0&&y<H;
    });
    const prioridad=n=>n===seleccionada?10:n.p>0?3:0;
    candidatos.sort((a,b)=>prioridad(b)-prioridad(a));
    for(const n of candidatos){
      const [x,y]=aPantalla(n), ancho=Math.max(70,n.word.length*10+28);
      if(y<limiteSuperior+30||y>limiteFicha-31||(y<limiteSuperior+136&&x+ancho/2>W-60))continue;
      if(x<ancho/2+3||x>W-ancho/2-3||y<24||y>H-24)continue;
      if(areas.some(a=>Math.abs(y-a.y)<51&&Math.abs(x-a.x)<(ancho+a.ancho)/2+7))continue;
      areas.push({x,y,ancho});visibles.add(n);
      let b=rotulos.get(n);
      if(!b){
        b=document.createElement('button');b.nodo=n;b.textContent=n.word;b.lang='en';
        // El puntero se procesa en suelta para distinguir arrastre y toque.
        b.onclick=e=>{if(!e.detail)elige(n)};
        $('#ramas').append(b);rotulos.set(n,b);
      }
      b.className=n.nv>=9?'oro':n.p>0?'viva':'';
      b.setAttribute('aria-pressed',String(n===seleccionada));
      b.style.width=ancho+'px';
      b.style.transform='translate('+Math.round(x-ancho/2)+'px,'+Math.round(y-22)+'px)';
    }
  }
  for(const [n,b] of rotulos)if(!visibles.has(n)){b.remove();rotulos.delete(n)}
}
function enfoca(n){
  const z=n.r>40 ? .5 : .78;
  vuelaA(n.x,n.y+Math.min(64,H*.09)/z,z);
}
function elige(n){
  if($('#ficha').classList.contains('extendida'))$('#ampliar').click();
  muestraFicha(n);enfoca(n);suena('tocar');
  if(n.p>0)ignicion(n,'pulso');
  if(!reducidoMov)$('#f-palabra').animate([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],240);
}
function lluviaEstrellas(origen,contenedor){
  if(reducidoMov||!origen.animate)return;
  const r=origen.getBoundingClientRect();
  for(let i=0;i<28;i++){
    const p=document.createElement('span');
    p.className='chispa';p.textContent=i%3?'✦':'•';
    p.style.left=r.left+r.width/2+'px';p.style.top=r.top+r.height/2+'px';
    p.style.color=['#ffbb23','#38d9bf','#ffedaa','#69b7ff'][i%4];
    contenedor.append(p);
    const ang=i*2.4,d=55+Math.random()*135;
    p.animate([{transform:'scale(.2)'},{opacity:1,offset:.35},
      {transform:'translate('+Math.cos(ang)*d+'px,'+(Math.sin(ang)*d-50)+'px) rotate(200deg)',opacity:0}],
      {duration:650+Math.random()*480,easing:'ease-out'}).onfinish=()=>p.remove();
  }
}

const oficina=$('#oficina');
$('#buscar').innerHTML='<i></i>Buscar';
$('#entrenar').before($('#buscar'));
$('#placa').append($('#opciones'));
$('#opciones').textContent='•••';$('#opciones').setAttribute('aria-label','Opciones');
$('#op-titulo').after($('#acciones'));
$('#acciones').prepend($('#brujula'));$('#brujula').textContent='Ir a la raíz';
$('#acciones').addEventListener('click',()=>$('#hoja-opciones').classList.remove('abierta'));
$('#novedades').append($('#ceremonia'),$('#mision'));
$('#ceremonia').setAttribute('role','region');
oficina.addEventListener('click',e=>{
  if(e.target.closest('#m-casi,#m-aqui,#m-cta,.c-chip,#c-seguir'))oficina.close();
},true);
$('#centrar').onclick=()=>elige(seleccionada);
$('#entrenar').onclick=()=>{suena('tocar');abreReto(seleccionada)};
$('#ampliar').onclick=()=>{
  const abierto=$('#ficha').classList.toggle('extendida');
  $('#ampliar').setAttribute('aria-expanded',String(abierto));
  $('#ampliar').textContent=abierto?'Cerrar':'Detalles';suena('tocar');
};
$('#volver').onclick=()=>{oficina.close();suena('tocar')};
function listaMaestria(dominadas){
  $('#cerca').setAttribute('aria-pressed',String(!dominadas));
  $('#maestras').setAttribute('aria-pressed',String(dominadas));
  const falta=n=>UMBRALES[n.nv+1]-n.pts;
  const palabras=nodos.filter(n=>!esMuestra&&n.oficial&&n.p>0&&(n.nv>=9)===dominadas)
    .sort((a,b)=>dominadas?b.pts-a.pts:falta(a)-falta(b));
  const lista=$('#lista');lista.replaceChildren();
  if(!palabras.length){
    lista.textContent=dominadas?'Alcanza el nivel 9 con una palabra para verla aquí.':'Practica una palabra nueva para empezar a subir de nivel.';
    return;
  }
  for(const n of palabras){
    const b=document.createElement('button'), nombre=document.createElement('strong');
    nombre.textContent=n.word;
    b.append(nombre,dominadas?'Nivel 9 · '+n.pts+' pts':falta(n)+' pts para nivel '+(n.nv+1),' ›');
    b.onclick=()=>{oficina.close();elige(n)};lista.append(b);
  }
}
$('#maestras').onclick=()=>listaMaestria(true);
$('#cerca').onclick=()=>listaMaestria(false);
$('#premios').onclick=()=>{
  const {enc,n9,pts}=progresoTotal();
  $('#premios').classList.remove('nuevo');
  $('#totales').innerHTML=esMuestra?'Vista de ejemplo · Trofeos en pausa':
    '<div><b>'+enc+'</b>de 721</div><div><b>'+pts.toLocaleString('es')+'</b>Puntos</div><div><b>'+n9+'</b>Dominadas</div>';
  const hitos=[['estrella','Brote',enc,1],['brujula','Explorador',enc,25],
    ['diana','Centena',enc,100],['trofeo','Maestría',n9,1],['espadas','Leyenda',n9,25],['check','Cima',n9,721]];
  const vitrina=$('#vitrina');vitrina.replaceChildren();
  hitos.forEach(([icono,nombre,valor,meta],i)=>{
    const b=document.createElement('button'),ganado=!esMuestra&&valor>=meta;
    b.innerHTML='<img alt="" src="../rpg/assets/orden/icono-'+icono+'.webp">'+nombre+'<small>'+(esMuestra?'Ejemplo':ganado?'✓ Ganado':valor+' / '+meta)+'</small>';
    b.className=ganado?'ganado':'';
    b.onclick=()=>{
      for(const otro of vitrina.children)otro.setAttribute('aria-pressed',String(b===otro));
      $('#meta').textContent=nombre+' · '+(i<3?'Descubre ':'Lleva al nivel 9 ')+meta+(meta===1?' palabra oficial.':' palabras oficiales.');
      if(ganado)lluviaEstrellas(b,oficina);
      suena(ganado?'encender':'tocar');
    };
    vitrina.append(b);
  });
  $('#meta').textContent='Toca un trofeo para ver cómo se consigue.';
  listaMaestria(!esMuestra&&n9>0);oficina.showModal();oficina.scrollTop=0;
  suena('nivel');lluviaEstrellas($('.panorama'),oficina);
};
$('#zoom').onclick=e=>{
  if(e.target.tagName!=='BUTTON')return;
  if(e.target.id==='cosmos'||(e.target.getAttribute('aria-label')==='Alejar'&&(animCam?.z1??cam.z)<=.26)){
    window.universo?.open();return;
  }
  const factor=e.target===$('#zoom').firstElementChild?1.4:1/1.4;
  const z=Math.max(.07,Math.min(2.4,cam.z*factor));
  vuelaA(cam.x,cam.y+Math.min(64,H*.09)*(1/z-1/cam.z),z);
  suena('tocar');
};

// Una hoja abierta recibe el teclado sin permitir activar el mapa que queda detrás.
for(const hoja of document.querySelectorAll('.hoja')){
  new MutationObserver(()=>{
    const abierta=!!$('.hoja.abierta');
    for(const el of document.querySelectorAll('#mapa,#muelle,#ficha,#zoom,#placa'))el.inert=abierta;
    if(hoja.classList.contains('abierta')){
      if(hoja.id==='hoja-opciones')$('#brujula').focus({preventScroll:true});
    }else if(!abierta){
      const anterior={'hoja-opciones':'#opciones','hoja-buscar':'#buscar','hoja-reto':'#entrenar'};
      $(anterior[hoja.id]).focus({preventScroll:true});
    }
  }).observe(hoja,{attributes:true,attributeFilter:['class']});
}
