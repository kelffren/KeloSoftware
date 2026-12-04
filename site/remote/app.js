const API = 'https://kelo-software-inbox.onrender.com';
const $ = id => document.getElementById(id);
const status = text => { $('status').textContent = text; };

function session() {
  try { return window.sessionStorage.getItem('kelo.office.access') || ''; } catch { return ''; }
}

async function call(path, body) {
  const token = session();
  if (!token) throw Error('Entra desde Inicio, con la sesión abierta, y pulsa Acceso Remote.');
  const response = await fetch(API + path, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(data.error || 'No se pudo conectar con KELO');
  return data;
}

function point(event, image) {
  const rect = event.currentTarget.getBoundingClientRect();
  let left = rect.left, top = rect.top, width = rect.width, height = rect.height;
  const iw = image.videoWidth || image.naturalWidth || 0, ih = image.videoHeight || image.naturalHeight || 0;
  if (iw > 0 && ih > 0 && width > 0 && height > 0) {
    const videoRatio = iw / ih;
    const rectRatio = width / height;
    if (videoRatio > rectRatio) {
      const next = width / videoRatio;
      top += (height - next) / 2;
      height = next;
    } else {
      const next = height * videoRatio;
      left += (width - next) / 2;
      width = next;
    }
  }
  return {
    x: Math.min(1, Math.max(0, width ? (event.clientX - left) / width : 0)),
    y: Math.min(1, Math.max(0, height ? (event.clientY - top) / height : 0)),
  };
}

// simple-peer v9.11.1 (MIT), vendored from upstream; no hosted signaling.
const rtcConfig = {iceServers:[{urls:'stun:stun.l.google.com:19302'}]};
const rtcSignal = (token, payload) => call('/remote-api/signal', {token, type:'rtc', payload:{type:payload.type,sdp:payload.sdp}});
function newPeer(options) {
  if (typeof window.SimplePeer !== 'function' || !window.SimplePeer.WEBRTC_SUPPORT) return null;
  return new window.SimplePeer({...options, trickle:false, config:rtcConfig});
}
// Serialize polls to avoid accumulating requests on slower mobile networks.
function poll(fn, delay) {
  let stopped=false, timer;
  const tick=async()=>{try{await fn();}catch{}finally{if(!stopped)timer=setTimeout(tick,delay());}};
  tick();
  return ()=>{stopped=true;clearTimeout(timer);};
}
$('watch').onclick = async () => {
  try {
    const opened = await call('/remote-api/open', {});
    $('choose').hidden = true;
    $('view').hidden = false;
    $('code').textContent = opened.code;
    let since = 0, signalSince=0, peer=null, direct=false, rtcTimer, active=true;
    let seq = 1;
    const video=$('directVideo'), picture=$('picture');
    const fallback=()=>{
      direct=false; video.onplaying=null; video.hidden=true; video.srcObject=null; picture.hidden=false;
      clearTimeout(rtcTimer);
      const old=peer; peer=null; if(old&&!old.destroyed)old.destroy();
      if(active)status('Modo respaldo · vídeo por servidor');
    };
    const stopSignals=poll(async()=>{
      const result=await call('/remote-api/pull',{token:opened.viewerToken,since:signalSince});
      for(const msg of result.messages||[]){
        signalSince=Math.max(signalSince,msg.seq);
        if(msg.type!=='rtc'||msg.payload?.type!=='offer'||peer||direct||!active)continue;
        try{
          peer=newPeer({initiator:false});
          if(!peer)continue;
          const current=peer;
          let playing=false, connected=false, acked=false;
          const ready=()=>{
            if(!active||peer!==current||!playing||!connected||acked)return;
            try{current.send('kelo-video-ready-v1');acked=true;}catch{fallback();return;}
            direct=true;clearTimeout(rtcTimer);picture.hidden=true;video.hidden=false;$('waiting').hidden=true;
            status('P2P directo · vídeo sin pasar por Render');
          };
          current.on('error',()=>{if(peer===current)fallback();});
          current.on('close',()=>{if(peer===current)fallback();});
          current.on('signal',data=>rtcSignal(opened.viewerToken,data).catch(()=>{if(peer===current)fallback();}));
          current.on('connect',()=>{connected=true;ready();});
          current.on('stream',stream=>{
            if(peer!==current)return;
            video.srcObject=stream;video.hidden=false;
            video.onplaying=()=>{playing=true;ready();};
            stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(peer===current)fallback();},{once:true}));
            video.play().catch(()=>{if(peer===current)fallback();});
          });
          rtcTimer=setTimeout(()=>{if(peer===current&&!direct)fallback();},18000);
          current.signal(msg.payload);
          status('Negociando conexión P2P…');
        }catch{fallback();}
      }
    },()=>direct?3000:500);
    let lastMove = 0;
    const send = async command => call('/remote-api/signal', { token: opened.viewerToken, type: 'cmd', payload: { ...command, seq: seq++ } }).catch(() => undefined);
    $('stage').onpointerdown = event => {
      event.preventDefault();
      const at = point(event, direct ? video : picture);
      send({ t: 'button', button: 'left', down: true, x: at.x, y: at.y });
      send({ t: 'button', button: 'left', down: false, x: at.x, y: at.y });
    };
    $('stage').onpointermove = event => {
      if (event.buttons !== 1) return;
      const now = performance.now();
      if (now - lastMove < 120) return;
      lastMove = now;
      const at = point(event, direct ? video : picture);
      send({ t: 'move', x: at.x, y: at.y });
    };
    $('click').onclick = () => send({ t: 'tap', x: 0.5, y: 0.5 });
    const stopFrames=poll(async()=>{
      if(direct||!active)return;
      const pulled=await call('/remote-api/frame/pull',{token:opened.viewerToken,since});
      if(direct||!active||!pulled?.frame)return;
      since=pulled.seq;picture.src='data:image/jpeg;base64,'+pulled.frame;
      $('waiting').hidden=true;
    },()=>direct?2000:250);
    window.addEventListener('pagehide',()=>{active=false;stopSignals();stopFrames();fallback();},{once:true});
    status('Listo. El código es de un solo uso.');
  } catch (error) {
    status(error.message);
    $('status').className = 'error';
  }
};

