let secondLock=false
function returnWelcome(){return device('lock')}
function accountChrome(show){
 for(const selector of ['nav','#lockApp','header','footer'])document.querySelector(selector).hidden=!show
}
const auth=(op,code='')=>device('authenticator',{op,code})
async function beginUnlock(){
 accountChrome(false)
 try{
  secondLock=(await auth('status')).enabled
  if(!secondLock)return openLibrary()
  view.innerHTML='<article class="entryPanel stack"><h1>Unlock Livtora</h1><p>Enter a fresh code from Google Authenticator. If you have lost it, enter your recovery key to turn off this extra lock.</p>'+codeForm('Unlock')+'</article>'
  bindCode(view,'unlock',openLibrary)
 }catch(e){view.textContent=String(e)}
}
function codeForm(label){
 return '<form id=otp><label>Code or recovery key<input required autocomplete=one-time-code autocapitalize=none maxlength=32></label><p role=status></p><button class=primary>'+label+'</button></form>'
}
function bindCode(host,op,done){
 const form=host.querySelector('#otp')
 form.onsubmit=async e=>{
  e.preventDefault()
  const b=form.querySelector('button')
  b.disabled=true
  try{
   secondLock=(await auth(op,form.querySelector('input').value.replace(/\s/g,''))).enabled
   await done()
  }catch(err){form.querySelector('[role=status]').textContent=String(err)}
  finally{b.disabled=false}
 }
}
function profilePage(){
 return `<article class=stack><h2>Profile</h2><b>${esc(account.name||'My details')}</b><button class=outline onclick="profile()">Edit profile</button>
 <h3>Security</h3><button class=outline onclick="manageAuth()">Google Authenticator · ${secondLock?'On':'Off'}</button>
 <small>Optional six-digit code after the local passphrase. Keep the recovery key somewhere safe outside this device.</small>
 <button class=outline onclick="returnWelcome()">Lock now</button>
 ${previousAvailable?'<button class=outline onclick="offerPrevious()">Add earlier records</button>':''}
 <h3>People</h3><small>Use names to organize documents on this device. Nobody else gets access.</small>
 ${account.members.map((p,i)=>'<div class=row><b class=grow>'+esc(p.name)+'</b><button class=link onclick="profile('+i+')">Edit</button><button class=link onclick="removeMember('+i+')">Remove</button></div>').join('')}
 <button class=outline onclick="profile(account.members.length)">Add person</button>
 <button class="outline dangerAction" onclick="eraseLibrary()">Delete local library</button></article>`
}
async function manageAuth(){
 try{
  let body=''
  if(secondLock)body='<p>Enter a new code or your recovery key to turn off this extra lock.</p>'
  else{
   const setup=await auth('setup')
   body=`<p>In Google Authenticator, tap + and enter a setup key. Choose Time based and name it Livtora. Use a second device if possible.</p>
   <small>Setup key</small><code style="display:block;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${setup.secret}</code>
   <p>Write down this recovery key and keep it outside this device. Anyone with this key can remove the extra lock.</p><code style="display:block;overflow-wrap:anywhere">${setup.recovery}</code>
   <p>Keep Livtora open while setting up. If it locks, start setup again. Enter a six-digit code to finish.</p>`
  }
  popup('Google Authenticator',body+codeForm(secondLock?'Turn off':'Enable extra lock')+'<button class=link id=cancelOTP>Cancel</button>')
  modal.querySelector('#cancelOTP').onclick=()=>{auth('cancel');modal.close()}
  bindCode(modal,secondLock?'disable':'enable',()=>{modal.close();modal.replaceChildren();render(3)})
 }catch(e){warning(e)}
}
function eraseLibrary(){
 popup('Delete local library?', '<p>All documents, contacts, financial records and reminders in this library will be permanently deleted. Files you sent or exported will remain.</p><form><label>Type DELETE<input required pattern="DELETE" autocomplete=off></label><button class="outline dangerAction">Delete permanently</button><p role=status></p></form>')
 modal.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  try{await device('eraseLocal',{confirmation:'DELETE'})}catch(err){modal.querySelector('[role=status]').textContent=String(err)}
 }
}
