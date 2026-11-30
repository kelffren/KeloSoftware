// Experimental content-defined chunking; not FastCDC. Public build assets only.
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const gear=Uint32Array.from({length:256},(_,i)=>{let x=(i+1)*2654435761>>>0;x^=x>>>16;x=Math.imul(x,0x85ebca6b);return (x^(x>>>13))>>>0});
export function chunk(input,{min=16384,avg=65536,max=262144}={}){
 if(!Number.isSafeInteger(min)||!Number.isSafeInteger(avg)||!Number.isSafeInteger(max)||min<1||avg<min||max<avg||avg>2**30||(avg&(avg-1)))throw Error('Invalid chunk bounds');
 const b=Buffer.from(input),out=[];let start=0,h=0;
 for(let i=0;i<b.length;i++){h=((h<<1)+gear[b[i]])>>>0;const n=i-start+1;if(n>=min&&((h&(avg-1))===0||n>=max)){const data=b.subarray(start,i+1);out.push({hash:sha(data),bytes:data.length,data});start=i+1;h=0;}}
 if(start<b.length){const data=b.subarray(start);out.push({hash:sha(data),bytes:data.length,data});}return out;
}
export function plan(previous,next,options){const old=chunk(previous,options),fresh=chunk(next,options),known=new Set(old.map(c=>c.hash)),missing=new Map();for(const c of fresh)if(!known.has(c.hash))missing.set(c.hash,c);return {hash:sha(next),bytes:next.length,chunks:fresh.map(({hash,bytes})=>({hash,bytes})),missing,transferBytes:[...missing.values()].reduce((s,c)=>s+c.bytes,0)};}
export function assemble(manifest,objects){const parts=manifest.chunks.map(c=>{const b=objects.get(c.hash);if(!b||b.length!==c.bytes||sha(b)!==c.hash)throw Error('Missing or corrupt chunk');return b;});const result=Buffer.concat(parts);if(result.length!==manifest.bytes||sha(result)!==manifest.hash)throw Error('Invalid reconstructed resource');return result;}
