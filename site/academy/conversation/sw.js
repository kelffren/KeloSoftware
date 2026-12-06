// Scope is this lab alone; never touches the parent KELO PWA or its caches.
const CACHE='kelo-call-lab-v2';
const APP=['./','./index.html','./style.css','./app.mjs','./engine.mjs','./scenarios.mjs','./speech.mjs','./voice.mjs','./audio/index.mjs','./audio/dialogue.mp3'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP)).then(()=>self.skipWaiting())));
// Remove only our previous version, leaving the parent KELO PWA untouched.
self.addEventListener('activate',event=>event.waitUntil((async()=>{await caches.delete('kelo-call-lab-v1');await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url), scope=new URL(self.registration.scope);
  if(event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  event.respondWith((async()=>{const c=await caches.open(CACHE);const cached=await c.match(event.request,{ignoreSearch:event.request.mode==='navigate'});if(cached)return cached;return fetch(event.request)})());
});
