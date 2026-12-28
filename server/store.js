// The private preview and public subscribers use different Durable Objects.
// Only the live object owns the published copy. Draft edits never go public.
import {id,legalReady,legalSchema,sha,whop,fail} from './common.js'
import {verifyOffer} from './capacity.js'
import {readBudget,forCheckout} from './budget.js'

export const managed=e=>e.MODE==='private'&&e.SALES==='managed'
const key='public-offer-v1'
const termsKey=v=>'published-terms:'+v
const validSeller=info=>legalReady(info)&&/^[+\d().\s-]+$/.test(info.phone)&&info.phone.replace(/\D/g,'').length>=8
export function published(db){
 if(!db.members||!managed(db.env))return null
 const state=db.get(key)
 if(!state)return {sales:false,version:'',info:{}}
 const info=db.get(termsKey(state.version))
 if(!info||!validSeller(info))return {sales:false,version:'',info:{}}
 return {sales:state.open===true,version:state.version,info}
}

async function inventory(db,uid=''){
 const e=db.env
 const [offer,totals]=await Promise.all([whop(e,'variants/'+encodeURIComponent(e.WHOP_VARIANT)),readBudget(e)])
 const stock=verifyOffer(offer,e.WHOP_VARIANT,e.WHOP_ACCOUNT,e.WHOP_PRODUCT,3)
 const now=Date.now(),state=db.capacity.status(uid,now)
 // Accept only the canonical hosted link of the verified variant.
 const target='https://whop.com/checkout/'+encodeURIComponent(e.WHOP_VARIANT)
 const correct=offer.visibility==='visible'&&[target,target+'/'].includes(offer.purchase_url)
 const budget=forCheckout(db,totals,uid,now)
 return {available:stock,trial:3,limit:state.limit,hidden:offer.visibility!=='visible',budget,
  ready:correct&&stock>0&&!state.full&&!state.temporary&&budget.canIssue}
}
export async function inspect(db){
 if(!published(db))return null
 try{return await inventory(db)}catch{return null}
}
// A write is reachable only from the authenticated owner route in the
// private object. Recheck the revision after every external request.
export async function publish(db,request){
 const previous=published(db)
 if(!previous||request.revision!==previous.version)return {error:'revision'}
 if(request.open===false){
  if(previous.sales)db.set(key,{open:false,version:previous.version})
  return {ok:true,sales:false}
 }
 if(request.open!==true||request.authorized!==true)return {error:'authority'}
 const parsed=legalSchema.safeParse(request.info)
 if(!parsed.success||!validSeller(parsed.data))return {error:'seller'}
 const status=await inspect(db)
 if(!status?.ready)return {error:'offer'}
 const live=published(db)
 if(live?.version!==previous.version||live.sales!==previous.sales)return {error:'revision'}
 const version=id()
 db.ctx.storage.transactionSync(()=>{
  db.set(termsKey(version),parsed.data)
  db.set(key,{version,open:true,publishedAt:Date.now()})
 })
 return {ok:true,sales:true,version}
}

export function acceptsOrders(db,revision){
 const shop=published(db)
 return !!(shop?.sales&&shop.version===revision)
}
export async function destination(db,wid,version){
 if(!acceptsOrders(db,version))return null
 const uid=sha('whop-visit:'+wid)
 const status=await inventory(db,uid)
 if(!status.ready||!acceptsOrders(db,version)||db.first('SELECT 1 FROM accounts WHERE wid=?',wid))return null
 const now=Date.now()
 const hold=db.capacity.reserve(uid,now)
 if(!hold.ok)return null
 db.run('INSERT OR REPLACE INTO offer_consent(buyer,version,created) VALUES(?,?,?)',uid,version,now)
 // Whop handles the final order, its stock limit and the recurring charges.
 // Neither a click nor a return URL grants access.
 return 'https://whop.com/checkout/'+encodeURIComponent(db.env.WHOP_VARIANT)
}
export function attachConsent(db,wid,uid){
 if(!managed(db.env))return
 const buyer=sha('whop-visit:'+wid)
 db.capacity.release(buyer)
 const record=db.first('SELECT * FROM offer_consent WHERE buyer=?',buyer)
 if(!record)return
 const account=db.first('SELECT accepted FROM accounts WHERE uid=?',uid)
 if(!account)return
 const original=JSON.parse(account.accepted||'{}')
 db.run('UPDATE accounts SET accepted=? WHERE uid=?',JSON.stringify({...original,whopOffer:record.version,requested:record.created}),uid)
 db.run('DELETE FROM offer_consent WHERE buyer=?',buyer)
}
export async function buyRequest(db,req,ip,start,read){
 if(!managed(db.env)||!db.members||!published(db)?.sales)fail(403,'Inscriptions fermées.')
 if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json')fail(415,'Format invalide.')
 let b
 try{b=JSON.parse(await read(req,2048))}catch{fail(400,'Requête incorrecte.')}
 if(b?.agree!==true||!acceptsOrders(db,b?.version))fail(409,'Actualise la page pour consulter les conditions en vigueur.')
 return start(db,ip,b.version)
}

// A visit opens only the verified hosted offer. Whop collects the order and
// payment details. An anonymous hold never creates an account or entitlement.
export async function hostedOrder(db,req,ip){
 const bounce=path=>new Response(null,{status:303,headers:{Location:path,'Cache-Control':'no-store'}})
 const unavailable=()=>bounce('/#achat-indisponible')
 const shop=published(db)
 if(!shop?.sales)return unavailable()
 const cookies=req.headers.get('Cookie')||''
 const member=cookies.match(/(?:^|;\s*)__Host-cbw=([\w-]{32})(?:;|$)/)?.[1]
 if(member&&db.first('SELECT 1 FROM sessions s JOIN accounts a ON a.uid=s.uid WHERE s.key=? AND s.until>? AND a.active=1',sha(member),Date.now()))return bounce('/#abonnement')
 const prior=cookies.match(/(?:^|;\s*)__Host-cbvisit=([\w-]{32})(?:;|$)/)?.[1]
 const visitor=prior||id(),uid=sha('order:'+visitor)
 try{
  db.rate('offer:'+ip,30,60000)
  const status=await inventory(db,uid)
  if(!status.ready||!acceptsOrders(db,shop.version))return unavailable()
  const url='https://whop.com/checkout/'+encodeURIComponent(db.env.WHOP_VARIANT)
  const response=bounce(url)
  if(req.method==='HEAD')return response
  const now=Date.now()
  if(!db.capacity.hasHold(uid,now)&&!db.capacity.reserve(uid,now).ok)return unavailable()
  response.headers.append('Set-Cookie','__Host-cbvisit='+visitor+'; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax')
  return response
 }catch{return unavailable()}
}
