const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 await p.goto('http://127.0.0.1:8091/KeloSoftware/academy/biblioteca/');
 const result=await p.evaluate(async()=>{
  const {wireActions}=await import('../../dashboard/dashboard.js');
  const {createNavigation}=await import('../../core/navigation.js');
  const doc=new DOMParser().parseFromString(await(await fetch('../../')).text(),'text/html');
  document.body.replaceChildren(doc.querySelector('#workspace'));
  const getElement=id=>document.getElementById(id);
  const nav=createNavigation({getElement,getButtons:()=>document.querySelectorAll('[data-view]'),isAdmin:()=>true});
  nav.bind();
  wireActions(document.querySelector('.kdash'),false);
  const trigger=document.querySelector('#kdNav [data-act=menu]');
  const state=()=>{const value=getElement('workspaceMenu').getAttribute('aria-expanded');if(trigger.getAttribute('aria-expanded')!==value)throw Error('Menú desincronizado');return value};
  const states=[];
  for(const target of [trigger,trigger,trigger,document.body,trigger]){
   target.click();states.push(state());
  }
  trigger.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  states.push(state());
  return states;
 });
 assert.deepEqual(result,['true','false','true','false','true','false']);
 console.log('PASS Menú x2, fuera y Escape');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
