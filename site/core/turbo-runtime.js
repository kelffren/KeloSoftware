// Static-only predictive loading. No CRM data, tokens or messages are persisted.
const root=new URL('../',import.meta.url);
const conn=navigator.connection;
const allowed=()=>navigator.onLine&&!conn?.saveData&&!['slow-2g','2g'].includes(conn?.effectiveType)&&!(conn?.rtt>200);
const seen=new Set();let last=Date.now(),running=false;
for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,()=>last=Date.now(),true);
const metrics={bootMs:null,prefetched:0,errors:0};
window.addEventListener('load',()=>{metrics.bootMs=Math.round(performance.now())},{once:true});
async function warm(){if(running||!allowed()||document.hidden||Date.now()-last<5000)return;running=true;try{const nav=document.querySelector('#workspace:not([hidden]) .enterprise-nav');if(!nav)return;const links=[...nav.querySelectorAll('a[href]')];for(const link of links){const u=new URL(link.href);if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname)||seen.has(u.pathname))continue;seen.add(u.pathname);const l=document.createElement('link');l.rel='prefetch';l.href=u.href;l.as='document';l.onload=()=>metrics.prefetched++;l.onerror=()=>{metrics.errors++;seen.delete(u.pathname);l.remove()};document.head.append(l);break}}finally{running=false}}
setInterval(warm,15000);
window.addEventListener('online',warm);
window.keloTurboMetrics=()=>({...metrics});
