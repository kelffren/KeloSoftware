// No application auth, API keys, CRM reads, or remote inference calls.
const MODEL='onnx-community/SmolLM2-135M-Instruct-ONNX-MHA';
let generator=null,busy=false;
self.onmessage=async({data})=>{
 if(busy)return;
 const messages=data?.messages;
 if(!Array.isArray(messages)||messages.length<1||messages.length>7||messages.some(m=>!['user','assistant'].includes(m?.role)||typeof m.content!=='string'||m.content.length>4000)||messages.at(-1).role!=='user'){self.postMessage({type:'error',text:'Mensaje inválido'});return;}
 busy=true;
 try{
  if(!generator){
   self.postMessage({type:'status',text:'Descargando motor y modelo…'});
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2');
   env.allowLocalModels=false;env.useBrowserCache=true;env.backends.onnx.wasm.numThreads=1;
   generator=await pipeline('text-generation',MODEL,{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress'&&typeof p.progress==='number')self.postMessage({type:'status',text:'Descargando '+String(p.file||'modelo').split('/').at(-1)+' · '+Math.round(p.progress)+'%'});}});
  }
  self.postMessage({type:'status',text:'Generando respuesta local…'});
  const result=await generator(messages,{max_new_tokens:96,do_sample:false,return_full_text:false});
  const generated=result?.[0]?.generated_text;
  const text=typeof generated==='string'?generated:Array.isArray(generated)?generated.at(-1)?.role==='assistant'?generated.at(-1).content:null:null;
  if(typeof text!=='string'||!text.trim())throw Error('El modelo no devolvió texto');
  self.postMessage({type:'result',text:text.trim()});
 }catch(e){generator=null;self.postMessage({type:'error',text:String(e?.message||'Error de inferencia')});}
 finally{busy=false;}
};
