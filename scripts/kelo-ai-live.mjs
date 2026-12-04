import {createGateway} from '../src/ai-gateway/router.mjs';
import assert from 'node:assert/strict';
// Real local inference, no provider credentials, no mock fetcher.
const model=process.env.KELO_OLLAMA_MODEL||'smollm2:135m';
const gateway=createGateway({env:{KELO_OLLAMA_MODEL:model}});
const result=await gateway.complete({prompt:'Say hello in one short sentence.',maxTokens:48});
assert.equal(result.status,'ok',JSON.stringify(result));
assert.equal(result.provider,'ollama');
assert.equal(result.model,model);
assert.ok(result.text.trim());
console.log(JSON.stringify({verified:true,provider:result.provider,model:result.model,response:result.text}));
