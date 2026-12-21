// Inputs are snapshots. Keep the existing library intact and give incoming files fresh keys.
function combinePhone(raw,current,email){
 const source=JSON.parse(raw),saved=current?JSON.parse(current):null
 const old=source.account, prior=source.data
 const result=saved||{version:3,dark:source.dark,account:{members:[]},data:{tasks:[],allow:prior.allow}}
 const a=result.account,d=result.data,files=Object.create(null)
 if(a.importedPhone||!Array.isArray(prior.tasks)||!Array.isArray(old.members))throw Error('Check the previous library before importing.')
 a.name=a.name||old.name||''
 a.mobile=a.mobile||old.mobile||''
 a.legacy=a.legacy??old.legacy??true
 a.email=email||a.email||old.email||''
 const names=new Map()
 for(const person of old.members){
  const address=person.email?.trim().toLowerCase()
  if(address&&address===email){names.set(person.name,'Me');continue}
  const known=address&&a.members.find(p=>p.email?.toLowerCase()===address)
  if(known){names.set(person.name,known.name);continue}
  let name=person.name,i=2
  while([a,...a.members].some(p=>p.name?.toLowerCase()===name.toLowerCase()))name=person.name+' ('+(i++)+')'
  names.set(person.name,name)
  a.members.push({...person,name})
 }
 const remap=t=>{
  if(names.has(t.owner))t.owner=names.get(t.owner)
  for(const key of ['people','downloads'])if(t[key])t[key]=t[key].map(n=>names.get(n)).filter(n=>n&&n!=='Me')
 }
 for(const t of prior.tasks){
  remap(t)
  if(t.photo)t.photo=files[t.photo]??=uid()
  if(t.country)t.docId=uid()
  d.tasks.push(t)
 }
 d.finance??=[]
 for(const r of prior.finance||[]){remap(r);r.id=uid();d.finance.push(r)}
 d.alerts=d.alerts??prior.alerts??false
 a.importedPhone=true
 return {current,raw,value:JSON.stringify(result),files:JSON.stringify(files)}
}
let previousAvailable=false
async function openLibrary(){
 try{
  previousAvailable=!!(await device('previous'))
  if(previousAvailable)return offerPrevious()
  accountChrome(true)
  await start()
 }catch(e){
  view.innerHTML='<article class=stack><p>Could not check earlier records. Your files have not been replaced.</p><button class=primary onclick="openLibrary()">Retry</button><button class=outline onclick="returnWelcome()">Lock</button></article>'
 }
}
function offerPrevious(){
 ready=false
 accountChrome(false)
 view.innerHTML=`<article class="entryPanel stack"><h1>Bring your files together</h1>
 <p>Earlier Livtora records were found on this device. Add them to this device library?</p>
 <small>Only continue if these are your files. They will be available after device unlock. Nothing is uploaded. You can also do this later in Profile.</small>
 <button class=primary id=bring>Add my records</button><button class=outline id=skipImport>Later</button><p role=status></p></article>`
 const go=async()=>{accountChrome(true);await start()}
 view.querySelector('#skipImport').onclick=go
 view.querySelector('#bring').onclick=async()=>{
  const text=view.querySelector('[role=status]'),buttons=view.querySelectorAll('button')
  buttons.forEach(b=>b.disabled=true)
  text.textContent='Checking and copying your files…'
  try{
   const {raw,current}=await device('previous',{confirm:'yes'})
   const ok=await device('importPrevious',combinePhone(raw,current,JSON.parse(current||'{}').account?.email||''))
   if(!ok)throw Error()
   previousAvailable=false
   await go()
  }catch(e){
   text.textContent='Import paused. Keep Livtora installed, check free space and retry on this device. Your earlier files are retained.'
   buttons.forEach(b=>b.disabled=false)
  }
 }
}
