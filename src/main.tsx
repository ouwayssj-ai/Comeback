import {Subscription,SignInResult} from './subscription'
import {supportPage} from './contact.js'
import {tr,applyLanguage,initialLanguage,languageKey,supported,missionTitle} from './locale.js'
import {GuestDaily,CalendarReminder,GuestInfo,localStore} from './guest'
import {readSetup,loadLocal,localProfile,writeLocal,storageKey} from './discovery.js'
import {QueuePanel} from './availability'
import {ReliefCard} from './summit'
import {Offer,Message} from './studio'
import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Context,Dialog,Auth,Backup,api,Install,Logo} from './ui'
import {Landing,Wizard,Preview} from './start'
import {Dash,Session,Custom,Journal,Letter,Deal} from './dash'
import {Admin,Reminders,Account,Pay} from './settings'
import {Legal} from './legal'
import {day,tasks,ascentProgress} from './plan'
import './app.css'
import './motion.css'
import './refine.css'
import './guide.css'
import './journey.css'
import './sport.css'
import {Celebration} from './ascent'
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
const resetKey=location.hash.startsWith('#reset=')?location.hash.slice(7):''
const verifyKey=location.hash.startsWith('#verify=')?location.hash.slice(8):''
const emailLanguage=new URLSearchParams(location.search).get('lang')
if(resetKey||verifyKey)history.replaceState(null,'','/')
const initial=applyLanguage((resetKey||verifyKey)&&supported(emailLanguage)?emailLanguage:initialLanguage(k=>localStorage.getItem(k),navigator.language),false)
function App(){
 const [lang,setLang]=useState(initial)
 const changeLanguage=(value:string)=>{
  if(!supported(value))return
  setLang(applyLanguage(value))
  if(app?.profile&&!app.local)api('language',{lang:value}).catch(()=>notify(tr('Langue enregistrée sur cet appareil uniquement.')))
 }
 useEffect(()=>{
  const sync=(e:StorageEvent)=>{if(e.key===languageKey&&supported(e.newValue))setLang(applyLanguage(e.newValue,false))}
  window.addEventListener('storage',sync)
  return ()=>window.removeEventListener('storage',sync)
 },[])
 const [app,set]=useState<any>(),[mode,setMode]=useState('sport'),[tab,page]=useState('Aujourd’hui'),[selected,date]=useState(''),[historyStack,push]=useState<any[]>(verifyKey?[['verify',null]]:resetKey?[['reset',null]]:[]),[toast,msg]=useState(''),[offline,down]=useState(false),[,clock]=useState(0)
 const [climb,showClimb]=useState<any>(null)
 const [visitor,preview]=useState(false)
 const showPreview=(enabled=true)=>{preview(enabled);push([]);window.scrollTo({top:0,behavior:'instant'})}
 const busy=useRef(false),timer=useRef<any>(null)
 const firstLoad=useRef(true)
 const openHelp=(v=app)=>{
  const result=location.hash
  if(result==='#ventes'&&v.admin){
   history.replaceState(null,'',location.pathname+location.search)
   push([['admin',null]])
   return
  }
  if(v.whopLogin&&['#compte-whop','#achat-indisponible','#connexion-erreur','#connexion-annulee','#sans-abonnement'].includes(result)){
   history.replaceState(null,'',location.pathname+location.search)
   if(result==='#compte-whop'&&v.profile?.viaWhop){
    if(v.profile.access)notify(tr("Bienvenue dans COMEBACK. Ton accès Whop est confirmé."))
   }else push([['whopResult',result]])
   return
  }
  if(location.hash==='#retour'&&v.whopLogin&&v.local){
   history.replaceState(null,'',location.pathname+location.search)
   push([['subscription',null]])
   return
  }
  if(location.hash==='#retour'&&v.whopTrial&&!v.local&&!v.profile){
   push(stack=>stack.length?stack:[['login',null]])
   return
  }
  if(location.hash==='#abonnement'){
   history.replaceState(null,'',location.pathname+location.search)
   // Signed-in customers without access are already on the checkout screen.
   if(!v.local&&v.profile&&!v.profile.access)return
   push(stack=>stack.length?stack:[['subscription',null]])
   return
  }
  const name=supportPage(location.hash)
  if(!name)return
  history.replaceState(null,'',location.pathname+location.search)
  push(stack=>[...stack,['legal',name]])
 }
 const discoveryProfile=v=>{
  try{
   v.profile=localProfile(loadLocal(localStore()))
  }catch{
   v.temporary=true;v.profile=localProfile(loadLocal(localStore(true)))
  }
  push([]);showClimb(null)
 }
 const startDiscovery=()=>{
  if(!app.sales||app.private||!app.whopTrial||app.profile)return
  const demo={...app,local:true,sales:false,whopTrial:false,offer:app}
  discoveryProfile(demo)
  set(demo)
  if(!demo.profile)requestAnimationFrame(()=>document.getElementById('parcours')?.focus())
 }
 const leaveDiscovery=name=>{
  if(!app.local||!app.offer?.sales)return
  set(app.offer);push([[name,null]]);page('Aujourd’hui')
  window.scrollTo({top:0,behavior:'instant'})
 }
 const refresh=async()=>{
  try{readSetup(sessionStorage)}catch{}
  const v=await api('me')
  if(v.local){
   discoveryProfile(v)
   if(resetKey||verifyKey)notify(tr('La gestion des comptes est indisponible en mode découverte. Réessaie depuis ton e-mail quand le service sera ouvert.'))
  }
  if(v.profile)v.profile.localStart=Date.now()
  if(!v.local&&supported(v.profile?.lang))setLang(applyLanguage(v.profile.lang))
  if(v.whopTrial&&v.profile?.access&&location.hash==='#retour')history.replaceState(null,'','/')
  set(v);down(false)
  if(firstLoad.current){firstLoad.current=false;openHelp(v)}
 }
 useEffect(()=>{
  if(!app)return
  const changed=()=>openHelp()
  window.addEventListener('hashchange',changed)
  return ()=>window.removeEventListener('hashchange',changed)
 },[app])
 const startLocal=track=>{
  setMode(track);push([]);page('Aujourd’hui')
  set(v=>({...v,profile:{access:true,state:null,trialUntil:0,revision:0}}))
  window.scrollTo({top:0,behavior:'instant'})
 }
 const backToTracks=()=>{
  set(v=>({...v,profile:null}))
  requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}))
 }
 const notify=x=>{msg(x);clearTimeout(timer.current);timer.current=setTimeout(()=>msg(''),x.startsWith('Bienvenue')?1800:3300)}
 useEffect(()=>{
  refresh().catch(()=>down(true))
  const error=e=>{e.preventDefault();notify(tr(e.reason?.message)||tr('Impossible de terminer cette action.'))}
  window.addEventListener('unhandledrejection',error)
  const i=setInterval(()=>clock(v=>v+1),30000)
  return()=>{clearInterval(i);window.removeEventListener('unhandledrejection',error)}
 },[])
 const open=(name,data=null)=>push(v=>[...v,[name,data]])
 const replace=(name,data=null)=>push(v=>[...v.slice(0,-1),[name,data]])
 const close=()=>push(v=>v.slice(0,-1))
 const nav=(t,k='')=>{msg('');page(t);date(k);window.scrollTo({top:0,behavior:'instant'})}
 const a=app?.profile,raw=a?.state
 // Keep old logs, notes and projects available for export. Future sessions use sport only.
 const d=day(new Date(),raw?.p.tz)
 const s=raw&&raw.p.mode!=='sport'?{...raw,p:{...raw.p,mode:'sport'},log:{...raw.log,
  ...(raw.log[d]?.base?{[d]:{...raw.log[d],base:raw.log[d].done?.includes('sport')?raw.log[d].base.filter(t=>t.id==='sport'):undefined}}:{})}}:raw
 useEffect(()=>{
  if(!a?.access||!a.trialUntil)return
  if(app.local){
   const expire=()=>{
    if(Date.now()>=a.trialUntil){
     set(v=>({...v,profile:{...v.profile,access:false}}));push([]);showClimb(null)
    }
   }
   const id=setTimeout(expire,Math.max(0,Math.min(2147483600,a.trialUntil-Date.now()+30)))
   window.addEventListener('focus',expire)
   return()=>{clearTimeout(id);window.removeEventListener('focus',expire)}
  }
  const verify=()=>{if(Date.now()-a.localStart>=a.trialUntil-a.serverNow)refresh().catch(()=>down(true))}
  const id=setTimeout(verify,Math.max(0,a.trialUntil-a.serverNow+a.localStart-Date.now())+100)
  window.addEventListener('focus',verify)
  return ()=>{clearTimeout(id);window.removeEventListener('focus',verify)}
 },[a?.trialUntil,a?.access,a?.localStart])
 const save=async state=>{
  if(busy.current)throw Error(tr('Enregistrement en cours, réessaie dans un instant.'))
  busy.current=true
  try{
   if(app.local){
    const commit=()=>writeLocal(localStore(app.temporary),a,state)
    let profile,temporary=app.temporary
    try{
     profile=!temporary&&navigator.locks?.request?await navigator.locks.request(storageKey,commit):commit()
    }catch(err){
     if(a.revision!==0||!(err.name==='SecurityError'||err.name==='QuotaExceededError'))throw err
     temporary=true
     profile=writeLocal(localStore(true),a,state)
    }
    set(v=>({...v,profile,temporary}))
    return
   }
   const {revision}=await api('state',{state,revision:a.revision})
   set(v=>({...v,profile:{...v.profile,state,revision}}))
  }catch(e){if(!app.local&&[401,403,409].includes(e.status))await refresh();notify(tr(e.message));throw e}finally{busy.current=false}
 }
 const entry=async(date,delta)=>{
  const old=s.log[date]||{},next={...old,...delta}
  if(!('base' in delta)&&!old.base&&date<=d)next.base=tasks(s,date).filter(t=>['business','sport'].includes(t.id))
  const state={...s,log:{...s.log,[date]:next}}
  await save(state)
  const list=tasks(state,date),total=list.length
  const before=list.filter(t=>old.done?.includes(t.id)).length,after=list.filter(t=>next.done?.includes(t.id)).length
  if(total&&after>before){
   const a=ascentProgress(state,date)
   const mission=list.find(t=>next.done?.includes(t.id)&&!old.done?.includes(t.id))
   msg('');showClimb({date,from:before/total,to:after/total,n:after,count:total,camp:a.camp,progress:a.progress,elapsed:a.elapsed,title:missionTitle(mission)})
  }
 }
 const [modal]=historyStack.at(-1)||[]
 if(offline)return <div className="fullpage"><div className="box stack"><Logo/><p>{tr("Impossible de joindre COMEBACK. Vérifie ta connexion puis réessaie.")}</p><button className="btn" onClick={()=>location.reload()}>{tr("Réessayer")}</button></div></div>
 if(!app)return <div className="fullpage"><Logo/></div>
 const contents=(data:any)=>({subscription:<Subscription lost={!!data?.lost}/>,whopResult:<SignInResult status={data}/>,capacityPreview:app.admin?<QueuePanel simulate/>:null,waiting:app.capacity.full?<QueuePanel/>:null,mountain:s?<ReliefCard s={s} d={d} dialog/>:null,offer:<Offer page={data}/>,message:<Message deal={data}/>,login:<Auth type="login"/>,signup:<Auth type="signup"/>,reset:<Auth type="reset" resetKey={resetKey}/>,verify:<Auth type="verify" resetKey={verifyKey}/>,backup:<Backup value={data}/>,preview:<Preview/>,wizard:<Wizard edit/>,install:<Install/>,session:<Session data={data}/>,journal:<Journal date={data}/>,custom:<Custom data={data}/>,letter:<Letter/>,deal:<Deal item={data}/>,admin:<Admin/>,legal:app.local||app.profile?.viaWhop?<GuestInfo name={data==='CGU'?'Conditions d’utilisation':data}/>:<Legal name={data==='Conditions d’utilisation'?'CGU':data}/>,reminders:app.local?<CalendarReminder/>:<Reminders/>,logout:<Account type="logout"/>,delete:<Account type="delete"/>,renew:<Account type="renew"/>})
 return <Context.Provider value={{lang,changeLanguage,s,d,app,save,startLocal,startDiscovery,leaveDiscovery,backToTracks,refresh,entry,open,close,replace,mode,setMode,tab,nav,selected,notify,showClimb,showPreview,visitor}}>
 {!a||visitor&&app.admin?<Landing/>:!a.access?(app.local?<GuestDaily/>:<Pay/>):!s?<Wizard/>:<Dash/>}
 {historyStack.map(([modal,data],i)=><Dialog key={i+modal} title={modal==='subscription'?'Abonnement COMEBACK':data&&typeof data==='string'&&modal==='legal'?data:'COMEBACK'} wide={['admin','legal','wizard','mountain'].includes(modal)} sticky={modal==='backup'} guardOutside={['session','wizard','custom','offer','deal','journal','message','letter'].includes(modal)}>{contents(data)[modal]}{i===historyStack.length-1&&toast&&<div role="status" className="toast insideToast">{toast}</div>}</Dialog>)}
 {climb&&<Celebration data={climb} exit={()=>showClimb(null)}/>}
 {!modal&&!climb&&toast&&<div role="status" className="toast">{toast}</div>}
 </Context.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
