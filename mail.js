function shareMenu(index=-1){
 const one=index>=0,t=one?data.tasks[index]:null
 const scan=one?t?.photo:data.tasks.some(x=>x.country&&x.photo)
 popup('Share documents','<p class=muted>Choose what leaves your device.</p>'+
 (scan?`<button class="outline shareCategory" onclick="selectCopies(${index})">${icon('file')}<span class=grow>Share original files<small>Choose an available messaging or email app</small></span></button>`:'')+
 `<button class="outline shareCategory" onclick="${one?"shareDetails('document',"+index+")":"pickDocumentDetails()"}">${icon('share')}<span class=grow>Share details only<small>Choose fields and review the message. No attachment.</small></span></button>`+
 (one?'<button class=link onclick="openDoc('+index+')">Back to document</button>':''))
}
function selectCopies(index=-1){
 const docs=data.tasks.filter((d,i)=>d.country&&d.photo&&(index<0||index===i))
 popup('Share original files','<small>Select documents. Each file includes all pages and may contain private details or embedded information.</small>'+
 docs.map((d,i)=>`<label class="flex access"><input type=checkbox data-copy="${i}" ${index>=0?'checked':''}><span class=grow><b>${esc(d.name)}</b><small>${esc([d.owner,d.country,d.number?'•••• '+d.number.slice(-4):'',pageLabel(d)].filter(Boolean).join(' · '))}</small></span></label>`).join('')+
 '<p class=muted>Check the recipient in the next app. Copies cannot be revoked.</p><button id=chooseApp class=primary>Choose app</button><small role=status></small>')
 const button=modal.querySelector('#chooseApp'),status=modal.querySelector('[role=status]')
 const selected=()=>Array.from(modal.querySelectorAll('[data-copy]:checked'),x=>docs[x.dataset.copy])
 function update(){
 const list=selected()
 button.disabled=!list.length
 button.textContent=list.length?'Share '+list.length+' file'+(list.length===1?'':'s')+' · Choose app':'Choose app'
 }
 modal.querySelectorAll('[data-copy]').forEach(x=>x.onchange=update)
 update()
 button.onclick=async()=>{
 const items=selected()
 if(!items.length||button.disabled)return
 button.disabled=true;status.textContent='Preparing files…'
 try{
 const keys=items.map(d=>d.photo)
 status.textContent=await device('sharePDFs',{keys:JSON.stringify(keys)})
 }catch(err){status.textContent=String(err)}
 finally{update()}
 }
}
