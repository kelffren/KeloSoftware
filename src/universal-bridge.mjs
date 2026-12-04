// Typed, bounded reports only. No shell, paths, credentials or arbitrary remote commands.
export const BRIDGE_VERSION=1;
const keys=['cpuCount','ramTotalMiB','ramFreeMiB','diskTotalMiB','diskFreeMiB','uptimeSeconds'];
export function validateBridgeReport(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==BRIDGE_VERSION)return null;
  if(Object.keys(value).some(k=>k!=='version'&&!keys.includes(k)))return null;
  if(!keys.every(k=>Number.isSafeInteger(value[k])&&value[k]>=0&&value[k]<=1e12))return null;
  if(value.cpuCount<1||value.cpuCount>4096||value.ramTotalMiB<1||value.ramFreeMiB>value.ramTotalMiB||value.diskFreeMiB>value.diskTotalMiB)return null;
  return Object.fromEntries(['version',...keys].map(k=>[k,value[k]]));
}
export function bridgeState(report,now=Date.now()){
  if(!report||now-report.at>30000||now<report.at)return {available:false,report:null};
  return {available:true,report:{...report.value,at:new Date(report.at).toISOString()}};
}
