// Device-local, explicitly opted-in chat memory. Never persist credentials, tool outputs,
// drafts, job identifiers or unfinished requests. Account scope is a privacy boundary in UI,
// not encryption: anyone with access to this browser profile may access local storage.
const PREFIX='kelo.ai.memory.v1:';
const LIMIT=300000;
function key(user){return typeof user==='string'&&/^[\w-]{1,128}$/.test(user)?PREFIX+user:null}
export function sanitizeHistory(chats){
 const out=[];let remaining=LIMIT;
 for(const chat of (Array.isArray(chats)?chats:[]).slice(-12).reverse()){
  if(!Number.isSafeInteger(chat?.id)||chat.id<1||typeof chat.title!=='string'||!Array.isArray(chat.messages))continue;
  const messages=[];
  for(const msg of chat.messages.slice(-40).reverse()){
   if(!['user','assistant'].includes(msg?.role)||typeof msg.content!=='string'||!msg.content.trim())continue;
   const content=msg.content.slice(0,6000);if(content.length>remaining)break;
   remaining-=content.length;messages.unshift({role:msg.role,content,...(msg.role==='assistant'&&typeof msg.model==='string'?{model:msg.model.slice(0,200)}:{})});
  }
  if(messages.length)out.unshift({id:chat.id,title:chat.title.slice(0,80),messages});
 }
 return out;
}
export function createChatMemory(storage){
 function read(user){const k=key(user);if(!k)return {enabled:false,chats:[]};try{const raw=storage.getItem(k);if(!raw||raw.length>LIMIT*3)return {enabled:false,chats:[]};const data=JSON.parse(raw);return data.enabled===true?{enabled:true,chats:sanitizeHistory(data.chats)}:{enabled:false,chats:[]}}catch{return {enabled:false,chats:[]}}}
 function save(user,chats){const k=key(user);if(!k)return false;try{storage.setItem(k,JSON.stringify({enabled:true,chats:sanitizeHistory(chats)}));return true}catch{return false}}
 function clear(user){const k=key(user);if(!k)return false;try{storage.removeItem(k);return true}catch{return false}}
 return {read,save,clear};
}
