export function realtimeUrl(base, apikey) {
  const url=new URL('/realtime/v1/websocket', base);
  url.protocol=url.protocol==='https:'?'wss:':'ws:';
  url.searchParams.set('apikey', apikey);
  url.searchParams.set('vsn', '1.0.0');
  return url.toString();
}
export function isConnectChange(message) {
  const data=message?.payload?.data;
  return message?.event==='postgres_changes' && ['kelo_connect_messages','kelo_connect_reactions','kelo_connect_typing','kelo_connect_presence','kelo_connect_notifications'].includes(data?.table);
}
export function connectSocket({base, apikey, token, onChange, WebSocketImpl=globalThis.WebSocket}) {
  if (!WebSocketImpl) return {close(){}};
  let socket, stopped=false, ref=0, timer=0, joined=false, joinRef='', boundToken;
  const send=(topic, event, payload, joinRef)=>{
    socket?.send(JSON.stringify({topic, event, payload, ref:String(++ref), join_ref:joinRef||undefined}));
  };
  const open=()=>{
    if (stopped) return;
    socket=new WebSocketImpl(realtimeUrl(base, apikey));
    socket.onopen=()=>{
      const access=typeof token==='function'?token():token;
      boundToken=access; joinRef=String(ref+1);
      send('realtime:kelo-connect','phx_join',{
        access_token:access,
        config:{
          broadcast:{ack:false,self:false},
          presence:{key:''},
          postgres_changes:[
            {event:'*',schema:'public',table:'kelo_connect_messages'},
            {event:'*',schema:'public',table:'kelo_connect_reactions'},
            {event:'*',schema:'public',table:'kelo_connect_typing'},
            {event:'*',schema:'public',table:'kelo_connect_presence'},
            {event:'*',schema:'public',table:'kelo_connect_notifications'}
          ]
        }
      }, joinRef);
    };
    socket.onmessage=event=>{
      let message; try { message=JSON.parse(event.data); } catch { return; }
      if (message.topic==='realtime:kelo-connect') {
        if (message.event==='phx_reply' && message.ref===joinRef)
          joined=message.payload?.status==='ok' && !!message.payload?.response?.postgres_changes?.length;
        if (message.event==='phx_error' || message.event==='phx_close' ||
            (message.event==='system' && message.payload?.status==='error')) joined=false;
      }
      if (isConnectChange(message)) onChange(message.payload.data);
    };
    socket.onclose=()=>{ joined=false; if (!stopped) timer=setTimeout(open, 4000); };
  };
  const beat=setInterval(()=>{
    if (socket?.readyState!==1) return;
    const current=typeof token==='function'?token():token;
    if (current && boundToken!==current) {
      send('realtime:kelo-connect','access_token',{access_token:current},joinRef);
      boundToken=current;
    }
    send('phoenix','heartbeat',{});
  },25000);
  open();
  return {subscribed:()=>joined,close(){ joined=false; stopped=true; clearInterval(beat); clearTimeout(timer); socket?.close(); }};
}
