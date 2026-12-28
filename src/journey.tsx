import {slots,ritual} from './discipline.js'
import {moveOptions} from './personal.js'
import React,{useState,useLayoutEffect,useRef} from 'react'
import {ArrowLeft,Check,Activity,Target,Dumbbell,Flame,Wind,Footprints,Heart,Timer,Mountain,PersonStanding,Plus,TrendingUp,CalendarDays,Bike,BriefcaseBusiness,ChevronRight,Sunrise,Pencil,Layers,Flag} from 'lucide-react'
import {tr,language,missionTitle,instruction} from './locale.js'
import {add,fresh,wd,nice,plan,days,sports,zones,gear,styles,stages,sectors,priorities,audiences} from './plan'
import {ui,Field,Button} from './ui'
import {Language} from './language'

export const say=(fr,en)=>language()==='fr'?fr:en
export function encouragement(sport:string,date:string,offset=0){
 const focus=[0,1,2,4].indexOf(sports.indexOf(sport))
 const tips=[
 [say('Commence par une séance que tu auras envie de refaire.','Start with a session you’ll want to repeat.'),say('Privilégie un geste maîtrisé à une répétition de plus.','Choose a controlled move over another rep.'),say('Trouve une allure que tu peux garder jusqu’à la fin.','Find a pace you can hold to the end.'),say('Cherche un mouvement fluide, sans forcer.','Aim for smooth movement without forcing it.'),say('Choisis un petit défi que tu peux répéter.','Choose a small challenge you can repeat.')],
 [say('Garde une place pour ta prochaine séance dès maintenant.','Make time for your next session now.'),say('Prends le temps de contrôler la descente.','Take your time on the way down.'),say('Pars doucement pour garder ton rythme.','Start slow to stay steady.'),say('Respire tranquillement au fil du mouvement.','Breathe gently as you move.'),say('Une séance courte compte aussi.','A short session counts too.')],
 [say('Une pause ? Reprends à ton rythme, sans rien rattraper.','Back from a break? No need to catch up.'),say('Choisis un mouvement que tu maîtrises et affine-le.','Pick a familiar move and refine it.'),say('Garde un peu de réserve pour les dernières minutes.','Save some energy for the final minutes.'),say('Explore une petite amplitude, puis ajuste à ton rythme.','Start with a small range, then adjust at your pace.'),say('Avance à ton rythme, même les jours chargés.','Go at your own pace, even on busy days.')],
 [say('Prépare ta tenue ce soir pour faciliter le premier pas.','Lay out your kit tonight to make starting easier.'),say('Pour mesurer tes progrès, note ce qui devient plus facile.','Notice what feels easier as you build strength.'),say('Cherche la régularité sur chaque intervalle.','Aim for consistency across intervals.'),say('Repère un geste qui devient plus naturel cette semaine.','Notice a move that feels smoother this week.'),say('Pense à ce qui te donne envie de revenir demain.','Think about what brings you back tomorrow.')]
 ]
 return tips[(Math.floor(Date.parse(date)/86400000)+offset)%tips.length][focus<0?4:focus]
}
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
export function forecast(p){
 const sample=fresh(p)
 return Array.from({length:7},(_,i)=>{
  const date=add(p.start,i),tasks=plan(sample,date)
  sample.log[date]={done:tasks.map(t=>t.id)}
  return {date,tasks}
 })
}
function Week({p}){
 const week=forecast(p)
 const [index,select]=useState(()=>week.findIndex(d=>d.tasks.length))
 const {date,tasks}=week[index]
 return <>
  <div className="jStats">{[[p.days.length,say('jours / sem.','days / week')],[p.minutes,say('min max.','min max.')],[p.horizon,say('jours','days')]].map(([v,k])=><div key={k}><strong>{v}</strong>{k}</div>)}</div>
  <div className="jWeek">{week.map(({date,tasks},i)=><button type="button" key={date} aria-label={nice(date)} aria-pressed={i===index} onClick={()=>select(i)}>{tr(days[wd(date)])}<b>{Number(date.slice(-2))}</b>{tasks.length>0&&<i/>}</button>)}</div>
  <b>{nice(date)}</b>
  {!tasks.length&&<div className="jTask"><Sunrise/>{tr('Jour de repos')}</div>}
  {tasks.map(task=><article key={task.id} className="jTask">
   <div>{task.id==='sport'?<Dumbbell/>:<BriefcaseBusiness/>}{missionTitle(task)} <small>{task.minutes} min</small></div>
   {task.list?<details className="jMoves" key={date} open><summary>{say('Voir les exercices','View exercises')}<ChevronRight size={16}/></summary>{task.list.map(([title,body,seconds],i)=><details key={i}><summary>{tr(title)} <span>{seconds} s</span></summary><p>{tr(body)}</p></details>)}</details>:<p>{instruction(task)}</p>}
  </article>)}
  <small>{say('Aperçu si tu termines chaque journée. Les missions évoluent avec tes résultats.','Preview assuming you complete each day. Missions adapt to your results.')}</small>
 </>
}

