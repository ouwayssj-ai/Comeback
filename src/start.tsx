import {AvailabilityNotice} from './availability'
import React,{useState} from 'react'
import {ArrowUpRight,ArrowRight,ArrowLeft,Check,ChevronDown,ChevronRight,Download,Dumbbell,Flame,TrendingUp,Mountain,Play,Bell,CalendarDays,ChartNoAxesCombined,CheckCircle2,Menu,Footprints,X,Target,Minus,Plus} from 'lucide-react'
import {Button,Label,Logo,ui,Footer,Field,Choices,IconBtn,Progress,api} from './ui'
import {newProfile,day,fresh,days,sports,sectors,modes,stages,plan,zones,gear,styles,priorities,audiences} from './plan'
export const tracks=[
 ['sport','Sport','Des séances adaptées à ton niveau, ton matériel et ton emploi du temps.',Dumbbell],
 ['business','Business','Rédige ton offre, calcule ta marge et prépare tes relances au même endroit.',TrendingUp],
 ['total','Total','Une séance et une action pour ton projet, dans le temps que tu as choisi.',Mountain]
] as const
const faq=[
 ['Et si les 25 places sont prises ?','Ton essai de 72 heures continue normalement. Tu gardes ensuite une mission gratuite par jour tant que les abonnements sont complets. La liste d’attente est facultative et sans carte. Tu consultes ton rang dans l’appli.'],
 ['Que se passe-t-il après les trois jours ?','À la fin de l’essai, l’accès aux missions personnalisées s’arrête. Aucun débit, aucun abonnement automatique. Tu peux choisir de t’abonner ou simplement exporter tes données.'],
 ['Est-ce que je peux changer de parcours ?','Oui. Ouvre Profil, puis Modifier mon parcours. Tes journées déjà enregistrées, tes notes et tes résultats restent disponibles.'],
 ['Et si je manque une journée ?','Reprends avec les missions du jour ou choisis la version courte. Tes progrès restent acquis et les jours de repos prévus préservent ta série.'],
 ['Comment fonctionnent les rappels ?','Tu choisis de zéro à quatre créneaux par jour. Après la pensée du matin, les rappels dépendent des missions restantes. Ils nécessitent ton autorisation et un appareil compatible.'],
 ['Faut-il passer par un magasin d’applications ?','Non. Ouvre COMEBACK dans ton navigateur, puis utilise Installer. Sur iPhone, ajoute le site à ton écran d’accueil depuis le menu Partager de Safari.'],
 ['Comment arrêter mon abonnement ?','Depuis Profil, tu peux gérer ton abonnement sur Whop ou déposer ta demande de résiliation. La résiliation arrête le prochain renouvellement. Tu conserves en principe l’accès jusqu’à la fin de la période réglée.']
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
 const start=(m='total')=>{if(app.local)return startLocal(m);if(visitor||(!app.private&&!app.sales))return open('preview');setMode(m);open('signup')}
 return <div className="landing"><div className="hero">
 <header className="wrap"><Logo/><nav className={menu?'open':''}>{[['Parcours','parcours'],['Fonctionnement','methode'],[app.local?'Accès gratuit':'Tarif','tarif'],['FAQ','faq']].map(([t,id])=><a key={id} href={'#'+id} onClick={()=>toggle(false)}>{t}</a>)}</nav>
 <div className="actions">{app.local?null:visitor?<button onClick={()=>showPreview(false)}>Retour</button>:<button onClick={()=>open('login')}>Connexion</button>}<button className="outline" aria-label="Installer COMEBACK" onClick={()=>open('install')}><Download size={17}/><span>Installer</span></button><button className="hamb" aria-label="Menu" aria-expanded={menu} onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button></div></header>
 <div className="heroin wrap">
 <Label>Sport <b>·</b> Business <b>·</b> Discipline</Label>
 <h1>Tu reprends<br/><em>aujourd’hui.</em></h1>
 <p>Une séance guidée, une offre à préparer ou les deux. Chaque jour, avance sur une mission à ta portée.</p>
 <div className="offerHero">
 {app.local?<><Button onClick={()=>start()}>Commencer gratuitement</Button>
 <small>3 jours de découverte · Sans compte ni carte</small>
 {app.temporary&&<small role="alert">Stockage indisponible. Ta progression sera temporaire.</small>}</>:<>
 <div className="trialHead"><div><strong>3 jours gratuits</strong><small>Sans carte bancaire</small></div><div><strong>3,99 € <i>/ 30 j</i></strong><small>Si tu t’abonnes</small></div></div>
 <AvailabilityNotice/>
 <Button onClick={()=>start()}>{!app.private&&!app.sales?'Découvrir une mission':app.capacity.full?'Garder mes 3 jours gratuits':'Essayer gratuitement'}</Button>
 <small>{app.sales?'Fin de l’essai sans débit. Prix TTC avant confirmation.':'Tarif cible : ouverture des ventes après vérification du total.'}</small></>}
 <button className="link" onClick={()=>open('preview')}><Play size={14} fill="currentColor"/>Tester une mission sans compte</button>
 </div>
 </div>
 <a href="#parcours" className="down" aria-label="Découvrir les parcours"><ChevronDown size={25}/></a>
 </div>
 <section id="parcours" className="wrap section"><div className="headline"><div><Label>{app.local?'Trois parcours':'Un seul abonnement'}</Label><h2>Quel est ton <em>objectif ?</em></h2></div><p>Choisis ton parcours pour commencer. Tu pourras changer de cap en gardant ton historique.</p></div>
 <div className="cards">{tracks.map(([key,title,desc,Icon],i)=><button className={'route r'+i} key={key} onClick={()=>start(key)}>
 <div className="pic"/><div className="routecontent"><div className="row"><Icon size={28}/><span className="go"><ArrowUpRight/></span></div>
 <div><h3>{title}</h3><p>{desc}</p></div></div></button>)}</div></section>
 <section className="wrap method section" id="methode"><div><Label>Comment ça marche</Label><h2>De l’intention<br/>à <em>l’action.</em></h2>
 {[[Target,'Définis ton cap','Choisis un objectif, tes jours disponibles et le temps que tu veux y consacrer.'],[CalendarDays,'Lance ta mission du jour','Une séance guidée, une relance client ou une tâche que tu as choisie. Tu sais par où commencer.'],[ChartNoAxesCombined,'Vois ce qui change','Retrouve tes séances, ton chiffre d’affaires et tes bilans de semaine. Ajuste ton rythme au fil du temps.']].map(([Icon,t,p]:any)=><div className="feature" key={t}><Icon/><div><strong>{t}</strong><p>{p}</p></div></div>)}
 </div><Preview/></section>
 <section id="tarif" className="wrap section"><div className="pricing">{app.local?<><div><Label>Sport + Business + Total</Label><h2>Trois jours<br/><em>pour te lancer.</em></h2>
 <p>Choisis ton rythme, teste tes séances et avance sur ton projet. Après les trois jours, une mission gratuite t’attend chaque jour.</p></div>
 <div><Label>Abonnement à venir</Label><h3>3,99 € <span>TTC / 30 jours</span></h3>
 <p>Les ventes sont fermées. Tu peux commencer gratuitement, sans carte ni engagement.</p>
 <Button onClick={()=>start()}>Créer mon parcours gratuit</Button>
 <small>Découverte sans compte. Aucune réservation ni souscription automatique.</small></div></>:<><div><Label>Sport + Business + Total</Label><h2>Essaye pendant<br/><em>3 jours.</em></h2><p>Sans carte. À la fin des 72 heures, l’essai s’arrête. Tu décides si tu veux garder ton programme, ton atelier et tes rappels.</p></div><div><h3>3,99 € <span>/ 30 jours</span></h3><AvailabilityNotice/><Button onClick={()=>start()}>{!app.private&&!app.sales?'Découvrir une mission':'Commencer gratuitement'}</Button><small>{app.sales?'Abonnement facultatif, prix TTC. Si tu le choisis, il se renouvelle tous les 30 jours. Résiliable à tout moment.':'Tarif cible, ventes fermées jusqu’à validation.'}</small></div></>}</div></section>
 <section className="wrap faq section" id="faq"><div><Label>FAQ</Label><h2>Des questions <em>?</em></h2></div><div>{(app.local?discoveryFaq:faq).map(([q,a])=><details key={q}><summary>{q}<Plus/></summary><p>{a}</p></details>)}</div></section>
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
 return <div className="box trycard stack"><Label>Essai sans compte</Label><h3>À toi de jouer.</h3>
 <Choices items={['Sport','Business']} value={kind} change={i=>{run(0);pick(i)}}/>
 {kind===0?<><h4>30 secondes de marche</h4><p>Marche tranquillement sur place, à ton rythme. Tu peux faire une pause à tout moment.</p>
 <div className="stopwatch" role="timer">00:{String(time).padStart(2,'0')}</div><Progress v={(30-time)*100/30}/>
 {time>0?<Button icon={false} style="secondary" onClick={()=>run(running?0:Date.now()+1000*time)}>{running?'Pause':time===30?'Lancer le chrono':'Reprendre'}</Button>:<button className="link" onClick={()=>tick(30)}>Recommencer</button>}</>:
 <><h4>Ton offre en une phrase</h4>
 <Field label="Qui veux-tu aider ?" maxLength={70} placeholder="les créateurs" value={audience} onChange={e=>target(e.target.value)}/>
 <Field label="À faire quoi ?" maxLength={120} placeholder="publier trois vidéos par semaine" value={result} onChange={e=>deliver(e.target.value)}/>
 <div className="paper">J’aide <b>{audience.trim()||'…'}</b> à <b>{result.trim()||'…'}</b>.</div></>}
 {ready&&<div className="link"><Check size={18}/>{kind?'Ta première offre prend forme.':'Première mission terminée.'}</div>}
 {app.local?<Button onClick={()=>startLocal(kind?'business':'sport')}>Créer mon parcours {kind?'Business':'Sport'}</Button>:visitor?<Button onClick={()=>showPreview(false)}>Retour à mon compte privé</Button>:app.private||app.sales?<Button onClick={()=>{setMode(kind?'business':'sport');open('signup')}}>Essayer 3 jours sans carte</Button>:<small>Les inscriptions ouvrent après validation du parcours.</small>}<small>Exercice de démonstration non enregistré.</small></div>
}
function Picker({label,value,options,change}:any){
 return <label className="picker">{label}<select value={value||options[0]} onChange={e=>change(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select></label>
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
 return <><Field label="Nom de ton projet" placeholder="Ex. Studio vidéo" required value={p.project} onChange={e=>patch({project:e.target.value})} maxLength={45}/>
 <Picker label="Tu travailles dans quoi ?" value={p.sector} options={sectors} change={sector=>patch({sector})}/>
 <Field label={p.sector===sectors.at(-1)?'Ton activité':'Ta spécialité (facultatif)'} maxLength={85} value={p.specialty||''} required={p.sector===sectors.at(-1)} onChange={e=>patch({specialty:e.target.value})} placeholder="Ex. Montage de vidéos courtes"/>
 <Picker label="Où en es-tu ?" value={stages[p.stage]} options={stages} change={v=>patch({stage:stages.indexOf(v)})}/>
 <Picker label="Ta priorité du moment" value={p.priority} options={priorities} change={priority=>patch({priority})}/>
 <Picker label="À qui s’adresse ton offre ?" value={p.audience} options={audiences} change={audience=>patch({audience})}/>
 <Field label="Chiffre d’affaires visé sur la période (€)" type="number" min={1} max={10000000} required value={p.target||''} onChange={e=>patch({target:+e.target.value})}/></>
}
export function Wizard({edit=false}){
 const {mode,save,s,close,app,open,notify}=ui()
 const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Paris'
 const [p,set]=useState<any>(()=>edit?s.p:newProfile(day(new Date(),tz),tz,mode))
 const [step,go]=useState(0),[saving,busy]=useState(false)
 const patch=obj=>set({...p,...obj})
 React.useLayoutEffect(()=>{const dialog=document.querySelector('dialog[open]');if(dialog)dialog.scrollTop=0;else window.scrollTo({top:0,behavior:'instant'})},[step])
 const steps=['Ton point de départ',...p.mode!=='business'?['Ton sport']:[],...p.mode!=='sport'?['Ton business']:[],'Ton rythme','Ton engagement']
 const current=steps[step],last=step===steps.length-1
 const next=async e=>{
  e.preventDefault()
  if(!step&&!p.name.trim())return notify('Choisis un prénom ou un pseudo.')
  if(current==='Ton business'&&!p.project.trim())return notify('Donne un nom à ton projet.')
  if(current==='Ton sport'&&p.sport===sports.at(-1)&&!p.sportDetail?.trim())return notify('Précise ton objectif sportif.')
  if(current==='Ton business'&&p.sector===sectors.at(-1)&&!p.specialty?.trim())return notify('Précise ton activité.')
  if(!last){go(step+1);return}
  busy(true)
  try{
   const profile={...p,name:p.name.trim(),project:p.project.trim(),sportDetail:p.sport===sports.at(-1)?p.sportDetail?.trim()||'':''}
   const next=edit?{...s,p:profile}:fresh(profile)
   if(edit){let d=day(new Date(),p.tz),entry=s.log[d];if(entry){
      const updated=plan(next,d,entry.short).filter(t=>t.id==='business'||t.id==='sport')
      const keep=(entry.base||[]).filter(t=>entry.done?.includes(t.id))
      next.log={...s.log,[d]:{...entry,base:keep.length?[...keep,...updated.filter(t=>!entry.done.includes(t.id))]:undefined}}
   }}
   await save(next);close();notify(edit?'Parcours mis à jour':'Bienvenue, '+p.name+' !');window.scrollTo(0,0)
  }catch{}finally{busy(false)}
 }
 const group=(label,items,key,byIndex=false)=><div className="group"><b>{label}</b><Choices items={items} value={byIndex?p[key]:items.indexOf(p[key])} change={i=>patch({[key]:byIndex?i:items[i]})}/></div>
 return <div className={edit?'':'fullpage'}><div className={edit?'wizard':'wizard box'}>{!edit&&<div className="row"><Logo/><button onClick={()=>app.local?location.replace('/'):open('logout')} className="muted">Quitter</button></div>}
 <div className="row"><Label>Étape {step+1} / {steps.length}</Label><span className="muted">{modes[p.mode]}</span></div>
 <Progress v={(step+1)*100/steps.length}/><h2>{current}</h2>
 <form onSubmit={next} className="stack" key={step}>
 {!step&&<>{app.local&&<small>{app.temporary?'Ton navigateur ne peut pas conserver la progression. Ce parcours restera ouvert dans cet onglet seulement.':'Ton parcours reste dans ce navigateur. Utilise un pseudo et évite les informations sensibles.'}</small>}<Field label="Comment veux-tu qu’on t’appelle ?" placeholder={app.local?'Ton pseudo':'Prénom ou pseudo'} value={p.name} onChange={e=>patch({name:e.target.value})} required maxLength={32}/>
 <div className="group"><b>Choisis ton parcours</b>{tracks.map(([key,t,desc,Icon])=><button type="button" className={'choice '+(p.mode===key?'selected':'')} aria-pressed={p.mode===key} key={key} onClick={()=>patch({mode:key})}><Icon/><div><b>{t}</b><small>{desc}</small></div>{p.mode===key&&<Check/>}</button>)}</div></>}
 {current==='Ton sport'&&<SportOptions p={p} patch={patch}/>}
 {current==='Ton business'&&<BusinessOptions p={p} patch={patch}/>}
 {current==='Ton rythme'&&<><div className="group"><b>Quels jours peux-tu avancer ?</b>
 <div className="daypick">{days.map((k,i)=><button key={i} aria-pressed={p.days.includes(i)} type="button" className={p.days.includes(i)?'selected':''} onClick={()=>patch({days:p.days.includes(i)?p.days.filter(v=>v!==i):[...p.days,i]})}>{k}</button>)}</div>
 <small>Les autres jours sont réservés au repos. Ils ne cassent pas ta série.</small></div>
 {<div className="group"><b>Temps disponible par jour</b><Choices value={[15,30,45,60,90].indexOf(p.minutes)} items={['15 min','30 min','45 min','1 h','1 h 30']} change={i=>patch({minutes:[15,30,45,60,90][i]})}/></div>}
 <div className="group"><b>Durée de ton objectif</b><Choices value={[14,30,60,90].indexOf(p.horizon)} items={['14 jours','30 jours','60 jours','90 jours']} change={i=>patch({horizon:[14,30,60,90][i]})}/></div></>}
 {last&&<><p>{p.name}, tu réserves {p.minutes} minutes, {p.days.length} jour{p.days.length>1?'s':''} par semaine à ton comeback {modes[p.mode].toLowerCase()}.</p>
 <div className="reviewPlan">{p.mode!=='business'&&<div><Dumbbell size={19}/><span><b>{p.sport===sports.at(-1)?p.sportDetail:p.sport}</b><small>{(p.zones||[zones[0]]).join(' · ')} · {p.equipment}</small></span></div>}{p.mode!=='sport'&&<div><TrendingUp size={19}/><span><b>{p.project}</b><small>{p.specialty||p.sector} · {p.priority&&p.priority!==priorities[0]?p.priority:stages[p.stage]}</small></span></div>}</div><label>Qu’est-ce qui te donne envie de revenir ?<textarea rows={3} value={p.why} placeholder="Je veux pouvoir me dire que…" onChange={e=>patch({why:e.target.value})} maxLength={300}/></label>
 {group('Quel ton préfères-tu ?',['Direct','Encourageant'],'tone',true)}<div className="hint">{p.tone?'Ton objectif compte toujours.':'Hé, souviens-toi de ce que tu t’étais promis.'} On s’y remet cinq minutes ?</div></>}
 {last&&!edit&&app.local&&<small>En démarrant, tu lances tes 3 jours gratuits. {app.temporary?'Session temporaire uniquement.':'Ton parcours sera enregistré sur cet appareil.'} <button type="button" className="link" onClick={()=>open('legal','Confidentialité')}>Confidentialité</button></small>}
 <div className="row">{step>0&&<IconBtn title="Étape précédente" onClick={()=>go(step-1)}><ArrowLeft/></IconBtn>}<Button disabled={saving||(!p.days.length&&current==='Ton rythme')}>{last?(edit?'Enregistrer':'Démarrer mon comeback'):'Continuer'}</Button></div>
 </form></div></div>
}
