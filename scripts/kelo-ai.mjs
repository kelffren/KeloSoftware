import {createGateway} from '../src/ai-gateway/router.mjs';
const gateway=createGateway();
try{
  const mode=process.argv[2];
  if(mode==='list'){console.log(JSON.stringify(await gateway.discover(),null,2));}
  else if(mode==='ask'){
    // Read JSON via stdin, never interpolate prompts into shell commands.
    let input='';
    for await(const chunk of process.stdin){input+=chunk;if(input.length>70000)throw new Error('Input too large');}
    const result=await gateway.complete(JSON.parse(input));
    console.log(JSON.stringify(result));
    if(result.status!=='ok')process.exitCode=2;
  }else{console.error('Usage: node scripts/kelo-ai.mjs list|ask (ask reads JSON from stdin)');process.exitCode=1;}
}catch{console.error('KELO AI: invalid request or provider unavailable');process.exitCode=1;}
