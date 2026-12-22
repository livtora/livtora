function documentNumber(text){
 const raw=text.toUpperCase().replace(/[٠-٩۰-۹]/g,x=>String(x.charCodeAt(0)&15)).replace(/[–—]/g,'-')
 const id=raw.match(/\b784[- ]?\d{4}[- ]?\d{7}[- ]?\d\b/)||raw.match(/\b[A-Z]{5}\d{4}[A-Z]\b/)
 if(id)return id[0]
 if(/AADHAAR|UIDAI/.test(raw)){
 const a=raw.match(/\b\d{4} \d{4} \d{4}\b/)
 if(a)return a[0]
 }
 const dl=raw.match(/\b(?:DL|DRIVING LICEN[CS]E|LICEN[CS]E)\s*(?:NO\.?|NUMBER|#)?\s*[:.]?\s*([A-Z]{2}[- ]?\d{2}[- ]?\d{4}[- ]?\d{7})\b/)
 if(dl)return dl[1]
 const reg=raw.match(/\b(?:REGISTRATION|REGN\.?)\s*(?:NO\.?|NUMBER|#)\s*[:.]?\s*([A-Z]{2}[- ]?\d{1,2}[- ]?[A-Z]{1,3}[- ]?\d{4})\b/)
 if(reg)return reg[1]
 const mrz=raw.replace(/[ \t]/g,'').match(/(?:^|\n)([A-Z0-9<]{9})\d[A-Z<]{3}\d{7}[MFX<]\d{7}/)
 if(mrz&&/^P[A-Z<][A-Z]{3}/m.test(raw))return mrz[1].replace(/<+$/,'')
 const label=raw.match(/\b(?:PASSPORT|DOCUMENT|LICEN[CS]E|VISA|ID|POLICY|CERTIFICATE|PERMIT|INVOICE|MEMBER|REGISTRATION|REFERENCE|FILE)\s*(?:NO\.?|NUMBER|#)\s*[:.]?\s*([A-Z0-9][A-Z0-9\/-]{4,29})\b/)
 return label&&/\d/.test(label[1])?label[1]:''
}
function smartRecord(item,source){
 const raw=item.text||'',x=parseScan(raw), match=resolveOwner(x.owner,raw)
 const owner=source?(match&&match!==source.who||!match&&x.owner?'':source.who):match
 return {docId:uid(),country:x.country||'',name:x.kind||'',holder:x.owner||'',birth:x.birth,issued:x.issued,number:documentNumber(raw),address:scanAddress(raw),owner,
 target:x.target||null,purpose:x.target?'Expiry':'None',date:x.target?notifyDate(x.target,30):null,lead:x.target?30:null,
 cat:'Government',k:'file',pages:Number(item.pages)||1,pdf:!!item.draft,photo:item.photo,people:[],downloads:[]}
}
let batch=null
async function offerShared(){
 if(!ready||modal.open||batch)return
 try{
 const r=await device('incoming')
 if(r?.failed==='yes')warning('A shared file could not be opened. Try saving it to Files first.')
 if(Number(r?.count)>0&&!modal.open&&!batch){
  popup('Shared with Livtora','<p>Read '+Number(r.count)+' shared file(s) on this device? Review the details before saving.</p><button class=primary id=receive>Scan and review</button><button class=link id=ignore>Discard</button>')
  const discard=async()=>{modal.oncancel=null;await device('dismiss');modal.close()}
  modal.querySelector('[aria-label=Close]').onclick=discard
  modal.querySelector('#ignore').onclick=discard
  modal.oncancel=e=>{e.preventDefault();discard()}
  modal.querySelector('#receive').onclick=()=>smartImport(null,true)
 }
 }catch{}
}
document.querySelector('dialog').addEventListener('close',()=>setTimeout(offerShared,100))
async function smartImport(source=null,incoming=false){
 if(batch)return
 const b=batch={items:[],busy:true}
 popup('Smart Import','<p role=status>Choose one or more PDFs or images.</p>')
 const status=modal.querySelector('[role=status]')
 modal.querySelector('[aria-label=Close]').hidden=true
 modal.oncancel=e=>e.preventDefault()
 try{
 const names=await device(incoming?'takeIncoming':'batch')
 for(const [i,name] of names.entries()){
 status.textContent='Reading '+(i+1)+' of '+names.length+' · '+name
 try{
 const item=await device('nextFile')
 if(!item.photo)throw Error()
 b.items.push({name,record:smartRecord(item,source),issue:item.issue,text:item.text})
 }catch{b.items.push({name,issue:'Cannot read this file. Check PDF lock or file format.'})}
 }
 if(!b.items.length){endBatch();return}
 b.busy=false
 if(b.items.length===1&&b.items[0].record){
  b.items[0].single=true
  docForm(-1,{entry:b.items[0]})
 }else batchSummary()
 }catch(e){endBatch();if(!String(e).includes('Cancelled'))warning('Import failed. Try again from Files.')}
}
function endBatch(){
 batch=null;modal.oncancel=null
 device('clearBatch').catch(()=>{})
 modal.close()
}
function batchFrame(title,html){
 popup(title,html)
 const close=modal.querySelector('[aria-label=Close]')
 close.hidden=true
 modal.oncancel=e=>e.preventDefault()
}
function batchSummary(note=''){
 const b=batch,chosen=b.items.filter(x=>x.record&&!x.skip)
 const done=chosen.filter(x=>x.reviewed).length
 batchFrame('Smart Import','<p>'+done+' of '+chosen.length+' reviewed · Stored on this device</p><div class=stack>'+
 b.items.map(({name,record:r,skip,reviewed,issue},i)=>'<section class=entry><small style="overflow-wrap:anywhere">'+esc(name)+'</small>'+
 (r?'<b>'+esc(r.name||'Choose type')+'</b><small>'+esc([r.owner||'Choose person',r.country||'Choose country',r.pages+' pg',r.target].filter(Boolean).join(' · '))+'</small>':'')+
 (issue?'<p>'+esc(issue)+'</p>':'')+(r?'<div class=flex>'+(!skip?'<button class=outline data-edit="'+i+'">'+(reviewed?'Reviewed · Edit':'Review')+'</button>':'')+'<button class=link data-skip="'+i+'">'+(skip?'Include':'Skip')+'</button></div>':'')+'</section>').join('')+
 '</div><p role=status>'+esc(note)+'</p><button id=all class=primary '+(!done||done!==chosen.length?'disabled':'')+'>Save All ('+chosen.length+')</button><button class=link id=cancelBatch>Cancel import</button>')
 modal.querySelectorAll('[data-edit]').forEach(x=>x.onclick=()=>docForm(-1,{entry:b.items[+x.dataset.edit]}))
 modal.querySelectorAll('[data-skip]').forEach(x=>x.onclick=()=>{const t=b.items[+x.dataset.skip];t.skip=!t.skip;batchSummary()})
 modal.querySelector('#cancelBatch').onclick=()=>{
 batchFrame('Discard import?','<p>Unsaved reviews will be lost. Originals and existing documents will stay unchanged.</p><button class=outline id=keep>Keep reviewing</button><button class=destructive id=discardAll>Discard import</button>')
 modal.querySelector('#keep').onclick=()=>batchSummary()
 modal.querySelector('#discardAll').onclick=endBatch
 }
 modal.querySelector('#all').onclick=async()=>{
 if(b.busy||!done||done!==chosen.length)return
 b.busy=true
 modal.querySelectorAll('button').forEach(x=>x.disabled=true)
 const records=chosen.map(x=>x.record)
 data.tasks.push(...records)
 if(!await save(records.map(x=>x.photo).join(','))){
 data.tasks.splice(-records.length);b.busy=false;batchSummary('Nothing saved. Check storage and retry.');return
 }
 endBatch();render(4);warning('Saved '+done+' document'+(done===1?'':'s')+'.')
 }
}

async function saveSingle(entry,form){
 if(!batch||batch.busy||entry!==batch.items[0])return
 batch.busy=true
 const buttons=form.querySelectorAll('button')
 const states=Array.from(buttons,x=>x.disabled)
 buttons.forEach(x=>x.disabled=true)
 data.tasks.push(entry.record)
 if(!await save(entry.record.photo)){
  data.tasks.pop()
  batch.busy=false
  buttons.forEach((x,i)=>x.disabled=states[i])
  form.querySelector('#when').textContent='Could not save. Check free space and retry.'
  return
 }
 endBatch();render(4);warning('Document saved privately.')
}
