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
 ['Combien ça coûte ?', 'Tu profites de trois jours gratuits à partir du moment où tu enregistres ton parcours. Ensuite, tu gardes une mission gratuite par jour. Aucun paiement, aucune carte.'],
 ['Où retrouver ma progression ?', 'Rouvre COMEBACK sur le même appareil, dans le même navigateur. Tes données restent ici. Si tu as ouvert le lien depuis une messagerie, passe dans Chrome ou Safari avant de démarrer.'],
 faq[2],faq[3],
 ['Comment recevoir un rappel ?', 'Ouvre Profil, puis Programmer un rappel. Choisis l’heure et ajoute le fichier téléchargé à ton agenda.'],
 faq[5]
]
export function Landing(){
 const {open,app,setMode,visitor,showPreview,startLocal}=ui(),[menu,toggle]=useState(false)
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
 <header className="wrap"><Logo/><nav className={menu?'open':''}>{[['Parcours','parcours'],['Démo','methode'],[app.local?'Accès gratuit':'Tarif','tarif'],['Questions','faq']].map(([t,id])=><a key={id} href={'#'+id} onClick={()=>toggle(false)}>{t}</a>)}</nav>
 <div className="actions">{app.local?null:visitor?<button onClick={()=>showPreview(false)}>Retour</button>:<button onClick={()=>open('login')}>Connexion</button>}<button className="outline" aria-label="Installer COMEBACK" onClick={()=>open('install')}><Download size={17}/><span>Installer</span></button><button className="hamb" aria-label="Menu" aria-expanded={menu} onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button></div></header>
 <div className="heroin wrap">
 <Label>Sport <b>·</b> Business <b>·</b> Les deux</Label>
 <h1>Ton comeback<br/><em>commence ici.</em></h1>
 <p>Une séance de sport, une mission pour ton projet ou les deux. Laisse-toi guider, étape par étape.</p>
 <div className="offerHero">
 {app.local?<><Button onClick={()=>start()}>Choisir mon parcours</Button>
 <small>3 jours gratuits · Sans compte ni carte</small>
 {app.temporary&&<small role="alert">Stockage indisponible. Ta progression sera temporaire.</small>}</>:<>
 <div className="trialHead"><div><strong>3 jours gratuits</strong><small>{app.whopTrial?'À l’activation sur Whop':'Sans carte bancaire'}</small></div><div><strong>3,99 € <i>/ 30 j</i></strong><small>{app.whopTrial?'TTC après l’essai':'Si tu t’abonnes'}</small></div></div>
 <AvailabilityNotice/>
 <Button onClick={()=>start()}>{!app.private&&!app.sales?'Découvrir une mission':app.whopTrial?app.capacity.full?'Voir mes options':'Choisir mon parcours':app.capacity.full?'Garder mes 3 jours gratuits':'Essayer gratuitement'}</Button>
 <small>{app.whopTrial?'Renouvellement automatique sauf résiliation avant la fin de l’essai.':app.sales?'Fin de l’essai sans débit. Prix TTC avant confirmation.':'Tarif cible : ouverture des ventes après vérification du total.'}</small></>}

 </div>
 </div>

 </div>
 <section id="parcours" tabIndex={-1} aria-labelledby="goalTitle" className="wrap section"><div className="headline"><div><Label>Choisis ton parcours</Label><h2 id="goalTitle">Ton <em>objectif</em></h2></div><p>Tu pourras changer de parcours dans ton profil.</p></div>
 <div className="cards">{tracks.map(([key,title,desc,Icon],i)=><button className={'route r'+i} key={key} onClick={()=>start(key)}>
 <div className="pic"/><div className="routecontent"><Icon size={26}/><div><h3>{title}</h3><p>{desc}</p></div><span className="go"><ChevronRight/></span></div></button>)}</div></section>
 <section className="wrap method section" id="methode"><div><Label>Démonstration</Label><h2>Essaie une<br/><em>mission.</em></h2>
 <p>Teste le chrono de sport ou écris ta première offre. La démo ne démarre pas tes trois jours gratuits.</p>
 </div><Preview/></section>
 <section id="tarif" className="wrap section"><div className="pricing">{app.local?<><div><Label>Sport + Business + Total</Label><h2>3 jours<br/><em>gratuits.</em></h2>
 <p>Choisis ton rythme, teste tes séances et avance sur ton projet. Après les trois jours, une mission gratuite t’attend chaque jour.</p></div>
 <div><Label>Abonnement à venir</Label><h3>3,99 € <span>TTC / 30 jours</span></h3>
 <p>Les ventes sont fermées. Tu peux commencer gratuitement, sans carte ni engagement.</p>
 <Button onClick={()=>start()}>Choisir mon parcours</Button>
 <small>Découverte sans compte. Aucune réservation ni souscription automatique.</small></div></>:<><div><Label>Sport + Business + Total</Label><h2>Essaye pendant<br/><em>3 jours.</em></h2><p>{app.whopTrial?'Un moyen de paiement est demandé sur Whop. Résilie avant la fin de l’essai pour éviter tout prélèvement.':'Sans carte. L’essai se termine sans prélèvement.'}</p></div><div><h3>3,99 € <span>/ 30 jours</span></h3><AvailabilityNotice/><Button onClick={()=>start()}>{!app.private&&!app.sales?'Découvrir une mission':app.whopTrial?'Choisir mon parcours':'Commencer gratuitement'}</Button><small>{app.sales?'Abonnement facultatif, prix TTC. Si tu le choisis, il se renouvelle tous les 30 jours. Résiliable à tout moment.':'Tarif cible, ventes fermées jusqu’à validation.'}</small></div></>}</div></section>
 <section className="wrap faq section" id="faq"><div><Label>FAQ</Label><h2>Des questions <em>?</em></h2></div><div>{(app.local?discoveryFaq:app.whopTrial?subscriptionFaq:faq).map(([q,a])=><details key={q}><summary>{q}<Plus/></summary><p>{a}</p></details>)}</div></section>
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
 return <div className="box trycard stack"><Label>Exemple gratuit</Label>
 <Choices items={['Sport','Business']} value={kind} change={i=>{run(0);pick(i)}}/>
 {kind===0?<><h4>30 secondes de marche</h4><p>Marche tranquillement sur place, à ton rythme. Tu peux faire une pause à tout moment.</p>
 <div className="stopwatch" role="timer">00:{String(time).padStart(2,'0')}</div><Progress v={(30-time)*100/30}/>
 {time>0?<Button icon={false} style="secondary" onClick={()=>run(running?0:Date.now()+1000*time)}>{running?'Pause':time===30?'Lancer le chrono':'Reprendre'}</Button>:<button className="link" onClick={()=>tick(30)}>Recommencer</button>}</>:
 <><h4>Ton offre en une phrase</h4>
 <Field label="Qui veux-tu aider ?" maxLength={70} placeholder="les créateurs" value={audience} onChange={e=>target(e.target.value)}/>
 <Field label="À faire quoi ?" maxLength={120} placeholder="publier trois vidéos par semaine" value={result} onChange={e=>deliver(e.target.value)}/>
 <div className="paper">J’aide <b>{audience.trim()||'…'}</b> à <b>{result.trim()||'…'}</b>.</div></>}
 {ready&&<div className="link"><Check size={18}/>{kind?'Ta première offre prend forme.':'Première mission terminée.'}</div>}
 {app.local?<Button onClick={()=>startLocal(kind?'business':'sport')}>Créer mon parcours {kind?'Business':'Sport'}</Button>:visitor?<Button onClick={()=>showPreview(false)}>Retour à mon compte privé</Button>:app.private||app.sales?<Button onClick={()=>{setMode(kind?'business':'sport');open('signup')}}>{app.whopTrial?'Créer mon compte':'Essayer 3 jours sans carte'}</Button>:<small>Les inscriptions ouvrent après validation du parcours.</small>}<small>Exercice de démonstration non enregistré.</small></div>
}
function Picker({label,value,options,change}:any){
 return <label className="picker">{label}<select aria-label={label} value={value||options[0]} onChange={e=>change(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select></label>
}
function SportOptions({p,patch}:any){
 const selected=p.zones||[zones[0]]
 const toggle=z=>{
  if(z===zones[0])return patch({zones:[z]})
  const next=selected.includes(z)?selected.filter(v=>v!==z):[...selected.filter(v=>v!==zones[0]),z]
  patch({zones:next.length?next:[zones[0]]})
 }
 return <>
 <Picker label="Quel est ton objectif ?" value={p.sport} options={sports} change={sport=>patch({sport})}/>
 {p.sport===sports.at(-1)&&<Field label="Ton objectif personnel" maxLength={85} value={p.sportDetail||''} required onChange={e=>patch({sportDetail:e.target.value})} placeholder="Ex. Me préparer pour une randonnée"/>}
 <div className="group"><div className="row"><b>Quelles zones travailler ?</b><small>3 max.</small></div>
 <div className="choices zonePills">{zones.map(z=><button type="button" className={selected.includes(z)?'selected':''} key={z} aria-pressed={selected.includes(z)} disabled={z!==zones[0]&&selected.length===3&&!selected.includes(z)} onClick={()=>toggle(z)}>{selected.includes(z)&&<Check size={14}/>} {z}</button>)}</div></div>
 <div className="group"><b>Ton niveau</b><Choices items={['Débutant','Intermédiaire','Régulier']} value={p.level} change={level=>patch({level})}/></div>
 <div className="pickGrid"><Picker label="Matériel" value={p.equipment} options={gear} change={equipment=>patch({equipment})}/><Picker label="Type de séance" value={p.style} options={styles} change={style=>patch({style})}/></div>
 <small>Après chaque séance, ton ressenti aide à ajuster la suivante.</small></>
}
function BusinessOptions({p,patch}:any){
 return <><Field label="Nom de ton projet" placeholder="Mon projet" value={p.project} onChange={e=>patch({project:e.target.value})} maxLength={45}/>
 <Picker label="Tu travailles dans quoi ?" value={p.sector} options={sectors} change={sector=>patch({sector})}/>
 <Field label={p.sector===sectors.at(-1)?'Ton activité':'Ta spécialité (facultatif)'} maxLength={85} value={p.specialty||''} required={p.sector===sectors.at(-1)} onChange={e=>patch({specialty:e.target.value})} placeholder="Ex. Montage de vidéos courtes"/>
 <Picker label="Où en es-tu ?" value={stages[p.stage]} options={stages} change={v=>patch({stage:stages.indexOf(v)})}/>
 <Picker label="Ta priorité du moment" value={p.priority} options={priorities} change={priority=>patch({priority})}/>
 <Picker label="À qui s’adresse ton offre ?" value={p.audience} options={audiences} change={audience=>patch({audience})}/>
 <Field label="Chiffre d’affaires visé sur la période (€)" type="number" min={1} max={10000000} required value={p.target||''} onChange={e=>patch({target:+e.target.value})}/></>
}
export function Wizard({edit=false}){
 const {mode,save,s,close,app,open,notify,backToTracks,nav}=ui()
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
  if(!p.name.trim())return notify('Choisis un prénom ou un pseudo.')
  if(!p.days.length)return notify('Choisis au moins un jour.')
  if(isSport&&p.sport===sports.at(-1)&&!p.sportDetail?.trim())return notify('Précise ton objectif sportif.')
  if(isBusiness&&p.sector===sectors.at(-1)&&!p.specialty?.trim())return notify('Précise ton activité.')
  busy(true)
  try{
   const profile={...p,name:p.name.trim(),project:p.project.trim()||(isBusiness?'Mon projet':''),sportDetail:p.sport===sports.at(-1)?p.sportDetail?.trim()||'':''}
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
   if(edit)notify('Parcours mis à jour')
   else if(!profile.days.includes(wd(day(new Date(),profile.tz))))nav('Planning')
   window.scrollTo({top:0,behavior:'instant'})
  }catch{}finally{busy(false)}
 }
 const group=(label,items,key,byIndex=false)=><div className="group"><b>{label}</b><Choices items={items} value={byIndex?p[key]:items.indexOf(p[key])} change={i=>patch({[key]:byIndex?i:items[i]})}/></div>
 const today=wd(day(new Date(),p.tz))
 const week=p.days.slice().sort((a,b)=>(a-today+7)%7-(b-today+7)%7).map(i=>['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'][i]).join(', ')
 const budget=<div className="group"><b>Temps disponible par jour</b><Choices value={[15,30,45,60,90].indexOf(p.minutes)} items={['15 min','30 min','45 min','1 h','1 h 30']} change={i=>patch({minutes:[15,30,45,60,90][i]})}/></div>
 const schedule=<>
  <div className="group"><b>Jours de la semaine</b>
  <div className="daypick">{days.map((k,i)=><button key={i} aria-pressed={p.days.includes(i)} type="button" className={p.days.includes(i)?'selected':''} onClick={()=>patch({days:p.days.includes(i)?p.days.filter(v=>v!==i):[...p.days,i]})}>{k}</button>)}</div>
  <small>{!p.days.length?'Choisis au moins un jour.':'Les jours non sélectionnés sont des jours de repos.'}</small></div>
  <div className="group"><b>Durée du parcours</b><Choices value={[14,30,60,90].indexOf(p.horizon)} items={['14 jours','30 jours','60 jours','90 jours']} change={i=>patch({horizon:[14,30,60,90][i]})}/></div>
 </>
 const modesList=<div className="group"><b>Parcours</b><Choices items={['Sport','Business','Les deux']} value={tracks.findIndex(t=>t[0]===p.mode)} change={i=>updateMode(tracks[i][0])}/></div>
 const shortForm=!edit
 return <div className={edit?'':'fullpage setupPage'}><div className={edit?'wizard editor':'wizard box setupCard'}>
 {!edit&&<div className="row"><Logo/><button onClick={()=>app.local?backToTracks():choose(!choosing)} className="backTrack"><ArrowLeft size={16}/>Parcours</button></div>}
 <div><Label>{edit?'Mon profil':heading}</Label><h2>{edit?'Mon parcours':'À ton rythme'}</h2></div>
 <form onSubmit={next} className="stack" onInvalid={ev=>{
  let parent=(ev.target as HTMLElement).parentElement
  while(parent){if(parent instanceof HTMLDetailsElement)parent.open=true;parent=parent.parentElement}
 }}>
 {(edit||choosing)&&modesList}
 <Field label="Prénom ou pseudo" placeholder="Ex. Sam" autoComplete="nickname" value={p.name} onChange={e=>patch({name:e.target.value})} required maxLength={32}/>
 {shortForm&&isSport&&<div className="pickerLine">
  <Picker label="Objectif sportif" value={p.sport} options={sports} change={sport=>patch({sport})}/>
  <Picker label="Niveau" value={['Débutant','Intermédiaire','Régulier'][p.level]} options={['Débutant','Intermédiaire','Régulier']} change={v=>patch({level:['Débutant','Intermédiaire','Régulier'].indexOf(v)})}/></div>}
 {shortForm&&isSport&&p.sport===sports.at(-1)&&<Field label="Ton objectif personnel" maxLength={85} value={p.sportDetail||''} required onChange={e=>patch({sportDetail:e.target.value})} placeholder="Ex. Préparer une randonnée"/>}
 {shortForm&&isBusiness&&<Picker label="Où en est ton projet ?" value={stages[p.stage]} options={stages} change={v=>patch({stage:stages.indexOf(v)})}/>}
 {shortForm&&isBusiness&&<Picker label="Ton activité" value={p.sector} options={sectors} change={sector=>patch({sector})}/>}
 {shortForm&&isBusiness&&p.sector===sectors.at(-1)&&<Field label="Précise ton activité" required value={p.specialty||''} maxLength={85} onChange={e=>patch({specialty:e.target.value})}/>}
 {budget}
 {!advanced?<div className="scheduleStrip"><CalendarDays size={20}/><span><b>Chaque semaine</b><small>{week}</small></span><button type="button" className="link" onClick={()=>more(true)}>Modifier</button></div>:
 <div className="editGroups">
 <details open={!edit}><summary>Jours et durée <Plus size={19}/></summary><div className="stack">{schedule}</div></details>
 {isSport&&edit&&<details><summary>Objectif, niveau et matériel <Plus size={19}/></summary><div className="stack"><SportOptions p={p} patch={patch}/></div></details>}
 {isBusiness&&edit&&<details><summary>Projet et objectif de ventes <Plus size={19}/></summary><div className="stack"><BusinessOptions p={p} patch={patch}/></div></details>}
 {edit&&<details><summary>Motivation <Plus size={19}/></summary><div className="stack"><label>Pourquoi as-tu envie de reprendre ?<textarea rows={3} value={p.why} placeholder="Je veux pouvoir me dire que…" onChange={e=>patch({why:e.target.value})} maxLength={300}/></label>
 {group('Quel ton préfères-tu ?',['Direct','Encourageant'],'tone',true)}</div></details>}
 </div>}
 <div className="formEnd">
 <Button disabled={saving||!p.days.length}>{saving?'Enregistrement…':edit?'Enregistrer les modifications':!p.days.includes(today)?'Voir mon planning':p.mode==='total'?'Voir mes deux missions':'Voir ma mission du jour'}</Button>
 {!edit&&<small>Tu peux tout ajuster dans Profil.{app.local&&<> {app.temporary?'Attention, tes données seront perdues en fermant cet onglet.':'3 jours gratuits. Progression enregistrée dans ce navigateur.'} <button type="button" className="link" onClick={()=>open('legal','Confidentialité')}>Confidentialité</button></>}</small>}
 </div>
 </form></div></div>
}
