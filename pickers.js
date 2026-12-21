function searchKey(value){
 return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'')
}
const countryIndex=regionCodes.map(code=>{
 const name=regions.of(code)
 const aliases={AE:['UAE','Emirates'],GB:['UK','Britain','Great Britain'],US:['USA','United States of America'],IN:['Bharat','IND'],SA:['KSA'],KR:['Republic of Korea'],TR:['Turkey','Türkiye']}
 return {name,keys:[name,code,...(aliases[code]||[])].map(searchKey)}
}).sort((a,b)=>a.name.localeCompare(b.name,'en'))
function resolveCountry(value){
 const q=searchKey(value)
 return countryIndex.find(c=>c.keys.includes(q))?.name||value.trim()
}
function matchingCountries(value){
 const q=searchKey(value)
 if(!q)return countryIndex.map(c=>c.name)
 const ranked=[[],[],[]]
 for(const {name,keys} of countryIndex){
 if(keys.includes(q))ranked[0].push(name)
 else if(keys.some(k=>k.startsWith(q)))ranked[1].push(name)
 else if(keys.some(k=>k.includes(q)))ranked[2].push(name)
 }
 return ranked.flat()
}
function specificTypes(value){
 const place=resolveCountry(value)
 const extra={
 India:['Indian passport','Driving licence','Vehicle registration certificate (RC)','Birth certificate','Ration card'],
 'United Arab Emirates':['Passport','Driving licence','Golden visa','Trade licence'],
 'United States':['US passport','Driver’s license'],
 Canada:['Canadian passport','Driving licence'],
 Australia:['Australian passport','Driver licence'],
 Ireland:['Irish passport','Public Services Card','Irish Residence Permit'],
 'New Zealand':['New Zealand passport','Driver licence'],
 Spain:['DNI','NIE'],Italy:['Carta di identità','Codice fiscale'],
 Mexico:['CURP','INE card'],Japan:['My Number card','Residence card'],
 China:['Resident identity card'],Bangladesh:['National ID card','Birth registration certificate'],
 Nepal:['Citizenship certificate'],Malaysia:['MyKad'],Indonesia:['KTP','Family card'],
 Kuwait:['Civil ID'],Bahrain:['CPR card'],Oman:['Resident card'],Egypt:['National ID card'],
 Netherlands:['Dutch identity card'],Nigeria:['NIN slip'],Thailand:['Thai national ID card']
 }
 return [...(Object.hasOwn(localTypes,place)?localTypes[place]:[]),...(Object.hasOwn(extra,place)?extra[place]:[])]
}
function typeGroups(country,query){
 const q=searchKey(query)
 const matches=s=>searchKey(s).includes(q)||(s==='Aadhaar'&&'aadhar'.includes(q))||(s==='Driving licence'&&'drivinglicense'.includes(q))
 const local=specificTypes(country)
 return [[resolveCountry(country),local.filter(matches)],['Common documents',general.filter(s=>!local.includes(s)&&matches(s))]]
}
function choiceField(key,title,max,hint){
 return `<div class="choice" id="${key}Choice"><label for="${key}Input">${title}</label>
 <div class=choiceControl><input id="${key}Input" name="${key}" required maxlength="${max}" autocomplete=off autocorrect=off spellcheck=false placeholder="${hint}" aria-controls="${key}List" aria-expanded=false>
 <button type=button aria-label="Show ${title.toLowerCase()} choices" aria-controls="${key}List" aria-expanded=false><svg width=18 height=12 viewBox="0 0 18 12" aria-hidden=true><path d="M2 2l7 7 7-7" fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round /></svg></button></div>
 <div class=choiceList id="${key}List" role=group aria-label="${title}" hidden></div></div>`
}
function setupChoices(f){
 const {country,kind}=f.elements
 let active=null,prior=resolveCountry(country.value)
 function commitCountry(){
 const next=resolveCountry(country.value)
 if(next!==prior&&specificTypes(prior).includes(kind.value)&&!specificTypes(next).includes(kind.value)&&!general.includes(kind.value)){
 kind.value='';kind.classList.remove('filled')
 }
 country.value=next
 prior=next
 }
 function close(){
 if(!active)return
 const {input,button,list}=active
 input.setAttribute('aria-expanded','false')
 button.setAttribute('aria-expanded','false')
 list.hidden=true
 active=null
 }
 function panel(input,key){
 const box=f.querySelector('#'+key+'Choice'),list=f.querySelector('#'+key+'List'),button=box.querySelector('button')
 const choice={input,button,list,box}
 function open(query='',scroll=false){
 if(active!==choice)close()
 if(input===kind)commitCountry()
 active=choice
 const groups=input===country?[['Countries and territories',matchingCountries(query)]]:typeGroups(country.value,query)
 const options=[]
 let html=''
 for(const [group,items] of groups){
 if(!items.length)continue
 html+='<small>'+esc(group)+'</small>'
 for(const item of items){
 const idx=options.push(item)-1
 html+='<button type=button data-option="'+idx+'" aria-pressed="'+(input.value===item)+'">'+esc(item)+'</button>'
 }
 }
 list.innerHTML=html||'<small>No match. You can keep your own entry.</small>'
 list.hidden=false
 list.scrollTop=0
 input.setAttribute('aria-expanded','true')
 button.setAttribute('aria-expanded','true')
 function choose(value){
 input.value=value
 input.setCustomValidity('')
 input.classList.remove('filled')
 close()
 input.blur()
 if(input===country){commitCountry();types.open('',true)}
 }
 list.onclick=e=>{
 const option=e.target.closest('[data-option]')
 if(option)choose(options[+option.dataset.option])
 }
 input.onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
 if(e.key==='ArrowDown'&&active===choice){e.preventDefault();list.querySelector('button')?.focus()}
 if(e.key==='Enter'&&active===choice){
 e.preventDefault()
 const exact=options.find(v=>searchKey(v)===searchKey(input.value))
 choose(exact||(options.length===1?options[0]:input.value.trim()))
 }
 }
 if(scroll)box.scrollIntoView({block:'nearest'})
 }
 choice.open=open
 input.onfocus=()=>open('',true)
 input.onclick=()=>{if(active!==choice)open('',true)}
 input.oninput=()=>open(input.value)
 if(input===country)input.addEventListener('autofill',()=>{prior=resolveCountry(country.value);close()})
 button.onclick=()=>active===choice?close():open('',true)
 return choice
 }
 const types=panel(kind,'kind')
 panel(country,'country')
 function outside(e){
 if(active&&!active.box.contains(e.target)){
 if(active.input===country)commitCountry()
 close()
 }
 }
 f.addEventListener('click',outside,true)
 f.addEventListener('focusin',outside,true)
 f.addEventListener('submit',()=>{commitCountry();close()},true)
}
