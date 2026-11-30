// Guardian: local-only WebRTC telemetry and conservative upload budgeting.
export function guardianBudget(samples, count, constrained=false){
 const valid=samples.filter(s=>Number.isFinite(s.available)&&s.available>0);
 const capacity=valid.length?Math.min(...valid.map(s=>s.available)):null;
 const poor=samples.some(s=>s.rtt>0.35||s.loss>0.05);
 const ceiling=constrained||poor?350000:750000;
 return Math.round(Math.max(100000,Math.min(ceiling,capacity===null?ceiling:capacity*0.65/Math.max(1,count)-64000)));
}
export function startGuardian(peers,onSample){
 let busy=false,stopped=false;const previous=new WeakMap();
 async function tick(){if(busy||stopped)return;busy=true;try{
 const entries=[...peers.values()],samples=[];
 for(const {pc} of entries){try{const stats=await pc.getStats();let available=null,rtt=0,loss=0;for(const s of stats.values()){
 if(s.type==='candidate-pair'&&s.state==='succeeded'&&s.nominated){available=s.availableOutgoingBitrate??null;rtt=s.currentRoundTripTime??0;}
 if(s.type==='remote-inbound-rtp'&&s.kind==='video'){loss=Math.max(loss,s.fractionLost??0);rtt=Math.max(rtt,s.roundTripTime??0);}
 }samples.push({available,rtt,loss});}catch{}}
 const cap=guardianBudget(samples,entries.length,document.hidden||navigator.connection?.saveData===true);
 if(stopped)return;
 for(const {pc} of entries)for(const sender of pc.getSenders()){if(sender.track?.kind!=='video')continue;try{const old=previous.get(sender);if(old&&Math.abs(old-cap)<50000)continue;const p=sender.getParameters();if(!p.encodings?.length)continue;p.encodings[0].maxBitrate=cap;await sender.setParameters(p);previous.set(sender,cap);}catch{}}
 onSample?.({cap,peers:entries.length,samples});
 }finally{busy=false;}}
 const timer=setInterval(()=>{tick().catch(()=>{});},4000);return ()=>{stopped=true;clearInterval(timer);};
}
