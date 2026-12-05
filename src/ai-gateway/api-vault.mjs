import {createCipheriv,createDecipheriv,hkdfSync,randomBytes,randomUUID} from 'node:crypto';
export const PROVIDERS=['groq','cloudflare','gemini','sambanova','cohere','nvidia','ibm','horde','other'];
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const bad=(message,status=400)=>Object.assign(Error(message),{status});
export function createVaultCipher(secret){
 if(typeof secret!=='string'||secret.length<24)throw Error('Missing vault encryption key');
 const key=Buffer.from(hkdfSync('sha256',secret,Buffer.from('kelo-api-vault-v1'),Buffer.from('credentials'),32));
 const aad=(owner,id)=>Buffer.from(owner+':'+id);
 return {seal(value,owner,id){const iv=randomBytes(12);const c=createCipheriv('aes-256-gcm',key,iv);c.setAAD(aad(owner,id));return 'v1.'+Buffer.concat([iv,c.update(value,'utf8'),c.final(),c.getAuthTag()]).toString('base64')},
 open(value,owner,id){if(!value.startsWith('v1.'))throw Error('Unknown vault version');const b=Buffer.from(value.slice(3),'base64');const d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));d.setAAD(aad(owner,id));d.setAuthTag(b.subarray(-16));return Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString('utf8')}};
}
const publicRow=({id,provider,label,model,account_ref,enabled,updated_at})=>({id,provider,label,model,account_ref,enabled,updated_at});
export function createApiVault({store,cipher,now=Date.now}){
 const ownerQuery=owner=>{if(!uuid.test(owner))throw bad('Sesión inválida',403);return 'owner=eq.'+owner};
 async function rows(owner,id){return await store.read(ownerQuery(owner)+(id?'&id=eq.'+id:'')+'&limit=100')||[]}
 async function owned(owner,id){if(typeof id!=='string'||!uuid.test(id))throw bad('Identificador inválido');const row=(await rows(owner,id))[0];if(!row)throw bad('Llave no encontrada',404);return row}
 async function save(owner,body){
  const provider=body?.provider, label=typeof body?.label==='string'?body.label.trim():'', model=typeof body?.model==='string'?body.model.trim():'', account=typeof body?.account_ref==='string'?body.account_ref.trim():'';
  const key=typeof body?.key==='string'?body.key.trim():'';
  if(!PROVIDERS.includes(provider)||!label||label.length>120||model.length>200||account.length>200||key.length>8000)throw bad('Datos inválidos');
  const previous=body?.id?await owned(owner,body.id):null;
  if(!previous&&(await rows(owner)).length>=100)throw bad('Baúl lleno',409);
  if(!key&&!previous)throw bad('Introduce la llave');
  const enabled=body?.enabled===true;
  if(enabled&&(!body.free_confirmed||provider==='other'||provider==='horde'||!model||provider==='cloudflare'&&!/^[a-f0-9]{32}$/i.test(account)||provider==='ibm'&&!uuid.test(account)))throw bad('Confirma plan gratuito y completa modelo y datos de cuenta. Horde anónimo no requiere activación.');
  if(previous&&previous.provider!==provider&&!key)throw bad('Cambiar proveedor requiere una llave nueva');
  const id=previous?.id||randomUUID();const row={id,owner,provider,label,model,account_ref:account,enabled,updated_at:new Date(now()).toISOString(),sealed:key?cipher.seal(key,owner,id):previous.sealed};
  if(previous)await store.update(ownerQuery(owner)+'&id=eq.'+id,row);else await store.insert(row);
  return publicRow(row);
 }
 return {list:async owner=>(await rows(owner)).map(publicRow),save,async reveal(owner,id){const r=await owned(owner,id);return {key:cipher.open(r.sealed,owner,id)}},async remove(owner,id){await owned(owner,id);await store.remove(ownerQuery(owner)+'&id=eq.'+id);return {ok:true}},async config(){const result={};for(const r of await store.read('enabled=eq.true&limit=8')||[]){if(!PROVIDERS.includes(r.provider)||r.provider==='other'||r.provider==='horde')continue;const prefix='KELO_AI_'+r.provider.toUpperCase();try{result[prefix+'_KEY']=cipher.open(r.sealed,r.owner,r.id);result[prefix+'_MODEL']=r.model;result[prefix+'_FREE_APPROVED']='1';if(r.provider==='cloudflare')result.KELO_AI_CLOUDFLARE_ACCOUNT=r.account_ref;if(r.provider==='ibm')result.KELO_AI_IBM_PROJECT=r.account_ref}catch{/* invalid ciphertext fails closed */}}return result}};
}
export function mountApiVault(app,{vault,lookupUser,ownerId}){
 const hits=new Map();
 const auth=async(q,s,next)=>{s.set('Cache-Control','no-store, private');s.set('Pragma','no-cache');const token=q.get('authorization')||'';if(!token.startsWith('Bearer '))return s.sendStatus(401);try{const u=await lookupUser(token.slice(7));if(!u?.id)return s.sendStatus(401);if(u.app_metadata?.kelo_admin!==true||(ownerId&&u.id!==ownerId))return s.sendStatus(403);q.vaultOwner=u.id;next()}catch{return s.sendStatus(503)}};
 const handler=fn=>async(q,s)=>{try{s.json(await fn(q))}catch(e){const status=[400,403,404,409,429].includes(e.status)?e.status:503;s.status(status).json({error:status===503?'Baúl no disponible o conexión duplicada. No se ha confirmado el cambio.':e.message})}};
 function limit(owner){const t=Date.now();for(const [id,h] of hits)if(h.until<t)hits.delete(id);const h=hits.get(owner)||{count:0,until:t+60000};if(++h.count>12)throw bad('Demasiadas operaciones; reintenta en un minuto',429);hits.set(owner,h)}
 app.get('/vault-api/list',auth,handler(q=>vault.list(q.vaultOwner)));
 app.post('/vault-api/save',auth,handler(q=>{limit(q.vaultOwner);return vault.save(q.vaultOwner,q.body)}));
 app.post('/vault-api/reveal',auth,handler(q=>{limit(q.vaultOwner);return vault.reveal(q.vaultOwner,q.body?.id)}));
 app.post('/vault-api/remove',auth,handler(q=>{limit(q.vaultOwner);return vault.remove(q.vaultOwner,q.body?.id)}));
}
