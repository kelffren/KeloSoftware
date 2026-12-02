import { resolve } from 'node:path';
import { startServer } from '../modules/virtual-office/server/index.mjs';
import {base,pub} from '../site/core/seller-config.js';
async function verifyStaff(token) {
  if(typeof token!=='string' || !token || token.length>8192) return null;
  try {
    const response=await fetch(base+'/auth/v1/user',{headers:{apikey:pub,Authorization:'Bearer '+token},signal:AbortSignal.timeout(6000)});
    if(!response.ok) return null;
    const user=await response.json();
    return user.app_metadata?.kelo_admin===true || user.app_metadata?.kelo_seller===true ? {id:user.id} : null;
  } catch { return null; }
}
const server = await startServer({verifyStaff,host:'0.0.0.0',port:Number(process.env.PORT || 3001),staticDir:resolve('site/oficina'),allowedOrigins:['https://kelffren.github.io', ...(process.env.ALLOWED_ORIGINS || '').split(',').map(s=>s.trim()).filter(Boolean)],accounts:'off',editPolicy:'admins'});
console.log('KELO Office Bridge listening',server.port);
for(const signal of ['SIGTERM','SIGINT']) process.once(signal,async()=>{await server.close();process.exit(0);});
