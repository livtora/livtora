const name='livtora-preview-0130-'+self.registration.scope
const assets=['./','index.html','app.html','manifest.webmanifest','icon192.png','icon512.png','account.js','details.js','directory.js','documents.js','finance.js','import.js','local.js','mail.js','pickers.js','recognition.js','scan.js','sharing.js','smart.js','jbig2.wasm','eng.traineddata','qcms_bg.wasm','tesseract-core-lstm.wasm.js','ocr.js','pdf.min.mjs','worker.min.js','openjpeg.wasm','bankscan.js','pdf.worker.min.mjs','tesseract.min.js']
self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(c=>c.addAll(assets.map(path=>new Request(path,{cache:'reload'}))))))
self.addEventListener('fetch',event=>{
 if(event.request.method==='POST'&&event.request.url===new URL('./receive',self.registration.scope).href){
  event.respondWith(receive(event.request));return
 }
 if(event.request.method!=='GET'||!assets.some(path=>new URL(path,self.registration.scope).href===event.request.url.split('#')[0]))return
 event.respondWith(caches.open(name).then(async cache=>(await cache.match(event.request))||fetch(event.request)))
})

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys()
 await Promise.all(names.filter(k=>k!==name&&k.startsWith('livtora-preview-')&&k.endsWith('-'+self.registration.scope)).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))

// One-use handoff to the newly opened app. No file data in URLs or Cache Storage.
const inbox=new Map()
async function receive(request){
 const next=new URL('./app.html',self.registration.scope)
 next.hash='incoming=error'
 try{
  if(Number(request.headers.get('content-length'))>31000000)throw Error()
  const files=(await request.formData()).getAll('files')
  if(!files.length||files.length>10||files.some(f=>!(f instanceof File)||!f.size||f.size>15000000)||
    files.reduce((total,file)=>total+file.size,0)>30000000)throw Error()
  for(const [i,file] of files.entries()){
   const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer())
   const head=String.fromCharCode(...bytes)
   const type=head.startsWith('%PDF-')?'application/pdf':head.startsWith('RIFF')&&head.endsWith('WEBP')?'image/webp':
    bytes[0]===137&&head.slice(1,4)==='PNG'?'image/png':bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'image/jpeg':''
   if(!type)throw Error()
   if(type!==file.type)files[i]=new File([file],file.name,{type})
  }
  if(inbox.size>=4)throw Error()
  const id=crypto.randomUUID()
  inbox.set(id,{files,until:Date.now()+60000})
  setTimeout(()=>inbox.delete(id),60000)
  next.hash='incoming='+id
 }catch{}
 return Response.redirect(next,303)
}
self.addEventListener('message',e=>{
 const id=e.data?.take, item=inbox.get(id)
 if(!e.ports[0]||!e.source?.url||e.source.url.split('#')[0]!==new URL('./app.html',self.registration.scope).href)return
 inbox.delete(id)
 e.ports[0].postMessage(item&&item.until>Date.now()?item.files:[])
})
