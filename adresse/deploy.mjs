import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {inspect} from './inspect.mjs'
import {setTimeout as wait} from 'node:timers/promises'

const config=JSON.parse(readFileSync('adresse/wrangler.jsonc','utf8'))
const main=JSON.parse(readFileSync('wrangler.jsonc','utf8'))
const origin='https://comeback.ouwayssj.workers.dev'
const original='https://comeback-prive-25.ouwayssj.workers.dev'
if(config.name!=='comeback'||config.vars.PUBLIC_ORIGIN!==origin||config.services.length!==1||
   config.services[0].service!=='comeback-prive-25'||config.main!=='bridge.js'||
   config.preview_urls!==false||config.routes||config.assets||
   main.vars.MODE!=='private'||main.vars.SALES!=='off'||main.name!==config.services[0].service)
  throw Error('Configuration privée requise')

async function verify(url){
 for(const path of ['/','/index.html','/app.js','/app.webmanifest','/dawn.webp','/api/me','/api/checkout']){
   const response=await fetch(url+path,{redirect:'manual',signal:AbortSignal.timeout(8000)})
   if(response.status!==401||!response.headers.get('cache-control')?.includes('no-store'))
     throw Error('Verrou non vérifié '+path+' '+response.status)
   if(!path.slice(1)&&!(await response.text()).includes('Accès privé')) throw Error('Page privée absente')
 }
 const check=await fetch(url+'/unlock',{method:'POST',headers:{Origin:url},body:new URLSearchParams({key:'adresse-verification-invalide'}),redirect:'manual'})
 if(check.status!==401||check.headers.has('set-cookie'))throw Error('Contrôle du formulaire refusé '+check.status)
}

const {account,available}=await inspect()
await verify(original)
if (available) {
 const run=spawnSync('./node_modules/.bin/wrangler',['deploy','--config','adresse/wrangler.jsonc'],{stdio:'inherit',env:{...process.env,CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false'}})
 if(run.status!==0) throw Error('Adresse indisponible')
} else {
 console.log('ADR-nom déjà utilisé, contrôle uniquement. Aucun remplacement.')
}
for(let n=0;n<10;n++){
 try{
   await verify(origin)
   console.log('ADR-URL vérifiée',origin)
   break
 }catch(e){if(n===9)throw e;await wait(3000)}
}
