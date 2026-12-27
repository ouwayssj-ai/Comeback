// Run the actual production bundle on loopback before deploying. Only the
// anonymous bootstrap is mocked. No customer data, provider calls or secret env.
import {createServer} from 'node:http'
import {readFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,extname} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {guest} from '../server/discovery.js'

async function exercise(){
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
 const clickText=async (q,t)=>{
  for(let n=0;n<100;n++){
   const btn=[...document.querySelectorAll(q)].find(el=>el.textContent.trim()===t&&!el.disabled)
   if(btn){btn.click();await pause(80);return}
   await pause(40)
  }
  throw Error('Action absente '+t)
 }
 const fit=()=>{if(document.documentElement.scrollWidth>innerWidth+3||[...document.querySelectorAll('dialog[open]')].some(el=>el.scrollWidth>el.clientWidth+3))throw Error('Débordement sur écran mobile')}
 const result=msg=>fetch('/__result',{method:'POST',body:msg})
 const track=Number(sessionStorage.track||0)
 try{
  if(track===3)return result('OK')
  if(!sessionStorage.created){
   await wait('.offerHero .btn')
   if(one('.landing').innerText.includes('Connexion'))throw Error('Connexion privée affichée')
   fit()
   one('.offerHero .btn').click()
   one('.route.r'+track).click()
   await fill(await wait('.wizard input'),'Pilote')
   const form=await wait('.wizard form')
   fit()
   if(!form.checkValidity())throw Error('Formulaire invalide')
   form.requestSubmit()
   const action=await wait('.nextAction .btn')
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
   await clickText('.dash nav button','Planning')
   await wait('.sevenDays')
   fit()
   if(document.querySelectorAll('.task .tick[aria-pressed="true"]').length!==(track===2?2:1))throw Error('Sauvegarde perdue')
   one('.avatar').click()
   const details=await wait('.userProfile details')
   details.open=true
   if(!details.textContent.includes('Exporter ma progression'))throw Error('Profil incomplet')
   one('.danger').click()
   await wait('.row .danger')
   sessionStorage.track=String(track+1);sessionStorage.removeItem('created')
   one('.row .danger').click()
   return
  }
  location.reload()
 }catch(e){await result('Parcours '+track+' : '+e.message)}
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
  res.setHeader('content-type','application/json');return res.end(JSON.stringify(guest()))
 }
 if(path!=='/'&&!/^\/[a-zA-Z0-9._-]+$/.test(path)){res.writeHead(404);res.end();return}
 try{
  const file=path==='/'?'/index.html':path
  const body=await readFile('dist'+file)
  res.setHeader('content-type',types[extname(file)]||'application/octet-stream')
  res.end(path==='/'?body.toString().replace('</body>','<script>('+exercise.toString()+')()</script></body>'):body)
 }catch{res.writeHead(404);res.end()}
})
const profile=await mkdtemp(join(tmpdir(),'comeback-browser-'))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--disable-sync','--window-size=390,844','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port+'/'],{stdio:'ignore'})
const timeout=setTimeout(()=>finish('Délai dépassé'),65000)
child.on('error',()=>finish('Chrome absent'))
child.on('exit',code=>finish('Chrome a quitté avec le code '+code))
try{
 const message=await completed
 if(message!=='OK')throw Error('Test navigateur : '+message)
 console.log('Chrome : trois parcours, chrono, brouillon, enchaînement, ascension, planning, persistance et suppression OK')
}finally{
 clearTimeout(timeout)
 if(child.exitCode===null){child.kill();await once(child,'close').catch(()=>{})}
 server.closeAllConnections();server.close()
 await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200})
}
