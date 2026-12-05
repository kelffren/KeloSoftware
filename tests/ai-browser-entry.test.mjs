import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {Script} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('home opens Groq chat directly',()=>{const h=read('site/index.html');assert.match(h,/id="openKeloAI"/);assert.doesNotMatch(h,/href="\.\/ai\/"/);assert.match(read('site/core/kelo-ai-chat.js'),/getElementById\('openKeloAI'\)/);});
test('browser entry and worker parse and use local inference',()=>{for(const p of ['site/ai/chat.js','site/ai/model-worker.js'])assert.doesNotThrow(()=>new Script(read(p).replace('import.meta.url','"https://example.invalid/"')));const w=read('site/ai/model-worker.js');assert.match(w,/device:'wasm',dtype:'q8'/);assert.match(w,/await generator\(messages/);assert.doesNotMatch(w,/api\.openrouter|api\.openai/);});

test('home hides local installer',()=>assert.doesNotMatch(read('site/index.html'),/id="downloadLocalAI"/));

test('KELO AI conversation module and stylesheet wired into the site',()=>{assert.match(read('site/core/sales-coach.js'),/mountKeloAI/);assert.match(read('site/index.html'),/kelo-ai-chat\.css/);assert.match(read('site/core/kelo-ai-chat.js'),/api\('models'\)/);assert.match(read('site/core/kelo-ai-chat.js'),/api\(useStream\?'free-chat-stream':'free-chat'/);assert.match(read('site/core/kelo-ai-chat.js'),/Guardar historial en este dispositivo/);assert.match(read('site/core/kelo-ai-memory.js'),/sanitizeHistory/);assert.doesNotMatch(read('site/core/kelo-ai-memory.js'),/personalKeys|access_token|refresh_token/);});
