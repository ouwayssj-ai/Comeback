import {moveOptions} from './personal.js'
import {Journey,Moves,say} from './journey'
import {ExitTest,PlanTerms,PlanAction,SubscriptionLink} from './subscription'
import {loadLocal,setupKey,readSetup,storefront} from './discovery.js'
import {tr} from './locale.js'
import {Language} from './language'
import React,{useState} from 'react'
import {Check,Download,Plus} from 'lucide-react'
import {Button,Label,Logo,ui,Footer,Field,Choices,Progress} from './ui'
import {newProfile,day,fresh,days,wd,sports,plan,zones,gear,styles} from './plan'
export function Landing(){
 const {app,open,startLocal,setMode,visitor}=ui()
 const start=()=>{
  if(app.local)return startLocal('sport')
  if(visitor||(!app.private&&!app.sales))return open('preview')
  setMode('sport');open('signup')
 }
 const shop=storefront(app)
 return <div className="landing athletics">
  <header className="wrap"><Logo/><div className="actions"><Language compact/>
   {!app.local&&!visitor&&<button onClick={()=>open('login')}>{tr('Connexion')}</button>}
   <button className="outline" aria-label={tr('Installer COMEBACK')} onClick={()=>open('install')}><Download size={18}/></button>
  </div></header>
  <main>
   <div className="race" id="parcours" tabIndex={-1}>
    <div className="wrap"><div className="raceCopy">
     <div className="pace"><i/>{say('Entraînement personnalisé','Personal training')}</div>
     <h1>{say('Construis ta','Build your')}<br/><em>{say('discipline.','discipline.')}</em></h1>
     <p>{say('Choisis tes exercices. Lance le chrono. Regarde ta série de séances grandir chaque semaine.','Pick your exercises. Start the timer. Build your streak week after week.')}</p>
     <div className="offerHero">
      <Button onClick={start}>{say('Créer mon programme','Build my program')}</Button>
      {app.private?<ExitTest/>:<SubscriptionLink/>}
      {shop&&app.sales&&<small>{say('Aperçu gratuit. Sur Whop, 3 jours d’essai avec moyen de paiement, puis renouvellement automatique.','Free preview. Whop requires a payment method for the 3-day trial, then renews automatically.')}</small>}
      {app.local&&app.whopLogin&&<a href="/connexion" className="jLogin">{say('Déjà abonné ? Connexion Whop','Already subscribed? Sign in with Whop')}</a>}
     </div>
    </div></div>
   </div>
   <section className="wrap demonstration">
    <div><div className="pace"><i/>{say('Teste le chrono','Try the timer')}</div>
     <h2>{say('Commence par','Start with')} <em>30 s.</em></h2>
     <p>{say('Une consigne, un mouvement. Pendant ta séance, le chrono passe tout seul à l’exercice suivant.','One instruction, one move. During a workout, the timer takes you to the next exercise automatically.')}</p>
    </div><Preview/>
   </section>
   <section className="wrap pitch" id="tarif">
    <div><div className="pace"><i/>COMEBACK</div><h2>{say('Ton plan.','Your plan.')}<br/>{say('Ton rythme.','Your pace.')}</h2>
    {[say('Séances selon ton niveau et ton matériel','Sessions based on your level and equipment'),say('Version 5 minutes pour les jours chargés','5-minute version for busy days'),say('Série, calendrier et journal personnel','Streak, calendar and training log')].map(t=><p key={t}><Check size={18}/>{t}</p>)}</div>
    <div className="stack"><PlanTerms/>{app.private?<ExitTest/>:<PlanAction/>}<button className="link" onClick={()=>open('legal','CGV')}>{tr('Conditions de vente et remboursement')}</button></div>
   </section>
   <section className="wrap questions">{[
    [say('Comment est créé mon programme ?','How is my program built?'),say('Ton niveau, tes zones, ton matériel et tes jours disponibles déterminent ta semaine. Après chaque séance, ton ressenti aide à ajuster la suivante.','Your level, target areas, gear and available days shape your week. Your feedback helps adjust the next workout.')],
    [say('Quand commence l’essai Whop ?','When does the Whop trial start?'),tr('À la confirmation sur Whop, tu paies 0 € pendant 3 jours. Un moyen de paiement est demandé. Résilie avant la fin de l’essai pour éviter le premier débit.')],
    [say('Comment résilier ?','How do I cancel?'),say('Ouvre Profil pour gérer ton abonnement sur Whop ou utilise le lien de résiliation en bas de page.','Open Profile to manage your subscription on Whop, or use the cancellation link below.')]
   ].map(([q,a])=><details key={q}><summary>{q}<Plus size={19}/></summary><p>{a}</p></details>)}</section>
  </main>
  <div className="wrap"><Footer/></div>
 </div>
}
export function Preview(){
 const [end,setEnd]=useState(0),[left,tick]=useState(30)
 React.useEffect(()=>{
  if(!end)return
  const i=setInterval(()=>{const n=Math.max(0,Math.ceil((end-Date.now())/1000));tick(n);if(!n)setEnd(0)},160)
  return ()=>clearInterval(i)
 },[end])
 return <div className="testClock">
  <b>{left?tr('30 secondes de marche'):say('Premier pas réussi !','First step done!')}</b>
  <p>{tr('Marche tranquillement sur place, à ton rythme. Tu peux faire une pause à tout moment.')}</p>
  <div className="dial" role="timer">00:{String(left).padStart(2,'0')}</div>
  <Progress v={(30-left)*100/30}/>
  <Button onClick={()=>left?setEnd(end?0:Date.now()+1000*left):tick(30)}>{end?'Pause':!left?say('Recommencer','Restart'):left===30?tr('Lancer le chrono'):tr('Reprendre')}</Button>
 </div>
}
function Picker({label,value,options,change}:any){
 return <label className="picker">{label}<select aria-label={label} value={value||options[0]} onChange={e=>change(e.target.value)}>{options.map(x=><option key={x} value={x}>{tr(x)}</option>)}</select></label>
}
function SportOptions({p,patch}:any){
 const selected=p.zones||[zones[0]]
 const toggle=z=>{
  if(z===zones[0])return patch({zones:[z]})
  const next=selected.includes(z)?selected.filter(v=>v!==z):[...selected.filter(v=>v!==zones[0]),z]
  patch({zones:next.length?next:[zones[0]]})
 }
 return <>
 <Picker label={tr("Quel est ton objectif ?")} value={p.sport} options={sports} change={sport=>patch({sport})}/>
 {p.sport===sports.at(-1)&&<Field label={tr("Ton objectif personnel")} maxLength={85} value={p.sportDetail||''} required onChange={e=>patch({sportDetail:e.target.value})} placeholder={tr("Ex. Me préparer pour une randonnée")}/>}
 <div className="group"><div className="row"><b>{tr("Quelles zones travailler ?")}</b><small>{tr("3 max.")}</small></div>
 <div className="choices zonePills">{zones.map(z=><button type="button" className={selected.includes(z)?'selected':''} key={z} aria-pressed={selected.includes(z)} disabled={z!==zones[0]&&selected.length===3&&!selected.includes(z)} onClick={()=>toggle(z)}>{selected.includes(z)&&<Check size={14}/>} {tr(z)}</button>)}</div></div>
 <div className="group"><b>{tr("Ton niveau")}</b><Choices items={['Débutant','Intermédiaire','Régulier']} value={p.level} change={level=>patch({level})}/></div>
 <div className="pickGrid"><Picker label={tr("Matériel")} value={p.equipment} options={gear} change={equipment=>patch({equipment})}/><Picker label={tr("Type de séance")} value={p.style} options={styles} change={style=>patch({style})}/></div>
 <small>{tr("Après chaque séance, ton ressenti aide à ajuster la suivante.")}</small></>
}
export function Wizard({edit=false}){
 const {save,s,close,app,notify,nav,open}=ui()
 // Never upload an anonymous browser profile until its owner chooses to import it.
 const [discovery]=useState(()=>{
  if(edit||app.local||app.private||!app.profile?.access||app.profile.revision!==0||s)return null
  try{return loadLocal(window.localStorage)}catch{return null}
 })
 const [draft]=useState(()=>{
  if(edit||!app.profile?.viaWhop||!app.profile.access||app.profile.revision!==0||s)return null
  try{return readSetup(sessionStorage)}catch{return null}
 })
 const restore=async()=>{
  if(saving||!draft)return
  busy(true)
  try{
   await save(fresh({...draft.state.p,mode:'sport',tz,start:day(new Date(),tz)}))
   try{sessionStorage.removeItem(setupKey)}catch{}
   nav('Aujourd’hui')
  }catch{}finally{busy(false)}
 }
 const resume=async()=>{
  if(saving||!discovery)return
  busy(true)
  try{
   const current=loadLocal(window.localStorage)
   if(current?.began!==discovery.began||current.revision!==discovery.revision){
    notify(tr('Ta progression a changé dans un autre onglet. Recharge la page avant de continuer.'))
    return
   }
   await save(current.state)
   nav('Aujourd’hui')
  }catch{notify(tr('Import impossible. La copie de cet appareil reste disponible.'))}finally{busy(false)}
 }
 const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Paris'
 const [p,set]=useState<any>(()=>edit?s.p:newProfile(day(new Date(),tz),tz,'sport'))
 const [saving,busy]=useState(false)
 const patch=obj=>set(old=>({...old,...obj}))
 const next=async e=>{
  e.preventDefault()
  if(saving)return
  if(!p.name.trim())return notify(tr('Choisis un prénom ou un pseudo.'))
  if(!p.days.length)return notify(tr('Choisis au moins un jour.'))
  if(p.sport===sports.at(-1)&&!p.sportDetail?.trim())return notify(tr('Précise ton objectif sportif.'))
  busy(true)
  try{
   const profile={...p,favorites:p.favorites?.filter(v=>moveOptions(p).some(m=>m[0]===v)),name:p.name.trim(),project:p.project.trim(),sportDetail:p.sport===sports.at(-1)?p.sportDetail?.trim()||'':''}
   if(!edit&&storefront(app)){
    try{sessionStorage.setItem(setupKey,JSON.stringify({at:Date.now(),state:fresh(profile)}))}
    catch{open('subscription',{lost:true});return}
    open('subscription')
    return
   }
   const updatedState=edit?{...s,p:profile}:fresh(profile)
   if(edit){
    const d=day(new Date(),p.tz),entry=s.log[d]
    if(entry){
     const updated=plan(updatedState,d,entry.short).filter(t=>t.id==='business'||t.id==='sport')
     // Keep the content of completed sessions, even if the user moved a day or changed paths.
     const previous=entry.base||plan(s,d,entry.short).filter(t=>['business','sport'].includes(t.id))
     const keep=previous.filter(t=>entry.done?.includes(t.id))
     updatedState.log={...s.log,[d]:{...entry,base:keep.length?[...keep,...updated.filter(t=>!entry.done.includes(t.id))]:undefined}}
    }
   }
   await save(updatedState)
   close()
   if(edit)notify(tr('Parcours mis à jour'))
   else if(!profile.days.includes(wd(day(new Date(),profile.tz))))nav('Planning')
   window.scrollTo({top:0,behavior:'instant'})
  }catch{}finally{busy(false)}
 }
 const group=(label,items,key,byIndex=false)=><div className="group"><b>{tr(label)}</b><Choices items={items} value={byIndex?p[key]:items.indexOf(p[key])} change={i=>patch({[key]:byIndex?i:items[i]})}/></div>
 const budget=<div className="group"><b>{tr("Temps disponible par jour")}</b><Choices value={[15,30,45,60,90].indexOf(p.minutes)} items={['15 min','30 min','45 min','1 h','1 h 30']} change={i=>patch({minutes:[15,30,45,60,90][i]})}/></div>
 const schedule=<>
  <div className="group"><b>{tr("Jours de la semaine")}</b>
  <div className="daypick">{days.map((k,i)=><button key={i} aria-pressed={p.days.includes(i)} type="button" className={p.days.includes(i)?'selected':''} onClick={()=>patch({days:p.days.includes(i)?p.days.filter(v=>v!==i):[...p.days,i]})}>{tr(k)}</button>)}</div>
  <small>{!p.days.length?tr('Choisis au moins un jour.'):tr('Les jours non sélectionnés sont des jours de repos.')}</small></div>
  <div className="group"><b>{tr("Durée du parcours")}</b><Choices value={[14,30,60,90].indexOf(p.horizon)} items={['14 jours','30 jours','60 jours','90 jours']} change={i=>patch({horizon:[14,30,60,90][i]})}/></div>
 </>
 if(!edit)return <Journey p={p} patch={patch} saving={saving} finish={next}>
 {draft&&<div className="stack box"><b>{draft.state.p.name} · {say('Ton programme est prêt','Your plan is ready')}</b><Button type="button" disabled={saving} onClick={restore}>{say('Reprendre mon programme','Use my program')}</Button></div>}
 {discovery&&<div className="box group importDiscovery">
  <b>{tr('Ton parcours sur cet appareil')} · {discovery.state.p.name}</b>
  <small>{tr('Si ce parcours est le tien, tu peux copier tes missions, tes notes et tes projets dans ce compte. La copie locale sera conservée. Sinon, crée un nouveau parcours ci-dessous.')}</small>
  <Button style="secondary" disabled={saving} onClick={resume}>{tr('Importer mon parcours')}</Button>
 </div>}
 </Journey>
 return <div><div className="wizard editor">
 <div><Label>{tr('Mon profil')}</Label><h2>{tr('Mon parcours')}</h2></div>
 <form onSubmit={next} className="stack" onInvalid={ev=>{
  let parent=(ev.target as HTMLElement).parentElement
  while(parent){if(parent instanceof HTMLDetailsElement)parent.open=true;parent=parent.parentElement}
 }}>
 <Field label={tr("Prénom ou pseudo")} placeholder={tr("Ex. Sam")} autoComplete="nickname" value={p.name} onChange={e=>patch({name:e.target.value})} required maxLength={32}/>
 {budget}
 <div className="editGroups">
 <details><summary>{tr("Jours et durée")} <Plus size={19}/></summary><div className="stack">{schedule}</div></details>
 {<details><summary>{tr("Objectif, niveau et matériel")} <Plus size={19}/></summary><div className="stack"><SportOptions p={p} patch={patch}/><b>{say("Exercices préférés","Favorite moves")}</b><Moves p={p} patch={patch}/></div></details>}
 <details><summary>{tr("Motivation")} <Plus size={19}/></summary><div className="stack"><label>{tr("Pourquoi as-tu envie de reprendre ?")}<textarea rows={3} value={p.why} placeholder={tr("Je veux pouvoir me dire que…")} onChange={e=>patch({why:e.target.value})} maxLength={300}/></label>
 {group(tr('Quel ton préfères-tu ?'),['Direct','Encourageant'],'tone',true)}</div></details>
 </div>
 <div className="formEnd">
 <Button disabled={saving||!p.days.length}>{saving?tr('Enregistrement…'):tr('Enregistrer les modifications')}</Button>
 </div>
 </form></div></div>
}
