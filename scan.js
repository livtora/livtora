const scanBox='<section class="scanner"><strong>Scan a document</strong><small>Keep the full page upright and in focus. English text is read here on your device. Check all suggestions.</small><div class="flex"><button type=button class=primary id=camera>Scan document</button><button type=button class=outline id=upload>Upload picture</button></div><button type=button class=link id=importFile>Import from Files</button><img hidden alt="Document preview"><button hidden type=button class=link id=discard>Remove scan</button><small role=status aria-live=polite></small><details id=detected hidden><summary>Review detected text</summary><textarea rows=6 aria-label="Detected text" autocorrect=off spellcheck=false></textarea><button type=button class=link id=reapply>Apply detected text</button></details></section>'
function setupScan(f,old,refresh){
 let pending, busy=false, draft="", pages=old.pages||1, pdf=!!old.pdf
 const el=s=>f.querySelector(s), img=el('img'),status=el('[role=status]'),discard=el('#discard')
 function show(src){discard.hidden=!src;img.hidden=!src||src.startsWith('data:application/pdf');if(!img.hidden)img.src=src;else img.removeAttribute('src')}
 const pager=document.createElement('div')
 img.after(pager)
 function release(){if(draft)device('discardDraft',{draft}).catch(()=>{});draft=''}
 modal.addEventListener('close',release,{once:true})
 if(old.photo){
  const rescan=document.createElement('button')
  rescan.id='rescan';rescan.type='button';rescan.className='outline';rescan.textContent='Fill blanks from saved file'
  rescan.onclick=()=>scan('rescan')
  discard.after(rescan)
  discard.addEventListener('click',()=>rescan.remove())
  discard.hidden=false
  pageViewer(img,pager,old)
 }
 discard.onclick=()=>{resetSuggestions();refresh();release();pager.innerHTML='';pages=0;pdf=false;el('textarea').value='';el('#detected').hidden=true;pending=null;show(null);status.textContent='Save to remove the entire scan.'}
 const suggestions=new Map()
 function resetSuggestions(){
 for(const [key,value] of suggestions){
  const field=f.elements[key]
  if(field.value===value){
   field.value=''
   if(key==='target')f.elements.purpose.value='None'
  }
  field.classList.remove('filled')
 }
 suggestions.clear()
 }
 function applyText(raw){
 resetSuggestions()
 const result=parseScan(raw)
 const fields={identifier:documentNumber(raw),birth:result.birth,issued:result.issued,address:scanAddress(raw),country:result.country,kind:result.kind,holder:result.owner,target:result.target,owner:resolveOwner(result.owner,raw)}
 const requested=f.dataset?.requestedOwner
 const mismatch=requested&&fields.owner&&fields.owner!==requested
 if(mismatch)fields.owner=''
 for(const k of Object.keys(fields)){
 const input=f.querySelector('[name="'+k+'"]')
 if(input.value&&(old.photo||k!=='owner'))continue
 if(fields[k]){input.value=fields[k];input.classList.add('filled');suggestions.set(k,input.value)}
 else if(k==='owner'&&raw.trim()&&(!requested||result.owner||mismatch))input.value=''
 }
 if(!suggestions.has('target'))fields.target=''
 if(fields.target){
  f.querySelector('[name=purpose][value=Expiry]').checked=true
  f.elements.target.readOnly=false
 }
 f.elements.country.dispatchEvent(new Event('autofill',{bubbles:true}))
 refresh()
 const count=suggestions.size
 status.textContent=(!raw.trim()?'No readable text. Try better lighting or enter details manually.':count+' fields detected. Check highlighted details and fill any gaps. ')+(mismatch?'The detected name differs from your selection. Choose the correct person. ':!f.elements.owner?.value&&raw.trim()?'Choose who this is for. ':'')+(fields.target?'Expiry · '+new Date(fields.target+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+(fields.target<day()?' (expired)':'')+'. Tap the date to edit.':result.unclear?'No valid expiry date detected.':'')
 }
 el('#reapply').onclick=()=>applyText(el('textarea').value)
 async function scan(action){
 if(busy)return
 busy=true
 const controls=f.querySelectorAll('button,input,select,textarea')
 controls.forEach(b=>b.disabled=true)
 status.textContent='Reading on this device… This can take a moment.'
 try{
 const result=await device(action,{key:old.photo})
 if(!f.isConnected||!modal.open)return
 if(action!=='rescan'){
 resetSuggestions()
 el('#rescan')?.remove()
 if(!result.draft)release()
 draft=result.draft||''
 pages=Number(result.pages)||1
 pdf=!!draft
 pending=result.photo;show(pending)
 pageViewer(img,pager,{photo:uid(),pdf,pages},draft,pending)
 }
 el('#detected').hidden=!result.text
 el('textarea').value=result.text||''
 controls.forEach(b=>b.disabled=false)
 if(result.text)applyText(result.text)
 else status.textContent=action==='rescan'?'':'File attached.'
 if(result.issue)status.textContent+=' '+result.issue
 status.scrollIntoView({block:'center'})
 }catch(e){status.textContent=String(e)}
 finally{busy=false;controls.forEach(b=>b.disabled=false);refresh()}
 }
 for(const [id,action] of [['#camera','camera'],['#upload','photo'],['#importFile','file']])el(id).onclick=()=>scan(action)
 return async record=>{
 if(busy)return false
 record.pages=pages;record.pdf=pdf;record.photo=old.photo;record.people=old.people||[];record.downloads=old.downloads||[]
 if(pending!==undefined){
 record.photo=pending?uid():null;record.people=[];record.downloads=[]
 try{if(pending&&draft)await device('commitPDF',{draft,key:record.photo});else if(pending)await photoStore('put',pending,record.photo)}catch{status.textContent='Storage unavailable. Free space or remove the photo before saving.';return false}
 }
 return true
 }
}
function family(){return account.members.map(m=>m.name)}
function canExport(t,k){return page===4&&k===-1&&!!t?.photo}
async function downloadOptions(i,k=-1){
 const t=data.tasks[i]
 if(!canExport(t,k))return
 try{await device('export',{key:t.photo})}catch(err){warning(String(err))}
}
function docAction(label,symbol,action,danger=false){
 return `<button type="button" class="${danger?'removeDoc':''}" onclick="${action}">${icon(symbol)}${label}</button>`
}
async function openDoc(i,k=-1){
 const t=data.tasks[i]
 if(!t||k!==-1)return
 const own=k===-1
 const actions=[
 canExport(t,k)?docAction('Download','download','downloadOptions('+i+','+k+')'):'',
 own&&page===4?docAction('Share','share',"shareMenu("+i+")"):'',
 own?docAction('Edit','edit','docForm('+i+')'):'',
 own?docAction('Delete','trash','confirmDelete('+i+')',true):''
 ].join('')
 const info=[['For whom',t.owner],['Name on document',t.holder],['Document number',t.number],['Issuing country',t.country],['Date of birth',t.birth],['Issue date',t.issued],[t.purpose==='Review'?'Review date':'Expiry date',t.target],['Address',own?t.address:null]].filter(x=>x[1]).map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')
 const summary=esc([...new Set([t.owner,t.country].filter(Boolean))].join(' · '))
 popup(esc(t.name),`<section class=docReader>
 <small class=docSummary>${summary}</small>
 ${t.photo?`<div class=docSwitch><button id=seeScan aria-pressed=true>View scan</button><button id=seeInfo aria-pressed=false>Details</button></div>
 <div id=scanPanel><div class=viewer><img alt="Saved document" hidden></div><div class=pageBar><div id=pager></div><button class=link id=zoom>Zoom in</button></div></div>`:''}
 <div id=infoPanel ${t.photo?'hidden':''}><dl>${info}</dl></div>
 ${actions?'<div class=docActions>'+actions+'</div>':''}</section>`)
 if(!t.photo)return
 const q=s=>modal.querySelector(s),img=q('img'),zoom=q('#zoom'),viewer=q('.viewer')
 function switchPanel(scan){
 q('#scanPanel').hidden=!scan;q('#infoPanel').hidden=scan
 q('#seeScan').setAttribute('aria-pressed',String(scan));q('#seeInfo').setAttribute('aria-pressed',String(!scan))
 }
 q('#seeScan').onclick=()=>switchPanel(true)
 q('#seeInfo').onclick=()=>switchPanel(false)
 zoom.onclick=()=>{zoom.textContent=img.classList.toggle('large')?'Fit page':'Zoom in';viewer.scrollTo(0,0)}
 img.onload=()=>viewer.scrollTo(0,0)
 await pageViewer(img,q('#pager'),t)
}
function pageLabel(t){return 'Original file'}
async function pageViewer(img,pager,t,draft='',first=''){
 const count=t.pages||1
 pager.innerHTML='<div class=row><button type=button class=link data-prev>Previous</button><small aria-live=polite></small><button type=button class=link data-next>Next</button></div>'
 const back=pager.querySelector('[data-prev]'),next=pager.querySelector('[data-next]'),label=pager.querySelector('small')
 let index=0
 back.hidden=next.hidden=count===1
 const go=async n=>{
  if(n<0||n>=count)return
  index=n;back.disabled=next.disabled=true
  label.textContent='Loading…'
  try{
   const src=n===0&&first?first:t.pdf?await device('page',{key:t.photo,draft,index:String(n)}):await photoStore('get',t.photo)
   if(!src)throw Error()
   if(!label.isConnected)return
   if(src.startsWith('data:application/pdf')){
    img.hidden=true;label.textContent='PDF attached · Download the original in Documents';return
   }
   img.src=src;img.hidden=false
   label.textContent='Page '+(n+1)+' of '+count
  }catch{if(label.isConnected){img.hidden=true;label.textContent='Page '+(n+1)+' unavailable'}}
  finally{back.disabled=n===0;next.disabled=n===count-1}
 }
 back.onclick=()=>go(index-1);next.onclick=()=>go(index+1)
 await go(0)
}
