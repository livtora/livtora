// Documents stay in this browser. Only same-origin static resources are used.
const readDocument = (() => {
 const path = name => new URL('./'+name,location.href).href
 let engine
 function loadEngine(){
  if(!engine)engine=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src=path('tesseract.min.js')
   script.onload=resolve
   script.onerror=()=>{engine=null;reject(Error('Scanner unavailable'))}
   document.head.append(script)
  })
  return engine
 }
 async function recognize(canvas){
  await loadEngine()
  let worker,timer,expired=false
  try{
   return await Promise.race([
    new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('Timed out'))},90000)}),
    (async()=>{
     worker=await Tesseract.createWorker('eng',1,{
      workerPath:path('worker.min.js'),workerBlobURL:false,corePath:path('tesseract-core-lstm.wasm.js'),
      cacheMethod:'none',langPath:path(''),gzip:false,errorHandler:()=>{}
     })
     if(expired){await worker.terminate();return ''}
     await worker.setParameters({tessedit_pageseg_mode:'6',user_defined_dpi:'300'})
     let result=(await worker.recognize(canvas)).data
     if(result.confidence<55||result.text.trim().length<15){
      await worker.setParameters({tessedit_pageseg_mode:'11'})
      const sparse=(await worker.recognize(canvas)).data
      if(sparse.text.trim()&&sparse.confidence>result.confidence)result=sparse
     }
     return result.text
    })()
   ])
  }finally{clearTimeout(timer);worker?.terminate()}
 }
 async function picture(file){
  const image=await createImageBitmap(file), canvas=document.createElement('canvas')
  try{
   const scale=Math.min(2,2200/Math.max(image.width,image.height))
   canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale)
   const context=canvas.getContext('2d',{alpha:false})
   context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height)
   context.drawImage(image,0,0,canvas.width,canvas.height)
   image.close()
   return await recognize(canvas)
  }finally{image.close();canvas.width=canvas.height=0}
 }
 async function pdf(file,bank){
  const lib=await import('./pdf.min.mjs')
  lib.GlobalWorkerOptions.workerSrc=path('pdf.worker.min.mjs')
  const task=lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,wasmUrl:path(''),maxImageSize:24000000,disableFontFace:true})
  const pages=[]
  try{
   const doc=await task.promise
   for(let i=1;i<=Math.min(bank?1:2,doc.numPages);i++){
    const page=await doc.getPage(i),canvas=document.createElement('canvas')
    try{
     const content=await page.getTextContent()
     let text='',prev
     for(const item of content.items){
      if(!item.str)continue
      const y=item.transform[5]
      text+=(prev!=null&&Math.abs(prev-y)>Math.max(3,item.height*.5)?'\n':' ')+item.str+(item.hasEOL?'\n':'')
      prev=y
      if(text.length>50000)break
     }
     if(text.replace(/\s/g,'').length<24||text.includes('\uFFFD')){
      const size=page.getViewport({scale:1})
      const viewport=page.getViewport({scale:2100/Math.max(size.width,size.height)})
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
      await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
      text=await recognize(canvas)||text
     }
     pages.push(text)
    }catch(err){if(!pages.length&&i===Math.min(bank?1:2,doc.numPages))throw err}
    finally{canvas.width=canvas.height=0;page.cleanup()}
   }
   return pages.join('\n')
  }finally{await task.destroy()}
 }
 return async(file,bank=false)=>{
  try{
   const text=(file.type==='application/pdf'?await pdf(file,bank):await picture(file)).slice(0,80000).trim()
   return {text,issue:text?'':'No readable text. Try a brighter, sharper photo.'}
  }catch(e){return {text:'',issue:e.name==='PasswordException'?'This PDF needs a password. Import an unlocked copy.':'Could not read the text. Reopen online to load the scanner, try a clear photo or enter details manually.'}}
 }
})()
