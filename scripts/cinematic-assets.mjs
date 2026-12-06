// Read-only inventory + explicit extraction. Usage: node scripts/cinematic-assets.mjs <cloned-source-root>.
// Never executes upstream code; copies only reviewed SVGs and records other candidate paths for later review.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const root=process.argv[2];if(!root)throw Error('Supply the directory containing cloned sources');
const specs={
 'motion-canvas':{sha:'7b91435c301d530351dcf5ebb91dd139c002e405',url:'https://github.com/motion-canvas/motion-canvas',allowed:['packages/ui/src/img/checkmark.svg','packages/ui/src/img/dropdown.svg']},
 'concept-canvas':{sha:'910c987902820c6ab281f25745eaa6b707ad7599',url:'https://github.com/Liu-524/concept-canvas',allowed:[]},
 'howler.js':{sha:'1d3053576a860e9854645493ad6c4a72c6cc6e45',url:'https://github.com/goldfire/howler.js',allowed:[]},
 'three.js':{sha:'ac926522cc6c56dbf89c9d914791da28367b4b31',url:'https://github.com/mrdoob/three.js',allowed:[]}
};
const out='packages/kelo-cinematic/src/assets';mkdirSync(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const inventory=[];
for(const [name,spec] of Object.entries(specs)){
 const dir=join(root,name), git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8'});
 if(git('rev-parse','HEAD').trim()!==spec.sha)throw Error('Unreviewed revision '+name);
 const files=git('ls-files','-z').split('\0').filter(p=>/\.(svg|png|jpe?g|webp|gif|avif|wav|mp3|ogg|m4a|aac|flac|woff2?|ttf|otf|glb|gltf|fbx|mp4|webm|lottie)$/i.test(p));
 for(const path of files){
  const approved=spec.allowed.includes(path), record={repository:spec.url,commit:spec.sha,path,status:approved?'approved':'review-required'};
  if(approved){
   const file=join(dir,path),data=readFileSync(file),name=path.split('/').at(-1);
   if(/<script|<foreignObject|\son\w+\s*=|(?:href|src)\s*=/i.test(data.toString()))throw Error('Active SVG '+path);
   copyFileSync(file,join(out,name));Object.assign(record,{license:'MIT',hash:sha(data),permanent:join(out,name),evidence:'Root LICENSE and UI-owned non-brand geometry'});
  }
  if(name==='three.js'&&path.includes('textures/lensflare/'))record.status='excluded-noncommercial';
  inventory.push(record);
 }
}
const concept=specs['concept-canvas'];
const source='anims/neural-networks.js';
inventory.push({repository:concept.url,commit:concept.sha,path:source,status:'adapted',license:'MIT',sourceHash:sha(readFileSync(join(root,'concept-canvas',source))),hash:sha(readFileSync('packages/kelo-cinematic/src/neural-animation.mjs')),permanent:'packages/kelo-cinematic/src/neural-animation.mjs'});
// Existing approved sound assets are referenced, not duplicated. Preserve exact local bytes and credits.
for(const file of ['correct.mp3','wrong.mp3','finish.mp3']){
 const path='packages/kelo-visual/src/audio/'+file;
 inventory.push({repository:'Kenney Interface Sounds 1.0',path,status:'reused',license:'CC0-1.0',hash:sha(readFileSync(path)),permanent:path,evidence:'packages/kelo-visual/src/audio.js'});
}
const reviewed=inventory.filter(a=>a.permanent);
const pending=Object.entries(specs).map(([name,spec])=>({repository:spec.url,commit:spec.sha,reviewRequired:inventory.filter(a=>a.repository===spec.url&&a.status==='review-required').map(a=>a.path),noncommercial:inventory.filter(a=>a.repository===spec.url&&a.status==='excluded-noncommercial').map(a=>a.path)}));
writeFileSync('docs/KELO-CINEMATIC-ASSET-INVENTORY.json',JSON.stringify({count:inventory.length,reviewed,pending},null,2)+'\n');
console.log('Reviewed inventory:',inventory.length,' records; approved/used:',inventory.filter(x=>['approved','adapted','reused'].includes(x.status)).length);
