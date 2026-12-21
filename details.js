function bankValues(r){
 const active=numbers.get(r.id)
 return {account:active?.account||r.savedAccount||'',iban:active?.iban||r.savedIBAN||''}
}
function bankFields(r){
 const {account,iban}=bankValues(r)
 return [['Account holder',r.holder,true],['Bank',r.org,true],['Account number',account,true],['IFSC',r.ifsc,true],['IBAN',iban,false],['Branch',r.branch,true],['SWIFT / BIC',r.swift,true],['Account type',r.accountType,true]]
}
function isAadhaar(t){return /aadh?aar|aadhar|आधार/i.test(t.name)}
function documentFields(t){
 const aadhaar=isAadhaar(t)
 const name=t.holder||(t.owner==='Me'?account.name:t.owner)
 const fields=[['Name',name,true]]
 if(t.number){
 const slim=t.number.replace(/[ -]/g,'')
 if(aadhaar&&/^\d{12}$/.test(slim)){
 fields.push(['Masked Aadhaar number','XXXX XXXX '+slim.slice(-4),true,1],['Full Aadhaar number',slim.match(/.{4}/g).join(' '),false,1])
 }else fields.push([aadhaar?'Aadhaar number':'Document number',t.number,false])
 }
 fields.push(['Address',t.address,false])
 fields.push(['Issuing country',t.country,false],[t.purpose==='Review'?'Review date':'Expiry date',t.target||'',false])
 return fields
}
function messageText(title,fields){
 const rows=fields.filter(x=>x[1]&&x[2])
 if(!rows.length)return ''
 return '*'+title.replace(/[\r\n*]/g,' ')+'*\n\n'+rows.map(([label,value])=>'*'+label.replace(/^(?:Full|Masked) Aadhaar/,'Aadhaar')+':* '+value.trim().replace(/\s*\n\s*/g,', ')).join('\n')
}
function documentGroup(t){
 return {title:isAadhaar(t)?'Aadhaar details':t.name+' details',fields:documentFields(t).filter(f=>f[1])}
}
function pickDocumentDetails(){
 const docs=data.tasks.filter(t=>t.country).sort((a,b)=>a.owner.localeCompare(b.owner)||a.name.localeCompare(b.name))
 popup('Choose documents','<p>Choose the records to include in one message.</p>'+
 docs.map((t,i)=>'<label class=flex><input type=checkbox data-doc="'+i+'"><span>'+esc(t.name)+'<small>'+esc([t.owner,t.holder,t.country,t.number?'•••• '+t.number.slice(-4):''].filter(Boolean).join(' · '))+'</small></span></label>').join('')+
 '<button class=primary id=continueDetails disabled>Choose fields</button>')
 const next=modal.querySelector('#continueDetails')
 const selected=()=>Array.from(modal.querySelectorAll('[data-doc]:checked'),x=>docs[+x.dataset.doc])
 modal.querySelectorAll('[data-doc]').forEach(x=>x.onchange=()=>next.disabled=!selected().length)
 next.onclick=()=>detailPreview(selected().map(documentGroup),pickDocumentDetails)
}
function shareDetails(type,i,returnTo=null){
 if(type==='document')return detailPreview([documentGroup(data.tasks[i])],()=>openDoc(i))
 const r=finances()[i],v=bankValues(r)
 const fields=r.stock?[['Account holder',r.holder,true],['Broker',r.org,true],['Account number',v.account,false],['Investment',r.asset,true],['Exchange',r.exchange,true],['Units',r.units,false]]:bankFields(r)
 const missing=[]
 if(r.tail&&!v.account)missing.push('account number')
 if(r.ibanTail&&!v.iban)missing.push('IBAN')
 const hint=missing.length?'<small>Only the last four characters of the '+missing.join(' and ')+' were saved. You can share the other fields now.</small>'+(!r.stock?'<button class=link id=editBank>Edit bank details</button>':''):''
 detailPreview([{title:r.stock?'Investment details':'Bank account details',fields:fields.filter(f=>f[1])}],returnTo||(()=>showRecord(i)),hint)
 if(hint&&!r.stock)modal.querySelector('#editBank').onclick=()=>recordForm(false,i)
}
function selectDetails(groups,all){
 for(const group of groups)for(const f of group.fields)f[2]=all&&f[0]!=='Masked Aadhaar number'
}
function combinedDetails(groups){
 return groups.map(g=>messageText(g.title,g.fields)).filter(Boolean).join('\n\n')
}
function detailPreview(groups,back,hint=''){
 popup('Share details','<small>Check all selected fields and full numbers before sending.</small>'+
 '<div class="flex wrap"><button class=link id=selectFields>Select all, including full numbers</button><button class=link id=clearFields>Clear selection</button></div>'+
 groups.map(({title,fields},i)=>'<fieldset><legend>'+esc(title)+'</legend>'+
 fields.map(([label,value,on],j)=>'<label class=flex><input type=checkbox data-group="'+i+'" data-detail="'+j+'" '+(on?'checked':'')+'>'+label+'</label>').join('')+'</fieldset>').join('')+
 (hint?'<div>'+hint+'</div>':'')+
 '<h3>Message preview</h3><div id=message style="white-space:pre-wrap;overflow-wrap:anywhere;padding:14px;border:1px solid currentColor;border-radius:12px"></div><p class=muted>Check the recipient before sending. Select WhatsApp or another app in the share sheet.</p><button class=primary id=sendText>Share message</button><button class=link id=returnDetail>Back</button><small role=status></small>')
 const send=modal.querySelector('#sendText'),preview=modal.querySelector('#message'),boxes=modal.querySelectorAll('[data-detail]'),status=modal.querySelector('[role=status]')
 function update(){
 const text=combinedDetails(groups)
 boxes.forEach(box=>box.checked=groups[+box.dataset.group].fields[+box.dataset.detail][2])
 preview.textContent=text||'Select at least one field.'
 status.textContent=text.length>4000?'Message too long. Share fewer fields or documents at a time.':''
 send.disabled=!text||text.length>4000
 }
 boxes.forEach(box=>box.onchange=()=>{
 const fields=groups[+box.dataset.group].fields,f=fields[+box.dataset.detail]
 if(box.checked&&f[3])fields.forEach(other=>{if(other[3]===f[3])other[2]=false})
 f[2]=box.checked
 update()
 })
 modal.querySelector('#selectFields').onclick=()=>{selectDetails(groups,true);update()}
 modal.querySelector('#clearFields').onclick=()=>{selectDetails(groups,false);update()}
 modal.querySelector('#returnDetail').onclick=back
 update()
 send.onclick=async()=>{
 const text=combinedDetails(groups)
 if(!text||send.disabled)return
 send.disabled=true
 try{await device('shareText',{text});update()}catch{send.disabled=false;status.textContent='Unable to open sharing. Please try again.'}
 }
}
