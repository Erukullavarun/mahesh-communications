/* Cache only public website assets and the unauthenticated sign-in shell. Never cache API responses. */
'use strict';
const CACHE='mahesh-public-shell-v7';
const SHELL=['/','/admin','/customer.js','/admin.js','/requirements.js','/admin.css','/logo.png','/hero.png','/whatsapp-logo.svg','/service-aadhaar.png','/service-pan.png','/service-voter.png','/service-ration.png','/service-certificates.png','/service-id-card.png','/service-driving.png','/service-banking.png','/service-online.png'];
const allow=new Set(SHELL);
function keyFor(path){return path==='/index.html'?'/':path==='/admin.html'?'/admin':path;}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(SHELL.map(p=>new Request(p,{credentials:'omit',cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('mahesh-public-shell-')&&name!==CACHE)await caches.delete(name);
 await self.clients.claim();
})()));
async function publicResponse(request,key){
 const cache=await caches.open(CACHE);
 const saved=await cache.match(key);
 try{
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),saved?6000:30000);
  let response;
  try{response=await fetch(request,{signal:controller.signal});}finally{clearTimeout(timeout);}
  if(response.ok)return response;
  if(!saved||![502,503,504].includes(response.status))return response;
 }catch(error){if(!saved)throw error;}
 return saved;
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.search)return;
 const key=keyFor(url.pathname);
 if(!allow.has(key))return;
 // No API, session, checkout, or private response is intercepted or cached.
 event.respondWith(publicResponse(request,key));
});
