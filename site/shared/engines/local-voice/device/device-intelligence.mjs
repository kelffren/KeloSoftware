
/** KELO Device Intelligence - clasifica por pruebas reales, no solo RAM declarada (§12). */
export function classifyDevice(f){ // pura, testeable en Node
 if(f.companionAvailable) return 'COMPANION';
 const score=(f.webgpu?3:0)+(f.simd?1:0)+((f.cores||0)>=4?1:0)+((f.storageMB||0)>500?1:0);
 if(f.webgpu && (f.cores||0)>=4 && score>=5) return 'PERFORMANCE';
 if(score>=2) return 'BALANCED';
 return 'ECO';
}
export function configForTier(tier){return {ECO:{asr:'whisper-tiny',dtype:'q8',device:'wasm',maxModels:1},BALANCED:{asr:'whisper-tiny',dtype:'q8',device:'wasm'},PERFORMANCE:{asr:'whisper-tiny',dtype:'q4',device:'webgpu'},COMPANION:{asr:'whisper-tiny',dtype:'q4',device:'webgpu',remote:true}}[tier]}
export async function probeDevice(){
 let webgpu=false; try{ webgpu=!!(navigator.gpu && await navigator.gpu.requestAdapter()) }catch{}
 const simd=WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,26,11]));
 let storageMB=null; try{ const e=await navigator.storage.estimate(); storageMB=Math.round((e.quota||0)/1048576)}catch{}
 const facts={webgpu,simd,cores:navigator.hardwareConcurrency||1,workers:typeof Worker!=='undefined',storageMB,companionAvailable:false};
 return {...facts,tier:classifyDevice(facts),config:configForTier(classifyDevice(facts))};
}
