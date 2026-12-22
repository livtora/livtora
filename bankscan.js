const bankTools=`<section class="scanner bankReader"><strong>Fill from a passbook</strong><small>Scan one account details page at a time. Check every highlighted field before saving.</small>
<div class=flex><button type=button class=primary id=passbook>Scan passbook</button><button type=button class=outline id=bankPhoto>Upload picture</button></div><small id=bankResult aria-live=polite></small></section>`
function parseBank(text){
 const labels=[
 ['iban',/^(?:i\.?b\.?a\.?n\.?|international bank account number)(?:\s*no\.?)?\b/i],
 ['ifsc',/^(?:i\.?f\.?s\.?c\.?|ifs\s+code)(?:\s*code)?\b/i],
 ['swift',/^(?:swift(?:\s*\/\s*bic)?|bic(?:\s*\/\s*swift)?)(?:\s*code)?\b/i],
 ['branch',/^(?:bank\s+)?branch(?:\s+name)?\b/i],
 ['accountType',/^(?:(?:account|acct\.?|a\s*\/\s*c)\s*(?:type|category)|type of account|scheme name)\b/i],
 ['holder',/^(?:(?:account|acct\.?|a\s*\/\s*c)\s*(?:holder(?:['’]s)?(?:\s+name)?|name|title)|name of (?:the )?(?:account holder|customer|depositor)|customer name|beneficiary name|name)\b/i],
 ['number',/^(?:(?:bank\s+)?(?:account|acct\.?|acc\.?|a\s*\/\s*c)\s*(?:no\.?\b|number\b|num\b|#)|a\s*\/\s*c(?=\s*:))/i],
 ['org',/^(?:bank name|name of (?:the )?bank|bank(?=\s*:))\b/i],
 ['skip',/^(?:branch code|mobile|phone|card|cif|customer id|micr|pin|address|date|email|nominee|balance|pan no|fax|contact|dob|currency|routing|tel)\b/i]
 ]
 const lines=text.normalize('NFKC').replace(/[٠-٩۰-۹]/g,x=>String(x.charCodeAt(0)&15)).replace(/[–—]/g,'-')
 .split(/\r?\n|\||\t|\s+(?=(?:IFSC|IBAN|SWIFT|BIC|MICR|CIF|A\/C No|Branch|Mobile|Account (?:No|Number|Type))\s*[:#])/i)
 .map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean)
 const unique={},suggestions={}
 const add=(key,value)=>{
 if(!value||value.length>80)return
 if(!unique[key])unique[key]=new Map()
 unique[key].set(value.toUpperCase(),value)
 }
 const tag=line=>labels.find(([,re])=>re.test(line))
 for(let i=0;i<lines.length;i++){
 const line=lines[i],label=tag(line)
 if(!label){
 if(/^[\p{L} .&'-]{2,55}\bbank(?: of [\p{L} .&'-]+| limited| ltd\.?)?$/iu.test(line))add('heading',line)
 if(/^[A-Z]{4}0[A-Z0-9]{6}$/.test(line))add('ifsc',line)
 if(/^(?:savings?|current|checking|salary)(?: bank)? account$/i.test(line))add('accountType',line)
 continue
 }
 const [key,re]=label
 if(key==='skip')continue
 let value=line.replace(re,'').replace(/^[\s.#:\-]+/,'')
 if(!value&&lines[i+1]&&!tag(lines[i+1]))value=lines[i+1]
 if(!value)continue
 const code=value.replace(/[ -]/g,'').toUpperCase()
 if(key==='number'){
 if(/^\d{5,34}$/.test(code)||(/^[A-Z0-9]{5,34}$/.test(value)&&/\d{4}/.test(value)&&!/^X{2}/i.test(value)))add(key,code)
 }else if(key==='iban'){
 if(/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(code))add(key,code)
 }else if(key==='ifsc'){
 if(/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code))add(key,code)
 }else if(key==='swift'){
 if(/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(code))add(key,code)
 }else if(!/[:@]|\d{5}|^(?:code|id|number|no\.|address|of )\b/i.test(value)&&/\p{L}/u.test(value)&&!(key==='holder'&&/\d/.test(value)))add(key,value)
 }
 if(!unique.org)unique.org=unique.heading
 delete unique.heading
 for(const [k,v] of Object.entries(unique))if(v?.size===1)suggestions[k]=v.values().next().value
 return suggestions
}
function setupBankScan(form,old){
 const status=form.querySelector('#bankResult')
 async function scan(action){
 if(form.reading)return
 form.reading=true
 const controls=form.querySelectorAll('input,button')
 controls.forEach(b=>b.disabled=true)
 status.textContent='Reading account details…'
 try{
 const result=await device(action,{purpose:'bank'})
 if(!form.isConnected)return
 const found=parseBank(result.text||'')
 let added=0,skipped=0
 for(const [k,value] of Object.entries(found)){
 const field=form.elements[k]
 if(field.value.trim()||k==='number'&&old?.tail&&(bankValues(old).account||!value.endsWith(old.tail))||k==='iban'&&old?.ibanTail&&(bankValues(old).iban||!value.endsWith(old.ibanTail))){skipped++;continue}
 field.value=value;field.classList.add('filled');added++
 }
 status.textContent=(added?added+' of 8 fields filled. Check the highlighted details.':'No new fields filled. Try a clearer image or enter the details below.')+(skipped?' Existing values were kept.':'')
 }catch(e){status.textContent=String(e).includes('Cancelled')?'Scan cancelled.':String(e).includes('one account page')?'Scan one account details page at a time.':'Could not read the page. Try another picture or enter details manually.'}
 finally{controls.forEach(b=>b.disabled=false);form.reading=false}
 }
 form.querySelector('#passbook').onclick=()=>scan('camera')
 form.querySelector('#bankPhoto').onclick=()=>scan('photo')
 const show=form.querySelector('#verifyBank')
 show.onclick=()=>{
 const reveal=form.elements.iban.type==='password'
 form.elements.iban.type=reveal?'text':'password'
 show.textContent=reveal?'Hide IBAN':'Show IBAN'
 }
}
