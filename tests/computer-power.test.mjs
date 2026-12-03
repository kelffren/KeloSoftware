import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createHash,randomUUID} from 'node:crypto';
import {mountComputerPower} from '../src/computer-power.mjs';

test('computer relay authenticates both sides, expires and delivers commands at most once',async()=>{
  let time=100000;
  const token='a'.repeat(64),app=express(),events=[];
  app.use(express.json());
  mountComputerPower(app,{agentHash:createHash('sha256').update(token).digest('hex'),ownerId:'owner',now:()=>time,audit:e=>events.push(e),lookupUser:async t=>t==='owner'?{id:'owner',app_metadata:{kelo_admin:true}}:t==='seller'?{id:'owner',app_metadata:{kelo_seller:true}}:t==='other-admin'?{id:'other',app_metadata:{kelo_admin:true}}:null});
  const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
  const call=async(path,auth,body)=>fetch(`http://127.0.0.1:${server.address().port}/computer-api${path}`,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  try{
    assert.equal((await call('/status','bad')).status,401);
    assert.equal((await call('/status','seller')).status,403);
    assert.equal((await call('/status','other-admin')).status,403);
    assert.equal((await call('/agent/poll','bad',{})).status,401);
    assert.equal((await call('/commands','owner',{id:randomUUID(),action:'shutdown',confirmed:true})).status,409);
    assert.equal((await call('/agent/poll',token,{})).status,200);
    assert.equal((await (await call('/status','owner')).json()).online,true);
    assert.equal((await call('/commands','owner',{id:randomUUID(),action:'shutdown'})).status,400);
    assert.equal((await call('/commands','owner',{id:randomUUID(),action:'shell'})).status,400);
    const id=randomUUID(),body={id,action:'check'};
    assert.equal((await call('/commands','owner',body)).status,202);
    assert.equal((await call('/commands','owner',body)).status,200);
    assert.equal((await call('/commands','owner',{...body,action:'shutdown',confirmed:true})).status,409);
    assert.equal((await call('/commands','owner',{id:randomUUID(),action:'check'})).status,429);
    assert.equal((await (await call('/agent/poll',token,{})).json()).command.id,id);
    assert.equal((await (await call('/agent/poll',token,{})).json()).command,null);
    await call('/agent/poll',token,{result:{id,status:'accepted'}});
    assert.equal((await (await call('/status','owner')).json()).lastCommand.status,'accepted');
    time+=31000;await call('/agent/poll',token,{});
    const expired=randomUUID();await call('/commands','owner',{id:expired,action:'shutdown',confirmed:true});
    time+=31000;
    assert.equal((await (await call('/status','owner')).json()).online,false);
    assert.equal((await (await call('/agent/poll',token,{})).json()).command,null);
    assert.equal((await (await call('/status','owner')).json()).lastCommand.status,'expired');
    assert.equal(events.filter(e=>e.id===id&&e.event==='delivered').length,1);
  }finally{await new Promise(r=>server.close(r))}
});
