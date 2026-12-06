// Pre-rendered, original voice clips: one local audio sprite, no synthesis API.
// AudioContext decodes once; offsets map directly to fixed validated response strings.
import {clips,audioFile} from './audio/intent-index.mjs';
export function createVoice(env=globalThis) {
  let context,buffer,source,sequence=0;
  function stop(){sequence++;try{source?.stop()}catch{}source=null}
  async function prepare(){
    const Context=env.AudioContext??env.webkitAudioContext;
    if(!Context)throw Error('Audio no compatible');
    context??=new Context();
    await context.resume();
    if(!buffer){const r=await env.fetch(new URL('./audio/'+audioFile,import.meta.url));if(!r.ok)throw Error('Audio no disponible');buffer=await context.decodeAudioData(await r.arrayBuffer())}
  }
  async function speak(lines,rate=1){
    stop();const ticket=sequence;await prepare();
    for(const line of lines){
      if(ticket!==sequence)return;
      const clip=clips[line];if(!clip)throw Error('Frase sin audio');
      await new Promise(resolve=>{
        source=context.createBufferSource();source.buffer=buffer;source.playbackRate.value=rate;source.connect(context.destination);
        source.onended=resolve;source.start(0,clip[0],clip[1]);
      });
    }
    source=null;
  }
  return {prepare,speak,stop,close(){stop();context?.close().catch(()=>{})}};
}
