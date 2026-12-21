const numbers=new Map()
function finances(){return data.finance||[]}
function masked(r){return r.tail?'•••• '+r.tail:r.ibanTail?'IBAN •••• '+r.ibanTail:'Number omitted'}
function accountDisplay(r){
 if(r.stock)return masked(r)
 return bankValues(r).account||(r.tail?'Only last four saved · '+r.tail:r.ibanTail?'IBAN •••• '+r.ibanTail:'No account number')
}
function accountLabel(r){return [r.nickname,r.org||r.holder||'Bank account'].filter(Boolean).join(' · ')}
function bankDirectory(){
 const list=financeList(undefined,true)
 popup('Bank details','<button class=primary onclick="recordForm(false)">+ Add bank account</button>'+(list||'<p class=muted style="margin-top:16px">Add your first account by scanning a passbook, uploading a picture or entering details.</p>'))
}
function financeList(person,banksOnly=false){
 const entries=finances()
 return entries.filter(r=>!banksOnly||!r.stock).map(r=>'<button class="outline finrow" onclick="showRecord('+finances().indexOf(r)+','+(person===undefined?-1:family().indexOf(person))+')"><span class="tile">'+icon(r.stock?'file':'home')+'</span><span class=grow><b>'+esc(person===undefined?accountLabel(r):r.org||r.holder||'Bank account')+'</b><small>'+esc([r.stock?r.asset:'Bank account',accountDisplay(r)].filter(Boolean).join(' · '))+'</small></span><small>'+ 'On device' +'</small></button>').join('')
}
function financePanel(){
 const count=finances().filter(r=>!r.stock).length
 return '<article class="finance"><div class=row><h2>Banks & investments</h2><span class=tile>'+icon('bank')+'</span></div><p class=muted>'+count+' bank account'+(count===1?'':'s')+' · Each new record starts private.</p><div class="flex actions"><button class=primary onclick="recordForm(false)">+ Add bank account</button><button class=outline onclick="recordForm(true)">+ Shares & investments</button></div>'+financeList()+'<small class=note>Bank account numbers are saved in full on this device.</small></article>'
}
function recordForm(stock,i=-1){
 const old=finances()[i], previous=old?bankValues(old):{}
 const field=(k,title,hint,extra='')=>'<label>'+title+'<input autocomplete="off" name="'+k+'" maxlength=80 placeholder="'+hint+'" '+extra+'></label>'
 popup((old?'Edit ':'Add ')+(stock?'investment':'bank account'),'<form id=fin autocomplete=off><small>Do not enter passwords, PINs, card numbers or login codes.</small>'+
 (stock?'':field('nickname','Private nickname (optional)','Salary, savings or travel'))+
 field('org',stock?'Broker or platform':'Bank name (optional)',stock?'Broker name':'Bank name',stock?'required':'')+
 field('holder','Account holder (optional)','Full name')+
 field('number',stock?'Trading or demat account number (optional)':'Bank account number (optional)',stock&&old?.tail?'Leave blank to keep '+masked(old):'Account number',stock?'type=password':'type=text spellcheck=false autocapitalize=none')+
 (!stock&&old?.tail&&!previous.account?'<small>Only the last four digits were saved. Add the complete number once to display and share it.</small>':'')+
 (stock?'<small>Only the last four characters are kept after locking.</small>':
 field('ifsc','IFSC (optional)','11 characters','autocapitalize=characters')+
 field('iban','IBAN (optional)',old?.ibanTail?'Leave blank to keep •••• '+old.ibanTail:'International bank account number','type=password')+
 '<button type=button class=link id=verifyBank>Show IBAN</button>'+
 (old?.ibanTail?'<label class=flex><input type=checkbox name=clearIBAN>Remove IBAN</label>':'')+
 field('swift','SWIFT / BIC (optional)','Bank identifier')+
 field('accountType','Account type (optional)','Savings or current')+
 '<label class=flex><input type=checkbox name=rememberIBAN '+((old?.keepIBAN??!!old?.savedIBAN)?'checked':'')+'>Keep full IBAN on this device</label>'+
 '<small>The full bank account number is saved locally. IBAN storage is optional.</small>')+
 (old?.tail?'<label class=flex><input type=checkbox name=clear>Remove saved number</label>':'')+
 (stock?field('asset','Company, fund or ticker','Example Industries · EXM','required')+field('exchange','Stock exchange (optional)','NSE')+field('units','Shares or units (optional)','25','type=number min=0 step=any'):field('branch','Branch or country (optional)','Dubai'))+
 '<p role=status></p><button class=primary>Save record</button></form>')
 const f=modal.querySelector('#fin')
 if(!stock){
  const input=f.elements.number
  input.value=previous.account||''
  if(f.elements.clear)f.elements.clear.onchange=()=>{input.disabled=f.elements.clear.checked}
 }
 for(const key of ['nickname','org','holder','branch','asset','exchange','units','ifsc','swift','accountType'])if(f.elements[key])f.elements[key].value=old?.[key]||''

 if(!stock){
  const show=f.querySelector('#verifyBank')
  show.onclick=()=>{
   const reveal=f.elements.iban.type==='password'
   f.elements.iban.type=reveal?'text':'password'
   show.textContent=reveal?'Hide IBAN':'Show IBAN'
  }
 }
 f.onsubmit=async e=>{
 e.preventDefault()
 if(f.reading)return
 const form=new FormData(f),read=k=>String(form.get(k)||'').trim()
 const number=read('number').replace(/[ -]/g,''),clear=form.has('clear')
 const error=s=>f.querySelector('[role=status]').textContent=s
 if(stock&&(!read('org')||!read('asset')))return error('Complete the required fields.')
 if(number&&!/^[A-Za-z0-9]{5,40}$/.test(number))return error('Use 5 to 40 letters or digits for the account number.')
 if(number&&clear)return error('Choose either a replacement number or removal.')
 const ifsc=read('ifsc').toUpperCase(),swift=read('swift').toUpperCase(),entered=read('iban').replace(/\s/g,'').toUpperCase()
 if(ifsc&&!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc))return error('Check the 11-character IFSC.')
 if(entered&&!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(entered))return error('Check the IBAN format.')
 if(entered&&form.has('clearIBAN'))return error('Choose either a replacement IBAN or removal.')
 const id=old?.id||uid()
 const account=clear?'':number||previous.account||'',iban=form.has('clearIBAN')?'':entered||previous.iban||''
 const tail=clear?'':account.slice(-4)||old?.tail||'',ibanTail=form.has('clearIBAN')?'':iban.slice(-4)||old?.ibanTail||''
 if(!stock&&![read('org'),read('holder'),read('branch'),tail,ibanTail,swift,ifsc,read('accountType')].some(Boolean))return error('Enter at least one bank detail.')
 const r={stock,id,nickname:read('nickname'),org:read('org'),holder:read('holder'),asset:read('asset'),exchange:read('exchange'),units:read('units'),branch:read('branch'),tail,ibanTail,ifsc,swift,accountType:read('accountType'),people:[]}
 if(!stock){
  r.keepIBAN=form.has('rememberIBAN')
  if(account)r.savedAccount=account
  if(r.keepIBAN&&iban)r.savedIBAN=iban
 }
 if(f.saving)return
 f.saving=true
 if(old)data.finance[i]=r;else(data.finance??=[]).push(r)
 if(!await save()){
 if(old)data.finance[i]=old;else data.finance.pop()
 f.saving=false;return error('Could not save. Check free space and retry.')
 }
 numbers.set(id,{account,iban})
 modal.close();render(0);showRecord(old?i:data.finance.length-1)
 }
}
function showRecord(i,k=-1){
 const r=finances()[i]
 if(!r||k!==-1)return
 const owner=k===-1, full=bankValues(r)
 const detail=(title,value)=>value?'<div class=task><span class=grow><small>'+title+'</small><b>'+esc(value)+'</b></span></div>':''
 popup(esc(owner?accountLabel(r):r.org||r.holder||'Bank account'),'<small>'+'On this device'+' · '+(r.stock?'Investment':'Bank account')+'</small>'+detail('Account holder',r.holder)+detail('Branch or country',r.branch)+detail('IFSC',r.ifsc)+detail('SWIFT / BIC',r.swift)+detail('Account type',r.accountType)+(r.ibanTail?'<div class="row task"><span class=grow><small>IBAN</small><b style="overflow-wrap:anywhere" id=ibanDigits>•••• '+esc(r.ibanTail)+'</b></span>'+(owner&&full.iban?'<button class=link id=revealIBAN>Show</button>':'')+'</div>':'')+detail('Company, fund or ticker',r.asset)+detail('Stock exchange',r.exchange)+detail('Shares or units',r.units)+
 (!r.stock?'<div class="row task"><span class=grow><small>Account number</small><b id=digits style="overflow-wrap:anywhere;user-select:text;-webkit-user-select:text">'+esc(accountDisplay(r))+'</b></span></div>':r.tail?'<div class="row task"><span><small>Account number</small><b id=digits>'+esc(masked(r))+'</b></span>'+(owner&&full.account?'<button class=link id=reveal>Show</button>':'')+'</div>':'')+
 (owner?'<button class=outline onclick="shareDetails(\'bank\','+i+')">Share details</button>':'')+
 (owner&&!r.stock?'<button class=outline onclick="recordForm(false)">+ Add another account</button>':'')+
 '<div class="flex actions"><button class=primary onclick="recordForm('+r.stock+','+i+')">Edit details</button><button class=link id=removeRecord>Delete</button></div>')
 if(!owner)return
 const ib=modal.querySelector('#revealIBAN')
 if(ib)ib.onclick=()=>{const show=ib.textContent==='Show';modal.querySelector('#ibanDigits').textContent=show?full.iban:'•••• '+r.ibanTail;ib.textContent=show?'Hide':'Show'}
 const btn=modal.querySelector('#reveal')
 if(btn)btn.onclick=()=>{const show=btn.textContent==='Show';modal.querySelector('#digits').textContent=show?full.account:masked(r);btn.textContent=show?'Hide':'Show'}
 modal.querySelector('#removeRecord').onclick=async e=>{
 if(e.target.textContent!=='Confirm delete'){e.target.textContent='Confirm delete';return}
 if(data.finance[i]!==r||e.target.disabled)return
 e.target.disabled=true
 data.finance.splice(i,1)
 if(!await save()){data.finance.splice(i,0,r);e.target.disabled=false;e.target.textContent='Delete failed. Retry';return}
 numbers.delete(r.id);modal.close();render()
 }
}
