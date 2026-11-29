export function createRenewal({requestToken,save,getEpoch}) {
 let pending=null;
 return async function renew(token){
  const epoch=getEpoch();
  if(pending?.epoch===epoch)return pending.promise;
  const job={epoch};
  job.promise=(async()=>{const session=await requestToken(token);if(epoch!==getEpoch())throw Error('Sesión cerrada');save(session)})();
  pending=job;
  try{await job.promise}finally{if(pending===job)pending=null}
 };
}
