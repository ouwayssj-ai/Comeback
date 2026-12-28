import {email,fail,id,sha} from './common.js'
import {boundedText} from './security.js'

// A notice is evidence of a customer's request, never proof of identity or
// permission to cancel, issue a refund, or disclose account information.
const values={
 'Rétractation':['Je me rétracte de mon abonnement COMEBACK.','I withdraw from my COMEBACK subscription.'],
 'Résiliation':['Je demande la résiliation de mon abonnement COMEBACK.','I request cancellation of my COMEBACK subscription.'],
 'Remboursement':['Je demande un remboursement pour mon abonnement COMEBACK.','I request a refund for my COMEBACK subscription.']
}
const single=(v,max)=>typeof v==='string'&&v.trim().length<=max&&!/[\x00-\x1f\x7f]/.test(v)?v.trim():''
export async function collectNotice(db,req,ip){
 db.rate('public-notice:'+ip,15,3600000)
 if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json')fail(415,'Format invalide.')
 let b
 try{b=JSON.parse(await boundedText(req,6000))}catch(e){if(e instanceof Response)throw e;fail(400,'Requête incorrecte.')}
 const kind=b?.kind,lang=b?.lang==='en'?'en':'fr'
 const name=single(b?.name,100),address=email.safeParse(b?.email),reference=single(b?.reference,120)
 const note=typeof b?.note==='string'?b.note.trim():''
 if(b?.confirm!==true||typeof kind!=='string'||!Object.hasOwn(values,kind)||!address.success||!name||!reference||note.length>800)fail(400,'Demande incomplète.')
 const now=Date.now(),key=id()
 const body=[values[kind][lang==='en'?1:0],name,address.data,'COMEBACK · '+reference,note].filter(Boolean).join('\n')
 const same=db.first('SELECT key,created FROM tickets WHERE uid=? AND body=? AND kind=? AND created>?','notice',body,kind,now-300000)
 if(!same){
  db.rate('notices:'+sha(address.data),6,3600000)
  db.run('INSERT INTO tickets VALUES(?,?,?,?,?,?)',key,'notice',kind,now,body,'Reçue')
  await db.schedule()
 }
 const receipt=['COMEBACK',lang==='en'?'Request received':'Demande reçue',new Date(same?.created||now).toISOString(),
  (lang==='en'?'Reference ':'Référence ')+(same?.key||key),body].join('\n')
 return Response.json({receipt})
}
