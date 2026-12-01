import { resolve } from 'node:path';
import { startServer } from '../modules/virtual-office/server/index.mjs';
const server = await startServer({host:'0.0.0.0',port:Number(process.env.PORT || 3001),staticDir:resolve('site/oficina'),allowedOrigins:['https://kelffren.github.io', ...(process.env.ALLOWED_ORIGINS || '').split(',').map(s=>s.trim()).filter(Boolean)],accounts:'off',editPolicy:'admins'});
console.log('KELO Office Bridge listening',server.port);
for(const signal of ['SIGTERM','SIGINT']) process.once(signal,async()=>{await server.close();process.exit(0);});
