const countryCodes={"ABW": "AW", "AFG": "AF", "AGO": "AO", "AIA": "AI", "ALA": "AX", "ALB": "AL", "AND": "AD", "ARE": "AE", "ARG": "AR", "ARM": "AM", "ASM": "AS", "ATA": "AQ", "ATF": "TF", "ATG": "AG", "AUS": "AU", "AUT": "AT", "AZE": "AZ", "BDI": "BI", "BEL": "BE", "BEN": "BJ", "BES": "BQ", "BFA": "BF", "BGD": "BD", "BGR": "BG", "BHR": "BH", "BHS": "BS", "BIH": "BA", "BLM": "BL", "BLR": "BY", "BLZ": "BZ", "BMU": "BM", "BOL": "BO", "BRA": "BR", "BRB": "BB", "BRN": "BN", "BTN": "BT", "BVT": "BV", "BWA": "BW", "CAF": "CF", "CAN": "CA", "CCK": "CC", "CHE": "CH", "CHL": "CL", "CHN": "CN", "CIV": "CI", "CMR": "CM", "COD": "CD", "COG": "CG", "COK": "CK", "COL": "CO", "COM": "KM", "CPV": "CV", "CRI": "CR", "CUB": "CU", "CUW": "CW", "CXR": "CX", "CYM": "KY", "CYP": "CY", "CZE": "CZ", "DEU": "DE", "DJI": "DJ", "DMA": "DM", "DNK": "DK", "DOM": "DO", "DZA": "DZ", "ECU": "EC", "EGY": "EG", "ERI": "ER", "ESH": "EH", "ESP": "ES", "EST": "EE", "ETH": "ET", "FIN": "FI", "FJI": "FJ", "FLK": "FK", "FRA": "FR", "FRO": "FO", "FSM": "FM", "GAB": "GA", "GBR": "GB", "GEO": "GE", "GGY": "GG", "GHA": "GH", "GIB": "GI", "GIN": "GN", "GLP": "GP", "GMB": "GM", "GNB": "GW", "GNQ": "GQ", "GRC": "GR", "GRD": "GD", "GRL": "GL", "GTM": "GT", "GUF": "GF", "GUM": "GU", "GUY": "GY", "HKG": "HK", "HMD": "HM", "HND": "HN", "HRV": "HR", "HTI": "HT", "HUN": "HU", "IDN": "ID", "IMN": "IM", "IND": "IN", "IOT": "IO", "IRL": "IE", "IRN": "IR", "IRQ": "IQ", "ISL": "IS", "ISR": "IL", "ITA": "IT", "JAM": "JM", "JEY": "JE", "JOR": "JO", "JPN": "JP", "KAZ": "KZ", "KEN": "KE", "KGZ": "KG", "KHM": "KH", "KIR": "KI", "KNA": "KN", "KOR": "KR", "KWT": "KW", "LAO": "LA", "LBN": "LB", "LBR": "LR", "LBY": "LY", "LCA": "LC", "LIE": "LI", "LKA": "LK", "LSO": "LS", "LTU": "LT", "LUX": "LU", "LVA": "LV", "MAC": "MO", "MAF": "MF", "MAR": "MA", "MCO": "MC", "MDA": "MD", "MDG": "MG", "MDV": "MV", "MEX": "MX", "MHL": "MH", "MKD": "MK", "MLI": "ML", "MLT": "MT", "MMR": "MM", "MNE": "ME", "MNG": "MN", "MNP": "MP", "MOZ": "MZ", "MRT": "MR", "MSR": "MS", "MTQ": "MQ", "MUS": "MU", "MWI": "MW", "MYS": "MY", "MYT": "YT", "NAM": "NA", "NCL": "NC", "NER": "NE", "NFK": "NF", "NGA": "NG", "NIC": "NI", "NIU": "NU", "NLD": "NL", "NOR": "NO", "NPL": "NP", "NRU": "NR", "NZL": "NZ", "OMN": "OM", "PAK": "PK", "PAN": "PA", "PCN": "PN", "PER": "PE", "PHL": "PH", "PLW": "PW", "PNG": "PG", "POL": "PL", "PRI": "PR", "PRK": "KP", "PRT": "PT", "PRY": "PY", "PSE": "PS", "PYF": "PF", "QAT": "QA", "REU": "RE", "ROU": "RO", "RUS": "RU", "RWA": "RW", "SAU": "SA", "SDN": "SD", "SEN": "SN", "SGP": "SG", "SGS": "GS", "SHN": "SH", "SJM": "SJ", "SLB": "SB", "SLE": "SL", "SLV": "SV", "SMR": "SM", "SOM": "SO", "SPM": "PM", "SRB": "RS", "SSD": "SS", "STP": "ST", "SUR": "SR", "SVK": "SK", "SVN": "SI", "SWE": "SE", "SWZ": "SZ", "SXM": "SX", "SYC": "SC", "SYR": "SY", "TCA": "TC", "TCD": "TD", "TGO": "TG", "THA": "TH", "TJK": "TJ", "TKL": "TK", "TKM": "TM", "TLS": "TL", "TON": "TO", "TTO": "TT", "TUN": "TN", "TUR": "TR", "TUV": "TV", "TWN": "TW", "TZA": "TZ", "UGA": "UG", "UKR": "UA", "UMI": "UM", "URY": "UY", "USA": "US", "UZB": "UZ", "VAT": "VA", "VCT": "VC", "VEN": "VE", "VGB": "VG", "VIR": "VI", "VNM": "VN", "VUT": "VU", "WLF": "WF", "WSM": "WS", "YEM": "YE", "ZAF": "ZA", "ZMB": "ZM", "ZWE": "ZW"}
function validDate(y,m,d){
 const dt=new Date(Date.UTC(+y,+m-1,+d))
 return +y>=1900&&+y<2200&&dt.getUTCFullYear()===+y&&dt.getUTCMonth()===+m-1&&dt.getUTCDate()===+d?dt.toISOString().slice(0,10):''
}
function expiryOrder(text,iso){
 const printed=text.match(/\b(dd|mm)[ ./-]+(dd|mm)[ ./-]+y{2,4}\b/i)
 if(printed)return printed[1].toUpperCase()==='MM'?'MDY':'DMY'
 const clues=new Set()
 for(const m of text.matchAll(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/g)){
 const [,a,b,y]=m
 if(+a>12&&validDate(y,b,a))clues.add('DMY')
 if(+b>12&&validDate(y,a,b))clues.add('MDY')
 }
 if(clues.size===1)return [...clues][0]
 return iso==='US'?'MDY':'DMY'
}
function readDate(str,order='DMY'){
 let [a,b,c]=str.toUpperCase().replace(/,/g,'').split(/[\s.\/-]+/)
 if(!c)return ''
 if(a.length===4&&/^\d+$/.test(a))return validDate(a,b,c)
 const month=v=>'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ').indexOf(v.slice(0,3))+1
 if(c.length===2)c='20'+c
 if(month(a))return validDate(c,month(a),b)
 if(month(b))return validDate(c,month(b),a)
 if(+b>12||(+a<=12&&order==='MDY'))return validDate(c,a,b)
 if(+a>12||+a===+b||order==='DMY')return validDate(c,b,a)
 return ''
}
function parseScan(raw){
 const s=raw.normalize('NFKC').replace(/[٠-٩۰-۹]/g,x=>String(x.charCodeAt(0)&15)).replace(/[–—]/g,'-').replace(/\r/g,'\n').replace(/[ \t]+/g,' ').replace(/ *\n+ */g,'\n').trim()
 const lines=s.split('\n'),mr=lines.map(x=>x.toUpperCase().replace(/\s/g,'').replace(/[‹«]/g,'<'))
 const header=mr.map(x=>x.match(/^P[A-Z<]([A-Z]{3})([A-Z<]+?)<<([A-Z<]+)/)).find(Boolean)
 const typeTable=[
 ['Emirates ID',/emirates\s*(id|identity)|الهوية الإماراتية|784[- ]\d{4}[- ]\d{7}[- ]\d/i,'AE'],
 ['Aadhaar',/aadh?aar|uidai|unique identification authority of india|आधार/i,'IN'],
 ['PAN card',/permanent account number|income tax department|pan card/i,'IN'],
 ['OCI card',/overseas citizen of india/i,'IN'],
 ['Passport',/passport|passeport|pasaporte|reisepass|جواز سفر|पासपोर्ट/i],
 ['Driving licence',/driv(?:ing|er.?s?)\s*licen[cs]e|permis de conduire|permiso de conducir|رخصة قيادة/i],
 ['Residence permit',/residen(?:ce|t) permit|permanent resident card|titre de séjour/i],
 ['Visa',/\bvisa\b|تأشيرة/i],
 ['Birth certificate',/birth certificate|certificate of birth|acte de naissance/i],
 ['National ID card',/identity card|identification card|national id|carte nationale|بطاقة هوية/i],
 ['Vehicle registration',/vehicle registration|registration certificate|mulkiya/i],
 ['Insurance policy',/insurance policy|policy schedule/i],
 ['Invoice',/\binvoice\b/i],
 ['Work permit',/work permit/i],
 ['Health insurance',/health insurance|medical insurance/i]]
 const found=typeTable.find(([,r])=>r.test(s))
 const nation=[['AE',/united arab emirates|\bu\.?a\.?e\b|الإمارات العربية المتحدة/i],['IN',/republic of india|government of india|भारत सरकार|भारत गणराज्य/i],['US',/united states of america|\bUSA\b/i],['GB',/united kingdom|\bUK\b/i],['SA',/kingdom of saudi arabia/i]]
 const iso=(header&&countryCodes[header[1]])||found?.[2]||nation.find(([,r])=>r.test(s))?.[0]||''
 const country=iso?regions.of(iso):countries.slice().sort((a,b)=>b.length-a.length).find(c=>new RegExp('\\b'+c.replace(/[()]/g,'\\$&')+'\\b','i').test(s))||''
 let kind=header?'Passport':found?.[0]||Object.values(localTypes).flat().concat(general).find(x=>x.length>3&&s.toLowerCase().includes(x.toLowerCase()))||''
 if(country===regions.of('AE')&&kind==='National ID card')kind='Emirates ID'
 const clean=v=>v.replace(/^[\s:./-]+/,'').replace(/\s+(?:DOB|date of birth|sex|gender|nationality|expiry|id no)\b.*/i,'').trim()
 const plausible=v=>v.length>1&&v.length<90&&/^[\p{L}\p{M} .,'’\-]+$/u.test(v)&&!/(passport|identity|nationality|birth|gender|republic|government|issued|authority|expiry|signature|given name|surname|valid until|united arab|driving licen)/i.test(v)
 function labelled(r){
 for(let i=0;i<lines.length;i++){
 const hit=lines[i].match(r);if(!hit)continue
 let v=clean(lines[i].slice(hit.index+hit[0].length))
 if(!v)v=clean(lines[i+1]||'')
 if(plausible(v))return v
 }return ''
 }
 const first=labelled(/\b(?:given names?|first name|prénoms?)\b/i)
 const last=labelled(/\b(?:surname|last name|family name)\b/i)
 let owner=header?(header[3]+' '+header[2]).replace(/<+/g,' ').replace(/ +/g,' ').trim():[first,last].filter(Boolean).join(' ')||labelled(/^(?:full name|policy holder|insured name|name(?: of (?:the )?(?:holder|driver|applicant|owner))?|holder's name|nom|nombre|الاسم|नाम)(?=[:.\s/-]|$)/i)
 if(!owner&&['Aadhaar','PAN card'].includes(kind)){
 const idx=lines.findIndex(x=>/date of birth|DOB|जन्म/i.test(x))
 if(idx>0&&plausible(lines[idx-1]))owner=lines[idx-1]
 }
 let target='',unclear=''
 const numericText=s.replace(/(\d)\s*([./-])\s*(?=\d)/g,'$1$2')
 const order=expiryOrder(numericText,iso)
 const dateLines=numericText.split('\n')
 const exp=/expiry|expiration|expires on|validity\s*(?:\(nt\)|\(non.transport\))?\s*(?:up to|till|to|:)|valid before|expires?|valid\s*(?:up\s*to|to|thru|through|until|till)|\bexp\b|gültig bis|caducidad|انتهاء|صالح لغاية|validité/i
 for(let i=0;i<dateLines.length;i++){
 const m=dateLines[i].match(exp);if(!m)continue
 const rest=dateLines[i].slice(m.index+m[0].length)+' '+dateLines.slice(i+1,i+3).join(' ')
 const part=rest.split(/date of birth|DOB|date of issue|issued|birth date/i)[0].slice(0,75)
 const date=part.match(/\b(?:\d{4}[.\/-]\d{1,2}[.\/-]\d{1,2}|\d{1,2}[. \/-]+(?:\d{1,2}|[a-z]{3,9})[. \/-]+\d{2,4}|[a-z]{3,9} \d{1,2},? \d{4})\b/i)
 if(date){target=readDate(date[0],/\b(?:dd|mm)[ ./-]+(?:dd|mm)[ ./-]+y{2,4}\b/i.test(part)?expiryOrder(part,iso):order);if(target)break;unclear=date[0]}
 }
 if(header){
 const second=mr.find(x=>/^[A-Z0-9<]{9}\d[A-Z<]{3}\d{7}[MFX<]\d{7}/.test(x))
 if(second){
 const d=second.slice(21,27)
 const check=[...d].reduce((n,v,i)=>n+Number(v)*[7,3,1][i%3],0)%10
 if(check===+second[27])target=validDate(2000+Number(d.slice(0,2)),d.slice(2,4),d.slice(4))||target
 }
 }
 const birth=labelledDate(numericText,/\b(?:date of birth|birth date|d\.?o\.?b\.?)\b/i,order)
 const issued=labelledDate(numericText,/\b(?:date of issue|issue date|issued on|date of issuance)\b/i,order)
 return {country,kind,owner,target,birth,issued,unclear:target?'':unclear}
}
function normalizeName(v){return v.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function resolveOwner(value,raw){
 const people=[['Me',account.name],...family().map(x=>[x,x])].filter(x=>normalizeName(x[1]||''))
 const exact=people.filter(([,x])=>normalizeName(x)===normalizeName(value))
 if(exact.length===1)return exact[0][0]
 if(value)return ''
 const lines=raw.split('\n').map(normalizeName)
 const matches=people.filter(([,x])=>lines.includes(normalizeName(x)))
 return matches.length===1?matches[0][0]:''
}

function scanAddress(raw){
 const lines=raw.split(/[\r\n]+/).map(x=>x.trim()).filter(Boolean)
 const label=/^(?:(?:permanent|residential|present|mailing|home)\s+)?address\b[\s:.-]*/i
 const i=lines.findIndex(x=>label.test(x))
 if(i<0)return ''
 const parts=[]
 for(const line of [lines[i].replace(label,''),...lines.slice(i+1,i+4)]){
  if(!line)continue
  if(/^(?:name|signature|sex|gender|nationality|dob|exp|date|issued|issue|address|document|passport|id|phone|mobile|email|valid|[A-Z]{1,2}<)|\d{4}[- ]\d{4}[- ]\d{4}|@/i.test(line))break
  parts.push(line)
  if(!/[,;-]$/.test(line))break
 }
 return parts.join(' ').slice(0,400)
}
function labelledDate(text,label,order){
 const rest=text.match(label)
 if(!rest)return ''
 const date=text.slice(rest.index+rest[0].length).match(/^[\s:.-]*(\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}[ ./-]+(?:\d{1,2}|[a-z]{3,9})[ ./-]+\d{4}|[a-z]{3,9} \d{1,2},? \d{4})\b/i)
 return date?readDate(date[1],order):''
}
