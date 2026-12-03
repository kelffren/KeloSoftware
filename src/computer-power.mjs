import {createRemotePairing} from './remote-pairing.mjs';
import {createHash, timingSafeEqual} from 'node:crypto';

export function mountComputerPower(app,{agentHash,ownerId,lookupUser,now=Date.now,audit=entry=>console.info('computer-power',JSON.stringify(entry))}) {
  let lastSeen=0,lastCommand=null;
  const commands=new Map();
  const enabled=/^[a-f0-9]{64}$/.test(agentHash||'')&&Boolean(ownerId);
  const online=()=>lastSeen>0&&now()-lastSeen<25000;
  const clean=()=>{
    for(const [id,c] of commands)if(now()-c.createdAt>3600000)commands.delete(id);
    if(lastCommand?.status==='pending'&&lastCommand.expiresAt<=now())lastCommand.status='expired';
  };
  const log=(command,event)=>audit({id:command.id,action:command.action,actor:ownerId,event,at:new Date(now()).toISOString()});
  app.use('/computer-api',(_q,s,n)=>{s.set('Cache-Control','no-store');n()});
  const device=(q,s,n)=>{
    if(!enabled)return s.status(503).json({error:'Equipo pendiente de configuración'});
    const token=q.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if(!token||!timingSafeEqual(createHash('sha256').update(token).digest(),Buffer.from(agentHash,'hex')))return s.sendStatus(401);
    n();
  };
  const admin=async(q,s,n)=>{
    try{
      const token=q.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
      if(!token)return s.sendStatus(401);
      const user=await lookupUser(token);
      if(!user)return s.sendStatus(401);
      if(user.id!==ownerId||user.app_metadata?.kelo_admin!==true)return s.sendStatus(403);
      n();
    }catch{s.status(503).json({error:'No se pudo verificar tu sesión'})}
  };
  const pairing=createRemotePairing({now});
  app.post('/computer-api/agent/pairing',device,(_q,s)=>{
    try{s.json(pairing.issue(ownerId,'primary-windows'))}
    catch{s.status(429).json({error:'Pairing unavailable'})}
  });
  app.post('/computer-api/pairing/redeem',admin,(q,s)=>{
    if(!enabled)return s.sendStatus(503);
    const {id,secret}=q.body||{};
    const result=pairing.redeem({id,secret,ownerId});
    if(!result)return s.status(400).json({error:'Código inválido o caducado'});
    s.json({deviceId:result.deviceId,verified:true});
  });
  app.post('/computer-api/agent/pairing/cancel',device,(_q,s)=>{
    pairing.cancel(ownerId,'primary-windows');s.sendStatus(204);
  });
  app.post('/computer-api/agent/poll',device,(q,s)=>{
    clean();lastSeen=now();
    const result=q.body?.result,command=result&&commands.get(result.id);
    if(command&&command.status==='delivered'&&['accepted','failed'].includes(result.status)){
      command.status=result.status;log(command,result.status);
    }
    const pending=lastCommand?.status==='pending'?lastCommand:null;
    if(pending){pending.status='delivered';log(pending,'delivered')}
    // A delivered command is never reissued, even when the response is lost.
    s.json({online:true,command:pending?{id:pending.id,action:pending.action,expiresAt:pending.expiresAt}:null});
  });
  app.get('/computer-api/status',admin,(_q,s)=>{
    clean();s.json({configured:enabled,online:online(),lastSeen:lastSeen?new Date(lastSeen).toISOString():null,wakeAvailable:false,lastCommand});
  });
  app.post('/computer-api/commands',admin,(q,s)=>{
    clean();
    if(!enabled)return s.status(503).json({error:'Equipo pendiente de configuración'});
    const {id,action,confirmed}=q.body||{};
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id||'')||!['check','shutdown'].includes(action))return s.status(400).json({error:'Orden no válida'});
    if(action==='shutdown'&&confirmed!==true)return s.status(400).json({error:'Confirma el apagado'});
    const existing=commands.get(id);
    if(existing)return existing.action===action?s.json(existing):s.status(409).json({error:'Identificador ya utilizado'});
    if(!online())return s.status(409).json({error:'La computadora no está conectada'});
    if(lastCommand&&now()-lastCommand.createdAt<30000)return s.status(429).json({error:'Espera 30 segundos entre órdenes'});
    if(commands.size>=120)return s.status(429).json({error:'Demasiadas órdenes; espera unos minutos'});
    lastCommand={id,action,status:'pending',createdAt:now(),expiresAt:now()+30000};
    commands.set(id,lastCommand);log(lastCommand,'requested');s.status(202).json(lastCommand);
  });
}
