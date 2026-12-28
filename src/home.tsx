import {slots,ritual} from './discipline.js'
import {moveOptions} from './personal.js'
import React,{useState} from 'react'
import {Activity,CalendarDays,Check,ChevronRight,Download,Dumbbell,House,LockKeyhole,Moon,RefreshCw,Sunrise,UserRound,Wind} from 'lucide-react'
import {tr,missionTitle,language} from './locale.js'
import {Language} from './language'
import {Checkout,ExitTest,PlanAction,PlanTerms} from './subscription'
import {loadLocal,storageKey} from './discovery.js'
import {Logo,ui,Footer,saveFile,Field} from './ui'
import {Journey,say,forecast,encouragement} from './journey'
import {newProfile,day,wd,nice,days,sports,gear,zones,styles} from './plan'

const previewKey='comeback:rhythm:2'
const goals=[0,1,2,4]
const icons=[Sunrise,Dumbbell,Activity,Wind]
const levels=['Débutant','Intermédiaire','Régulier']

// Keep only explicit preferences for the current tab. Never import a log or an access flag.
export function preferences(){
 try{
  const v=JSON.parse(sessionStorage.getItem(previewKey)||'null')
  if(!v)return null
  if(!Number.isFinite(v.at)||v.at>Date.now()||Date.now()-v.at>=86400000){sessionStorage.removeItem(previewKey);return null}
  if(!sports.includes(v.sport)||!gear.includes(v.equipment)||![0,1,2].includes(v.level)||
   typeof v.name!=='string'||v.name.length>32||!Array.isArray(v.days)||v.days.length<1||v.days.length>7||
   !v.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6))return null
  if(![0,1,2,3].includes(v.barrier)||![0,1,2,3].includes(v.slot)||![0,1].includes(v.tone)||
   ![14,30,60,90].includes(v.horizon)||![15,30,45,60,90].includes(v.minutes)||!styles.includes(v.style)||
   !Array.isArray(v.zones)||!v.zones.length||v.zones.length>3||!v.zones.every(x=>zones.includes(x))||
   typeof v.why!=='string'||v.why.length>150||typeof v.sportDetail!=='string'||v.sportDetail.length>85||
   !v.name.trim()||v.sport===sports.at(-1)&&!v.sportDetail.trim())return null
  const {slot,barrier,horizon,minutes,tone,why,style,sportDetail}=v
  const favorites=Array.isArray(v.favorites)?v.favorites.slice(0,3).filter(x=>moveOptions(v).some(m=>m[0]===x)):[]
  return {slot,barrier,horizon,minutes,tone,why,style,sportDetail,favorites,zones:v.zones,reminders:slots[slot],sport:v.sport,equipment:v.equipment,level:v.level,name:v.name,days:[...new Set(v.days)]}
 }catch{return null}
}
export function clearPreferences(){try{sessionStorage.removeItem(previewKey)}catch{}}

