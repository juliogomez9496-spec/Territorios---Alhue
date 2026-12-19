const CACHE='alhue-v0911-shell:'+self.registration.scope;
const SHELL=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const index=new URL('./index.html',self.registration.scope).href;
const urls=new Set(SHELL.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);const response=await fetch(new Request('./index.html',{cache:'reload'}));if(!response.ok||!(await response.clone().text()).includes('Territorios Alhué · v0.9.11 PWA beta'))throw Error('La nueva versión todavía no está publicada completa');await c.addAll(SHELL.filter(p=>p!=='./index.html').map(p=>new Request(p,{cache:'reload'})));await c.put(index,response);})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(/^alhue-v(?:0[6789]|09[123456789]|0951|0910|0911)-shell:/.test(k)&&k!==CACHE&&k.endsWith(self.registration.scope))await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;const navigation=r.mode==='navigate'&&(u.pathname===new URL(self.registration.scope).pathname||u.pathname===new URL(index).pathname);if(navigation||urls.has(u.href)){e.respondWith((async()=>{const c=await caches.open(CACHE);const cached=await c.match(navigation?index:r);if(cached)return cached;try{return await fetch(r)}catch{return Response.error()}})());}});
