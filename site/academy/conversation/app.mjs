// Browser orchestrator. Rendering uses textContent; no transcript is persisted or uploaded.
import {scenarios} from './scenarios.mjs?v=5';
import {startSession,advance,hint,report,endSession,currentTask} from './engine.mjs?v=5';
import {createVoice} from './voice.mjs?v=5';
import {browserLocalStatus,installBrowserLocal,listenBrowserLocal,loadVosk,listenVosk} from './speech.mjs';
const $=id=>document.getElementById(id), voice=createVoice();
let state=null,rate=1,lastAt=0,model=null,recognition=null,native=false,speaking=false,revision=0,micPending=false,preparing=false;
const from=new URLSearchParams(location.search).get('from');
if(from==='lingo'||from==='academy'){ $('back').href=from==='lingo'?'../../lingo/':'../?view=lingo';$('back').textContent='‹ KeloLingo'; }
const status=message=>{$('status').textContent=message};
const voiceStatus=message=>{$('voiceStatus').textContent=message};
for(const s of scenarios){const o=document.createElement('option');o.value=s.id;o.textContent=s.title+' · '+s.level;$('scenario').append(o)}
function cancelMic(){recognition?.cancel?.();recognition=null;micPending=false;$('mic').textContent='Hablar (local)'}
function syncMic(){$('mic').disabled=!state||state.done||speaking||micPending||!(model||native)}
async function say(){
  cancelMic();const token=++revision;speaking=true;voiceStatus('Escuchando al personaje…');$('turn').querySelector('[type=submit]').disabled=true;syncMic();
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
  const p=document.createElement('p');p.textContent='Pistas: '+r.hints+' · Sin reconocer: '+r.unknown+' · Aclaraciones: '+r.clarifications+' · Repeticiones: '+r.repeats;$('summary').append(p);
  try{const key='kelo-conversation-lab-v1';const previous=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify([...(Array.isArray(previous)?previous:[]).slice(-29),{date:new Date().toISOString(),scenario:r.scenario,mode:r.mode,achieved:r.achieved,total:r.total,completed:r.completed}]))}catch{}
}
/** Begin a local session; no microphone permission is requested until Hablar. */
async function startCall(){
  state=startSession($('scenario').value,{mode:$('mode').value,personality:$('personality').value});
  $('character').textContent=scenarios.find(s=>s.id===state.scenario).character;
  $('setup').hidden=true;$('result').hidden=true;$('call').hidden=false;$('answer').value='';$('hintText').textContent='';lastAt=performance.now();paint();await say();lastAt=performance.now();
}
$('start').onclick=startCall;
$('turn').onsubmit=async e=>{
  e.preventDefault();if(!state||state.done||speaking||!$('answer').value.trim())return;
  cancelMic();const previous=state;state=advance(state,$('answer').value,performance.now()-lastAt);$('answer').value='';
  // Communication success is independent from grammar. Offer coaching without
  // labeling a valid beginner answer as wrong, and help when a rule is missing.
  const missing=state.unknown>previous.unknown;
  const ambiguous=(state.clarifications??0)>(previous.clarifications??0);
  $('hintText').textContent=state.mode!=='training'?'':state.feedback?
    'Te entendió. Una forma más natural: '+state.feedback:missing?
      'No identifiqué la intención; esto no es una nota de inglés. Ejemplo: '+(currentTask(state)?.hint??''):
      ambiguous?'Hay varias opciones. Aclara cuál quieres.':'';
  if(state.slowRequested){rate=.8;$('slow').textContent='Velocidad: lenta'}
  paint();
  await say();lastAt=performance.now();if(state.done&&!$('call').hidden)finish();
};
$('repeat').onclick=()=>say();
$('slow').onclick=()=>{rate=rate===1?.8:1;$('slow').textContent='Velocidad: '+(rate===1?'normal':'lenta')};
$('hint').onclick=()=>{const h=hint(state);state=h.state;$('hintText').textContent=h.text??''};
$('hangup').onclick=()=>{state=endSession(state);finish()};
$('again').onclick=()=>{$('result').hidden=true;$('setup').hidden=false};
/** Install the lab's own service worker, not the parent KELO worker. */
async function prepareOffline(){
  if(!navigator.serviceWorker||!globalThis.caches)throw Error('Almacenamiento offline no compatible');
  const swURL=new URL('./sw.js',location.href).href;
  const spriteURL=new URL('./audio/dialogue-intent.mp3',location.href);
  const cache=await caches.open('kelo-call-lab-v5');
  // An older controller has the same script URL. Require the new sprite too,
  // and explicitly check for an update when migrating a previous offline pack.
  if(navigator.serviceWorker.controller?.scriptURL!==swURL||!await cache.match(spriteURL)){
    const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
    if(navigator.serviceWorker.controller?.scriptURL===swURL)await registration.update().catch(()=>{});
  }
  const until=Date.now()+25000;
  while(navigator.serviceWorker.controller?.scriptURL!==swURL||!await cache.match(spriteURL)){
    if(Date.now()>until)throw Error('No se activó la caché local. Recarga y reintenta.');
    await new Promise(resolve=>setTimeout(resolve,150));
  }
  return cache;
}
$('offline').onclick=async()=>{
  try{await prepareOffline();status('Práctica de texto y audio guardada. Abre de nuevo en modo avión para comprobarla. La voz se instala aparte.')}
  catch(e){status('No se pudo preparar offline: '+e.message)}
};
/** Only an explicit button press downloads the model. Native local recognition
 * is preferred by the voice-start button, while the Vosk option remains available. */
