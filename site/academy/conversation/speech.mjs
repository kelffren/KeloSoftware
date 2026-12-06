// Local-only speech adapters. Never call the default browser recognition service:
// it can send audio to a remote provider. Missing local support means text remains available.
export async function browserLocalStatus(env=globalThis) {
  const Recognition=env.SpeechRecognition??env.webkitSpeechRecognition;
  if (!Recognition || typeof Recognition.available!=='function') return 'unsupported';
  try {
    if (!('processLocally' in new Recognition())) return 'unsupported';
    return await Recognition.available({langs:['en-US'],processLocally:true});
  } catch { return 'unsupported'; }
}
export async function installBrowserLocal(env=globalThis) {
  const Recognition=env.SpeechRecognition??env.webkitSpeechRecognition;
  if (!Recognition || typeof Recognition.install!=='function') return false;
  const status=await browserLocalStatus(env);
  if (!['downloadable','downloading','available'].includes(status)) return false;
  return status==='available' || await Recognition.install({langs:['en-US'],processLocally:true});
}
/** Start a single turn after a fresh availability check. Always abort/release on timeout. */
export async function listenBrowserLocal({env=globalThis,onText,onEnd,onError}) {
  if (await browserLocalStatus(env)!=='available') throw Error('Reconocimiento local no instalado');
  const Recognition=env.SpeechRecognition??env.webkitSpeechRecognition, r=new Recognition();
  r.lang='en-US';r.processLocally=true;r.continuous=false;r.interimResults=false;
  if(r.processLocally!==true)throw Error('No se puede garantizar el modo local');
  let ended=false,timer;
  const finish=()=>{if(ended)return;ended=true;clearTimeout(timer);onEnd?.()};
  r.onresult=e=>{if(!ended)onText?.(e.results[e.resultIndex][0].transcript)};
  r.onerror=e=>{if(!ended)onError?.(e.error);finish()};
  r.onend=finish;
  // A normal end requests the final transcript; cancel discards pending results.
  const cancel=()=>{if(ended)return;try{r.abort()}finally{finish()}};
  const stop=()=>{if(ended)return;try{r.stop();clearTimeout(timer);timer=setTimeout(cancel,3000)}catch{cancel()}};
  stop.cancel=cancel;
  try{r.start();timer=setTimeout(cancel,20000)}catch(e){finish();throw e}
  return stop;
}
/** Vosk-browser adapter for a reviewed, same-origin pack built by prepare-conversation-voice.py.
 * It never downloads from third-party origins. User explicitly prepares the pack first.
 */
export async function loadVosk({base=new URL('./voice-pack/',import.meta.url),env=globalThis}={}) {
  if(base.origin!==env.location.origin)throw Error('El paquete de voz debe ser local');
  const manifest=await (await env.fetch(new URL('manifest.json',base),{cache:'no-store'})).json();
  if(manifest.version!==1)throw Error('Paquete de voz no compatible');
  if(!env.Vosk){
    await new Promise((resolve,reject)=>{
      const script=env.document.createElement('script');
      script.src=new URL('vosk.js',base).href;script.onload=resolve;script.onerror=()=>reject(Error('Motor de voz no disponible'));
      env.document.head.append(script);
    });
  }
  // Worker accepts a same-origin URL and caches the unpacked acoustic model.
  const model=new env.Vosk.Model(new URL('model.tar.gz',base).href,-1);
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{model.terminate();reject(Error('Tiempo de carga agotado'))},120000);
    model.on('load',m=>{clearTimeout(timer);if(m.result)resolve();else{model.terminate();reject(Error('Modelo no cargado'))}});
    model.on('error',m=>{clearTimeout(timer);model.terminate();reject(Error(String(m.error??'Error Vosk')))});
  });
  return model;
}
/** Convert microphone PCM to text using a local worker; no recordings retained. */
export async function listenVosk(model,{env=globalThis,onText,onEnd,onError}) {
  const AudioContext=env.AudioContext??env.webkitAudioContext;
  const ctx=new AudioContext(); let stream,node,source,rec,timer,finishing=false,closed=false;
  const cleanup=()=>{
    if(closed)return;closed=true;clearTimeout(timer);
    node?.disconnect();source?.disconnect();stream?.getTracks().forEach(t=>t.stop());
    rec?.remove();ctx.close().catch(()=>{});onEnd?.();
  };
  try {
    await ctx.resume();
    stream=await env.navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
    rec=new model.KaldiRecognizer(ctx.sampleRate);
    source=ctx.createMediaStreamSource(stream);
    // ScriptProcessor is POC-compatible; replace with AudioWorklet after mobile validation.
    node=ctx.createScriptProcessor(4096,1,1);
    const mute=ctx.createGain();mute.gain.value=0;node.connect(mute);mute.connect(ctx.destination);
    rec.on('result',m=>{if(closed)return;const text=m.result?.text;if(text){onText?.(text);cleanup()}else if(finishing)cleanup()});
    rec.on('error',m=>{onError?.(m.error??'Vosk');cleanup()});
    node.onaudioprocess=e=>{if(!finishing&&!closed)try{rec.acceptWaveform(e.inputBuffer)}catch(err){onError?.(err.message);cleanup()}};
    source.connect(node);
    const stop=()=>{if(closed||finishing)return;finishing=true;clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());rec.retrieveFinalResult();timer=setTimeout(cleanup,3000)};
    timer=setTimeout(stop,20000);
    // Cancellation discards results: useful when exiting a session.
    return {stop,cancel:cleanup};
  } catch(e) {cleanup();throw e}
}
