import {createApiVault,createVaultCipher,mountApiVault} from './src/ai-gateway/api-vault.mjs';
import {mountSalesCoach} from './src/ai-gateway/sales-coach.mjs';
import {mountAcademyTutor} from './src/ai-gateway/academy-tutor.mjs';
import {mountToolBridge} from './src/ai-gateway/tool-bridge.mjs';
import {mountComputerPower} from './src/computer-power.mjs';
import {mountRemoteDesk} from './src/remote-desk.mjs';
import express from 'express';
import {mountMeet} from './meet.mjs';
import {mountPvp} from './src/pvp/http.mjs';
import {mountRpg} from './src/rpg/http.mjs';
import {mountLibrary,resolveWhatsappUrl,createEmailSender} from './src/library/delivery.mjs';
import {mountSequence,createSequenceAppsScriptSender} from './src/library/sequence.mjs';
import {fetchTableSecret,resolveLibrarySecret} from './src/library/secret.mjs';
import {readFileSync} from 'node:fs';


import {createHmac,timingSafeEqual,createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
import {sealSecret,openSecret} from './src/whatsapp/credentials.mjs';
import {authorizeSignup} from './src/whatsapp/permissions.mjs';
import {createSessionStore} from './src/whatsapp/sessions.mjs';
import {handleWebhook,mountWhatsappSignup,webhookIngest} from './src/whatsapp/http.mjs';
import {nextStatus} from './src/whatsapp/parser.mjs';
import {mountInstagramGate} from './src/instagram/gate.mjs';
import {mountBufferMuse} from './src/publish/buffermuse.mjs';
import {mountSubirVideo} from './src/publish/subir-video.mjs';
import {mountLinkClicks,summarizeClicks} from './src/link-clicks/clicks.mjs';
const {ADMIN_KEY,APP_SECRET,VERIFY_TOKEN,META_VERSION='v23.0',PORT=3000,SUPABASE_URL,SUPABASE_SERVICE_KEY}=process.env;
const PAGES_ORIGINS=new Set(['https://kelffren.github.io','https://keloacademy.com','https://www.keloacademy.com']);
function pagesCors(q,s,n){const o=q.get('origin');if(PAGES_ORIGINS.has(o)){s.set('Access-Control-Allow-Origin',o);s.set('Vary','Origin');s.set('Access-Control-Allow-Headers','Authorization, Content-Type, X-Meet-Participant, X-Meet-Session');s.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');if(q.method==='OPTIONS')return s.sendStatus(204)}n()}
if(!ADMIN_KEY||ADMIN_KEY.length<24||!SUPABASE_URL||!SUPABASE_SERVICE_KEY) {
 const setup=express();setup.use(pagesCors);setup.get('/health',(_q,s)=>s.json({status:'setup_required'}));setup.get('/',(_q,s)=>s.type('html').send('<meta name="viewport" content="width=device-width"><h1>KELO Software</h1><p>Servidor disponible. Configuración privada pendiente: ADMIN_KEY (24+ caracteres), SUPABASE_URL y SUPABASE_SERVICE_KEY en Render Environment.</p>'));setup.listen(PORT,'0.0.0.0'); 
} else {
async function store(table,query='',body,prefer='return=minimal'){const r=await fetch(SUPABASE_URL+'/rest/v1/kelo_'+table+'?'+query,{method:body?'POST':'GET',headers:{apikey:SUPABASE_SERVICE_KEY,...(SUPABASE_SERVICE_KEY.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+SUPABASE_SERVICE_KEY}),'Content-Type':'application/json',Prefer:prefer},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Database unavailable: '+r.status);return r.status===204||r.headers.get('content-length')==='0'?null:await r.text().then(t=>t?JSON.parse(t):null)}
const eq=v=>'eq.'+encodeURIComponent(v);
const accountById=async id=>(await store('accounts','id='+eq(id)+'&limit=1'))[0];
const cryptoKeys={adminKey:ADMIN_KEY,dataKey:process.env.WHATSAPP_DATA_KEY||''};
function seal(s){return sealSecret(s,cryptoKeys)}
function unseal(s){return openSecret(s,cryptoKeys)}
function equal(a,b){const x=Buffer.from(a||''),y=Buffer.from(b||'');return x.length===y.length&&timingSafeEqual(x,y)}
async function graph(path,token,body){const r=await fetch('https://graph.facebook.com/'+META_VERSION+'/'+path,{headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});const j=await r.json();if(!r.ok)throw Error(j.error?.message||'Meta request failed');return j}
const app=express();app.use(pagesCors);app.disable('x-powered-by');
app.get('/webhook',(q,s)=>{if(!APP_SECRET||!VERIFY_TOKEN)return s.sendStatus(503);if(q.query['hub.mode']==='subscribe'&&equal(q.query['hub.verify_token'],VERIFY_TOKEN))return s.send(String(q.query['hub.challenge']));s.sendStatus(403)});
const syncMemory=new Set();
async function saveMessage(item){const found=await store('messages','account='+eq(item.account)+'&id='+eq(item.id)+'&select=id&limit=1');if(Array.isArray(found)&&found.length)return 'duplicate';const minimal={account:item.account,id:item.id,peer:item.peer,body:item.body,direction:item.direction,ts:item.ts||0};const rich={...minimal,source:item.source||null,message_type:item.messageType||null,referral:item.referral||null};try{await store('messages','on_conflict=account,id',rich,'resolution=ignore-duplicates,return=minimal')}catch(e){if(!String(e.message).includes('400')&&!String(e.message).includes('404'))throw e;await store('messages','on_conflict=account,id',minimal,'resolution=ignore-duplicates,return=minimal')}return 'saved'}
async function saveStatus(status){if(!['sent','delivered','read','failed'].includes(status.status))return;let current=null;try{const rows=await store('messages','account='+eq(status.account)+'&id='+eq(status.id)+'&select=delivery_status&limit=1');current=rows?.[0]?.delivery_status||null}catch{return}const next=nextStatus(current,status.status);if(!next||next===current)return;const r=await fetch(SUPABASE_URL+'/rest/v1/kelo_messages?account='+eq(status.account)+'&id='+eq(status.id),{method:'PATCH',headers:{apikey:SUPABASE_SERVICE_KEY,...(SUPABASE_SERVICE_KEY.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+SUPABASE_SERVICE_KEY}),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({delivery_status:next}),signal:AbortSignal.timeout(12000)});if(!r.ok&&r.status!==400&&r.status!==404)throw Error('Database unavailable: '+r.status)}
async function saveContact(contact){if(!contact.phone||!/^\d{6,20}$/.test(String(contact.phone)))return;try{await store('contacts','on_conflict=account,phone',{account:contact.account,phone:String(contact.phone),name:contact.name||null,user_id:contact.userId||null,synced_at:new Date().toISOString()},'resolution=merge-duplicates,return=minimal')}catch(e){if(!String(e.message).includes('400')&&!String(e.message).includes('404'))throw e}}
async function saveAccount(row){const base={id:row.id,label:String(row.label||row.id).slice(0,200),token:row.token};try{await store('accounts','on_conflict=id',{...base,waba_id:row.wabaId||null,coexistence:row.coexistence||null,quality:row.quality||null},'resolution=merge-duplicates,return=minimal')}catch(e){if(!String(e.message).includes('400')&&!String(e.message).includes('404'))throw e;await store('accounts','on_conflict=id',base,'resolution=merge-duplicates,return=minimal')}}
async function loadSession(id){try{const rows=await store('signup_sessions','id='+eq(id)+'&select=id,owner,state,sealed_token,waba_id,phone_id,detail,expires_at&limit=1');const row=rows?.[0];if(!row)return null;const detail=row.detail||{};return {id:row.id,owner:row.owner,state:row.state,sealedToken:row.sealed_token,codeUsed:detail.codeUsed===true,wabaId:row.waba_id,phoneId:row.phone_id,phones:detail.phones||[],hintedPhoneId:detail.hintedPhoneId||null,coexistence:detail.coexistence||null,error:detail.error||null,retryable:detail.retryable===true,createdAt:detail.createdAt||Date.now(),updatedAt:detail.updatedAt||Date.now(),expiresAt:Date.parse(row.expires_at),transitions:detail.transitions||[]}}catch{return null}}
async function saveSession(session){try{await store('signup_sessions','on_conflict=id',{id:session.id,owner:session.owner,state:session.state,sealed_token:session.sealedToken||null,waba_id:session.wabaId||null,phone_id:session.phoneId||null,detail:{codeUsed:session.codeUsed===true,phones:session.phones||[],hintedPhoneId:session.hintedPhoneId||null,coexistence:session.coexistence||null,error:session.error||null,retryable:session.retryable===true,createdAt:session.createdAt,updatedAt:session.updatedAt,transitions:session.transitions||[]},expires_at:new Date(session.expiresAt).toISOString()},'resolution=merge-duplicates,return=minimal')}catch{}}
async function syncAlready(id,type){if(syncMemory.has(id+':'+type))return true;try{const rows=await store('sync_jobs','account='+eq(id)+'&sync_type='+eq(type)+'&select=account&limit=1');if(rows?.[0]){syncMemory.add(id+':'+type);return true}}catch{}return false}
async function syncMark(id,type){syncMemory.add(id+':'+type);try{await store('sync_jobs','on_conflict=account,sync_type',{account:id,sync_type:type,state:'requested'},'resolution=merge-duplicates,return=minimal')}catch{}}
app.post('/webhook',express.raw({type:'application/json',limit:'1mb'}),async(q,s)=>{const result=await handleWebhook({raw:q.body,signature:q.get('x-hub-signature-256'),secret:APP_SECRET&&VERIFY_TOKEN?APP_SECRET:'',ingest:payload=>webhookIngest(payload,{knownAccount:async id=>Boolean(await accountById(id)),saveMessage,saveStatus,saveContact})});s.sendStatus(result.status)});
// KELO Instagram «Comenta 100» con follow gate (src/instagram/gate.mjs): comentario 100/cien -> DM con botones -> link solo si sigue @keloacademy. Callback OAuth Unified Login en /instagram/callback: token sellado (seal AES-256-GCM) en kelo_accounts, nunca en chat/logs. Inerte sin INSTAGRAM_* env vars (503 seguro); guia en docs/INSTAGRAM-100-GATE.md. Antes de express.json porque el webhook necesita el body crudo para validar la firma de Meta.
try{const igGate=mountInstagramGate(app,{env:process.env,resubscribeOnMount:true,tokenStore:{load:async()=>{const row=await accountById('instagram:keloacademy');if(!row?.token)return null;const [username,igUserId]=String(row.label||'').split('|');return igUserId?{token:unseal(row.token),igUserId,username}:null},save:async({igUserId,username,token})=>saveAccount({id:'instagram:keloacademy',label:username+'|'+igUserId,token:seal(token)})}});console.log('[instagram-gate]',igGate.config.enabled?'activo':'inerte, faltan '+igGate.config.missing.join(', '))}catch(e){console.error('[instagram-gate] desactivado:',e.message)}
mountRemoteDesk(app,{ownerId:process.env.COMPUTER_OWNER_ID,lookupUser:async token=>{
 const r=await fetch(SUPABASE_URL+'/auth/v1/user',{headers:{apikey:SUPABASE_SERVICE_KEY,Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)});
 return r.ok?r.json():null;
}});
app.use(express.json({limit:'32kb'}));
// KELO Time Rush PvP: duelo 1v1 sin registro, servidor autoritativo (src/pvp/). Antes del guard /api admin a propósito: el invitado no tiene cuenta; la seguridad vive en los tokens de sala. Persistencia best-effort a kelo_pvp_matches si la migración está aplicada.
// KELO RPG fase 1 (src/rpg/): personaje, inventario, cofres, forja, tienda de
// piedras, Zona de Maestría y mods del Coliseo. Persistencia best-effort en
// kelo_rpg_profiles (migración 20261211124500); sin tabla, la API declara
// persistent:false y el perfil vive en memoria. Antes del guard /api admin.
let rpgApi=null;
try{rpgApi=mountRpg(app,{
 load:async id=>{const rows=await store('rpg_profiles','id='+eq(id)+'&select=token_hash,profile&limit=1');const row=rows?.[0];return row?{tokenHash:row.token_hash,profile:row.profile}:null},
 save:async(id,tokenHash,profile)=>store('rpg_profiles','on_conflict=id',{id,token_hash:tokenHash,profile,updated_at:new Date().toISOString()},'resolution=merge-duplicates,return=minimal'),
});console.log('[rpg] activo')}catch(e){console.error('[rpg] desactivado:',e.message)}
try{mountPvp(app,{corpus:JSON.parse(readFileSync(new URL('./site/academy/time-rush/corpus.json',import.meta.url),'utf8')).items,persist:row=>store('pvp_matches','',row),rpgResolver:token=>rpgApi?rpgApi.resolveColiseoMods(token):null,rpgRecord:(token,opts)=>rpgApi?rpgApi.recordColiseo(token,opts):null})}catch(e){console.error('[pvp] desactivado:',e.message)}
// KELO Library: entrega de libros gratis (src/library/). Antes del guard /api admin: el lector no tiene cuenta; token HMAC de entrega. Correo real con APPS_SCRIPT_TOKEN (Gmail del fundador vía Apps Script; URL por defecto en delivery.mjs) o RESEND_API_KEY+LIBRARY_FROM; sin eso pending_provider honesto y el libro se entrega en pantalla.
// Auth admin de Library (conteo + secuencia): ADMIN_KEY o usuario Supabase
// admin/miembro Connect. Una sola fuente para ambas superficies.
const authorizeLibraryAdmin=async q=>{const h=q.get('authorization')||'';if(equal(h,'Bearer '+ADMIN_KEY))return true;if(!h.startsWith('Bearer '))return false;const r=await fetch(SUPABASE_URL+'/auth/v1/user',{headers:{apikey:SUPABASE_SERVICE_KEY,Authorization:h},signal:AbortSignal.timeout(8000)});if(!r.ok)return false;const user=await r.json();if(user.app_metadata?.kelo_admin===true)return true;const home=await fetch(SUPABASE_URL+'/rest/v1/rpc/kelo_connect',{method:'POST',headers:{apikey:SUPABASE_SERVICE_KEY,Authorization:h,'Content-Type':'application/json'},body:JSON.stringify({p_action:'home',p_data:{q:''}}),signal:AbortSignal.timeout(8000)});if(!home.ok)return false;const data=await home.json().catch(()=>null);return!!data?.me?.id};
// Secuencia automática de correos con videos (src/library/sequence.mjs):
// store Supabase con service key SOLO en servidor. Sin migración aplicada
// (20261213090000) el motor degrada honesto y no envía nada a ciegas.
const sbLib=async(table,query='',{method='GET',body,prefer}={})=>{const r=await fetch(SUPABASE_URL+'/rest/v1/'+table+(query?'?'+query:''),{method,headers:{apikey:SUPABASE_SERVICE_KEY,...(SUPABASE_SERVICE_KEY.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+SUPABASE_SERVICE_KEY}),'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error(table+' '+r.status);const t=await r.text();return t?JSON.parse(t):null};
const sequenceStore={
 listConsentedLeads:()=>sbLib('library_leads','select=name,email,book,created_at&marketing_consent=is.true&order=created_at.asc&limit=10000'),
 listEnrollments:()=>sbLib('library_sequence_enrollments','select=email,name,enrolled_at&limit=10000'),
 enroll:async row=>{const r=await sbLib('library_sequence_enrollments','on_conflict=email',{method:'POST',body:row,prefer:'resolution=ignore-duplicates,return=representation'});return Array.isArray(r)&&r.length>0},
 listOptouts:()=>sbLib('library_sequence_optouts','select=email&limit=10000'),
 addOptout:(email,source)=>sbLib('library_sequence_optouts','on_conflict=email',{method:'POST',body:{email,source},prefer:'resolution=ignore-duplicates,return=minimal'}),
 listSends:()=>sbLib('library_sequence_sends','select=email,step,status,attempts,sent_at,attempted_at,pixel&limit=10000'),
 claimSend:async(row,{reclaim}={})=>{if(reclaim){const r=await sbLib('library_sequence_sends','email='+eq(row.email)+'&step='+eq(row.step)+'&status=eq.failed',{method:'PATCH',body:{status:'sending',attempts:row.attempts,attempted_at:row.attempted_at,error:null},prefer:'return=representation'});return Array.isArray(r)&&r.length>0}const r=await sbLib('library_sequence_sends','on_conflict=email,step',{method:'POST',body:{...row,status:'sending'},prefer:'resolution=ignore-duplicates,return=representation'});return Array.isArray(r)&&r.length>0},
 finishSend:(email,step,patch)=>sbLib('library_sequence_sends','email='+eq(email)+'&step='+eq(step),{method:'PATCH',body:patch,prefer:'return=minimal'}),
 listClicks:()=>sbLib('library_sequence_clicks','select=email,kind,step,book,clicks&limit=10000'),
 recordClick:async row=>{const r=await sbLib('library_sequence_clicks','on_conflict=email,kind,step,book',{method:'POST',body:{...row,clicks:1},prefer:'resolution=ignore-duplicates,return=representation'});if(Array.isArray(r)&&r.length)return;const q='email='+eq(row.email)+'&kind='+eq(row.kind)+'&step='+eq(row.step)+'&book='+eq(row.book);const cur=await sbLib('library_sequence_clicks',q+'&select=clicks&limit=1');await sbLib('library_sequence_clicks',q,{method:'PATCH',body:{clicks:(cur?.[0]?.clicks||1)+1,last_clicked_at:row.last_clicked_at},prefer:'return=minimal'})},
 listOpens:()=>sbLib('library_sequence_opens','select=email,step,opens&limit=10000'),
 recordOpen:async row=>{const r=await sbLib('library_sequence_opens','on_conflict=email,step',{method:'POST',body:{...row,opens:1},prefer:'resolution=ignore-duplicates,return=representation'});if(Array.isArray(r)&&r.length)return;const q='email='+eq(row.email)+'&step='+eq(row.step);const cur=await sbLib('library_sequence_opens',q+'&select=opens&limit=1');await sbLib('library_sequence_opens',q,{method:'PATCH',body:{opens:(cur?.[0]?.opens||1)+1,last_opened_at:row.last_opened_at},prefer:'return=minimal'})},
 markDownloaded:(email,book,at)=>sbLib('library_leads','email='+eq(email)+'&book='+eq(book)+'&downloaded_at=is.null',{method:'PATCH',body:{downloaded_at:at},prefer:'return=minimal'}),
 // Recordatorio clase en vivo cada 3 días (orden fundador 2026-12-16):
 // idempotencia por lead+ciclo; sin migración 20261216103000 aplicada el
 // motor degrada honesto (tabla_no_aplicada) y no envía a ciegas.
 listLiveReminders:()=>sbLib('library_live_reminder_sends','select=email,cycle_date,variant,status,attempts,sent_at,attempted_at&limit=10000'),
 claimLiveReminder:async(row,{reclaim}={})=>{if(reclaim){const r=await sbLib('library_live_reminder_sends','email='+eq(row.email)+'&cycle_date='+eq(row.cycle_date)+'&status=eq.failed',{method:'PATCH',body:{status:'sending',variant:row.variant,attempts:row.attempts,attempted_at:row.attempted_at,error:null},prefer:'return=representation'});return Array.isArray(r)&&r.length>0}const r=await sbLib('library_live_reminder_sends','on_conflict=email,cycle_date',{method:'POST',body:{...row,status:'sending'},prefer:'resolution=ignore-duplicates,return=representation'});return Array.isArray(r)&&r.length>0},
 finishLiveReminder:(email,cycleDate,patch)=>sbLib('library_live_reminder_sends','email='+eq(email)+'&cycle_date='+eq(cycleDate),{method:'PATCH',body:patch,prefer:'return=minimal'}),
};
let sequenceApi=null;
let librarySecret=process.env.LIBRARY_SECRET||ADMIN_KEY,libraryLegacySecret=null;
const mountLibraryStack=()=>{try{sequenceApi=mountSequence(app,{store:sequenceStore,sendEmail:createSequenceAppsScriptSender(process.env),secret:librarySecret,legacySecret:libraryLegacySecret,authorizeAdmin:authorizeLibraryAdmin,publicBaseUrl:process.env.SEQUENCE_PAGES_URL||undefined,edgeBaseUrl:process.env.SEQUENCE_EDGE_URL||undefined});console.log('[secuencia] activa')}catch(e){console.error('[secuencia] desactivada:',e.message)}
try{mountLibrary(app,{secret:librarySecret,legacySecret:libraryLegacySecret,
 // Conteo correos libros (Business OS): agregados con service key SOLO en
 // servidor; se seleccionan book+created_at, nunca email/nombre. Auth: la
 // misma del dashboard — ADMIN_KEY o usuario Supabase admin/miembro Connect.
 countLeads:async()=>{const r=await fetch(SUPABASE_URL+'/rest/v1/library_leads?select=book,created_at&order=created_at.desc&limit=10000',{headers:{apikey:SUPABASE_SERVICE_KEY,...(SUPABASE_SERVICE_KEY.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+SUPABASE_SERVICE_KEY})},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('library_leads '+r.status);const rows=await r.json();const porLibro={};for(const row of rows)porLibro[row.book]=(porLibro[row.book]||0)+1;return{total:rows.length,porLibro,ultimo:rows[0]?.created_at||null}},
 authorizeCount:authorizeLibraryAdmin,
onLead:lead=>sequenceApi?sequenceApi.enrollLead(lead):null,
trackDownloadUrl:sequenceApi?sequenceApi.downloadTrackUrl:null,
whatsappUrl:resolveWhatsappUrl(process.env),sendEmail:createEmailSender(process.env),saveLead:async lead=>{const r=await fetch(SUPABASE_URL+'/rest/v1/library_leads?on_conflict=email,book',{method:'POST',headers:{apikey:SUPABASE_SERVICE_KEY,...(SUPABASE_SERVICE_KEY.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+SUPABASE_SERVICE_KEY}),'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify(lead),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('library_leads '+r.status)}})}catch(e){console.error('[library] desactivado:',e.message)}};
// Secreto compartido de tabla privada (sin copiar claves; orden 2026-12-13).
// Si la tabla aún no existe, respaldo de entorno y nada se rompe.
resolveLibrarySecret({envSecret:librarySecret,fetchSecret:()=>fetchTableSecret({url:SUPABASE_URL,key:SUPABASE_SERVICE_KEY})}).then(r=>{librarySecret=r.secret;libraryLegacySecret=r.legacySecret;console.log('[library] secreto:',r.source);mountLibraryStack()}).catch(()=>mountLibraryStack());
// BufferMuse: programador propio tipo Buffer (src/publish/): cola Supabase + tick + adaptadores oficiales Instagram/Threads/Facebook/YouTube. Inerte sin env vars por canal; guia docs/BUFFERMUSE.md. Tokens OAuth sellados en kelo_accounts (patron ManyMuse), nunca en chat/logs.
try{const bm=mountBufferMuse(app,{env:process.env,tokenStore:{load:async id=>{const row=await accountById(id);if(!row?.token)return null;let meta={};try{meta=JSON.parse(row.label||'{}')}catch{}return{token:unseal(row.token),userId:meta.userId||'',savedAt:meta.savedAt||0}},save:async(id,{token,userId})=>saveAccount({id,label:JSON.stringify({userId:userId||'',savedAt:Date.now()}),token:seal(token)})}});console.log('[buffermuse]',Object.entries(bm.engine.health().channels).map(([n,c])=>n+':'+(c.configured?'ok':'sin configurar')).join(' '));
mountSubirVideo(app,{ownerId:process.env.COMPUTER_OWNER_ID,enqueue:body=>bm.engine.enqueue(body),supabase:{url:SUPABASE_URL,key:SUPABASE_SERVICE_KEY},lookupUser:async token=>{const r=await fetch(SUPABASE_URL+'/auth/v1/user',{headers:{apikey:SUPABASE_SERVICE_KEY,Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)});return r.ok?r.json():null}});
console.log('[subir-video] activo');
}catch(e){console.error('[buffermuse] desactivado:',e.message)}
// KELO Acortador: conteo de clics /libro y /100 (src/link-clicks/, docs/ACORTADOR-CLICS.md). POST /links/click público con lista blanca; lectura tras el guard /api. Sin tabla aplicada degrada a stored:false.
const supaHeaders={apikey:SUPABASE_SERVICE_KEY,...(SUPABASE_SERVICE_KEY.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+SUPABASE_SERVICE_KEY}),'Content-Type':'application/json'};
const linkClicks=mountLinkClicks(app,{insert:async click=>{const r=await fetch(SUPABASE_URL+'/rest/v1/link_clicks',{method:'POST',headers:{...supaHeaders,Prefer:'return=minimal'},body:JSON.stringify(click),signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error('link_clicks '+r.status)},fetchCounts:async()=>{const count=async(link,since)=>{const q='link=eq.'+link+(since?'&created_at=gte.'+since:'');const r=await fetch(SUPABASE_URL+'/rest/v1/link_clicks?select=id&'+q,{headers:{...supaHeaders,Prefer:'count=exact',Range:'0-0'},signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('link_clicks '+r.status);return Number((r.headers.get('content-range')||'').split('/')[1])||0};const d7=new Date(Date.now()-7*864e5).toISOString(),d30=new Date(Date.now()-30*864e5).toISOString();const out=summarizeClicks([]);for(const link of Object.keys(out)){out[link]={total:await count(link),last7d:await count(link,d7),last30d:await count(link,d30)}}return out}});
const vaultLookup=async token=>{const r=await fetch(SUPABASE_URL+'/auth/v1/user',{headers:{apikey:SUPABASE_SERVICE_KEY,Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)});return r.ok?r.json():null};
const vaultWrite=async(method,query,body)=>{const r=await fetch(SUPABASE_URL+'/rest/v1/kelo_api_vault?'+query,{method,headers:{apikey:SUPABASE_SERVICE_KEY,...(SUPABASE_SERVICE_KEY.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+SUPABASE_SERVICE_KEY}),'Content-Type':'application/json',Prefer:'return=minimal'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Vault storage unavailable')};
const vault=createApiVault({cipher:createVaultCipher(ADMIN_KEY),store:{read:q=>store('api_vault',q),insert:b=>vaultWrite('POST','',b),update:(q,b)=>vaultWrite('PATCH',q,b),remove:q=>vaultWrite('DELETE',q)}});
mountApiVault(app,{vault,lookupUser:vaultLookup,ownerId:process.env.COMPUTER_OWNER_ID});
const toolBridge=mountToolBridge(app,{ownerId:process.env.COMPUTER_OWNER_ID,agentHash:process.env.COMPUTER_AGENT_HASH,lookupUser:vaultLookup});
const {coach}=mountSalesCoach(app,{lookupUser:vaultLookup,loadVaultConfig:()=>vault.config(),toolBridge});
// KELO Academy tutor: ruta educativa autenticada para cualquier estudiante (sin
// kelo_admin), reutilizando el mismo coach/motor y sus cuotas. Ver
// src/ai-gateway/academy-tutor.mjs.
mountAcademyTutor(app,{lookupUser:vaultLookup,coach});
mountComputerPower(app,{agentHash:process.env.COMPUTER_AGENT_HASH,ownerId:process.env.COMPUTER_OWNER_ID,lookupUser:async token=>{
 const r=await fetch(SUPABASE_URL+'/auth/v1/user',{headers:{apikey:SUPABASE_SERVICE_KEY,Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)});
 return r.ok?r.json():null;
}});
const loginAttempts=new Map(), browserSessions=new Map();
const sessionTTL=8*3600000;
app.post('/auth/login',(q,s)=>{s.set('Cache-Control','no-store');if(q.get('origin')!=='https://'+q.get('host'))return s.sendStatus(403);const now=Date.now();for(const [k,v] of loginAttempts)if(v.until<=now)loginAttempts.delete(k);for(const [k,v] of browserSessions)if(v<=now)browserSessions.delete(k);const ip=q.get('x-forwarded-for')?.split(',').at(-1)?.trim()||q.ip;const hit=loginAttempts.get(ip)||{count:0,until:now+900000};if(hit.count>=5)return s.sendStatus(429);hit.count++;loginAttempts.set(ip,hit);if(!process.env.KELO_LOGIN_PASSWORD||typeof q.body?.password!=='string'||!equal(q.body.password,process.env.KELO_LOGIN_PASSWORD))return s.sendStatus(401);loginAttempts.delete(ip);const token=randomBytes(32).toString('hex');browserSessions.set(token,now+sessionTTL);s.cookie('__Host-kelo_session',token,{httpOnly:true,secure:true,sameSite:'strict',path:'/',maxAge:sessionTTL});s.json({ok:true})});
app.use((q,s,n)=>{const token=(q.get('cookie')||'').match(/(?:^|;\s*)__Host-kelo_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(token&&browserSessions.get(token)>Date.now()&&(!q.get('authorization')||q.get('authorization')==='Bearer session')&&(q.method==='GET'||q.get('origin')==='https://'+q.get('host')))q.headers.authorization='Bearer '+ADMIN_KEY;n()});
const meetCreateHits=new Map();
app.use(express.static('public'));app.post('/meet-api/create',async(q,s,n)=>{if(q.get('origin')!=='https://kelffren.github.io')return n();try{const token=q.get('authorization');if(!token?.startsWith('Bearer '))return s.sendStatus(401);const response=await fetch(SUPABASE_URL+'/auth/v1/user',{headers:{apikey:SUPABASE_SERVICE_KEY,Authorization:token},signal:AbortSignal.timeout(8000)});if(!response.ok)return s.sendStatus(401);const user=await response.json();if(user.app_metadata?.kelo_admin!==true){
 // KELO Connect calls (2026-12-13): any authenticated Connect member may
 // create a call room, not only the admin. Membership is proven by the
 // same kelo_connect RPC the app uses, with the caller's own token.
 const now=Date.now();for(const [k,v] of meetCreateHits)if(now-v.at>3600000)meetCreateHits.delete(k);
 const hit=meetCreateHits.get(user.id)||{count:0,at:now};if(hit.count>=20)return s.sendStatus(429);
 const home=await fetch(SUPABASE_URL+'/rest/v1/rpc/kelo_connect',{method:'POST',headers:{apikey:SUPABASE_SERVICE_KEY,Authorization:token,'Content-Type':'application/json'},body:JSON.stringify({p_action:'home',p_data:{q:''}}),signal:AbortSignal.timeout(8000)});
 if(!home.ok)return s.sendStatus(403);
 const data=await home.json().catch(()=>null);
 if(!data?.me?.id)return s.sendStatus(403);
 hit.count++;meetCreateHits.set(user.id,hit);
 }q.headers.authorization='Bearer '+ADMIN_KEY;n()}catch{return s.sendStatus(503)}});mountMeet(app,ADMIN_KEY);
const sessions=createSessionStore({load:loadSession,save:saveSession});
const signupHits=new Map();
mountWhatsappSignup(app,{env:process.env,graph,seal,unseal,saveAccount,now:()=>Date.now(),sessions,exchange:async code=>{const params=new URLSearchParams({client_id:process.env.META_APP_ID,client_secret:APP_SECRET,code});const response=await fetch('https://graph.facebook.com/'+META_VERSION+'/oauth/access_token?'+params,{signal:AbortSignal.timeout(15000)});const result=await response.json();if(!response.ok||typeof result.access_token!=='string')throw Error('rejected');return result.access_token},authorize:header=>authorizeSignup({header,adminKey:ADMIN_KEY,equal,lookupUser:async token=>{const r=await fetch(SUPABASE_URL+'/auth/v1/user',{headers:{apikey:SUPABASE_SERVICE_KEY,Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)});if(!r.ok)return null;return r.json()}}),accountById,limit(owner){const t=Date.now();const list=(signupHits.get(owner)||[]).filter(x=>t-x<600000);if(list.length>=20)return false;list.push(t);signupHits.set(owner,list);return true},syncAlready,syncMark});
app.use('/api',(q,s,n)=>equal(q.get('authorization'),'Bearer '+ADMIN_KEY)?n():s.sendStatus(401));
app.get('/api/links/clicks',linkClicks.adminHandler);
const wrap=f=>(q,s)=>Promise.resolve().then(()=>f(q,s)).catch(e=>s.status(400).json({error:e.message}));
// Embedded Signup: admin-only until seller-scoped authentication is available.
app.post('/api/whatsapp/signup/complete',wrap(async(q,s)=>{
 const {META_APP_ID,META_SIGNUP_CONFIG_ID}=process.env;
 if(!META_APP_ID||!META_SIGNUP_CONFIG_ID||!APP_SECRET||!VERIFY_TOKEN)return s.status(503).json({error:'Embedded Signup no configurado'});
 const {code,phoneId,wabaId}=q.body;
 if(typeof code!=='string'||!code||code.length>4096||typeof phoneId!=='string'||typeof wabaId!=='string'||!/^\d+$/.test(phoneId)||!/^\d+$/.test(wabaId))throw Error('Invalid signup session');
 const params=new URLSearchParams({client_id:META_APP_ID,client_secret:APP_SECRET,code});
 const response=await fetch('https://graph.facebook.com/'+META_VERSION+'/oauth/access_token?'+params,{signal:AbortSignal.timeout(15000)});
 const result=await response.json();
 if(!response.ok||!result.access_token)return s.status(400).json({error:'Meta rechazó el código de autorización'});
 const token=result.access_token;
 const p=await graph(phoneId+'?fields=id,display_phone_number,verified_name',token);
 const nums=await graph(wabaId+'/phone_numbers?fields=id&limit=100',token);
 if(!nums.data?.some(n=>n.id===phoneId))throw Error('Phone not found in WABA');
 await graph(wabaId+'/subscribed_apps',token,{});
 await store('accounts','on_conflict=id',{id:phoneId,label:p.display_phone_number||p.verified_name||phoneId,token:seal(token)},'resolution=merge-duplicates,return=minimal');
 s.json({id:phoneId,label:p.display_phone_number||phoneId,subscribed:true});
}));
app.get('/api/accounts',wrap(async(q,s)=>s.json(await store('accounts','select=id,label'))));
app.post('/api/accounts',wrap(async(q,s)=>{if(!APP_SECRET||!VERIFY_TOKEN)return s.status(503).json({error:'Configura APP_SECRET y VERIFY_TOKEN antes de conectar WhatsApp'});const {phoneId,token,wabaId}=q.body;if(!/^\d+$/.test(phoneId)||!/^\d+$/.test(wabaId)||typeof token!=='string'||!token)throw Error('Phone ID, WABA ID and token required');const p=await graph(phoneId+'?fields=id,display_phone_number,verified_name',token);const nums=await graph(wabaId+'/phone_numbers?fields=id&limit=100',token);if(!nums.data?.some(n=>n.id===phoneId))throw Error('Phone not found in WABA');await graph(wabaId+'/subscribed_apps',token,{});await store('accounts','on_conflict=id',{id:phoneId,label:p.display_phone_number||p.verified_name||phoneId,token:seal(token)},'resolution=merge-duplicates,return=minimal');s.json({id:phoneId,label:p.display_phone_number})}));
app.get('/api/accounts/:id/messages',wrap(async(q,s)=>s.json((await store('messages','account='+eq(q.params.id)+'&order=ts.desc&limit=1000')).reverse())));
app.post('/api/accounts/:id/send',wrap(async(q,s)=>{if(!APP_SECRET||!VERIFY_TOKEN)return s.status(503).json({error:'WhatsApp no configurado'});const a=await accountById(q.params.id);const {peer,body}=q.body;if(!a||!/^\d{6,15}$/.test(peer)||typeof body!=='string'||!body.trim()||body.length>4096)throw Error('Invalid message');const blocked=(await store('leads','account='+eq(a.id)+'&peer='+eq(peer)+'&select=opt_out&limit=1'))[0];if(blocked?.opt_out)throw Error('Contact opted out');const last=(await store('messages','select=ts&account='+eq(a.id)+'&peer='+eq(peer)+'&direction=eq.in&order=ts.desc&limit=1'))[0]||{};if(!last.ts||Date.now()/1000-last.ts>=86400)throw Error('Outside 24-hour service window; approved templates required');const j=await graph(a.id+'/messages',unseal(a.token),{messaging_product:'whatsapp',to:peer,type:'text',text:{body}});await saveMessage({account:a.id,id:j.messages[0].id,peer,body,direction:'out',source:'kelo_software',messageType:'text',ts:Math.floor(Date.now()/1000)});s.json({id:j.messages[0].id})}));
app.get('/api/crm/:id/leads',wrap(async(q,s)=>{if(!await accountById(q.params.id))throw Error('Account not found');s.json(await store('leads','account='+eq(q.params.id)+'&order=updated_at.desc&limit=1000'))}));
app.post('/api/crm/:id/leads',wrap(async(q,s)=>{const {peer,name='',stage='new',owner='',source='unknown',value_cents=0,probability=0,follow_up=null,opt_out=false}=q.body;if(!await accountById(q.params.id)||typeof peer!=='string'||!/^\\d{6,15}$/.test(peer)||!['new','qualified','proposal','won','lost'].includes(stage)||![name,owner,source].every(v=>typeof v==='string'&&v.length<=200)||!Number.isSafeInteger(value_cents)||value_cents<0||!Number.isInteger(probability)||probability<0||probability>100||typeof opt_out!=='boolean'||(follow_up!==null&&(typeof follow_up!=='string'||!Number.isFinite(Date.parse(follow_up)))))throw Error('Invalid lead');await store('leads','on_conflict=account,peer',{account:q.params.id,peer,name,stage,owner,source,value_cents,probability,follow_up,opt_out,updated_at:new Date().toISOString()},'resolution=merge-duplicates,return=minimal');s.json({saved:true})}));
app.get('/api/crm/:id/history',wrap(async(q,s)=>{if(!await accountById(q.params.id)||typeof q.query.peer!=='string'||!/^\\d{6,15}$/.test(q.query.peer))throw Error('Invalid account or contact');s.json(await store('lead_events','account='+eq(q.params.id)+'&peer='+eq(q.query.peer)+'&order=id.desc&limit=100'))}));
app.get('/health',async(q,s)=>{try{await store('accounts','select=id&limit=1');s.json({status:'ready',whatsappConfigured:Boolean(APP_SECRET&&VERIFY_TOKEN)})}catch{s.status(503).json({status:'database_unavailable'})}});
app.listen(PORT,'0.0.0.0',()=>console.log('KELO Inbox listening on '+PORT));

}
