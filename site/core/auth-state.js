import {authorized} from './session-storage.js';
import {createRenewal} from './token-renewal.js';
export function createAuthState({storage,requestToken,onToken=()=>{},now=()=>Date.now()}){
 let session=null,remember=false,epoch=0;
 function save(j){if(!authorized(j.user))throw Error('Acceso no autorizado');session=j;onToken(j.access_token);if(remember)storage.save(j.refresh_token);else storage.forget()}
 const renew=createRenewal({requestToken,save,getEpoch:()=>epoch});
 return {save,renew,readSaved:()=>storage.read(),setRemember:v=>{remember=!!v},userId:()=>session?.user?.id,token:()=>session?.access_token||'',isAdmin:()=>session?.user?.app_metadata?.kelo_admin===true,async ensure(){if(session&&Number(session.expires_at||0)<=now()/1000+60)await renew(session.refresh_token)},clear(){const token=session?.access_token||'';epoch++;session=null;onToken('');remember=false;storage.forget();return token}};
}