export function Home(){
 const {app,open,visitor,showPreview}=ui()
 const active=!!(app.local&&app.sales&&app.whopLogin&&app.offerVersion)
 const [legacy,setLegacy]=useState(()=>{try{return app.local&&!!loadLocal(localStorage)}catch{return false}})
 const [tab,setTab]=useState(0),[line,cycle]=useState(0),[hint,message]=useState('')
 const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Paris',today=day(new Date(),tz)
 const [prefs,setPrefs]=useState(()=>preferences())
 const [asking,ask]=useState(!prefs)
 const p={slot:2,barrier:0,...newProfile(today,tz,'sport'),...prefs}
 const change=(fields)=>{
  const {name,sport,level,equipment,days,slot,barrier,horizon,minutes,tone,why,style,sportDetail,favorites,zones,reminders}={...p,...fields}
  const value={name,sport,level,equipment,days,slot,barrier,horizon,minutes,tone,why,style,sportDetail,favorites,zones,reminders}
  setPrefs(value);message('')
  try{sessionStorage.setItem(previewKey,JSON.stringify({...value,at:Date.now()}))}
  catch{message(say('Tes choix restent disponibles jusqu’au rechargement.','Your choices are available until you reload.'))}
 }
 const go=i=>{setTab(i);message('');window.scrollTo({top:0,behavior:'instant'})}
 const week=asking?[]:forecast(p),sessions=week.filter(v=>v.tasks.length)
 const minutes=sessions.reduce((sum,v)=>sum+v.tasks[0].minutes,0)
 const goal=goals.indexOf(sports.indexOf(p.sport))
 const labels=[say('Reprise','Restart'),say('Force','Strength'),say('Endurance','Stamina'),say('Mobilité','Mobility')]
 const slogans=[say('Un pas à la fois.','One step at a time.'),say('Gagne en force.','Build your strength.'),say('Tiens la distance.','Go the distance.'),say('Bouge librement.','Move freely.')]
 const nav=[say('Mon plan','My plan'),say('Semaine','Week'),tr('Profil')]
 const schedule=<div className="fitDays">{week.map(({date,tasks})=>{
  const id=wd(date),on=!!tasks.length
  return <button key={date} type="button" aria-pressed={on} aria-label={nice(date)} onClick={()=>{
   if(on&&p.days.length===1)return message(say('Ajoute un autre jour avant de retirer celui-ci.','Choose another day before removing this one.'))
   change({days:on?p.days.filter(x=>x!==id):[...p.days,id]})
  }}>{tr(days[id])}<b>{Number(date.slice(-2))}</b>{on?<Check size={14}/>:<i/>}</button>
 })}</div>
 const offer=app.private?<ExitTest/>:active?<div className="fitPrice"><button onClick={()=>open('subscription')}>{say('3 jours gratuits, puis 3,99 € TTC / 30 j','3 days free, then €3.99 incl. tax / 30 days')} <ChevronRight size={14}/></button>
 {tab!==0&&<small>{say('Moyen de paiement requis. Renouvellement automatique, résiliable à tout moment.','Payment method required. Renews automatically. Cancel anytime.')}</small>}</div>:<div className="stack"><PlanTerms/><PlanAction/></div>
 const login=app.local&&app.whopLogin&&<a href="/connexion" className="memberLogin">{say('Déjà abonné ?','Already a member?')} <u>{say('Me connecter','Sign in')}</u></a>
 const settings=<div className="fitSettings">
  <Field label={tr('Prénom ou pseudo')} maxLength={32} placeholder={tr('Ex. Sam')} value={p.name} onChange={e=>change({name:e.target.value})}/>
  <div><b>{tr('Ton niveau')}</b><div className="fitLevel">{levels.map((l,i)=><button key={l} aria-pressed={p.level===i} onClick={()=>change({level:i})}>{tr(l)}</button>)}</div></div>
  <label>{tr('Matériel')}<select value={p.equipment} onChange={e=>change({equipment:e.target.value})}>{gear.map(v=><option key={v} value={v}>{tr(v)}</option>)}</select></label>
  <small>{say('Tes choix restent dans cet onglet jusqu’à 24 h. Tu pourras les revoir après la connexion.','Your choices stay in this tab for up to 24 hours. Review them after signing in.')}</small>
  {prefs&&<button className="fitReset" onClick={()=>{clearPreferences();setPrefs(null);ask(true);go(0);message('');cycle(0)}}>{say('Réinitialiser mes choix','Reset my choices')}</button>}
 </div>
 const header=<>
  <header className="fitHead"><Logo/><div className="actions"><Language compact/>
   {active&&<Checkout small/>}
   {app.private&&(visitor?<button onClick={()=>showPreview(false)}>{tr('Retour')}</button>:<button onClick={()=>open('login')}>{tr('Connexion')}</button>)}
  </div></header>
 </>
 const restart=()=>{ask(true);go(0)}
 if(asking)return <div className="fitApp quiz">{header}
  <Journey guest p={p} patch={fields=>setPrefs({...p,...fields})} saving={false} finish={()=>{change({name:p.name.trim()});ask(false);go(1)}}>
    <div className="quizLinks">{login}<button type="button" onClick={()=>open('legal','Confidentialité')}>{say('Confidentialité','Privacy')}</button></div>
  </Journey></div>
 return <div className="fitApp">{header}
  <main key={tab} className={'fitView fitView'+tab}>
   {tab===0&&<>
    <div className="fitIntro">
     <div className="fitHero"><div className="pace"><i/>{nice(today,{weekday:'long',day:'numeric',month:'long'})}</div>
      <h1>{p.name.trim()?say('Salut, ','Hi, ')+p.name.trim()+' !':slogans[goal]}</h1>
      <button className="fitThought" onClick={()=>cycle((line+1)%4)}><span aria-live="polite">{encouragement(p.sport,today,line)}</span><RefreshCw size={16}/></button>
     </div>
     <div className="fitRow"><h2>{say('Ton objectif','Your goal')}</h2><button onClick={()=>go(2)}>{tr(levels[p.level])}<ChevronRight size={15}/></button></div>
     <button className="fitReset" onClick={restart}>{say('Revoir mes réponses','Review answers')} · {tr(p.sport)}</button>
     <div className="fitGoals">{goals.map((v,i)=>{const Icon=icons[i];return <button key={v} aria-pressed={i===goal} onClick={()=>{change({sport:sports[v]});cycle(0)}}><Icon size={22}/>{labels[i]}</button>})}</div>
    </div>
    <div className="fitRhythm">
     <div className="fitRow"><h2>{say('Tes jours d’entraînement','Your training days')}</h2></div>
     <p>{say('Touche les jours où tu es disponible.','Tap the days that work for you.')}</p>
     {schedule}
     {hint&&<small role="status">{hint}</small>}
     <div className="fitResult" aria-live="polite"><b>{sessions.length} {say(sessions.length===1?'séance':'séances',sessions.length===1?'workout':'workouts')}</b><span>≈ {minutes} min {say('cette semaine','this week')}</span></div>
     <button className="btn" onClick={()=>go(1)}>{say('Voir ma semaine','See my week')}<ChevronRight size={19}/></button>
     <div id="tarif">{offer}</div>{active&&login}
    </div>
   </>}
   {tab===1&&<>
    <div className="fitIntro">
     <div className="pace"><i/>{say('Aperçu personnalisé','Personal preview')}</div>
     <h1>{say('Ta semaine, ','Your week, ')+p.name}</h1>
     <p>{tr(p.sport)} · {tr(levels[p.level])} · {tr(p.equipment)}</p>
     {schedule}
     {hint&&<small role="status">{hint}</small>}
     <div className="fitResult" aria-live="polite"><b>{sessions.length} {say(sessions.length===1?'séance':'séances',sessions.length===1?'workout':'workouts')}</b><span>≈ {minutes} min</span></div>
     <button className="fitReset" onClick={restart}>{say('Revoir mes réponses','Review answers')}</button>
    </div>
    <div className="fitRhythm">
     <div className="habit"><div className="pace"><i/>{say('Défi du jour','Today’s challenge')}</div><b>{ritual(p,today,language())}</b><small>{say('Rappels après autorisation','Reminders with permission')} · {p.reminders.join(' · ')}</small></div>
     <div className="fitAgenda">{week.map(({date,tasks})=>{
      const task=tasks[0]
      return <details key={date} className={task?'fitOn':''}><summary><span>{nice(date,{weekday:'short',day:'numeric'})}</span>{task?<><small>{slots[p.slot][p.slot<2?p.slot:2]}</small><b>{missionTitle(task).replace(/ · \d+$/,'')}</b><small>{task.minutes} min</small></>:<><Moon size={16}/>{tr('Jour de repos')}</>}<ChevronRight size={14}/></summary>
       <p>{task&&<>{p.zones.map(z=>tr(z)).join(' · ')} · {tr(p.style)}<br/></>}{say('Défi','Challenge')} · {ritual(p,date,language())}</p></details>
     })}</div>
     <p className="fitAccess"><LockKeyhole size={17}/>{say('Les exercices et le chrono se débloquent avec l’abonnement.','Subscribe to unlock exercises and the guided timer.')}</p>
     {offer}{active&&login}
    </div>
   </>}
   {tab===2&&<>
    <div className="fitIntro"><h1>{tr('Mon profil')}</h1>{settings}<button className="fitReset" onClick={restart}>{say('Refaire le questionnaire','Retake quiz')}</button>
    {hint&&<small role="status">{hint}</small>}
    <button className="btn" onClick={()=>go(1)}>{say('Voir ma semaine','See my week')}<ChevronRight size={19}/></button></div>
    <div className="fitRhythm">
     {login}{offer}
     <button className="fitInstall" onClick={()=>open('install')}><Download size={18}/>{tr('Installer COMEBACK')}</button>
     {legacy&&<details><summary>{say('Mon ancienne découverte','My previous preview')}</summary><div className="stack">
      <button className="link" onClick={()=>{const v=loadLocal(localStorage);if(v)saveFile(new Blob([JSON.stringify(v.state)],{type:'application/json'}),'COMEBACK.json')}}>{tr('Exporter ma progression')}</button>
      <button className="danger" onClick={()=>{if(confirm(say('Effacer la progression de ce navigateur ?','Delete progress from this browser?'))){localStorage.removeItem(storageKey);setLegacy(false)}}}>{say('Effacer ma copie locale','Delete my local copy')}</button></div></details>}
     <Footer/>
    </div>
   </>}
  </main>
  <nav className="fitNav" aria-label={tr('Navigation principale')}>{[House,CalendarDays,UserRound].map((Icon,i)=><button key={i} aria-current={tab===i?'page':undefined} onClick={()=>go(i)}><Icon size={20}/>{nav[i]}</button>)}</nav>
 </div>
}
