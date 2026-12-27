import fs from 'node:fs'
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
if(!subdomain||!cfg.assets.run_worker_first||cfg.vars.MODE!=='private'||cfg.vars.SALES!=='off'||cfg.preview_urls!==false||cfg.routes||cfg.name!=='comeback-prive-25')throw Error('Contrôle privé refusé')
const origin='https://'+cfg.name+'.'+subdomain+'.workers.dev'
const secrets={PRIVATE_DIGEST:env.PRIVATE_DIGEST||fs.readFileSync('private.sha256','utf8').trim()}
if(!/^[a-f0-9]{64}$/.test(secrets.PRIVATE_DIGEST))throw Error('Clé de test requise')
if(env.TESTER_DIGEST){if(!/^[a-f0-9]{64}$/.test(env.TESTER_DIGEST)||env.TESTER_DIGEST===secrets.PRIVATE_DIGEST)throw Error('Code testeur distinct requis');secrets.TESTER_DIGEST=env.TESTER_DIGEST}
for (const name of ['WHOP_CHECKOUT_API_KEY','WHOP_PRODUCTS_API_KEY','WHOP_WEBHOOK_SECRET','BREVO_API_KEY','MAIL_FROM']) if(env[name])secrets[name]=env[name]
const dir=fs.mkdtempSync(path.join(tmpdir(),'cb-')),file=path.join(dir,'secrets.json')
try{
 fs.writeFileSync(file,JSON.stringify(secrets),{mode:0o600})
 const r=spawnSync('./node_modules/.bin/wrangler',['deploy','--secrets-file',file],{env:{...env,CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false'},stdio:'inherit'})
 if(r.status!==0)throw Error('Échec du déploiement privé')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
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
   console.log('Icônes de notification accessibles sans session ; données et application verrouillées.')
   console.log('Accès privé OK. URL vérifiée '+origin)
   process.exit(0)
 }catch(e){if(n===9)throw e;await new Promise(r=>setTimeout(r,3500))}
}
