import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
const hash = value => createHash('sha256').update(value).digest();
export function createRemotePairing({now=Date.now, ttl=120000}={}) {
  const pending = new Map();
  function sweep(){for(const [id,p] of pending)if(p.expires<=now())pending.delete(id);}
  return {
    issue(ownerId, deviceId) {
      if(!ownerId || !deviceId)throw new Error('Identity required');
      sweep();
      if(pending.size>=100)throw new Error('Pairing capacity reached');
      for(const [id,p] of pending)if(p.ownerId===ownerId&&p.deviceId===deviceId)pending.delete(id);
      const id=randomBytes(16).toString('hex'), secret=randomBytes(32).toString('hex');
      const expires=now()+ttl;
      pending.set(id,{ownerId,deviceId,digest:hash(secret),expires});
      return {id,secret,expires};
    },
    redeem({id,secret,ownerId}) {
      sweep();
      const p=pending.get(id);
      if(!p || p.ownerId!==ownerId || typeof secret!=='string' || !/^[a-f0-9]{64}$/.test(secret) || !timingSafeEqual(p.digest,hash(secret)))return null;
      pending.delete(id);
      return {ownerId:p.ownerId,deviceId:p.deviceId};
    },
    cancel(ownerId,deviceId){for(const [id,p] of pending)if(p.ownerId===ownerId&&p.deviceId===deviceId)pending.delete(id);}
  };
}
