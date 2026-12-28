import {prepareDraft} from './draft.js'
import {managed,published,inspect,publish,buyRequest,hostedOrder} from './store.js'
import {collectNotice} from './requests.js'
import {publicAccount,isLogin,initLogin,loginEnabled,beginLogin,completeLogin,whopAccount,signOut} from './whop-login.js'
import {contact} from '../src/contact.js'
import {readBudget,forCheckout} from './budget.js'
import {discovery,guest} from './discovery.js'
import {tr,supported} from '../src/locale.js'
import {initSync,syncAccess,messageFor,welcomeEnglish} from './sync.js'
import {accountLetter} from './mail.js'
import {capacity,verifyOffer,verifyCheckout,trialDays} from './capacity.js'
import {paymentOK} from './billing.js'
import {boundedText,accepted,validRevision,opaqueCode} from './security.js'
import {DurableObject} from 'cloudflare:workers'
import {unwrapWebhook} from '@whop/sdk/helpers'
import {id,sha,same,password,fail,model,email,code,subscription,legalSchema,legalReady,canSell,mailOK,apiSync,whop,whopUrl,memberOK,gatePage,inTrial,trialUntil} from './common.js'
import {keys,push,probePush,readyReminders,sendMail,welcome} from './notify.js'
const HOUR=3600000,DAY=24*HOUR
const J=(obj,h={})=>Response.json(obj,{headers:h})
const cookie=(name,v,seconds=30*86400)=>'__Host-cb'+name+'='+v+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+seconds
const read=(req,name)=>sha(req.headers.get('Cookie')?.split(/;\s*/).find(x=>x.startsWith('__Host-cb'+name+'='))?.split('=')[1]||'none')
const parse=(schema,value)=>{const a=schema.safeParse(value);if(!a.success)fail(400,'Certaines informations sont invalides. Vérifie les champs et réessaie.');return a.data}
const valid=pass=>{if(!code.safeParse(pass).success)fail(400,'Choisis un mot de passe de 10 à 128 caractères.');return pass}
const harden=r=>{
 const res=new Response(r.body,r)
 // Native form navigations (/unlock and /lock) send Origin: null under
 // no-referrer. Keep Origin on local submissions without disclosing the
 // referring page to other sites. API responses and redirects stay private.
 const html=/^text\/html(?:\s*;|$)/i.test(res.headers.get('Content-Type')||'')
 for(const [k,v] of Object.entries({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Strict-Transport-Security':'max-age=31536000','Referrer-Policy':html?'same-origin':'no-referrer','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'self'; base-uri 'none'; script-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; connect-src 'self'",'Permissions-Policy':'geolocation=(), microphone=(), camera=()'}))res.headers.set(k,v)
 return res
}
// An old tab may still send a form with an opaque origin. Reject it before
// reading any field, and link to a fresh GET instead of a blank error page.
function deniedForm(req,path){
 if(!['/unlock','/lock'].includes(path)||req.headers.get('Sec-Fetch-Mode')!=='navigate')return new Response(null,{status:403})
 const en=/^en(-|,|;|$)/i.test(req.headers.get('Accept-Language')||'')
 const unlock=path==='/unlock'
 const retry=unlock?'/owner?ventes=1&amp;lang='+(en?'en':'fr'):'/'
 const message=unlock?(en?'Your access code was not checked. Open a new login page in your browser.':'Ton code n’a pas été vérifié. Rouvre la page de connexion dans ton navigateur.'):(en?'Your session is still open. Reopen COMEBACK and lock it again.':'Ta session reste ouverte. Rouvre COMEBACK et verrouille-la à nouveau.')
 return new Response(`<!doctype html><html lang="${en?'en':'fr'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>COMEBACK</title>
 <body style="background:#0c0c0d;color:#fff;font:17px/1.5 system-ui;margin:12vh auto;padding:24px;max-width:440px">
 <strong>COMEBACK</strong><p role="alert">${message}</p><a style="color:#ff985b" href="${retry}">${en?'Reopen COMEBACK':'Rouvrir COMEBACK'} →</a></body></html>`,{status:403,headers:{'Content-Type':'text/html;charset=UTF-8'}})
}
export default {async fetch(req,e){
 const url=new URL(req.url)
 try{
  if(e.MODE==='production'&&url.origin!==e.APP_ORIGIN)return harden(new Response(null,{status:403}))
  if(!['GET','HEAD','POST'].includes(req.method))return harden(new Response(null,{status:405}))
  if(req.method==='POST'&&url.pathname!=='/api/whop'&&req.headers.get('Origin')!==url.origin)return harden(deniedForm(req,url.pathname))
  if(+req.headers.get('Content-Length')>800000)return harden(new Response(null,{status:413}))
  // Notification image fetches can be anonymous in the background. Only these
  // generated brand images are exempt; app, manifest, accounts and APIs stay locked.
  if((req.method==='GET'||req.method==='HEAD')&&['/badge-v3.png','/icon-v3-192.png','/icon-v3-512.png','/maskable-v3-512.png'].includes(url.pathname)){
   url.pathname=url.pathname.replace('-v3','-v4')
   return harden(await e.ASSETS.fetch(new Request(url,req)))
  }
  if((req.method==='GET'||req.method==='HEAD')&&['/badge-v4.png','/icon-v4-192.png','/icon-v4-512.png','/maskable-v4-512.png'].includes(url.pathname))return harden(await e.ASSETS.fetch(req))
  const publicGuest=async()=>{
   const base={...guest(),whopLogin:loginEnabled(e)}
   if(base.whopLogin&&managed(e)){
    // Even when the shop is closed the three-day local preview stays available.
    const shop=await e.CORE.getByName('live').publicShop().catch(()=>null)
    if(shop)return J({...base,info:shop.info,sales:shop.sales,offerVersion:shop.version,whopTrial:shop.sales})
   }
   return J(base)
  }
  if(managed(e)&&loginEnabled(e)&&url.origin===e.APP_ORIGIN&&url.pathname==='/abonnement'&&['GET','HEAD'].includes(req.method)){
   return harden(await e.CORE.getByName('live').fetch(req))
  }
  if(managed(e)&&loginEnabled(e)&&url.origin===e.APP_ORIGIN&&url.pathname==='/api/buy'&&req.method==='POST'){
   if(/(?:^|;\s*)__Host-cb[gw]=/.test(req.headers.get('Cookie')||''))return harden(Response.json({error:'Vérifie ton accès'},{status:409}))
   return harden(await e.CORE.getByName('live').fetch(req))
  }
  if(loginEnabled(e)&&url.origin===e.APP_ORIGIN&&url.pathname==='/api/notice'&&req.method==='POST')return harden(await e.CORE.getByName('live').fetch(req))
  if(publicAccount(req,e,url)){
   const result=await e.CORE.getByName('live').fetch(req)
   if(result.status===401&&url.pathname==='/api/me'&&req.method==='GET'){
    const visitor=await publicGuest()
    visitor.headers.append('Set-Cookie',signOut())
    return harden(visitor)
   }
   return harden(result)
  }
  const route=discovery(req,e)
  if(route==='asset'){
   const res=harden(await e.ASSETS.fetch(req))
   if(res.ok)res.headers.delete('X-Robots-Tag')
   return res
  }
  // Visitors without a gate never need the private database to start.
  if(route==='guest'&&!/(^|;\s*)__Host-cbg=/.test(req.headers.get('Cookie')||''))return harden(await publicGuest())
  const result=await e.CORE.getByName(e.MODE==='production'?'live':'private').fetch(req)
  if(route==='guest'&&result.status===401)return harden(await publicGuest())
  if(result.headers.get('x-cb-asset')==='1')return harden(await e.ASSETS.fetch(req))
  return harden(result)
 }catch{return harden(Response.json({error:'Serveur momentanément indisponible.'},{status:503}))}
}}
export class Comeback extends DurableObject{
 constructor(ctx,env){
  super(ctx,env)
  this.db=ctx.storage.sql
  this.run=(q,...values)=>this.db.exec(q,...values).toArray()
  this.first=(...args)=>this.run(...args)[0]
  this.run(`CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT);
  CREATE TABLE IF NOT EXISTS accounts (uid TEXT PRIMARY KEY, email TEXT UNIQUE, salt TEXT, hash TEXT, backup TEXT, reset TEXT, deadline INTEGER, created INTEGER, state TEXT, revision INTEGER DEFAULT 0, wid TEXT UNIQUE, mid TEXT UNIQUE, active INTEGER DEFAULT 0, manage TEXT, paid INTEGER, accepted TEXT);
  CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, uid TEXT, until INTEGER);
  CREATE TABLE IF NOT EXISTS devices (uid TEXT PRIMARY KEY, endpoint TEXT UNIQUE, sub TEXT, origin TEXT, result TEXT);
  CREATE TABLE IF NOT EXISTS limits (k TEXT PRIMARY KEY, n INTEGER, expire INTEGER);
  CREATE TABLE IF NOT EXISTS sent (k TEXT PRIMARY KEY, created INTEGER);
  CREATE TABLE IF NOT EXISTS tickets (key TEXT PRIMARY KEY, uid TEXT, kind TEXT, created INTEGER, body TEXT, status TEXT);
  CREATE TABLE IF NOT EXISTS events (k TEXT PRIMARY KEY, created INTEGER);
  CREATE TABLE IF NOT EXISTS preferences (uid TEXT PRIMARY KEY, lang TEXT NOT NULL CHECK(lang IN ('fr','en')));
  CREATE TABLE IF NOT EXISTS pending_signup (key TEXT PRIMARY KEY, email TEXT UNIQUE, until INTEGER, accepted TEXT);
  CREATE TABLE IF NOT EXISTS checkout_intents(uid TEXT NOT NULL, hold INTEGER NOT NULL, token TEXT NOT NULL UNIQUE, checkout_id TEXT UNIQUE, url TEXT, consent TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(uid,hold));
  CREATE TABLE IF NOT EXISTS payment_proofs(uid TEXT NOT NULL, mid TEXT PRIMARY KEY, wid TEXT NOT NULL, payment_id TEXT NOT NULL UNIQUE, paid_at INTEGER NOT NULL);`)
  this.get=k=>JSON.parse(this.first('SELECT v FROM settings WHERE k=?',k)?.v||'null')
  this.set=(k,v)=>this.run('INSERT OR REPLACE INTO settings VALUES(?,?)',k,JSON.stringify(v))
  this.capacity=capacity(this)
  initSync(this)
  this.members=loginEnabled(env)&&ctx.id.equals(env.CORE.idFromName('live'))
  this.live=env.MODE==='production'||this.members
  if(this.members)initLogin(this)
  ctx.blockConcurrencyWhile(async()=>{if(!this.get('vapid'))this.set('vapid',await keys())})
 }
 rate(k,n,ttl=900000){
  const t=Date.now()
  this.run('DELETE FROM limits WHERE expire<=?',t)
  this.run('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1',k,t+ttl)
  if(this.first('SELECT n FROM limits WHERE k=?',k).n>n)fail(429,'Trop de tentatives. Réessaie un peu plus tard.')
 }
 issue(uid,extra={}){
  const raw=id()
  this.run('DELETE FROM sessions WHERE until<?',Date.now())
  this.run('INSERT INTO sessions VALUES(?,?,?)',sha(raw),uid,Date.now()+30*DAY)
  return J({ok:true,...extra},{'Set-Cookie':cookie('s',raw)})
 }
 async fetch(req){
  try{return await this.route(req)}
  catch(e){if(e instanceof Response)return e;console.warn('Erreur interne',e.name,String(e.stack||'').split('\n')[1]?.slice(0,95));return Response.json({error:'Impossible de terminer cette action. Réessaie.'},{status:500})}
 }
 language(uid){
  return this.first('SELECT lang FROM preferences WHERE uid=?',uid)?.lang
 }
 setLanguage(uid,lang){
  if(!supported(lang))fail(400,'Langue incorrecte.')
  this.run('INSERT OR REPLACE INTO preferences(uid,lang) VALUES(?,?)',uid,lang)
 }
 // These are Durable Object RPCs. No request path maps to arbitrary RPCs.
 async publicShop(){return published(this)}
 async stockForOwner(){return inspect(this)}
 async publishForOwner(request){return publish(this,request)}
 // Only the owner-authorized admin routes below invoke these internal RPCs.
 async memberTickets(){
  if(!this.members)return []
  return this.run("SELECT key,kind,created,body,status FROM tickets ORDER BY status='Reçue' DESC,created DESC LIMIT 100").map(row=>({...row,public:true}))
 }
 async closeMemberTicket(key){
  if(this.members)this.run("UPDATE tickets SET status='Traité' WHERE key=?",key)
 }
 async route(req){
  const url=new URL(req.url),path=url.pathname,post=req.method==='POST',t=Date.now(),e=this.env
  const ip=sha(req.headers.get('CF-Connecting-IP')||'local').slice(0,24)
  const gateLang=supported(url.searchParams.get('lang'))?url.searchParams.get('lang'):/^en(-|,|;|$)/i.test(req.headers.get('Accept-Language')||'')?'en':'fr'
  if(this.members&&url.origin===e.APP_ORIGIN&&req.method==='GET'&&isLogin(path)){
   return path==='/connexion'?beginLogin(this,ip):completeLogin(this,req,url,ip)
  }
  if(this.members&&url.origin===e.APP_ORIGIN&&path==='/abonnement'&&['GET','HEAD'].includes(req.method))return hostedOrder(this,req,ip)
  if(this.members&&url.origin===e.APP_ORIGIN&&path==='/api/buy'&&post)return buyRequest(this,req,ip,beginLogin,boundedText)
  if(this.members&&url.origin===e.APP_ORIGIN&&path==='/api/notice'&&post)return collectNotice(this,req,ip)
  const byWhop=this.members&&publicAccount(req,e,url)
  const gate=read(req,'g'),session=read(req,byWhop?'w':'s')
  const owner=!byWhop&&!!this.first("SELECT 1 FROM sessions WHERE key=? AND uid=? AND until>?",gate,'owner:'+e.PRIVATE_DIGEST,t)
  const tester=!this.live&&!!e.TESTER_DIGEST&&e.TESTER_DIGEST!==e.PRIVATE_DIGEST&&!!this.first("SELECT 1 FROM sessions WHERE key=? AND uid=? AND until>?",gate,'tester:'+e.TESTER_DIGEST,t)
  if(path==='/unlock'&&post){
   this.rate('gate'+ip,12)
   if(req.headers.get('Content-Type')?.split(';')[0]!=='application/x-www-form-urlencoded')fail(415,'Format invalide.')
   const f=new URLSearchParams(await boundedText(req,2048))
   const candidate=sha((f.get('key')||'').trim())
   const role=e.PRIVATE_DIGEST&&same(candidate,e.PRIVATE_DIGEST)?'owner':!this.live&&e.TESTER_DIGEST&&same(candidate,e.TESTER_DIGEST)?'tester':null
   if(!role)return gatePage(true,supported(f.get('lang'))?f.get('lang'):gateLang,f.get('next')==='sales')
   const key=id(),age=role==='owner'?12*HOUR:7*DAY
   const digest=role==='owner'?e.PRIVATE_DIGEST:e.TESTER_DIGEST
   this.run('DELETE FROM sessions WHERE until<=? OR key=? OR key=?',t,gate,session)
   this.run('INSERT INTO sessions VALUES(?,?,?)',sha(key),role+':'+digest,t+age)
   return new Response(null,{status:303,headers:{Location:role==='owner'&&f.get('next')==='sales'?'/#ventes':'/','Set-Cookie':cookie('g',key,age/1000)}})
  }
  if(path==='/owner'&&!post){
   const shop=url.searchParams.get('ventes')==='1'
   return owner?new Response(null,{status:303,headers:{Location:shop?'/#ventes':'/'}}):gatePage(false,gateLang,shop)
  }
  if(!owner&&!tester&&!this.live)return path==='/'?gatePage(false,gateLang):Response.json({error:'Accès privé requis.'},{status:401})
  if(this.live&&url.origin!==e.APP_ORIGIN)fail(403,'Adresse non reconnue.')
  if(path==='/lock'&&post){
   this.run('DELETE FROM sessions WHERE key IN (?,?)',gate,session)
   return new Response(null,{status:303,headers:{Location:'/','Set-Cookie':cookie('g','',0)}})
  }
  if(!path.startsWith('/api/'))return new Response(null,{status:204,headers:{'x-cb-asset':'1'}})
  const op=path.slice(5)
  if(op==='whop'&&post&&this.live&&e.WHOP_WEBHOOK_SECRET)return this.event(req)
  const shop=this.members?published(this):null
  const storeAdmin=owner&&!this.live&&managed(e)&&loginEnabled(e)&&url.origin===e.APP_ORIGIN
  const info={...contact,...(shop?.info||this.get('legal')||{})},sales=shop?shop.sales:canSell(e,info)
  let a=this.first('SELECT accounts.* FROM accounts JOIN sessions USING(uid) WHERE sessions.key=? AND sessions.until>?',session,t)
  if(byWhop&&!whopAccount(a))fail(401,'Reconnecte-toi pour continuer.')
  const admin=owner
  if(op==='me'&&!post){
    if(a){this.rate('me:'+a.uid,120,60000);if(this.live&&!apiSync(e)&&!a.active){await this.reconcile(a);a=this.first('SELECT * FROM accounts WHERE uid=?',a.uid)}}
    let access=false,syncError=false,billing
    if(a){
     try{access=!this.live||inTrial(a,t)||await this.access(a)}
     catch(err){if(!apiSync(e))throw err;syncError=true}
     if(this.live&&apiSync(e)){
      a=this.first('SELECT accounts.* FROM accounts JOIN sessions USING(uid) WHERE sessions.key=? AND sessions.until>?',session,Date.now())
      billing=a&&this.status(a.uid)
     }
    }
    const endpoint=a&&this.first('SELECT endpoint FROM devices WHERE uid=?',a.uid)?.endpoint
    return J({info:admin||sales||shop?.version?info:{},whopLogin:this.members,admin,capacity:this.capacity.status(a?.uid,t),private:!this.live,sales,whopTrial:this.live&&apiSync(e),mail:this.live&&mailOK(e),mailService:mailOK(e)?(e.RESEND_API_KEY?'Resend':'Brevo'):null,pub:this.get('vapid').pub,profile:a?{viaWhop:whopAccount(a),lang:this.language(a.uid),syncError,phase:billing?.phase,endsAt:billing?.until,cancelAtEnd:!!billing?.cancel,trialUntil:billing?.phase==='trial'&&access?billing.until:this.live?trialUntil(a):0,serverNow:Date.now(),email:a.email,uid:a.uid,revision:a.revision,state:access?JSON.parse(a.state||'null'):null,access,paid:a.paid,manage:a.manage,device:!!endpoint,deviceHash:endpoint?sha(endpoint):null,tickets:this.run('SELECT key,kind,created,status FROM tickets WHERE uid=? ORDER BY created DESC',a.uid)}:null})
  }
  if(op==='admin-stock'&&admin&&!post){
   this.rate('admin-stock:'+ip,6,60000)
   if(storeAdmin){
    const status=await e.CORE.getByName('live').stockForOwner()
    if(!status)fail(503,'Impossible de vérifier l’offre. Aucun paiement lancé.')
    return J(status)
   }
   if(!e.WHOP_PRODUCTS_API_KEY)fail(503,'La clé de lecture Whop est absente.')
   const offer=await whop(e,'variants/'+encodeURIComponent(e.WHOP_VARIANT))
   const available=verifyOffer(offer,e.WHOP_VARIANT,e.WHOP_ACCOUNT,e.WHOP_PRODUCT,trialDays(e))
   const budget=forCheckout(this,await readBudget(e),'',Date.now())
   return J({available,trial:trialDays(e),limit:this.capacity.status(null,t).limit,hidden:offer.visibility==='hidden',budget})
  }
  if(op==='push-diagnostic'&&admin&&!post){
   this.rate('push-diagnostic:'+ip,6,60000)
   return J({probe:await probePush(this.get('vapid'),url.origin),latest:this.get('push-diagnostic')})
  }
  if(op==='admin'&&admin&&!post){
   // Default only the private owner form. Saving or publishing always uses the
   // exact fields submitted by the owner, never an inferred live identity.
   const draft=storeAdmin?prepareDraft(this.get('legal')||{}):{info,suggested:[]}
   return J({shop:storeAdmin?await e.CORE.getByName('live').publicShop():null,...draft,legal:legalReady(draft.info),mail:mailOK(e),checkout:!!e.WHOP_CHECKOUT_API_KEY,products:!!e.WHOP_PRODUCTS_API_KEY,hook:!!e.WHOP_WEBHOOK_SECRET,sync:apiSync(e),mailError:this.get('mail-warning'),paymentReconciliation:e.PAYMENT_RECONCILIATION==='on',billingWarning:this.get('billing-warning'),devices:this.run('SELECT result FROM devices'),users:this.first('SELECT COUNT(*) AS n FROM accounts').n,tickets:[...(!this.live&&loginEnabled(e)?await e.CORE.getByName('live').memberTickets():[]),...this.run('SELECT * FROM tickets ORDER BY created DESC LIMIT 100')],welcome,welcomeEnglish})
  }
  if(!post)fail(405,'Action invalide.')
  if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json')fail(415,'Format invalide.')
  const body=await boundedText(req,800000)
  let b
  try{b=JSON.parse(body)}catch{fail(400,'Requête incorrecte.')}
  if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'Requête incorrecte.')
  const lang=b.lang==='en'?'en':'fr'
  if(op==='admin-shop'&&storeAdmin){
   this.rate('admin-write:'+ip,12)
   const draft=b.open===true?parse(legalSchema,b.info):null
   const result=await e.CORE.getByName('live').publishForOwner({open:b.open,revision:b.revision,authorized:b.authorized,info:draft})
   if(result.error==='authority')fail(400,'Vérifie les informations du vendeur et les autorisations.')
   if(result.error==='seller')fail(400,'Complète les informations du vendeur et vérifie le téléphone et l’adresse e-mail.')
   if(result.error==='offer')fail(409,'Vérifie le tarif, les places et les paiements Whop avant de publier.')
   if(!result.ok)fail(409,'Actualise la page pour consulter les conditions en vigueur.')
   if(draft)this.set('legal',draft)
   return J(result)
  }
  if(op==='admin'&&admin){this.rate('admin-write:'+ip,12);this.set('legal',parse(legalSchema,b.info));return J({ok:true})}
  if(op==='ticket-close'&&admin){
   if(b.public===true&&!this.live&&loginEnabled(e))await e.CORE.getByName('live').closeMemberTicket(b.key)
   else this.run("UPDATE tickets SET status='Traité' WHERE key=?",b.key)
   return J({ok:true})
  }
  if(op==='logout'){
   this.run('DELETE FROM sessions WHERE key=?',session)
   if(a)this.run('DELETE FROM devices WHERE uid=?',a.uid)
   return J({ok:true},{'Set-Cookie':byWhop?signOut():cookie('s','',0)})
  }
  if(op==='verify'){
   if(!this.live||!sales)fail(403,'Inscriptions fermées.')
   this.rate('verify:'+ip,12)
   if(!accepted(b.agree))fail(400,'Accepte les conditions pour créer un compte.')
   if(!opaqueCode(b.code))fail(400,'Lien incorrect ou expiré.')
   const token=sha(b.code)
   const pending=this.first('SELECT * FROM pending_signup WHERE key=? AND until>?',token,t)
   if(!pending||this.first('SELECT 1 FROM accounts WHERE email=?',pending.email))fail(400,'Lien incorrect ou expiré. Recommence l’inscription.')
   if(JSON.parse(pending.accepted).terms!==sha(JSON.stringify(info)))fail(409,'Les conditions ont changé. Recommence l’inscription.')
   const uid=id(),salt=id(),backup=id(),hash=password(valid(b.password),salt)
   this.ctx.storage.transactionSync(()=>{
    this.run('INSERT INTO accounts(uid,email,salt,hash,backup,created,accepted) VALUES(?,?,?,?,?,?,?)',uid,pending.email,salt,hash,sha(backup),t,JSON.stringify({...JSON.parse(pending.accepted),on:t,verified:t}))
    this.setLanguage(uid,JSON.parse(pending.accepted).lang||lang)
    this.run('DELETE FROM pending_signup WHERE email=?',pending.email)
   })
   if(apiSync(e)){
    // Link a prior direct order only after proof of email ownership.
    try{await syncAccess(this,this.first('SELECT * FROM accounts WHERE uid=?',uid),{manual:true})}
    catch{this.set('billing-warning',{at:Date.now(),reason:'verification-deferred'})}
   }
   return this.issue(uid,{backup})
  }
  if(['signup','login','forgot','reset'].includes(op)){
   this.rate('auth'+ip,25)
   const address=parse(email,b.email)
   this.rate('email'+sha(address),12)
   const user=this.first('SELECT * FROM accounts WHERE email=?',address)
   if(op==='signup'){
    if(this.live&&!sales)fail(403,'Inscriptions fermées.')
    if(!accepted(b.agree))fail(400,'Accepte les conditions pour créer un compte.')
    if(this.live){
     this.rate('signup-mail:'+sha(address),3,HOUR)
     if(!user){
      this.run('DELETE FROM pending_signup WHERE until<=?',t)
      const token=id()
      this.run('INSERT OR REPLACE INTO pending_signup VALUES(?,?,?,?)',sha(token),address,t+900000,JSON.stringify({lang,on:t,version:3,trial:apiSync(e)?0:1,terms:sha(JSON.stringify(info))}))
      this.ctx.waitUntil(Promise.all([this.accountMail('verify',token,address,lang),this.schedule()]))
     }
     return J({verify:true})
    }
    if(user)fail(409,'Adresse déjà inscrite. Essaie de te connecter.')
    const salt=id(),backup=id(),uid=id()
    this.run('INSERT INTO accounts(uid,email,salt,hash,backup,created,accepted) VALUES(?,?,?,?,?,?,?)',uid,address,salt,password(valid(b.password),salt),sha(backup),t,JSON.stringify({lang,on:t,version:3,trial:apiSync(e)?0:1,terms:sha(JSON.stringify(info))}))
    this.setLanguage(uid,lang)
    return this.issue(uid,{backup})
   }
   if(op==='login'){
    const hash=password(valid(b.password),user?.salt||id())
    if(!user||!same(user.hash,hash))fail(401,'Adresse ou mot de passe incorrect.')
    return this.issue(user.uid)
   }
   if(op==='forgot'){
    if(!this.live||!mailOK(e))fail(409,'Utilise le code de secours remis à la création du compte.')
    this.rate('reset'+sha(address),3,HOUR)
    if(user){
     const key=id()
     this.run('UPDATE accounts SET reset=?,deadline=? WHERE uid=?',sha(key),t+900000,user.uid)
     this.ctx.waitUntil(Promise.all([this.accountMail('reset',key,address,supported(b.lang)?lang:this.language(user.uid)),this.schedule()]))
    }
    return J({ok:true})
   }
   const recovery=typeof b.code==='string'?b.code.trim():''
   if(!opaqueCode(recovery))fail(400,'Code incorrect, déjà utilisé ou expiré.')
   const key=sha(recovery)
   if(!user||!(same(user.backup,key)||(user.deadline>t&&same(user.reset,key))))fail(400,'Code incorrect, déjà utilisé ou expiré.')
   const salt=id(),backup=id()
   this.run('UPDATE accounts SET salt=?,hash=?,backup=?,reset=NULL,deadline=NULL WHERE uid=?',salt,password(valid(b.password),salt),sha(backup),user.uid)
   this.run('DELETE FROM sessions WHERE uid=?',user.uid)
   this.run('DELETE FROM devices WHERE uid=?',user.uid)
   if(this.live)this.ctx.waitUntil(this.mail(address,tr('Mot de passe modifié',lang),tr('Ton mot de passe COMEBACK a été modifié. Si tu n’es pas à l’origine du changement, contacte le support.',lang),sha(backup),lang))
   return this.issue(user.uid,{backup})
  }
  if(!a)fail(401,'Reconnecte-toi pour continuer.')
  if(op==='language'){
   this.rate('language:'+a.uid,30,60000)
   this.setLanguage(a.uid,b.lang)
   return J({ok:true})
  }
  if(op==='restore'){
   if(!this.live||!apiSync(e))fail(403,'Service indisponible.')
   this.rate('restore:'+a.uid,5,60000)
   const linked=await syncAccess(this,a,{manual:true})
   return J({linked})
  }
  if(op==='queue'){
   if(!this.live||a.active||!['join','leave','done'].includes(b.action))fail(400,'Action indisponible.')
   this.rate('queue'+a.uid,30)
   return J({capacity:this.capacity.queue(a.uid,b.action,t)})
  }
  if(op==='backup'||op==='delete'){
   this.rate('password'+a.uid,6)
   if(byWhop){
    const signedIn=this.first('SELECT until FROM sessions WHERE key=? AND uid=?',session,a.uid)
    if(op!=='delete'||!accepted(b.confirm)||!signedIn||signedIn.until<t+30*DAY-300000)fail(403,'Reconnecte-toi avec Whop pour confirmer la suppression.')
   }else if(!same(a.hash,password(valid(b.password),a.salt)))fail(401,'Mot de passe incorrect.')
   if(op==='backup'){const backup=id();this.run('UPDATE accounts SET backup=? WHERE uid=?',sha(backup),a.uid);return J({backup})}
   if(this.live&&a.active)fail(409,'Résilie d’abord ton abonnement actif pour éviter tout nouveau prélèvement.')
   if(this.live&&(this.capacity.hasHold(a.uid,t)||this.first('SELECT 1 FROM checkout_intents WHERE uid=? AND checkout_id IS NOT NULL AND created>COALESCE(?,0)',a.uid,a.paid)))fail(409,'Un lien de paiement a été créé. Contacte le support pour vérifier et fermer ce lien avant la suppression du compte.')
   this.ctx.storage.transactionSync(()=>{this.capacity.erase(a);for(const table of ['devices','sessions','accounts','tickets','checkout_intents','payment_proofs','whop_status','outbound_mail','preferences'])this.run('DELETE FROM '+table+' WHERE uid=?',a.uid)})
   return J({ok:true},{'Set-Cookie':byWhop?signOut():cookie('s','',0)})
  }
  if(op==='export'){this.rate('export:'+a.uid,6,60000);return J({availability:this.capacity.exported(a.uid),email:a.email,created:a.created,state:JSON.parse(a.state||'null'),requests:this.run('SELECT * FROM tickets WHERE uid=?',a.uid),purchaseConsents:this.run('SELECT consent,created FROM checkout_intents WHERE uid=?',a.uid)})}
  if(op==='ticket'){
   this.rate('tickets'+a.uid,8,HOUR)
   const kind=['Rétractation','Résiliation','Remboursement','Support'].find(x=>x===b.kind)
   if(!kind||!accepted(b.confirm))fail(400,'Demande incomplète.')
   const key=id(),msg=String(b.body||'').slice(0,1200)
   this.run('INSERT INTO tickets VALUES(?,?,?,?,?,?)',key,a.uid,kind,t,msg,this.live?'Reçue':'Test privé')
   const reference=a.email||a.mid||'COMEBACK'
   const receipt=lang==='en'?tr(kind,lang)+' — '+new Date(t).toISOString()+'\nReference '+key+'\nAccount '+reference+'\nSubscription '+(a.mid||'COMEBACK')+'\n'+msg:kind+' — '+new Date(t).toISOString()+'\nRéférence '+key+'\nCompte '+reference+'\nAbonnement '+(a.mid||'COMEBACK')+'\n'+msg
   // The ticket already exists in the owner inbox. A delivery failure must not
   // turn a valid notice into a failed request or imply a cancellation at Whop.
   if(!this.live)return J({receipt})
   const [acknowledged]=await Promise.all([
    a.email?this.mail(a.email,tr('Demande reçue · COMEBACK',lang),receipt,'customer-'+key,lang):false,
    this.mail(info.support,'Demande client · '+kind,receipt,'support-'+key)
   ])
   return J({receipt,acknowledged})
  }
  if(op==='checkout'){
   if(!sales||!accepted(b.agree)||a.active||inTrial(a,t))fail(403,'Paiement indisponible.')
   this.rate('checkout'+a.uid,3)
   if(apiSync(e)){
    if(a.mid)fail(409,'Vérifie ton abonnement existant sur Whop avant de continuer.')
    if(await syncAccess(this,a,{manual:true}))return J({linked:true})
   }
   const hold=this.capacity.reserve(a.uid,t)
   if(!hold.ok&&!hold.url)return J({capacity:hold.state})
   try{
    const offer=await whop(e,'variants/'+encodeURIComponent(e.WHOP_VARIANT))
    if(!verifyOffer(offer,e.WHOP_VARIANT,e.WHOP_ACCOUNT,e.WHOP_PRODUCT,trialDays(e))){
     this.capacity.soldOut()
     this.capacity.release(a.uid,hold.expires)
     return J({capacity:this.capacity.status(a.uid,Date.now())})
    }
    const budget=forCheckout(this,await readBudget(e),a.uid,Date.now())
    if(!budget.canIssue)fail(409,'Les nouvelles souscriptions sont suspendues. Aucun paiement lancé.')
    const current=this.first('SELECT active FROM accounts WHERE uid=?',a.uid)
    if(!current||current.active||!this.capacity.hasHold(a.uid,Date.now(),hold.expires))fail(409,'Actualise ton accès.')
    if(hold.url){if(!whopUrl(hold.url))fail(503,'Lien de paiement indisponible.');return J({url:hold.url})}
    // Do not generate a second usable checkout after the local 10-minute hold.
    // Existing provider links may outlive that hold. Reuse the same intent.
    const prior=this.first('SELECT * FROM checkout_intents WHERE uid=? AND checkout_id IS NOT NULL AND created>COALESCE(?,0) ORDER BY created DESC LIMIT 1',a.uid,a.paid)
    if(prior){
     if(!whopUrl(prior.url)||!this.capacity.remember(a.uid,prior.url,hold.expires,Date.now()))fail(409,'Lien déjà créé. Contacte le support si le paiement reste indisponible.')
     return J({url:prior.url})
    }
    this.run('INSERT OR IGNORE INTO checkout_intents(uid,hold,token,consent,created) VALUES(?,?,?,?,?)',a.uid,hold.expires,id(),JSON.stringify({on:t,terms:sha(JSON.stringify(info)),price:3.99,currency:'eur',period:30,initial:trialDays(e)===3?0:3.99,trialDays:trialDays(e),immediateAccess:true}),t)
    const intent=this.first('SELECT * FROM checkout_intents WHERE uid=? AND hold=?',a.uid,hold.expires)
    const checkout=await whop(e,'checkout_configurations',{account_id:e.WHOP_ACCOUNT,mode:'payment',variant_id:e.WHOP_VARIANT,metadata:{customer_id:a.uid,checkout_token:intent.token},redirect_url:e.APP_ORIGIN+'/#retour'},sha('checkout:'+a.uid+':'+hold.expires))
    verifyCheckout(checkout,e)
    if(!/^ch_\w+$/.test(checkout.id))fail(503,'Lien de paiement indisponible.')
    if(!whopUrl(checkout.purchase_url))fail(503,'Lien de paiement indisponible.')
    this.run('UPDATE checkout_intents SET checkout_id=?,url=? WHERE uid=? AND hold=?',checkout.id,checkout.purchase_url,a.uid,hold.expires)
    const active=this.first('SELECT active FROM accounts WHERE uid=?',a.uid)
    if(!active||active.active||!this.capacity.remember(a.uid,checkout.purchase_url,hold.expires,Date.now()))fail(409,'La réservation a changé. Actualise ton accès.')
    if(apiSync(e))await this.schedule()
    return J({url:checkout.purchase_url})
   }catch(error){this.capacity.release(a.uid,hold.expires);throw error}
  }
  if(this.live&&!inTrial(a,t)&&!(await this.access(a)))fail(403,'Abonnement requis.')
  if(op==='state'){
   this.rate('state:'+a.uid,60,60000)
   if(!validRevision(b.revision))fail(400,'Version de progression incorrecte.')
   const data=parse(model,b.state)
   const updated=this.first('UPDATE accounts SET state=?,revision=revision+1 WHERE uid=? AND revision=? RETURNING revision',JSON.stringify(data),a.uid,b.revision)
   if(!updated)fail(409,'Progression modifiée ailleurs. Actualise avant de continuer.')
   return J(updated)
  }
  if(op==='unsubscribe'){this.run('DELETE FROM devices WHERE uid=?',a.uid);return J({ok:true})}
  if(op==='push-test'||op==='subscribe'){
   const test=op==='push-test'
   this.rate((test?'push-test-v2:':'push-subscribe-v2:')+a.uid,test?10:4,60000)
   const sub=parse(subscription,b.sub)
   let settings
   if(!test&&b.times!==undefined){
    if(!a.state||!validRevision(b.revision)||a.revision!==b.revision)fail(409,'Ton planning a changé. Actualise avant de continuer.')
    const state=JSON.parse(a.state)
    const valid=parse(model,{...state,p:{...state.p,reminders:b.times,tz:b.tz}})
    if(!valid.p.reminders.some(Boolean))fail(400,'Choisis au moins un horaire valide.')
    settings=JSON.stringify(valid)
   }
   const bound=this.first('SELECT uid FROM devices WHERE endpoint=?',sub.endpoint)
   if(bound&&bound.uid!==a.uid)fail(409,'Cet appareil est lié à une autre session. Déconnecte l’autre compte.')
   let status=0,diagnostic=null
   try{status=await push(this.get('vapid'),sub,url.origin,tr(test?'Test réussi. Ta prochaine victoire commence maintenant.':'Tu es prêt. Tes rappels COMEBACK sont activés.',lang),test?'test-'+t:'activation-'+t)}catch(e){diagnostic={stage:e.stage||'UNKNOWN',reason:e.reason||'OTHER'}}
   if(!this.live)this.set('push-diagnostic',{at:new Date(t).toISOString(),status,...diagnostic})
   if(status<200||status>299){
    const expired=[404,410].includes(status)
    const message=expired?'L’abonnement push de cet appareil a expiré.':status===429?'Le service push demande une courte pause. Réessaie dans une minute.':status===0?'Envoi push impossible ('+(diagnostic?.stage||'UNKNOWN')+' / '+(diagnostic?.reason||'OTHER')+'). Réessaie.':'Le service push a refusé la notification (code '+status+').'
    return Response.json({error:message,code:expired?'PUSH_EXPIRED':'PUSH_FAILED',providerStatus:status},{status:expired?409:502})
   }
   if(test)return J({ok:true,acceptedAt:new Date().toISOString()})
   const current=this.first('SELECT uid FROM devices WHERE endpoint=?',sub.endpoint)
   if(current&&current.uid!==a.uid)fail(409,'Cet appareil est déjà lié à une autre session.')
   this.ctx.storage.transactionSync(()=>{
    // A logout, reset or newer edit can occur while awaiting the push service.
    if(!this.first('SELECT 1 FROM sessions WHERE key=? AND uid=? AND until>?',session,a.uid,Date.now()))fail(401,'Reconnecte-toi pour continuer.')
    if(settings&&!this.first('UPDATE accounts SET state=?,revision=revision+1 WHERE uid=? AND revision=? RETURNING uid',settings,a.uid,b.revision))fail(409,'Ton planning a changé. Actualise avant de continuer.')
    if(supported(b.lang))this.setLanguage(a.uid,b.lang)
    this.run('INSERT OR REPLACE INTO devices VALUES(?,?,?,?,?)',a.uid,sub.endpoint,JSON.stringify(sub),url.origin,'Test transmis')
   })
   await this.schedule()
   return J({ok:true})
  }
  fail(404,'Action introuvable.')
 }
 async mail(to,subject,text,key,lang){
  const ok=await sendMail(this.env,to,subject,text,key,lang)
  if(!ok)this.set('mail-warning',{at:Date.now()})
  return ok
 }
 async accountMail(kind,token,address,lang){
  const [subject,text]=accountLetter(this.env,kind,token,lang)
  if(await this.mail(address,subject,text,undefined,lang))return
  // Only invalidate the failed request. A newer email may already be on its way.
  if(kind==='verify')this.run('DELETE FROM pending_signup WHERE key=?',sha(token))
  else this.run('UPDATE accounts SET reset=NULL,deadline=NULL WHERE email=? AND reset=?',address,sha(token))
 }
 async deliver(){
  const time=Date.now()
  const pending=this.run('SELECT m.*,a.email FROM outbound_mail m JOIN accounts a USING(uid) WHERE m.attempts<6 AND m.next>=0 AND m.next<=? AND m.created>? ORDER BY m.created LIMIT 5',time,time-23*HOUR)
  for(const item of pending){
   const lang=this.language(item.uid)
   const msg=messageFor(item.kind,this.env.APP_ORIGIN,lang)
   if(!msg||!this.first('UPDATE outbound_mail SET attempts=attempts+1,next=? WHERE k=? AND attempts=? AND next>=0 AND next<=? RETURNING k',time+300000*(1<<item.attempts),item.k,item.attempts,time))continue
   if(await this.mail(item.email,msg[0],msg[1],item.k,lang))this.run('UPDATE outbound_mail SET next=-1 WHERE k=?',item.k)
  }
 }
 async schedule(){
  if(this.members){
   const oldest=this.first("SELECT min(created) AS at FROM tickets WHERE uid='notice'")?.at
   if(oldest){
    const cleanup=Math.max(Date.now()+300000,oldest+365*DAY+1000)
    const previous=await this.ctx.storage.getAlarm()
    if(!previous||previous>cleanup)await this.ctx.storage.setAlarm(cleanup)
   }
  }
  if(this.members){
   const nextConsent=this.first('SELECT min(created) AS at FROM offer_consent')?.at
   if(nextConsent){
    const next=nextConsent+DAY+1000,previous=await this.ctx.storage.getAlarm()
    if(!previous||previous>next)await this.ctx.storage.setAlarm(next)
   }
  }
  if((this.members&&this.first('SELECT 1 FROM auth_flow LIMIT 1'))||this.first('SELECT 1 FROM devices LIMIT 1')||this.first('SELECT 1 FROM pending_signup LIMIT 1')||this.first('SELECT 1 FROM accounts WHERE deadline IS NOT NULL LIMIT 1')||this.live&&apiSync(this.env)&&(
    this.first('SELECT 1 FROM accounts WHERE active=1 LIMIT 1')||
    this.first('SELECT 1 FROM checkout_intents t JOIN accounts a USING(uid) WHERE a.mid IS NULL AND t.checkout_id IS NOT NULL AND t.created>? LIMIT 1',Date.now()-DAY)||
    this.first('SELECT 1 FROM outbound_mail WHERE attempts<6 AND next>=0 LIMIT 1'))){
   const next=Math.floor(Date.now()/300000)*300000+300000
   const scheduled=await this.ctx.storage.getAlarm()
   if(!scheduled||scheduled>next)await this.ctx.storage.setAlarm(next)
  }
 }
 async alarm(){
  const t=Date.now()
  if(this.members){
   this.run('DELETE FROM auth_flow WHERE deadline<=?',t)
   this.run('DELETE FROM offer_consent WHERE created<=?',t-DAY)
   this.run("DELETE FROM tickets WHERE uid='notice' AND created<=?",t-365*DAY)
  }
  await this.schedule()
  this.run('DELETE FROM sent WHERE created<?',t-3*DAY)
  this.run('DELETE FROM sessions WHERE until<=?',t)
  this.run('DELETE FROM events WHERE created<?',t-90*DAY)
  this.run('DELETE FROM pending_signup WHERE until<=?',t)
  this.run('UPDATE accounts SET reset=NULL,deadline=NULL WHERE deadline<=?',t)
  if(this.live&&apiSync(this.env)){
   this.run('UPDATE outbound_mail SET next=-1 WHERE created<? AND next>=0',t-23*HOUR)
   const list=this.run(`SELECT a.* FROM accounts a LEFT JOIN whop_status w USING(uid)
    WHERE (a.active=1 AND (w.checked IS NULL OR w.checked<? OR w.until<=?)) OR
    (a.mid IS NULL AND EXISTS (SELECT 1 FROM checkout_intents c WHERE c.uid=a.uid AND c.checkout_id IS NOT NULL AND c.created>?))
    ORDER BY COALESCE(w.checked,0) LIMIT 5`,t-15*60000,t,t-DAY)
   for(const a of list)try{await syncAccess(this,a,{force:true})}catch{this.set('billing-warning',{at:t,reason:'sync-deferred'})}
   await this.deliver()
  }
  const devices=this.run('SELECT d.*,a.state,a.active,a.created,a.accepted,a.paid,a.mid,a.wid FROM devices d JOIN accounts a USING(uid) WHERE a.state IS NOT NULL')
  for(const a of devices){
   if(this.live&&!a.active&&!inTrial(a,t))continue
   const s=JSON.parse(a.state),reminders=readyReminders(s,new Date(t),this.language(a.uid))
   if(!reminders.length)continue
   if(this.live&&!inTrial(a,t)){try{if(!await this.access(a))continue}catch{continue}}
   for(const {body,tag} of reminders){
    const k=sha(a.uid+tag)
    if(!this.first('INSERT OR IGNORE INTO sent VALUES(?,?) RETURNING k',k,t))continue
    let response=0
    try{response=await push(this.get('vapid'),JSON.parse(a.sub),a.origin,body,tag)}catch{}
    if([410,404].includes(response))this.run('DELETE FROM devices WHERE endpoint=?',a.endpoint)
    else this.run('UPDATE devices SET result=? WHERE endpoint=?',(response>=200&&response<300?'Transmis':'Erreur '+response)+' · '+new Date().toISOString(),a.endpoint)
   }
  }
 }
 async access(a){
  if(this.live&&apiSync(this.env))return syncAccess(this,a)
  if(!a.active||!a.wid||!a.mid)return false
  const m=await whop(this.env,'memberships/'+encodeURIComponent(a.mid))
  return memberOK(m,this.env)&&m.id===a.mid&&m.user_id===a.wid&&m.metadata?.customer_id===a.uid&&m.status==='active'
 }
 async reconcile(a){
  const proof=this.first("SELECT * FROM payment_proofs WHERE uid=? AND mid<>COALESCE(?,'') ORDER BY paid_at DESC LIMIT 1",a.uid,a.mid)
  if(!proof)return
  const member=await whop(this.env,'memberships/'+encodeURIComponent(proof.mid))
  if(memberOK(member,this.env)&&member.id===proof.mid&&member.user_id===proof.wid&&member.metadata?.customer_id===a.uid&&member.status==='active')this.applyMember(a.uid,member,null)
 }
 applyMember(uid,member,eventKey){
  const active=member.status==='active'
  const firstActive=this.ctx.storage.transactionSync(()=>{
   if(eventKey&&this.first('SELECT 1 FROM events WHERE k=?',eventKey))return false
   const a=this.first('SELECT * FROM accounts WHERE uid=?',uid)
   if(!a||a.wid&&a.wid!==member.user_id||!active&&a.mid!==member.id)return false
   // An exact paid receipt is needed for a new subscription. Pre-existing paid
   // accounts keep working on the same membership; no new place is consumed.
   const proof=this.first('SELECT * FROM payment_proofs WHERE uid=? AND mid=? AND wid=?',uid,member.id,member.user_id)
   if(active&&!proof&&!(a.paid!=null&&a.mid===member.id))return false
   if(active&&a.active&&a.mid&&a.mid!==member.id){this.set('billing-warning',{at:Date.now(),reason:'duplicate-membership'});return false}
   if(active)this.capacity.activated(uid)
   this.run('UPDATE accounts SET wid=?,mid=?,active=?,manage=?,paid=COALESCE(paid,?) WHERE uid=?',member.user_id,member.id,active?1:0,whopUrl(member.manage_url)?member.manage_url:null,active?(proof?.paid_at||Date.now()):null,uid)
   if(eventKey)this.run('INSERT INTO events VALUES(?,?)',eventKey,Date.now())
   return active&&a.paid==null?a.email:false
  })
  if(firstActive&&this.env.WELCOME_VIA_WHOP!=='on')this.ctx.waitUntil(sendMail(this.env,firstActive,tr('Bienvenue dans COMEBACK',this.language(uid)),(this.language(uid)==='en'?welcomeEnglish:welcome)+'\n'+this.env.APP_ORIGIN,undefined,this.language(uid)))
 }
 async event(req){
  const e=this.env
  let event
  const raw=await boundedText(req,800000)
  try{event=unwrapWebhook(raw,{headers:Object.fromEntries(req.headers),key:e.WHOP_WEBHOOK_SECRET})}catch{fail(401,'Signature invalide.')}
  const eventKey=req.headers.get('webhook-id')
  if(!eventKey||eventKey.length>200||!event||typeof event!=='object')fail(400,'Identifiant d’événement invalide.')
  if(this.first('SELECT 1 FROM events WHERE k=?',eventKey))return J({ok:true})
  if(apiSync(e)){
   // Notifications only trigger a fresh API read, never confer rights themselves.
   const m=event.data
   const mid=event.type?.startsWith('membership.')?m?.id:m?.membership_id
   const uid=m?.metadata?.customer_id
   if(/^mem_\w+$/.test(mid||'')){
    const row=this.first('SELECT * FROM accounts WHERE mid=?',mid)||
     (typeof uid==='string'&&this.first('SELECT * FROM accounts WHERE uid=?',uid))
    if(row)await syncAccess(this,row,{force:true})
   }
   this.run('INSERT OR IGNORE INTO events VALUES(?,?)',eventKey,Date.now())
   return J({ok:true})
  }
  if(event.type==='payment.succeeded'){
   const candidate=event.data
   if(!/^pay_\w+$/.test(candidate?.id||'')||candidate.account_id!==e.WHOP_ACCOUNT||candidate.product_id!==e.WHOP_PRODUCT||candidate.variant_id!==e.WHOP_VARIANT)return J({ok:true})
   // Renewal success on an already linked subscription does not create a new paid place.
   if(candidate.billing_reason==='subscription_cycle')return J({ok:true})
   const p=await whop(e,'payments/'+encodeURIComponent(candidate.id))
   const intent=this.first('SELECT * FROM checkout_intents WHERE checkout_id=?',p.checkout_configuration_id||'')
   if(p.id!==candidate.id||!paymentOK(p,e,intent)){
    this.set('billing-warning',{at:Date.now(),reason:'payment-not-matched'});return J({ok:true})
   }
   if(!this.first('SELECT 1 FROM accounts WHERE uid=?',intent.uid)){this.set('billing-warning',{at:Date.now(),reason:'account-not-matched'});return J({ok:true})}
   this.run('INSERT OR IGNORE INTO payment_proofs VALUES(?,?,?,?,?)',intent.uid,p.membership_id,p.user.id,p.id,Date.parse(p.paid_at))
   const member=await whop(e,'memberships/'+encodeURIComponent(p.membership_id))
   if(!memberOK(member,e)||member.id!==p.membership_id||member.user_id!==p.user.id||member.metadata?.customer_id!==intent.uid)fail(403,'Adhésion invalide.')
   // If payment arrives first, the proof is kept; a later membership event or
   // account refresh finishes activation after the provider reports active.
   this.applyMember(intent.uid,member,eventKey)
   return J({ok:true})
  }
  if(!['membership.activated','membership.deactivated'].includes(event.type))return J({ok:true})
  const m=event.data
  if(!memberOK(m,e))return J({ok:true})
  const uid=m.metadata?.customer_id
  if(typeof uid!=='string')return J({ok:true})
  const member=await whop(e,'memberships/'+encodeURIComponent(m.id))
  if(!memberOK(member,e)||member.id!==m.id||member.user_id!==m.user_id||member.metadata?.customer_id!==uid)fail(403,'Adhésion invalide.')
  this.applyMember(uid,member,eventKey)
  return J({ok:true})
 }
}