async function prepareVoice(forceVosk=false){
  if(preparing)return false;
  preparing=true;$('pack').disabled=true;$('voiceStart').disabled=true;
  status('Preparando reconocimiento local… puede tardar.');
  try{
    if(!forceVosk){
      await checkNative();
      if(native){status('Reconocimiento local del navegador preparado.');return true}
    }
    if(!model){
      // Cache first to avoid duplicate initial model transfer. If caching is
      // unavailable, Vosk can still run in this session from the same origin.
      let c;try{c=await prepareOffline()}catch(e){status('Sin caché persistente: '+e.message)}
      if(c)for(const f of ['manifest.json','vosk.js','model.tar.gz']){
        const url=new URL('./voice-pack/'+f,location.href);
        if(!await c.match(url))await c.add(url);
      }
      model=await loadVosk();
    }
    status('Modelo Vosk local preparado. Las grabaciones no se guardan.');syncMic();return true;
  }catch(e){status('Voz local no disponible. Puedes iniciar llamada escribiendo: '+e.message);return false}
  finally{preparing=false;$('pack').disabled=Boolean(model);$('voiceStart').disabled=false}
}
$('pack').onclick=()=>prepareVoice(true);
$('voiceStart').onclick=async()=>{
  // Unlock audio during the user's gesture, before awaiting a potentially long download.
  voice.prepare().catch(()=>{});
  $('start').disabled=true;
  try{if(await prepareVoice())await startCall()}
  finally{$('start').disabled=false}
};
async function checkNative(){const availability=await browserLocalStatus();native=availability==='available';$('native').hidden=!['downloadable','downloading'].includes(availability);syncMic()}
checkNative();
$('native').onclick=async()=>{try{status('Instalando paquete de voz del navegador…');await installBrowserLocal();await checkNative();status(native?'Reconocimiento local instalado.':'No disponible; usa texto.')}catch(e){status(e.message)}};
$('mic').onclick=async()=>{
  if(recognition){recognition.stop?.();return}
  if(speaking||micPending||!state||state.done)return;
  const ticket=revision;micPending=true;syncMic();voiceStatus('Escuchando en tu dispositivo…');
  const callbacks={onText:text=>{if(ticket===revision&&!state.done)$('answer').value=text},onError:e=>{if(ticket===revision)voiceStatus('No se pudo reconocer: '+e)},onEnd:()=>{if(ticket!==revision)return;recognition=null;micPending=false;$('mic').textContent='Hablar (local)';syncMic()}};
  try{
    let handle;
    if(model)handle=await listenVosk(model,callbacks);
    else{const stop=await listenBrowserLocal(callbacks);handle={stop,cancel:stop.cancel}}
    if(ticket!==revision||state.done||!micPending){handle.cancel();return}
    recognition=handle;micPending=false;$('mic').textContent='Terminar turno';syncMic();
  }catch(e){micPending=false;voiceStatus(e.message);syncMic()}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){revision++;cancelMic();voice.stop();speaking=false;syncMic();$('turn').querySelector('[type=submit]').disabled=false}});
window.addEventListener('pagehide',()=>{revision++;cancelMic();voice.stop();model?.terminate();model=null});
window.addEventListener('pageshow',event=>{if(event.persisted){$('pack').disabled=false;checkNative();syncMic()}});
