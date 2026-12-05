/** Pure, dependency-free, reusable KELO research functions. No network or storage. */
export const LIMITS = Object.freeze({bytes: 5_000_000, records: 20000, text: 4000});
const str = v => typeof v === 'string' ? v.trim() : '';
export function sourceUrl(v) {
  try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; }
}
export function parseCSV(input) {
  const rows=[]; let row=[], cell='', quote=false;
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(quote){if(c==='"'&&input[i+1]==='"'){cell+='"';i++;}else if(c==='"')quote=false;else cell+=c;}
    else if(c==='"'&&!cell)quote=true;
    else if(c===','){row.push(cell);cell='';}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&input[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}
    else cell+=c;
  }
  if(quote)throw Error('CSV incompleto: comillas sin cierre.');
  if(cell||row.length){row.push(cell);rows.push(row);}
  const headers=(rows.shift()||[]).map(x=>x.trim().replace(/^\uFEFF/,''));
  return rows.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||''])));
}
const TEXT_KEYS=['text','comment','commentText','Comment Text','Comment','content','body','textOriginal','textDisplay','message','comment_text','Comment text','full_text'];
const URL_KEYS=['url','permalink','sourceUrl','postUrl','videoUrl','commentUrl','Video URL','source_url','post_url','link'];
function field(o,keys){for(const k of keys){let v=str(o[k]);if(v)return v;}return '';}
export function normalize(input,{platform='unknown',fallbackUrl='',demo=false}={}){
  const records=[],seen=new Set(), stack=[{obj:input,url:sourceUrl(fallbackUrl),platform}], visited=new WeakSet(); let traversed=0;
  while(stack.length&&records.length<LIMITS.records){
    const {obj,url:purl,platform:p}=stack.pop();
    if(!obj||typeof obj!=='object'||visited.has(obj))continue;
    visited.add(obj); if(++traversed>200000)throw Error('Estructura demasiado grande.');
    const url=sourceUrl(field(obj,URL_KEYS))||purl;
    const origin=str(obj.platform)||p;
    const text=field(obj,TEXT_KEYS).slice(0,LIMITS.text);
    if(text){
      const key=origin+'|'+url+'|'+text;
      if(!seen.has(key)){seen.add(key);records.push({id:records.length+1,platform:origin,text,url,demo:!!demo});}
      // Skip unrelated metadata (profiles, signatures, bios) but retain nested replies.
      for(const k of ['replies','comments','children','data','items'])if(obj[k]&&typeof obj[k]==='object')stack.push({obj:obj[k],url,platform:origin});
    } else {
      for(const [k,val] of Object.entries(obj).reverse()) if(val&&typeof val==='object'&&!/^(user|author|profile|avatar|video|image|metadata)$/i.test(k))stack.push({obj:val,url,platform:origin});
    }
  }
  return records;
}
export function importEvidence(text,kind,options={}){
  if(new TextEncoder().encode(text).length>LIMITS.bytes)throw Error('Límite: 5 MB por importación.');
  const clean=text.trim().replace(/^\uFEFF/,''); if(!clean)return [];
  if(kind==='txt')return normalize(clean.split(/\r?\n/).filter(Boolean).map(text=>({text})),options);
  let data;
  if(kind==='csv')data=parseCSV(clean);
  else if(kind==='jsonl'||kind==='ndjson')data=clean.split(/\r?\n/).filter(Boolean).map((line,i)=>{try{return JSON.parse(line)}catch{throw Error('JSONL inválido en línea '+(i+1));}});
  else {try{data=JSON.parse(clean)}catch{throw Error('JSON inválido. Para JSON por línea elige JSONL.');}}
  return normalize(data,options);
}
const acquisition=/(?<![\p{L}\p{N}_])(?:bought|buy|paid|picked up|got it|got mine|cost me|purchase[d]?|compr[eé]|comprad[oa]|pagu[eé]|consegu[ií]|me cost[oó]|adquir[ií])(?![\p{L}\p{N}_])/iu;
const sale=/(?<![\p{L}\p{N}_])(?:sold|sell|resold|flipped|resell|vend[ií]|vend[eo]|revend[ií]|venta)(?![\p{L}\p{N}_])/iu;
const supplier=/(?<![\p{L}\p{N}_])(?:auction|tow yard|impound|lien sale|charity|dealer|estate sale|credit union|bank|subasta|gr[uú]a|dep[oó]sito|banco|concesionario|liquidaci[oó]n)(?![\p{L}\p{N}_])/iu;
const vehicle=/(?<![\p{L}\p{N}_])(?:car|cars|vehicle|truck|nissan|rogue|toyota|honda|corolla|civic|carro|carros|auto|autos|veh[ií]culo|camioneta)(?![\p{L}\p{N}_])/iu;
const caution=/(?<![\p{L}\p{N}_])(?:course|dm me|link in bio|curso|escr[ií]beme|telegram|guaranteed|garantizado)(?![\p{L}\p{N}_])/iu;
function amounts(text){return [...text.matchAll(/(?:\$\s*(\d[\d,]*(?:\.\d+)?)(\s*[kK])?)|(?:(\d[\d,]*(?:\.\d+)?)\s*(USD|dollars?|d[oó]lares))/gi)].map(m=>Number((m[1]||m[3]).replace(/,/g,''))*(m[2]?1000:1)).filter(n=>Number.isFinite(n)&&n>0);}
export function analyze(records,{query='',minMargin=4000}={}){
 const words=query.toLowerCase().split(/\s+/).filter(Boolean);
 const candidates=[];
 for(const r of records){
  const t=r.text, low=t.toLowerCase(), money=amounts(t), buy=acquisition.test(t), sell=sale.test(t), supply=supplier.test(t), car=vehicle.test(t), promotional=caution.test(t);
  const hits=words.filter(w=>low.includes(w)).length;
  if(words.length&&!hits)continue;
  if(!words.length&&!(buy||sell||supply))continue;
  const pair=(buy&&sell&&money.length===2)?money:null;
  // Values are not assigned to buy/sell merely by order: require buy before sell and
  // one money expression per segment; otherwise mark as ambiguous.
  const b=t.search(acquisition),s=t.search(sale);
  let purchase=null,resale=null;
  if(pair&&b<s){const a=amounts(t.slice(b,s)),z=amounts(t.slice(s));if(a.length===1&&z.length===1){purchase=a[0];resale=z[0];}}
  const gross=purchase!==null?resale-purchase:null;
  const score=(buy?3:0)+(sell?2:0)+(supply?3:0)+(car?2:0)+(money.length?2:0)+(r.url?2:0)+hits-(promotional?3:0);
  candidates.push({...r,purchase,resale,gross,amounts:money,score,flags:[buy&&'compra',sell&&'venta',supply&&'fuente mencionada',promotional&&'promoción posible'].filter(Boolean),qualifies:gross!==null&&gross>=minMargin});
 }
 return candidates.sort((a,b)=>Number(b.qualifies)-Number(a.qualifies)||b.score-a.score||a.id-b.id);
}
export function report(candidates){
 return {schema:'kelo.social.evidence.v1',generatedAt:new Date().toISOString(),notice:'Testimonios no verificados; diferencia bruta, no beneficio neto. No identifica ni perfila autores.',records:candidates};
}
export function videoId(value){
 if(/^[\w-]{11}$/.test(value))return value;
 try{const u=new URL(value);if(!['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(u.hostname))return null;let id=u.hostname==='youtu.be'?u.pathname.split('/')[1]:u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)?.[1];return /^[\w-]{11}$/.test(id||'')?id:null;}catch{return null;}
}
