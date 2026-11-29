import express from 'express';


import {createHmac,timingSafeEqual,createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
const {ADMIN_KEY,APP_SECRET,VERIFY_TOKEN,META_VERSION='v23.0',PORT=3000,SUPABASE_URL,SUPABASE_SERVICE_KEY}=process.env;
function pagesCors(q,s,n){if(q.get('origin')==='https://kelffren.github.io'){s.set('Access-Control-Allow-Origin','https://kelffren.github.io');s.set('Vary','Origin');s.set('Access-Control-Allow-Headers','Authorization, Content-Type');s.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');if(q.method==='OPTIONS')return s.sendStatus(204)}n()}
if(!ADMIN_KEY||ADMIN_KEY.length<24||!APP_SECRET||!VERIFY_TOKEN||!SUPABASE_URL||!SUPABASE_SERVICE_KEY) {
 const setup=express();setup.use(pagesCors);setup.get('/health',(_q,s)=>s.json({status:'setup_required'}));setup.get('/',(_q,s)=>s.type('html').send('<meta name="viewport" content="width=device-width"><h1>KELO Software</h1><p>Servidor disponible. Configuración privada pendiente: ADMIN_KEY, APP_SECRET, VERIFY_TOKEN, SUPABASE_URL y SUPABASE_SERVICE_KEY en Render Environment.</p>'));setup.listen(PORT,'0.0.0.0'); 
} else {
async function store(table,query='',body,prefer='return=minimal'){const r=await fetch(SUPABASE_URL+'/rest/v1/kelo_'+table+'?'+query,{method:body?'POST':'GET',headers:{apikey:SUPABASE_SERVICE_KEY,...(SUPABASE_SERVICE_KEY.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+SUPABASE_SERVICE_KEY}),'Content-Type':'application/json',Prefer:prefer},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Database unavailable: '+r.status);return r.status===204||r.headers.get('content-length')==='0'?null:await r.text().then(t=>t?JSON.parse(t):null)}
const eq=v=>'eq.'+encodeURIComponent(v);
const accountById=async id=>(await store('accounts','id='+eq(id)+'&limit=1'))[0];
const key=createHash('sha256').update(ADMIN_KEY).digest();
function seal(s){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);return Buffer.concat([iv,c.update(s,'utf8'),c.final(),c.getAuthTag()]).toString('base64')}
function unseal(s){const b=Buffer.from(s,'base64'),c=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));c.setAuthTag(b.subarray(-16));return Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString()}
function equal(a,b){const x=Buffer.from(a||''),y=Buffer.from(b||'');return x.length===y.length&&timingSafeEqual(x,y)}
async function graph(path,token,body){const r=await fetch('https://graph.facebook.com/'+META_VERSION+'/'+path,{headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});const j=await r.json();if(!r.ok)throw Error(j.error?.message||'Meta request failed');return j}
const app=express();app.use(pagesCors);app.disable('x-powered-by');
app.get('/webhook',(q,s)=>{if(q.query['hub.mode']==='subscribe'&&equal(q.query['hub.verify_token'],VERIFY_TOKEN))return s.send(String(q.query['hub.challenge']));s.sendStatus(403)});
app.post('/webhook',express.raw({type:'application/json',limit:'1mb'}),async(q,s)=>{if(!Buffer.isBuffer(q.body)||!equal(q.get('x-hub-signature-256'),'sha256='+createHmac('sha256',APP_SECRET).update(q.body).digest('hex')))return s.sendStatus(403);try{const j=JSON.parse(q.body);for(const e of j.entry||[])for(const c of e.changes||[]){const v=c.value||{},a=v.metadata?.phone_number_id;if(!a||!await accountById(a))continue;for(const m of v.messages||[])await store('messages','on_conflict=account,id',{account:a,id:m.id,peer:m.from,body:m.text?.body||'['+m.type+']',direction:'in',ts:Number(m.timestamp)},'resolution=ignore-duplicates,return=minimal');}s.sendStatus(200)}catch{ s.sendStatus(500)}});
app.use(express.json({limit:'32kb'}));app.use(express.static('public'));
app.use('/api',(q,s,n)=>equal(q.get('authorization'),'Bearer '+ADMIN_KEY)?n():s.sendStatus(401));
const wrap=f=>(q,s)=>Promise.resolve().then(()=>f(q,s)).catch(e=>s.status(400).json({error:e.message}));
app.get('/api/accounts',wrap(async(q,s)=>s.json(await store('accounts','select=id,label'))));
app.post('/api/accounts',wrap(async(q,s)=>{const {phoneId,token,wabaId}=q.body;if(!/^\d+$/.test(phoneId)||!/^\d+$/.test(wabaId)||typeof token!=='string'||!token)throw Error('Phone ID, WABA ID and token required');const p=await graph(phoneId+'?fields=id,display_phone_number,verified_name',token);const nums=await graph(wabaId+'/phone_numbers?fields=id&limit=100',token);if(!nums.data?.some(n=>n.id===phoneId))throw Error('Phone not found in WABA');await graph(wabaId+'/subscribed_apps',token,{});await store('accounts','on_conflict=id',{id:phoneId,label:p.display_phone_number||p.verified_name||phoneId,token:seal(token)},'resolution=merge-duplicates,return=minimal');s.json({id:phoneId,label:p.display_phone_number})}));
app.get('/api/accounts/:id/messages',wrap(async(q,s)=>s.json((await store('messages','account='+eq(q.params.id)+'&order=ts.desc&limit=1000')).reverse())));
app.post('/api/accounts/:id/send',wrap(async(q,s)=>{const a=await accountById(q.params.id);const {peer,body}=q.body;if(!a||!/^\d{6,15}$/.test(peer)||typeof body!=='string'||!body.trim()||body.length>4096)throw Error('Invalid message');const last=(await store('messages','select=ts&account='+eq(a.id)+'&peer='+eq(peer)+'&direction=eq.in&order=ts.desc&limit=1'))[0]||{};if(!last.ts||Date.now()/1000-last.ts>=86400)throw Error('Outside 24-hour service window; approved templates required');const j=await graph(a.id+'/messages',unseal(a.token),{messaging_product:'whatsapp',to:peer,type:'text',text:{body}});await store('messages','on_conflict=account,id',{account:a.id,id:j.messages[0].id,peer,body,direction:'out',ts:Math.floor(Date.now()/1000)},'resolution=ignore-duplicates,return=minimal');s.json({id:j.messages[0].id})}));
app.get('/health',async(q,s)=>{try{await store('accounts','select=id&limit=1');s.json({status:'ready'})}catch{s.status(503).json({status:'database_unavailable'})}});
app.listen(PORT,'0.0.0.0',()=>console.log('KELO Inbox listening on '+PORT));

}
