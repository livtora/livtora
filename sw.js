const name='livtora-preview-0120-'+self.registration.scope
const assets=['./','index.html','app.html','manifest.webmanifest','icon192.png','icon512.png','account.js','details.js','directory.js','documents.js','finance.js','import.js','local.js','mail.js','pickers.js','recognition.js','scan.js','sharing.js','smart.js']
self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(c=>c.addAll(assets.map(path=>new Request(path,{cache:'reload'}))))))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!assets.some(path=>new URL(path,self.registration.scope).href===event.request.url))return
 event.respondWith(caches.open(name).then(async cache=>(await cache.match(event.request))||fetch(event.request)))
})

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys()
 await Promise.all(names.filter(k=>k!==name&&k.startsWith('livtora-preview-')&&k.endsWith('-'+self.registration.scope)).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
