import {Business,BusinessSession} from './studio'
import {stagesClient as pipeline} from './business'
import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowLeft,Check,Plus,ChevronRight,ChevronLeft,BookOpen,CalendarDays,Bell,BriefcaseBusiness,Dumbbell,Flame,Mountain,Timer,TrendingUp,UserRound,ChartNoAxesCombined,House,Flag,Target,CalendarCheck2,Play,Pause,RefreshCcw,PenLine,Download,Share2,Award,Clock3,Zap,ArrowUpRight,Trash2,Sun,Mail,LockKeyhole,Settings2,Sparkles} from 'lucide-react'
import {day,nice,add,diff,weekstart,wd,days,plan,tasks,complete,quote,modes,stats} from './plan'
import {Button,IconBtn,Logo,ui,Label,Progress,Footer,Field,Choices,money,saveFile} from './ui'
import {Expedition} from './ascent'
import {Settings} from './settings'
const blank={done:[],custom:[]}
function Badge({children}:any){return <span className="badge">{children}</span>}
function Metric({name,value,icon:Icon}:any){return <div className="metric"><Icon size={18}/><strong>{value}</strong><small>{name}</small></div>}
export function Dash(){
 const {s,d,open,tab,nav,app}=ui(),p=s.p
 const tabs=[['Aujourd’hui',House],['Planning',CalendarDays],...(p.mode==='sport'?[]:[['Business',BriefcaseBusiness]]),['Progrès',ChartNoAxesCombined],['Profil',UserRound]]
 return <div className="dash"><header className="wrap"><Logo/><nav aria-label="Navigation principale">{tabs.map(([t,Icon]:any)=><button key={t} aria-current={tab===t?'page':undefined} onClick={()=>nav(t)}><Icon size={18}/>{t}</button>)}</nav>
 <div className="actions"><IconBtn title={app.local?"Programmer un rappel":"Mes notifications"} onClick={()=>open('reminders')}><Bell size={20}/></IconBtn><button className="avatar" aria-label="Mon profil" onClick={()=>nav('Profil')}>{p.name.charAt(0).toUpperCase()}</button></div></header>
 <div className="wrap inner" key={tab}>{tab==='Aujourd’hui'?<Today/>:tab==='Planning'?<Calendar/>:tab==='Business'&&p.mode!=='sport'?<Business/>:tab==='Progrès'?<Results/>:<Settings/>}{tab==='Profil'&&<Footer/>}</div></div>
}
function Today(){
 const {open,s,d,nav,app,entry}=ui(),p=s.p,st=stats(s,d)
 const e=s.log[d]||blank, list=tasks(s,d),todo=list.filter(t=>!e.done?.includes(t.id)),next=todo[0]
 const completeDay=list.length>0&&!next
 const nextDate=Array.from({length:7},(_,i)=>add(d,i+1)).find(k=>tasks(s,k).length>0)
 const launch=t=>open('session',{task:t,date:d})
 const title=t=>t.id==='sport'?t.title.replace(/ · 1$/,''):t.title
 const action=t=>t.id==='business'?(e.work?'Reprendre mon brouillon':'Commencer ma mission'):t.id==='sport'?'Voir ma séance':'Ouvrir ma mission'
 const note=t=>t.id==='sport'?'Suis le minuteur, un exercice à la fois. '+(s.p.equipment==='Sans matériel'?'Sans équipement sportif.':s.p.equipment+'.'):t.id==='business'?(t.body.split('\n\n')[1]||t.body):t.body
 return <main className="focusWidth todayPage stack">
 <div className="row top todayTop"><div><Label>{nice(d)}</Label><h2>{completeDay?'Bravo,':'Bonjour,'} <em>{p.name}.</em></h2></div>
 {st.streak>0&&<button onClick={()=>nav('Progrès')} aria-label="Voir mes progrès"><Badge><Flame size={16}/>{st.streak} j</Badge></button>}</div>
 {app.local&&app.temporary&&<div className="warn">Session temporaire. Exporte ta progression dans Profil avant de fermer cette page.</div>}
 {!app.whopTrial&&app.profile.trialUntil>0&&app.capacity.full&&<button className="hint" onClick={()=>open('waiting')}>Abonnements complets · Voir la liste d’attente <ChevronRight size={16}/></button>}
 <section className="dayPlan" aria-label="Programme du jour">
  <Expedition s={s} d={d}/>
  <div className="nextAction" key={next?.id||'end'}>
  {next?<><div className="missionMeta">{next.id==='sport'?<Dumbbell size={19}/>:next.id==='business'?<BriefcaseBusiness size={18}/>:<Flag size={17}/>}{modes[next.id]||'Ma mission'} <span>·</span> {next.minutes} min</div>
  <h3>{title(next)}</h3>{note(next)&&<p>{note(next)}</p>}
  <Button onClick={()=>launch(next)}>{action(next)}</Button></>:
  <><h3>{completeDay?'Journée terminée !':'Jour de repos'}</h3>
  <p>{completeDay?'Toutes tes missions sont enregistrées.':'Profite de ta pause.'} {nextDate&&'Prochaine mission '+nice(nextDate)+'.'}</p>
  <Button onClick={()=>completeDay?nav('Progrès'):nav('Planning',nextDate)}>{completeDay?'Voir mes progrès':'Voir ma prochaine mission'}</Button></>}
  </div>
  {todo.slice(1).map(t=><button key={t.id} className="upNext" onClick={()=>launch(t)}>
  <span className="grow"><small>Ensuite · {modes[t.id]||'Ma mission'} · {t.minutes} min</small><b>{title(t)}</b></span><ChevronRight size={18}/></button>)}
 </section>
 <details className="moreToday">
 <summary>Outils du jour <Plus size={19}/></summary>
 <div>{list.length===todo.length&&list.some(t=>t.id==='sport'||t.id==='business')&&<button onClick={()=>entry(d,{short:!e.short,base:undefined})}><Zap size={18}/>{e.short?'Rétablir les durées normales':'Réduire à 5 min par mission'}</button>}
 <button onClick={()=>open('journal',d)}><BookOpen size={18}/>Mon journal</button>
 <button onClick={()=>open('custom',d)}><Plus size={18}/>Ajouter une mission</button>
 <button onClick={()=>open('session',{task:{title:'Concentration',body:'Choisis une durée et travaille sur une seule tâche.',id:'focus',minutes:25},date:d})}><Timer size={18}/>Minuteur libre</button>
 <button onClick={()=>nav('Planning',d)}><CalendarDays size={18}/>Revoir mes missions</button></div></details>
 {completeDay&&<blockquote>« {p.why||quote(d)} »</blockquote>}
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
 {!ls.length?<div className="rest"><Sun size={32}/><h4>{date<s.p.start?'Avant ton départ':'Journée de repos'}</h4><p>{date<s.p.start?'Ton parcours commence le '+nice(s.p.start)+'.':'Prochain rendez-vous le '+nice(next)+'. Prends du temps pour toi.'}</p></div>:
 <><div className="row"><small>{n} / {ls.length} terminée{ls.length>1?'s':''}</small>{!future&&!n&&ls.some(t=>['sport','business'].includes(t.id))&&<button className="link" onClick={reduce}>{e.short?'Durées normales':'Version courte'}</button>}</div>
 <div>{ls.map(t=><div key={t.id} className={'task '+(done.includes(t.id)?'done':'')}>
 <button aria-pressed={done.includes(t.id)} disabled={future||!!saving} aria-busy={saving===t.id} aria-label={(done.includes(t.id)?'Annuler la validation de ':'Valider ')+t.title} className="tick" onClick={()=>toggle(t)}>{done.includes(t.id)&&<Check size={19}/>}</button>
 <button className="grow textleft" onClick={()=>open('session',{task:t,date})}><strong>{t.title}</strong><small>{modes[t.id]||'Perso'} · {t.minutes} min</small></button>
 {t.id!=='business'&&t.id!=='sport'&&<IconBtn title="Modifier la mission" onClick={()=>open('custom',{date,t})}><PenLine size={17}/></IconBtn>}
 <IconBtn title={'Ouvrir '+t.title} onClick={()=>open('session',{task:t,date})}>{done.includes(t.id)||future?<ChevronRight size={20}/>:<Play size={18}/>}</IconBtn></div>)}</div>
 {n===ls.length&&!future&&<div className="hint"><Check size={20}/> Tout est fait. Bien joué, {s.p.name} !</div>}
 {future&&<small>Les missions pourront évoluer avec tes résultats. Tu pourras les valider le jour prévu.</small>}</>}
 </div>
}
export function Session({data}:any){
 return data.task.id==='business'?<BusinessSession data={data}/>:<TimerSession data={data}/>
}
function TimerSession({data}:any){
 const {entry,s,d,close,notify,save}=ui(),{task:t,date}=data,ex=t.list,focus=t.id==='focus',readonly=date>d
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
   close();if(focus||already)notify(focus?'Temps enregistré':'Mission mise à jour')
  }catch{}finally{locking.current=false;setSaving(false)}
 }
 const breakdown=ex&&<details className="outlineSteps"><summary>Exercices de la séance <ChevronRight size={17}/></summary><ol>{ex.map(([a,b,c],i)=><li key={i} aria-current={index===i?'step':undefined}>{a} · {c} s</li>)}</ol></details>
 const label=focus?'Concentration':modes[t.id]||'Mission personnelle'
 if(readonly)return <div className="stack session"><Label>{label} · {t.minutes} min</Label><h2>{t.title}</h2><p>{t.body}</p>{breakdown}<small>Tu pourras commencer le {nice(date)}.</small></div>
 const final=review||finished
 return <div className="stack session">
 <Label>{label} · {t.minutes} min</Label>
 {final?<><h2>{already?'Ton bilan':ex?'Fin de séance':focus?'Temps écoulé':'Mission terminée ?'}</h2>
 <p>{already?'Cette mission est déjà validée.':clock(elapsed)+' au chrono.'} {ex&&!already?'Prends le temps de souffler.':''}</p>
 {ex&&<><b>Comment était la séance ?</b><Choices value={effort} items={['Facile','Adaptée','Trop dure']} change={rate}/>
 <Field label="Ma performance (facultatif)" placeholder="Ex. 10 répétitions sans pause" maxLength={150} value={record} onChange={e=>note(e.target.value)}/></>}
 <Button disabled={saving} onClick={finish} icon={false}><Check size={19}/>{saving?'Enregistrement…':focus?'Enregistrer ce temps':already?'Enregistrer':ex?'Valider ma séance':'Valider la mission'}</Button>
 {review&&!finished&&!already&&<button className="link" onClick={()=>reviewNow(false)}>Retour au chrono</button>}
 </>:<>
 {ex?<div className="moveIntro" aria-live="polite" aria-atomic="true"><small>Exercice {index+1} sur {ex.length}</small><h2>{ex[index][0]}</h2><p>{ex[index][1]}</p></div>:
 <><h2>{t.title}</h2><p className="pre">{t.body}</p></>}
 {focus&&!began&&<Choices items={['5 min','15 min','25 min','45 min','60 min']} value={[5,15,25,45,60].indexOf(minutes)} change={i=>{set([5,15,25,45,60][i]);tick([5,15,25,45,60][i]*60)}}/>}
 <div className="timer guidedClock">
 <h3 role="timer">{clock(left)}</h3>
 <Progress v={(1-left/(ex?ex[index][2]:full))*100}/>
 <Button onClick={()=>{begin(true);until(end?0:Date.now()+left*1000)}} icon={false}>{end?<Pause size={18}/>:<Play size={18}/>}{end?'Pause':began?'Reprendre':ex?'Démarrer la séance':'Démarrer le chrono'}</Button>
 {ex?.[index+1]&&<small>Ensuite · {ex[index+1][0]} ({ex[index+1][2]} s)</small>}
 </div>
 {ex&&<small>{began?'Le chrono se met en pause si tu changes d’application.':'Les exercices s’enchaînent automatiquement.'} Arrête-toi en cas de douleur.</small>}
 {ex&&!began&&breakdown}
 {began&&!end&&<button className="link" onClick={()=>tick(ex?ex[index][2]:full)}><RefreshCcw size={15}/>Recommencer {ex?'cet exercice':'le chrono'}</button>}
 {focus?<button className="link" disabled={!elapsed||saving} onClick={finish}>Enregistrer ce temps</button>:
 (!ex||began)&&<button className="link" onClick={()=>{until(0);reviewNow(true)}}>{ex?'Terminer ma séance':'J’ai terminé'}</button>}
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
 return <form className="stack" onSubmit={ev=>{ev.preventDefault();const v:any=Object.fromEntries(new FormData(ev.currentTarget));change({...v,id:t?.id||crypto.randomUUID(),minutes:+v.minutes})}}><Label>{nice(date)}</Label><h2>Ma mission</h2>
 <Field label="Titre" name="title" defaultValue={t?.title} placeholder="Ex. Préparer mon devis" maxLength={80} required/><Field label="Durée en minutes" type="number" defaultValue={t?.minutes||10} name="minutes" min={1} max={240} required/><label>Consigne<textarea name="body" defaultValue={t?.body} maxLength={500}/></label><Button>Enregistrer</Button>{t&&<button type="button" className="danger" onClick={()=>change()}>Supprimer la mission</button>}</form>
}
export function Journal({date}:any){
 const {entry,close,s}=ui()
 return <form className="stack" onSubmit={async e=>{e.preventDefault();await entry(date,{note:String(new FormData(e.currentTarget).get('note')).trim()});close()}}><Label>{nice(date)}</Label><h2>Mon journal</h2><label>Qu’est-ce que tu retiens de cette journée ?<textarea name="note" rows={6} maxLength={1800} defaultValue={s.log[date]?.note} placeholder="Ma victoire du jour, ce que je changerai demain…"/></label><small>Garde tes notes personnelles. Évite les informations médicales ou celles d’autres personnes.</small><Button>Enregistrer</Button></form>
}
function Calendar(){
 const {s,d,open,selected}=ui(),[date,pick]=useState(selected||d),p=s.p
 return <><div className="row top"><div><h2>Ma <em>semaine</em></h2></div><button className="link" onClick={()=>pick(d)}>Aujourd’hui</button></div>
 <div className="calendarPage stack"><div className="box stack weekPicker">
 <div className="row"><IconBtn title="Semaine précédente" onClick={()=>pick(add(date,-7))}><ChevronLeft/></IconBtn><b>{nice(weekstart(date),{day:'numeric',month:'short'})} – {nice(add(weekstart(date),6),{day:'numeric',month:'short',year:'numeric'})}</b><IconBtn title="Semaine suivante" onClick={()=>pick(add(date,7))}><ChevronRight/></IconBtn></div>
 <div className="sevenDays">{days.map((k,i)=>{const a=add(weekstart(date),i),n=tasks(s,a).length,done=complete(s,a)
 return <button key={k} className={a===date?'selected':''} aria-label={nice(a)+(done?', terminé':n?', '+n+' mission'+(n>1?'s':''):', repos')} aria-pressed={a===date} aria-current={a===d?'date':undefined} onClick={()=>pick(a)}>
 <span>{k}</span><b>{a.slice(-2)}</b>{done?<Check size={14}/>:<i className={n?'planned':''}/>}</button>})}</div>
 </div>
 <div className="box stack" key={date}><h4>{nice(date)}</h4><TaskList date={date}/>
 {date>=p.start&&<button className="link" onClick={()=>open('custom',date)}><Plus size={17}/> Ajouter une mission</button>}
 {date<=d&&date>=p.start&&<><p hidden={!s.log[date]?.note}>{s.log[date]?.note}</p><button className="link" onClick={()=>open('journal',date)}><BookOpen size={18}/> Journal du jour</button></>}</div>
 <button className="link" onClick={()=>open('wizard')}><Settings2 size={17}/>Modifier mon rythme</button></div></>
}
export function Deal({item}:any){
 const {s,close,save}=ui(),[a,set]=useState(item||{id:crypto.randomUUID(),name:'',amount:0,stage:0,next:'',note:''}),[ask,sure]=useState(false)
 const store=async(remove=false)=>{const deals=s.deals.filter(x=>x.id!==a.id);if(!remove)deals.unshift(a);await save({...s,deals});close()}
 return <form className="stack" onSubmit={ev=>{ev.preventDefault();store()}}><Label>Business</Label><h2>{item?'Mon client':'Nouveau client'}</h2><Field label="Alias du projet ou du client" required maxLength={70} value={a.name} onChange={e=>set({...a,name:e.target.value})}/>
 <b>Où en es-tu ?</b><Choices items={pipeline} value={a.stage} change={i=>set({...a,stage:i})}/><Field label="Montant en euros" type="number" min={0} step=".01" max={100000000} value={a.amount||''} onChange={e=>set({...a,amount:+e.target.value})} placeholder="0"/>
 {a.stage<3&&<Field type="date" label="Relancer le" value={a.next} onChange={e=>set({...a,next:e.target.value})}/>}
 <label>Notes sans coordonnées personnelles<textarea maxLength={1500} value={a.note} onChange={e=>set({...a,note:e.target.value})}/></label><Button>Enregistrer</Button>
 {item&&<button type="button" className="danger" onClick={()=>ask?store(true):sure(true)}>{ask?'Confirmer la suppression':'Supprimer'}</button>}</form>
}
function Results(){
 const {s,d,open,nav}=ui(),st=stats(s,d),p=s.p,[offset,set]=useState(0)
 const week=Array.from({length:7},(_,i)=>add(weekstart(d),i+offset*7)),vals=week.map(k=>s.log[k]?.done?.length||0)
 const counted=week.filter(k=>k>=p.start&&k<=d),sum=counted.reduce((a,k)=>a+tasks(s,k).length,0),n=vals.reduce((a,b)=>a+b,0)
 const badges=[['Premier pas',st.total>=1],['7 jours actifs',st.active>=7],['20 missions',st.total>=20],['1000 XP',st.xp>=1000]]
 const notes=Object.entries<any>(s.log).filter(([,e])=>e.note||e.record).sort(([a],[b])=>b.localeCompare(a))
 const prev=week.reduce((a,k)=>a+(s.log[add(k,-7)]?.done?.length||0),0)
 const share=async()=>{
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350
  const c=canvas.getContext('2d'),im=new Image();im.src='/hero.webp';await im.decode()
  c.drawImage(im,-800,0,2400,1350);const g=c.createLinearGradient(0,0,0,1350);g.addColorStop(0,'#0006');g.addColorStop(1,'#000e');c.fillStyle=g;c.fillRect(0,0,1080,1350)
  c.fillStyle='#ff7225';c.font='italic 800 78px "Barlow Condensed"';c.fillText('COMEBACK',74,150)
  c.fillStyle='white';c.font='142px Anton';c.fillText(st.total+' MISSIONS',74,880,930);c.fillText(st.active+' JOURS ACTIFS',74,1060,930)
  c.fillStyle='#ff7225';c.font='bold 54px Manrope';c.fillText(st.xp+' XP     /     NIVEAU '+st.level,80,1210)
  canvas.toBlob(async blob=>{const f=new File([blob],'COMEBACK.png',{type:'image/png'})
   try{if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});else saveFile(blob,f.name)}catch(e){if(e.name!=='AbortError')saveFile(blob,f.name)}},'image/png')
 }
 return <main className="summaryPage"><div className="row top"><div><Label>Depuis le {nice(p.start,{day:'numeric',month:'long'})}</Label><h2>Mes <em>progrès</em></h2></div><IconBtn title="Partager ma carte de progression" onClick={share}><Share2/></IconBtn></div>
 <div className="grid2"><div className="stack"><div className="statLine">
 <Metric name="Missions" icon={Check} value={st.total}/><Metric name="Jours actifs" icon={CalendarCheck2} value={st.active}/><Metric name="Jours de série" icon={Flame} value={st.streak}/></div>
 <div className="box stack"><div className="row"><IconBtn title="Semaine précédente" onClick={()=>set(offset-1)}><ChevronLeft/></IconBtn><b>{offset===0?'Cette semaine':nice(week[0])}</b><IconBtn title="Semaine suivante" disabled={!offset} onClick={()=>set(offset+1)}><ChevronRight/></IconBtn></div>
 <div className="bars">{week.map((k,i)=><button key={k} onClick={()=>nav('Planning',k)}><b>{vals[i]}</b><span style={{height:Math.max(3,110*vals[i]/Math.max(1,...vals))}}/><small>{days[i]}</small></button>)}</div>
 <h4>{n} / {sum} mission{sum===1?'':'s'} réalisée{sum===1?'':'s'}</h4><p>{prev?'La semaine précédente, tu avais validé '+prev+' mission'+(prev!==1?'s':'')+'. ':''}{sum===0?'Aucune mission prévue sur cette période.':n===sum?'Tout est fait. Garde ce rythme s’il te convient.':n===0&&offset===0?'Valide ta première mission dans Aujourd’hui pour la voir apparaître ici.':n<sum/2?'Si tu manques de temps, la version courte est dans Outils du jour.':'Continue à ton rythme. Pense aussi à tes pauses.'}</p>
 <button className="link" onClick={()=>open('wizard')}>Ajuster mon objectif <ArrowRight size={17}/></button></div>
 <details className="box fold"><summary>Journal et performances <Plus size={18}/></summary><div className="stack">{!notes.length&&<p>Tu retrouveras ici tes notes et les résultats de tes séances.</p>}{notes.map(([k,a])=><button key={k} className="line textleft" onClick={()=>open('journal',k)}><div><b>{nice(k)}</b><small>{[a.record,a.note].filter(Boolean).join(' · ')}</small></div><PenLine size={17}/></button>)}</div></details>
 </div><div className="stack"><button className="line reliefOpen" onClick={()=>open('mountain')}><Mountain size={19}/>Voir ma montagne en 3D<ChevronRight size={18}/></button>
 <details className="box fold"><summary>Mes statistiques <Plus size={18}/></summary><div className="stack"><div className="row"><span>Niveau {st.level}</span><b>{st.xp} XP</b></div><Progress v={st.xp%150/1.5}/><div className="row"><span>Missions terminées</span><b>{st.total}</b></div><div className="row"><span>Journées terminées</span><b>{st.finished}</b></div>
 {[[st.sport,'Séances'],[st.business,'Missions business'],[Math.floor((s.focus+Object.values<any>(s.log).reduce((a,v)=>a+(v.time||0),0))/60),'Minutes chronométrées'],[st.streak,'Jours de série']].map(([n,k])=><div className="row" key={k}><span>{k}</span><b>{n}</b></div>)}</div></details>
 <details className="box fold"><summary>Mes badges <Plus size={18}/></summary><div className="stack">{badges.map(([k,v])=><div className={'row '+(v?'accent':'muted')} key={String(k)}><Award/><b className="grow">{k}</b>{v?<Check size={18}/>:<LockKeyhole size={15}/>}</div>)}</div></details>
 {p.why&&<blockquote>« {p.why} »</blockquote>}<button className="box row textleft" onClick={()=>open('letter')}><Mail color="var(--a)"/><div className="grow"><b>Lettre à moi-même</b><small>{!s.letter?'Écris au futur toi':s.unlock<=d?'Ta lettre est ouverte':'À ouvrir le '+nice(s.unlock)}</small></div><ChevronRight/></button>
 </div></div></main>
}
export function Letter(){
 const {s,save,d,close}=ui(),[txt,set]=useState(''),[days,setDays]=useState(30)
 return <div className="stack"><Label>Pour plus tard</Label><h2>Lettre à moi-même</h2>{s.letter?s.unlock<=d?<p className="pre">{s.letter}</p>:<p>Ta lettre t’attend. Tu pourras la relire le {nice(s.unlock)}.</p>:<><label>Que veux-tu te rappeler ?<textarea rows={7} maxLength={1900} value={txt} onChange={e=>set(e.target.value)}/></label>
 <Choices items={['Dans 7 jours','Dans 30 jours','Dans 90 jours']} value={[7,30,90].indexOf(days)} change={i=>setDays([7,30,90][i])}/>
 <Button disabled={!txt.trim()} onClick={async()=>{await save({...s,letter:txt,unlock:add(d,days)});close()}}>Fermer ma lettre</Button></>}</div>
}
