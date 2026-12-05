import {importEvidence,normalize,analyze,report,LIMITS} from './engine.mjs';
import {collectYouTube} from './youtube.mjs';
const $=id=>document.getElementById(id);
let data=[], candidates=[], shown=50, controller=null;
const message=t=>{$('notice').textContent=t;};
function render(){
 candidates=analyze(data,{query:$('filter').value,minMargin:Math.max(0,Number($('margin').value)||0)});
 $('count').textContent=data.length;$('found').textContent=candidates.length;$('target').textContent=candidates.filter(x=>x.qualifies).length;
 $('mode').textContent=data.length?(data[0].demo?'DEMO FICTICIA':'REAL · no verificado'):'Sin evidencia';
 $('export').disabled=!candidates.length;
 const root=$('results');root.replaceChildren();
 if(!candidates.length){root.textContent='No hay pistas para este filtro.';$('more').hidden=true;return;}
 for(const row of candidates.slice(0,shown)){
  const article=document.createElement('article'),head=document.createElement('strong');
  head.textContent=row.platform+' · '+(row.qualifies?'Supera objetivo bruto':row.flags.join(' · ')||'Coincidencia');article.append(head);
  const p=document.createElement('p');p.textContent=row.text;article.append(p);
  const detail=document.createElement('small');detail.textContent=row.gross===null?(row.amounts.length?'Importes mencionados: '+row.amounts.map(x=>'$'+x.toLocaleString('en-US')).join(', ')+' (sin asignación fiable)':'Sin importes identificados'):'Compra $'+row.purchase.toLocaleString('en-US')+' · Venta $'+row.resale.toLocaleString('en-US')+' · Diferencia bruta $'+row.gross.toLocaleString('en-US');article.append(detail);
  const trail=document.createElement('p');if(row.url){const a=document.createElement('a');a.href=row.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Abrir fuente';trail.append(a);}else trail.textContent='Sin enlace · evidencia incompleta';article.append(trail);root.append(article);
 }
 $('more').hidden=shown>=candidates.length;
}
function setData(next,append=false){
 const combined=append&&data.length&&!data[0].demo?[...data,...next]:next;
 const seen=new Set();data=combined.filter(x=>{const key=x.platform+'|'+x.url+'|'+x.text;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,LIMITS.records).map((x,i)=>({...x,id:i+1}));
 shown=50;render();
}
for(const el of document.querySelectorAll('[data-search]'))el.onclick=()=>{
 const q=encodeURIComponent($('topic').value.trim()||'car flipping');const links={tiktok:'https://www.tiktok.com/search?q='+q,facebook:'https://www.facebook.com/search/groups/?q='+q,instagram:'https://www.instagram.com/',youtube:'https://www.youtube.com/results?search_query='+q};window.open(links[el.dataset.search],'_blank','noopener,noreferrer');if(el.dataset.search==='instagram')message('Usa la búsqueda de Instagram con tu tema.');
};
$('import').onclick=async()=>{try{
 const f=$('file').files[0];if(f&&f.size>LIMITS.bytes)throw Error('Límite de archivo: 5 MB.');
 const source=f?await f.text():$('paste').value;
 const rows=importEvidence(source,f?f.name.split('.').pop().toLowerCase():'txt',{platform:$('platform').value,fallbackUrl:$('url').value});
 setData(rows,true);message(rows.length+' registros importados. La cobertura depende del archivo; no se afirma que incluya todos los comentarios.');
}catch(e){message(e.message);}};
$('demo').onclick=()=>{setData(normalize([{text:'Bought a Nissan at a tow yard for $800, sold for $5,000'},{text:'Compré un carro en una subasta por $1,500 y vendí por $6,500'},{text:'Buy my course, guaranteed profit $4000'}],{platform:'demo',demo:true}));message('Ejemplo inventado para probar la interfaz; no son testimonios reales.');};
$('filter').oninput=$('margin').oninput=()=>{shown=50;render();};
$('more').onclick=()=>{shown+=50;render();};
$('clear').onclick=()=>{controller?.abort();controller=null;$('ytkey').value='';$('paste').value='';$('file').value='';$('url').value='';setData([]);message('Sesión eliminada de la memoria de la página.');};
$('export').onclick=()=>{const blob=new Blob([JSON.stringify(report(candidates),null,2)],{type:'application/json'});const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=data[0]?.demo?'KELO-DEMO-social.json':'KELO-evidencia-social.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
$('yt').onclick=async()=>{if(controller)return;const c=new AbortController();controller=c;$('yt').disabled=true;$('stop').disabled=false;message('Consultando YouTube…');const key=$('ytkey').value;$('ytkey').value='';
 try{const x=await collectYouTube({video:$('yturl').value,key,max:$('max').value,signal:c.signal});if(controller!==c)return;setData(normalize(x.records),true);message(x.records.length+' comentarios recibidos en '+x.requests+' solicitudes. '+(x.partial?'Resultado parcial. ':'Consulta completada dentro de límites. ')+(x.warning||''));}catch(e){if(controller===c)message(e.message);}finally{if(controller===c)controller=null;$('yt').disabled=false;$('stop').disabled=true;}};
$('stop').onclick=()=>controller?.abort();
render();
