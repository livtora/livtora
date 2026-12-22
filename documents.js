const regions=new Intl.DisplayNames(['en'],{type:'region'})
const regionCodes='AW AF AO AI AX AL AD AE AR AM AS AQ TF AG AU AT AZ BI BE BJ BQ BF BD BG BH BS BA BL BY BZ BM BO BR BB BN BT BV BW CF CA CC CH CL CN CI CM CD CG CK CO KM CV CR CU CW CX KY CY CZ DE DJ DM DK DO DZ EC EG ER EH ES EE ET FI FJ FK FR FO FM GA GB GE GG GH GI GN GP GM GW GQ GR GD GL GT GF GU GY HK HM HN HR HT HU ID IM IN IO IE IR IQ IS IL IT JM JE JO JP KZ KE KG KH KI KN KR KW LA LB LR LY LC LI LK LS LT LU LV MO MF MA MC MD MG MV MX MH MK ML MT MM ME MN MP MZ MR MS MQ MU MW MY YT NA NC NE NF NG NI NU NL NO NP NR NZ OM PK PA PN PE PH PW PG PL PR KP PT PY PS PF QA RE RO RU RW SA SD SN SG GS SH SJ SB SL SV SM SO PM RS SS ST SR SK SI SE SZ SX SC SY TC TD TG TH TJ TK TM TL TO TT TN TR TV TW TZ UG UA UM UY US UZ VA VC VE VG VI VN VU WF WS YE ZA ZM ZW'.split(' ')
const countries=regionCodes.map(code=>regions.of(code)).sort((a,b)=>a.localeCompare(b))
const localTypes={
'United Arab Emirates':['Emirates ID','Residence visa','Vehicle registration card (Mulkiya)'],
India:['Aadhaar','PAN card','Voter ID (EPIC)','OCI card'],
'United States':['Green Card','Social Security card','State ID'],
'United Kingdom':['UK passport','UK driving licence'],
Canada:['Permanent resident card','Provincial health card'],
Australia:['Medicare card'], 'Saudi Arabia':['Iqama'],Singapore:['NRIC'], Qatar:['Qatar ID'], Pakistan:['CNIC','NICOP'],Philippines:['PhilID'],Germany:['Personalausweis'],France:['Carte nationale d’identité'],Brazil:['CPF'], 'South Africa':['Smart ID card']
}
const general=['Passport','National ID card','Driving licence','Visa','Residence permit','Work permit','Travel document','Vehicle registration','Birth certificate','Marriage certificate','Citizenship certificate','Tax ID','Voter ID','Health card','Police clearance certificate','Land title','Business licence','Professional licence','Other government document']
function notifyDate(date,lead,today=day()){
 const d=new Date(date+'T00:00:00Z')
 d.setUTCDate(d.getUTCDate()-Number(lead))
 return [d.toISOString().slice(0,10),today].sort().pop()
}
function documentOwners(){
 return ['Me',...family().filter(name=>name.trim().toLowerCase()!=='me')]
}
function matchOwner(name){
 const normalize=value=>value.trim().replace(/ +/g,' ').toLowerCase()
 return documentOwners().find(person=>normalize(person)===normalize(name||''))||''
}
function addDocument(member=-1){
 const who=member<0?null:family()[member]
 if(member>=0&&!who)return
 const options=[
 ['files','Import from Files','Choose one or more PDFs or images from Files.'],
 ['camera','Scan document','Capture one photo using your device.'],
 ['photo','Upload picture','Choose a document photo from your library.'],
 ['manual','Enter manually','Fill in the details without an attachment.']
 ]
 popup('Add document',(who?'<p>For <b>'+esc(who)+'</b></p>':'')+'<div class=stack>'+options.map(([key,title,detail])=>
 '<button class="outline finrow" data-method="'+key+'"><span class=grow><b>'+title+'</b><small>'+detail+'</small></span></button>').join('')+'</div><p class=muted>JPEG, PNG, WebP or PDF up to 15 MB each. English text is read on this device. If Livtora is missing from Share, save to Files and import here.</p>')
 modal.querySelectorAll('[data-method]').forEach(button=>button.onclick=()=>{
 const mode=button.dataset.method
 if(mode==='files')return smartImport(who?{who}:null)
 docForm(-1,{mode,who})
 })
}
function docForm(index=-1,source=null){
 const entry=source?.entry, old=entry?.record||data.tasks[index]||{}
 const manual=source?.mode==='manual'
 popup(entry?'Review document':index>=0?'Edit document':manual?'Enter details manually':source?.mode==='camera'?'Scan document':'Upload picture',`<form id="docs" autocomplete=off>
 ${manual?'':scanBox}
 <label>Document number (optional)<input name=identifier maxlength=60 autocomplete=off></label>
 ${choiceField('country','Issuing country or territory',70,'Search or choose a country')}
 ${choiceField('kind','Document type',80,'Search or choose a document')}
 <label>Name on document<input name=holder autocomplete=off maxlength=120 placeholder="Full name as printed"></label>
 <label>Date of birth (optional)<input type=date name=birth></label>
 <label>Issue date (optional)<input type=date name=issued></label>
 <label>Address (optional)<textarea name=address rows=2 maxlength=400 autocomplete=off placeholder="Address as printed on the document"></textarea></label>
 <label>For whom?<select name="owner" required>${documentOwners().map(person=>'<option value="'+esc(person).replaceAll('"','&quot;')+'">'+esc(person)+'</option>').join('')}</select></label>
 <small id="ownerHelp">Choose Me or a name from Profile → People.</small>
 <fieldset><legend>Date to track (optional)</legend><label><input type=radio name=purpose value=Expiry> Expiry</label> <label><input type=radio name=purpose value=Review> Review</label> <label><input type=radio name=purpose value=None checked> No date to track</label></fieldset><div id=dateFields>
 <label><span id=caption>Expiry date</span><input type=date name=target required max="9999-12-31"></label>
 <label>Remind me <input type=number name=lead required min=0 max=3650 value=30> days before <small>Use 0 for the same day.</small></label>
 </div><p id=when aria-live=polite></p>
 <div class=row><button class=primary>${entry?.single?'Save document':entry?'Confirm review':index<0?'Save document':'Save changes'}</button>${index<0?'':'<button type=button class="link danger" id=remove>Delete document</button>'}</div>
 </form>`)
 const f=modal.querySelector('form'),{country,kind,owner,purpose,target,lead}=f.elements
 f.elements.birth.value=old.birth||'';f.elements.issued.value=old.issued||''
 f.elements.address.value=old.address||''
 f.elements.identifier.value=old.number||'';f.elements.holder.value=old.holder||'';country.value=old.country||'';kind.value=old.name||'';owner.value=entry?old.owner:index<0?'Me':matchOwner(old.owner);target.value=old.target||'';purpose.value=old.purpose||'None';lead.value=old.lead??30
 if(source?.who){owner.value=source.who;f.dataset.requestedOwner=source.who}
 const place=()=>resolveCountry(country.value)
 setupChoices(f)
 function update(){
 const skip=purpose.value==='None'
 f.querySelector('#dateFields').hidden=skip
 target.required=lead.required=!skip
 target.disabled=lead.disabled=skip
 if(skip){f.querySelector('#when').textContent='Saved without a reminder. You can add a date later.';return}
 f.querySelector('#caption').textContent=purpose.value+' date'
 f.querySelector('#when').textContent=target.value&&target.validity.valid&&lead.validity.valid?'Reminder · '+notifyDate(target.value,lead.value)+' (today or later)':'Choose a date.'
 }
 f.oninput=()=>{country.setCustomValidity('');kind.setCustomValidity('');update()};update()
 if(entry){
 modal.querySelector('[aria-label=Close]').hidden=true
 const box=f.querySelector('.scanner')
 box.innerHTML='<small>Check the highlighted details and fill any gaps before saving.</small><img hidden alt="Document preview"><div id=pager></div>'
 for(const key of ['identifier','birth','issued','address','country','kind','holder','target','owner'])if(f.elements[key].value)f.elements[key].classList.add('filled')
 if(entry.text){
  const details=document.createElement('details')
  details.innerHTML='<summary>Review detected text</summary><textarea rows=6 readonly aria-label="Detected text"></textarea>'
  details.querySelector('textarea').value=entry.text
  box.append(details)
 }
 if(entry.issue)box.querySelector('small').textContent=entry.issue+' Review the fields below.'
 pageViewer(box.querySelector('img'),box.querySelector('#pager'),old)
 const back=document.createElement('button')
 back.type='button';back.className='link';back.textContent=entry.single?'Cancel import':'Back without changes';back.onclick=()=>entry.single?endBatch():batchSummary();f.prepend(back)
 }
 const savePhoto=entry||manual?null:setupScan(f,old,update)
 if(manual)f.querySelector('#ownerHelp').textContent='No attachment required. Choose yourself or a saved family member.' 
 f.onsubmit=async e=>{
 e.preventDefault()
 if(!documentOwners().includes(owner.value)){owner.reportValidity();return}
 for(const field of [country,kind])if(!field.value.trim()){field.setCustomValidity('Enter a name');field.reportValidity();return}
 const tracked=purpose.value!=='None'
 const record={birth:f.elements.birth.value,issued:f.elements.issued.value,address:f.elements.address.value.trim(),number:f.elements.identifier.value.trim(),docId:old.docId||uid(),country:place(),name:kind.value.trim(),owner:owner.value.trim(),holder:f.elements.holder.value.trim(),target:tracked?target.value:null,purpose:purpose.value,lead:tracked?Number(lead.value):null,date:tracked?notifyDate(target.value,lead.value):null,cat:'Government',k:'file'}
 if(entry){Object.assign(entry.record,record);entry.reviewed=true;if(entry.single)return saveSingle(entry,f);batchSummary();return}
 if(f.saving)return;f.saving=true
 if(manual){record.people=[];record.downloads=[];record.photo=null;record.pdf=false;record.pages=0}
 if(savePhoto&&!await savePhoto(record)){f.saving=false;return}
 if(!f.isConnected){if(record.photo&&record.photo!==old.photo)photoStore("delete",record.photo);return}
 if(index<0)data.tasks.push(record);else data.tasks[index]=record
 if(!await save()){
 if(index<0)data.tasks.pop();else data.tasks[index]=old
 if(record.photo&&record.photo!==old.photo)await photoStore('delete',record.photo)
 f.saving=false;f.querySelector('#when').textContent='Could not save this document. Please check storage.';return
 }
 modal.close();render(4)
 if(old.photo&&old.photo!==record.photo)photoStore('delete',old.photo).catch(()=>warning('Old image could not be removed.'))
 }
 if(source?.mode==='camera'||source?.mode==='photo'){
 const camera=source.mode==='camera'
 f.querySelector('.scanner strong').textContent=camera?'Scan one page in good light':'Choose a picture from Photos'
 f.querySelector(camera?'#upload':'#camera').hidden=true
 f.querySelector('#importFile').hidden=true
 f.querySelector(camera?'#camera':'#upload').click()
 }
 if(index>=0)f.querySelector('#remove').onclick=()=>confirmDelete(index)
}
function confirmDelete(i){
 const t=data.tasks[i];if(!t)return
 const label=t.country?'document':'reminder'
 popup('Delete '+label+'?', '<p><b>'+esc(t.name)+'</b><br>'+esc([t.owner,t.holder,t.country,t.target||t.date].filter(Boolean).join(' · '))+'</p><p>'+(t.country?'This removes only this document, its saved image and reminder. Sent copies stay with their recipients. The original in Photos or Files is unchanged.':'This removes only this reminder.')+'</p><div class="row wrap"><button class=outline id=keep>Cancel</button><button type=button class=destructive id=erase>Delete '+label+'</button></div><p role=status></p>')
 const erase=modal.querySelector('#erase'),keep=modal.querySelector('#keep')
 keep.onclick=()=>modal.close()
 erase.onclick=async()=>{
 if(data.tasks[i]!==t||erase.disabled)return
 erase.disabled=true;keep.disabled=true
 data.tasks.splice(i,1)
 if(!await save()){
 data.tasks.splice(i,0,t);erase.disabled=false;keep.disabled=false
 modal.querySelector('[role=status]').textContent='Unable to save deletion. Try again.';return
 }
 if(t.photo&&!data.tasks.some(x=>x.photo===t.photo)){
 try{await photoStore('delete',t.photo)}catch{
 data.tasks.splice(i,0,t);await save();erase.disabled=false;keep.disabled=false
 modal.querySelector('[role=status]').textContent='Image removal failed. Please retry.';return
 }}
 modal.close();render(page)
 }
}
