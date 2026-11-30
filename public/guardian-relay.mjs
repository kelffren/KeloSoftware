// Browser relay primitive: explicit bounded assignments, no background forwarding.
export class GuardianRelay {
 constructor({limit=2,onFailure=()=>{}}={}){this.limit=Math.min(2,Math.max(1,limit));this.edges=new Map();this.onFailure=onFailure;}
 async attach({id,pc,track,sourceId,localId,consent,depth=1}){
  if(!consent||document.hidden||navigator.connection?.saveData||sourceId===localId||!track||track.readyState!=='live'||depth>3||depth<1)throw Error('relay unavailable');
  if(this.edges.has(id)||this.edges.size>=this.limit)throw Error('relay capacity');
  const sender=pc.addTrack(track,new MediaStream([track]));
  const edge={pc,sender,track,ended:()=>{this.detach(id);this.onFailure(id);}};
  this.edges.set(id,edge);track.addEventListener('ended',edge.ended,{once:true});
  try{if(track.kind==='video'){const p=sender.getParameters();if(p.encodings?.length){p.encodings[0].maxBitrate=350000;await sender.setParameters(p);}}}catch(e){this.detach(id);throw e;}
  return sender;
 }
 detach(id){const e=this.edges.get(id);if(!e)return;this.edges.delete(id);e.track.removeEventListener('ended',e.ended);try{e.pc.removeTrack(e.sender);}catch{}}
 stop(){for(const id of [...this.edges.keys()])this.detach(id);}
}
