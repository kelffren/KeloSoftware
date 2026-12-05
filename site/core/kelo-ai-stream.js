// Bounded NDJSON transport; each delta originates from the provider, not a typewriter timer.
export async function readKeloStream(response,onDelta,signal){
 if(!response.ok){const d=await response.json().catch(()=>({}));throw Error(d.error||'Servidor no disponible ('+response.status+')')}
 if(!response.body||!response.headers.get('content-type')?.startsWith('application/x-ndjson'))throw Error('Streaming no disponible');
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',total=0,result=null,text='';
 function line(raw){if(!raw.trim())return;const event=JSON.parse(raw);if(result)throw Error('Evento posterior al cierre');if(event.type==='delta'&&typeof event.text==='string'){if(text.length+event.text.length>6000)throw Error('Respuesta demasiado larga');text+=event.text;onDelta(event.text)}else if(event.type==='done'&&event.result?.text===text)result=event.result;else if(event.type==='error')throw Error(typeof event.message==='string'?event.message:'Respuesta interrumpida');else throw Error('Evento inválido')}
 try{for(;;){signal?.throwIfAborted();const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>128000)throw Error('Respuesta demasiado larga');buffer+=decoder.decode(value,{stream:true});let n;while((n=buffer.indexOf('\n'))>=0){line(buffer.slice(0,n));buffer=buffer.slice(n+1)}}buffer+=decoder.decode();if(buffer.trim())line(buffer);signal?.throwIfAborted();if(!result)throw Error('Respuesta interrumpida');return result}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}
