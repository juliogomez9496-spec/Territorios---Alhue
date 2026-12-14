const CACHE='alhue-shell-v060-beta-1';
const SHELL=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const urls=new Set(SHELL.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(p=>new Request(p,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('alhue-shell-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;const u=new URL(r.url);if(r.mode==='navigate'&&(u.href===self.registration.scope||u.href===new URL('./index.html',self.registration.scope).href)){e.respondWith((async()=>{try{return await fetch(r,{cache:'no-store'})}catch{return (await caches.open(CACHE)).match('./index.html')}})());return;}if(urls.has(u.href))e.respondWith((async()=>{try{return await fetch(r)}catch{return (await caches.open(CACHE)).match(r)}})());});
