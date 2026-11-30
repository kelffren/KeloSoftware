import express from 'express';
import {mountMeet} from './meet.mjs';


import {createHmac,timingSafeEqual,createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
const {ADMIN_KEY,APP_SECRET,VERIFY_TOKEN,META_VERSION='v23.0',PORT=3000,SUPABASE_URL,SUPABASE_SERVICE_KEY}=process.env;
function pagesCors(q,s,n){if(q.get('origin')==='https://kelffren.github.io'){s.set('Access-Control-Allow-Origin','https://kelffren.github.io');s.set('Vary','Origin');s.set('Access-Control-Allow-Headers','Authorization, Content-Type');s.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');if(q.method==='OPTIONS')return s.sendStatus(204)}n()}
if(!ADMIN_KEY||ADMIN_KEY.length<24||!SUPABASE_URL||!SUPABASE_SERVICE_KEY) {
 const setup=express();setup.use(pagesCors);setup.get('/health',(_q,s)=>s.json({status:'setup_required'}));setup.get('/',(_q,s)=>s.type('html').send('<meta name="viewport" content="width=device-width"><h1>KELO Software</h1><p>Servidor disponible. Configuración privada pendiente: ADMIN_KEY (24+ caracteres), SUPABASE_URL y SUPABASE_SERVICE_KEY en Render Environment.</p>'));setup.listen(PORT,'0.0.0.0'); 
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
app.get('/webhook',(q,s)=>{if(!APP_SECRET||!VERIFY_TOKEN)return s.sendStatus(503);if(q.query['hub.mode']==='subscribe'&&equal(q.query['hub.verify_token'],VERIFY_TOKEN))return s.send(String(q.query['hub.challenge']));s.sendStatus(403)});
app.post('/webhook',express.raw({type:'application/json',limit:'1mb'}),async(q,s)=>{if(!APP_SECRET||!VERIFY_TOKEN)return s.sendStatus(503);if(!Buffer.isBuffer(q.body)||!equal(q.get('x-hub-signature-256'),'sha256='+createHmac('sha256',APP_SECRET).update(q.body).digest('hex')))return s.sendStatus(403);try{const j=JSON.parse(q.body);for(const e of j.entry||[])for(const c of e.changes||[]){const v=c.value||{},a=v.metadata?.phone_number_id;if(!a||!await accountById(a))continue;for(const [items,direction] of [[v.messages,'in'],[v.message_echoes,'out'],[v.smb_message_echoes,'out']])for(const m of Array.isArray(items)?items:[]){const peer=direction==='in'?m.from:m.to;const ts=Number(m.timestamp);if(typeof m.id!=='string'||!m.id||typeof peer!=='string'||!peer||!Number.isSafeInteger(ts)||ts<=0)continue;await store('messages','on_conflict=account,id',{account:a,id:m.id,peer,body:m.text?.body||m.button?.text||m.interactive?.button_reply?.title||m.interactive?.list_reply?.title||m[m.type]?.caption||'['+(m.type||'unknown')+']',direction,ts},'resolution=ignore-duplicates,return=minimal');}}s.sendStatus(200)}catch{ s.sendStatus(500)}});
app.use(express.json({limit:'32kb'}));app.use(express.static('public'));mountMeet(app,ADMIN_KEY);
app.use('/api',(q,s,n)=>equal(q.get('authorization'),'Bearer '+ADMIN_KEY)?n():s.sendStatus(401));
const wrap=f=>(q,s)=>Promise.resolve().then(()=>f(q,s)).catch(e=>s.status(400).json({error:e.message}));
// Embedded Signup: admin-only until seller-scoped authentication is available.
app.get('/api/whatsapp/signup/config',(q,s)=>{const {META_APP_ID,META_SIGNUP_CONFIG_ID}=process.env;s.json({configured:Boolean(META_APP_ID&&META_SIGNUP_CONFIG_ID&&APP_SECRET&&VERIFY_TOKEN),appId:META_APP_ID||null,configId:META_SIGNUP_CONFIG_ID||null,version:META_VERSION})});
app.post('/api/whatsapp/signup/complete',wrap(async(q,s)=>{
 const {META_APP_ID,META_SIGNUP_CONFIG_ID}=process.env;
 if(!META_APP_ID||!META_SIGNUP_CONFIG_ID||!APP_SECRET||!VERIFY_TOKEN)return s.status(503).json({error:'Embedded Signup no configurado'});
 const {code,wabaId}=q.body; let {phoneId}=q.body;
 if(typeof code!=='string'||!code||code.length>4096||(phoneId!=null&&(typeof phoneId!=='string'||!/^\d+$/.test(phoneId)))||typeof wabaId!=='string'||!/^\d+$/.test(wabaId))throw Error('Invalid signup session');
 const params=new URLSearchParams({client_id:META_APP_ID,client_secret:APP_SECRET,code});
 const response=await fetch('https://graph.facebook.com/'+META_VERSION+'/oauth/access_token?'+params,{signal:AbortSignal.timeout(15000)});
 const result=await response.json();
 if(!response.ok||!result.access_token)return s.status(400).json({error:'Meta rechazó el código de autorización'});
 const token=result.access_token;
 const numbers=[]; let after; const seen=new Set();
 do {const page=await graph(wabaId+'/phone_numbers?fields=id,is_on_biz_app,platform_type&limit=100'+(after?'&after='+encodeURIComponent(after):''),token);numbers.push(...(page.data||[]));after=page.paging?.next?page.paging?.cursors?.after:null;if(after&&seen.has(after))throw Error('Invalid Meta pagination');if(after)seen.add(after);if(seen.size>100)throw Error('Meta pagination limit');}while(after);
 if(!phoneId){const eligible=numbers.filter(n=>n.is_on_biz_app===true&&n.platform_type==='CLOUD_API');if(eligible.length!==1)throw Error('Phone selection required or no eligible coexistence number');phoneId=eligible[0].id;}
 if(!numbers.some(n=>n.id===phoneId))throw Error('Phone not found in WABA');
 const p=await graph(phoneId+'?fields=id,display_phone_number,verified_name,is_on_biz_app,platform_type',token);
 if(p.is_on_biz_app!==true||p.platform_type!=='CLOUD_API')throw Error('Coexistence not verified; no account changes made');
 await graph(wabaId+'/subscribed_apps',token,{});
 await store('accounts','on_conflict=id',{id:phoneId,label:p.display_phone_number||p.verified_name||phoneId,token:seal(token)},'resolution=merge-duplicates,return=minimal');
 s.json({id:phoneId,label:p.display_phone_number||phoneId,subscribed:true,coexistence:p.is_on_biz_app===true&&p.platform_type==='CLOUD_API'});
}));
app.get('/api/accounts',wrap(async(q,s)=>s.json(await store('accounts','select=id,label'))));
app.post('/api/accounts',wrap(async(q,s)=>{if(!APP_SECRET||!VERIFY_TOKEN)return s.status(503).json({error:'Configura APP_SECRET y VERIFY_TOKEN antes de conectar WhatsApp'});const {phoneId,token,wabaId}=q.body;if(!/^\d+$/.test(phoneId)||!/^\d+$/.test(wabaId)||typeof token!=='string'||!token)throw Error('Phone ID, WABA ID and token required');const p=await graph(phoneId+'?fields=id,display_phone_number,verified_name',token);const nums=await graph(wabaId+'/phone_numbers?fields=id&limit=100',token);if(!nums.data?.some(n=>n.id===phoneId))throw Error('Phone not found in WABA');await graph(wabaId+'/subscribed_apps',token,{});await store('accounts','on_conflict=id',{id:phoneId,label:p.display_phone_number||p.verified_name||phoneId,token:seal(token)},'resolution=merge-duplicates,return=minimal');s.json({id:phoneId,label:p.display_phone_number})}));
app.get('/api/accounts/:id/messages',wrap(async(q,s)=>s.json((await store('messages','account='+eq(q.params.id)+'&order=ts.desc&limit=1000')).reverse())));
app.post('/api/accounts/:id/send',wrap(async(q,s)=>{if(!APP_SECRET||!VERIFY_TOKEN)return s.status(503).json({error:'WhatsApp no configurado'});const a=await accountById(q.params.id);const {peer,body}=q.body;if(!a||!/^\d{6,15}$/.test(peer)||typeof body!=='string'||!body.trim()||body.length>4096)throw Error('Invalid message');const blocked=(await store('leads','account='+eq(a.id)+'&peer='+eq(peer)+'&select=opt_out&limit=1'))[0];if(blocked?.opt_out)throw Error('Contact opted out');const last=(await store('messages','select=ts&account='+eq(a.id)+'&peer='+eq(peer)+'&direction=eq.in&order=ts.desc&limit=1'))[0]||{};if(!last.ts||Date.now()/1000-last.ts>=86400)throw Error('Outside 24-hour service window; approved templates required');const j=await graph(a.id+'/messages',unseal(a.token),{messaging_product:'whatsapp',to:peer,type:'text',text:{body}});await store('messages','on_conflict=account,id',{account:a.id,id:j.messages[0].id,peer,body,direction:'out',ts:Math.floor(Date.now()/1000)},'resolution=ignore-duplicates,return=minimal');s.json({id:j.messages[0].id})}));
app.get('/api/crm/:id/leads',wrap(async(q,s)=>{if(!await accountById(q.params.id))throw Error('Account not found');s.json(await store('leads','account='+eq(q.params.id)+'&order=updated_at.desc&limit=1000'))}));
app.post('/api/crm/:id/leads',wrap(async(q,s)=>{const {peer,name='',stage='new',owner='',source='unknown',value_cents=0,probability=0,follow_up=null,opt_out=false}=q.body;if(!await accountById(q.params.id)||typeof peer!=='string'||!/^\\d{6,15}$/.test(peer)||!['new','qualified','proposal','won','lost'].includes(stage)||![name,owner,source].every(v=>typeof v==='string'&&v.length<=200)||!Number.isSafeInteger(value_cents)||value_cents<0||!Number.isInteger(probability)||probability<0||probability>100||typeof opt_out!=='boolean'||(follow_up!==null&&(typeof follow_up!=='string'||!Number.isFinite(Date.parse(follow_up)))))throw Error('Invalid lead');await store('leads','on_conflict=account,peer',{account:q.params.id,peer,name,stage,owner,source,value_cents,probability,follow_up,opt_out,updated_at:new Date().toISOString()},'resolution=merge-duplicates,return=minimal');s.json({saved:true})}));
app.get('/api/crm/:id/history',wrap(async(q,s)=>{if(!await accountById(q.params.id)||typeof q.query.peer!=='string'||!/^\\d{6,15}$/.test(q.query.peer))throw Error('Invalid account or contact');s.json(await store('lead_events','account='+eq(q.params.id)+'&peer='+eq(q.query.peer)+'&order=id.desc&limit=100'))}));
app.get('/health',async(q,s)=>{try{await store('accounts','select=id&limit=1');s.json({status:'ready',whatsappConfigured:Boolean(APP_SECRET&&VERIFY_TOKEN)})}catch{s.status(503).json({status:'database_unavailable'})}});
app.listen(PORT,'0.0.0.0',()=>console.log('KELO Inbox listening on '+PORT));

}
