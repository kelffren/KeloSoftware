// Scope is this lab alone; never touches the parent KELO PWA or its caches.
const CACHE='kelo-call-lab-v5';
const APP=['./','./index.html','./style.css','./app.mjs?v=5','./engine.mjs?v=5','./scenarios.mjs?v=5','./language.mjs?v=5','./speech.mjs','./voice.mjs?v=5','./audio/intent-index.mjs','./audio/dialogue-intent.mp3'];
const PACK=['./voice-pack/manifest.json','./voice-pack/vosk.js','./voice-pack/model.tar.gz'];

// Force revalidation of versioned assets before switching worker versions.
// v5 preserves the exact v4 audio sprite and offsets; only language changes.
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(APP.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
  await self.skipWaiting();
})()));

// Migrate a previously installed recognition pack without another 47 MB download.
// Only delete our previous caches after copying available pack files.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const current=await caches.open(CACHE);
  for(const previousName of ['kelo-call-lab-v4','kelo-call-lab-v3','kelo-call-lab-v2']){
    if(!await caches.has(previousName))continue;
    const previous=await caches.open(previousName);
    for(const path of PACK){
      const url=new URL(path,self.registration.scope).href;
      const response=await previous.match(url);
      if(response&&!await current.match(url))await current.put(url,response);
    }
  }
  await caches.delete('kelo-call-lab-v1');
  await caches.delete('kelo-call-lab-v2');
  await caches.delete('kelo-call-lab-v3');
  await caches.delete('kelo-call-lab-v4');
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
