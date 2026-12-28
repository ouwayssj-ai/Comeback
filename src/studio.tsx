import {tr,missionTitle,instruction} from './locale.js'
import React,{useState} from 'react'
import {ArrowRight,Plus,ChevronRight,Copy,Check,Save,MessagesSquare,PenLine,Calculator,BriefcaseBusiness,Target,Download} from 'lucide-react'
import {Button,ui,Label,Progress,Field,Choices,money,saveFile} from './ui'
import {add,nice,stats,tasks} from './plan'
import {draftOffer,stagesClient,dueNow,lineFor,projections,followup,guide} from './business'
function CopyText({value}:any){
 const {notify}=ui()
 return <button type="button" className="link" disabled={!value.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(value);notify(tr('Texte copié'))}catch{saveFile(new Blob([value],{type:'text/plain;charset=utf-8'}),'COMEBACK-texte.txt')}}}><Copy size={16}/>{tr("Copier")}</button>
}
export function BusinessSession({data}:any){
 const {s,d,close,entry,open,notify}=ui(),{task,date}=data,log=s.log[date]||{}
 const due=dueNow(s.deals,date)[0],o=s.studio||draftOffer(s.p)
 const [title,tip,sample]=guide(s.p,task,o,due)
 const [work,write]=useState(log.work||''),[busy,wait]=useState(false)
 const done=log.done?.includes('business')
 const hint=instruction(task)
 async function store(finish){
  if(busy)return
  wait(true)
  try{
   await entry(date,{work:work.trim(),...(finish?{done:[...new Set([...(log.done||[]),'business'])]}:{})})
   close();if(done||!finish)notify(finish?tr('Travail mis à jour'):tr('Brouillon enregistré'))
  }finally{wait(false)}
 }
 return <div className="stack bizSession"><Label>Business · {task.minutes} min</Label><h2>{missionTitle(task)}</h2><p>{hint}</p>
 {date<=d?<><label>{tr(title)}<textarea value={work} rows={5} maxLength={1800} placeholder={tr("Écris ici…")} onChange={ev=>write(ev.target.value)}/></label>
 <details className="bizHelp">
 <summary>{tr("Besoin d’aide ?")} <Plus size={16}/></summary><p>{tr(tip)}</p>
 {!work.trim()&&<button className="link" onClick={()=>write(sample)}><PenLine size={16}/>{tr("Utiliser le modèle")}</button>}
 </details>
 {work.trim()&&<CopyText value={work}/>}
 {/offre|promesse|proposition|prix|coût|comptes/i.test(task.title)&&<button className="link" onClick={()=>open('offer',/prix|coût|comptes/i.test(task.title)?1:0)}><Calculator size={16}/>{tr("Voir mon offre et mon tarif")}</button>}
 {due&&<button className="line" onClick={()=>open('deal',due)}>{tr("Dossier ·")} {due.name}<ChevronRight/></button>}
 <small>{!work.trim()?tr('Écris une réponse pour valider la mission.'):tr('Utilise des alias. Aucun message ne sera envoyé.')}</small>
 <Button icon={false} disabled={busy||!work.trim()} onClick={()=>store(true)}><Check size={18}/>{done?tr('Enregistrer'):tr('Valider la mission')}</Button>
 {!done&&work.trim()&&<button className="link" disabled={busy} onClick={()=>store(false)}><Save size={16}/>{tr("Enregistrer le brouillon et quitter")}</button>}
 </>:<small>{tr("Tu pourras travailler sur cette mission le jour prévu.")}</small>}</div>
}
export function Message({deal}:any){
 const {s,d,save,close,notify}=ui(),o=s.studio||draftOffer(s.p)
 const [text,set]=useState(deal.draft||followup(o,deal,s.p.project)),[date,select]=useState(deal.next&&deal.next>d?deal.next:add(d,3))
 return <form className="stack" onSubmit={async ev=>{ev.preventDefault();await save({...s,deals:s.deals.map(a=>a.id===deal.id?{...a,draft:text,next:date}:a)});close();notify(tr('Suivi enregistré'))}}>
 <Label>{deal.name}</Label><h2>{tr("Ta relance")}</h2><p>{tr("Adapte ce message à votre échange. Envoie-le toi-même si la personne souhaite être recontactée.")}</p>
 <label>Message<textarea rows={6} maxLength={1500} value={text} onChange={e=>set(e.target.value)}/></label>
 <div className="row"><CopyText value={text}/><button type="button" className="link" onClick={()=>set(followup(o,deal,s.p.project))}>{tr("Reprendre le modèle")}</button></div>
 <Field label={tr("Prochaine relance")} type="date" min={d} value={date} onChange={e=>select(e.target.value)}/>
 <Button>{tr("Enregistrer le suivi")}</Button></form>
}
export function Offer({page}:any){
 const {s,save,close,notify,d}=ui(),p=s.p
 const [o,set]=useState(()=>s.studio||draftOffer(p)),[step,select]=useState(page||0)
 const edit=(k,v)=>set({...o,[k]:v})
 const input=(k,label,ph,n)=><Field label={label} value={o[k]} placeholder={ph} maxLength={n} onChange={e=>edit(k,e.target.value)}/>
 const amount=(k,label)=><Field label={label} type="number" inputMode="decimal" min="0" max={k==='hours'?100000:1e7} step="0.01" value={o[k]||''} placeholder="0" onChange={e=>edit(k,+e.target.value)}/>
 const r=projections(o,p.target,stats(s,d).income)
 return <form className="stack offerForm" onSubmit={async ev=>{ev.preventDefault();await save({...s,studio:o});close();notify(tr('Offre enregistrée'))}}>
 <Label>{p.project}</Label><h2>{step?tr('Ton tarif'):tr('Ton offre')}</h2>
 <Choices items={[tr('Proposition'),tr('Prix et marge')]} value={step} change={select}/>
 {step===0?<>{input('offer',tr('Que proposes-tu ?'),tr('3 vidéos verticales montées'),140)}{input('client',tr('Pour qui ?'),tr('les créateurs indépendants'),85)}{input('benefit',tr('Dans quel but ?'),tr('publier chaque semaine'),140)}{input('delay',tr('Délai de livraison'),tr('Sous 5 jours'),55)}
 <div className="paper"><div>{lineFor(o)}</div><CopyText value={lineFor(o)}/></div></>:
 <>{amount('price',tr('Prix de vente (€)'))}<div className="split">{amount('cost',tr('Coûts directs (€)'))}{amount('hours',tr('Temps (h)'))}</div>
 <div className="paper stack" aria-live="polite"><div><small>{tr("Marge par vente avant charges et impôts")}</small><h3>{money(r.margin)}</h3></div>
 {r.hourly!=null&&<b>{money(r.hourly)} {tr("par heure")}</b>}
 {r.margin<0&&<p>{tr("Les coûts dépassent ton prix de vente.")}</p>}<p>{r.remaining<=0?tr('Objectif de chiffre d’affaires atteint.'):r.sales?tr('Encore ')+r.sales+tr(' vente')+(r.sales>1?'s':'')+tr(' à ce prix pour atteindre ')+money(p.target)+tr(' de chiffre d’affaires.'):tr('Indique un prix pour calculer les ventes nécessaires.')}</p></div></>}
 <Button>{tr("Enregistrer mon offre")}</Button></form>
}
export function Business(){
 const {s,d,open}=ui(),p=s.p,[tab,show]=useState(0),[filter,set]=useState(-1)
 const deals=s.deals.filter(a=>filter===-1||a.stage===filter)
 const due=dueNow(s.deals,d),income=stats(s,d).income
 const o=s.studio||draftOffer(p),r=projections(o,p.target,income)
 const t=tasks(s,d).find(a=>a.id==='business'),done=s.log[d]?.done?.includes('business')
 const work=Object.keys(s.log).filter(k=>s.log[k].work).sort().reverse()
 const tool=(name,note,Icon,action)=><button className="toolRow textleft" onClick={action}><span><Icon size={20}/></span><div className="grow"><b>{name}</b><small>{note}</small></div><ChevronRight size={18}/></button>
 return <main className="studio focusWidth stack">
 <div className="top"><Label>{tr(p.sector)}</Label><h2>{p.project}</h2></div>
 <Choices items={[tr('Mes outils'),tr('Clients')+(due.length?' ('+due.length+')':''),tr('Revenus')]} value={tab} change={show}/>
 <div className="stack tabBody" key={tab}>
 {tab===0&&<>
 {t&&<section className="box actionCard stack"><Label>{done?tr('Mission terminée'):tr('Ta mission · ')+t.minutes+' min'}</Label><h3>{missionTitle(t)}</h3>
 {!done&&<p>{instruction(t)}</p>}<Button style={done?'secondary':''} onClick={()=>open('session',{task:t,date:d})}>{done?tr('Revoir mon travail'):s.log[d]?.work?tr('Reprendre mon brouillon'):tr('Commencer la mission')}</Button></section>}
 <div className="box toolbox"><h4>{tr("Offre et prix")}</h4>
 {tool(tr('Construire mon offre'),s.studio?.offer?lineFor(o):tr('Que vends-tu, à qui et dans quel délai ?'),PenLine,()=>open('offer',0))}
 {tool(tr('Calculer mon tarif'),o.price?tr('Marge par vente · ')+money(r.margin):tr('Prix, coûts et ventes nécessaires'),Calculator,()=>open('offer',1))}
 {tool(due.length?tr('Relancer ')+due[0].name:tr('Préparer une relance'),due.length?tr('Message à personnaliser'):tr('Choisis un client dans l’onglet Clients'),MessagesSquare,()=>{if(due.length)open('message',due[0]);else{set(-1);show(1)}})}
 </div>
 {work.length>0&&<div className="box toolbox"><h4>{tr("Mes travaux")}</h4>{work.map(k=><details key={k}><summary>{nice(k)} · {s.log[k].done?.includes('business')?tr('Validé'):tr('Brouillon')}<Plus size={15}/></summary><p className="pre">{s.log[k].work}</p><CopyText value={s.log[k].work}/></details>)}</div>}
 </>}
 {tab===1&&<><Button icon={false} onClick={()=>open('deal')}><Plus size={17}/>{tr("Ajouter un client")}</Button>
 {due.length>0&&<div className="box toolbox"><h4>{tr("Relances à faire")}</h4>{due.map(a=><React.Fragment key={a.id}>{tool(a.name,nice(a.next),MessagesSquare,()=>open('message',a))}</React.Fragment>)}</div>}
 <div className="box stack"><label>{tr("Mes clients")}<select value={filter} onChange={e=>set(+e.target.value)}><option value="-1">{tr("Tous")}</option>{stagesClient.map((v,i)=><option value={i} key={v}>{tr(v)}</option>)}</select></label>
 {!deals.length&&<p>{s.deals.length?tr('Aucun dossier à ce stade.'):tr('Utilise un pseudo pour chaque client. Choisis une date pour retrouver tes relances ici.')}</p>}
 {deals.map(a=><div key={a.id} className="dealRow group">
 <button className="row textleft" onClick={()=>open('deal',a)}><div className="grow"><b>{a.name}</b><small>{tr(stagesClient[a.stage])} {a.stage<3&&a.next?' · '+nice(a.next):''}</small></div>{money(a.amount)}<ChevronRight size={17}/></button>
 {a.stage<3&&<button className="link" onClick={()=>open('message',a)}><MessagesSquare size={15}/>{a.draft?tr('Revoir le message'):tr('Préparer le message')}</button>}</div>)}</div></>}
 {tab===2&&<><div className="box stack"><Label>{tr("Chiffre d’affaires encaissé")}</Label><h3>{money(income)}</h3><Progress v={100*income/p.target}/><b>{tr("Objectif ·")} {money(p.target)}</b><p>{!r.remaining?tr('Objectif atteint.'):money(r.remaining)+tr(' à encaisser.')} {!!r.sales&&tr('À ton tarif actuel, cela représente ')+r.sales+tr(' vente')+(r.sales>1?'s.':'.')}</p><button className="link" onClick={()=>open('offer',1)}>{tr("Simuler un prix")} <ArrowRight size={16}/></button></div>
 <div className="box toolbox"><h4>{tr("Suivi des ventes")}</h4>{stagesClient.map((name,i)=>{const a=s.deals.filter(x=>x.stage===i);return <button key={i} className="toolRow" onClick={()=>{set(i);show(1)}}><b className="grow textleft">{tr(name)} · {a.length}</b>{money(a.reduce((v,x)=>v+x.amount,0))}<ChevronRight size={15}/></button>})}</div></>}
 </div></main>
}
