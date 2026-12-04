import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBridgeReport,bridgeState} from '../src/universal-bridge.mjs';
const good={version:1,cpuCount:8,ramTotalMiB:16000,ramFreeMiB:8000,diskTotalMiB:500000,diskFreeMiB:300000,uptimeSeconds:3600};
test('only bounded non-sensitive numerical metrics accepted',()=>{
  assert.deepEqual(validateBridgeReport(good),good);
  for(const bad of [null,[],{}, {...good,token:'secret'}, {...good,ramFreeMiB:99999},{...good,cpuCount:0},{...good,diskFreeMiB:-1},{...good,uptimeSeconds:Infinity},{...good,version:2}])assert.equal(validateBridgeReport(bad),null);
});
test('stale or absent reports are not displayed',()=>{
  assert.equal(bridgeState(null,1000).available,false);
  assert.equal(bridgeState({at:1000,value:good},31001).available,false);
  assert.equal(bridgeState({at:1000,value:good},2000).report.cpuCount,8);
});
