// Doble de prueba: RTCPeerConnection simulado entre pestañas (BroadcastChannel). Solo ejercita UI/protocolo/señalización;
// la política de Chrome de este box bloquea los candidatos ICE reales (UDP y TURN/TCP).
(()=>{
 const bc=new BroadcastChannel('fake-mesh-rtc'); const pcs={}; const rid=()=>Math.random().toString(36).slice(2,10);
 function synth(label){const c=document.createElement('canvas');c.width=320;c.height=240;const g=c.getContext('2d');let n=0;setInterval(()=>{n++;g.fillStyle='hsl('+(n*4%360)+',55%,32%)';g.fillRect(0,0,320,240);g.fillStyle='#fff';g.font='22px sans-serif';g.fillText('video remoto simulado',20,110);g.fillText(label,20,150)},100);
  const vs=c.captureStream(10);const ac=new AudioContext();const o=ac.createOscillator();const d=ac.createMediaStreamDestination();o.connect(d);o.start();return new MediaStream([...vs.getVideoTracks(),...d.stream.getAudioTracks()])}
 class DC{constructor(l,pc){this.label=l;this.pc=pc;this.readyState='connecting'}send(x){if(this.readyState!=='open')throw new Error('InvalidStateError');bc.postMessage({t:'dc',to:this.pc.remote,data:x})}close(){this.readyState='closed'}}
 class PC extends EventTarget{constructor(){super();this.id=rid();pcs[this.id]=this;this.signalingState='stable';this.iceConnectionState='new';this.connectionState='new';this.iceGatheringState='new';this.senders=[];this.dc=null;this.remote=null;this.localDescription=null;this.remoteDescription=null}
  addTrack(t){const s={track:t,params:{encodings:[{}]},async replaceTrack(n){this.track=n},getParameters(){return JSON.parse(JSON.stringify(this.params))},async setParameters(p){this.params=p}};this.senders.push(s);return s}
  getSenders(){return this.senders} createDataChannel(l){this.dc=new DC(l,this);return this.dc}
  async createOffer(o){return{type:'offer',sdp:'v=0\r\nfake '+this.id+(o&&o.iceRestart?' restart':'')}} async createAnswer(){return{type:'answer',sdp:'v=0\r\nfake '+this.id}}
  async setLocalDescription(d){this.localDescription=d;this.signalingState=d.type==='offer'?'have-local-offer':'stable';this.iceGatheringState='complete';setTimeout(()=>this.onicecandidate&&this.onicecandidate({candidate:{candidate:'candidate:fake',toJSON:()=>({candidate:'candidate:fake 1 udp 1 1.1.1.1 9 typ host',sdpMid:'0'})}}),10);this.dispatchEvent(new Event('icegatheringstatechange'))}
  async setRemoteDescription(d){this.remoteDescription=d;this.remote=d.sdp.split('fake ')[1].split(' ')[0];if(d.type==='offer')this.signalingState='have-remote-offer';else{this.signalingState='stable';bc.postMessage({t:'link',to:this.remote,from:this.id});this._up(this.remote)}}
  async addIceCandidate(){}
  _set(s){this.connectionState=s;this.iceConnectionState=s;this.onconnectionstatechange&&this.onconnectionstatechange();this.oniceconnectionstatechange&&this.oniceconnectionstatechange()}
  _up(r){this.remote=r;if(!this.dc){this.dc=new DC('kelo-interventions',this);this.ondatachannel&&this.ondatachannel({channel:this.dc})}const first=this.dc.readyState!=='open';this.dc.readyState='open';if(first&&this.dc.onopen)this.dc.onopen();this._set('connected');if(!this._track){this._track=1;this.ontrack&&this.ontrack({streams:[synth('par '+r.slice(0,4))]})}}
  close(){if(this.remote)bc.postMessage({t:'close',to:this.remote});this.connectionState='closed';if(this.dc)this.dc.readyState='closed'}}
 bc.onmessage=(e)=>{const m=e.data;const pc=pcs[m.to];if(!pc||pc.connectionState==='closed')return;if(m.t==='link')pc._up(m.from);else if(m.t==='dc'){pc.dc&&pc.dc.onmessage&&pc.dc.onmessage({data:m.data})}else if(m.t==='close')pc._set('disconnected')};
 window.RTCPeerConnection=PC;window.__FAKE_RTC=true;
})();
