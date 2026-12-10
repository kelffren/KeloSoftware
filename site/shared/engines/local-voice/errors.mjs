
/** Errores tipados / Typed errors - por qué: UI distingue timeout/cancel/modelo sin parsear strings. */
export class KeloVoiceError extends Error{constructor(code,message,cause){super(message);this.name='KeloVoiceError';this.code=code;this.cause=cause}}
export const E={TIMEOUT:'TIMEOUT',ABORTED:'ABORTED',MODEL:'MODEL_LOAD',UNSUPPORTED:'UNSUPPORTED',MIC:'MIC_DENIED',CONSENT:'CONSENT_REQUIRED'};
export async function withTimeout(promise,ms,signal){ // soporta AbortSignal + timeout + perf
 const t0=performance.now(); let timer;
 const timeout=new Promise((_,rej)=>{timer=setTimeout(()=>rej(new KeloVoiceError(E.TIMEOUT,`timeout ${ms}ms`)),ms)});
 const aborted=new Promise((_,rej)=>{if(signal){if(signal.aborted)rej(new KeloVoiceError(E.ABORTED,'aborted')); signal.addEventListener('abort',()=>rej(new KeloVoiceError(E.ABORTED,'aborted')),{once:true})}});
 try{const v=await Promise.race([promise,timeout,aborted]); return {value:v,ms:performance.now()-t0}} finally{clearTimeout(timer)}
}
export function seqFactory(){let n=0; return ()=>++n}
