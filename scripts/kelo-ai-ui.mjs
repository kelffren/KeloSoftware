import {createLocalUI} from '../src/ai-gateway/local-ui.mjs';
const server=createLocalUI();
server.listen(8787,'127.0.0.1',()=>console.log('KELO AI: http://127.0.0.1:8787'));
