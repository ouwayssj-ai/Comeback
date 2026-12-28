import React,{useState,useLayoutEffect,useRef} from 'react'
import {ArrowLeft,Check,Activity,Target,Dumbbell,Flame,Wind,Footprints,Heart,Timer,Mountain,PersonStanding,Plus,TrendingUp,CalendarDays,Bike,BriefcaseBusiness,ChevronRight,Sunrise,Pencil,Layers,Flag} from 'lucide-react'
import {tr,language,missionTitle,instruction} from './locale.js'
import {add,fresh,wd,nice,plan,days,sports,zones,gear,styles,stages,sectors,priorities,audiences} from './plan'
import {ui,Field,Button} from './ui'
import {Language} from './language'

export const say=(fr,en)=>language()==='fr'?fr:en
const levels=['Débutant','Intermédiaire','Régulier']
const goals=[Activity,Dumbbell,Flame,Footprints,PersonStanding,Wind,Heart,Timer,Target,Mountain,Flag,Plus]
const equipment=[PersonStanding,Dumbbell,Mountain,Activity,Layers,Bike,Timer]

function Options({items,selected,change,icons=[],grid=false,notes=[]}:any){
 const [expanded,expand]=useState(false)
 if(items===sports&&!expanded&&selected<6)return <>
  <Options items={items.slice(0,6)} selected={selected} change={change} icons={icons} grid/>
  <button type="button" className="jEdit" onClick={()=>expand(true)}>{say('Voir les 6 autres objectifs','See 6 more goals')}<Plus/></button>
 </>
 return <div className={'jOptions'+(grid?' tiles':'')}>{items.map((label,i)=>{
  const Icon=icons[i],active=selected===i
  return <button type="button" key={label} aria-pressed={active} onClick={()=>change(i)}>
   {Icon&&<span className="jGlyph"><Icon aria-hidden="true"/></span>}
   <span>{tr(label)}{notes[i]&&<small>{notes[i]}</small>}</span><i>{active&&<Check size={14}/>}</i>
  </button>
 })}</div>
}

// Forecast on a separate state. The live plan adapts to completed days and feedback.
function Week({p}){
 const sample=fresh({...p,project:p.project.trim()||tr('Mon projet')})
 const week=Array.from({length:7},(_,i)=>{
  const date=add(p.start,i),tasks=plan(sample,date)
  sample.log[date]={done:tasks.map(t=>t.id)}
  return {date,tasks}
 })
 const [index,select]=useState(()=>week.findIndex(d=>d.tasks.length))
 const {date,tasks}=week[index]
 return <>
  <div className="jStats">{[[p.days.length,say('jours / sem.','days / week')],[p.minutes,say('min / jour','min / day')],[p.horizon,say('jours','days')]].map(([v,k])=><div key={k}><strong>{v}</strong>{k}</div>)}</div>
  <div className="jWeek">{week.map(({date,tasks},i)=><button type="button" key={date} aria-label={nice(date)} aria-pressed={i===index} onClick={()=>select(i)}>{tr(days[wd(date)])}<b>{Number(date.slice(-2))}</b>{tasks.length>0&&<i/>}</button>)}</div>
  <b>{nice(date)}</b>
  {!tasks.length&&<div className="jTask"><Sunrise/>{tr('Jour de repos')}</div>}
  {tasks.map(task=><article key={task.id} className="jTask">
   <div>{task.id==='sport'?<Dumbbell/>:<BriefcaseBusiness/>}{missionTitle(task)} <small>{task.minutes} min</small></div>
   {task.list?<details className="jMoves" key={date}><summary>{say('Voir les exercices','View exercises')}<ChevronRight size={16}/></summary>{task.list.map(([title,body,seconds],i)=><details key={i}><summary>{tr(title)} <span>{seconds} s</span></summary><p>{tr(body)}</p></details>)}</details>:<p>{instruction(task)}</p>}
  </article>)}
  <small>{say('Aperçu si tu termines chaque journée. Les missions évoluent avec tes résultats.','Preview assuming you complete each day. Missions adapt to your results.')}</small>
 </>
}

