let account,ready=false
const device=phone.device
function uid(){
 const hex=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
}
function photoStore(method,a,key){return device(method,{key:key||a||'',value:key?a:''})}
function warning(message){document.querySelector('#notice').textContent=String(message)}
function save(batchKeys=""){
 if(ready)return device('put',{key:'records',...(batchKeys?{batch:batchKeys}:{}),value:JSON.stringify({version:3,account,data,dark:document.body.classList.contains('dark')})}).then(value=>{syncAlerts();return value}).catch(e=>{warning('Not saved. '+e);return false})
}
async function start(){
 try{
 const raw=await device('get',{key:'records'})
 const saved=raw&&JSON.parse(raw)
 account=saved?.account||{legacy:true,name:'',email:'',mobile:'',members:[]}
 data=saved?.data||seed()
 if(saved&&!saved.version){
 const oldNames=['Renew car insurance','Review rental agreement','Check passport expiry','Book family checkup']
 const oldCats=['Vehicle','Home','Documents','Family']
 if(oldNames.every((name,i)=>data.tasks[i]?.name===name&&data.tasks[i]?.cat===oldCats[i]&&!data.tasks[i]?.country)){
 data.tasks=data.tasks.slice(4)
 data.allow=[false,false,false,false]
 }
 const first=account.members[0]
 if(first?.name==='Asha Mehta'&&!first.email&&!first.mobile&&![...data.tasks,...(data.finance||[])].some(t=>t.owner===first.name||t.people?.includes(first.name)))account.members.shift()
 }
 mode(saved?.dark??matchMedia('(prefers-color-scheme: dark)').matches)
 delete data.resumeService;ready=true;render(0);await offerShared()
 }catch(e){view.textContent='Unable to open local data. '+e}
}
function profile(i=-1){
 const self=i===-1,old=self?account:account.members[i],newPerson=!old
 popup(self?'My Profile':newPerson?'Add family member':'Edit family member', '<form id=personal><small>Contact details stay on this device. No codes or invitations are sent.</small><label>Full name<input name=full required maxlength=50 autocomplete=off></label><label>Email address<input name=email type=email maxlength=254 autocomplete=off autocapitalize=none placeholder="name@example.com"></label><label>Mobile number<input name=mobile type=tel maxlength=28 autocomplete=off placeholder="+971 50 123 4567"></label><small>Include + and the country code. Leave blank to clear.</small><p role=status></p><button class=primary>Save details</button></form>')
 const f=modal.querySelector('form'),v=f.elements
 for(const k of ['email','mobile'])v[k].value=old?.[k]||''
 v.full.value=old?.name||''
 f.onsubmit=e=>{
 e.preventDefault()
 const item={name:v.full.value.trim(),email:v.email.value.trim().toLowerCase(),mobile:v.mobile.value.replace(/[\s().-]/g,'')}
 const error=text=>f.querySelector('[role=status]').textContent=text
 if(!item.name||item.name.toLowerCase()==='me')return error('Please enter a name.')
 if(item.mobile&&!/^\+[1-9]\d{6,14}$/.test(item.mobile))return error('Use + followed by the country code and number.')
 if([account,...account.members].some(p=>p!==old&&(p.name.toLowerCase()===item.name.toLowerCase()||item.email&&item.email===p.email)))return error('Name or email already in use.')
 if(self)Object.assign(account,item)
 else if(newPerson)account.members.push(item)
 else{
 for(const t of [...data.tasks,...finances()]){
 if(t.owner===old.name)t.owner=item.name
 for(const key of ['people','downloads'])if(t[key])t[key]=t[key].map(n=>n===old.name?item.name:n)
 }
 account.members[i]=item
 }
 modal.close();render(self?page:3)
 }
}
function removeMember(i){
 const p=account.members[i]
 if(data.tasks.some(t=>t.owner===p.name)){popup('Assigned documents','<p>Change the “For whom?” selection on this person’s documents before removing them.</p>');return}
 popup('Remove family member?','<p>Remove '+esc(p.name)+' from your local contacts?</p><button class=primary id=confirmDelete>Remove</button>')
 modal.querySelector('#confirmDelete').onclick=()=>{
 for(const t of [...data.tasks,...finances()])for(const key of ['people','downloads'])if(t[key])t[key]=t[key].filter(n=>n!==p.name)
 account.members.splice(i,1);modal.close();render(3)
 }
}
let scheduled=null,alertQueue=Promise.resolve()
function alertDates(source,today){
 if(!source.alerts)return []
 return [...new Set(source.tasks.filter(t=>!t.done&&t.date).flatMap(t=>source.expiryAlert&&t.purpose==='Expiry'?[t.date,t.target]:[t.date]).filter(x=>x&&x>=today))].sort()
}
function syncAlerts(){
 const dates=alertDates(data,day()).join(',')
 if(dates===scheduled)return
 scheduled=dates
 alertQueue=alertQueue.then(()=>device('alerts',{dates})).catch(()=>{scheduled=null;warning('Could not update notifications. Check device Settings.')})
}
function alertSettings(){
 return '<section class=entry><button class=outline onclick="calendarFile()">Add to calendar</button><small>Import the calendar file for 9 AM reminders when Livtora is closed. Only dates and a generic title are included. Your calendar may sync them. Calendar copies must be updated separately.</small><label class=flex><input type=checkbox '+(data.expiryAlert?'checked':'')+' onchange="data.expiryAlert=this.checked;render()">Include expiry dates</label></section>'
}
function calendarFile(){
 const list=alertDates({...data,alerts:true},day())
 if(!list.length){warning('No upcoming reminders.');return}
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Livtora//Calendar//EN']
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 for(const date of list){
  const prefix=date.replaceAll('-','')+'T'
  lines.push('BEGIN:VEVENT','UID:livtora-'+date+'@local.invalid','DTSTAMP:'+stamp,'DTSTART:'+prefix+'090000','DTEND:'+prefix+'091500','SUMMARY:Livtora reminder','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Livtora reminder','TRIGGER:PT0S','END:VALARM','END:VEVENT')
 }
 lines.push('END:VCALENDAR','')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar'}))
 link.download='Livtora.ics';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
