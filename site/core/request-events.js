// Supabase Realtime only carries a change signal. The subsequent read uses RLS.
import {base,pub} from './seller-config.js';
export function subscribeRequests(token,changed) {
  const socket = new WebSocket(base.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(pub)+'&vsn=1.0.0');
  let seq=0, heartbeat;
  function send(topic,event,payload) {
    socket.send(JSON.stringify({topic,event,payload,ref:String(++seq)}));
  }
  socket.onopen = () => {
    send('realtime:seller-registration','phx_join',{access_token:token,config:{postgres_changes:[{event:'*',schema:'public',table:'kelo_seller_requests'}]}});
    heartbeat=setInterval(()=>send('phoenix','heartbeat',{}),25000);
  };
  socket.onmessage = e => {
    try { if (JSON.parse(e.data).event==='postgres_changes') changed(); } catch {}
  };
  socket.onclose=()=>clearInterval(heartbeat);
  return ()=>{clearInterval(heartbeat);socket.close()};
}