export function Journey({p,patch,saving,finish,children}){
 const {app,open,backToTracks}=ui()
 const [step,go]=useState(0),[switching,swap]=useState(false)
 const title=useRef<HTMLHeadingElement>(null)
 const sport=p.mode!=='business',biz=p.mode!=='sport'
 const track=p.mode==='total'?'Sport + Business':sport?'Sport':'Business'
 const steps:any[]=[]
 const ask=(question,hint,body,ok=true)=>steps.push({question,hint,body,ok})
 const pick=(key,items,icons=[],grid=false,indexed=false,notes=[])=><Options items={items} icons={icons} grid={grid} selected={indexed?p[key]:items.indexOf(p[key])} notes={notes} change={i=>patch({[key]:indexed?i:items[i]})}/>
 const dropdown=(key,label,items)=><label>{tr(label)}<select value={p[key]} onChange={e=>patch({[key]:e.target.value})}>{items.map(v=><option key={v} value={v}>{tr(v)}</option>)}</select></label>
 if(sport){
  const custom=p.sport===sports.at(-1)
  ask(tr('Quel est ton objectif ?'),say('Choisis la priorité de tes séances.','Pick the main goal of your workouts.'),<>
   {pick('sport',sports,goals,true)}
   {custom&&<Field label={tr('Ton objectif personnel')} required maxLength={85} value={p.sportDetail} onChange={e=>patch({sportDetail:e.target.value})}/>}</>,!custom||!!p.sportDetail.trim())
  ask(say('Quel est ton niveau ?','What’s your level?'),say('On ajuste les exercices et leur durée.','We adjust the exercises and their duration.'),pick('level',levels,[Sunrise,Activity,Flame],false,true,[say('Je débute ou je reprends.','I’m starting or returning.'),say('Je connais les bases.','I know the basics.'),say('Je m’entraîne souvent.','I train frequently.')]))
  ask(say('Avec quoi t’entraînes-tu ?','What can you train with?'),say('Choisis le matériel que tu as à disposition.','Pick the equipment available to you.'),pick('equipment',gear,equipment,true))
  ask(tr('Quelles zones travailler ?'),say('Corps entier ou jusqu’à trois zones.','Full body or up to three areas.'),<>
   <div className="jChips">{zones.map((v,i)=>{
    const on=p.zones.includes(v),rest=p.zones.filter(x=>x!==zones[0]&&x!==v)
    return <button key={v} type="button" aria-pressed={on} disabled={i>0&&!on&&rest.length>=3} onClick={()=>patch({zones:!i||on&&!rest.length?[zones[0]]:on?rest:[...rest,v]})}>{on&&<Check size={15}/>}{tr(v)}</button>
   })}</div>{dropdown('style','Type de séance',styles)}</>)
 }
 if(biz){
  const other=p.sector===sectors.at(-1)
  ask(say('Où en est ton projet ?','Where are you with your project?'),say('Tes premières missions partent de cette étape.','Your first missions start here.'),pick('stage',stages,[Sunrise,Layers,Target,Heart],false,true))
  ask(say('Sur quoi travailles-tu ?','What are you building?'),say('Précise ton activité pour adapter tes missions.','Tailor the missions to your work.'),<>
   <Field label={tr('Nom de ton projet')} placeholder={tr('Mon projet')} value={p.project} maxLength={45} onChange={e=>patch({project:e.target.value})}/>
   {dropdown('sector','Ton activité',sectors)}
   <Field label={other?tr('Précise ton activité'):tr('Ta spécialité (facultatif)')} value={p.specialty} maxLength={85} required={other} onChange={e=>patch({specialty:e.target.value})}/>
   {dropdown('audience','À qui s’adresse ton offre ?',audiences)}</>,!other||!!p.specialty.trim())
  ask(say('Quelle est ta priorité ?','What comes first?'),say('Choisis un axe et un objectif de chiffre d’affaires pour le parcours.','Pick a focus and a revenue goal for the program.'),<>
   {dropdown('priority','Ta priorité du moment',priorities)}
   <div className="jChips">{[100,500,1000,2500].map(target=><button type="button" key={target} aria-pressed={p.target===target} onClick={()=>patch({target})}>{target} €</button>)}</div>
   <Field label={tr('Chiffre d’affaires visé sur la période (€)')} type="number" min={1} max={10000000} required value={p.target||''} onChange={e=>patch({target:Number(e.target.value)})}/></>,Number.isInteger(p.target)&&p.target>0&&p.target<=10000000)
 }
 const schedule=steps.length
 ask(say('Quels jours es-tu dispo ?','Which days work for you?'),say('Touche un jour pour l’ajouter ou le retirer.','Tap a day to add or remove it.'),<>
  <div className="jCount"><strong>{p.days.length}</strong>{say(p.days.length===1?'jour par semaine':'jours par semaine','days per week')}</div>
  <div className="jWeek">{days.map((k,i)=><button type="button" key={k} aria-pressed={p.days.includes(i)} onClick={()=>patch({days:p.days.includes(i)?p.days.filter(v=>v!==i):[...p.days,i]})}>{tr(k)}</button>)}</div>
  <small>{p.days.length?tr('Les jours non sélectionnés sont des jours de repos.'):tr('Choisis au moins un jour.')}</small>
  <b>{tr('Durée du parcours')}</b><div className="jChips">{[14,30,60,90].map(horizon=><button type="button" key={horizon} aria-pressed={p.horizon===horizon} onClick={()=>patch({horizon})}>{tr(horizon+' jours')}</button>)}</div></>,!!p.days.length)
 const choices=[15,30,45,60,90]
 ask(say('Combien de temps par jour ?','How much time per day?'),p.mode==='total'?say('Ton temps est réparti entre sport et business.','Your time is split between sport and business.'):say('Pars sur une durée que tu peux tenir.','Pick a duration you can stick with.'),<>
  <div className="jCount"><strong>{p.minutes}</strong>min</div>
  <input className="jRange" type="range" min="0" max="4" value={choices.indexOf(p.minutes)} aria-label={tr('Temps disponible par jour')} aria-valuetext={p.minutes+' min'} onChange={e=>patch({minutes:choices[+e.target.value]})}/>
  <div className="jChips">{choices.map(minutes=><button type="button" key={minutes} aria-pressed={p.minutes===minutes} onClick={()=>patch({minutes})}>{minutes}</button>)}</div>
  <div className="jTask"><Timer/>{p.days.length*p.minutes} min {say('par semaine','per week')}</div></>)
 ask(say('Comment t’appeler ?','What should we call you?'),say('Un pseudo suffit. Tu pourras tout modifier dans Profil.','A nickname works. You can change everything in Profile.'),<>
  <Field label={tr('Prénom ou pseudo')} required placeholder={tr('Ex. Sam')} maxLength={32} autoComplete="nickname" value={p.name} onChange={e=>patch({name:e.target.value})}/>
  <b>{tr('Quel ton préfères-tu ?')}</b>{pick('tone',['Direct','Encourageant'],[Target,Heart],true,true)}</>,!!p.name.trim())
 const last=steps.length
 ask(say('Ta première semaine','Your first week'),[sport&&(p.sport===sports.at(-1)?p.sportDetail:tr(p.sport)),biz&&(p.project.trim()||tr(stages[p.stage]))].filter(Boolean).join(' · '),step===last&&<>
  <Week p={p}/>
  <button className="jEdit" type="button" onClick={()=>go(schedule)}><CalendarDays size={18}/>{tr('Jours et durée')}<Pencil size={16}/></button>
  <button className="jEdit" type="button" onClick={()=>go(0)}><Target size={18}/>{say('Revoir mes réponses','Review my answers')}<ChevronRight size={16}/></button>
 </>)
 useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'});title.current?.focus({preventScroll:true})},[step,switching])
 const item=steps[step],final=step===last
 return <main className="journey"><div className="jFrame">
  <div className="jBar"><button type="button" aria-label={tr('Retour')} onClick={()=>switching?swap(false):step?go(step-1):app.local?backToTracks():swap(true)}><ArrowLeft size={19}/></button>
   <progress max={steps.length} value={step+1}/><b>{step+1} / {steps.length}</b><Language compact/></div>
  {switching?<Options items={['Sport','Business','Sport + Business']} icons={[Dumbbell,TrendingUp,Mountain]} selected={['sport','business','total'].indexOf(p.mode)} change={i=>{patch({mode:['sport','business','total'][i]});swap(false)}}/>:
  <form key={step} onSubmit={e=>{e.preventDefault();if(item.ok&&!saving)final?finish(e):go(step+1)}}>
   <section className="jPanel">
    <div className="jTag">{sport?biz?<Mountain/>:<Dumbbell/>:<TrendingUp/>}{track}</div>
    <h1 tabIndex={-1} ref={title}>{item.question}</h1><p>{item.hint}</p>
    {!step&&children}
    {item.body}
   </section>
   <div className="jBottom">
    {final&&app.local&&<small>{app.temporary?tr('Attention, tes données seront perdues en fermant cet onglet.'):tr('3 jours gratuits. Progression enregistrée dans ce navigateur.')} <button type="button" onClick={()=>open('legal','Confidentialité')}>{tr('Confidentialité')}</button></small>}
    <Button type="submit" disabled={!item.ok||saving}>{saving?tr('Enregistrement…'):final?say('Démarrer mon programme','Start my program'):step===last-1?say('Voir mon programme','See my program'):say('Suivant','Next')}</Button>
   </div>
  </form>}
 </div></main>
}
