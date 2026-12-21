function documentDirectory(){
 return '<article class="stack"><div class="row wrap"><h2>Documents</h2><button class=primary onclick="addDocument()">'+icon('plus')+'Add document</button></div>'+(data.tasks.some(t=>t.country)?'<button class=outline onclick="shareMenu()">Share documents</button>':'')+'<label class=directory>Search documents<input id=docFilter type=search placeholder="Name, type or issuing country" oninput="filterDocs(this.value)"></label><div id=results>'+directoryRows('')+'</div></article>'
}
function filterDocs(q){document.getElementById('results').innerHTML=directoryRows(q)}
function directoryRows(q){
 const entries=data.tasks.map((t,i)=>({...t,i})).filter(t=>t.country&&[t.name,t.owner,t.holder,t.country].join(' ').toLowerCase().includes(q.toLowerCase().trim()))
 return entries.map(t=>`<section class=entry><div class=flex><span class=tile>${icon('file')}</span><div class=grow><b>${esc(t.name)}</b><small>${esc([...new Set([t.owner,t.holder,t.country].filter(Boolean))].join(' · '))}</small><small>${t.target?t.purpose+' · '+t.target:'No date to track'}${t.photo?' · '+pageLabel(t):''}</small></div></div><div class=docActions>${docAction('View','eye','openDoc('+t.i+')')}${t.photo?docAction('Download','download','downloadOptions('+t.i+')'):''}${docAction('Edit','edit','docForm('+t.i+')')}${docAction('Delete','trash','confirmDelete('+t.i+')',true)}</div></section>`).join('')||(q?'<p>No documents match your search.</p>':'<p class=muted>Scan a document, import a photo or PDF, or enter details manually. Your records stay on this device.</p>')
}
