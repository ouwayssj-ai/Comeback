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
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,text)
  el.dispatchEvent(new Event('input',{bubbles:true}));await pause(60)
 }
 const result=msg=>fetch('/__result',{method:'POST',body:msg})
 const track=Number(sessionStorage.track||0)
 try{
  if(track===3)return result('OK')
  if(!sessionStorage.created){
   await wait('.offerHero .btn')
   if(one('.landing').innerText.includes('Connexion'))throw Error('Connexion privée affichée')
   if(document.documentElement.scrollWidth>innerWidth+3)throw Error('Débordement sur l’accueil')
   one('.route.r'+track).click()
   await fill(await wait('.wizard input'),'Pilote')
   for(let n=0;n<(track===2?5:4);n++){
    const form=await wait('.wizard form')
    if(one('.wizard h2').textContent==='Ton business')await fill(form.querySelector('input'),'Projet test')
    if(!form.checkValidity())throw Error('Formulaire invalide '+n)
    form.requestSubmit()
    for(let i=0;i<80&&form.isConnected;i++)await pause(30)
    if(form.isConnected)throw Error('Étape bloquée '+n)
   }
   await wait('.todayList')
   const count=document.querySelectorAll('.todayList .tick').length
   if(count!==(track===2?2:1))throw Error('Nombre de missions '+count)
   one('.todayList details').open=true
   one('.todayList .tick').click()
   await wait('.climbDialog[open]')
   sessionStorage.created='yes'
  }else{
   await wait('.todayList .tick[aria-pressed="true"]')
   one('.avatar').click()
   await wait('.danger')
   if(!one('.dash').innerText.includes('Exporter ma progression'))throw Error('Profil incomplet')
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
 console.log('Chrome : Sport, Business, Total, première mission, ascension, rechargement, suppression OK')
}finally{
 clearTimeout(timeout)
 if(child.exitCode===null){child.kill();await once(child,'close').catch(()=>{})}
 server.closeAllConnections();server.close()
 await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200})
}
