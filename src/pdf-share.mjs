import {randomBytes} from 'node:crypto';
export function createPdfShares({clock=Date.now,maxBytes=32*1024*1024,maxFile=5*1024*1024,maxPerUser=4}={}){
 const entries=new Map();let total=0;
 function remove(key){const x=entries.get(key);if(x){total-=x.bytes.length;entries.delete(key)}}
 function sweep(){for(const [key,x] of entries)if(x.expires<=clock())remove(key)}
 return {put(owner,bytes,minutes){sweep();if(!Buffer.isBuffer(bytes)||bytes.length>maxFile||bytes.subarray(0,5).toString()!=='%PDF-')throw Error('PDF inválido o superior a 5 MB');if(![15,60,1440].includes(minutes))throw Error('Caducidad inválida');if([...entries.values()].filter(x=>x.owner===owner).length>=maxPerUser||total+bytes.length>maxBytes)throw Error('Capacidad temporal agotada');const key=randomBytes(32).toString('hex'),expires=clock()+minutes*60000;entries.set(key,{owner,bytes:Buffer.from(bytes),expires});total+=bytes.length;return {key,expires}},get(key){sweep();return entries.get(key)},revoke(owner,key){sweep();if(entries.get(key)?.owner!==owner)return false;remove(key);return true},sweep};
}
export function mountPdfShare(app,{lookupUser,raw,shares=createPdfShares()}){
 const timer=setInterval(()=>shares.sweep(),60000);timer.unref?.();
 async function authorized(q){const token=q.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return null;const u=await lookupUser(token);return u?.id&&(u.app_metadata?.kelo_admin===true||u.app_metadata?.kelo_seller===true)?u.id:null}
 app.post('/pdf-api/share',async(q,s,next)=>{try{q.pdfOwner=await authorized(q);if(!q.pdfOwner)return s.sendStatus(401);next()}catch{return s.sendStatus(503)}},raw, (q,s)=>{try{const x=shares.put(q.pdfOwner,q.body,Number(q.query.minutes));s.set('Cache-Control','no-store').json({key:x.key,expires:x.expires})}catch(e){s.status(400).json({error:e.message})}});
 app.post('/pdf-api/revoke/:key',async(q,s)=>{try{const owner=await authorized(q);if(!owner)return s.sendStatus(401);s.sendStatus(shares.revoke(owner,q.params.key)?204:404)}catch{s.sendStatus(503)}});
 app.get('/pdf-api/download/:key',(q,s)=>{const x=shares.get(q.params.key);s.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"});if(!x)return s.sendStatus(404);s.type('application/pdf').attachment('KELO-document.pdf').send(x.bytes)});
}
