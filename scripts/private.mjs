import fs from 'node:fs'
import {contact,orders} from '../src/contact.js'
import {checkWhop} from './whop-check.mjs'
import {readBudget} from '../server/budget.js'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import path from 'node:path'
const env=process.env
if(!env.CLOUDFLARE_API_TOKEN) throw Error('Autorisation Cloudflare absente')
const cf=async p=>{
 const r=await fetch('https://api.cloudflare.com/client/v4/'+p,{headers:{Authorization:'Bearer '+env.CLOUDFLARE_API_TOKEN}})
 const v=await r.json()
 if(!v.success) throw Error('API Cloudflare '+v.errors?.[0]?.code)
 return v.result
}
const accounts=await cf('accounts?per_page=50')
if(accounts.length!==1)throw Error('Compte ambigu')
const account=accounts[0].id
const {subdomain}=await cf('accounts/'+account+'/workers/subdomain')
const cfg=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'))
if(!subdomain||!cfg.assets.run_worker_first||cfg.vars.MODE!=='private'||cfg.vars.SALES!=='managed'||cfg.preview_urls!==false||cfg.routes||cfg.name!=='comeback-prive-25')throw Error('Contrôle privé refusé')
const site=cfg.vars.PUBLIC_ORIGIN
if(site!=='https://comebackappio.com')throw Error('Domaine non reconnu')
const origin='https://'+cfg.name+'.'+subdomain+'.workers.dev'
const secrets={PRIVATE_DIGEST:env.PRIVATE_DIGEST||fs.readFileSync('private.sha256','utf8').trim()}
if(!/^[a-f0-9]{64}$/.test(secrets.PRIVATE_DIGEST))throw Error('Clé de test requise')
if(env.TESTER_DIGEST){if(!/^[a-f0-9]{64}$/.test(env.TESTER_DIGEST)||env.TESTER_DIGEST===secrets.PRIVATE_DIGEST)throw Error('Code testeur distinct requis');secrets.TESTER_DIGEST=env.TESTER_DIGEST}
for (const name of ['WHOP_CHECKOUT_API_KEY','WHOP_PRODUCTS_API_KEY','WHOP_WEBHOOK_SECRET','RESEND_API_KEY','BREVO_API_KEY','MAIL_FROM']) if(env[name])secrets[name]=env[name]
if(secrets.RESEND_API_KEY&&!secrets.MAIL_FROM)secrets.MAIL_FROM='notifications@envoi.comebackappio.com'
console.log('Préparation commerciale (lecture seule)',JSON.stringify(await checkWhop(cfg.vars,secrets)))
// Read-only preflight with the actual application credentials. Do not log
// amounts, payloads, names, IDs, secrets, or any of the payment links.
try{
 await readBudget({...cfg.vars,...secrets})
 console.log('Contrôle Whop du plafond et des abonnements disponible.')
}catch{console.log('Contrôle Whop du plafond indisponible. Les nouvelles commandes resteront bloquées.')}
const dir=fs.mkdtempSync(path.join(tmpdir(),'cb-')),file=path.join(dir,'secrets.json')
try{
 fs.writeFileSync(file,JSON.stringify(secrets),{mode:0o600})
 const r=spawnSync('./node_modules/.bin/wrangler',['deploy','--secrets-file',file],{env:{...env,CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false'},stdio:'inherit'})
 if(r.status!==0)throw Error('Échec du déploiement privé')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
const publicCheck=async()=>{
 const get=path=>fetch(site+path,{redirect:'manual',signal:AbortSignal.timeout(9000)})
 const page=await get('/')
 if(page.status!==200||!page.headers.get('content-type')?.includes('text/html')||!(await page.text()).includes('src="/app.js"'))throw Error('Page publique absente '+page.status)
 const profile=await get('/api/me')
 if(!profile.ok||profile.headers.has('set-cookie')||!profile.headers.get('cache-control')?.includes('no-store'))throw Error('Démarrage visiteur indisponible')
 const v=await profile.json()
 if(v.whopLogin!==true||v.local!==true||v.admin!==false||typeof v.sales!=='boolean'||v.profile!==null||typeof v.offerVersion!=='string')throw Error('Profil public incorrect')
 if(v.offerVersion){
  if(!/^[a-zA-Z0-9_-]{32}$/.test(v.offerVersion)||!v.info?.company||!v.info?.support||!v.info?.address||!v.info?.mediator)throw Error('Informations publiées incomplètes')
 }else if(v.sales||Object.keys(v.info).length)throw Error('Brouillon public ou achat avant publication')
 const setup=await get('/owner?ventes=1')
 if(setup.status!==401||!(await setup.text()).includes('value="sales"'))throw Error('Console des ventes indisponible')
 if(setup.headers.get('referrer-policy')!=='same-origin'||page.headers.get('referrer-policy')!=='same-origin')throw Error('Origine des formulaires non conservée')
 console.log('Formulaires de connexion et de verrouillage vérifiés sur le domaine public.')
 console.log('Accès propriétaire vérifié. Ventes sur le site : '+(v.sales?'ouvertes':v.offerVersion?'suspendues':'informations du vendeur non publiées'))
 if(v.sales){
  const checkout=await fetch(site+'/abonnement',{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(15000)})
  const location=checkout.headers.get('location')
  if(checkout.status!==303||!(location==='/#achat-indisponible'||location==='https://whop.com/checkout/'+cfg.vars.WHOP_VARIANT))throw Error('Destination de vente incorrecte')
  console.log(location.startsWith('https:')?'Redirection directe vers la commande Whop vérifiée.':'Commande Whop indisponible, contrôle de disponibilité actif.')
  // Exercise the real order endpoint without agreeing, reserving stock or beginning a purchase.
  const refused=await fetch(site+'/api/buy',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(9000),
   headers:{Origin:site,'Content-Type':'application/json'},body:JSON.stringify({version:v.offerVersion,agree:false})})
  if(refused.status!==409||!(await refused.json()).error?.includes('conditions'))throw Error('Contrôle du consentement Whop indisponible')
  console.log('Commande Whop en ligne, refus sans consentement vérifié.')
 }
 const auth=await get('/connexion')
 const target=new URL(auth.headers.get('location')||'/',site)
 if(auth.status!==303||target.origin!=='https://api.whop.com'||target.pathname!=='/oauth/authorize'||target.searchParams.get('redirect_uri')!==site+'/auth/whop/callback'||target.searchParams.get('scope')!=='openid'||target.searchParams.get('client_id')!==cfg.vars.WHOP_CLIENT_ID||target.searchParams.get('code_challenge_method')!=='S256'||!auth.headers.get('set-cookie')?.includes('HttpOnly'))throw Error('Redirection Whop non vérifiée')
 console.log('Connexion Whop en ligne, redirection vérifiée sans connexion ni achat.')
 for(const [path,type] of Object.entries({'/app.js':'javascript','/app.css':'css','/sw.js':'javascript','/hero.webp':'image/webp','/launch.webp':'image/webp','/app.webmanifest':'json','/app-en.webmanifest':'json','/mark.svg':'image/svg','/badge-v4.png':'image/png','/maskable-v4-512.png':'image/png'})){
  const r=await get(path)
  if(r.status!==200||!r.headers.get('content-type')?.includes(type))throw Error('Ressource invalide '+path+' '+r.status)
  if(path==='/app.js'){
   const app=await r.text()
   if(![contact.support,orders,'#resiliation','#retractation','#remboursement','#support'].every(v=>app.includes(v)))throw Error('Mise à jour des accès au support en attente')
   if(!['#abonnement','planEntry','planSheet','planClosed','whopOrder','admin-shop','/connexion','#cgv','whopConnect'].every(v=>app.includes(v))||/abonnement facultatif|optional subscription/i.test(app))throw Error('Mise à jour de l’abonnement en attente')
   if(!['#confidentialite','365 jours','24 heures','seller-','LEGIARTI000045981322'].every(v=>app.includes(v)))throw Error('Mise à jour des informations de confidentialité en attente')
   if(app!==fs.readFileSync('dist/app.js','utf8'))throw Error('La version publiée ne correspond pas encore à la version testée')
   console.log('Formulaire vendeur et textes de confidentialité présents dans la version en ligne.')
   console.log('Application publique identique au fichier testé, abonnement et support disponibles.')
  }else await r.body?.cancel()
 }
 for(const path of ['/owner','/api/admin','/api/checkout','/api/export']){
  const r=await get(path)
  if(r.status!==401||!r.headers.get('cache-control')?.includes('no-store'))throw Error('Contrôle privé non validé '+path+' '+r.status)
 }
 console.log('Domaine HTTPS vérifié '+site+' : page, ressources, installation, visiteur sans données, administration et paiement sans compte verrouillés.')
}
for(let n=0;n<10;n++){
 try{
   for(const p of ['/','/index.html','/hero.webp','/launch.webp','/mountain.webp','/dawn.webp','/climb-ridge.webp','/mark.svg','/app.js','/api/me','/api/checkout','/app.webmanifest']){
    const r=await fetch(origin+p,{redirect:'manual'})
    if(r.status!==401||!r.headers.get('cache-control')?.includes('no-store')) throw Error('Verrou non vérifié '+p+' '+r.status)
   }
   for(const p of ['/badge-v4.png','/icon-v4-192.png','/icon-v4-512.png','/maskable-v4-512.png']){
    const r=await fetch(origin+p)
    if(r.status!==200||!r.headers.get('content-type')?.includes('image/png')) throw Error('Image de notification inaccessible '+p+' '+r.status)
   }
   await publicCheck()
   console.log('Icônes accessibles, données isolées et accès workers.dev privé.')
   console.log('Accès privé OK. URL vérifiée '+origin)
   process.exit(0)
 }catch(e){if(n===9)throw e;await new Promise(r=>setTimeout(r,3500))}
}
