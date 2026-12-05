// Header avatar for the Academy: the real KELO (Supabase) account when the user opened the Academy from a signed-in
// KELO session in this tab; otherwise null and the header shows a neutral guest avatar. Never a stock face.
// Read-only: uses the short-lived access token app.js keeps in sessionStorage; it never refreshes or stores tokens.
import {base,pub} from '../core/seller-config.js';

export function profileFromUser(user){
  const m=user?.user_metadata||{};
  const name=String(m.full_name||m.name||m.display_name||m.username||(user?.email||'').split('@')[0]||'').trim().slice(0,60);
  let avatar=String(m.avatar_url||m.picture||'');if(!/^https:\/\/[^\s"'<>]+$/.test(avatar))avatar='';
  return name||avatar?{name:name||'Tu cuenta',avatar}:null;
}
export async function loadProfile({session=globalThis.sessionStorage,fetchImpl=globalThis.fetch,timeout=4000}={}){
  let token='';try{token=session?.getItem('kelo.office.access')||''}catch{}
  if(!token||typeof fetchImpl!=='function')return null;
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeout);
  try{
    const r=await fetchImpl(base+'/auth/v1/user',{headers:{apikey:pub,Authorization:'Bearer '+token},signal:ctl.signal});
    return r.ok?profileFromUser(await r.json()):null;
  }catch{return null}finally{clearTimeout(timer)}
}
