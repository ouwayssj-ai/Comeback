import test,{before,after} from 'node:test'
import {generateKeyPair,SignJWT,exportJWK} from 'jose'
const testKey=await generateKeyPair('ES256')
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {build} from 'esbuild'
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {Webhook} from 'standardwebhooks'
import {boundedText,accepted,validRevision} from '../server/security.js'
import {verifyOffer,verifyCheckout,capacity,HOLD_MS} from '../server/capacity.js'
import {paymentOK} from '../server/billing.js'
import {day,newProfile,fresh} from '../src/plan.js'
import {fields} from '../server/common.js'
import {DatabaseSync} from 'node:sqlite'
const digest=k=>createHash('sha256').update(k).digest('hex')
const origin='https://comeback.test',secret='fake-test-signing-secret-not-a-real-key'
const fakeOwner='owner-local-test-only',fakeTester='tester-local-test-only'
const env={APP_ORIGIN:origin,WHOP_ACCOUNT:'biz_test',WHOP_PRODUCT:'prod_test',WHOP_VARIANT:'plan_test'}
const money=amount=>({currency:'eur',amount,decimals:2,display_decimals:2})
const offer={id:env.WHOP_VARIANT,account:{id:env.WHOP_ACCOUNT},product:{id:env.WHOP_PRODUCT},billing_type:'renewal',billing_period:30,currency:'eur',renewal_price:3.99,initial_price:0,trial_period_days:null,initial_price_due:money('3.99'),tax_type:'inclusive',split_pay_required_payments:null,allow_multiple_quantity:false,unlimited_stock:false,stock:25,release_method:'buy_now',visibility:'hidden'}
const checkout={id:'ch_test1',account_id:env.WHOP_ACCOUNT,mode:'payment',variant:offer,redirect_url:origin+'/#retour',purchase_url:'https://whop.com/checkout/test-placeholder'}
const fakePass='a-long-local-test-password'
let dir
before(async()=>{dir=await mkdtemp(join(tmpdir(),'comeback-security-'));await build({entryPoints:['server/worker.js'],outfile:join(dir,'worker.mjs'),bundle:true,format:'esm',platform:'node',external:['cloudflare:workers'],target:'es2022'})})
after(async()=>{if(dir)await rm(dir,{recursive:true,force:true})})
const respond=v=>Response.json(v)
const ready=async (f)=>{for(let i=0;i<100;i++){if(f())return;await new Promise(r=>setTimeout(r,25))}assert.fail('service simulé sans réponse')}
const make=(mode='private',publicOrigin='',overrides={})=>{
 const network={mail:[],calls:[],offer:{...offer},checkoutBody:null,payment:null,member:null}
 const outbound=async req=>{
  const u=new URL(req.url);network.calls.push([req.method,u.hostname,u.pathname])
  if(u.hostname==='api.resend.com'&&u.pathname==='/emails'){
   assert.match(req.headers.get('Idempotency-Key'),/^cb-[0-9a-f]{64}$/)
   assert.equal(req.headers.get('Authorization'),'Bearer test-mail')
   network.mail.push(await req.json())
   return network.reject?new Response(null,{status:429}):respond({id:'simulated'})
  }
  if(u.hostname==='api.brevo.com'&&u.pathname==='/v3/smtp/email'){network.mail.push(await req.json());return respond({messageId:"fake-accepted"})}
  if(u.hostname==='fcm.googleapis.com'&&u.pathname==='/fcm/send/test-only'){
   assert(req.headers.get('authorization')?.startsWith('vapid '))
   assert.equal(req.headers.get('content-encoding'),'aes128gcm')
   assert((await req.arrayBuffer()).byteLength>100)
   return new Response(null,{status:network.pushCode||201})
  }
  if(u.hostname==='api.whop.com'){
   if(u.pathname==='/oauth/token'){
    const body=await req.json()
    assert.equal(body.client_id,'app_local')
    assert.equal(body.redirect_uri,origin+'/auth/whop/callback')
    assert.equal(createHash('sha256').update(body.code_verifier).digest('base64url'),network.challenge)
    const now=Math.floor(Date.now()/1000)
    const jwt=await new SignJWT({iat:now,exp:now+120,nonce:network.nonce,aud:'app_local',iss:u.origin,sub:'user_1',...network.claim})
     .setProtectedHeader({alg:'ES256',kid:'local'}).sign(testKey.privateKey)
    return respond({id_token:jwt})
   }
   if(u.pathname==='/.well-known/jwks.json')return respond({keys:[{...await exportJWK(testKey.publicKey),alg:'ES256',kid:'local'}]})
   if(['/api/v1/memberships','/api/v1/members','/api/v1/payments'].includes(u.pathname)){
    assert.equal(req.method,'GET');assert.equal(u.searchParams.get('account_id'),env.WHOP_ACCOUNT)
    if(u.pathname.endsWith('/members'))return respond({data:network.customers||[]})
    if(u.searchParams.has('product_id')){
     assert.equal(u.searchParams.get('product_id'),env.WHOP_PRODUCT)
     assert.equal(u.searchParams.get('include_total_count'),'true')
     const payments=u.pathname.endsWith('/payments')
     if(payments)assert.equal(u.searchParams.get('status'),'paid')
     const data=(payments?network.gross:network.subscriptions)||[]
     return respond({data,page_info:{total_count:data.length,has_next_page:!!network.incomplete}})
    }
    assert.equal(u.searchParams.get('variant_id'),env.WHOP_VARIANT)
    if(u.pathname.endsWith('/payments')){assert.equal(u.searchParams.get('membership_id'),network.member.id);return respond({data:network.payment?[network.payment]:[]})}
    return respond({data:network.member?[network.member]:[]})
   }
   if(u.pathname==='/api/v1/variants/'+env.WHOP_VARIANT&&req.method==='GET')return respond(network.offer)
   if(u.pathname==='/api/v1/checkout_configurations'&&req.method==='POST'){
    network.checkoutBody=await req.json();assert.match(req.headers.get('Idempotency-Key'),/^[a-f0-9]{64}$/);return respond(network.checkout||checkout)
   }
   if(u.pathname.startsWith('/api/v1/memberships/')&&req.method==='GET')return network.member?respond(network.member):new Response(null,{status:404})
   if(u.pathname.startsWith('/api/v1/payments/')&&req.method==='GET')return network.payment?respond(network.payment):new Response(null,{status:404})
  }
  throw Error('Aucun réseau réel autorisé dans les tests')
 }
 const options={name:'audit',rootPath:dir,modules:true,scriptPath:'worker.mjs',compatibilityDate:'2026-12-01',compatibilityFlags:['nodejs_compat'],bindings:{...env,PUBLIC_ORIGIN:publicOrigin,MODE:mode,SALES:mode==='private'?'off':'on',PAYMENT_RECONCILIATION:'on',PRIVATE_DIGEST:digest(fakeOwner),TESTER_DIGEST:digest(fakeTester),WHOP_CHECKOUT_API_KEY:'fake',WHOP_PRODUCTS_API_KEY:'fake',WHOP_WEBHOOK_SECRET:secret,BREVO_API_KEY:'fake',MAIL_FROM:'test@example.invalid',...overrides},durableObjects:{CORE:{className:'Comeback',useSQLite:true}},serviceBindings:{ASSETS:req=>new Response('local test asset',{headers:{'Content-Type':new URL(req.url).pathname==='/'?'text/html; charset=UTF-8':'text/plain'}})},outboundService:outbound,unsafeInspectDurableObjects:true}
 return {m:new Miniflare(convertV4MiniflareOptions(options)),network}
}
const cookie=r=>r.headers.get('set-cookie')?.split(';')[0]
const call=(m,path,{method='GET',body,cookies='',headers={},url=origin}={})=>m.dispatchFetch(url+path,{method,redirect:'manual',headers:{...(cookies?{cookie:cookies}:{}),...(method==='POST'?{Origin:origin,'Content-Type':'application/json'}:{}),...headers},body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)})
const post=(m,path,body,cookies='')=>call(m,path,{method:'POST',body,cookies})
const unlock=(m,key,headers={})=>call(m,'/unlock',{method:'POST',body:new URLSearchParams({key}).toString(),headers:{'Content-Type':'application/x-www-form-urlencoded',...headers}})
const json=async r=>r.json()

