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

// Defer noncritical image decoding and offscreen loading; never alter upload previews.
const optimized=new WeakSet();const pendingImages=new Set();let scheduled=false;
function flushImages(){scheduled=false;let count=0;for(const node of pendingImages){pendingImages.delete(node);if(node.isConnected)optimize(node);if(++count>=30)break}if(pendingImages.size)scheduleImages()}
function scheduleImages(){if(scheduled)return;scheduled=true;if('requestIdleCallback'in window)requestIdleCallback(flushImages,{timeout:1000});else setTimeout(flushImages,50)}
function optimize(root){const imgs=root instanceof HTMLImageElement?[root]:root.querySelectorAll?.('img')||[];for(const img of imgs){if(optimized.has(img)||img.closest('header,dialog')||img.src.startsWith('blob:')||img.src.startsWith('data:'))continue;optimized.add(img);img.decoding='async';if(img.getBoundingClientRect().top>innerHeight*1.5&&!img.hasAttribute('loading'))img.loading='lazy';}}
optimize(document);const observer=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1){pendingImages.add(node);scheduleImages()}});observer.observe(document.body,{childList:true,subtree:true});
