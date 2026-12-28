// Run the actual production bundle on loopback before deploying. Only the
// anonymous bootstrap is mocked. No customer data, provider calls or secret env.
import {createServer} from 'node:http'
import {readFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,extname} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {guest} from '../server/discovery.js'
import {contact} from '../src/contact.js'

async function exercise(supportEmail){
 const pause=n=>new Promise(r=>setTimeout(r,n))
 const one=q=>document.querySelector(q)
 const wait=async q=>{
  for(let n=0;n<150;n++){const el=one(q);if(el)return el;await pause(40)}
  throw Error('Écran absent '+q)
 }
 const fill=async(el,text)=>{
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,text)
  el.dispatchEvent(new Event('input',{bubbles:true}));await pause(60)
 }
 const run=Number(sessionStorage.run||0),track=run%3
 const lang=run<3?'fr':'en'
 const labels={
  'Démarrer la séance':'Start workout','Pause':'Pause','Reprendre':'Resume',
  'Terminer ma séance':'Finish workout','Valider ma séance':'Complete workout',
  'Ouvrir ma mission Business':'Open my Business mission',
  'Enregistrer le brouillon et quitter':'Save draft and exit',
  'Reprendre mon brouillon':'Resume my draft','Valider la mission':'Complete mission',
  'Retour à ma journée':'Back to today','Voir mes progrès':'View my progress','Planning':'Schedule'
 }
 const clickText=async (q,label)=>{
  const t=lang==='fr'?label:labels[label]
  for(let n=0;n<100;n++){
   const btn=[...document.querySelectorAll(q)].find(el=>el.textContent.trim()===t&&!el.disabled)
   if(btn){btn.click();await pause(80);return}
   await pause(40)
  }
  throw Error('Action absente '+t)
 }
 const fit=()=>{if(document.documentElement.scrollWidth>innerWidth+3||[...document.querySelectorAll('dialog[open]')].some(el=>el.scrollWidth>el.clientWidth+3))throw Error('Débordement sur écran mobile')}
 const result=msg=>fetch('/__result',{method:'POST',body:msg})

 try{
  if(run===6)return result('OK')
  if(!sessionStorage.created){
   await wait('.offerHero .btn')
   const picker=await wait('.languagePicker select')
   picker.value=lang
   picker.dispatchEvent(new Event('change',{bubbles:true}))
   await pause(80)
   if(document.documentElement.lang!==lang||localStorage.getItem('comeback:language:1')!==lang)throw Error('Langue non enregistrée')
   if(track===0){
    for(const key of ['resiliation','retractation','remboursement','support']){
     location.hash=key
     const panel=await wait('.publicHelp')
     if(!panel.innerText.includes(supportEmail))throw Error('Assistance absente')
     if(key==='resiliation'&&one('.supportPortal a')?.href!=='https://whop.com/@me/settings/orders/')throw Error('Portail Whop absent')
     if(key==='retractation'&&!panel.innerText.includes(lang==='en'?'14 days':'14 jours'))throw Error('Délai absent')
     fit()
     one('dialog .iconbtn').click()
     await pause(90)
    }
    const manifest=await (await fetch(one('link[rel=manifest]').href)).json()
    if(manifest.lang!==lang||manifest.id!=='/'||manifest.scope!=='/'||manifest.display!=='standalone')throw Error('Manifeste incorrect')
    one('.actions button.outline').click()
    await wait('.installGuide')
    const devices=one('.deviceLine select')
    // A native browser prompt takes priority when the platform offers it.
    if(devices)for(const [index,browser] of [[0,'Chrome'],[1,'Safari']]){
     devices.value=String(index)
     devices.dispatchEvent(new Event('change',{bubbles:true}))
     await pause(80)
     if(!one('.installSteps').innerText.includes(browser)||document.querySelectorAll('.installSteps li').length!==3)throw Error('Étapes d’installation incorrectes')
     fit()
    }
    one('dialog[open] .iconbtn').click()
    await pause(80)
   }
   const text=one('.landing').innerText
   if(!text.includes(lang==='en'?'€3.99':'3,99 €'))throw Error('Prix absent')
   if(/abonnement facultatif|optional subscription/i.test(text))throw Error('Ancien tarif encore affiché')
   if(!one('#tarif .planClosed a[href="/connexion"]')||one('#tarif a[href*="/checkout/"]'))throw Error('Paiement actif pendant la découverte')
   const checkPlan=async()=>{
    const sheet=await wait('dialog .planSheet')
    if(!sheet.querySelector('.planClosed a[href="/connexion"]')||sheet.querySelector('a[href*="/checkout/"]'))throw Error('Paiement sans compte')
    if(!sheet.innerText.includes(lang==='en'?'€3.99':'3,99 €')||!sheet.innerText.includes(lang==='en'?'30 days':'30 jours'))throw Error('Offre incomplète')
    fit()
    one('dialog .iconbtn').click()
    await pause(80)
   }
   one('.offerHero .planEntry').click()
   await checkPlan()
   if(track===0){
    location.hash='abonnement';await checkPlan()
    location.hash='cgv'
    const terms=await wait('.publicHelp')
    if(!terms.innerText.includes(lang==='en'?'14 days':'14 jours')||!terms.innerText.includes(lang==='en'?'three days of the charge':'trois jours suivant le débit'))throw Error('Conditions incomplètes')
    fit()
    one('dialog .iconbtn').click()
    await pause(80)
   }
   if(!one('.offerHero .btn').textContent.includes(lang==='en'?'Build my program':'Créer mon programme'))throw Error('Langue incorrecte')
   if(one('.actions>button:not(.outline):not(.hamb)')||one('a[href*="/owner"]'))throw Error('Connexion privée affichée')
   fit()
   one('.offerHero .btn').click()
   one('.route.r'+track).click()
   const count=[8,7,11][track]
   for(let step=1;step<=count;step++){
    const form=await wait('.journey form')
    const bar=one('.jBar progress')
    if(bar.value!==step||bar.max!==count)throw Error('Étape incorrecte '+step)
    if(step===count-1)await fill(await wait('.journey input[autocomplete=nickname]'),'Pilote')
    if(step===count){
     if(!one('.jStats')||document.querySelectorAll('.jWeek button').length!==7)throw Error('Planning absent')
     if(document.querySelectorAll('.jTask').length!==(track===2?2:1))throw Error('Aperçu incomplet')
     if(track!==1)one('.jMoves>summary').click()
    }
    fit()
    if(!form.checkValidity()||one('.jBottom .btn').disabled)throw Error('Formulaire invalide '+step)
    form.requestSubmit()
    await pause(80)
   }
   const action=await wait('.nextAction .btn')
   one('.todayPage .planEntry').click()
   await checkPlan()
   if(lang==='en'&&/Écoute|Reprise|séance|Bonjour|mission du jour|projet/.test(one('.dash').innerText))throw Error('Traduction incomplète')
   fit()
   if(!!one('.upNext')!==(track===2))throw Error('Nombre de missions')
   action.click()
   if(track!==1){
    await wait('.session .guidedClock')
    fit()
    if(one('.session input')||one('.session').textContent.includes('Étape suivante'))throw Error('Bilan affiché avant le départ')
    await clickText('.session button','Démarrer la séance')
    await clickText('.session button','Pause')
    await clickText('.session button','Reprendre')
    await clickText('.session button','Terminer ma séance')
    await clickText('.session button','Valider ma séance')
    await wait('.climbDialog[open]')
    if(track===2)await clickText('.climbDialog button','Ouvrir ma mission Business')
   }
   if(track!==0){
    const text=await wait('.bizSession textarea')
    if(!one('.bizSession .btn').disabled)throw Error('Validation d’une réponse vide')
    await fill(text,'Première idée')
    fit()
    await clickText('.bizSession button','Enregistrer le brouillon et quitter')
    await clickText('.nextAction button','Reprendre mon brouillon')
    if((await wait('.bizSession textarea')).value!=='Première idée')throw Error('Brouillon perdu')
    await clickText('.bizSession button','Valider la mission')
   }
   await wait('.climbDialog[open]')
   await clickText('.climbDialog button','Retour à ma journée')
   await clickText('.nextAction button','Voir mes progrès')
   await wait('.statLine')
   if(one('.statLine strong').textContent!==(track===2?'2':'1'))throw Error('Mauvais nombre de missions')
   sessionStorage.created='yes'
  }else{
   await clickText('.nextAction button','Voir mes progrès')
   if(document.documentElement.lang!==lang)throw Error('Langue perdue au rechargement')
   await clickText('.dash nav button','Planning')
   await wait('.sevenDays')
   fit()
   if(document.querySelectorAll('.task .tick[aria-pressed="true"]').length!==(track===2?2:1))throw Error('Sauvegarde perdue')
   one('.avatar').click()
   const details=await wait('.userProfile details')
   if(!one('.userProfile .planEntry'))throw Error('Abonnement absent du profil')
   details.open=true
   if(!details.textContent.includes(lang==='fr'?'Exporter ma progression':'Export my progress'))throw Error('Profil incomplet')
   one('.danger').click()
   await wait('.row .danger')
   sessionStorage.run=String(run+1);sessionStorage.removeItem('created')
   one('.row .danger').click()
   return
  }
  location.reload()
 }catch(e){await result('Parcours '+lang+' '+track+' : '+e.message)}
}

