import express from 'express';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {createHmac,timingSafeEqual,createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
const {ADMIN_KEY,APP_SECRET,VERIFY_TOKEN,META_VERSION='v23.0',PORT=3000}=process.env;
if(!ADMIN_KEY||ADMIN_KEY.length<24||!APP_SECRET||!VERIFY_TOKEN) {
 const setup=express();setup.get('/health',(_q,s)=>s.json({status:'setup_required'}));setup.get('/',(_q,s)=>s.type('html').send('<meta name="viewport" content="width=device-width"><h1>KELO Software</h1><p>Servidor disponible. Configuración privada pendiente: ADMIN_KEY, APP_SECRET y VERIFY_TOKEN en Render Environment.</p>'));setup.listen(PORT,'0.0.0.0'); 
} else {
mkdirSync('data',{recursive:true}); const db=new DatabaseSync('data/inbox.sqlite');
db.exec("PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,label TEXT NOT NULL,token TEXT NOT NULL); CREATE TABLE IF NOT EXISTS messages(account TEXT NOT NULL,id TEXT NOT NULL,peer TEXT NOT NULL,body TEXT,direction TEXT,ts INTEGER,PRIMARY KEY(account,id));");
const key=createHash('sha256').update(ADMIN_KEY).digest();
function seal(s){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);return Buffer.concat([iv,c.update(s,'utf8'),c.final(),c.getAuthTag()]).toString('base64')}
function unseal(s){const b=Buffer.from(s,'base64'),c=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));c.setAuthTag(b.subarray(-16));return Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString()}
function equal(a,b){const x=Buffer.from(a||''),y=Buffer.from(b||'');return x.length===y.length&&timingSafeEqual(x,y)}
async function graph(path,token,body){const r=await fetch('https://graph.facebook.com/'+META_VERSION+'/'+path,{headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});const j=await r.json();if(!r.ok)throw Error(j.error?.message||'Meta request failed');return j}
const app=express();app.disable('x-powered-by');
app.get('/webhook',(q,s)=>{if(q.query['hub.mode']==='subscribe'&&equal(q.query['hub.verify_token'],VERIFY_TOKEN))return s.send(String(q.query['hub.challenge']));s.sendStatus(403)});
app.post('/webhook',express.raw({type:'application/json',limit:'1mb'}),(q,s)=>{if(!Buffer.isBuffer(q.body)||!equal(q.get('x-hub-signature-256'),'sha256='+createHmac('sha256',APP_SECRET).update(q.body).digest('hex')))return s.sendStatus(403);try{const j=JSON.parse(q.body);for(const e of j.entry||[])for(const c of e.changes||[]){const v=c.value||{},a=v.metadata?.phone_number_id;if(!db.prepare('SELECT id FROM accounts WHERE id=?').get(a||''))continue;for(const m of v.messages||[])db.prepare('INSERT OR IGNORE INTO messages VALUES(?,?,?,?,?,?)').run(a,m.id,m.from,m.text?.body||'['+m.type+']','in',Number(m.timestamp));}s.sendStatus(200)}catch{ s.sendStatus(500)}});
app.use(express.json({limit:'32kb'}));app.use(express.static('public'));
app.use('/api',(q,s,n)=>equal(q.get('authorization'),'Bearer '+ADMIN_KEY)?n():s.sendStatus(401));
const wrap=f=>(q,s)=>Promise.resolve().then(()=>f(q,s)).catch(e=>s.status(400).json({error:e.message}));
app.get('/api/accounts',(q,s)=>s.json(db.prepare('SELECT id,label FROM accounts').all()));
app.post('/api/accounts',wrap(async(q,s)=>{const {phoneId,token,wabaId}=q.body;if(!/^\d+$/.test(phoneId)||!/^\d+$/.test(wabaId)||typeof token!=='string'||!token)throw Error('Phone ID, WABA ID and token required');const p=await graph(phoneId+'?fields=id,display_phone_number,verified_name',token);const nums=await graph(wabaId+'/phone_numbers?fields=id&limit=100',token);if(!nums.data?.some(n=>n.id===phoneId))throw Error('Phone not found in WABA');await graph(wabaId+'/subscribed_apps',token,{});db.prepare('INSERT INTO accounts VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET label=excluded.label,token=excluded.token').run(phoneId,p.display_phone_number||p.verified_name||phoneId,seal(token));s.json({id:phoneId,label:p.display_phone_number})}));
app.get('/api/accounts/:id/messages',wrap((q,s)=>s.json(db.prepare('SELECT * FROM messages WHERE account=? ORDER BY ts DESC LIMIT 1000').all(q.params.id).reverse())));
app.post('/api/accounts/:id/send',wrap(async(q,s)=>{const a=db.prepare('SELECT * FROM accounts WHERE id=?').get(q.params.id);const {peer,body}=q.body;if(!a||!/^\d{6,15}$/.test(peer)||typeof body!=='string'||!body.trim()||body.length>4096)throw Error('Invalid message');const last=db.prepare("SELECT max(ts) AS ts FROM messages WHERE account=? AND peer=? AND direction='in'").get(a.id,peer);if(!last.ts||Date.now()/1000-last.ts>=86400)throw Error('Outside 24-hour service window; approved templates required');const j=await graph(a.id+'/messages',unseal(a.token),{messaging_product:'whatsapp',to:peer,type:'text',text:{body}});db.prepare('INSERT OR IGNORE INTO messages VALUES(?,?,?,?,?,?)').run(a.id,j.messages[0].id,peer,body,'out',Math.floor(Date.now()/1000));s.json({id:j.messages[0].id})}));
app.listen(PORT,'0.0.0.0',()=>console.log('KELO Inbox listening on '+PORT));

}
