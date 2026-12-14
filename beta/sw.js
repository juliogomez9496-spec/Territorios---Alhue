const CACHE='alhue-v07-shell:'+self.registration.scope;
const SHELL=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const index=new URL('./index.html',self.registration.scope).href;
const urls=new Set(SHELL.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(p=>new Request(p,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('alhue-v07-shell:')&&k!==CACHE&&k.endsWith(self.registration.scope))await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;if(r.mode==='navigate'&&(u.pathname===new URL(self.registration.scope).pathname||u.pathname===new URL(index).pathname)){e.respondWith((async()=>{try{let res=await fetch(r,{cache:'no-store'});if(res.ok){let c=await caches.open(CACHE);await c.put(index,res.clone());return res;}}catch{}return (await (await caches.open(CACHE)).match(index))||Response.error()})());return;}if(urls.has(u.href))e.respondWith((async()=>{try{return await fetch(r)}catch{return (await caches.open(CACHE)).match(r)}})());});
