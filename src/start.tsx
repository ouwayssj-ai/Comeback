import React,{useState} from 'react'
import {ArrowUpRight,ArrowRight,ArrowLeft,Check,ChevronDown,ChevronRight,Download,Dumbbell,Flame,TrendingUp,Mountain,Play,Bell,CalendarDays,ChartNoAxesCombined,CheckCircle2,Menu,Footprints,X,Target,Minus,Plus} from 'lucide-react'
import {Button,Label,Logo,ui,Footer,Field,Choices,IconBtn,Progress,api} from './ui'
import {newProfile,day,fresh,days,sports,sectors,modes,stages,plan} from './plan'
export const tracks=[
 ['sport','Sport','Des séances adaptées à ton niveau, ton matériel et ton emploi du temps.',Dumbbell],
 ['business','Business','Des actions pour affiner ton offre, trouver des clients et suivre tes revenus.',TrendingUp],
 ['total','Total','Sport et business réunis dans un seul plan qui respecte ton rythme.',Mountain]
] as const
const faq=[
 ['Est-ce que je peux changer de parcours ?','Oui. Ouvre Profil, puis Modifier mon parcours. Tes journées déjà enregistrées, tes notes et tes résultats restent disponibles.'],
 ['Et si je manque une journée ?','Reprends avec les missions du jour ou choisis la version courte. Tes progrès restent acquis et les jours de repos prévus préservent ta série.'],
 ['Comment fonctionnent les rappels ?','Tu choisis de zéro à quatre créneaux par jour. Après la pensée du matin, les rappels dépendent des missions restantes. Ils nécessitent ton autorisation et un appareil compatible.'],
 ['Faut-il passer par un magasin d’applications ?','Non. Ouvre COMEBACK dans ton navigateur, puis utilise Installer. Sur iPhone, ajoute le site à ton écran d’accueil depuis le menu Partager de Safari.'],
 ['Comment arrêter mon abonnement ?','Depuis Profil, tu peux gérer ton abonnement sur Whop ou déposer ta demande de résiliation. La résiliation arrête le prochain renouvellement. Tu conserves en principe l’accès jusqu’à la fin de la période réglée.']
]
export function Landing(){
 const {open,app,setMode}=ui(),[menu,toggle]=useState(false)
 const start=(m='total')=>{setMode(m);open('signup')}
 return <div className="landing"><div className="hero">
 <header className="wrap"><Logo/><nav className={menu?'open':''}>{[['Parcours','parcours'],['Fonctionnement','methode'],['Tarif','tarif'],['FAQ','faq']].map(([t,id])=><a key={id} href={'#'+id} onClick={()=>toggle(false)}>{t}</a>)}</nav>
 <div className="actions"><button onClick={()=>open('login')}>Connexion</button><button className="outline" aria-label="Installer COMEBACK" onClick={()=>open('install')}><Download size={17}/><span>Installer</span></button><button className="hamb" aria-label="Menu" aria-expanded={menu} onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button></div></header>
 <div className="heroin wrap">
 <Label>Sport <b>•</b> Business <b>•</b> Discipline</Label>
 <h1>Ton comeback<br/><em>commence ici.</em></h1>
 <p>Un plan sur mesure pour reprendre le sport, développer ton business ou faire les deux. Une mission à la fois.</p>
 <div className="ctas"><Button onClick={()=>start()}>Créer mon parcours</Button><button className="play" onClick={()=>open('preview')}><span><Play size={14} fill="currentColor"/></span>Voir l’appli</button></div>
 </div>
 <a href="#parcours" className="down" aria-label="Découvrir les parcours"><ChevronDown size={25}/></a>
 </div>
 <section id="parcours" className="wrap section"><div className="headline"><div><Label>Trois parcours</Label><h2>Choisis ton <em>terrain.</em></h2></div><p>Un seul abonnement. Tu peux changer de parcours à tout moment.</p></div>
 <div className="cards">{tracks.map(([key,title,desc,Icon],i)=><button className={'route r'+i} key={key} onClick={()=>start(key)}>
 <div className="pic"/><div className="routecontent"><div className="row"><Icon size={28}/><span className="go"><ArrowUpRight/></span></div>
 <div><h3>{title}</h3><p>{desc}</p></div></div></button>)}</div></section>
 <section className="wrap method section" id="methode"><div><Label>Comment ça marche</Label><h2>De l’intention<br/>à <em>l’action.</em></h2>
 {[[Target,'Définis ton cap','Choisis un objectif, tes jours disponibles et le temps que tu veux y consacrer.'],[CalendarDays,'Lance ta mission du jour','Une séance guidée, une relance client ou une tâche que tu as choisie. Tu sais par où commencer.'],[ChartNoAxesCombined,'Vois ce qui change','Retrouve tes séances, ton chiffre d’affaires et tes bilans de semaine. Ajuste ton rythme au fil du temps.']].map(([Icon,t,p]:any)=><div className="feature" key={t}><Icon/><div><strong>{t}</strong><p>{p}</p></div></div>)}
 </div><Preview/></section>
 <section id="tarif" className="wrap section"><div className="pricing"><div><Label>Tout inclus</Label><h2>Un abonnement.<br/><em>Trois parcours.</em></h2><p>Sport, Business et Total avec missions, progression et rappels personnalisables.</p></div><div><h3>3,99 € <span>/ 30 jours</span></h3><Button onClick={()=>start()}>Créer mon parcours</Button><small>Renouvellement automatique. Résiliable à tout moment.</small></div></div></section>
 <section className="wrap faq section" id="faq"><div><Label>FAQ</Label><h2>Des questions <em>?</em></h2></div><div>{faq.map(([q,a])=><details key={q}><summary>{q}<Plus/></summary><p>{a}</p></details>)}</div></section>
 <div className="wrap"><Footer/></div></div>
}
export function Preview(){
 const [done,update]=useState([true,false,false])
 const size=done.filter(Boolean).length
 return <div className="preview box"><div className="row"><Label>Journée exemple</Label><Flame color="var(--a)"/></div><h3>{size===3?'Objectif atteint !':'Mes missions'}</h3><Progress v={size*100/3}/><p>{size} sur 3 terminées · {size*20} XP</p>
 {['Séance de renforcement','Préparer une proposition','Noter une victoire du jour'].map((m,i)=><button aria-pressed={done[i]} className={'task '+(done[i]?'done':'')} key={i} onClick={()=>update(done.map((x,j)=>j===i?!x:x))}><span className="tick">{done[i]&&<Check size={18}/>}</span>{m}</button>)}<p className="muted">Touche une mission pour tester le suivi.</p></div>
}
export function Wizard({edit=false}){
 const {mode,save,s,close,app,open,notify}=ui()
 const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Paris'
 const [p,set]=useState<any>(()=>edit?s.p:newProfile(day(new Date(),tz),tz,mode))
 const [step,go]=useState(0),[saving,busy]=useState(false)
 const patch=obj=>set({...p,...obj})
 const steps=['Ton point de départ',...p.mode!=='business'?['Ton sport']:[],...p.mode!=='sport'?['Ton business']:[],'Ton rythme','Ton engagement']
 const current=steps[step],last=step===steps.length-1
 const next=async e=>{
  e.preventDefault()
  if(!step&&!p.name.trim())return notify('Choisis un prénom ou un pseudo.')
  if(current==='Ton business'&&!p.project.trim())return notify('Donne un nom à ton projet.')
  if(!last){go(step+1);return}
  busy(true)
  try{
   const next=edit?{...s,p}:fresh(p)
   if(edit){let d=day(new Date(),p.tz),entry=s.log[d];if(entry&&!entry.done?.length)next.log={...s.log,[d]:{...entry,base:undefined}}}
   await save(next);close();notify(edit?'Parcours mis à jour':'Bienvenue, '+p.name+' !');window.scrollTo(0,0)
  }catch{}finally{busy(false)}
 }
 const group=(label,items,key,byIndex=false)=><div className="group"><b>{label}</b><Choices items={items} value={byIndex?p[key]:items.indexOf(p[key])} change={i=>patch({[key]:byIndex?i:items[i]})}/></div>
 return <div className={edit?'':'fullpage'}><div className={edit?'wizard':'wizard box'}>{!edit&&<div className="row"><Logo/><button onClick={()=>open('logout')} className="muted">Quitter</button></div>}
 <div className="row"><Label>Étape {step+1} / {steps.length}</Label><span className="muted">{modes[p.mode]}</span></div>
 <Progress v={(step+1)*100/steps.length}/><h2>{current}</h2>
 <form onSubmit={next} className="stack" key={step}>
 {!step&&<><Field label="Comment veux-tu qu’on t’appelle ?" placeholder="Prénom ou pseudo" value={p.name} onChange={e=>patch({name:e.target.value})} required maxLength={32}/>
 <div className="group"><b>Choisis ton parcours</b>{tracks.map(([key,t,desc,Icon])=><button type="button" className={'choice '+(p.mode===key?'selected':'')} aria-pressed={p.mode===key} key={key} onClick={()=>patch({mode:key})}><Icon/><div><b>{t}</b><small>{desc}</small></div>{p.mode===key&&<Check/>}</button>)}</div></>}
 {current==='Ton sport'&&<>{group('Ton objectif',sports,'sport')}{group('Ton niveau',['Débutant','Intermédiaire','Régulier'],'level',true)}{group('Ton matériel',['Sans matériel','Avec haltères','En salle'],'equipment')}<small>Adapte chaque mouvement à tes capacités. Pendant la séance, tu pourras faire une pause ou passer un exercice.</small></>}
 {current==='Ton business'&&<><Field label="Nom de ton projet" placeholder="Ex. Studio vidéo" required value={p.project} onChange={e=>patch({project:e.target.value})} maxLength={45}/>
 {group('Ton activité',sectors,'sector')}{group('Où en es-tu ?',stages,'stage',true)}<Field label="Objectif de chiffre d’affaires sur la période (€)" type="number" min={1} max={10000000} required value={p.target||''} onChange={e=>patch({target:+e.target.value})}/></>}
 {current==='Ton rythme'&&<><div className="group"><b>Quels jours peux-tu avancer ?</b>
 <div className="daypick">{days.map((k,i)=><button key={i} aria-pressed={p.days.includes(i)} type="button" className={p.days.includes(i)?'selected':''} onClick={()=>patch({days:p.days.includes(i)?p.days.filter(v=>v!==i):[...p.days,i]})}>{k}</button>)}</div>
 <small>Les autres jours sont réservés au repos. Ils ne cassent pas ta série.</small></div>
 {<div className="group"><b>Temps disponible par jour</b><Choices value={[15,30,45,60,90].indexOf(p.minutes)} items={['15 min','30 min','45 min','1 h','1 h 30']} change={i=>patch({minutes:[15,30,45,60,90][i]})}/></div>}
 <div className="group"><b>Durée de ton objectif</b><Choices value={[14,30,60,90].indexOf(p.horizon)} items={['14 jours','30 jours','60 jours','90 jours']} change={i=>patch({horizon:[14,30,60,90][i]})}/></div></>}
 {last&&<><p>{p.name}, tu réserves {p.minutes} minutes, {p.days.length} jour{p.days.length>1?'s':''} par semaine à ton comeback {modes[p.mode].toLowerCase()}.</p><label>Qu’est-ce qui te donne envie de revenir ?<textarea rows={3} value={p.why} placeholder="Je veux pouvoir me dire que…" onChange={e=>patch({why:e.target.value})} maxLength={300}/></label>
 {group('Quel ton préfères-tu ?',['Direct','Encourageant'],'tone',true)}<div className="hint">{p.tone?'Ton objectif compte toujours.':'Hé, souviens-toi de ce que tu t’étais promis.'} On s’y remet cinq minutes ?</div></>}
 <div className="row">{step>0&&<IconBtn title="Étape précédente" onClick={()=>go(step-1)}><ArrowLeft/></IconBtn>}<Button disabled={saving||(!p.days.length&&current==='Ton rythme')}>{last?(edit?'Enregistrer':'Démarrer mon comeback'):'Continuer'}</Button></div>
 </form></div></div>
}