export function Moves({p,patch}){
 const options=moveOptions(p),chosen=(p.favorites||[]).filter(v=>options.some(m=>m[0]===v))
 return <div className="jChips">{options.map(([name,desc])=>{
  const on=chosen.includes(name)
  return <button key={name} type="button" aria-pressed={on} disabled={!on&&chosen.length>=3} onClick={()=>patch({favorites:on?chosen.filter(v=>v!==name):[...chosen,name]})}>{on&&<Check size={16}/>}{tr(name)}</button>
 })}</div>
}

export function Barrier({p,patch}){
 return <Options items={language()==='fr'?['Mon téléphone','Je repousse tout','Je perds le rythme','Je doute de moi']:['My phone','I procrastinate','I lose momentum','Self-doubt']} icons={[Wind,Timer,CalendarDays,Heart]} grid selected={p.barrier??0} change={barrier=>patch({barrier})}/>
}
export function Journey({p,patch,saving,finish,children,guest=false,review=false}){
 const {app,open}=ui()
 const [pushEnabled,togglePush]=useState(true)
 const [cursor,go]=useState<number|null>(null)
 const title=useRef<HTMLHeadingElement>(null)
 const steps:any[]=[]
 const ask=(question,hint,body,ok=true)=>steps.push({question,hint,body,ok})
 const pick=(key,items,icons=[],grid=false,indexed=false,notes=[])=><Options items={items} icons={icons} grid={grid} selected={indexed?p[key]:items.indexOf(p[key])} notes={notes} change={i=>patch({[key]:indexed?i:items[i]})}/>
 const dropdown=(key,label,items)=><label>{tr(label)}<select value={p[key]} onChange={e=>patch({[key]:e.target.value})}>{items.map(v=><option key={v} value={v}>{tr(v)}</option>)}</select></label>
 {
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
 ask(say('Tes exercices préférés ?','Your favorite moves?'),say('Choisis jusqu’à trois mouvements à privilégier ou laisse ton programme varier les exercices.','Prioritize up to three moves or leave this blank for variety.'),<Moves p={p} patch={patch}/>)
 const schedule=steps.length
 ask(say('Quels jours es-tu dispo ?','Which days work for you?'),say('Touche un jour pour l’ajouter ou le retirer.','Tap a day to add or remove it.'),<>
  <div className="jCount"><strong>{p.days.length}</strong>{say(p.days.length===1?'jour par semaine':'jours par semaine','days per week')}</div>
  <div className="jWeek">{days.map((k,i)=><button type="button" key={k} aria-pressed={p.days.includes(i)} onClick={()=>patch({days:p.days.includes(i)?p.days.filter(v=>v!==i):[...p.days,i]})}>{tr(k)}</button>)}</div>
  <small>{p.days.length?tr('Les jours non sélectionnés sont des jours de repos.'):tr('Choisis au moins un jour.')}</small>
  <b>{say('Quand t’entraînes-tu ?','When do you train?')}</b>
  <div className="jChips">{['07:00','12:00','17:00','19:30'].map((time,slot)=><button type="button" key={time} aria-pressed={slot===(p.slot??2)} onClick={()=>patch({slot,reminders:slots[slot]})}>{time}</button>)}</div>
  <b>{tr('Durée du parcours')}</b><div className="jChips">{[14,30,60,90].map(horizon=><button type="button" key={horizon} aria-pressed={p.horizon===horizon} onClick={()=>patch({horizon})}>{tr(horizon+' jours')}</button>)}</div></>,!!p.days.length)
 const choices=[15,30,45,60,90]
 ask(say('Combien de temps par jour ?','How much time per day?'),say('Indique ton temps maximum. Une séance peut être plus courte selon ton niveau.','Choose your time limit. Workouts can be shorter depending on your level.'),<>
  <div className="jCount"><strong>{p.minutes}</strong>min</div>
  <input className="jRange" type="range" min="0" max="4" value={choices.indexOf(p.minutes)} aria-label={tr('Temps disponible par jour')} aria-valuetext={p.minutes+' min'} onChange={e=>patch({minutes:choices[+e.target.value]})}/>
  <div className="jChips">{choices.map(minutes=><button type="button" key={minutes} aria-pressed={p.minutes===minutes} onClick={()=>patch({minutes})}>{minutes}</button>)}</div>
  <div className="jTask"><Timer/>{p.days.length*p.minutes} min {say('par semaine','per week')}</div></>)
 ask(say('Qu’est-ce qui te freine ?','What gets in your way?'),say('Ton défi change chaque jour, même au repos.','Get a new challenge every day, including rest days.'),<>
  <Barrier p={p} patch={patch}/>
  <div className="habit"><div className="pace"><i/>{say('Ton premier défi','Your first challenge')}</div><b aria-live="polite">{ritual(p,p.start,language())}</b></div></>)
 ask(say('Comment t’appeler ?','What should we call you?'),say('Un pseudo suffit. Tu pourras tout modifier dans Profil.','A nickname works. You can change everything in Profile.'),<>
  <Field label={tr('Prénom ou pseudo')} required placeholder={tr('Ex. Sam')} maxLength={32} autoComplete="nickname" value={p.name} onChange={e=>patch({name:e.target.value})}/>
  <Field label={say('Ta raison de tenir (facultatif)','Your reason to keep going (optional)')} value={p.why} maxLength={150} placeholder={say('Me sentir plus fort chaque semaine','Feel stronger each week')} onChange={e=>patch({why:e.target.value})}/>
  <b>{tr('Quel ton préfères-tu ?')}</b>{pick('tone',['Direct','Encourageant'],[Target,Heart],true,true)}</>,!!p.name.trim())
 const last=guest?steps.length-1:steps.length
 const step=cursor??(review?last:0)
 if(!guest)
 ask(say('Ta première semaine','Your first week'),p.sport===sports.at(-1)?p.sportDetail:tr(p.sport),step===last&&<>
  <div className="habit"><div className="pace"><i/>{p.name} · {say('Ton défi','Your challenge')}</div><b>{ritual(p,p.start,language())}</b>
  <label><input type="checkbox" checked={pushEnabled} onChange={e=>togglePush(e.target.checked)}/>{say('Recevoir mes rappels','Receive reminders')}</label>
  <small>{say('Rappels proposés','Suggested reminders')} · {p.reminders.join(' · ')}</small>
  <small>{say('À la création, autorise les notifications sur ton téléphone. Tu peux refuser ou modifier tes horaires avec la cloche.','Allow notifications when creating your plan. You can decline or edit reminders with the bell.')}</small></div>
  <Week p={p}/>
  <button className="jEdit" type="button" onClick={()=>go(schedule)}><CalendarDays size={18}/>{tr('Jours et durée')}<Pencil size={16}/></button>
  <button className="jEdit" type="button" onClick={()=>go(0)}><Target size={18}/>{say('Revoir mes réponses','Review my answers')}<ChevronRight size={16}/></button>
 </>)
 useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'});title.current?.focus({preventScroll:true})},[step])
 const item=steps[step],final=step===last
 return <main className="journey"><div className="jFrame">
  <div className="jBar"><button type="button" aria-label={tr('Retour')} disabled={!step} onClick={()=>go(step-1)}><ArrowLeft size={19}/></button>
   <progress max={steps.length} value={step+1}/><b>{step+1} / {steps.length}</b>{!guest&&<Language compact/>}</div>
  <form key={step} onSubmit={e=>{e.preventDefault();if(item.ok&&!saving)final?finish(e,pushEnabled):go(step+1)}}>
   <section className="jPanel">
    <div className="jTag"><Dumbbell/> {final&&!guest?say("Programme","Program"):step>=7?say("Discipline","Discipline"):say("Ton profil sportif","Training profile")}</div>
    <h1 tabIndex={-1} ref={title}>{item.question}</h1><p>{item.hint}</p>
    {!step&&!guest&&children}
    {item.body}
    {guest&&final&&<small>{say('Tes réponses restent dans cet onglet jusqu’à 24 h. Elles seront reprises après connexion.','Answers stay in this tab for up to 24 hours and carry over after sign-in.')}</small>}
   </section>
   <div className="jBottom">
    {guest&&children}
    <Button type="submit" disabled={!item.ok||saving}>{saving?tr('Enregistrement…'):final?(guest?say('Construire ma semaine','Build my week'):say('Créer mon programme','Create my program')):!guest&&step===last-1?say('Voir mon programme','See my program'):say('Suivant','Next')}</Button>
   </div>
  </form>
 </div></main>
}
