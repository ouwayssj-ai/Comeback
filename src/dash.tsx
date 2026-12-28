import {ritual} from './discipline.js'
import {say,encouragement} from './journey'
import {ExitTest,SubscriptionLink} from './subscription'
import {tr,missionTitle,instruction,language} from './locale.js'
import {Language} from './language'
import {Business,BusinessSession} from './studio'
import {stagesClient as pipeline} from './business'
import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowLeft,Check,Plus,ChevronRight,ChevronLeft,BookOpen,CalendarDays,Bell,BriefcaseBusiness,Dumbbell,Flame,Mountain,Timer,TrendingUp,UserRound,ChartNoAxesCombined,House,Flag,Target,CalendarCheck2,Play,Pause,RefreshCcw,PenLine,Download,Share2,Award,Clock3,Zap,ArrowUpRight,Trash2,Sun,Mail,LockKeyhole,Settings2,Sparkles} from 'lucide-react'
import {day,nice,add,diff,weekstart,wd,days,plan,tasks,complete,modes,stats} from './plan'
import {Button,IconBtn,Logo,ui,Label,Progress,Footer,Field,Choices,money,saveFile} from './ui'
import {Expedition} from './ascent'
import {Settings} from './settings'
const blank={done:[],custom:[]}
function Badge({children}:any){return <span className="badge">{children}</span>}
function Metric({name,value,icon:Icon}:any){return <div className="metric"><Icon size={18}/><strong>{value}</strong><small>{name}</small></div>}
export function Dash(){
 const {s,d,open,tab,nav,app}=ui(),p=s.p
 const tabs=[['Aujourd’hui',House],['Planning',CalendarDays],['Progrès',ChartNoAxesCombined],['Profil',UserRound]]
 return <div className="dash"><header className="wrap"><Logo/><nav aria-label={tr("Navigation principale")}>{tabs.map(([t,Icon]:any)=><button key={t} aria-current={tab===t?'page':undefined} onClick={()=>nav(t)}><Icon size={18}/>{tr(t)}</button>)}</nav>
 <div className="actions"><Language compact/><IconBtn title={app.local?tr("Programmer un rappel"):tr("Mes notifications")} onClick={()=>open('reminders')}><Bell size={20}/></IconBtn><button className="avatar" aria-label={tr("Mon profil")} onClick={()=>nav('Profil')}>{p.name.charAt(0).toUpperCase()}</button></div></header>
 <div className="wrap inner" key={tab}>{tab==='Aujourd’hui'?<Today/>:tab==='Planning'?<Calendar/>:tab==='Progrès'?<Results/>:<Settings/>}{tab==='Profil'&&<Footer/>}</div></div>
}
function Today(){
 const {open,s,d,nav,app,entry}=ui(),p=s.p,st=stats(s,d)
 const e=s.log[d]||blank, list=tasks(s,d),todo=list.filter(t=>!e.done?.includes(t.id)),next=todo[0]
 const completeDay=list.length>0&&!next
 const nextDate=Array.from({length:7},(_,i)=>add(d,i+1)).find(k=>tasks(s,k).length>0)
 const launch=t=>open('session',{task:t,date:d})
 const title=t=>t.id==='sport'?missionTitle(t).replace(/ · 1$/,''):missionTitle(t)
 const action=t=>t.id==='business'?(e.work?tr('Reprendre mon brouillon'):tr('Commencer ma mission')):t.id==='sport'?tr('Voir ma séance'):tr('Ouvrir ma mission')
 const note=t=>t.id==='sport'?tr('Suis le minuteur, un exercice à la fois. ')+(s.p.equipment==='Sans matériel'?tr('Sans équipement sportif.'):tr(s.p.equipment)+'.'):t.id==='business'?instruction(t):t.body
 return <main className="focusWidth todayPage stack">
 <div className="pace"><i/>{nice(d)}</div>
 <div className="runTitle"><h2>{completeDay?say('Bien joué,','Well done,'):say('À toi,','Your turn,')} <em>{p.name}.</em></h2></div>
 {app.private?<ExitTest/>:app.local?<SubscriptionLink compact/>:null}
 <div className="ledger">
  <div><Flame size={24}/><strong>{st.streak}</strong>{say('jours de série','day streak')}</div>
  <div><Check/><strong>{st.sport}</strong>{say('séances faites','completed')}</div>
  <div><Target/><strong>{p.days.length}</strong>{say('jours / sem.','days / week')}</div>
 </div>
 <div className="trainingDays">{days.map((label,i)=>{
  const k=add(weekstart(d),i),done=s.log[k]?.done?.includes('sport')
  return <button key={k} className={done?'nailed':tasks(s,k).some(t=>t.id==='sport')?'scheduled':''} aria-current={k===d?'date':undefined} aria-label={nice(k)} onClick={()=>nav('Planning',k)}>{tr(label)}<b>{done?<Check size={16}/>:Number(k.slice(-2))}</b></button>
 })}</div>
 {app.local&&app.temporary&&<div className="warn">{tr("Session temporaire. Exporte ta progression dans Profil avant de fermer cette page.")}</div>}
 {!app.whopTrial&&app.profile.trialUntil>0&&app.capacity.full&&<button className="hint" onClick={()=>open('waiting')}>{tr("Abonnements complets · Voir la liste d’attente")} <ChevronRight size={16}/></button>}
 <section className="dayPlan" aria-label={tr("Programme du jour")}>
  <div className="raceShot"><span>{say('Jour','Day')} {Math.max(1,diff(d,p.start)%p.horizon+1)} / {p.horizon}</span>
   <strong>{p.why||encouragement(p.sport,d)}</strong></div>
  <div className="nextAction" key={next?.id||'end'}>
  {next?<><div className="missionMeta">{next.id==='sport'?<Dumbbell size={19}/>:next.id==='business'?<BriefcaseBusiness size={18}/>:<Flag size={17}/>}{modes[next.id]||tr('Ma mission')} <span>·</span> {next.minutes} min</div>
  <h3>{title(next)}</h3>{note(next)&&<p>{note(next)}</p>}
  {next.list&&<div className="movesStrip">{next.list.filter(m=>m[0]!=='Récupération').slice(0,3).map(([m,,sec],i)=><span key={i}>{tr(m)}<b>{sec} s</b></span>)}</div>}
  <Button onClick={()=>launch(next)}>{action(next)}</Button></>:
  <><h3>{completeDay?tr('Journée terminée !'):tr('Jour de repos')}</h3>
  <p>{completeDay?tr('Toutes tes missions sont enregistrées.'):tr('Profite de ta pause.')} {nextDate&&tr('Prochaine mission ')+nice(nextDate)+'.'}</p>
  <Button onClick={()=>completeDay?nav('Progrès'):nav('Planning',nextDate)}>{completeDay?tr('Voir mes progrès'):tr('Voir ma prochaine mission')}</Button></>}
  </div>
  {todo.slice(1).map(t=><button key={t.id} className="upNext" onClick={()=>launch(t)}>
  <span className="grow"><small>{tr("Ensuite ·")} {modes[t.id]||tr('Ma mission')} · {t.minutes} min</small><b>{title(t)}</b></span><ChevronRight size={18}/></button>)}
 </section>
 {list.length===todo.length&&list.some(t=>t.id==='sport'||t.id==='business')&&<button className="express" onClick={()=>entry(d,{short:!e.short,base:undefined})}><Zap size={18}/>{e.short?tr('Rétablir les durées normales'):say('Peu de temps ? Séance de 5 min','Short on time? 5 min workout')}</button>}
 <section className="habit">
  <div className="pace"><i/>{say('Défi de discipline','Daily discipline')} · {Array.from({length:7},(_,i)=>s.log[add(d,-i)]?.ritual).filter(Boolean).length}/7 {say('sur 7 jours','last 7 days')}</div>
  <b>{ritual(p,d,language())}</b>
  <button type="button" aria-pressed={!!e.ritual} onClick={()=>entry(d,{ritual:!e.ritual})}><Check size={18}/>{e.ritual?say('Promesse tenue · Annuler','Promise kept · Undo'):say('J’ai tenu parole','I kept my word')}</button>
 </section>
 <details className="moreToday">
 <summary>{tr("Outils du jour")} <Plus size={19}/></summary>
 <div>
 <button onClick={()=>open('journal',d)}><BookOpen size={18}/>{tr("Mon journal")}</button>
 <button onClick={()=>open('custom',d)}><Plus size={18}/>{tr("Ajouter une mission")}</button>
 <button onClick={()=>open('session',{task:{title:tr('Concentration'),body:tr('Choisis une durée et travaille sur une seule tâche.'),id:'focus',minutes:25},date:d})}><Timer size={18}/>{tr("Minuteur libre")}</button>
 <button onClick={()=>nav('Planning',d)}><CalendarDays size={18}/>{tr("Revoir mes missions")}</button></div></details>
 <Expedition s={s} d={d}/>

 </main>
}
export function TaskList({date}:any){
 const {s,d,open,entry}=ui(),e=s.log[date]||blank,ls=tasks(s,date),future=date>d
 const done=e.done||[],n=ls.filter(t=>done.includes(t.id)).length
 const [saving,setSaving]=useState(''),lock=useRef(false)
 const toggle=async(t)=>{if(lock.current)return;lock.current=true;setSaving(t.id);try{await entry(date,{done:done.includes(t.id)?done.filter(k=>k!==t.id):[...done,t.id]})}catch{}finally{lock.current=false;setSaving('')}}
 const reduce=()=>entry(date,{short:!e.short,base:undefined})
 const next=Array.from({length:7},(_,i)=>add(date,i+1)).find(k=>s.p.days.includes(wd(k)))
 return <div className="stack">
 {!ls.length?<div className="rest"><Sun size={32}/><h4>{date<s.p.start?tr('Avant ton départ'):tr('Journée de repos')}</h4><p>{date<s.p.start?tr('Ton parcours commence le ')+nice(s.p.start)+'.':tr('Prochain rendez-vous le ')+nice(next)+tr('. Prends du temps pour toi.')}</p></div>:
 <><div className="row"><small>{n} / {ls.length} {tr("terminée")}{ls.length>1&&language()==='fr'?'s':''}</small>{!future&&!n&&ls.some(t=>['sport','business'].includes(t.id))&&<button className="link" onClick={reduce}>{e.short?tr('Durées normales'):tr('Version courte')}</button>}</div>
 <div>{ls.map(t=><div key={t.id} className={'task '+(done.includes(t.id)?'done':'')}>
 <button aria-pressed={done.includes(t.id)} disabled={future||!!saving} aria-busy={saving===t.id} aria-label={(done.includes(t.id)?tr('Annuler la validation de '):tr('Valider '))+missionTitle(t)} className="tick" onClick={()=>toggle(t)}>{done.includes(t.id)&&<Check size={19}/>}</button>
 <button className="grow textleft" onClick={()=>open('session',{task:t,date})}><strong>{missionTitle(t)}</strong><small>{modes[t.id]||tr('Perso')} · {t.minutes} min</small></button>
 {t.id!=='business'&&t.id!=='sport'&&<IconBtn title={tr("Modifier la mission")} onClick={()=>open('custom',{date,t})}><PenLine size={17}/></IconBtn>}
 <IconBtn title={tr('Ouvrir ')+missionTitle(t)} onClick={()=>open('session',{task:t,date})}>{done.includes(t.id)||future?<ChevronRight size={20}/>:<Play size={18}/>}</IconBtn></div>)}</div>
 {n===ls.length&&!future&&<div className="hint"><Check size={20}/> {tr("Tout est fait. Bien joué,")} {s.p.name} !</div>}
 {future&&<small>{tr("Les missions pourront évoluer avec tes résultats. Tu pourras les valider le jour prévu.")}</small>}</>}
 </div>
}
export function Session({data}:any){
 return data.task.id==='business'?<BusinessSession data={data}/>:<TimerSession data={data}/>
}
function TimerSession({data}:any){
 const {entry,s,d,close,notify,save}=ui(),{task:t,date}=data,ex=t.list?.map(([name,hint,seconds])=>[tr(name),tr(hint),seconds]),focus=t.id==='focus',readonly=date>d
 const e=s.log[date]||blank,already=e.done?.includes(t.id)
 const [index,idx]=useState(0),[effort,rate]=useState(e.effort??1),[minutes,set]=useState(t.minutes),[left,tick]=useState(ex?ex[0][2]:minutes*60),[end,until]=useState(0),[elapsed,time]=useState(0),[record,note]=useState(e.record||'')
 const [review,reviewNow]=useState(!!already),[began,begin]=useState(false)
 const locking=useRef(false),[saving,setSaving]=useState(false)
 const finished=ex?index>=ex.length:left<=0
 const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
 const full=ex?ex.reduce((sum,row)=>sum+row[2],0):minutes*60
 useEffect(()=>{
  if(!end)return
  let prev=left
  const run=()=>{
   const v=Math.max(0,Math.ceil((end-Date.now())/1000))
   const delta=Math.max(0,prev-v)
   if(delta){time(x=>x+delta);prev=v;tick(v)}
   if(v<=0){
    const following=ex?.[index+1]
    if(ex)idx(index+1)
    if(following){tick(following[2]);until(Date.now()+following[2]*1000)}
    else until(0)
   }
  }
  const i=setInterval(run,175)
  const pauseWhenHidden=()=>{if(ex&&document.hidden)until(0)}
  document.addEventListener('visibilitychange',pauseWhenHidden)
  return()=>{clearInterval(i);document.removeEventListener('visibilitychange',pauseWhenHidden)}
 },[end])
 const finish=async()=>{
  if(locking.current)return;locking.current=true;setSaving(true)
  try{
   if(focus)await save({...s,focus:s.focus+elapsed})
   else await entry(date,{done:[...new Set([...(e.done||[]),t.id])],time:(e.time||0)+elapsed,...(ex?{effort,record}:{})})
   close();if(focus||already)notify(focus?tr('Temps enregistré'):tr('Mission mise à jour'))
  }catch{}finally{locking.current=false;setSaving(false)}
 }
 const breakdown=ex&&<details className="outlineSteps"><summary>{tr("Exercices de la séance")} <ChevronRight size={17}/></summary><ol>{ex.map(([a,b,c],i)=><li key={i} aria-current={index===i?'step':undefined}>{a} · {c} s</li>)}</ol></details>
 const label=focus?tr('Concentration'):modes[t.id]||tr('Mission personnelle')
 if(readonly)return <div className="stack session"><Label>{label} · {t.minutes} min</Label><h2>{missionTitle(t)}</h2><p>{t.id==='sport'?t.body.split(' · ').map(k=>tr(k)).join(' · '):t.body}</p>{breakdown}<small>{tr("Tu pourras commencer le")} {nice(date)}.</small></div>
 const final=review||finished
 return <div className="stack session">
 <Label>{label} · {t.minutes} min</Label>
 {final?<><h2>{already?tr('Ton bilan'):ex?tr('Fin de séance'):focus?tr('Temps écoulé'):tr('Mission terminée ?')}</h2>
 <p>{already?tr('Cette mission est déjà validée.'):clock(elapsed)+tr(' au chrono.')} {ex&&!already?tr('Prends le temps de souffler.'):''}</p>
 {ex&&<><b>{tr("Comment était la séance ?")}</b><Choices value={effort} items={[tr('Facile'),tr('Adaptée'),tr('Trop dure')]} change={rate}/>
 <Field label={tr("Ma performance (facultatif)")} placeholder={tr("Ex. 10 répétitions sans pause")} maxLength={150} value={record} onChange={e=>note(e.target.value)}/></>}
 <Button disabled={saving} onClick={finish} icon={false}><Check size={19}/>{saving?tr('Enregistrement…'):focus?tr('Enregistrer ce temps'):already?tr('Enregistrer'):ex?tr('Valider ma séance'):tr('Valider la mission')}</Button>
 {review&&!finished&&!already&&<button className="link" onClick={()=>reviewNow(false)}>{tr("Retour au chrono")}</button>}
 </>:<>
 {ex?<div className="moveIntro" aria-live="polite" aria-atomic="true"><small>{tr("Exercice")} {index+1} {tr("sur")} {ex.length}</small><h2>{ex[index][0]}</h2><p>{ex[index][1]}</p></div>:
 <><h2>{missionTitle(t)}</h2><p className="pre">{t.id==='sport'?t.body.split(' · ').map(k=>tr(k)).join(' · '):t.body}</p></>}
 {focus&&!began&&<Choices items={['5 min','15 min','25 min','45 min','60 min']} value={[5,15,25,45,60].indexOf(minutes)} change={i=>{set([5,15,25,45,60][i]);tick([5,15,25,45,60][i]*60)}}/>}
 <div className="timer guidedClock">
 <div className="sportDial"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55"/><circle cx="60" cy="60" r="55" pathLength="100" strokeDasharray="100" strokeDashoffset={100-(left/(ex?ex[index][2]:full))*100}/></svg><h3 role="timer">{clock(left)}</h3></div>
 <Progress v={(1-left/(ex?ex[index][2]:full))*100}/>
 <Button onClick={()=>{begin(true);until(end?0:Date.now()+left*1000)}} icon={false}>{end?<Pause size={18}/>:<Play size={18}/>}{end?'Pause':began?tr('Reprendre'):ex?tr('Démarrer la séance'):tr('Démarrer le chrono')}</Button>
 {ex?.[index+1]&&<small>{tr("Ensuite ·")} {ex[index+1][0]} ({ex[index+1][2]} s)</small>}
 </div>
 {ex&&<small>{began?tr('Le chrono se met en pause si tu changes d’application.'):tr('Les exercices s’enchaînent automatiquement.')} {tr("Arrête-toi en cas de douleur.")}</small>}
 {ex&&!began&&breakdown}
 {began&&!end&&<button className="link" onClick={()=>tick(ex?ex[index][2]:full)}><RefreshCcw size={15}/>{tr("Recommencer")} {ex?tr('cet exercice'):tr('le chrono')}</button>}
 {focus?<button className="link" disabled={!elapsed||saving} onClick={finish}>{tr("Enregistrer ce temps")}</button>:
 (!ex||began)&&<button className="link" onClick={()=>{until(0);reviewNow(true)}}>{ex?tr('Terminer ma séance'):tr('J’ai terminé')}</button>}
 </>}
 </div>
}
export function Custom({data}:any){
 const {s,entry,close}=ui(),date=data.date||data,t=data.t,e=s.log[date]||blank
 const change=async(item=null)=>{
  const custom=(e.custom||[]).filter(a=>a.id!==t?.id)
  if(item)custom.push(item)
  await entry(date,{custom,done:item?e.done||[]:(e.done||[]).filter(k=>k!==t.id)});close()
 }
 return <form className="stack" onSubmit={ev=>{ev.preventDefault();const v:any=Object.fromEntries(new FormData(ev.currentTarget));change({...v,id:t?.id||crypto.randomUUID(),minutes:+v.minutes})}}><Label>{nice(date)}</Label><h2>{tr("Ma mission")}</h2>
 <Field label={tr("Titre")} name="title" defaultValue={t?.title} placeholder={tr("Ex. Préparer mon devis")} maxLength={80} required/><Field label={tr("Durée en minutes")} type="number" defaultValue={t?.minutes||10} name="minutes" min={1} max={240} required/><label>{tr("Consigne")}<textarea name="body" defaultValue={t?.body} maxLength={500}/></label><Button>{tr("Enregistrer")}</Button>{t&&<button type="button" className="danger" onClick={()=>change()}>{tr("Supprimer la mission")}</button>}</form>
}
export function Journal({date}:any){
 const {entry,close,s}=ui()
 return <form className="stack" onSubmit={async e=>{e.preventDefault();await entry(date,{note:String(new FormData(e.currentTarget).get('note')).trim()});close()}}><Label>{nice(date)}</Label><h2>{tr("Mon journal")}</h2><label>{tr("Qu’est-ce que tu retiens de cette journée ?")}<textarea name="note" rows={6} maxLength={1800} defaultValue={s.log[date]?.note} placeholder={tr("Ma victoire du jour, ce que je changerai demain…")}/></label><small>{tr("Garde tes notes personnelles. Évite les informations médicales ou celles d’autres personnes.")}</small><Button>{tr("Enregistrer")}</Button></form>
}
function Calendar(){
 const {s,d,open,selected}=ui(),[date,pick]=useState(selected||d),p=s.p
 return <><div className="row top"><div><h2>{tr("Ma")} <em>{tr("semaine")}</em></h2></div><button className="link" onClick={()=>pick(d)}>{tr("Aujourd’hui")}</button></div>
 <div className="calendarPage stack"><div className="box stack weekPicker">
 <div className="row"><IconBtn title={tr("Semaine précédente")} onClick={()=>pick(add(date,-7))}><ChevronLeft/></IconBtn><b>{nice(weekstart(date),{day:'numeric',month:'short'})} – {nice(add(weekstart(date),6),{day:'numeric',month:'short',year:'numeric'})}</b><IconBtn title={tr("Semaine suivante")} onClick={()=>pick(add(date,7))}><ChevronRight/></IconBtn></div>
 <div className="sevenDays">{days.map((k,i)=>{const a=add(weekstart(date),i),n=tasks(s,a).length,done=complete(s,a)
 return <button key={k} className={a===date?'selected':''} aria-label={nice(a)+(done?tr(', terminé'):n?', '+n+' mission'+(n>1?'s':''):tr(', repos'))} aria-pressed={a===date} aria-current={a===d?'date':undefined} onClick={()=>pick(a)}>
 <span>{tr(k)}</span><b>{a.slice(-2)}</b>{done?<Check size={14}/>:<i className={n?'planned':''}/>}</button>})}</div>
 </div>
 <div className="box stack" key={date}><h4>{nice(date)}</h4><TaskList date={date}/>
 {date>=p.start&&<button className="link" onClick={()=>open('custom',date)}><Plus size={17}/> {tr("Ajouter une mission")}</button>}
 {date<=d&&date>=p.start&&<><p hidden={!s.log[date]?.note}>{s.log[date]?.note}</p><button className="link" onClick={()=>open('journal',date)}><BookOpen size={18}/> {tr("Journal du jour")}</button></>}</div>
 <button className="link" onClick={()=>open('wizard')}><Settings2 size={17}/>{tr("Modifier mon rythme")}</button></div></>
}
export function Deal({item}:any){
 const {s,close,save}=ui(),[a,set]=useState(item||{id:crypto.randomUUID(),name:'',amount:0,stage:0,next:'',note:''}),[ask,sure]=useState(false)
 const store=async(remove=false)=>{const deals=s.deals.filter(x=>x.id!==a.id);if(!remove)deals.unshift(a);await save({...s,deals});close()}
 return <form className="stack" onSubmit={ev=>{ev.preventDefault();store()}}><Label>Business</Label><h2>{item?tr('Mon client'):tr('Nouveau client')}</h2><Field label={tr("Alias du projet ou du client")} required maxLength={70} value={a.name} onChange={e=>set({...a,name:e.target.value})}/>
 <b>{tr("Où en es-tu ?")}</b><Choices items={pipeline} value={a.stage} change={i=>set({...a,stage:i})}/><Field label={tr("Montant en euros")} type="number" min={0} step=".01" max={100000000} value={a.amount||''} onChange={e=>set({...a,amount:+e.target.value})} placeholder="0"/>
 {a.stage<3&&<Field type="date" label={tr("Relancer le")} value={a.next} onChange={e=>set({...a,next:e.target.value})}/>}
 <label>{tr("Notes sans coordonnées personnelles")}<textarea maxLength={1500} value={a.note} onChange={e=>set({...a,note:e.target.value})}/></label><Button>{tr("Enregistrer")}</Button>
 {item&&<button type="button" className="danger" onClick={()=>ask?store(true):sure(true)}>{ask?tr('Confirmer la suppression'):tr('Supprimer')}</button>}</form>
}
function Results(){
 const {s,d,open,nav}=ui(),st=stats(s,d),p=s.p,[offset,set]=useState(0)
 const week=Array.from({length:7},(_,i)=>add(weekstart(d),i+offset*7)),vals=week.map(k=>s.log[k]?.done?.length||0)
 const counted=week.filter(k=>k>=p.start&&k<=d),sum=counted.reduce((a,k)=>a+tasks(s,k).length,0),n=vals.reduce((a,b)=>a+b,0)
 const badges=[[tr('Premier pas'),st.total>=1],[tr('7 jours actifs'),st.active>=7],['20 missions',st.total>=20],['1000 XP',st.xp>=1000]]
 const notes=Object.entries<any>(s.log).filter(([,e])=>e.note||e.record).sort(([a],[b])=>b.localeCompare(a))
 const prev=week.reduce((a,k)=>a+(s.log[add(k,-7)]?.done?.length||0),0)
 const share=async()=>{
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350
  const c=canvas.getContext('2d'),im=new Image();im.src='/hero.webp';await im.decode()
  c.drawImage(im,-800,0,2400,1350);const g=c.createLinearGradient(0,0,0,1350);g.addColorStop(0,'#0006');g.addColorStop(1,'#000e');c.fillStyle=g;c.fillRect(0,0,1080,1350)
  c.fillStyle='#c6ff32';c.font='italic 800 78px "Barlow Condensed"';c.fillText('COMEBACK',74,150)
  c.fillStyle='white';c.font='142px Anton';c.fillText(st.total+' MISSIONS',74,880,930);c.fillText(st.active+tr(' JOURS ACTIFS'),74,1060,930)
  c.fillStyle='#c6ff32';c.font='bold 54px Manrope';c.fillText(st.xp+tr(' XP     /     NIVEAU ')+st.level,80,1210)
  canvas.toBlob(async blob=>{const f=new File([blob],'COMEBACK.png',{type:'image/png'})
   try{if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});else saveFile(blob,f.name)}catch(e){if(e.name!=='AbortError')saveFile(blob,f.name)}},'image/png')
 }
 return <main className="summaryPage"><div className="row top"><div><Label>{tr("Depuis le")} {nice(p.start,{day:'numeric',month:'long'})}</Label><h2>{tr("Mes")} <em>{tr("progrès")}</em></h2></div><IconBtn title={tr("Partager ma carte de progression")} onClick={share}><Share2/></IconBtn></div>
 <div className="grid2"><div className="stack"><div className="statLine">
 <Metric name="Missions" icon={Check} value={st.total}/><Metric name={tr("Jours actifs")} icon={CalendarCheck2} value={st.active}/><Metric name={tr("Jours de série")} icon={Flame} value={st.streak}/></div>
 <div className="box stack"><div className="row"><IconBtn title={tr("Semaine précédente")} onClick={()=>set(offset-1)}><ChevronLeft/></IconBtn><b>{offset===0?tr('Cette semaine'):nice(week[0])}</b><IconBtn title={tr("Semaine suivante")} disabled={!offset} onClick={()=>set(offset+1)}><ChevronRight/></IconBtn></div>
 <div className="bars">{week.map((k,i)=><button key={k} onClick={()=>nav('Planning',k)}><b>{vals[i]}</b><span style={{height:Math.max(3,110*vals[i]/Math.max(1,...vals))}}/><small>{tr(days[i])}</small></button>)}</div>
 <h4>{n} / {sum} mission{sum===1?'':'s'} {tr("réalisée")}{sum===1||language()==='en'?'':'s'}</h4><p>{prev?tr('La semaine précédente, tu avais validé ')+prev+' mission'+(prev!==1?'s':'')+'. ':''}{sum===0?tr('Aucune mission prévue sur cette période.'):n===sum?tr('Tout est fait. Garde ce rythme s’il te convient.'):n===0&&offset===0?tr('Valide ta première mission dans Aujourd’hui pour la voir apparaître ici.'):n<sum/2?tr('Si tu manques de temps, la version courte est dans Outils du jour.'):tr('Continue à ton rythme. Pense aussi à tes pauses.')}</p>
 <button className="link" onClick={()=>open('wizard')}>{tr("Ajuster mon objectif")} <ArrowRight size={17}/></button></div>
 <details className="box fold"><summary>{tr("Journal et performances")} <Plus size={18}/></summary><div className="stack">{!notes.length&&<p>{tr("Tu retrouveras ici tes notes et les résultats de tes séances.")}</p>}{notes.map(([k,a])=><button key={k} className="line textleft" onClick={()=>open('journal',k)}><div><b>{nice(k)}</b><small>{[a.record,a.note].filter(Boolean).join(' · ')}</small></div><PenLine size={17}/></button>)}</div></details>
 </div><div className="stack"><button className="line reliefOpen" onClick={()=>open('mountain')}><Mountain size={19}/>{tr("Voir ma montagne en 3D")}<ChevronRight size={18}/></button>
 <details className="box fold"><summary>{tr("Mes statistiques")} <Plus size={18}/></summary><div className="stack"><div className="row"><span>{tr("Niveau")} {st.level}</span><b>{st.xp} XP</b></div><Progress v={st.xp%150/1.5}/><div className="row"><span>{tr("Missions terminées")}</span><b>{st.total}</b></div><div className="row"><span>{tr("Journées terminées")}</span><b>{st.finished}</b></div>
 {[[st.sport,tr('Séances')],[st.business,tr('Missions business')],[Math.floor((s.focus+Object.values<any>(s.log).reduce((a,v)=>a+(v.time||0),0))/60),tr('Minutes chronométrées')],[st.streak,tr('Jours de série')]].map(([n,k])=><div className="row" key={k}><span>{tr(k)}</span><b>{n}</b></div>)}</div></details>
 <details className="box fold"><summary>{tr("Mes badges")} <Plus size={18}/></summary><div className="stack">{badges.map(([k,v])=><div className={'row '+(v?'accent':'muted')} key={String(k)}><Award/><b className="grow">{tr(k)}</b>{v?<Check size={18}/>:<LockKeyhole size={15}/>}</div>)}</div></details>
 {p.why&&<blockquote>« {p.why} »</blockquote>}<button className="box row textleft" onClick={()=>open('letter')}><Mail color="var(--a)"/><div className="grow"><b>{tr("Lettre à moi-même")}</b><small>{!s.letter?tr('Écris au futur toi'):s.unlock<=d?tr('Ta lettre est ouverte'):tr('À ouvrir le ')+nice(s.unlock)}</small></div><ChevronRight/></button>
 </div></div></main>
}
export function Letter(){
 const {s,save,d,close}=ui(),[txt,set]=useState(''),[days,setDays]=useState(30)
 return <div className="stack"><Label>{tr("Pour plus tard")}</Label><h2>{tr("Lettre à moi-même")}</h2>{s.letter?s.unlock<=d?<p className="pre">{s.letter}</p>:<p>{tr("Ta lettre t’attend. Tu pourras la relire le")} {nice(s.unlock)}.</p>:<><label>{tr("Que veux-tu te rappeler ?")}<textarea rows={7} maxLength={1900} value={txt} onChange={e=>set(e.target.value)}/></label>
 <Choices items={[tr('Dans 7 jours'),tr('Dans 30 jours'),tr('Dans 90 jours')]} value={[7,30,90].indexOf(days)} change={i=>setDays([7,30,90][i])}/>
 <Button disabled={!txt.trim()} onClick={async()=>{await save({...s,letter:txt,unlock:add(d,days)});close()}}>{tr("Fermer ma lettre")}</Button></>}</div>
}
