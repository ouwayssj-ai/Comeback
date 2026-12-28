// Server-to-server access verification for the three-day Whop offer.
// No user-supplied receipt, callback parameter or redirect can grant access.
import {memberOK,whop,whopUrl,sha,apiSync} from './common.js'
import {amount} from './billing.js'
import {LIMIT} from './capacity.js'
import {welcome} from './notify.js'
const day=86400000
const query=(route,params)=>route+'?'+new URLSearchParams(params)
const confirmed=a=>{
 try{return JSON.parse(a.accepted).verified===a.created&&Number.isSafeInteger(a.created)&&a.created>0}catch{return false}
}
const hasLink=m=>m?.metadata?.customer_id!=null||m?.metadata?.checkout_token!=null
const tied=(m,intent)=>!!intent?.checkout_id&&m.metadata?.customer_id===intent.uid&&m.metadata?.checkout_token===intent.token
const memberRoute=id=>'memberships/'+encodeURIComponent(id)
const rows=r=>{if(!Array.isArray(r?.data))throw Error('Whop list unavailable');return r.data}
export function statusOf(m,e,now){
 if(!memberOK(m,e)||!['active','trialing'].includes(m.status))return 'closed'
 const from=Date.parse(m.current_period_start),end=Date.parse(m.current_period_end)
 if(!(from<=now&&now<end)||m.billing_period_days!==30||amount(m.renewal_price)!==399||m.promo_code_id!=null||m.split_pay_required_payments!=null||m.payment_collection_paused===true)return 'invalid'
 if(m.status==='active')return 'paid'
 const start=Date.parse(m.created_at)
 return start<=now&&end<=start+3*day+60000&&amount(m.initial_price)===0?'trial':'invalid'
}
export function receiptStatus(p,m,e,now){
 if(!p||!memberOK(m,e)||!/^pay_\w+$/.test(p.id)||p.account_id!==e.WHOP_ACCOUNT||p.product_id!==e.WHOP_PRODUCT||p.variant_id!==e.WHOP_VARIANT||p.membership_id!==m.id||p.user?.id!==m.user_id||p.member_id&&p.member_id!==m.member_id||p.currency!=='eur'||amount(p.total)!==399||p.promo_code_id!==null||p.tax_behavior==='exclusive'||!['subscription_cycle','subscription_create','subscription'].includes(p.billing_reason))return 'invalid'
 const paid=Date.parse(p.paid_at)
 if(!Number.isFinite(paid)||paid>now+60000||!(amount(p.subtotal)>0&&amount(p.subtotal)<=399))return 'invalid'
 if(['refunded','auto_refunded'].includes(p.substatus)&&amount(p.refunded_amount)===399)return 'refunded'
 if(p.status!=='paid'||p.substatus!=='succeeded'||!(p.refunded_amount===null||amount(p.refunded_amount)===0))return 'invalid'
 // An earlier cycle cannot open a new period.
 return paid>=Date.parse(m.current_period_start)-300000&&paid<Date.parse(m.current_period_end)?'paid':'invalid'
}
async function membership(db,a,manual){
 const e=db.env
 if(a.mid){
  const m=await whop(e,memberRoute(a.mid))
  if(!memberOK(m,e)||m.id!==a.mid||m.user_id!==a.wid||m.metadata?.customer_id&&m.metadata.customer_id!==a.uid)throw Error('Unexpected membership')
  return m
 }
 if(!confirmed(a))return null
 const intent=db.first('SELECT * FROM checkout_intents WHERE uid=? AND checkout_id IS NOT NULL ORDER BY created DESC LIMIT 1',a.uid)
 const scope={account_id:e.WHOP_ACCOUNT,variant_id:e.WHOP_VARIANT,first:50}
 if(intent){
  const result=rows(await whop(e,query('memberships',{...scope,created_after:new Date(intent.created-60000).toISOString()})))
  const list=result.filter(m=>memberOK(m,e)&&tied(m,intent)&&['active','trialing'].includes(m.status))
  if(list.length>1)throw Error('Multiple memberships')
  if(list.length){
   const m=await whop(e,memberRoute(list[0].id))
   if(memberOK(m,e)&&m.id===list[0].id&&m.user_id===list[0].user_id&&tied(m,intent))return m
   throw Error('Checkout mismatch')
  }
 }
 // Direct Whop subscriptions can only be claimed using an email address
 // verified by COMEBACK. Never take over a checkout tied to another profile.
 if(!manual)return null
 const candidates=rows(await whop(e,query('members',{account_id:e.WHOP_ACCOUNT,variant_ids:e.WHOP_VARIANT,query:a.email,first:10})))
 const exact=candidates.filter(r=>r.account_id===e.WHOP_ACCOUNT&&/^mber_\w+$/.test(r.id)&&/^user_\w+$/.test(r.user?.id)&&r.email?.trim().toLowerCase()===a.email)
 if(exact.length!==1)return null
 const member=exact[0]
 const matches=m=>memberOK(m,e)&&m.member_id===member.id&&m.user_id===member.user.id&&!hasLink(m)&&['active','trialing'].includes(m.status)
 const possible=rows(await whop(e,query('memberships',{...scope,member_id:member.id}))).filter(matches)
 if(possible.length!==1)return null
 const verified=await whop(e,memberRoute(possible[0].id))
 return matches(verified)&&verified.id===possible[0].id?verified:null
}
export function initSync(db){
 db.run(`CREATE TABLE IF NOT EXISTS whop_status(uid TEXT PRIMARY KEY, phase TEXT NOT NULL, until INTEGER NOT NULL, checked INTEGER NOT NULL, cancel INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS outbound_mail(k TEXT PRIMARY KEY, uid TEXT NOT NULL, kind TEXT NOT NULL, created INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, next INTEGER NOT NULL DEFAULT 0);`)
 db.checks=new Map()
 db.status=uid=>db.first('SELECT * FROM whop_status WHERE uid=?',uid)
}
export function syncAccess(db,a,{manual=false,force=false}={}){
 if(!db.live||!apiSync(db.env)||!a)return Promise.resolve(false)
 if(db.checks.has(a.uid))return db.checks.get(a.uid)
 const cached=db.status(a.uid),now=Date.now()
 if(!manual&&!force&&cached&&now-cached.checked<(a.active?60000:3000)&&cached.until>now)
  return Promise.resolve(!!a.active&&['paid','trial'].includes(cached.phase))
 const work=refresh(db,a,manual).finally(()=>db.checks.delete(a.uid))
 db.checks.set(a.uid,work)
 return work
}
async function refresh(db,a,manual){
 const e=db.env,m=await membership(db,a,manual)
 if(!m)return false
 const now=Date.now()
 let phase=statusOf(m,e,now),receipt=null
 if(phase==='paid'||a.paid!=null){
  const list=rows(await whop(e,query('payments',{account_id:e.WHOP_ACCOUNT,variant_id:e.WHOP_VARIANT,membership_id:m.id,order:'created_at',direction:'desc',first:10})))
  const last=list.find(p=>p.membership_id===m.id&&p.variant_id===e.WHOP_VARIANT&&p.account_id===e.WHOP_ACCOUNT&&(p.status==='paid'||['refunded','auto_refunded'].includes(p.substatus)))
  if(last&&/^pay_\w+$/.test(last.id)){
   const p=await whop(e,'payments/'+encodeURIComponent(last.id))
   if(p.id!==last.id)throw Error('Wrong receipt')
   receipt=p
  }
  const paid=receiptStatus(receipt,m,e,now)
  if(phase==='paid'||paid==='refunded')phase=paid
 }
 if(phase==='trial'&&a.paid!=null)phase='invalid'
 const active=phase==='paid'||phase==='trial'
 const ok=db.ctx.storage.transactionSync(()=>{
  const current=db.first('SELECT * FROM accounts WHERE uid=?',a.uid)
  if(!current||current.email!==a.email||current.mid!==a.mid||current.wid!==a.wid)return false
  if(db.first('SELECT 1 FROM accounts WHERE (mid=? OR wid=?) AND uid<>?',m.id,m.user_id,a.uid)){
   db.set('billing-warning',{at:now,reason:'other-account'});return false
  }
  if(!active&&!current.mid){
   if(phase==='invalid')db.set('billing-warning',{at:now,reason:'receipt-not-confirmed'})
   return false
  }
  if(!current.active&&current.paid==null&&active){
   const count=db.capacity.count()+db.first('SELECT COUNT(*) AS n FROM accounts WHERE active=1 AND paid IS NULL').n
   if(count>=LIMIT){db.set('billing-warning',{at:now,reason:'account-limit'});return false}
  }
  // Prevent a delayed result from a previous user session creating a newer grant.
  if(active&&Date.parse(m.current_period_end)<=Date.now())return false

  const paidAt=phase==='paid'?Date.parse(receipt.paid_at):null
  if(paidAt&&db.first('SELECT 1 FROM payment_proofs WHERE (mid=? OR payment_id=?) AND (uid<>? OR wid<>?)',m.id,receipt.id,a.uid,m.user_id)){
   db.set('billing-warning',{at:now,reason:'receipt-already-linked'});return false
  }
  if(active)db.capacity.activated(a.uid)
  if(paidAt)db.run('INSERT INTO payment_proofs VALUES(?,?,?,?,?) ON CONFLICT(mid) DO UPDATE SET payment_id=excluded.payment_id,paid_at=excluded.paid_at WHERE uid=excluded.uid AND wid=excluded.wid',a.uid,m.id,m.user_id,receipt.id,paidAt)
  db.run('UPDATE accounts SET wid=?,mid=?,active=?,manage=?,paid=COALESCE(paid,?) WHERE uid=?',m.user_id,m.id,active?1:0,whopUrl(m.manage_url)?m.manage_url:null,paidAt,a.uid)
  db.run('INSERT OR REPLACE INTO whop_status VALUES(?,?,?,?,?)',a.uid,phase,active?Date.parse(m.current_period_end):0,now,m.cancel_at_period_end?1:0)
  if(phase==='invalid')db.set('billing-warning',{at:now,reason:'receipt-not-confirmed'})
  const queue=(name,proof)=>current.email&&db.run('INSERT OR IGNORE INTO outbound_mail(k,uid,kind,created) VALUES(?,?,?,?)',sha(name+':'+proof),a.uid,name,now)
  if(phase!=='trial')db.run("UPDATE outbound_mail SET next=-1 WHERE uid=? AND kind='trial'",a.uid)
  if(!active)db.run("UPDATE outbound_mail SET next=-1 WHERE uid=? AND kind='welcome'",a.uid)
  if(phase==='trial')queue('trial',m.id)
  if(phase==='paid'&&current.paid==null&&e.WELCOME_VIA_WHOP!=='on')queue('welcome',m.id)
  if(phase==='refunded')queue('refund',receipt.id)
  return active
 })
 db.ctx.waitUntil(db.schedule().then(()=>db.deliver()))
 return ok
}
export function messageFor(kind,origin,lang='fr'){
 if(lang==='en'){
  switch(kind){
   case 'trial':return ['Your COMEBACK trial is active','Find your trial end date in Profile. Unless you cancel on Whop before the trial ends, you’ll pay €3.99 including tax every 30 days.\n\n'+origin]
   case 'welcome':return ['Welcome to COMEBACK',welcomeEnglish+'\n\nYour €3.99 payment including tax is confirmed. Manage your subscription in Profile.\n'+origin]
   case 'refund':return ['Refund confirmed · COMEBACK','Whop confirmed your €3.99 refund. Processing time depends on your payment method. Check your renewal separately on Whop.\n\n'+origin]
  }
 }
 switch(kind){
 case 'trial':return ['Ton essai COMEBACK est activé','Ton accès est ouvert. Retrouve la date de fin dans ton profil. Si tu conserves ton abonnement, le tarif est de 3,99 € TTC tous les 30 jours. Tu peux arrêter le renouvellement dans Whop avant la fin de l’essai.\n\n'+origin]
 case 'welcome':return ['Bienvenue dans COMEBACK',welcome+'\n\nTon paiement de 3,99 € TTC est confirmé. Tu peux gérer ton abonnement depuis ton profil.\n'+origin]
 case 'refund':return ['Remboursement confirmé · COMEBACK','Whop a confirmé le remboursement de 3,99 €. Le délai d’apparition sur ton compte dépend du moyen de paiement. Vérifie séparément le renouvellement dans Whop.\n\n'+origin]
 }
}

export const welcomeEnglish='Welcome to COMEBACK!\n\nChoose Sport, Business or Total. Set a goal you care about and schedule your first session. Open Today to start your first mission. If your plans change, try the shorter version.\n\nOne step is enough to get started again.'