test('Primitives : taille en octets, consentement explicite et révision valide',async()=>{
 assert(!accepted('false'));assert(!accepted(false));assert(accepted(true));assert(accepted('on'));assert(!validRevision(-1));assert(!validRevision('1'));assert(validRevision(1))
 const stream=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('ééé'));c.close()}})
 await assert.rejects(boundedText(new Request(origin,{method:'POST',body:stream,duplex:'half'}),5),e=>e.status===413)
 assert.equal(await boundedText(new Request(origin,{method:'POST',body:'é'}),2),'é')
})
test('Prix TTC, acompte, essai Whop, identité marchande, stock et configuration de paiement',()=>{
 assert.equal(verifyOffer(offer,env.WHOP_VARIANT,env.WHOP_ACCOUNT,env.WHOP_PRODUCT),25)
 for(const mod of [{initial_price:4},{trial_period_days:3},{renewal_price:399},{tax_type:'exclusive'},{initial_price_due:money('4.79')},{split_pay_required_payments:3},{account:{id:'biz_other'}},{product:{id:'prod_other'}},{stock:26}])assert.throws(()=>verifyOffer({...offer,...mod},env.WHOP_VARIANT,env.WHOP_ACCOUNT,env.WHOP_PRODUCT))
 assert.doesNotThrow(()=>verifyCheckout(checkout,env))
 for(const mod of [{mode:'setup'},{account_id:'biz_other'},{variant:{...offer,renewal_price:5}},{redirect_url:'https://other.invalid'}])assert.throws(()=>verifyCheckout({...checkout,...mod},env))
})
test('Réservation expirée : une réponse ancienne ne peut écraser ni supprimer la nouvelle',()=>{
 const d=new DatabaseSync(':memory:'),settings=new Map(),run=(q,...v)=>{const s=d.prepare(q);return s.columns().length?s.all(...v):(s.run(...v),[])},first=(...a)=>run(...a)[0]
 run('CREATE TABLE accounts(uid TEXT PRIMARY KEY,paid INTEGER,active INTEGER)');run('INSERT INTO accounts VALUES(?,NULL,0)','u')
 const cap=capacity({run,first,get:k=>settings.get(k),set:(k,v)=>settings.set(k,v)}),t=Date.now()
 const old=cap.reserve('u',t),fresh=cap.reserve('u',t+HOLD_MS)
 assert(old.ok&&fresh.ok);assert(!cap.remember('u','ancienne',old.expires,t+HOLD_MS));cap.release('u',old.expires);assert(cap.hasHold('u',t+HOLD_MS,fresh.expires));assert(cap.remember('u','nouvelle',fresh.expires,t+HOLD_MS))
 cap.soldOut(t);assert(cap.status(null,t+1).full);assert(!cap.status(null,t+5*60*1000).full);d.close()
})
test('Worker privé : verrou, accès propriétaire distinct, testeur sans administration, comptes isolés, paiement bloqué',async()=>{
 const {m,network}=make()
 try{
  for(const path of ['/','/index.html','/api/me','/api/admin','/api/checkout','/app.js','/app.webmanifest'])assert.equal((await call(m,path)).status,401,path)
  const root=await call(m,'/');assert.match(root.headers.get('cache-control'),/no-store/);assert.match(root.headers.get('content-security-policy'),/frame-ancestors 'none'/)
  assert.equal((await unlock(m,'faux')).status,401)
  assert.equal((await unlock(m,fakeOwner,{Origin:'https://foreign.invalid'})).status,403)
  const own=await unlock(m,fakeOwner);assert.equal(own.status,303);assert.match(own.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Lax/)
  assert.equal((await call(m,'/api/admin',{cookies:cookie(own)})).status,200)
  const tester=await unlock(m,fakeTester);assert.equal(tester.status,303);const g=cookie(tester)
  assert.equal((await json(await call(m,'/api/me',{cookies:g}))).admin,false)
  assert.equal((await call(m,'/api/admin',{cookies:g})).status,405)
  assert.equal((await post(m,'/api/admin',{info:{support:'test@example.invalid'}},g)).status,401)
  assert.equal((await call(m,'/owner',{cookies:g})).status,401)
  const a=await post(m,'/api/signup',{email:'a@example.invalid',password:fakePass,agree:true},g);assert.equal(a.status,200);const ca=g+'; '+cookie(a)
  const b=await post(m,'/api/signup',{email:'b@example.invalid',password:fakePass,agree:true},g);assert.equal(b.status,200);const cb=g+'; '+cookie(b)
  const profile=await json(await call(m,'/api/me',{cookies:ca}));const state=fresh({...newProfile('2026-12-27','Europe/Paris','business'),name:'A'})
  assert.equal((await post(m,'/api/state',{revision:0,state,uid:profile.profile.uid},ca)).status,200)
  assert.equal((await post(m,'/api/state',{revision:0,state},ca)).status,409)
  assert.equal((await json(await post(m,'/api/export',{uid:profile.profile.uid},cb))).state,null)
  assert.equal((await json(await post(m,'/api/export',{},ca))).state.p.name,'A')
  assert.equal((await post(m,'/api/checkout',{agree:true},ca)).status,403)
  assert.equal((await post(m,'/api/state',{revision:-1,state},ca)).status,400)
  assert.equal((await call(m,'/api/state',{method:'POST',body:{revision:1,state},cookies:ca,headers:{Origin:'https://foreign.invalid'}})).status,403)
  assert.equal((await post(m,'/api/delete',{password:'wrong-password-123'},ca)).status,401)
  assert.equal((await post(m,'/api/logout',{},ca)).status,200)
  assert.equal((await json(await call(m,'/api/me',{cookies:ca}))).profile,null)
  assert.equal(network.calls.length,0)
 }finally{await m.dispose()}
})
test('Worker public simulé : inscription vérifiée, essai sans carte, prix bloqué, reçu exact et webhook authentique avant premium',async()=>{
 const {m,network}=make('production')
 try{
  assert.equal((await call(m,'/api/me',{url:'https://foreign.invalid'})).status,403)
  assert.equal((await call(m,'/api/admin')).status,405)
  assert.equal((await unlock(m,fakeTester)).status,401)
  const own=await unlock(m,fakeOwner);assert.equal(own.status,303)
  const info=Object.fromEntries(fields.map(k=>[k,'test@example.invalid']))
  assert.equal((await post(m,'/api/admin',{info},cookie(own))).status,200)
  assert((await json(await call(m,'/api/me'))).sales)
  assert.equal((await post(m,'/api/signup',{email:'a@example.invalid',agree:'false'})).status,400)
  const sign=await post(m,'/api/signup',{email:'a@example.invalid',password:fakePass,agree:true});assert.equal(sign.status,200);assert.equal(cookie(sign),undefined);assert.deepEqual(await json(sign),{verify:true})
  await ready(()=>network.mail.length===1)
  const token=network.mail[0].textContent.match(/#verify=([A-Za-z0-9_-]{32})/)[1]
  assert.equal((await post(m,'/api/login',{email:'a@example.invalid',password:fakePass})).status,401)
  assert.equal((await post(m,'/api/verify',{code:token,password:fakePass,agree:false})).status,400)
  const v=await post(m,'/api/verify',{code:token,password:fakePass,agree:true});assert.equal(v.status,200);const s=cookie(v),backup=(await json(v)).backup;assert(backup)
  assert.equal((await post(m,'/api/verify',{code:token,password:fakePass,agree:true})).status,400)
  const me=(await json(await call(m,'/api/me',{cookies:s}))).profile
  assert(me.access);assert(me.trialUntil-me.serverNow>71*3600000);assert.equal((await post(m,'/api/checkout',{agree:true},s)).status,403)
  assert.equal(network.calls.filter(x=>x[1]==='api.whop.com').length,0)
  const db=await m.unsafeGetDurableObjectStorage('audit','Comeback',{name:'live'})
  await db.exec('UPDATE accounts SET created=? WHERE uid=?',Date.now()-73*3600000,me.uid)
  assert(!(await json(await call(m,'/api/me',{cookies:s}))).profile.access)
  const stage=(await post(m,'/api/checkout',{agree:'false'},s));assert.equal(stage.status,403)
  network.offer={...offer,tax_type:'exclusive'}
  assert.equal((await post(m,'/api/checkout',{agree:true},s)).status,503)
  assert.equal(network.calls.filter(x=>x[0]==='POST'&&x[1]==='api.whop.com').length,0)
  network.offer={...offer}
  const buy=await post(m,'/api/checkout',{agree:true,price:0,variant:'foreign'},s);assert.equal(buy.status,200);assert.equal((await json(buy)).url,checkout.purchase_url)
  assert.equal(network.checkoutBody.mode,'payment');assert.equal(network.checkoutBody.variant_id,env.WHOP_VARIANT);assert.equal(network.checkoutBody.metadata.customer_id,me.uid);assert(network.checkoutBody.metadata.checkout_token)
  network.offer={...offer,initial_price:100}
  assert.equal((await post(m,'/api/checkout',{agree:true},s)).status,503)
  assert.equal(network.calls.filter(x=>x[0]==='POST'&&x[1]==='api.whop.com').length,1)
  const member={id:'mem_test',account:{id:env.WHOP_ACCOUNT},product_id:env.WHOP_PRODUCT,variant_id:env.WHOP_VARIANT,user_id:'user_test',status:'active',metadata:{...network.checkoutBody.metadata},manage_url:'https://whop.com/test'}
  const payment={id:'pay_test',account_id:env.WHOP_ACCOUNT,product_id:env.WHOP_PRODUCT,variant_id:env.WHOP_VARIANT,checkout_configuration_id:checkout.id,metadata:{...network.checkoutBody.metadata},status:'paid',substatus:'succeeded',currency:'eur',paid_at:new Date().toISOString(),billing_reason:'subscription_create',promo_code_id:null,subtotal:money('3.99'),total:money('3.99'),refunded_amount:money('0.00'),membership_id:member.id,user:{id:member.user_id}}
  const hooks=new Webhook(Buffer.from(secret).toString('base64'))
  const hook=(type,data,id)=>{const body=JSON.stringify({type,data}),now=new Date(),headers={'webhook-id':id,'webhook-timestamp':String(Math.floor(now.getTime()/1000)),'webhook-signature':hooks.sign(id,now,body)};return call(m,'/api/whop',{method:'POST',body,headers})}
  assert.equal((await post(m,'/api/whop',{type:'membership.activated',data:member})).status,401)
  network.member=member
  assert.equal((await hook('membership.activated',member,'msg_member')).status,200)
  assert(!(await json(await call(m,'/api/me',{cookies:s}))).profile.access)
  const [intent]=await db.exec('SELECT * FROM checkout_intents WHERE checkout_id=?',checkout.id)
  assert(paymentOK(payment,env,intent));for(const mod of [{status:'pending'},{total:money('4.79')},{checkout_configuration_id:'ch_other'},{refunded_amount:money('3.99')},{metadata:{customer_id:'fake'}},{promo_code_id:'promo_fake'}])assert(!paymentOK({...payment,...mod},env,intent))
  network.payment={...payment,total:money('0.00')}
  assert.equal((await hook('payment.succeeded',payment,'msg_wrong_amount')).status,200)
  assert(!(await json(await call(m,'/api/me',{cookies:s}))).profile.access)
  network.payment=payment
  const results=await Promise.all([hook('payment.succeeded',payment,'msg_paid'),hook('payment.succeeded',payment,'msg_paid')]);for(const r of results)assert.equal(r.status,200)
  await ready(()=>network.mail.filter(x=>x.subject==='Bienvenue dans COMEBACK').length===1)
  const paid=(await json(await call(m,'/api/me',{cookies:s}))).profile;assert(paid.access);assert(paid.paid);assert.equal(paid.trialUntil,0)
  assert.equal((await post(m,'/api/delete',{password:fakePass},s)).status,409)
  assert.equal((await hook('payment.succeeded',payment,'msg_paid')).status,200)
  assert.equal(network.mail.filter(x=>x.subject==='Bienvenue dans COMEBACK').length,1)
  network.member={...member,status:'canceled'}
  assert.equal((await hook('membership.deactivated',member,'msg_cancel')).status,200)
  assert(!(await json(await call(m,'/api/me',{cookies:s}))).profile.access)
  const reset=await post(m,'/api/reset',{email:'a@example.invalid',code:backup,password:'another-safe-test-password'});assert.equal(reset.status,200)
  assert.equal((await post(m,'/api/reset',{email:'a@example.invalid',code:backup,password:fakePass})).status,400)
  assert.equal((await json(await call(m,'/api/me',{cookies:s}))).profile,null)
 }finally{await m.dispose()}
})

test('Découverte sur le domaine : visiteur sans données privées, les espaces restent séparés',async()=>{
 const {m,network}=make('private',origin)
 try{
  for(const path of ['/','/app.js','/app.css','/sw.js','/app.webmanifest','/hero.webp'])assert.equal((await call(m,path)).status,200,path)
  const me=await call(m,'/api/me')
  assert.equal(me.status,200);assert.equal(me.headers.get('set-cookie'),null)
  assert.match(me.headers.get('cache-control'),/no-store/)
  const guest=await me.json()
  assert.equal(guest.local,true);assert.equal(guest.profile,null);assert.equal(guest.admin,false);assert.equal(guest.sales,false)
  assert.equal((await call(m,'/',{url:'https://private.invalid'})).status,401)
  assert.equal((await call(m,'/owner')).status,401)
  for(const path of ['/api/admin','/api/checkout','/api/state','/api/signup','/api/export'])assert.equal((await post(m,path,{})).status,401,path)
  const own=cookie(await unlock(m,fakeOwner))
  assert.equal((await call(m,'/owner',{cookies:own})).status,303)
  const privateMe=await json(await call(m,'/api/me',{cookies:own}))
  assert.equal(privateMe.admin,true);assert.equal(privateMe.private,true);assert(!privateMe.local)
  await post(m,'/lock',{},own)
  assert.deepEqual(await json(await call(m,'/api/me',{cookies:own})),guest)
  assert.equal(network.calls.length,0)
 }finally{await m.dispose()}
})

test('Mot de passe oublié : lien de 15 minutes, usage unique, reconnexion et progression conservée',async()=>{
 const {m,network}=make('production')
 try{
  const owner=await unlock(m,fakeOwner)
  const info=Object.fromEntries(fields.map(k=>[k,'test@example.invalid']))
  assert.equal((await post(m,'/api/admin',{info},cookie(owner))).status,200)
  const email='reset-test@example.invalid'
  const sent=async n=>{await ready(()=>network.mail.length>=n);return network.mail[n-1]}
  assert.equal((await post(m,'/api/signup',{email,agree:true})).status,200)
  const token=(await sent(1)).textContent.split('#verify=')[1].slice(0,32)
  const signed=await post(m,'/api/verify',{code:token,password:fakePass,agree:true})
  const s=cookie(signed),firstCode=(await json(signed)).backup
  const state=fresh({...newProfile('2026-12-27','Europe/Paris','total'),name:'Test'})
  state.log['2026-12-27']={note:'Un pas de plus'}
  assert.equal((await post(m,'/api/state',{revision:0,state},s)).status,200)
  const db=await m.unsafeGetDurableObjectStorage('audit','Comeback',{name:'live'})
  const start=Date.now()
  assert.equal((await post(m,'/api/forgot',{email})).status,200)
  const expired=(await sent(2)).textContent.split('#reset=')[1].slice(0,32)
  const [rec]=await db.exec('SELECT deadline FROM accounts WHERE email=?',email)
  assert(rec.deadline>=start+900000&&rec.deadline<=Date.now()+900000)
  await db.exec('UPDATE accounts SET deadline=? WHERE email=?',Date.now()-1,email)
  const password='local-new-password-2026'
  assert.equal((await post(m,'/api/reset',{email,password,code:expired})).status,400)
  await post(m,'/api/forgot',{email})
  const code=(await sent(3)).textContent.split('#reset=')[1].slice(0,32)
  assert.notEqual(code,expired)
  const reset=await post(m,'/api/reset',{email,password,code})
  assert.equal(reset.status,200)
  const nextCode=(await json(reset)).backup
  assert(nextCode&&nextCode!==firstCode)
  assert.equal((await sent(4)).subject,'Mot de passe modifié')
  assert.equal((await post(m,'/api/reset',{email,password,code})).status,400)
  assert.equal((await post(m,'/api/reset',{email,password,code:firstCode})).status,400)
  assert.equal((await json(await call(m,'/api/me',{cookies:s}))).profile,null)
  assert.equal((await post(m,'/api/login',{email,password:fakePass})).status,401)
  const signedIn=await post(m,'/api/login',{email,password})
  assert.equal(signedIn.status,200)
  const me=await json(await call(m,'/api/me',{cookies:cookie(signedIn)}))
  assert.equal(me.profile.state.log['2026-12-27'].note,'Un pas de plus')
 }finally{await m.dispose()}
})
test('Appareil simulé : test immédiat sans inscription, activation, désactivation et abonnement expiré',async()=>{
 const {m,network}=make()
 try{
  const g=cookie(await unlock(m,fakeTester))
  const account=await post(m,'/api/signup',{email:'app-test@example.invalid',password:fakePass,agree:true},g)
  const cookies=g+'; '+cookie(account)
  const device=async()=>(await json(await call(m,'/api/me',{cookies}))).profile.device
  const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])
  const sub={endpoint:'https://fcm.googleapis.com/fcm/send/test-only',keys:{auth:Buffer.alloc(16,3).toString('base64url'),p256dh:Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url')}}
  assert.equal((await post(m,'/api/push-test',{sub},cookies)).status,200)
  assert.equal(await device(),false)
  assert.equal((await post(m,'/api/subscribe',{sub},cookies)).status,200)
  assert.equal(await device(),true)
  assert.equal((await post(m,'/api/unsubscribe',{},cookies)).status,200)
  assert.equal(await device(),false)
  network.pushCode=410
  const expired=await post(m,'/api/subscribe',{sub},cookies)
  assert.equal(expired.status,409)
  assert.equal((await json(expired)).code,'PUSH_EXPIRED')
  assert.equal(await device(),false)
  assert.equal(network.calls.filter(x=>x[1]==='fcm.googleapis.com').length,3)
 }finally{await m.dispose()}
})

const automatic={WHOP_WEBHOOK_SECRET:'',WHOP_TRIAL_DAYS:'3',WHOP_SYNC:'api',RESEND_API_KEY:'test-mail',BREVO_API_KEY:''}
const realOffer={...offer,trial_period_days:3,initial_price_due:money('0.00'),visibility:'visible',adaptive_pricing_enabled:false}
const mockMember=(metadata={})=>({
 id:'mem_1',user_id:'user_1',member_id:'mber_1',account:{id:env.WHOP_ACCOUNT},product_id:env.WHOP_PRODUCT,variant_id:env.WHOP_VARIANT,
 status:'trialing',metadata,billing_period_days:30,initial_price:money('0.00'),renewal_price:money('3.99'),promo_code_id:null,
 current_period_start:new Date(Date.now()-10000).toISOString(),created_at:new Date(Date.now()-10000).toISOString(),current_period_end:new Date(Date.now()+259190000).toISOString()
})
const mockPayment=()=>({
 id:'pay_1',account_id:env.WHOP_ACCOUNT,product_id:env.WHOP_PRODUCT,variant_id:env.WHOP_VARIANT,membership_id:'mem_1',member_id:'mber_1',user:{id:'user_1'},
 status:'paid',substatus:'succeeded',currency:'eur',paid_at:new Date().toISOString(),billing_reason:'subscription_cycle',promo_code_id:null,subtotal:money('3.33'),total:money('3.99'),refunded_amount:money('0.00')
})
const setupSync=async(m,network,email)=>{
 const owner=await unlock(m,fakeOwner)
 const info=Object.fromEntries(fields.map(k=>[k,'test@example.invalid']))
 await post(m,'/api/admin',{info},cookie(owner))
 network.offer=realOffer;network.checkout={...checkout,variant:realOffer}
 assert((await json(await call(m,'/api/me'))).sales)
 const index=network.mail.length
 assert.equal((await post(m,'/api/signup',{email,agree:true})).status,200)
 await ready(()=>network.mail.length>index)
 const letter=network.mail[index]
 assert.equal(letter.to[0],email);assert.match(letter.html,/Confirmer mon adresse/)
 const code=letter.text.match(/#verify=([A-Za-z0-9_-]{32})/)[1]
 assert(letter.html.includes('/#verify='+code))
 const res=await post(m,'/api/verify',{code,agree:true,password:fakePass})
 assert.equal(res.status,200)
 return cookie(res)
}
test('Offre Whop synchronisée, 3 jours à 0 € puis 3,99 € TTC sans autre essai ni supplément',()=>{
 const validate=o=>verifyOffer(o,env.WHOP_VARIANT,env.WHOP_ACCOUNT,env.WHOP_PRODUCT,3)
 assert.equal(validate(realOffer),25)
 for(const mod of [{trial_period_days:0},{initial_price_due:money('3.99')},{trial_period_days:4},{currency:'usd'},{tax_type:'exclusive'},{adaptive_pricing_enabled:true},{stock:26}])assert.throws(()=>validate({...realOffer,...mod}))
 assert.throws(()=>verifyCheckout(checkout,{...env,...automatic}))
})
test('Synchronisation API sans webhook, essai Whop, premier débit, renouvellement, doublons et remboursement',async()=>{
 const {m,network}=make('production','',automatic)
 try{
  const cookies=await setupSync(m,network,'new@example.invalid')
  const profile=async()=> (await json(await call(m,'/api/me',{cookies}))).profile
  const restore=async()=> (await json(await post(m,'/api/restore',{},cookies))).linked
  const first=await profile()
  assert(!first.access);assert.equal(first.trialUntil,0)
  assert.equal((await post(m,'/api/whop',{type:'payment.succeeded'})).status,401)
  const order=await post(m,'/api/checkout',{agree:true},cookies)
  assert.equal(order.status,200)
  assert(network.checkoutBody.metadata.checkout_token)
  network.member=mockMember({...network.checkoutBody.metadata,checkout_token:'different'})
  assert(!(await profile()).access)
  network.member=mockMember(network.checkoutBody.metadata)
  const trial=await profile()
  assert(trial.access);assert.equal(trial.paid,null);assert.equal(trial.phase,'trial')
  assert.equal(trial.trialUntil,Date.parse(network.member.current_period_end))
  await ready(()=>network.mail.some(m=>m.subject.includes('essai')))
  assert.equal((await post(m,'/api/checkout',{agree:true},cookies)).status,403)
  network.member.status='active';network.member.current_period_end=new Date(Date.now()+30*86400000).toISOString()
  network.payment={...mockPayment(),status:'open',substatus:'incomplete'}
  assert.equal(await restore(),false)
  assert(!(await profile()).access)
  network.payment=mockPayment()
  assert.equal(await restore(),true);assert((await profile()).paid)
  await ready(()=>network.mail.some(m=>m.subject==='Bienvenue dans COMEBACK'))
  network.payment={...mockPayment(),id:'pay_2'}
  assert.equal(await restore(),true)
  assert.equal(network.mail.filter(m=>m.subject==='Bienvenue dans COMEBACK').length,1)
  network.payment={...network.payment,refunded_amount:money('3.99'),substatus:'refunded'}
  assert.equal(await restore(),false)
  assert(!(await profile()).access)
  await ready(()=>network.mail.some(m=>m.subject.startsWith('Remboursement confirmé')))
  assert.equal(await restore(),false)
  assert.equal(network.mail.filter(m=>m.subject.startsWith('Remboursement confirmé')).length,1)
  assert.equal(network.calls.filter(([method,host])=>host==='api.whop.com'&&method==='POST').length,1)
 }finally{await m.dispose()}
})
test('Une commande directe Whop exige une adresse confirmée et une identité unique',async()=>{
 const {m,network}=make('production','',automatic)
 try{
  const mail='confirmed@example.invalid'
  const who={id:'mber_1',account_id:env.WHOP_ACCOUNT,email:mail,user:{id:'user_1'}}
  network.customers=[{...who,email:'other@example.invalid'}]
  network.member=mockMember()
  const cookies=await setupSync(m,network,mail)
  const restore=async()=> (await json(await post(m,'/api/restore',{},cookies))).linked
  assert(!(await json(await call(m,'/api/me',{cookies}))).profile.access)
  network.customers=[who,who];assert.equal(await restore(),false)
  network.customers=[who];network.member.metadata={customer_id:'another-account'}
  assert.equal(await restore(),false)
  network.member=mockMember()
  assert.equal(await restore(),true)
  network.member.status='canceled';assert.equal(await restore(),false)
  assert(!network.calls.some(([method,host])=>host==='api.whop.com'&&method==='POST'))
 }finally{await m.dispose()}
})
test('Le fournisseur refuse un e-mail, le lien devient invalide et l’administration affiche le problème',async()=>{
 const {m,network}=make('production','',automatic)
 try{
  const email='no-mail@example.invalid'
  await setupSync(m,network,email)
  network.reject=true
  await post(m,'/api/forgot',{email})
  await ready(()=>network.mail.length===2)
  const db=await m.unsafeGetDurableObjectStorage('audit','Comeback',{name:'live'})
  for(let n=0;n<40;n++){
   if((await db.exec("SELECT 1 FROM settings WHERE k='mail-warning'")).length)break
   await new Promise(r=>setTimeout(r,25))
  }
  const link=network.mail[1].html.match(/#reset=([A-Za-z0-9_-]{32})/)[1]
  assert.equal((await post(m,'/api/reset',{email,code:link,password:fakePass})).status,400)
  const owner=await unlock(m,fakeOwner)
  assert((await json(await call(m,'/api/admin',{cookies:cookie(owner)}))).mailError.at)
  assert.equal((await post(m,'/api/forgot',{email:'unregistered@example.invalid'})).status,200)
  assert.equal(network.mail.length,2)
 }finally{await m.dispose()}
})

test('Compte anglais, confirmation et réinitialisation à usage unique, préférence protégée',async()=>{
 const {m,network}=make('production','',automatic)
 try{
  const owner=cookie(await unlock(m,fakeOwner))
  const info=Object.fromEntries(fields.map(k=>[k,'test@example.invalid']))
  assert.equal((await post(m,'/api/admin',{info},owner)).status,200)
  const email='english-test@example.invalid'
  const sent=async n=>{await ready(()=>network.mail.length>=n);return network.mail[n-1]}
  assert.equal((await post(m,'/api/language',{lang:'en'})).status,401)
  assert.equal((await post(m,'/api/signup',{email,agree:true,lang:'en'})).status,200)
  const verify=await sent(1)
  assert.match(verify.html,/Confirm my email/)
  assert.match(verify.text,/works once and expires in 15 minutes/)
  const code=verify.text.match(/\/\?lang=en#verify=([A-Za-z0-9_-]{32})/)[1]
  const payload={code,agree:true,password:fakePass}
  const signed=await post(m,'/api/verify',payload)
  assert.equal(signed.status,200)
  assert.equal((await post(m,'/api/verify',payload)).status,400)
  const cookies=cookie(signed)
  const me=async s=>(await json(await call(m,'/api/me',{cookies:s}))).profile
  assert.equal((await me(cookies)).lang,'en')
  assert.equal((await post(m,'/api/language',{lang:'de'},cookies)).status,400)
  assert.equal((await call(m,'/api/language',{method:'POST',cookies,body:{lang:'fr'},headers:{Origin:'https://foreign.invalid'}})).status,403)
  assert.equal((await me(cookies)).lang,'en')
  await post(m,'/api/forgot',{email})
  const reset=await sent(2)
  assert.match(reset.html,/Choose a new password/)
  const resetCode=reset.text.match(/\/\?lang=en#reset=([A-Za-z0-9_-]{32})/)[1]
  const update={email,password:'another-test-password',code:resetCode,lang:'en'}
  const changed=await post(m,'/api/reset',update)
  assert.equal(changed.status,200)
  assert.equal((await sent(3)).subject,'Password changed')
  assert.equal((await post(m,'/api/reset',update)).status,400)
  assert.equal(await me(cookies),null)
  assert.equal((await post(m,'/api/language',{lang:'fr'},cookie(changed))).status,200)
  const login=await post(m,'/api/login',{email,password:update.password})
  assert.equal((await me(cookie(login))).lang,'fr')
 }finally{await m.dispose()}
})

test('Un échec push ne modifie aucun horaire, un succès lie le bon appareil sans révéler son adresse',async()=>{
 const {m,network}=make()
 try{
  const screen=await call(m,'/owner',{headers:{'Accept-Language':'en-US'}})
  assert.match(await screen.text(),/Private access/)
  const g=cookie(await unlock(m,fakeTester))
  const signup=await post(m,'/api/signup',{email:'schedule@example.invalid',password:fakePass,agree:true},g)
  const cookies=g+'; '+cookie(signup)
  const profile=async()=>(await json(await call(m,'/api/me',{cookies}))).profile
  const state=fresh({...newProfile('2026-12-28','Europe/Paris'),name:'Noa'})
  assert.equal((await post(m,'/api/state',{revision:0,state},cookies)).status,200)
  const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])
  const sub={endpoint:'https://fcm.googleapis.com/fcm/send/test-only',keys:{auth:Buffer.alloc(16,3).toString('base64url'),p256dh:Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url')}}
  const settings={sub,revision:1,tz:'Europe/London',times:['08:15','','17:30','21:00'],lang:'en'}
  const subscribe=changes=>post(m,'/api/subscribe',{...settings,...changes},cookies)
  assert.equal((await subscribe({revision:0})).status,409)
  assert.equal((await subscribe({times:['12:30','','12:30','']})).status,400)
  assert(!network.calls.some(x=>x[1]==='fcm.googleapis.com'))
  network.pushCode=503
  assert.equal((await subscribe()).status,502)
  const old=await profile()
  assert.equal(old.device,false)
  assert.equal(old.revision,1)
  assert.deepEqual(old.state.p.reminders,state.p.reminders)
  network.pushCode=201
  assert.equal((await subscribe()).status,200)
  const updated=await profile()
  assert.equal(updated.device,true)
  assert.equal(updated.deviceHash,digest(sub.endpoint))
  assert(!JSON.stringify(updated).includes(sub.endpoint))
  assert.equal(updated.revision,2)
  assert.deepEqual(updated.state.p.reminders,settings.times)
  assert.equal(updated.state.p.tz,settings.tz)
  assert.equal(updated.lang,'en')
 }finally{await m.dispose()}
})

test('Résiliation Whop en fin d’essai, maintien de l’accès puis fermeture sans débit ni nouvelle commande',async()=>{
 const {m,network}=make('production','',automatic)
 try{
  const email='cancel-test@example.invalid'
  const cookies=await setupSync(m,network,email)
  const me=async()=>(await json(await call(m,'/api/me',{cookies}))).profile
  const verify=async()=>{const r=await post(m,'/api/restore',{},cookies);assert.equal(r.status,200);return me()}
  const manage='https://whop.com/billing/manage/mber_1/'
  network.customers=[{id:'mber_1',account_id:env.WHOP_ACCOUNT,email,user:{id:'user_1'}}]
  network.member={...mockMember(),manage_url:manage,cancel_at_period_end:false}
  const before=await verify()
  assert.equal(before.manage,manage)
  assert.equal(before.cancelAtEnd,false)
  assert.equal(before.access,true)
  const request={kind:'Résiliation',body:'Test',confirm:true}
  assert.equal((await post(m,'/api/ticket',{...request,confirm:false},cookies)).status,400)
  const r=await post(m,'/api/ticket',request,cookies)
  const response=await json(r)
  assert.equal(response.acknowledged,true)
  assert.match(response.receipt,/Résiliation/)
  assert.equal((await me()).cancelAtEnd,false)
  assert(network.mail.some(v=>v.to.includes(email)&&v.text===response.receipt))
  assert(network.mail.some(v=>v.to.includes('test@example.invalid')&&v.text===response.receipt))
  network.member.cancel_at_period_end=true
  const pending=await verify()
  assert(pending.cancelAtEnd&&pending.access)
  assert.equal(pending.endsAt,Date.parse(network.member.current_period_end))
  assert.equal((await post(m,'/api/checkout',{agree:true},cookies)).status,403)
  network.member.status='canceled'
  const end=await verify()
  assert(!end.access);assert.equal(end.phase,'closed')
  assert.equal(end.paid,null)
  assert.equal((await post(m,'/api/checkout',{agree:true},cookies)).status,409)
  assert(!network.calls.some(([method,host])=>host==='api.whop.com'&&method==='POST'))
 }finally{await m.dispose()}
})

test('Un échec de courriel conserve la rétractation et son accusé sans déclarer un remboursement',async()=>{
 const {m,network}=make('production','',automatic)
 try{
  const cookies=await setupSync(m,network,'notice@example.invalid')
  network.reject=true
  const payload={kind:'Rétractation',body:'Example',confirm:true,lang:'en'}
  assert.equal((await post(m,'/api/ticket',payload)).status,401)
  const r=await post(m,'/api/ticket',payload,cookies)
  const res=await json(r)
  assert.equal(r.status,200);assert.equal(res.acknowledged,false)
  assert.match(res.receipt,/Withdrawal/)
  const data=await json(await post(m,'/api/export',{},cookies))
  assert.equal(data.requests.length,1)
  assert.equal(data.requests[0].kind,'Rétractation')
  assert(!network.calls.some(([method,host])=>host==='api.whop.com'&&method==='POST'))
 }finally{await m.dispose()}
})

test('Le budget tient compte des renouvellements, essais et liens en attente avant tout nouveau paiement',async()=>{
 const {m,network}=make('production','',automatic)
 try{
  const cookies=await setupSync(m,network,'pilot-a@example.invalid')
  const other=await setupSync(m,network,'pilot-b@example.invalid')
  const buy=token=>post(m,'/api/checkout',{agree:true},token)
  const checkouts=()=>network.calls.filter(([method,host])=>host==='api.whop.com'&&method==='POST').length
  network.gross=Array.from({length:24},(_,i)=>({...mockPayment(),id:'pay_'+i}))
  network.subscriptions=[mockMember()]
  assert.equal((await buy(cookies)).status,409)
  assert.equal(checkouts(),0)
  network.subscriptions[0].cancel_at_period_end=true
  network.incomplete=true
  assert.equal((await buy(cookies)).status,503)
  assert.equal(checkouts(),0)
  network.incomplete=false
  assert.equal((await buy(cookies)).status,200)
  assert.equal((await buy(other)).status,409)
  assert.equal(checkouts(),1)
  network.gross.push({...mockPayment(),id:'pay_24'})
  assert.equal((await buy(other)).status,409)
  assert.equal(checkouts(),1)
  const admin=cookie(await unlock(m,fakeOwner))
  const result=await json(await call(m,'/api/admin-stock',{cookies:admin}))
  assert.deepEqual(result.budget,{ceiling:10000,collected:9975,next:0,reserved:399,canIssue:false})
  assert(!JSON.stringify(result).includes('pay_'))
  assert.notEqual((await call(m,'/api/admin-stock',{cookies:other})).status,200)
 }finally{await m.dispose()}
})


const loginConfig={...automatic,WHOP_CLIENT_ID:'app_local',MAIL_FROM:'',RESEND_API_KEY:''}
async function startSession(m,network){
 const launch=await call(m,'/connexion')
 assert.equal(launch.status,303)
 assert.match(launch.headers.get('Set-Cookie'),/HttpOnly.*SameSite=Lax/)
 const u=new URL(launch.headers.get('Location')),params=u.searchParams
 assert.equal(u.origin+u.pathname,'https://api.whop.com/oauth/authorize')
 assert.equal(params.get('scope'),'openid')
 assert.equal(params.get('code_challenge_method'),'S256')
 assert.equal(params.get('redirect_uri'),origin+'/auth/whop/callback')
 network.challenge=params.get('code_challenge')
 network.nonce=params.get('nonce')
 const back='/auth/whop/callback?state='+params.get('state')
 return {back,cookies:cookie(launch),callback:(code='local')=>call(m,back+'&code='+code,{cookies:cookie(launch)})}
}
const authCookie=response=>response.headers.getSetCookie().find(s=>s.startsWith('__Host-cbw='))?.split(';')[0]
test('Connexion Whop sans achat : domaine public, retour unique et aucun droit sur simple connexion',async()=>{
 const {m,network}=make('private',origin,loginConfig)
 try{
  assert((await json(await call(m,'/api/me'))).whopLogin)
  assert.equal((await call(m,'/connexion',{url:'https://other.invalid'})).status,401)
  const flow=await startSession(m,network)
  assert.equal((await call(m,flow.back+'&code=other')).headers.get('location'),'/#connexion-erreur')
  assert.equal((await call(m,flow.back+'&state=another&code=other',{cookies:flow.cookies})).headers.get('location'),'/#connexion-erreur')
  assert.equal(network.calls.length,0)
  const back=await flow.callback()
  assert.equal(back.headers.get('location'),'/#sans-abonnement')
  assert(!authCookie(back))
  assert.equal((await flow.callback()).headers.get('location'),'/#connexion-erreur')
  assert.equal(network.calls.filter(c=>c[2]==='/oauth/token').length,1)
  assert.equal(network.calls.filter(c=>c[2].includes('checkout')).length,0)
  assert.equal(network.mail.length,0)
  const cancelled=await startSession(m,network)
  assert.equal((await call(m,cancelled.back+'&error=access_denied',{cookies:cancelled.cookies})).headers.get('location'),'/#connexion-annulee')
 }finally{await m.dispose()}
})
test('Connexion Whop : validation de l’identité, accès à l’essai existant, résiliation, déconnexion et séparation des données',async()=>{
 const {m,network}=make('private',origin,loginConfig)
 try{
  network.member=mockMember()
  for(const claim of [{nonce:'invalid'},{iss:'https://invalid.test'},{aud:'app_other'},{exp:10}]){
   network.claim=claim
   const response=await (await startSession(m,network)).callback()
   assert(!authCookie(response))
   assert.equal(response.headers.get('location'),'/#connexion-erreur')
  }
  network.claim={sub:'user_other'}
  assert.equal((await (await startSession(m,network)).callback()).headers.get('location'),'/#sans-abonnement')
  network.claim={}
  const result=await (await startSession(m,network)).callback()
  assert.equal(result.headers.get('location'),'/#compte-whop')
  const cookies=authCookie(result)
  assert.ok(cookies)
  const me=async()=>json(await call(m,'/api/me',{cookies}))
  const account=await me()
  assert(!account.admin&&!account.private&&!account.sales)
  assert(account.profile.access&&account.profile.viaWhop)
  assert.equal(account.profile.phase,'trial')
  assert.equal(account.profile.email,null)
  for(const path of ['/api/checkout','/api/signup','/api/admin','/api/reset'])
   assert.equal((await post(m,path,{agree:true},cookies)).status,401)
  const settings=fresh({...newProfile('2026-12-28','Europe/Paris','sport'),name:'Demo'})
  assert.equal((await post(m,'/api/state',{revision:0,state:settings},cookies)).status,200)
  network.member.cancel_at_period_end=true
  assert((await json(await post(m,'/api/restore',{},cookies))).linked)
  assert((await me()).profile.cancelAtEnd)
  assert.equal((await post(m,'/api/delete',{confirm:true},cookies)).status,409)
  network.member.status='canceled'
  assert(!(await json(await post(m,'/api/restore',{},cookies))).linked)
  assert(!(await me()).profile.access)
  assert.equal((await post(m,'/api/logout',{},cookies)).status,200)
  assert.equal((await me()).profile,null)
  assert.equal(network.mail.length,0)
 }finally{await m.dispose()}
})
test('Connexion Whop : une facture incomplète ne débloque rien, seul le reçu de 3,99 € active le parcours',async()=>{
 const {m,network}=make('private',origin,loginConfig)
 try{
  network.member={...mockMember(),status:'active'}
  network.payment={...mockPayment(),status:'open',substatus:'incomplete'}
  const result=await (await startSession(m,network)).callback()
  const cookies=authCookie(result)
  assert.ok(cookies)
  const me=async()=>(await json(await call(m,'/api/me',{cookies}))).profile
  assert.equal((await me()).access,false)
  network.payment=mockPayment()
  assert((await json(await post(m,'/api/restore',{},cookies))).linked)
  assert.equal((await me()).phase,'paid')
  assert.equal(network.calls.filter(c=>c[2].includes('checkout')).length,0)
 }finally{await m.dispose()}
})

test('Rétractation publique : confirmation, accusé daté, une seule notification, suivi par le propriétaire et aucun débit',async()=>{
 const {m,network}=make('private',origin,loginConfig)
 try{
  const path='/api/notice'
  const form={kind:'Rétractation',confirm:true,name:'Exemple',email:'case@example.invalid',reference:'test-123'}
  assert.equal((await post(m,path,{...form,confirm:false})).status,400)
  assert.equal((await post(m,path,{...form,reference:''})).status,400)
  assert.equal((await call(m,path,{method:'POST',headers:{Origin:'https://other.invalid'},body:form})).status,403)
  const result=await json(await post(m,path,form))
  assert.match(result.receipt,/Je me rétracte/)
  assert.match(result.receipt,/T\d\d:\d\d:\d\d/)
  assert.equal((await json(await post(m,path,form))).receipt,result.receipt)
  assert.equal((await call(m,path)).status,401)
  const tester=cookie(await unlock(m,fakeTester))
  assert.equal((await call(m,'/api/admin',{cookies:tester})).status,405)
  const owner=cookie(await unlock(m,fakeOwner))
  const list=async()=> (await json(await call(m,'/api/admin',{cookies:owner}))).tickets
  const tickets=await list()
  assert.equal(tickets.length,1)
  assert.equal(tickets[0].public,true)
  assert.match(tickets[0].body,/test-123/)
  assert.equal((await post(m,'/api/ticket-close',{key:tickets[0].key,public:true},owner)).status,200)
  assert.equal((await list())[0].status,'Traité')
  assert.equal(network.calls.length,0)
 }finally{await m.dispose()}
})

const shopConfig={...loginConfig,SALES:'managed',WHOP_CHECKOUT_API_KEY:''}
const sellerInfo=Object.fromEntries(fields.map(k=>[k,k==='support'?'merchant@example.invalid':k==='phone'?'+33 1 99 00 00 00':'local test '+k]))
const hosted={...realOffer,purchase_url:'https://whop.com/checkout/'+env.WHOP_VARIANT}
async function setShop(m,network){
 network.offer={...hosted}
 const admin=cookie(await unlock(m,fakeOwner))
 const command={open:true,authorized:true,revision:'',info:sellerInfo}
 const write=(b=command,c=admin)=>post(m,'/api/admin-shop',b,c)
 const me=async(c='')=>json(await call(m,'/api/me',{cookies:c}))
 const order=(version,agree=true)=>post(m,'/api/buy',{version,agree})
 return {admin,command,write,me,order}
}
async function shopFlow(m,network,order,version){
 const r=await order(version)
 assert.equal(r.status,200)
 const auth=new URL((await json(r)).url)
 assert.equal(auth.origin+auth.pathname,'https://api.whop.com/oauth/authorize')
 network.challenge=auth.searchParams.get('code_challenge')
 network.nonce=auth.searchParams.get('nonce')
 const back='/auth/whop/callback?state='+auth.searchParams.get('state')
 return ()=>call(m,back+'&code=local',{cookies:cookie(r)})
}
test('Le brouillon propose les mentions techniques au seul propriétaire et préserve chaque saisie',async()=>{
 const {m,network}=make('private',origin,shopConfig)
 try{
  const {admin,write,me,order,command}=await setShop(m,network)
  const draft=async()=>json(await call(m,'/api/admin',{cookies:admin}))
  const initial=await draft()
  assert(!initial.legal&&!initial.shop.sales)
  assert.deepEqual(initial.suggested.sort(),['company','data','director','guarantee','host','support','transfers'])
  assert.equal(initial.info.company,initial.info.director)
  assert.match(initial.info.host,/Cloudflare/)
  for(const period of ['10 minutes','30 jours','24 heures','365 jours'])assert(initial.info.data.includes(period))
  assert.match(initial.info.transfers,/États-Unis/)
  assert.match(initial.info.transfers,/clauses contractuelles types/)
  assert.match(initial.info.guarantee,/3 jours.*30 jours/)
  assert.match(initial.info.guarantee,/vices cachés/)
  for(const k of initial.suggested)assert(initial.info[k].length<=2000)
  assert.deepEqual(fields.filter(k=>!initial.info[k]),['form','address','register','vat','phone','mediator'])
  assert.equal((await write({...command,info:initial.info})).status,400)
  const custom={company:'Nom privé',director:'Direction privée',support:'person@example.invalid',address:'Adresse privée',host:'Hébergeur saisi',transfers:'  ',data:'Durée personnalisée',guarantee:''}
  assert.equal((await post(m,'/api/admin',{info:custom},admin)).status,200)
  const edited=await draft()
  assert.deepEqual(edited.suggested.sort(),['guarantee','transfers'])
  assert.deepEqual(edited.info,{...custom,guarantee:initial.info.guarantee,transfers:initial.info.transfers})
  assert.equal((await post(m,'/api/admin',{info:edited.info},admin)).status,200)
  const saved=await draft()
  assert.deepEqual(saved.info,edited.info)
  assert.deepEqual(saved.suggested,[])
  assert.deepEqual((await me()).info,{})
  const tester=cookie(await unlock(m,fakeTester))
  assert.deepEqual((await me(tester)).info,{})
  assert.equal((await call(m,'/api/admin',{cookies:tester})).status,405)
  assert.equal((await order('')).status,403)
  assert.equal(network.calls.length,0)
 }finally{await m.dispose()}
})
test('Les textes proposés ne sont publiés qu’après validation explicite du dossier complet',async()=>{
 const {m,network}=make('private',origin,shopConfig)
 try{
  const {admin,write,me,command}=await setShop(m,network)
  const draft=await json(await call(m,'/api/admin',{cookies:admin}))
  const {guarantee,data,transfers}=draft.info
  const info={...sellerInfo,guarantee,data,transfers}
  assert.equal((await post(m,'/api/admin',{info},admin)).status,200)
  assert.equal((await write({...command,info,authorized:false})).status,400)
  assert.deepEqual((await me()).info,{})
  assert(!network.calls.length)
  assert.equal((await write({...command,info})).status,200)
  assert.deepEqual((await me()).info,info)
 }finally{await m.dispose()}
})
test('Ventes sur le site : seules les informations publiées par le propriétaire sont visibles, sans compte mail',async()=>{
 const {m,network}=make('private',origin,shopConfig)
 try{
  const {admin,write,me,command,order}=await setShop(m,network)
  assert.equal((await call(m,'/owner?ventes=1',{cookies:admin})).headers.get('location'),'/#ventes')
  assert.match(await (await call(m,'/owner?ventes=1')).text(),/Gérer les ventes/)
  assert.equal((await write(command,'')).status,401)
  const tester=cookie(await unlock(m,fakeTester))
  assert.notEqual((await write(command,tester)).status,200)
  assert.equal((await write({...command,authorized:false})).status,400)
  assert.equal((await write({...command,info:{...sellerInfo,address:' '}})).status,400)
  assert.equal((await post(m,'/api/admin',{info:sellerInfo},admin)).status,200)
  assert.deepEqual((await me()).info,{})
  assert.equal((await order('')).status,403)
  assert.equal(network.calls.length,0)
  const published=await json(await write())
  assert(published.ok&&published.sales)
  const guest=await me()
  assert(guest.local&&guest.sales&&guest.whopLogin&&!guest.admin&&!guest.mail)
  assert.equal(guest.offerVersion,published.version)
  assert.deepEqual(guest.info,sellerInfo)
  assert(!(await me(admin)).sales)
  assert(!(await me(tester)).sales)
  assert.equal((await order(published.version,false)).status,409)
  assert.equal((await order('stale')).status,409)
  assert.equal((await post(m,'/api/buy',{agree:true,version:published.version},admin)).status,409)
  assert.equal((await write(command)).status,409)
  const before=await shopFlow(m,network,order,published.version)
  assert.equal((await write({open:false,revision:published.version})).status,200)
  assert(!(await me()).sales)
  assert.equal((await before()).headers.get('location'),'/#achat-indisponible')
  assert.equal((await order(published.version)).status,403)
  assert.deepEqual((await me()).info,sellerInfo)
  assert.equal((await call(m,'/api/checkout')).status,401)
  assert.equal(network.mail.length,0)
 }finally{await m.dispose()}
})
test('Acheter : Whop authentifie, héberge le paiement, puis renvoie un membre à son accès sans racheter',async()=>{
 const {m,network}=make('private',origin,shopConfig)
 try{
  const {me,write,order}=await setShop(m,network)
  const {version}=await json(await write())
  const back=await shopFlow(m,network,order,version)
  const checkout=await back()
  assert.equal(checkout.status,303)
  assert.equal(checkout.headers.get('location'),hosted.purchase_url)
  assert(!authCookie(checkout))
  assert.equal((await me()).profile,null)
  assert.equal((await back()).headers.get('location'),'/#connexion-erreur')
  network.member=mockMember()
  const next=await shopFlow(m,network,order,version)
  const existing=await next()
  assert.equal(existing.headers.get('location'),'/#compte-whop')
  const buyer=authCookie(existing)
  const account=await me(buyer)
  assert(account.profile.access&&account.profile.viaWhop&&account.sales)
  assert.equal(account.profile.phase,'trial')
  assert.equal((await post(m,'/api/buy',{version,agree:true},buyer)).status,409)
  assert(!network.calls.some(c=>c[2].includes('checkout_configurations')))
  assert.equal(network.mail.length,0)
 }finally{await m.dispose()}
})
test('Acheter : arrêt si le tarif, la disponibilité, la destination ou le montant réservé change',async()=>{
 const {m,network}=make('private',origin,shopConfig)
 try{
  const {write,order}=await setShop(m,network)
  network.offer.visibility='hidden'
  assert.equal((await write()).status,409)
  network.offer={...hosted}
  const {version}=await json(await write())
  for(const diff of [{renewal_price:9},{stock:0},{visibility:'hidden'},{purchase_url:'https://whop.com/checkout/plan_autre'},{purchase_url:'https://other.invalid/'}]){
   const back=await shopFlow(m,network,order,version)
   network.offer={...hosted,...diff}
   assert.equal((await back()).headers.get('location'),'/#achat-indisponible')
  }
  network.offer={...hosted}
  network.gross=Array.from({length:25},(_,i)=>({...mockPayment(),id:'pay_'+i}))
  const full=await shopFlow(m,network,order,version)
  assert.equal((await full()).headers.get('location'),'/#achat-indisponible')
  assert(!network.calls.some(c=>c[2].includes('checkout_configurations')))
 }finally{await m.dispose()}
})

test('Les formulaires de vente et de verrouillage conservent leur origine sans ouvrir les accès externes',async()=>{
 const {m,network}=make('private',origin,shopConfig)
 try{
  const path='/owner?ventes=1&lang=fr'
  const form=await call(m,path)
  assert.equal(form.status,401)
  assert.equal(form.headers.get('referrer-policy'),'same-origin')
  assert.match(await form.text(),/name="next" value="sales"/)
  const headers={'Content-Type':'application/x-www-form-urlencoded','Sec-Fetch-Mode':'navigate'}
  const submit=(key,source=origin)=>call(m,'/unlock',{method:'POST',headers:{...headers,Origin:source},body:new URLSearchParams({next:'sales',key,lang:'fr'}).toString()})
  for(const source of ['null','https://foreign.invalid']){
   const rejected=await submit(fakeOwner,source)
   assert.equal(rejected.status,403)
   assert(!rejected.headers.has('set-cookie'))
   const message=await rejected.text()
   assert.match(message,/Rouvrir COMEBACK/)
   assert(!message.includes(fakeOwner))
  }
  const retry=await submit('invalid')
  assert.equal(retry.status,401)
  assert.equal(retry.headers.get('referrer-policy'),'same-origin')
  assert.match(await retry.text(),/Code incorrect/)
  const success=await submit(fakeOwner)
  assert.equal(success.status,303)
  assert.equal(success.headers.get('location'),'/#ventes')
  assert.equal(success.headers.get('referrer-policy'),'no-referrer')
  const cookies=cookie(success)
  assert.equal((await call(m,'/',{cookies})).headers.get('referrer-policy'),'same-origin')
  const check=async()=>call(m,'/api/admin',{cookies})
  assert.equal((await check()).headers.get('referrer-policy'),'no-referrer')
  const lock=source=>call(m,'/lock',{method:'POST',headers:{...headers,Origin:source},cookies,body:''})
  assert.equal((await lock('null')).status,403)
  assert.equal((await check()).status,200)
  assert.equal((await lock(origin)).status,303)
  assert.equal((await check()).status,401)
  assert.equal(network.calls.length,0)
 }finally{await m.dispose()}
})
test('La page d’abonnement redirige directement vers le bon tarif sans authentifier ni ouvrir une séance',async()=>{
 const {m,network}=make('private',origin,shopConfig)
 try{
  const {me,write,admin}=await setShop(m,network)
  const go=(cookies='')=>call(m,'/abonnement',{cookies})
  assert.equal((await go()).headers.get('location'),'/#achat-indisponible')
  const {version}=await json(await write())
  const r=await go()
  assert.equal(r.status,303)
  assert.equal(r.headers.get('location'),hosted.purchase_url)
  assert(!authCookie(r))
  assert.equal((await go(cookie(r))).headers.get('location'),hosted.purchase_url)
  assert.equal((await go(admin)).headers.get('location'),hosted.purchase_url)
  assert.equal((await me()).profile,null)
  for(const diff of [{stock:0},{renewal_price:50},{trial_period_days:0},{visibility:'hidden'},{purchase_url:'https://other.invalid/'}]){
   network.offer={...hosted,...diff}
   assert.equal((await go()).headers.get('location'),'/#achat-indisponible')
  }
  network.offer={...hosted}
  network.gross=Array.from({length:25},(_,i)=>({...mockPayment(),id:'pay_'+i}))
  assert.equal((await go()).headers.get('location'),'/#achat-indisponible')
  assert(!network.calls.some(c=>c[2].includes('oauth')||c[2].includes('checkout_configurations')))
  assert.equal((await write({open:false,revision:version})).status,200)
 }finally{await m.dispose()}
})
