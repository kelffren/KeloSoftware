// Browser orchestrator. Rendering uses textContent; no transcript is persisted or uploaded.
import {scenarios} from './scenarios.mjs';
import {startSession,advance,hint,report,endSession} from './engine.mjs';
import {createVoice} from './voice.mjs';
import {browserLocalStatus,installBrowserLocal,listenBrowserLocal,loadVosk,listenVosk} from './speech.mjs';
const $=id=>document.getElementById(id), voice=createVoice();
let state=null,rate=1,lastAt=0,model=null,recognition=null,native=false,speaking=false,revision=0,micPending=false;
const status=message=>{$('status').textContent=message};
const voiceStatus=message=>{$('voiceStatus').textContent=message};
for(const s of scenarios){const o=document.createElement('option');o.value=s.id;o.textContent=s.title+' · '+s.level;$('scenario').append(o)}
function cancelMic(){recognition?.cancel?.();recognition=null;micPending=false;$('mic').textContent='Hablar (local)'}
function syncMic(){$('mic').disabled=!state||state.done||speaking||micPending||!(model||native)}
async function say(){
  cancelMic();const token=++revision;speaking=true;$('turn').querySelector('[type=submit]').disabled=true;syncMic();
  try{await voice.speak(state.last,rate);if(revision===token)voiceStatus('Escucha completada. Responde en inglés.')}
  catch(e){if(revision===token)voiceStatus('Audio no disponible: '+e.message+'. Puedes leer y responder.')}
  finally{if(revision===token){speaking=false;$('turn').querySelector('[type=submit]').disabled=false;syncMic()}}
}
function paint(){
  $('transcript').replaceChildren();
  for(const item of state.history){const bubble=document.createElement('div');bubble.className='bubble '+item.role;
    const label=document.createElement('small');label.textContent=item.role==='student'?'Tú':$('character').textContent;
    bubble.append(label,document.createTextNode(item.text));$('transcript').append(bubble)}
  $('transcript').scrollTop=$('transcript').scrollHeight;
  const result=report(state);$('progress').textContent=result.achieved+' / '+result.total+' objetivos';
  $('hint').hidden=state.mode!=='training';syncMic();
}
function finish(){
  cancelMic();voice.stop();revision++;speaking=false;$('call').hidden=true;$('result').hidden=false;
  const r=report(state);$('summary').replaceChildren();
  const h=document.createElement('h3');h.textContent=r.achieved+' de '+r.total+' objetivos';$('summary').append(h);
  for(const goal of r.goals){const row=document.createElement('div');row.className='goal';row.textContent=(goal.achieved?'✓ ':'○ ')+goal.label;$('summary').append(row)}
  const p=document.createElement('p');p.textContent='Pistas: '+r.hints+' · Aclaraciones: '+r.unknown+' · Repeticiones: '+r.repeats;$('summary').append(p);
  try{const key='kelo-conversation-lab-v1';const previous=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify([...(Array.isArray(previous)?previous:[]).slice(-29),{date:new Date().toISOString(),scenario:r.scenario,mode:r.mode,achieved:r.achieved,total:r.total,completed:r.completed}]))}catch{}
}
$('start').onclick=async()=>{
  state=startSession($('scenario').value,{mode:$('mode').value,personality:$('personality').value});
  $('character').textContent=scenarios.find(s=>s.id===state.scenario).character;
  $('setup').hidden=true;$('result').hidden=true;$('call').hidden=false;$('answer').value='';$('hintText').textContent='';lastAt=performance.now();paint();await say();lastAt=performance.now();
};
$('turn').onsubmit=async e=>{
  e.preventDefault();if(!state||state.done||speaking||!$('answer').value.trim())return;
  cancelMic();state=advance(state,$('answer').value,performance.now()-lastAt);$('answer').value='';$('hintText').textContent='';paint();
  await say();lastAt=performance.now();if(state.done&&!$('call').hidden)finish();
};
$('repeat').onclick=()=>say();
$('slow').onclick=()=>{rate=rate===1?.8:1;$('slow').textContent='Velocidad: '+(rate===1?'normal':'lenta')};
$('hint').onclick=()=>{const h=hint(state);state=h.state;$('hintText').textContent=h.text??''};
$('hangup').onclick=()=>{state=endSession(state);finish()};
$('again').onclick=()=>{$('result').hidden=true;$('setup').hidden=false};
$('offline').onclick=async()=>{
  try{
    await navigator.serviceWorker.register('./sw.js',{scope:'./'});
    let timer;try{await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('El navegador no activó el almacenamiento offline')),20000)})])}finally{clearTimeout(timer)}
    const cache=await caches.open('kelo-call-lab-v1');
    if(!await cache.match(new URL('./audio/dialogue.mp3',location.href)))throw Error('No se pudo guardar el audio');
    status('Práctica de texto y audio guardada. Abre de nuevo en modo avión para comprobarla. La voz se instala aparte.');
  }catch(e){status('No se pudo preparar offline: '+e.message)}
};
$('pack').onclick=async()=>{
  $('pack').disabled=true;status('Preparando modelo local… puede tardar.');
  try{
    // Cache the same-origin pack BEFORE loading Vosk when the lab is controlled.
    // This avoids a second model download; no external fallback is ever used.
    if(navigator.serviceWorker?.controller){
      const c=await caches.open('kelo-call-lab-v1');
      for(const f of ['manifest.json','vosk.js','model.tar.gz']){
        const url=new URL('./voice-pack/'+f,location.href);
        if(!await c.match(url))await c.add(url);
      }
    }
    model??=await loadVosk();
    status('Modelo Vosk local preparado. Las grabaciones no se guardan.');syncMic();
  }catch(e){status('Paquete Vosk no instalado o incompatible. Sigue con texto: '+e.message);$('pack').disabled=false}
};
async function checkNative(){const availability=await browserLocalStatus();native=availability==='available';$('native').hidden=!['downloadable','downloading'].includes(availability);syncMic()}
checkNative();
$('native').onclick=async()=>{try{status('Instalando paquete de voz del navegador…');await installBrowserLocal();await checkNative();status(native?'Reconocimiento local instalado.':'No disponible; usa texto.')}catch(e){status(e.message)}};
$('mic').onclick=async()=>{
  if(recognition){recognition.stop?.();return}
  if(speaking||micPending||!state||state.done)return;
  const ticket=revision;micPending=true;syncMic();voiceStatus('Escuchando en tu dispositivo…');
  const callbacks={onText:text=>{if(ticket===revision&&!state.done)$('answer').value=text},onError:e=>voiceStatus('No se pudo reconocer: '+e),onEnd:()=>{recognition=null;micPending=false;$('mic').textContent='Hablar (local)';syncMic()}};
  try{
    let handle;
    if(model)handle=await listenVosk(model,callbacks);
    else{const stop=await listenBrowserLocal(callbacks);handle={stop,cancel:stop}}
    if(ticket!==revision||state.done||!micPending){handle.cancel();return}
    recognition=handle;micPending=false;$('mic').textContent='Terminar turno';syncMic();
  }catch(e){micPending=false;voiceStatus(e.message);syncMic()}
};
window.addEventListener('pagehide',()=>{cancelMic();voice.close();model?.terminate()});