$('host').onclick = () => {
  $('choose').hidden = true;
  $('share').hidden = false;
};

async function forward(command, pin) {
  if (pin.length < 4) return;
  await fetch('http://127.0.0.1:9477/input', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...command, pin }),
    targetAddressSpace: 'local',
  }).catch(() => undefined);
}

$('go').onclick = async () => {
  const button = $('go');
  button.disabled = true;
  let stream, peer, stopFrames, stopSignals, active=true, rtcReady=false, rtcTimer;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const claimed = await call('/remote-api/claim', { code: $('pair').value });
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.style.cssText = 'position:fixed;left:-9999px;width:8px;height:8px';
    document.body.append(video);
    await video.play();
    $('preview').srcObject = stream;
    $('preview').hidden = false;
    const resetRtc=()=>{
      rtcReady=false;clearTimeout(rtcTimer);
      const old=peer;peer=null;if(old&&!old.destroyed)old.destroy();
      if(active)status('Modo respaldo · vídeo por servidor');
    };
    try{
      peer=newPeer({initiator:true,stream});
      if(peer){
        const current=peer;
        current.on('error',()=>{if(peer===current)resetRtc();});
        current.on('close',()=>{if(peer===current)resetRtc();});
        current.on('signal',data=>rtcSignal(claimed.hostToken,data).catch(()=>{if(peer===current)resetRtc();}));
        current.on('data',data=>{
          if(peer!==current||!active||String(data)!=='kelo-video-ready-v1')return;
          rtcReady=true;clearTimeout(rtcTimer);status('P2P directo · envío JPEG pausado');
        });
        rtcTimer=setTimeout(()=>{if(peer===current&&!rtcReady)resetRtc();},20000);
      }
    }catch{resetRtc();}
    const stop=()=>{
      if(!active)return;active=false;stopFrames?.();stopSignals?.();resetRtc();
      stream.getTracks().forEach(t=>t.stop());video.remove();
      $('preview').hidden=true;button.disabled=false;status('Pantalla detenida. Genera un nuevo código para reconectar.');
    };
    stream.getVideoTracks().forEach(t=>t.addEventListener('ended',stop,{once:true}));
    window.addEventListener('pagehide',stop,{once:true});
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    let busy = false;
    let since = 0;
    stopFrames=poll(async()=>{
      if (!active || rtcReady || busy || !ctx || video.videoWidth < 2) return;
      busy = true;
      const scale = Math.min(1, 640 / video.videoWidth);
      canvas.width = Math.max(2, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(2, Math.round(video.videoHeight * scale));
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      await new Promise(resolve=>canvas.toBlob(async blob => {
        try {
          if (!blob || rtcReady || !active) return;
          const bytes = new Uint8Array(await blob.arrayBuffer());
          let binary = '';
          for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
          const jpeg = btoa(binary);
          if (jpeg.length < 800 || jpeg.length > 100000) return;
          if(!rtcReady&&active)await call('/remote-api/frame', { token: claimed.hostToken, jpeg });
        } catch{} finally { busy = false;resolve(); }
      }, 'image/jpeg', 0.42));
    },()=>rtcReady?1500:250);
    stopSignals=poll(async()=>{
      const pulled = await call('/remote-api/pull', { token: claimed.hostToken, since }).catch(() => null);
      if (!pulled?.messages) return;
      for (const message of pulled.messages) {
        since = Math.max(since, message.seq);
        if(message.type==='rtc'&&message.payload?.type==='answer'&&peer){
          try{peer.signal(message.payload);}catch{resetRtc();}
        }
        if (active && message.type === 'cmd' && message.payload?.t && message.payload.t !== 'ping') {
          await forward(message.payload, $('pin').value.replace(/\D/g, ''));
        }
      }
    },()=>rtcReady?500:250);
    status(peer?'Negociando P2P · respaldo activo':'Modo respaldo · vídeo por servidor');
  } catch (error) {
    active=false;stopFrames?.();stopSignals?.();clearTimeout(rtcTimer);peer?.destroy();
    stream?.getTracks().forEach(track => track.stop());
    status(error.message || 'No se compartió la pantalla.');
    $('status').className = 'error';
    button.disabled = false;
  }
};
