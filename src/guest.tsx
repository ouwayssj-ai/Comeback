import React,{useState} from 'react'
import {Button,Label,Logo,ui,Footer,saveFile,Field} from './ui'
import {dailyStep,storageKey} from './discovery.js'
import {modes,day,add,wd} from './plan'
import {Settings2,Download,CalendarDays,Check,Plus} from 'lucide-react'

let memory:string|null=null
const volatile={
 getItem:(_k:string)=>memory,
 setItem:(_k:string,v:string)=>{memory=v},
 removeItem:(_k:string)=>{memory=null}
}
export function localStore(temporary=false){return temporary?volatile:window.localStorage}
export function GuestSettings({daily=false}){
 const {s,app,open,notify}=ui()
 const [confirm,ask]=useState(false)
 const exportData=()=>saveFile(new Blob([JSON.stringify({version:1,profile:app.profile.state},null,2)],{type:'application/json'}),'COMEBACK-progression.json')
 const clear=()=>{
  try{localStore(app.temporary).removeItem(storageKey);location.replace('/')}
  catch{notify('Le navigateur a refusé la suppression. Vérifie ses paramètres de stockage.')}
 }
 return <div className="stack focusWidth userProfile">
 {!daily&&<><div className="top"><Label>Mon profil</Label><h2>{s.p.name}</h2></div>
 <div className="box stack"><h4>{s.p.mode==='total'?'Sport + Business':modes[s.p.mode]}</h4><p>{s.p.days.length} jour{s.p.days.length>1?'s':''} par semaine · {s.p.minutes} min par jour</p>
 <Button style="secondary" onClick={()=>open('wizard')}><Settings2 size={18}/>Modifier mon parcours</Button>
 <button className="line" onClick={()=>open('reminders')}><CalendarDays size={20}/>Programmer un rappel</button>
 <button className="line" onClick={()=>open('install')}><Download size={20}/>Installer l’application</button>
 <small>Découverte jusqu’au {new Date(app.profile.trialUntil).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}. Ensuite, une mission gratuite par jour. Aucun paiement.</small></div></>}
 <details className="box fold" open={daily||app.temporary}><summary>{app.temporary?'Session temporaire':'Mes données sur cet appareil'} <Plus size={18}/></summary><div className="stack">
 <p>{app.temporary?'Stockage indisponible. Ta progression sera perdue si tu fermes ou recharges cet onglet.':'Tes missions et ton journal restent dans ce navigateur. Si tu effaces les données du site, tu perds ta progression.'}</p>

 <button className="link" onClick={exportData}>Exporter ma progression</button>
 {confirm?<><p>Effacer définitivement le parcours de ce navigateur, journal et résultats compris ?</p><div className="row"><button onClick={()=>ask(false)}>Annuler</button><button className="danger" onClick={clear}>Oui, tout effacer</button></div></>:<button className="danger" onClick={()=>ask(true)}>Effacer ma progression</button>}</div></details></div>
}

export function GuestDaily(){
 const {s,d,save}=ui(),[title,body]=dailyStep(s,d),done=s.log[d]?.free===true
 const [busy,loading]=useState(false)
 const submit=async()=>{if(done||busy)return;loading(true)
  try{await save({...s,log:{...s.log,[d]:{...s.log[d],free:true}}})}finally{loading(false)}}
 return <div className="wrap focusWidth stack"><header><Logo/></header><Label>Ta mission gratuite</Label>
 <h2>{s.p.name}, <em>on continue.</em></h2>
 <p>Tes 3 jours de découverte sont terminés. Tu gardes une mission gratuite chaque jour, sans abonnement.</p>
 <div className="box stack"><h3>{title}</h3><p>{body}</p>
 {done?<div className="hint" role="status"><Check/>Mission terminée. À demain !</div>:<Button disabled={busy} onClick={submit}>J’ai terminé</Button>}</div>
 <GuestSettings daily/><Footer/></div>
}

// A single floating local event, without exporting any project or journal data.
export function CalendarReminder(){
 const {s}=ui(),today=day(new Date(),Intl.DateTimeFormat().resolvedOptions().timeZone),[time,setTime]=useState('17:00')
 const next=(value:string)=>Array.from({length:8},(_,i)=>add(today,i)).find(date=>s.p.days.includes(wd(date))&&new Date(date+'T'+value).getTime()>Date.now())
 const date=next(time)
 function download(){
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
  const start=date.replaceAll('-','')+'T'+time.replace(':','')+'00'
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//COMEBACK//Mission//FR','BEGIN:VEVENT','UID:'+start+'@comebackappio.com','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT'+s.p.minutes+'M','SUMMARY:COMEBACK - Ma mission','URL:https://comebackappio.com/','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Ta mission COMEBACK','TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR','']
  saveFile(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}),'COMEBACK-rappel.ics')
 }
 return <div className="stack"><Label>Mon agenda</Label><h2>Mon prochain rappel</h2>
 <Field label="Heure du rappel" type="time" value={time} onChange={e=>setTime(e.target.value)}/>
 {date&&<p>{new Date(date+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})} · {time} · heure de cet appareil</p>}
 <Button disabled={!date} onClick={download}>Télécharger le rappel</Button>
 <small>Ouvre le fichier .ics dans ton agenda et confirme l’ajout. L’alerte dépend des réglages de ton agenda. Les notifications push ne sont pas activées en mode découverte.</small></div>
}
export function GuestInfo({name}:any){
 return <div className="stack"><Label>COMEBACK</Label><h2>{name}</h2>
 {name==='Confidentialité'?<><p>Ton pseudo, ton parcours, tes résultats et tes notes restent dans le stockage de ce navigateur. Ils ne sont pas synchronisés avec un compte. Sur un appareil partagé, d’autres personnes peuvent y avoir accès.</p>
 <p>Dans Profil, tu peux exporter ta progression ou l’effacer. La suppression des données du site la supprime aussi. Si tu utilises un autre navigateur ou installes l’application, le stockage peut être distinct.</p>
 <p>L’hébergement par Cloudflare implique le traitement des informations techniques de connexion, dont l’adresse IP. COMEBACK n’ajoute aucun traceur publicitaire. Un rappel exporté reste sous le contrôle de ton agenda.</p></>:<>
 <p>COMEBACK propose des missions de sport et de business. La découverte de trois jours commence quand tu enregistres ton parcours. Tu peux ensuite faire une mission gratuite chaque jour. Aucun achat ni abonnement automatique.</p>
 <p>Choisis des exercices adaptés à tes capacités. Arrête-toi en cas de douleur ou de malaise. Les activités proposées ne remplacent pas un accompagnement médical et ne garantissent aucun résultat financier.</p>
 <p>Utilise un pseudo et évite les informations sensibles ou les coordonnées d’autres personnes. Hébergement du site par Cloudflare, Inc.</p></>}</div>
}
