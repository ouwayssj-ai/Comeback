// Run the actual production bundle on loopback before deploying. Member and visitor
// fixtures are isolated to the test server. No customer data, provider calls or secret env.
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
 const quiz=async()=>{
  for(let step=1;step<=9;step++){
   const form=await wait('.quiz form')
   if(one('.jBar progress').value!==step||one('.fitNav,.dash,.session,.jMoves'))throw Error('Questionnaire initial '+step)
   if(step===1)document.querySelectorAll('.tiles button')[track].click()
   if(step===5)one('.jChips button').click()
   if(step===8)document.querySelectorAll('.tiles button')[1].click()
   if(step===9)await fill(one('input[autocomplete=nickname]'),'Pilote')
   await pause(50);fit()
   if(!form.checkValidity()||one('.jBottom .btn').disabled)throw Error('Question bloquée '+step)
   form.requestSubmit();await pause(80)
  }
  await wait('.fitAgenda')
  if(!one('.habit')||one('.session,.dash,.jMoves'))throw Error('Aperçu visiteur')
  one('.fitAgenda summary').click()
  if(!one('.fitAgenda details[open] p'))throw Error('Détail absent')
  one('.fitNav button').click();await wait('.fitHero')
 }
 const result=msg=>fetch('/__result',{method:'POST',body:msg})

 try{
  if(run===6){
   if(!location.search){
    localStorage.setItem('comeback:discovery:1',JSON.stringify({revision:1,began:Date.now(),state:{p:{name:'Legacy',mode:'sport',start:'2026-01-01',tz:'UTC',days:[1]},log:{},deals:[]}}))
    location.replace('/?shop=1');return
   }
   const link=await wait('.fitHead .buyDirect')
   if(link.getAttribute('href')!=='/abonnement'||link.getBoundingClientRect().bottom>innerHeight)throw Error('Abonnement non visible')
   if(one('.dash,.testClock,.session')||!one('.memberLogin'))throw Error('Accès visiteur')
   await quiz()
   document.querySelectorAll('.fitGoals button')[1].click();await pause(60)
   one('.fitDays button[aria-pressed=false]').click();await pause(60)
   one('.fitView0 .btn').click()
   await wait('.fitAgenda')
   if(document.querySelectorAll('.fitOn').length!==4||one('.session,.jMoves,.journey,.dash'))throw Error('Aperçu de semaine')
   fit()
   return result('OK')
  }
  if(!sessionStorage.created){
   if(!sessionStorage.member){
   await wait('.quiz .jPanel')
   const picker=await wait('.languagePicker select')
   picker.value=lang
   picker.dispatchEvent(new Event('change',{bubbles:true}))
   await pause(80)
   if(document.documentElement.lang!==lang||localStorage.getItem('comeback:language:1')!==lang)throw Error('Langue non enregistrée')
   await quiz()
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
    document.querySelectorAll('.fitNav button')[2].click()
    ;(await wait('.fitInstall')).click()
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
    one('.fitNav button').click();await wait('.fitHero')
   }
   const text=one('.fitApp').innerText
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
   if(one('.buyDirect,.dash,.journey,.testClock'))throw Error('Accès hors abonnement')
   if(track===0){
    location.hash='abonnement';await checkPlan()
    location.hash='cgv'
    const terms=await wait('.publicHelp')
    if(!terms.innerText.includes(lang==='en'?'14 days':'14 jours')||!terms.innerText.includes(lang==='en'?'three days of the charge':'trois jours suivant le débit'))throw Error('Conditions incomplètes')
    fit()
    one('dialog .iconbtn').click()
    await pause(80)
   }
   if(one('a[href*="/owner"]')||/business/i.test(text))throw Error('Ancien parcours affiché')
   fit()
   document.querySelectorAll('.fitGoals button')[track].click();await pause(80)
   await fetch('/__member',{method:'POST'})
   sessionStorage.member='yes';location.reload();return
   }
   const form=await wait('.journey form')
   const bar=one('.jBar progress')
   if(bar.value!==bar.max||!one('.jStats')||!one('.jMoves details')||!one('.habit').textContent.includes('Pilote'))throw Error('Réponses perdues')
   if(!one('.jPanel>p').textContent.includes((lang==='fr'?['Reprendre le sport','Renforcer mon corps','Gagner en endurance']:['Get back into exercise','Strengthen my body','Build endurance'])[track])&&lang==='fr')throw Error('Objectif non repris')
   fit()
   let requested=0
   Object.defineProperty(window,'Notification',{value:{permission:'default',requestPermission:async()=>{requested++;return track===0?'granted':'denied'}}})
   Object.defineProperty(window,'PushManager',{value:{}})
   Object.defineProperty(navigator,'serviceWorker',{value:{ready:Promise.resolve({pushManager:{getSubscription:async()=>null,subscribe:async()=>({toJSON:()=>({simulation:true})})}})}})
   if(track===2)one('.habit input').click()
   await pause(40)
   form.requestSubmit()
   const action=await wait('.nextAction .btn')
   await pause(160)
   if(requested!==(track===2?0:1))throw Error('Permission de notification incorrecte')
   const saved=await (await fetch('/api/me')).json()
   if(!!saved.profile.device!==(track===0))throw Error('Activation de notification incorrecte')
   if(one('.todayPage .buyDirect'))throw Error('Vente à un membre actif')
   if(lang==='en'&&/Écoute|Reprise|séance|Bonjour|mission du jour|projet/.test(one('.dash').innerText))throw Error('Traduction incomplète')
   fit()
   if(one('.upNext'))throw Error('Nombre de missions')
   one('.habit button').click()
   await wait('.habit button[aria-pressed=true]')
   action.click()
   {
    await wait('.session .guidedClock')
    fit()
    if(one('.session input')||one('.session').textContent.includes('Étape suivante'))throw Error('Bilan affiché avant le départ')
    await clickText('.session button','Démarrer la séance')
    await clickText('.session button','Pause')
    await clickText('.session button','Reprendre')
    await clickText('.session button','Terminer ma séance')
    await clickText('.session button','Valider ma séance')
    await wait('.climbDialog[open]')
   }
   await clickText('.climbDialog button','Retour à ma journée')
   await clickText('.nextAction button','Voir mes progrès')
   await wait('.statLine')
   if(one('.statLine strong').textContent!=='1')throw Error('Mauvais nombre de missions')
   sessionStorage.created='yes'
  }else{
   await wait('.habit button[aria-pressed=true]')
   await clickText('.nextAction button','Voir mes progrès')
   if(document.documentElement.lang!==lang)throw Error('Langue perdue au rechargement')
   await clickText('.dash nav button','Planning')
   await wait('.sevenDays')
   fit()
   if(document.querySelectorAll('.task .tick[aria-pressed="true"]').length!==1)throw Error('Sauvegarde perdue')
   one('.avatar').click()
   await wait('.inner details')
   if(!one('.inner a[href*="whop.com"]'))throw Error('Gestion manquante')
   await fetch('/__reset',{method:'POST'})
   sessionStorage.run=String(run+1);sessionStorage.removeItem('created');sessionStorage.removeItem('member')
   location.reload()
   return
  }
  location.reload()
 }catch(e){await result('Parcours '+lang+' '+track+' : '+e.message)}
}

