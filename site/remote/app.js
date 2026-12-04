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
  if (image.naturalWidth > 0 && width > 0 && height > 0) {
    const videoRatio = image.naturalWidth / image.naturalHeight;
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

$('watch').onclick = async () => {
  try {
    const opened = await call('/remote-api/open', {});
    $('choose').hidden = true;
    $('view').hidden = false;
    $('code').textContent = opened.code;
    let since = 0;
    let seq = 1;
    let lastMove = 0;
    const send = async command => call('/remote-api/signal', { token: opened.viewerToken, type: 'cmd', payload: { ...command, seq: seq++ } }).catch(() => undefined);
    $('stage').onpointerdown = event => {
      event.preventDefault();
      const at = point(event, $('picture'));
      send({ t: 'button', button: 'left', down: true, x: at.x, y: at.y });
      send({ t: 'button', button: 'left', down: false, x: at.x, y: at.y });
    };
    $('stage').onpointermove = event => {
      if (event.buttons !== 1) return;
      const now = performance.now();
      if (now - lastMove < 120) return;
      lastMove = now;
      const at = point(event, $('picture'));
      send({ t: 'move', x: at.x, y: at.y });
    };
    $('click').onclick = () => send({ t: 'tap', x: 0.5, y: 0.5 });
    setInterval(async () => {
      const pulled = await call('/remote-api/frame/pull', { token: opened.viewerToken, since }).catch(() => null);
      if (!pulled?.frame) return;
      since = pulled.seq;
      $('picture').src = 'data:image/jpeg;base64,' + pulled.frame;
      $('waiting').hidden = true;
    }, 250);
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
  let stream;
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
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    let busy = false;
    let since = 0;
    setInterval(() => {
      if (busy || !ctx || video.videoWidth < 2) return;
      busy = true;
      const scale = Math.min(1, 640 / video.videoWidth);
      canvas.width = Math.max(2, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(2, Math.round(video.videoHeight * scale));
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(async blob => {
        try {
          if (!blob) return;
          const bytes = new Uint8Array(await blob.arrayBuffer());
          let binary = '';
          for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
          const jpeg = btoa(binary);
          if (jpeg.length < 800 || jpeg.length > 100000) return;
          await call('/remote-api/frame', { token: claimed.hostToken, jpeg });
        } finally { busy = false; }
      }, 'image/jpeg', 0.42);
    }, 250);
    setInterval(async () => {
      const pulled = await call('/remote-api/pull', { token: claimed.hostToken, since }).catch(() => null);
      if (!pulled?.messages) return;
      for (const message of pulled.messages) {
        since = Math.max(since, message.seq);
        if (message.type === 'cmd' && message.payload?.t && message.payload.t !== 'ping') {
          await forward(message.payload, $('pin').value.replace(/\D/g, ''));
        }
      }
    }, 250);
    status('Pantalla en camino. El teléfono puede estar en otra red.');
  } catch (error) {
    stream?.getTracks().forEach(track => track.stop());
    status(error.message || 'No se compartió la pantalla.');
    $('status').className = 'error';
    button.disabled = false;
  }
};
