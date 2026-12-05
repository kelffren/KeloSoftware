// Independent implementation of bounded agent orchestration. No external code.
export function compactContext(messages,{maxChars=12000,maxMessages=10}={}){
 const kept=[];let size=0;
 for(const m of [...messages].reverse()){if(kept.length>=maxMessages||size+m.content.length>maxChars)break;kept.unshift({role:m.role,content:m.content});size+=m.content.length}
 return {messages:kept,omitted:messages.length-kept.length};
}
export async function runAgent({messages,decide,tools,allowed=[],maxSteps=3,signal}){
 if(!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>5)throw Error('Invalid step budget');
 const trace=[],context=compactContext(messages);const seen=new Set();
 for(let i=0;i<maxSteps;i++){
  signal?.throwIfAborted();
  const next=await decide({messages:context.messages,omitted:context.omitted,trace:structuredClone(trace),remaining:maxSteps-i});
  if(next?.type==='final'&&typeof next.text==='string')return {status:'complete',text:next.text,trace};
  if(next?.type!=='tool'||!allowed.includes(next.name)||!Object.hasOwn(tools,next.name))return {status:'blocked',reason:'tool_not_allowed',trace};
  const key=JSON.stringify([next.name,next.args]);if(seen.has(key))return {status:'blocked',reason:'repeated_action',trace};seen.add(key);
  signal?.throwIfAborted();
  try{const result=await tools[next.name](next.args);trace.push({name:next.name,status:'ok',result:JSON.stringify(result??null).slice(0,4000)})}
  catch{trace.push({name:next.name,status:'error'});return {status:'blocked',reason:'tool_failed',trace}}
 }
 return {status:'blocked',reason:'step_budget',trace};
}
