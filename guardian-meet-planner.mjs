// Guardian Meet: deterministic bounded relay planning for one published stream.
export function planRelay(nodes, sourceId, bitrate=1500000, maxDepth=3) {
 if (!Number.isFinite(bitrate)||bitrate<=0||!Number.isInteger(maxDepth)||maxDepth<1) throw Error('invalid limits');
 const eligible=nodes.filter(n=>n&&typeof n.id==='string');
 if(new Set(eligible.map(n=>n.id)).size!==eligible.length||eligible.length>50)throw Error('invalid membership');
 const source=eligible.find(n=>n.id===sourceId);if(!source)throw Error('missing source');
 const capacity=n=>n.consent===true&&n.visible===true&&!n.saveData&&Number.isFinite(n.uploadBudgetBps)?Math.min(3,Math.max(0,Math.floor(n.uploadBudgetBps/bitrate))):0;
 const remaining=eligible.filter(n=>n!==source).sort((a,b)=>capacity(b)-capacity(a)||a.id.localeCompare(b.id));
 const queue=[{node:source,depth:0}],edges=[];
 for(let i=0;i<queue.length&&remaining.length;i++){
  const {node,depth}=queue[i];if(depth>=maxDepth)continue;
  for(let j=0;j<capacity(node)&&remaining.length;j++){
   const child=remaining.shift();edges.push({from:node.id,to:child.id,depth:depth+1});queue.push({node:child,depth:depth+1});
  }
 }
 return {edges,unserved:remaining.map(n=>n.id),bitrate,maxDepth};
}
