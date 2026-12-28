import {PlanTerms,PlanAction,SubscriptionLink} from './subscription'
import {loadLocal} from './discovery.js'
import {tr} from './locale.js'
import {Language} from './language'
import {AvailabilityNotice} from './availability'
import React,{useState} from 'react'
import {ArrowLeft,Check,ChevronRight,Download,Dumbbell,TrendingUp,Mountain,CalendarDays,Menu,X,Plus} from 'lucide-react'
import {Button,Label,Logo,ui,Footer,Field,Choices,Progress} from './ui'
import {newProfile,day,fresh,days,wd,sports,sectors,stages,plan,zones,gear,styles,priorities,audiences} from './plan'
export const tracks=[
 ['sport','Sport','Je veux me remettre au sport avec des séances guidées.',Dumbbell],
 ['business','Business','Je veux développer un projet et trouver des clients.',TrendingUp],
 ['total','Sport + Business','Je veux faire les deux, une mission à la fois.',Mountain]
] as const
const faq=[
 ['Et si les 25 places sont prises ?','Ton essai de 72 heures continue normalement. Tu gardes ensuite une mission gratuite par jour tant que les abonnements sont complets. La liste d’attente est facultative et sans carte. Tu consultes ton rang dans l’appli.'],
 ['Que se passe-t-il après les trois jours ?','À la fin de l’essai, l’accès aux missions personnalisées s’arrête. Aucun débit, aucun abonnement automatique. Tu peux choisir de t’abonner ou simplement exporter tes données.'],
 ['Est-ce que je peux changer de parcours ?','Oui. Ouvre Profil, puis Modifier mon parcours. Tes journées déjà enregistrées, tes notes et tes résultats restent disponibles.'],
 ['Et si je manque une journée ?','Reprends avec les missions du jour. Dans Outils du jour, tu peux aussi choisir une version courte. Tes progrès restent acquis et les jours de repos prévus préservent ta série.'],
 ['Comment fonctionnent les rappels ?','Tu choisis de zéro à quatre créneaux par jour. Après la pensée du matin, les rappels dépendent des missions restantes. Ils nécessitent ton autorisation et un appareil compatible.'],
 ['Faut-il passer par un magasin d’applications ?','Non. Ouvre COMEBACK dans ton navigateur, puis utilise Installer. Sur iPhone, ajoute le site à ton écran d’accueil depuis le menu Partager de Safari.'],
 ['Comment arrêter mon abonnement ?','Depuis Profil, tu peux gérer ton abonnement sur Whop ou déposer ta demande de résiliation. La résiliation arrête le prochain renouvellement. Tu conserves en principe l’accès jusqu’à la fin de la période réglée.']
]
const subscriptionFaq=[
 ['Et si les 25 places sont prises ?', 'Tu peux rejoindre la liste d’attente sans payer et garder une mission gratuite par jour tant que les places sont prises.'],
 ['Que se passe-t-il après les trois jours ?', 'Si tu confirmes un abonnement sur Whop, tu paies 0 € les trois premiers jours. Sauf résiliation avant la fin de l’essai, Whop prélève ensuite 3,99 € TTC tous les 30 jours. Créer un compte seul ne déclenche aucun prélèvement.'],
 ['J’ai déjà souscrit sur Whop. Comment retrouver mon accès ?', 'Crée ton compte COMEBACK avec l’adresse utilisée sur Whop. Confirme-la par e-mail. Si nécessaire, utilise « Retrouver mon abonnement Whop » avant tout nouvel achat.'],
 ...faq.slice(2)
]
const discoveryFaq=[
 ['Combien ça coûte ?', 'Dès que tu enregistres ton parcours, tu as 3 jours gratuits sans carte. Pour continuer tes missions personnalisées, il faut ensuite un abonnement à 3,99 € TTC tous les 30 jours. Seule la mission de découverte du jour reste gratuite.'],
 ['Où retrouver ma progression ?', 'Rouvre COMEBACK sur le même appareil, dans le même navigateur. Tes données restent ici. Si tu as ouvert le lien depuis une messagerie, passe dans Chrome ou Safari avant de démarrer.'],
 ['Est-ce que je serai débité après la découverte ?', 'Non. La découverte sans carte se termine sans débit. Seule la confirmation sur Whop crée un abonnement avec renouvellement automatique.'],
 faq[2],faq[3],
 ['Comment recevoir un rappel ?', 'Ouvre Profil, puis Programmer un rappel. Choisis l’heure et ajoute le fichier téléchargé à ton agenda.'],
 faq[5]
]
export function Landing(){
 const {open,app,setMode,visitor,showPreview,startLocal,startDiscovery}=ui(),[menu,toggle]=useState(false)
 const [saved]=useState(()=>{try{return !!loadLocal(window.localStorage)}catch{return false}})
 const start=(m='')=>{
  if(!m){
   toggle(false)
   const area=document.getElementById('parcours')
   area?.focus({preventScroll:true})
   area?.scrollIntoView({block:'start'})
   return
  }
  if(app.local)return startLocal(m)
  if(visitor||(!app.private&&!app.sales))return open('preview')
  setMode(m);open('signup')
 }
 return <div className="landing"><div className="hero">
 <header className="wrap"><Logo/><nav className={menu?'open':''}>{[[tr('Parcours'),'parcours'],[tr('Démo'),'methode'],[tr('Tarif'),'tarif'],[tr('Questions'),'faq']].map(([t,id])=><a key={id} href={'#'+id} onClick={()=>toggle(false)}>{tr(t)}</a>)}</nav>
 <div className="actions"><Language compact/>{app.local?null:visitor?<button onClick={()=>showPreview(false)}>{tr("Retour")}</button>:<button onClick={()=>open('login')}>{tr("Connexion")}</button>}<button className="outline" aria-label={tr("Installer COMEBACK")} onClick={()=>open('install')}><Download size={17}/><span>{tr("Installer")}</span></button><button className="hamb" aria-label="Menu" aria-expanded={menu} onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button></div></header>
 <div className="heroin wrap">
 <Label>Sport <b>·</b> Business <b>·</b> {tr("Les deux")}</Label>
 <h1>{tr("Ton comeback")}<br/><em>{tr("commence ici.")}</em></h1>
 <p>{tr("Choisis ton objectif. Chaque jour, ouvre ta mission, passe à l’action et vois ta progression.")}</p>
 <div className="offerHero">
 {app.local?<><small className="trialLabel"><Check size={17} aria-hidden="true"/>{tr("3 jours gratuits · Sans compte ni carte")}</small>
 <Button onClick={()=>start()}>{tr("Choisir mon parcours")}</Button>
 <SubscriptionLink/>
  {app.temporary&&<small role="alert">{tr("Stockage indisponible. Ta progression sera temporaire.")}</small>}</>:<>
 <div className="trialHead"><div><strong>{tr("3 jours gratuits")}</strong><small>{app.whopTrial?tr('À l’activation sur Whop'):tr('Sans carte bancaire')}</small></div><div><strong>{tr("3,99 €")} <i>{tr("/ 30 j")}</i></strong><small>{app.whopTrial?tr('TTC après l’essai'):tr('Si tu t’abonnes')}</small></div></div>
 <AvailabilityNotice/>
 {app.sales&&!app.private&&!visitor&&app.whopTrial?<PlanAction/>:
 <Button onClick={()=>start()}>{!app.private&&!app.sales?tr('Découvrir une mission'):app.capacity.full?tr('Voir mes options'):tr('Essayer gratuitement')}</Button>}
 <small>{app.whopTrial?tr('Un moyen de paiement est demandé sur Whop. Résilie avant la fin de l’essai pour éviter tout prélèvement.'):app.sales?tr('Fin de l’essai sans débit. Prix TTC avant confirmation.'):tr('Aucun paiement depuis cette page.')}</small>
 {app.sales&&app.whopTrial&&!visitor&&<button type="button" className="link" onClick={startDiscovery}>{saved?tr('Reprendre ma découverte'):tr('Essayer 3 jours sans carte')} <ChevronRight size={17}/></button>}</>}
 </div>
 </div>

 </div>
 <section id="parcours" tabIndex={-1} aria-labelledby="goalTitle" className="wrap section"><div className="headline"><div><Label>{tr("Choisis ton parcours")}</Label><h2 id="goalTitle">{tr("Ton")} <em>{tr("objectif")}</em></h2></div><p>{tr("Tu pourras changer de parcours dans ton profil.")}</p></div>
 <div className="cards">{tracks.map(([key,title,desc,Icon],i)=><button className={'route r'+i} key={key} onClick={()=>start(key)}>
 <div className="pic"/><div className="routecontent"><Icon size={26}/><div><h3>{title}</h3><p>{tr(desc)}</p></div><span className="go"><ChevronRight/></span></div></button>)}</div></section>
 <section className="wrap method section" id="methode"><div><Label>{tr("Démonstration")}</Label><h2>{tr("Essaie une")}<br/><em>mission.</em></h2>
 <p>{tr("Teste le chrono de sport ou écris ta première offre. La démo ne démarre pas tes trois jours gratuits.")}</p>
 </div><Preview/></section>
 <section id="tarif" className="wrap section"><div className="pricing">
  <div><Label>Sport + Business + Total</Label><h2>{tr("3 jours")}<br/><em>{tr("gratuits.")}</em></h2>
   <p>{app.whopTrial?tr('À la confirmation sur Whop, tu paies 0 € pendant 3 jours. Un moyen de paiement est demandé. Résilie avant la fin de l’essai pour éviter le premier débit.'):tr('Teste ton parcours sans carte. Après les 3 jours, un abonnement est nécessaire pour garder tes missions personnalisées, ton planning et ton suivi.')}</p>
  </div>
  <div className="planColumn">
   <Label>{tr('Abonnement COMEBACK')}</Label>
   <PlanTerms/>
   {app.local||app.whopTrial?<PlanAction/>:<Button onClick={()=>start()}>{app.private||app.sales?tr('Commencer gratuitement'):tr('Découvrir une mission')}</Button>}
   {app.local&&<button className="link" onClick={()=>start()}>{tr('Essayer 3 jours sans carte')} <ChevronRight size={17}/></button>}
  </div>
 </div></section>
 <section className="wrap faq section" id="faq"><div><Label>FAQ</Label><h2>{tr("Des questions")}<em>?</em></h2></div><div>{(app.local?discoveryFaq:app.whopTrial?subscriptionFaq:faq).map(([q,a])=><details key={q}><summary>{tr(q)}<Plus/></summary><p>{tr(a)}</p></details>)}</div></section>
 <div className="wrap"><Footer/></div></div>
}
export function Preview(){
 const {open,setMode,visitor,showPreview,app,startLocal}=ui()
 const [kind,pick]=useState(0),[audience,target]=useState(''),[result,deliver]=useState(''),[running,run]=useState(0),[time,tick]=useState(30)
 React.useEffect(()=>{
  if(!running)return
  const i=setInterval(()=>{const t=Math.max(0,Math.ceil((running-Date.now())/1000));tick(t);if(!t)run(0)},180)
  return ()=>clearInterval(i)
 },[running])
 const ready=kind?(audience.trim()&&result.trim()):time===0
 return <div className="box trycard stack"><Label>{tr("Exemple gratuit")}</Label>
 <Choices items={['Sport','Business']} value={kind} change={i=>{run(0);pick(i)}}/>
 {kind===0?<><h4>{tr("30 secondes de marche")}</h4><p>{tr("Marche tranquillement sur place, à ton rythme. Tu peux faire une pause à tout moment.")}</p>
 <div className="stopwatch" role="timer">00:{String(time).padStart(2,'0')}</div><Progress v={(30-time)*100/30}/>
 {time>0?<Button icon={false} style="secondary" onClick={()=>run(running?0:Date.now()+1000*time)}>{running?'Pause':time===30?tr('Lancer le chrono'):tr('Reprendre')}</Button>:<button className="link" onClick={()=>tick(30)}>{tr("Recommencer")}</button>}</>:
 <><h4>{tr("Ton offre en une phrase")}</h4>
 <Field label={tr("Qui veux-tu aider ?")} maxLength={70} placeholder={tr("les créateurs")} value={audience} onChange={e=>target(e.target.value)}/>
 <Field label={tr("À faire quoi ?")} maxLength={120} placeholder={tr("publier trois vidéos par semaine")} value={result} onChange={e=>deliver(e.target.value)}/>
 <div className="paper">{tr("J’aide")} <b>{audience.trim()||'…'}</b> {tr("à")} <b>{result.trim()||'…'}</b>.</div></>}
 {ready&&<div className="link"><Check size={18}/>{kind?tr('Ta première offre prend forme.'):tr('Première mission terminée.')}</div>}
 {app.local?<Button onClick={()=>startLocal(kind?'business':'sport')}>{tr("Créer mon parcours")} {kind?'Business':'Sport'}</Button>:visitor?<Button onClick={()=>showPreview(false)}>{tr("Retour à mon compte privé")}</Button>:app.private||app.sales?<Button onClick={()=>{setMode(kind?'business':'sport');open('signup')}}>{app.whopTrial?tr('Créer mon compte'):tr('Essayer 3 jours sans carte')}</Button>:<small>{tr("Les inscriptions ouvrent après validation du parcours.")}</small>}<small>{tr("Exercice de démonstration non enregistré.")}</small></div>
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
function BusinessOptions({p,patch}:any){
 return <><Field label={tr("Nom de ton projet")} placeholder={tr("Mon projet")} value={p.project} onChange={e=>patch({project:e.target.value})} maxLength={45}/>
 <Picker label={tr("Tu travailles dans quoi ?")} value={p.sector} options={sectors} change={sector=>patch({sector})}/>
 <Field label={p.sector===sectors.at(-1)?tr('Ton activité'):tr('Ta spécialité (facultatif)')} maxLength={85} value={p.specialty||''} required={p.sector===sectors.at(-1)} onChange={e=>patch({specialty:e.target.value})} placeholder={tr("Ex. Montage de vidéos courtes")}/>
 <Picker label={tr("Où en es-tu ?")} value={stages[p.stage]} options={stages} change={v=>patch({stage:stages.indexOf(v)})}/>
 <Picker label={tr("Ta priorité du moment")} value={p.priority} options={priorities} change={priority=>patch({priority})}/>
 <Picker label={tr("À qui s’adresse ton offre ?")} value={p.audience} options={audiences} change={audience=>patch({audience})}/>
 <Field label={tr("Chiffre d’affaires visé sur la période (€)")} type="number" min={1} max={10000000} required value={p.target||''} onChange={e=>patch({target:+e.target.value})}/></>
}
export function Wizard({edit=false}){
 const {mode,save,s,close,app,open,notify,backToTracks,nav}=ui()
 // Never upload an anonymous browser profile until its owner chooses to import it.
 const [discovery]=useState(()=>{
  if(edit||app.local||app.private||!app.profile?.access||app.profile.revision!==0||s)return null
  try{return loadLocal(window.localStorage)}catch{return null}
 })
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
 const [p,set]=useState<any>(()=>edit?s.p:newProfile(day(new Date(),tz),tz,mode))
 const [saving,busy]=useState(false)
 const patch=obj=>set(old=>({...old,...obj}))
 const isSport=p.mode!=='business',isBusiness=p.mode!=='sport'
 const updateMode=(mode:string)=>patch({mode})
 const [advanced,more]=useState(edit)
 const [choosing,choose]=useState(false)
 const heading=tracks.find(t=>t[0]===p.mode)[1]
 const next=async e=>{
  e.preventDefault()
  if(saving)return
  if(!p.name.trim())return notify(tr('Choisis un prénom ou un pseudo.'))
  if(!p.days.length)return notify(tr('Choisis au moins un jour.'))
  if(isSport&&p.sport===sports.at(-1)&&!p.sportDetail?.trim())return notify(tr('Précise ton objectif sportif.'))
  if(isBusiness&&p.sector===sectors.at(-1)&&!p.specialty?.trim())return notify(tr('Précise ton activité.'))
  busy(true)
  try{
   const profile={...p,name:p.name.trim(),project:p.project.trim()||(isBusiness?tr('Mon projet'):''),sportDetail:p.sport===sports.at(-1)?p.sportDetail?.trim()||'':''}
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
 const today=wd(day(new Date(),p.tz))
 const week=p.days.slice().sort((a,b)=>(a-today+7)%7-(b-today+7)%7).map(i=>[tr('lundi'),tr('mardi'),tr('mercredi'),tr('jeudi'),tr('vendredi'),tr('samedi'),tr('dimanche')][i]).join(', ')
 const budget=<div className="group"><b>{tr("Temps disponible par jour")}</b><Choices value={[15,30,45,60,90].indexOf(p.minutes)} items={['15 min','30 min','45 min','1 h','1 h 30']} change={i=>patch({minutes:[15,30,45,60,90][i]})}/></div>
 const schedule=<>
  <div className="group"><b>{tr("Jours de la semaine")}</b>
  <div className="daypick">{days.map((k,i)=><button key={i} aria-pressed={p.days.includes(i)} type="button" className={p.days.includes(i)?'selected':''} onClick={()=>patch({days:p.days.includes(i)?p.days.filter(v=>v!==i):[...p.days,i]})}>{tr(k)}</button>)}</div>
  <small>{!p.days.length?tr('Choisis au moins un jour.'):tr('Les jours non sélectionnés sont des jours de repos.')}</small></div>
  <div className="group"><b>{tr("Durée du parcours")}</b><Choices value={[14,30,60,90].indexOf(p.horizon)} items={['14 jours','30 jours','60 jours','90 jours']} change={i=>patch({horizon:[14,30,60,90][i]})}/></div>
 </>
 const modesList=<div className="group"><b>{tr("Parcours")}</b><Choices items={['Sport','Business','Les deux']} value={tracks.findIndex(t=>t[0]===p.mode)} change={i=>updateMode(tracks[i][0])}/></div>
 const shortForm=!edit
 return <div className={edit?'':'fullpage setupPage'}><div className={edit?'wizard editor':'wizard box setupCard'}>
 {!edit&&<div className="row"><Logo/><Language compact/><button onClick={()=>app.local?backToTracks():choose(!choosing)} className="backTrack"><ArrowLeft size={16}/>{tr("Parcours")}</button></div>}
 <div><Label>{edit?tr('Mon profil'):heading}</Label><h2>{edit?tr('Mon parcours'):tr('À ton rythme')}</h2></div>
 {discovery&&<div className="box group importDiscovery">
  <b>{tr('Ton parcours sur cet appareil')} · {discovery.state.p.name}</b>
  <small>{tr('Si ce parcours est le tien, tu peux copier tes missions, tes notes et tes projets dans ce compte. La copie locale sera conservée. Sinon, crée un nouveau parcours ci-dessous.')}</small>
  <Button style="secondary" disabled={saving} onClick={resume}>{tr('Importer mon parcours')}</Button>
 </div>}
 <form onSubmit={next} className="stack" onInvalid={ev=>{
  let parent=(ev.target as HTMLElement).parentElement
  while(parent){if(parent instanceof HTMLDetailsElement)parent.open=true;parent=parent.parentElement}
 }}>
 {(edit||choosing)&&modesList}
 <Field label={tr("Prénom ou pseudo")} placeholder={tr("Ex. Sam")} autoComplete="nickname" value={p.name} onChange={e=>patch({name:e.target.value})} required maxLength={32}/>
 {shortForm&&isSport&&<div className="pickerLine">
  <Picker label={tr("Objectif sportif")} value={p.sport} options={sports} change={sport=>patch({sport})}/>
  <Picker label={tr("Niveau")} value={['Débutant','Intermédiaire','Régulier'][p.level]} options={['Débutant','Intermédiaire','Régulier']} change={v=>patch({level:['Débutant','Intermédiaire','Régulier'].indexOf(v)})}/></div>}
 {shortForm&&isSport&&p.sport===sports.at(-1)&&<Field label={tr("Ton objectif personnel")} maxLength={85} value={p.sportDetail||''} required onChange={e=>patch({sportDetail:e.target.value})} placeholder={tr("Ex. Préparer une randonnée")}/>}
 {shortForm&&isBusiness&&<Picker label={tr("Où en est ton projet ?")} value={stages[p.stage]} options={stages} change={v=>patch({stage:stages.indexOf(v)})}/>}
 {shortForm&&isBusiness&&<Picker label={tr("Ton activité")} value={p.sector} options={sectors} change={sector=>patch({sector})}/>}
 {shortForm&&isBusiness&&p.sector===sectors.at(-1)&&<Field label={tr("Précise ton activité")} required value={p.specialty||''} maxLength={85} onChange={e=>patch({specialty:e.target.value})}/>}
 {budget}
 {!advanced?<div className="scheduleStrip"><CalendarDays size={20}/><span><b>{tr("Chaque semaine")}</b><small>{week}</small></span><button type="button" className="link" onClick={()=>more(true)}>{tr("Modifier")}</button></div>:
 <div className="editGroups">
 <details open={!edit}><summary>{tr("Jours et durée")} <Plus size={19}/></summary><div className="stack">{schedule}</div></details>
 {isSport&&edit&&<details><summary>{tr("Objectif, niveau et matériel")} <Plus size={19}/></summary><div className="stack"><SportOptions p={p} patch={patch}/></div></details>}
 {isBusiness&&edit&&<details><summary>{tr("Projet et objectif de ventes")} <Plus size={19}/></summary><div className="stack"><BusinessOptions p={p} patch={patch}/></div></details>}
 {edit&&<details><summary>{tr("Motivation")} <Plus size={19}/></summary><div className="stack"><label>{tr("Pourquoi as-tu envie de reprendre ?")}<textarea rows={3} value={p.why} placeholder={tr("Je veux pouvoir me dire que…")} onChange={e=>patch({why:e.target.value})} maxLength={300}/></label>
 {group(tr('Quel ton préfères-tu ?'),['Direct','Encourageant'],'tone',true)}</div></details>}
 </div>}
 <div className="formEnd">
 <Button disabled={saving||!p.days.length}>{saving?tr('Enregistrement…'):edit?tr('Enregistrer les modifications'):!p.days.includes(today)?tr('Voir mon planning'):p.mode==='total'?tr('Voir mes deux missions'):tr('Voir ma mission du jour')}</Button>
 {!edit&&<small>{tr("Tu peux tout ajuster dans Profil.")}{app.local&&<> {app.temporary?tr('Attention, tes données seront perdues en fermant cet onglet.'):tr('3 jours gratuits. Progression enregistrée dans ce navigateur.')} <button type="button" className="link" onClick={()=>open('legal','Confidentialité')}>{tr("Confidentialité")}</button></>}</small>}
 </div>
 </form></div></div>
}
