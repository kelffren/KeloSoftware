import {applyMediaTick,mediaProgress,mediaType,mediaIdentity,createMediaStore} from './media.mjs';
import {el,equalizer,indeterminateBar} from './ui.mjs';
export function mediaScreen(box,storage){
 const store=createMediaStore(storage),host=el('section',undefined,'reader media-panel'),picker=el('input'),msg=el('p','Elige un archivo de audio o vídeo de tu dispositivo.','muted'),area=el('div');
 picker.type='file';picker.accept='video/mp4,video/webm,video/ogg,video/quicktime,audio/*';picker.setAttribute('aria-label','Seleccionar material multimedia');msg.setAttribute('role','status');
 box.append(el('h1','Multimedia educativa'),el('p','Reproduce material que tengas derecho a usar, sin subirlo ni salir de KELO. La posición y el tiempo visto se guardan en este navegador. No concede XP.'),host);host.append(picker,msg,area);
 let generation=0,dispose=()=>{};
 picker.onchange=async()=>{
  const current=++generation;dispose();dispose=()=>{};area.replaceChildren();const file=picker.files?.[0];if(!file)return;
  try{const kind=mediaType(file);msg.textContent='Identificando archivo local…';area.replaceChildren(indeterminateBar({label:'Identificando archivo'}));const id=await mediaIdentity(file);if(current!==generation||!host.isConnected)return;
   let state=store.get(id),last=0,lastAt=performance.now(),steady=false,disposed=false,lastSaved=0;
   const player=el(kind);player.controls=true;player.preload='metadata';if(kind==='video')player.playsInline=true;
   const src=URL.createObjectURL(file);player.src=src;
   const title=el('h2',file.name),meter=el('progress'),stats=el('p','','muted');meter.max=100;meter.setAttribute('aria-label','Contenido reproducido');
   function paint(){const p=mediaProgress(state);meter.value=p.percent;stats.textContent=p.percent+'% reproducido · '+Math.floor(p.watched)+' segundos únicos'}
   function save(){if(disposed)return;if(!store.save(id,state))msg.textContent='No se pudo guardar la posición local.';lastSaved=performance.now()}
   function tick(continuous=steady){if(disposed||!Number.isFinite(player.duration)||player.duration<=0)return;const now=performance.now();state=applyMediaTick(state,{position:player.currentTime,duration:player.duration,previous:last,elapsed:(now-lastAt)/1000,rate:player.playbackRate,continuous:continuous&&!player.seeking});last=player.currentTime;lastAt=now;paint();if(now-lastSaved>2000)save()}
   function anchor(){last=player.currentTime;lastAt=performance.now()}
   player.onloadedmetadata=()=>{if(!Number.isFinite(player.duration)||player.duration<=0){msg.textContent='No se pudo leer la duración del archivo.';return}const resume=state.position;if(resume>0&&resume<player.duration-0.1)player.currentTime=resume;state={...state,duration:player.duration};anchor();paint();msg.textContent='Archivo local listo · '+(resume>0?'posición recuperada':'sin subir datos')};
   player.onplay=()=>{anchor();steady=true};player.ontimeupdate=()=>tick();player.onseeking=()=>{steady=false;anchor()};player.onseeked=()=>{anchor();steady=!player.paused;tick(false);save()};player.onpause=()=>{tick();steady=false;save()};player.onended=()=>{tick();steady=false;save()};player.onratechange=()=>anchor();player.onerror=()=>{msg.textContent='El navegador no puede reproducir este formato o códec.'};
   const speed=el('select');speed.setAttribute('aria-label','Velocidad de reproducción');for(const v of [0.75,1,1.25,1.5,2]){const o=el('option',v+'×');o.value=String(v);speed.append(o)}speed.value='1';speed.onchange=()=>player.playbackRate=Number(speed.value);
   const start=el('button','Volver al inicio');start.type='button';start.onclick=()=>{player.currentTime=0;tick(false);save()};
   const controls=el('div',undefined,'actions');controls.append(speed,start);
   let captionUrl=null;
   if(kind==='video'){const caption=el('input');caption.type='file';caption.accept='.vtt,text/vtt';caption.setAttribute('aria-label','Subtítulos WebVTT opcionales');caption.onchange=()=>{const f=caption.files?.[0];if(!f||f.size>1024*1024||!(/\.vtt$/i.test(f.name)||f.type==='text/vtt')){msg.textContent='Selecciona subtítulos WebVTT de hasta 1 MB.';return}player.querySelector('track')?.remove();if(captionUrl)URL.revokeObjectURL(captionUrl);captionUrl=URL.createObjectURL(f);const track=el('track');track.kind='subtitles';track.label='Subtítulos locales';track.srclang='es';track.default=true;track.src=captionUrl;player.append(track);};controls.append(caption)}
   const eq=equalizer();title.append(eq.element);for(const [evt,on] of [['play',true],['pause',false],['ended',false]])player.addEventListener(evt,()=>eq.setPlaying(on));area.replaceChildren(title,player,meter,stats,controls);paint();
   const flush=()=>{if(!disposed){tick();save()}};
   window.addEventListener('pagehide',flush);const observer=new MutationObserver(()=>{if(!host.isConnected)dispose()});observer.observe(box,{childList:true});
   dispose=()=>{if(disposed)return;flush();disposed=true;observer.disconnect();window.removeEventListener('pagehide',flush);player.pause();player.removeAttribute('src');player.load();URL.revokeObjectURL(src);if(captionUrl)URL.revokeObjectURL(captionUrl)};
  }catch(e){if(current===generation)msg.textContent=e.message||'No se pudo abrir el archivo.'}
 };
}
