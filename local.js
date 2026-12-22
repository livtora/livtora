// Device adapter for the browser edition. No server API or telemetry.
const phone=(()=>{
 const codec=new TextEncoder(), text=new TextDecoder(), random=n=>crypto.getRandomValues(new Uint8Array(n))
 let db,key,session=false,queue=[],stage=new Map(),sequence=Promise.resolve(),version=0
 const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve(true);tx.onabort=()=>reject(tx.error||Error('Write cancelled.'))})
 const read=id=>new Promise((resolve,reject)=>{
  const req=db.transaction('files').objectStore('files').get(id)
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
 })
 const seal=async(id,value)=>{
  const iv=random(12)
  return {iv,bytes:await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:codec.encode(id)},key,codec.encode(value))}
 }
 const get=async id=>{
  if(stage.has(id))return stage.get(id)
  const box=await read(id)
  if(!box)return ''
  return text.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:box.iv,additionalData:codec.encode(id)},key,box.bytes))
 }
 async function put(id,value,batch=''){
  const entries=[[id,await seal(id,value)]]
  for(const uid of batch.split(',').filter(Boolean)){
   if(!stage.has(uid))throw Error('Missing attachment')
   entries.push([uid,await seal(uid,stage.get(uid))])
  }
  const tx=db.transaction('files','readwrite'),store=tx.objectStore('files')
  const complete=done(tx)
  if(id==='records'){
   const req=store.get('version')
   req.onsuccess=()=>{
    if((req.result||0)!==version){tx.abort();return}
    store.put(version+1,'version')
   }
  }
  for(const [name,box] of entries)store.put(box,name)
  await complete
  if(id==='records')version++
  return true
 }
 async function unlock(){
  accountChrome(false)
  const intro=await read('unlock')
  const first=!intro
  view.innerHTML=`<article class="entryPanel stack"><div class=logo><img alt="" src="./icon192.png">Livtora</div><h1>${first?'Set up Livtora':'Welcome back'}</h1>
   <p>${first?'Create a passphrase to unlock your documents on this device. Keep it safe. It cannot be reset.':'Enter your local passphrase to unlock your documents.'}</p>
   <form><label>Passphrase<input type=password name=pass minlength=12 required autocomplete=off placeholder="At least 12 characters"></label>
   ${first?'<label>Confirm passphrase<input type=password name=again required autocomplete=off></label>':''}
   <p role=status></p><button class=primary>${first?'Get started':'Unlock'}</button></form>
   <small>Browser edition · Preview with sample files. Clearing site data, losing this device or removing the app may erase your records. No cloud sync.</small>
   ${navigator.standalone||matchMedia('(display-mode: standalone)').matches?'':'<a style="display:block;color:var(--a);margin-top:16px" href="./#devices">How to install Livtora</a>'}</article>`
  const f=view.querySelector('form'),status=f.querySelector('[role=status]')
  f.onsubmit=async e=>{
   e.preventDefault()
   if(first&&f.elements.again.value!==f.elements.pass.value){status.textContent='Passphrases must match.';return}
   f.querySelector('button').disabled=true
   try{
    const salt=intro?.salt||random(16)
    const material=await crypto.subtle.importKey('raw',codec.encode(f.elements.pass.value),'PBKDF2',false,['deriveKey'])
    key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    if(first){
     const box=await seal('unlock','Livtora')
     const tx=db.transaction('files','readwrite')
     tx.objectStore('files').add({...box,salt},'unlock')
     await done(tx)
    }else if(await get('unlock')!=='Livtora')throw Error()
    version=await read('version')||0
    f.reset()
    await beginUnlock()
   }catch{key=null;status.textContent=first?'Cannot create storage. Check browser settings or reload.':'Could not unlock. Check your passphrase.'}
   finally{f.querySelector('button').disabled=false}
  }
 }
 async function boot(){
  if(!crypto.subtle||!window.indexedDB)throw Error('Open from HTTPS in a current browser.')
  const req=indexedDB.open('livtora-local-v1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('files')
  db=await new Promise((ok,no)=>{req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)})
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>warning('Offline installation unavailable.'))
  if(location.hash.startsWith('#incoming=')){
   const id=location.hash.slice(10)
   history.replaceState(null,'',location.pathname)
   try{incoming=await collect(id)}catch{}
   if(!incoming.length)warning('Share unavailable. Save to Files, then choose Add document → Import from Files.')
   else warning('Unlock to review '+incoming.length+' shared file(s). Nothing has been saved yet.')
  }
  await unlock()
 }
 function base32(bytes){
  let out='',bits=0,v=0
  for(const b of bytes){v=v<<8|b;bits+=8;while(bits>=5){bits-=5;out+='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[(v>>>bits)&31]}}
  return out
 }
 async function otp(secret,n){
  const k=await crypto.subtle.importKey('raw',new Uint8Array(secret),{name:'HMAC',hash:'SHA-1'},false,['sign'])
  const payload=new DataView(new ArrayBuffer(8));payload.setBigUint64(0,BigInt(n))
  const mac=new DataView(await crypto.subtle.sign('HMAC',k,payload.buffer))
  return String((mac.getUint32(mac.getUint8(19)&15)&0x7fffffff)%1000000).padStart(6,'0')
 }
 let pending,attempts=0
 async function authCode({op,code}){
  const saved=JSON.parse(await get('auth')||'null')
  if(op==='status'){session=!saved;return {enabled:!!saved}}
  if(!session&&op!=='unlock')throw Error('Locked')
  if(op==='setup'&&!saved){
   if(!pending||pending.until<Date.now())pending={bytes:[...random(20)],recovery:base32(random(15)),last:0,until:Date.now()+600000}
   return {secret:base32(pending.bytes),recovery:pending.recovery}
  }
  if(op==='cancel'){pending=null;return}
  if(++attempts>5)throw Error('Lock and reopen to retry.')
  const config=saved||pending
  if(!config||(!saved&&config.until<Date.now()))throw Error('Restart setup.')
  const recovery=saved&&code.toUpperCase()===saved.recovery
  if(!recovery){
   const now=Math.floor(Date.now()/30000)
   let found=false
   for(const n of [now,now-1,now+1])if(n>config.last&&await otp(config.bytes,n)===code){found=true;config.last=n;break}
   if(!found)throw Error('Use a fresh code.')
  }
  const enabled=op!=='disable'&&!recovery
  await put('auth',JSON.stringify(enabled?config:null))
  pending=null;session=true;attempts=0;return {enabled}
 }
 let incoming=[]
 function collect(id){
  return new Promise((ok,no)=>{
   if(!/^[a-f0-9-]{36}$/.test(id)||!navigator.serviceWorker?.controller)return no()
   const channel=new MessageChannel()
   const timer=setTimeout(()=>{channel.port1.close();no()},5000)
   channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();ok(e.data)}
   navigator.serviceWorker.controller.postMessage({take:id},[channel.port2])
  })
 }
 function choose(multiple,camera){
  return new Promise((ok,no)=>{
   const input=document.createElement('input')
   input.type='file';input.multiple=multiple;input.accept=camera?'image/jpeg,image/png':'image/jpeg,image/png,image/webp,application/pdf'
   if(camera)input.capture='environment'
   input.onchange=()=>ok([...input.files]);input.oncancel=()=>no(Error('Cancelled'))
   input.click()
  })
 }
 function readFile(file){
  if(!file||file.size>15000000||!['image/jpeg','image/webp','image/png','application/pdf'].includes(file.type))throw Error('Use a JPEG, PNG, WebP or PDF up to 15 MB.')
  return new Promise((ok,no)=>{
   const r=new FileReader()
   r.onload=()=>ok(r.result);r.onerror=()=>no(Error('Cannot read file.'));r.readAsDataURL(file)
  })
 }
 async function original(id){
  const raw=await get(id),[prefix,encoded]=raw.split(',')
  const type=prefix.slice(5,-7)
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'}[type]
  if(!ext)throw Error('Cannot open file.')
  return new File([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))],'Livtora-'+id.slice(0,8)+'.'+ext,{type})
 }
 function download(file){
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 function lock(){session=false;key=null;document.body.replaceChildren();location.reload()}
 async function run(action,x){
  if(action==='lock')return lock()
  if(action==='authenticator')return authCode(x)
  if(!session)throw Error('Locked')
  if(action==='incoming')return {count:incoming.length}
  if(action==='dismiss'){incoming=[];warning('');return}
  if(action==='takeIncoming'){queue=incoming;incoming=[];warning('');return queue.map(x=>x.name)}
  if(action==='previous'||action==='alerts'||action==='discardDraft')return false
  if(action==='get')return get(x.key)
  if(action==='put')return put(x.key,x.value,x.batch)
  if(action==='delete'||action==='eraseLocal'){
   const tx=db.transaction('files','readwrite'),store=tx.objectStore('files')
   if(action==='delete')store.delete(x.key);else store.clear()
   await done(tx)
   if(action==='eraseLocal')lock()
   return true
  }
  if(action==='batch'){queue=await choose(true,false);return queue.map(x=>x.name)}
  if(action==='clearBatch'){queue=[];stage.clear();return true}
  if(action==='nextFile'){
   const photo=crypto.randomUUID()
   const file=queue.shift()
   stage.set(photo,await readFile(file))
   return {photo,...await readDocument(file)}
  }
  if(['camera','photo','file'].includes(action)){
   const [file]=await choose(false,action==='camera')
   return {photo:await readFile(file),...await readDocument(file,x.purpose==='bank')}
  }
  if(action==='rescan')return readDocument(await original(x.key))
  if(action==='export'){download(await original(x.key));return 'Download requested.'}
  if(action==='shareText'){
   if(navigator.share)return navigator.share({text:x.text})
   await navigator.clipboard.writeText(x.text);warning('Copied. Paste into your email or chat.');return
  }
  if(action==='sharePDFs'){
   const files=await Promise.all(JSON.parse(x.keys).map(original))
   if(navigator.canShare?.({files})){await navigator.share({files});return 'Share sheet closed.'}
   return 'File sharing unavailable. Use Download in Documents, then attach the file in your email or chat.'
  }
  throw Error('Unsupported device action')
 }
 let away=0
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){away=Date.now();document.body.style.visibility='hidden'}
  else{if(key&&away&&Date.now()-away>60000)return lock();document.body.style.visibility=''}
 })
 return {boot,device(action,x={}){
  if(action==='lock'||action==='shareText')return run(action,x)
  const p=sequence.then(()=>run(action,x));sequence=p.catch(()=>{});return p
 }}
})()