const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.webmanifest':'application/manifest+json'}
let finish,profile=null
const completed=new Promise(resolve=>{finish=resolve})
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 if(path==='/__result'&&req.method==='POST'){
  let data='';for await(const chunk of req)data+=chunk
  res.end();finish(data);return
 }
 if(path==='/__member'||path==='/__reset'){
  profile=path==='/__reset'?null:{viaWhop:true,access:true,phase:'trial',endsAt:Date.now()+86400000,tickets:[],manage:'https://whop.com/@me/settings/orders/',state:null,revision:0}
  return res.end('ok')
 }
 if(path.startsWith('/api/')){
  res.setHeader('content-type','application/json')
  if(path==='/api/subscribe'&&profile?.state&&req.method==='POST'){
   let buf='';for await(const chunk of req)buf+=chunk
   if(!JSON.parse(buf).sub.simulation)finish('Test push invalide')
   profile.device=true
   return res.end(JSON.stringify({ok:true}))
  }
  if(path==='/api/state'&&profile&&req.method==='POST'){
   let buf='';for await(const chunk of req)buf+=chunk
   profile.state=JSON.parse(buf).state
   if(profile.state.p.barrier!==1||profile.state.p.name!=='Pilote'||profile.state.p.reminders.length!==4)finish('Préférences perdues')
   return res.end(JSON.stringify({revision:++profile.revision}))
  }
  if(path!=='/api/me'||req.method!=='GET')finish('Unexpected server operation')
  return res.end(JSON.stringify({...guest(),pub:'AQID',whopLogin:true,local:!profile,profile,...(profile||req.headers.referer?.includes('?shop=1')?{sales:true,whopTrial:true,offerVersion:'test'}:{})}))
 }
 if(path!=='/'&&!/^\/[a-zA-Z0-9._-]+$/.test(path)){res.writeHead(404);res.end();return}
 try{
  const file=path==='/'?'/index.html':path
  const body=await readFile('dist'+file)
  res.setHeader('content-type',types[extname(file)]||'application/octet-stream')
  res.end(path==='/'?body.toString().replace('</body>','<script>('+exercise.toString()+')('+JSON.stringify(contact.support)+')</script></body>'):body)
 }catch{res.writeHead(404);res.end()}
})
const browserDir=await mkdtemp(join(tmpdir(),'comeback-browser-'))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--disable-sync','--window-size=390,844','--user-data-dir='+browserDir,'http://127.0.0.1:'+server.address().port+'/'],{stdio:'ignore'})
const timeout=setTimeout(()=>finish('Délai dépassé'),105000)
child.on('error',()=>finish('Chrome absent'))
child.on('exit',code=>finish('Chrome a quitté avec le code '+code))
try{
 const message=await completed
 if(message!=='OK')throw Error('Test navigateur : '+message)
 console.log('Chrome : trois objectifs sportifs FR + EN, abonnement, lien direct, paiement fermé en découverte, langue, installation, support, résiliation, rétractation, chrono, choix des exercices, ascension, planning, persistance et accès membre OK')
}finally{
 clearTimeout(timeout)
 if(child.exitCode===null){child.kill();await once(child,'close').catch(()=>{})}
 server.closeAllConnections();server.close()
 await rm(browserDir,{recursive:true,force:true,maxRetries:4,retryDelay:200})
}