const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.webmanifest':'application/manifest+json'}
let finish
const completed=new Promise(resolve=>{finish=resolve})
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 if(path==='/__result'&&req.method==='POST'){
  let data='';for await(const chunk of req)data+=chunk
  res.end();finish(data);return
 }
 if(path.startsWith('/api/')){
  if(path!=='/api/me'||req.method!=='GET')finish('Unexpected server operation')
  res.setHeader('content-type','application/json');return res.end(JSON.stringify({...guest(),whopLogin:true}))
 }
 if(path!=='/'&&!/^\/[a-zA-Z0-9._-]+$/.test(path)){res.writeHead(404);res.end();return}
 try{
  const file=path==='/'?'/index.html':path
  const body=await readFile('dist'+file)
  res.setHeader('content-type',types[extname(file)]||'application/octet-stream')
  res.end(path==='/'?body.toString().replace('</body>','<script>('+exercise.toString()+')('+JSON.stringify(contact.support)+')</script></body>'):body)
 }catch{res.writeHead(404);res.end()}
})
const profile=await mkdtemp(join(tmpdir(),'comeback-browser-'))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--disable-sync','--window-size=390,844','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port+'/'],{stdio:'ignore'})
const timeout=setTimeout(()=>finish('Délai dépassé'),105000)
child.on('error',()=>finish('Chrome absent'))
child.on('exit',code=>finish('Chrome a quitté avec le code '+code))
try{
 const message=await completed
 if(message!=='OK')throw Error('Test navigateur : '+message)
 console.log('Chrome : trois parcours FR + EN, abonnement, lien direct, paiement fermé en découverte, langue, installation, support, résiliation, rétractation, chrono, brouillon, enchaînement, ascension, planning, persistance et suppression OK')
}finally{
 clearTimeout(timeout)
 if(child.exitCode===null){child.kill();await once(child,'close').catch(()=>{})}
 server.closeAllConnections();server.close()
 await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200})
}
