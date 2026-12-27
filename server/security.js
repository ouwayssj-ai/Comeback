// Trust only data validated server-side. This helper consumes at most max bytes,
// including chunked requests without a Content-Length header.
export async function boundedText(req,max){
 const size=req.headers.get('Content-Length')
 if(size!==null&&(!/^\d+$/.test(size)||Number(size)>max))throw Response.json({error:'Requête trop volumineuse.'},{status:413})
 if(!req.body)return ''
 const reader=req.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true})
 let count=0,text=''
 try{
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   count+=value.byteLength
   if(count>max){await reader.cancel();throw Response.json({error:'Requête trop volumineuse.'},{status:413})}
   text+=decoder.decode(value,{stream:true})
  }
  return text+decoder.decode()
 }catch(e){if(e instanceof Response)throw e;throw Response.json({error:'Requête incorrecte.'},{status:400})}
 finally{reader.releaseLock()}
}
export const accepted=v=>v===true||v==='on'
export const validRevision=v=>Number.isSafeInteger(v)&&v>=0
export const opaqueCode=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{32}$/.test(v)
