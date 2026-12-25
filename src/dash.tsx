import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowLeft,Check,Plus,ChevronRight,ChevronLeft,BookOpen,CalendarDays,Bell,BriefcaseBusiness,Dumbbell,Flame,Mountain,Timer,TrendingUp,UserRound,ChartNoAxesCombined,House,Flag,Target,CalendarCheck2,Play,Pause,SkipForward,RefreshCcw,PenLine,Download,Share2,Award,Clock3,Zap,ArrowUpRight,Trash2,Sun,Mail,LockKeyhole,Settings2,Sparkles} from 'lucide-react'
import {day,nice,add,diff,weekstart,wd,days,plan,tasks,complete,quote,modes,stats} from './plan'
import {Button,IconBtn,Logo,ui,Label,Progress,Footer,Field,Choices,money,saveFile} from './ui'
import {Expedition,Traverse} from './ascent'
import {Settings} from './settings'
const blank={done:[],custom:[]}
function Badge({children}:any){return <span className="badge">{children}</span>}
function Metric({name,value,icon:Icon}:any){return <div className="metric"><Icon size={18}/><strong>{value}</strong><small>{name}</small></div>}
export function Dash(){
 const {s,d,open,tab,nav,app}=ui(),p=s.p
 const tabs=[['Aujourd’hui',House],['Planning',CalendarDays],...(p.mode==='sport'?[]:[['Business',BriefcaseBusiness]]),['Progrès',ChartNoAxesCombined],['Profil',UserRound]]
 return <div className="dash"><header className="wrap"><Logo/><nav>{tabs.map(([t,Icon]:any)=><button key={t} aria-current={tab===t?'page':undefined} onClick={()=>nav(t)}><Icon size={18}/>{t}</button>)}</nav>
 <div className="actions"><IconBtn title="Mes notifications" onClick={()=>open('reminders')}><Bell size={20}/></IconBtn><button className="avatar" aria-label="Mon profil" onClick={()=>nav('Profil')}>{p.name.charAt(0).toUpperCase()}</button></div></header>
 <div className="wrap inner" key={tab}>{tab==='Aujourd’hui'?<Today/>:tab==='Planning'?<Calendar/>:tab==='Business'&&p.mode!=='sport'?<Business/>:tab==='Progrès'?<Results/>:<Settings/>}<Footer/></div></div>
}
function Today(){
 const {open,s,d,nav}=ui(),p=s.p,st=stats(s,d)
 const list=tasks(s,d),todo=list.filter(t=>!s.log[d]?.done?.includes(t.id))
 return <><div className="row top todayTop"><div><Label>{nice(d)}</Label><h2>À toi, <em>{p.name}.</em></h2></div>
 <Badge><Flame size={18}/>{st.streak} jour{st.streak>1?'s':''} de série</Badge></div>
 <div className="homeGrid">
 <div className="ascentHome"><Expedition s={s} d={d}/></div>
 <section className="box todayList"><div className="row"><h4>Mes missions</h4><IconBtn title="Ajouter une mission" onClick={()=>open('custom',d)}><Plus/></IconBtn></div>
 <TaskList date={d}/>
 {!!todo.length&&<Button style="mainMission" icon={false} onClick={()=>open('session',{task:todo[0],date:d})}><Play size={16} fill="currentColor"/>{todo.length===list.length?'Démarrer':'Continuer'} · {todo[0].minutes} min</Button>}</section>
 <div className="homeExtras stack">
 <button className="box row textleft levelRow" onClick={()=>nav('Progrès')}><Award color="var(--a)"/><div className="grow"><div className="row"><b>Niveau {st.level}</b><small>{st.xp} XP</small></div><Progress v={st.xp%150/1.5}/></div><ChevronRight size={17}/></button>
 <div className="box inspiration"><Label>Pensée du jour</Label><blockquote>« {quote(d)} »</blockquote>{p.why&&<details><summary>Mon engagement <Plus/></summary><p>{p.why}</p></details>}</div>
 </div>
 <div className="shortcutRow"><button className="box" onClick={()=>open('journal',d)}><BookOpen size={20}/>Mon journal</button>
 <button className="box" onClick={()=>open('session',{task:{title:'Session libre',body:'Garde un seul objectif en tête et coupe tes distractions.',id:'focus',minutes:25},date:d})}><Timer size={20}/>Concentration</button></div>
 </div></>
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
 <><div className="row"><small>{n} / {ls.length} terminées</small>{!future&&!n&&ls.some(t=>['sport','business'].includes(t.id))&&<button className="link" onClick={reduce}>{e.short?'Plan complet':'Peu de temps ?'}</button>}</div>
 <div>{ls.map(t=><div key={t.id} className={'task '+(done.includes(t.id)?'done':'')}>
 <button aria-pressed={done.includes(t.id)} disabled={future||!!saving} aria-busy={saving===t.id} aria-label={'Valider '+t.title} className="tick" onClick={()=>toggle(t)}>{done.includes(t.id)&&<Check size={19}/>}</button>
 <button className="grow textleft" onClick={()=>open('session',{task:t,date})}><strong>{t.title}</strong><small>{modes[t.id]||'Perso'} · {t.minutes} min · +20 XP</small></button>
 {t.id!=='business'&&t.id!=='sport'&&<IconBtn title="Modifier la mission" onClick={()=>open('custom',{date,t})}><PenLine size={17}/></IconBtn>}
 <IconBtn title={'Ouvrir '+t.title} onClick={()=>open('session',{task:t,date})}>{done.includes(t.id)||future?<ChevronRight size={20}/>:<Play size={18}/>}</IconBtn></div>)}</div>
 {n===ls.length&&!future&&<div className="hint"><Check size={20}/> Tout est fait. Bien joué, {s.p.name} !</div>}
 {future&&<small>Les missions pourront évoluer avec tes résultats. Tu pourras les valider le jour prévu.</small>}</>}
 </div>
}
export function Session({data}:any){
 const {entry,s,d,close,notify,save}=ui(),{task:t,date}=data,ex=t.list,focus=t.id==='focus',readonly=date>d
 const [index,idx]=useState(0),[effort,rate]=useState(1),[minutes,set]=useState(t.minutes),[left,tick]=useState(ex?ex[0][2]:minutes*60),[end,until]=useState(0),[elapsed,time]=useState(0),[record,note]=useState(s.log[date]?.record||'')
 const prev=useRef(0),locking=useRef(false),[saving,setSaving]=useState(false),e=s.log[date]||blank
 const finished=ex?index>=ex.length:left<=0
 function skip(){until(0);idx(index+1);tick(ex?.[index+1]?.[2]||0)}
 useEffect(()=>{
  if(!end)return
  prev.current=left
  const run=()=>{const v=Math.max(0,Math.ceil((end-Date.now())/1000));time(x=>x+Math.max(0,prev.current-v));prev.current=v;tick(v);if(v<=0){until(0);if(ex){skip();if(ex[index+1])until(Date.now()+ex[index+1][2]*1000)}}}
  const i=setInterval(run,250);return()=>clearInterval(i)
 },[end])
 const finish=async()=>{
  if(locking.current)return;locking.current=true;setSaving(true)
  try{
  if(focus){await save({...s,focus:s.focus+elapsed})}
  else {await entry(date,{done:[...new Set([...(e.done||[]),t.id])],time:(e.time||0)+elapsed,...(ex?{effort,record}:{})})}
  close();if(focus||e.done?.includes(t.id))notify(focus?'Temps enregistré':'Mission mise à jour')
  }catch{}finally{locking.current=false;setSaving(false)}
 }
 return <div className="stack session"><Label>{focus?'Concentration':modes[t.id]||'Mission personnelle'}</Label><h2>{t.title}</h2><p className="pre">{t.body}</p>
 {ex&&<><small>Les étapes s’enchaînent automatiquement. Arrête-toi en cas de douleur. Prolonge les pauses si nécessaire. Les durées sont indicatives.</small><details><summary>Déroulé de la séance <ChevronDownIcon/></summary><ol>{ex.map(([a,b,c],i)=><li key={i}>{a} · {c} s</li>)}</ol></details></>}
 {focus&&!end&&!elapsed&&<Choices items={['5 min','15 min','25 min','45 min','60 min']} value={[5,15,25,45,60].indexOf(minutes)} change={i=>{set([5,15,25,45,60][i]);tick([5,15,25,45,60][i]*60)}}/>}
 {!readonly&&<>{!finished?<div className="timer">
 {ex&&<><small>Étape {index+1} / {ex.length}</small><h4>{ex[index][0]}</h4><p>{ex[index][1]}</p></>}
 <h3>{String(Math.floor(left/60)).padStart(2,'0')}:{String(left%60).padStart(2,'0')}</h3>
 <div className="row"><IconBtn title="Réinitialiser le minuteur" onClick={()=>{until(0);tick(ex?ex[index][2]:minutes*60)}}><RefreshCcw size={19}/></IconBtn>
 <Button onClick={()=>until(end?0:Date.now()+left*1000)} icon={false}>{end?<Pause/>:<Play/>}{end?'Pause':elapsed?'Reprendre':'Démarrer'}</Button>
 {ex&&<IconBtn title="Étape suivante" onClick={skip}><SkipForward size={21}/></IconBtn>}</div></div>:<div className="hint">Temps écoulé. Prends un moment pour souffler.</div>}
 {ex&&<><b>Comment était la séance ?</b><Choices value={effort} items={['Facile','Adaptée','Trop dure']} change={rate}/><Field label="Ma performance (facultatif)" placeholder="Ex. 10 répétitions sans pause" maxLength={150} value={record} onChange={e=>note(e.target.value)}/></>}
 <Button style="secondary" disabled={saving||focus&&!elapsed} onClick={finish} icon={false}><Check/>{saving?'Enregistrement…':focus?'Enregistrer ce temps':e.done?.includes(t.id)?'Enregistrer':'Valider la mission'}</Button></>}</div>
}
function ChevronDownIcon(){return <Plus size={17}/>}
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
 return <><div className="row top"><div><Label>Mon planning</Label><h2>Une semaine <em>à la fois.</em></h2></div><button className="link" onClick={()=>pick(d)}>Aujourd’hui</button></div>
 <div className="grid2"><div className="box stack">
 <div className="row"><IconBtn title="Semaine précédente" onClick={()=>pick(add(date,-7))}><ChevronLeft/></IconBtn><b>{nice(weekstart(date),{day:'numeric',month:'short'})} — {nice(add(weekstart(date),6),{day:'numeric',month:'short',year:'numeric'})}</b><IconBtn title="Semaine suivante" onClick={()=>pick(add(date,7))}><ChevronRight/></IconBtn></div>
 {days.map((k,i)=>{let a=add(weekstart(date),i),n=tasks(s,a).length;return <button key={k} className={'line '+(a===date?'selected':'')} onClick={()=>pick(a)}><b>{k} {a.slice(-2)}</b><span>{a<p.start?'Avant le départ':complete(s,a)?'Terminé':n?n+' mission'+(n>1?'s':''):'Repos'}</span><ChevronRight size={18}/></button>})}</div>
 <div className="stack"><div className="box stack"><div className="row"><h4>{nice(date)}</h4>{date>=p.start&&<IconBtn title="Ajouter une mission" onClick={()=>open('custom',date)}><Plus/></IconBtn>}</div><TaskList date={date}/>
 {date<=d&&date>=p.start&&<><p>{s.log[date]?.note}</p><button className="link" onClick={()=>open('journal',date)}><BookOpen size={18}/> Journal du jour</button></>}</div><Button style="secondary" onClick={()=>open('wizard')}>Modifier mon rythme</Button></div></div></>
}
const pipeline=['Prospect','En discussion','Devis envoyé','Encaissé','Sans suite']
function Business(){
 const {s,d,open}=ui(),p=s.p,st=stats(s,d),[filter,set]=useState('Tous')
 const deals=s.deals.filter(a=>filter==='Tous'||a.stage===pipeline.indexOf(filter))
 const due=s.deals.filter(a=>a.next&&a.next<=d&&a.stage<3)
 return <><div className="row top"><div><Label>Mon business</Label><h2>{p.project}</h2></div><Button onClick={()=>open('deal')} icon={false}><Plus/> Dossier</Button></div>
 <div className="grid2 reverse"><div className="stack"><div className="box stack"><Label>Chiffre d’affaires</Label><h3>{money(st.income)}</h3><Progress v={100*st.income/p.target}/><small>Objectif de {money(p.target)} · {Math.round(100*st.income/p.target)} %</small><p>En discussion ou proposé<br/><b>{money(s.deals.filter(a=>[1,2].includes(a.stage)).reduce((x,a)=>x+a.amount,0))}</b></p></div>
 <div className="box stack"><h4>Relances du jour</h4>{!due.length?<p>Aucune relance en attente.</p>:due.map(a=><button key={a.id} onClick={()=>open('deal',a)} className="line">{a.name}<ChevronRight/></button>)}</div></div>
 <div className="box stack"><div className="row"><h4>Mes dossiers</h4><select aria-label="Filtrer" value={filter} onChange={e=>set(e.target.value)}>{['Tous',...pipeline].map(k=><option key={k}>{k}</option>)}</select></div>
 {!deals.length?<div className="rest"><BriefcaseBusiness/><h4>{s.deals.length?'Aucun dossier ici':'Ton premier contact'}</h4><p>Garde une trace de tes échanges, du premier message à l’encaissement.</p><button className="link" onClick={()=>open('deal')}>Ajouter un dossier <Plus size={18}/></button></div>:deals.map(a=><button key={a.id} className="line textleft" onClick={()=>open('deal',a)}><div className="grow"><b>{a.name}</b><small>{pipeline[a.stage]} {a.next&&a.stage<3?' · '+nice(a.next):''}</small></div><b>{money(a.amount)}</b><ChevronRight size={18}/></button>)}</div></div></>
}
export function Deal({item}:any){
 const {s,close,save}=ui(),[a,set]=useState(item||{id:crypto.randomUUID(),name:'',amount:0,stage:0,next:'',note:''}),[ask,sure]=useState(false)
 const store=async(remove=false)=>{const deals=s.deals.filter(x=>x.id!==a.id);if(!remove)deals.unshift(a);await save({...s,deals});close()}
 return <form className="stack" onSubmit={ev=>{ev.preventDefault();store()}}><Label>Business</Label><h2>{item?'Mon dossier':'Nouveau dossier'}</h2><Field label="Alias du projet ou du client" required maxLength={70} value={a.name} onChange={e=>set({...a,name:e.target.value})}/>
 <Choices items={pipeline} value={a.stage} change={i=>set({...a,stage:i})}/><Field label="Montant en euros" type="number" min={0} step=".01" max={100000000} value={a.amount||''} onChange={e=>set({...a,amount:+e.target.value})} placeholder="0"/>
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
 return <><div className="row top"><div><Label>Depuis le {nice(p.start,{day:'numeric',month:'long'})}</Label><h2>Mon <em>ascension.</em></h2></div><IconBtn title="Partager ma carte de progression" onClick={share}><Share2/></IconBtn></div>
 <div className="grid2"><div className="stack"><Traverse s={s} d={d}/>
 <div className="box stack"><div className="row"><IconBtn title="Semaine précédente" onClick={()=>set(offset-1)}><ChevronLeft/></IconBtn><b>{offset===0?'Cette semaine':nice(week[0])}</b><IconBtn title="Semaine suivante" disabled={!offset} onClick={()=>set(offset+1)}><ChevronRight/></IconBtn></div>
 <div className="bars">{week.map((k,i)=><button key={k} onClick={()=>nav('Planning',k)}><b>{vals[i]}</b><span style={{height:Math.max(3,110*vals[i]/Math.max(1,...vals))}}/><small>{days[i]}</small></button>)}</div>
 <h4>{n} / {sum} missions réalisées</h4><p>{prev?'La semaine précédente, tu avais validé '+prev+' mission'+(prev!==1?'s':'')+'. ':''}{sum===0?'Aucune mission prévue sur cette période.':n===sum?'Tout est fait. Garde ce rythme s’il te convient.':n<sum/2?'Un rythme plus léger pourrait t’aider. Essaie la version courte.':'Continue à ton rythme. Pense aussi à tes pauses.'}</p>
 <button className="link" onClick={()=>open('wizard')}>Ajuster mon objectif <ArrowRight size={17}/></button></div>
 <div className="box stack"><h4>Journal et performances</h4>{!notes.length&&<p>Tu retrouveras ici tes notes et les résultats de tes séances.</p>}{notes.map(([k,a])=><button key={k} className="line textleft" onClick={()=>open('journal',k)}><div><b>{nice(k)}</b><small>{[a.record,a.note].filter(Boolean).join(' · ')}</small></div><PenLine size={17}/></button>)}</div>
 </div><div className="stack"><div className="box stack"><h4>Mes repères</h4><div className="row"><span>Niveau {st.level}</span><b>{st.xp} XP</b></div><Progress v={st.xp%150/1.5}/><div className="row"><span>Missions terminées</span><b>{st.total}</b></div><div className="row"><span>Journées terminées</span><b>{st.finished}</b></div>
 {[[st.sport,'Séances'],[st.business,'Missions business'],[Math.floor((s.focus+Object.values<any>(s.log).reduce((a,v)=>a+(v.time||0),0))/60),'Minutes chronométrées'],[st.streak,'Jours de série']].map(([n,k])=><div className="row" key={k}><span>{k}</span><b>{n}</b></div>)}</div>
 <div className="box stack"><h4>Mes badges</h4>{badges.map(([k,v])=><div className={'row '+(v?'accent':'muted')} key={String(k)}><Award/><b className="grow">{k}</b>{v?<Check size={18}/>:<LockKeyhole size={15}/>}</div>)}</div>
 <button className="box row textleft" onClick={()=>open('letter')}><Mail color="var(--a)"/><div className="grow"><b>Lettre à moi-même</b><small>{!s.letter?'Écris au futur toi':s.unlock<=d?'Ta lettre est ouverte':'À ouvrir le '+nice(s.unlock)}</small></div><ChevronRight/></button>
 <Button style="secondary" icon={false} onClick={share}><Share2 size={20}/> Partager ma progression</Button></div></div></>
}
export function Letter(){
 const {s,save,d,close}=ui(),[txt,set]=useState(''),[days,setDays]=useState(30)
 return <div className="stack"><Label>Pour plus tard</Label><h2>Lettre à moi-même</h2>{s.letter?s.unlock<=d?<p className="pre">{s.letter}</p>:<p>Ta lettre t’attend. Tu pourras la relire le {nice(s.unlock)}.</p>:<><label>Que veux-tu te rappeler ?<textarea rows={7} maxLength={1900} value={txt} onChange={e=>set(e.target.value)}/></label>
 <Choices items={['Dans 7 jours','Dans 30 jours','Dans 90 jours']} value={[7,30,90].indexOf(days)} change={i=>setDays([7,30,90][i])}/>
 <Button disabled={!txt.trim()} onClick={async()=>{await save({...s,letter:txt,unlock:add(d,days)});close()}}>Fermer ma lettre</Button></>}</div>
}
