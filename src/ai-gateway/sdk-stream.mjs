// Vercel AI SDK (Apache-2.0) provider adapter. No gateway or automatic retries.
// Only server-owned fixed provider URLs are accepted; never accept user URLs or keys here.
const BASES=Object.freeze({groq:'https://api.groq.com/openai/v1'});
export async function streamSdkChat({provider,model,key,messages,fetcher,signal,onDelta}){
 if(!Object.hasOwn(BASES,provider))throw Object.assign(Error('Streaming no disponible'),{status:400});
 const [{streamText},{createOpenAICompatible}]=await Promise.all([import('ai'),import('@ai-sdk/openai-compatible')]);
 signal?.throwIfAborted();
 const abortSignal=AbortSignal.any([AbortSignal.timeout(45000),...(signal?[signal]:[])]);
 const base=BASES[provider];const client=createOpenAICompatible({name:provider,baseURL:base,apiKey:key,fetch:(url,options)=>{
  if(String(url)!==base+'/chat/completions')throw Error('URL no autorizada');
  return fetcher(url,{...options,redirect:'error'});
 }});
 const run=streamText({model:client.chatModel(model),system:messages[0].content,messages:messages.slice(1),maxOutputTokens:350,temperature:0.3,maxRetries:0,abortSignal,onError:()=>{}});
 let text='',usage=null,finished=false;
 for await(const part of run.fullStream){
  abortSignal.throwIfAborted();
  if(part.type==='error')throw part.error;
  if(part.type==='abort')throw Error('Respuesta detenida');
  if(part.type==='text-delta'){
   const delta=part.text;if(typeof delta!=='string'||text.length+delta.length>6000)throw Error('Respuesta demasiado larga');
   text+=delta;await onDelta(delta);
  }
  if(part.type==='finish'){if(!['stop','length'].includes(part.finishReason))throw Error('Respuesta incompleta');finished=true;usage=part.totalUsage;}
 }
 abortSignal.throwIfAborted();if(!finished||!text.trim())throw Error('Respuesta incompleta o vacía');
 return {text,provider,model,usage:{input:usage?.inputTokens??null,output:usage?.outputTokens??null}};
}
