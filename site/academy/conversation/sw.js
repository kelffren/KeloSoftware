// Scope is this lab alone; never touches the parent KELO PWA or its caches.
const CACHE='kelo-call-lab-v3';
const APP=['./','./index.html','./style.css','./app.mjs?v=3','./engine.mjs','./scenarios.mjs','./speech.mjs','./voice.mjs?v=3','./audio/index.mjs?v=3','./audio/dialogue-natural.mp3'];
const PACK=['./voice-pack/manifest.json','./voice-pack/vosk.js','./voice-pack/model.tar.gz'];

// Force revalidation of versioned assets before switching worker versions.
// The sprite has a new filename so stale tabs cannot play it using old offsets.
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(APP.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
  await self.skipWaiting();
})()));

// Migrate a previously installed recognition pack without another 47 MB download.
// Only delete our previous caches after copying available pack files.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const current=await caches.open(CACHE);
  if(await caches.has('kelo-call-lab-v2')){
    const previous=await caches.open('kelo-call-lab-v2');
    for(const path of PACK){
      const url=new URL(path,self.registration.scope).href;
      const response=await previous.match(url);
      if(response&&!await current.match(url))await current.put(url,response);
    }
  }
  await caches.delete('kelo-call-lab-v1');
  await caches.delete('kelo-call-lab-v2');
  await self.clients.claim();
})()));

self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url), scope=new URL(self.registration.scope);
  if(event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(event.request,{ignoreSearch:event.request.mode==='navigate'});
    if(cached)return cached;
    return fetch(event.request);
  })());
});
