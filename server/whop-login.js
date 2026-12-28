// Passwordless sign-in to an existing COMEBACK membership. No checkout or
// permission to change a Whop account is requested by this OAuth application.
import {createRemoteJWKSet,jwtVerify} from 'jose'
import {randomBytes,createHash} from 'node:crypto'
import {apiSync,id,memberOK,sha,whop} from './common.js'
import {destination,attachConsent,managed} from './store.js'
import {statusOf,syncAccess} from './sync.js'

const issuer='https://api.whop.com'
const keys=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks.json'))
const callback='/auth/whop/callback'
const lifespan=600
const proofCookie='__Host-cbo'
export const memberCookie='__Host-cbw'
const makeCookie=(key,value,max)=>key+'='+value+'; Path=/; Max-Age='+max+'; Secure; HttpOnly; SameSite=Lax'
const valueOf=(req,key)=>req.headers.get('Cookie')?.split(/;\s*/).find(v=>v.startsWith(key+'='))?.slice(key.length+1)
const redirect=(location,cookies=[])=>{
 const headers=new Headers({Location:location,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'})
 for(const c of cookies)headers.append('Set-Cookie',c)
 return new Response(null,{status:303,headers})
}
const finish=(hash,session)=>redirect('/#'+hash,[makeCookie(proofCookie,'',0),...(session?[makeCookie(memberCookie,session,30*86400)]:[])])
export const loginEnabled=e=>!!(apiSync(e)&&/^app_[a-zA-Z0-9]+$/.test(e.WHOP_CLIENT_ID||'')&&e.PUBLIC_ORIGIN===e.APP_ORIGIN&&e.APP_ORIGIN?.startsWith('https://'))
export const isLogin=path=>path==='/connexion'||path===callback
// The same script serves a separate, gated private workspace. Never forward a
// generic public API request, a gate, or a private login to the subscriber store.
const operations=new Set(['me','language','restore','logout','delete','export','state','ticket','push-test','subscribe','unsubscribe'])
export const publicAccount=(req,e,url)=>loginEnabled(e)&&url.origin===e.APP_ORIGIN&&(
 (isLogin(url.pathname)&&req.method==='GET')||
 (url.pathname.startsWith('/api/')&&operations.has(url.pathname.slice(5))&&/^[\w-]{32}$/.test(valueOf(req,memberCookie)||'')&&!valueOf(req,'__Host-cbg')))
export function initLogin(db){
 db.run('CREATE TABLE IF NOT EXISTS offer_consent(buyer TEXT PRIMARY KEY, version TEXT NOT NULL, created INTEGER NOT NULL)')
 db.run('CREATE TABLE IF NOT EXISTS auth_flow(binding TEXT PRIMARY KEY, state TEXT NOT NULL, verifier TEXT NOT NULL, nonce TEXT NOT NULL, deadline INTEGER NOT NULL, offer TEXT)')
 if(!db.run('PRAGMA table_info(auth_flow)').some(c=>c.name==='offer'))db.run('ALTER TABLE auth_flow ADD COLUMN offer TEXT')
}
export const whopAccount=a=>!!a&&a.hash===null&&a.email===null&&!!a.wid
export const signOut=()=>makeCookie(memberCookie,'',0)
export async function beginLogin(db,ip,offer=null){
 db.rate('login-whop:'+ip,15,600000)
 const binding=id(),state=id(),nonce=id(),verifier=randomBytes(48).toString('base64url')
 db.run('DELETE FROM auth_flow WHERE deadline<=?',Date.now())
 db.run('INSERT INTO auth_flow(binding,state,verifier,nonce,deadline,offer) VALUES(?,?,?,?,?,?)',sha(binding),sha(state),verifier,nonce,Date.now()+lifespan*1000,offer)
 await db.schedule()
 const params=new URLSearchParams({response_type:'code',client_id:db.env.WHOP_CLIENT_ID,
  redirect_uri:db.env.APP_ORIGIN+callback,scope:'openid',state,nonce,
  code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'})
 const url=issuer+'/oauth/authorize?'+params,cookie=makeCookie(proofCookie,binding,lifespan)
 if(offer)return Response.json({url},{headers:{'Set-Cookie':cookie}})
 return redirect(url,[cookie])
}
async function identify(env,code,proof){
 const response=await fetch(issuer+'/oauth/token',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(9000),
  headers:{'Content-Type':'application/json','Accept':'application/json'},
  body:JSON.stringify({grant_type:'authorization_code',code,redirect_uri:env.APP_ORIGIN+callback,client_id:env.WHOP_CLIENT_ID,code_verifier:proof.verifier})})
 if(!response.ok)throw Error('OAuth')
 // Never return, persist, or log access, identity or refresh tokens.
 const {id_token}=await response.json()
 const {payload:p}=await jwtVerify(id_token,keys,{algorithms:['ES256'],issuer,audience:env.WHOP_CLIENT_ID,
  requiredClaims:['sub','nonce','iat','exp'],maxTokenAge:600,clockTolerance:15})
 if(!/^user_[a-zA-Z0-9_]+$/.test(p.sub)||p.nonce!==proof.nonce||p.aud!==env.WHOP_CLIENT_ID||
   (p.azp&&p.azp!==env.WHOP_CLIENT_ID))throw Error('Identity')
 return p.sub
}
async function lookup(db,wid,ordering){
 const e=db.env
 const existing=db.first('SELECT * FROM accounts WHERE wid=?',wid)
 if(existing){
  if(!whopAccount(existing))throw Error('Use original sign-in')
  return existing
 }
 const list=await whop(e,'memberships?'+new URLSearchParams({account_id:e.WHOP_ACCOUNT,variant_id:e.WHOP_VARIANT,user_id:wid,first:'50'}))
 if(!Array.isArray(list?.data)||list.page_info?.has_next_page)throw Error('Incomplete')
 const eligible=m=>memberOK(m,e)&&m.user_id===wid&&['active','trialing'].includes(m.status)
 const matches=list.data.filter(eligible)
 if(!matches.length){
  if(ordering&&list.data.some(m=>!memberOK(m,e)||m.user_id!==wid||!['expired','canceled','completed'].includes(m.status)))throw Error('Pending order')
  return null
 }
 if(matches.length!==1)throw Error('Ambiguous')
 const m=await whop(e,'memberships/'+encodeURIComponent(matches[0].id))
 if(!eligible(m)||m.id!==matches[0].id||m.metadata?.customer_id!=null||m.metadata?.checkout_token!=null||
    !['paid','trial'].includes(statusOf(m,e,Date.now())))throw Error('Membership')
 // Do not register visitors without a membership. There is no email lookup,
 // password or recovery token on a Whop-only account.
 const created=Date.now(),uid=id()
 db.run('INSERT OR IGNORE INTO accounts(uid,created,accepted,wid,mid) VALUES(?,?,?,?,?)',
  uid,created,JSON.stringify({version:4,verified:created,method:'whop',trial:0}),wid,m.id)
 const account=db.first('SELECT * FROM accounts WHERE wid=?',wid)
 if(!whopAccount(account)||account.mid!==m.id)throw Error('Account')
 return account
}
export async function completeLogin(db,req,url,ip){
 db.rate('callback-whop:'+ip,24,600000)
 const binding=valueOf(req,proofCookie),query=url.searchParams,state=query.get('state')
 if(!binding||!state||state.length!==32||query.getAll('state').length!==1)return redirect('/#connexion-erreur')
 const proof=db.first('DELETE FROM auth_flow WHERE binding=? AND state=? AND deadline>? RETURNING *',sha(binding),sha(state),Date.now())
 if(!proof)return redirect('/#connexion-erreur')
 if(query.has('error'))return finish('connexion-annulee')
 const code=query.get('code')
 if(!code||code.length>4096||query.getAll('code').length!==1)return finish('connexion-erreur')
 try{
  const wid=await identify(db.env,code,proof)
  const account=await lookup(db,wid,!!proof.offer)
  if(!account&&proof.offer){
   const url=await destination(db,wid,proof.offer).catch(()=>null)
   if(!url)return finish('achat-indisponible')
   return redirect(url,[makeCookie(proofCookie,'',0)])
  }
  if(!account)return finish('sans-abonnement')
  // Only the normal server-side subscription and receipt checks grant access.
  const access=await syncAccess(db,account,{force:true})
  if(access&&managed(db.env))attachConsent(db,wid,account.uid)
  const raw=id(),now=Date.now()
  db.run('DELETE FROM sessions WHERE key=? OR until<=?',sha(valueOf(req,memberCookie)||''),now)
  db.run('INSERT INTO sessions VALUES(?,?,?)',sha(raw),account.uid,now+30*86400000)
  return finish('compte-whop',raw)
 }catch{return finish('connexion-erreur')}
}
