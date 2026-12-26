import {capacity,verifyOffer} from './capacity.js'
import {DurableObject} from 'cloudflare:workers'
import {unwrapWebhook} from '@whop/sdk/helpers'
import {id,sha,same,password,fail,model,email,code,subscription,legalSchema,legalReady,canSell,mailOK,whop,whopUrl,memberOK,gatePage,inTrial,trialUntil} from './common.js'
import {keys,push,probePush,readyReminders,sendMail,welcome} from './notify.js'
const HOUR=3600000,DAY=24*HOUR
const J=(obj,h={})=>Response.json(obj,{headers:h})
const cookie=(name,v,seconds=30*86400)=>'__Host-cb'+name+'='+v+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+seconds
const read=(req,name)=>sha(req.headers.get('Cookie')?.split('; ').find(x=>x.startsWith('__Host-cb'+name+'='))?.split('=')[1]||'none')
const parse=(schema,value)=>{const a=schema.safeParse(value);if(!a.success)fail(400,'Certaines informations sont invalides. Vérifie les champs et réessaie.');return a.data}
const valid=pass=>{if(!code.safeParse(pass).success)fail(400,'Choisis un mot de passe de 10 à 128 caractères.');return pass}
const harden=r=>{
 const res=new Response(r.body,r)
 for(const [k,v] of Object.entries({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'self'; base-uri 'none'; script-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; connect-src 'self'",'Permissions-Policy':'geolocation=(), microphone=(), camera=()'}))res.headers.set(k,v)
 return res
}
export default {async fetch(req,e){
 const url=new URL(req.url)
 try{
  if(!['GET','HEAD','POST'].includes(req.method))return harden(new Response(null,{status:405}))
  if(req.method==='POST'&&url.pathname!=='/api/whop'&&req.headers.get('Origin')!==url.origin)return harden(new Response(null,{status:403}))
  if(+req.headers.get('Content-Length')>800000)return harden(new Response(null,{status:413}))
  // Notification image fetches can be anonymous in the background. Only these
  // generated brand images are exempt; app, manifest, accounts and APIs stay locked.
  if((req.method==='GET'||req.method==='HEAD')&&['/badge-v3.png','/icon-v3-192.png','/icon-v3-512.png','/maskable-v3-512.png'].includes(url.pathname)){
   url.pathname=url.pathname.replace('-v3','-v4')
   return harden(await e.ASSETS.fetch(new Request(url,req)))
  }
  if((req.method==='GET'||req.method==='HEAD')&&['/badge-v4.png','/icon-v4-192.png','/icon-v4-512.png','/maskable-v4-512.png'].includes(url.pathname))return harden(await e.ASSETS.fetch(req))
  const result=await e.CORE.getByName(e.MODE==='production'?'live':'private').fetch(req)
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
  CREATE TABLE IF NOT EXISTS events (k TEXT PRIMARY KEY, created INTEGER);`)
  this.get=k=>JSON.parse(this.first('SELECT v FROM settings WHERE k=?',k)?.v||'null')
  this.set=(k,v)=>this.run('INSERT OR REPLACE INTO settings VALUES(?,?)',k,JSON.stringify(v))
  this.capacity=capacity(this)
  this.live=env.MODE==='production'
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
 async route(req){
  const url=new URL(req.url),path=url.pathname,post=req.method==='POST',t=Date.now(),e=this.env
  const ip=sha(req.headers.get('CF-Connecting-IP')||'local').slice(0,24)
  const gate=read(req,'g'),session=read(req,'s')
  const owner=!!this.first("SELECT 1 FROM sessions WHERE key=? AND uid=? AND until>?",gate,'owner:'+e.PRIVATE_DIGEST,t)
  if(path==='/unlock'&&post){
   this.rate('gate'+ip,24)
   const f=await req.formData()
   if(!e.PRIVATE_DIGEST||!same(sha(String(f.get('key')).trim()),e.PRIVATE_DIGEST))return gatePage(true)
   const key=id()
   this.run('DELETE FROM sessions WHERE until<=? OR key=?',t,gate)
   this.run('INSERT INTO sessions VALUES(?,?,?)',sha(key),'owner:'+e.PRIVATE_DIGEST,t+30*DAY)
   return new Response(null,{status:303,headers:{Location:'/','Set-Cookie':cookie('g',key)}})
  }
  if(!owner&&!this.live)return path==='/'?gatePage():Response.json({error:'Accès privé requis.'},{status:401})
  if(this.live&&url.origin!==e.APP_ORIGIN)fail(403,'Adresse non reconnue.')
  if(path==='/owner'&&!owner)return gatePage()
  if(path==='/lock'&&post){
   this.run('DELETE FROM sessions WHERE key IN (?,?)',gate,session)
   return new Response(null,{status:303,headers:{Location:'/','Set-Cookie':cookie('g','',0)}})
  }
  if(!path.startsWith('/api/'))return new Response(null,{status:204,headers:{'x-cb-asset':'1'}})
  const op=path.slice(5)
  if(op==='whop'&&post&&this.live&&e.WHOP_WEBHOOK_SECRET)return this.event(req)
  const info=this.get('legal')||{},sales=canSell(e,info)
  let a=this.first('SELECT accounts.* FROM accounts JOIN sessions USING(uid) WHERE sessions.key=? AND sessions.until>?',session,t)
  const admin=owner&&!this.live
  if(op==='me'&&!post){
    const access=a&&(!this.live||inTrial(a,t)||await this.access(a))
    return J({info,admin,capacity:this.capacity.status(a?.uid,t),private:!this.live,sales,mail:this.live&&mailOK(e),pub:this.get('vapid').pub,profile:a?{trialUntil:this.live?trialUntil(a):0,serverNow:t,email:a.email,uid:a.uid,revision:a.revision,state:access?JSON.parse(a.state||'null'):null,access,paid:a.paid,manage:a.manage,device:!!this.first('SELECT uid FROM devices WHERE uid=?',a.uid),tickets:this.run('SELECT key,kind,created,status FROM tickets WHERE uid=? ORDER BY created DESC',a.uid)}:null})
  }
  if(op==='admin-stock'&&admin&&!post){
   this.rate('admin-stock:'+ip,6,60000)
   if(!e.WHOP_PRODUCTS_API_KEY)fail(503,'La clé de lecture Whop est absente.')
   const offer=await whop(e,'variants/'+encodeURIComponent(e.WHOP_VARIANT))
   const available=verifyOffer(offer,e.WHOP_VARIANT)
   return J({available,limit:this.capacity.status(null,t).limit,hidden:offer.visibility==='hidden'})
  }
  if(op==='push-diagnostic'&&admin&&!post){
   this.rate('push-diagnostic:'+ip,6,60000)
   return J({probe:await probePush(this.get('vapid'),url.origin),latest:this.get('push-diagnostic')})
  }
  if(op==='admin'&&admin&&!post)return J({info,legal:legalReady(info),mail:mailOK(e),checkout:!!e.WHOP_CHECKOUT_API_KEY,products:!!e.WHOP_PRODUCTS_API_KEY,hook:!!e.WHOP_WEBHOOK_SECRET,devices:this.run('SELECT result FROM devices'),users:this.first('SELECT COUNT(*) AS n FROM accounts').n,tickets:this.run('SELECT * FROM tickets ORDER BY created DESC LIMIT 100'),welcome})
  if(!post)fail(405,'Action invalide.')
  if(!req.headers.get('Content-Type')?.startsWith('application/json'))fail(415,'Format invalide.')
  const body=await req.text()
  if(body.length>800000)fail(413,'Espace de suivi plein. Exporte tes données avant de continuer.')
  let b
  try{b=JSON.parse(body)}catch{fail(400,'Requête incorrecte.')}
  if(!b||typeof b!=='object')fail(400,'Requête incorrecte.')
  if(op==='admin'&&admin){this.set('legal',parse(legalSchema,b.info));return J({ok:true})}
  if(op==='ticket-close'&&admin){this.run("UPDATE tickets SET status='Traité' WHERE key=?",b.key);return J({ok:true})}
  if(op==='logout'){
   this.run('DELETE FROM sessions WHERE key=?',session)
   if(a)this.run('DELETE FROM devices WHERE uid=?',a.uid)
   return J({ok:true},{'Set-Cookie':cookie('s','',0)})
  }
  if(['signup','login','forgot','reset'].includes(op)){
   this.rate('auth'+ip,25)
   const address=parse(email,b.email)
   this.rate('email'+sha(address),12)
   const user=this.first('SELECT * FROM accounts WHERE email=?',address)
   if(op==='signup'){
    if(this.live&&!sales)fail(403,'Inscriptions fermées.')
    if(user)fail(409,'Adresse déjà inscrite. Essaie de te connecter.')
    if(!b.agree)fail(400,'Accepte les conditions pour créer un compte.')
    const salt=id(),backup=id(),uid=id()
    this.run('INSERT INTO accounts(uid,email,salt,hash,backup,created,accepted) VALUES(?,?,?,?,?,?,?)',uid,address,salt,password(valid(b.password),salt),sha(backup),t,JSON.stringify({on:t,version:2,trial:1,terms:sha(JSON.stringify(info))}))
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
     this.ctx.waitUntil(sendMail(e,address,'Réinitialise ton mot de passe COMEBACK','Ouvre ce lien dans les 15 minutes pour choisir un nouveau mot de passe.\n'+e.APP_ORIGIN+'/#reset='+key+'\nSi tu n’as rien demandé, ignore ce message.'))
    }
    return J({ok:true})
   }
   const key=sha(String(b.code||'').trim())
   if(!user||!(same(user.backup,key)||(user.deadline>t&&same(user.reset,key))))fail(400,'Code incorrect, déjà utilisé ou expiré.')
   const salt=id(),backup=id()
   this.run('UPDATE accounts SET salt=?,hash=?,backup=?,reset=NULL,deadline=NULL WHERE uid=?',salt,password(valid(b.password),salt),sha(backup),user.uid)
   this.run('DELETE FROM sessions WHERE uid=?',user.uid)
   this.run('DELETE FROM devices WHERE uid=?',user.uid)
   if(this.live)this.ctx.waitUntil(sendMail(e,address,'Mot de passe modifié','Ton mot de passe COMEBACK a été modifié. Si tu n’es pas à l’origine du changement, contacte le support.'))
   return this.issue(user.uid,{backup})
  }
  if(!a)fail(401,'Reconnecte-toi pour continuer.')
  if(op==='queue'){
   if(!this.live||a.active||!['join','leave','done'].includes(b.action))fail(400,'Action indisponible.')
   this.rate('queue'+a.uid,30)
   return J({capacity:this.capacity.queue(a.uid,b.action,t)})
  }
  if(op==='backup'||op==='delete'){
   this.rate('password'+a.uid,6)
   if(!same(a.hash,password(valid(b.password),a.salt)))fail(401,'Mot de passe incorrect.')
   if(op==='backup'){const backup=id();this.run('UPDATE accounts SET backup=? WHERE uid=?',sha(backup),a.uid);return J({backup})}
   if(this.live&&a.active)fail(409,'Résilie d’abord ton abonnement actif pour éviter tout nouveau prélèvement.')
   if(this.live&&this.capacity.hasHold(a.uid,t))fail(409,'Un paiement est en attente. Attends la fin du délai de 10 minutes et vérifie ton compte Whop avant de supprimer ton compte.')
   this.ctx.storage.transactionSync(()=>{this.capacity.erase(a);for(const table of ['devices','sessions','accounts','tickets'])this.run('DELETE FROM '+table+' WHERE uid=?',a.uid)})
   return J({ok:true},{'Set-Cookie':cookie('s','',0)})
  }
  if(op==='export')return J({availability:this.capacity.exported(a.uid),email:a.email,created:a.created,state:JSON.parse(a.state||'null'),requests:this.run('SELECT * FROM tickets WHERE uid=?',a.uid)})
  if(op==='ticket'){
   this.rate('tickets'+a.uid,8,HOUR)
   const kind=['Rétractation','Résiliation','Remboursement','Support'].find(x=>x===b.kind)
   if(!kind||!b.confirm)fail(400,'Demande incomplète.')
   const key=id(),msg=String(b.body||'').slice(0,1200)
   this.run('INSERT INTO tickets VALUES(?,?,?,?,?,?)',key,a.uid,kind,t,msg,this.live?'Reçue':'Test privé')
   const receipt=kind+' — '+new Date(t).toISOString()+'\nRéférence '+key+'\nCompte '+a.email+'\nAbonnement '+(a.mid||'COMEBACK')+'\n'+msg
   if(this.live){this.ctx.waitUntil(Promise.all([sendMail(e,a.email,'Demande reçue · COMEBACK',receipt),sendMail(e,info.support,'Demande client · '+kind,receipt)]))}
   return J({receipt})
  }
  if(op==='checkout'){
   if(!sales||!b.agree||a.active||inTrial(a,t))fail(403,'Paiement indisponible.')
   this.rate('checkout'+a.uid,3)
   const hold=this.capacity.reserve(a.uid,t)
   if(hold.url)return J({url:hold.url})
   if(!hold.ok)return J({capacity:hold.state})
   try{
    const offer=await whop(e,'variants/'+encodeURIComponent(e.WHOP_VARIANT))
    if(!verifyOffer(offer,e.WHOP_VARIANT)){
     this.capacity.soldOut()
     this.capacity.release(a.uid)
     return J({capacity:this.capacity.status(a.uid,Date.now())})
    }
    const current=this.first('SELECT active FROM accounts WHERE uid=?',a.uid)
    if(!current||current.active||!this.capacity.hasHold(a.uid,Date.now()))fail(409,'Actualise ton accès.')
    const checkout=await whop(e,'checkout_configurations',{variant_id:e.WHOP_VARIANT,metadata:{customer_id:a.uid},redirect_url:e.APP_ORIGIN+'/#retour'})
    if(!whopUrl(checkout.purchase_url))fail(503,'Lien de paiement indisponible.')
    this.capacity.remember(a.uid,checkout.purchase_url)
    return J({url:checkout.purchase_url})
   }catch(error){this.capacity.release(a.uid);throw error}
  }
  if(this.live&&!inTrial(a,t)&&!(await this.access(a)))fail(403,'Abonnement requis.')
  if(op==='state'){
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
   let status=0,diagnostic=null
   try{status=await push(this.get('vapid'),sub,url.origin,test?'Test réussi. Ta prochaine victoire commence maintenant.':'Tu es prêt. Tes rappels COMEBACK sont activés.',test?'test-'+t:'activation-'+t)}catch(e){diagnostic={stage:e.stage||'UNKNOWN',reason:e.reason||'OTHER'}}
   if(!this.live)this.set('push-diagnostic',{at:new Date(t).toISOString(),status,...diagnostic})
   if(status<200||status>299){
    const expired=[404,410].includes(status)
    const message=expired?'L’abonnement push de cet appareil a expiré.':status===429?'Le service push demande une courte pause. Réessaie dans une minute.':status===0?'Envoi push impossible ('+(diagnostic?.stage||'UNKNOWN')+' / '+(diagnostic?.reason||'OTHER')+'). Réessaie.':'Le service push a refusé la notification (code '+status+').'
    return Response.json({error:message,code:expired?'PUSH_EXPIRED':'PUSH_FAILED',providerStatus:status},{status:expired?409:502})
   }
   if(test)return J({ok:true,acceptedAt:new Date().toISOString()})
   this.run('INSERT OR REPLACE INTO devices VALUES(?,?,?,?,?)',a.uid,sub.endpoint,JSON.stringify(sub),url.origin,'Test transmis')
   await this.schedule()
   return J({ok:true})
  }
  fail(404,'Action introuvable.')
 }
 async schedule(){
  if(this.first('SELECT 1 FROM devices LIMIT 1')){
   await this.ctx.storage.setAlarm(Math.floor(Date.now()/300000)*300000+300000)
  }
 }
 async alarm(){
  await this.schedule()
  const t=Date.now()
  this.run('DELETE FROM sent WHERE created<?',t-3*DAY)
  this.run('DELETE FROM sessions WHERE until<=?',t)
  this.run('DELETE FROM events WHERE created<?',t-90*DAY)
  const devices=this.run('SELECT d.*,a.state,a.active,a.created,a.accepted,a.paid,a.mid FROM devices d JOIN accounts a USING(uid) WHERE a.state IS NOT NULL')
  for(const a of devices){
   if(this.live&&!a.active&&!inTrial(a,t))continue
   const s=JSON.parse(a.state)
   for(const {body,tag} of readyReminders(s,new Date(t))){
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
  if(!a.active||!a.wid)return false
  const resp=await whop(this.env,'users/'+encodeURIComponent(a.wid)+'/access/'+this.env.WHOP_PRODUCT)
  return resp.has_access===true
 }
 async event(req){
  const e=this.env
  let event
  try{event=unwrapWebhook(await req.text(),{headers:Object.fromEntries(req.headers),key:e.WHOP_WEBHOOK_SECRET})}catch{fail(401,'Signature invalide.')}
  const eventKey=req.headers.get('webhook-id')
  if(!eventKey||this.first('SELECT 1 FROM events WHERE k=?',eventKey))return J({ok:true})
  if(!['membership.activated','membership.deactivated'].includes(event.type))return J({ok:true})
  const m=event.data
  if(!memberOK(m,e))return J({ok:true})
  const uid=m.metadata?.customer_id
  if(typeof uid!=='string')return J({ok:true})
  const member=await whop(e,'memberships/'+encodeURIComponent(m.id))
  if(!memberOK(member,e)||member.user_id!==m.user_id||member.metadata?.customer_id!==uid)fail(403,'Adhésion invalide.')
  const a=this.first('SELECT * FROM accounts WHERE uid=?',uid)
  if(!a||a.wid&&a.wid!==member.user_id)return J({ok:true})
  const active=member.status==='active'
  if(!active&&a.mid!==m.id)return J({ok:true})
  // Stock is checked before checkout. Never strand a verified paying customer.
  this.ctx.storage.transactionSync(()=>{
   if(active)this.capacity.activated(uid)
   this.run('UPDATE accounts SET wid=?,mid=?,active=?,manage=?,paid=COALESCE(paid,?) WHERE uid=?',m.user_id,m.id,active?1:0,whopUrl(member.manage_url)?member.manage_url:null,active?Date.now():null,uid)
   this.run('INSERT INTO events VALUES(?,?)',eventKey,Date.now())
  })
  if(active&&!a.paid&&e.WELCOME_VIA_WHOP!=='on')this.ctx.waitUntil(sendMail(e,a.email,'Bienvenue dans COMEBACK',welcome+'\n'+e.APP_ORIGIN))
  return J({ok:true})
 }
}
