import {Seller} from './support'
import {SubscriptionLink} from './subscription'
import {Contact,HelpPage,supportActions} from './support'
import {tr,locale} from './locale.js'
import {Language} from './language'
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
  catch{notify(tr('Le navigateur a refusé la suppression. Vérifie ses paramètres de stockage.'))}
 }
 return <div className="stack focusWidth userProfile">
 {!daily&&<><div className="top"><Label>{tr("Mon profil")}</Label><h2>{s.p.name}</h2><Language/></div>
 <div className="box stack"><h4>{s.p.mode==='total'?'Sport + Business':modes[s.p.mode]}</h4><p>{s.p.days.length} {tr("jour")}{s.p.days.length>1?'s':''} {tr("par semaine ·")} {s.p.minutes} {tr("min par jour")}</p>
 <Button style="secondary" onClick={()=>open('wizard')}><Settings2 size={18}/>{tr("Modifier mon parcours")}</Button>
 <button className="line" onClick={()=>open('reminders')}><CalendarDays size={20}/>{tr("Programmer un rappel")}</button>
 <button className="line" onClick={()=>open('install')}><Download size={20}/>{tr("Installer l’application")}</button>
 <small>{tr("Découverte jusqu’au")} {new Date(app.profile.trialUntil).toLocaleString(locale(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}{tr(". Ensuite, l’accès complet nécessite un abonnement. Aucun débit automatique.")}</small>
 <SubscriptionLink/></div></>}
 {!daily&&<div className="box stack"><button className="line" onClick={()=>open('legal','Support')}>{tr('Contacter le support')}</button><button className="line" onClick={()=>open('legal','Résilier votre contrat')}>{tr('Résilier votre contrat')}</button><button className="line" onClick={()=>open('legal','Renoncer au contrat ici')}>{tr('Renoncer au contrat ici')}</button></div>}
 <details className="box fold" open={daily||app.temporary}><summary>{app.temporary?tr('Session temporaire'):tr('Mes données sur cet appareil')} <Plus size={18}/></summary><div className="stack">
 <p>{app.temporary?tr('Stockage indisponible. Ta progression sera perdue si tu fermes ou recharges cet onglet.'):tr('Tes missions et ton journal restent dans ce navigateur. Si tu effaces les données du site, tu perds ta progression.')}</p>

 <button className="link" onClick={exportData}>{tr("Exporter ma progression")}</button>
 {confirm?<><p>{tr("Effacer définitivement le parcours de ce navigateur, journal et résultats compris ?")}</p><div className="row"><button onClick={()=>ask(false)}>{tr("Annuler")}</button><button className="danger" onClick={clear}>{tr("Oui, tout effacer")}</button></div></>:<button className="danger" onClick={()=>ask(true)}>{tr("Effacer ma progression")}</button>}</div></details></div>
}

export function GuestDaily(){
 const {s,d,save}=ui(),[title,body]=dailyStep(s,d),done=s.log[d]?.free===true
 const [busy,loading]=useState(false)
 const submit=async()=>{if(done||busy)return;loading(true)
  try{await save({...s,log:{...s.log,[d]:{...s.log[d],free:true}}})}finally{loading(false)}}
 return <div className="wrap focusWidth stack"><header><Logo/><Language compact/></header><Label>{tr("Ta mission gratuite")}</Label>
 <h2>{s.p.name}, <em>{tr("on continue.")}</em></h2>
 <p>{tr("Tes 3 jours sont terminés. Il faut un abonnement pour reprendre ton parcours personnalisé. Tu gardes une mission de découverte par jour.")}</p>
 <SubscriptionLink/>
 <div className="box stack"><h3>{tr(title)}</h3><p>{tr(body)}</p>
 {done?<div className="hint" role="status"><Check/>{tr("Mission terminée. À demain !")}</div>:<Button disabled={busy} onClick={submit}>{tr("J’ai terminé")}</Button>}</div>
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
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//COMEBACK//Mission//FR','BEGIN:VEVENT','UID:'+start+'@comebackappio.com','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT'+s.p.minutes+'M',tr('SUMMARY:COMEBACK - Ma mission'),'URL:https://comebackappio.com/','BEGIN:VALARM','ACTION:DISPLAY',tr('DESCRIPTION:Ta mission COMEBACK'),'TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR','']
  saveFile(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}),'COMEBACK-rappel.ics')
 }
 return <div className="stack"><Label>{tr("Mon agenda")}</Label><h2>{tr("Mon prochain rappel")}</h2>
 <Field label={tr("Heure du rappel")} type="time" value={time} onChange={e=>setTime(e.target.value)}/>
 {date&&<p>{new Date(date+'T12:00').toLocaleDateString(locale(),{weekday:'long',day:'numeric',month:'long'})} · {time} {tr("· heure de cet appareil")}</p>}
 <Button disabled={!date} onClick={download}>{tr("Télécharger le rappel")}</Button>
 <small>{tr("Ouvre le fichier .ics dans ton agenda et confirme l’ajout. L’alerte dépend des réglages de ton agenda. Les notifications push ne sont pas activées en mode découverte.")}</small></div>
}
export function GuestInfo({name}:any){
 if(name==='CGV'||name==='Mentions légales'||supportActions.includes(name))return <HelpPage name={name}/>
 return <div className="stack"><Label>COMEBACK</Label><h2>{tr(name)}</h2>
 {name==='Confidentialité'?<><Seller privacy/><h4>{tr("Découverte sans compte")}</h4><p>{tr("Ton pseudo, ton parcours, tes résultats et tes notes restent dans le stockage de ce navigateur. Ils ne sont pas synchronisés avec un compte. Sur un appareil partagé, d’autres personnes peuvent y avoir accès.")}</p>
 <h4>{tr("Accès Whop et assistance")}</h4><p>{tr('Avant un achat, ton identifiant Whop sert à vérifier si tu as déjà un abonnement. La demande d’accès est conservée 24 heures si elle ne se rattache à aucun compte.')}</p><p>{tr("Pour retrouver un abonnement, Whop communique ton identifiant à COMEBACK. Après vérification, ton parcours de membre peut être enregistré sur le serveur de COMEBACK chez Cloudflare. Tes données de découverte restent locales sauf si tu choisis de les importer.")}</p>
 <p>{tr("La session membre dure 30 jours au maximum. Le compte et les données de progression peuvent être supprimés dans le profil. Pour traiter une demande en ligne, COMEBACK conserve pendant un an le nom, l’e-mail, la référence de commande et le contenu transmis.")}</p>
 <p>{tr("Dans Profil, tu peux exporter ta progression ou l’effacer. La suppression des données du site la supprime aussi. Si tu utilises un autre navigateur ou installes l’application, le stockage peut être distinct.")}</p>
 <p>{tr("L’hébergement par Cloudflare implique le traitement des informations techniques de connexion, dont l’adresse IP. COMEBACK n’ajoute aucun traceur publicitaire. Un rappel exporté reste sous le contrôle de ton agenda.")}</p>
 <p>{tr('La langue sélectionnée reste enregistrée dans le navigateur. Les messages envoyés au support servent à traiter ta demande. Pour tes droits sur les données, écris au contact ci-dessous. Tu peux aussi saisir la')} <a className="link" href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noreferrer">CNIL</a>.</p></>:<>
 <p>{tr("La découverte de 3 jours commence quand tu enregistres ton parcours, sans carte ni prélèvement. Ensuite, seule une mission de découverte par jour reste gratuite. Pour continuer tes missions personnalisées, un abonnement est nécessaire. Seule la confirmation sur Whop t’engage.")}</p>
 <p>{tr("Choisis des exercices adaptés à tes capacités. Arrête-toi en cas de douleur ou de malaise. Les activités proposées ne remplacent pas un accompagnement médical et ne garantissent aucun résultat financier.")}</p>
 <p>{tr("Utilise un pseudo et évite les informations sensibles ou les coordonnées d’autres personnes. Hébergement du site par Cloudflare, Inc.")}</p>
 <p>{tr('La découverte est personnelle. L’abus du service et l’accès sans autorisation au compte d’un tiers sont interdits. Pense à exporter tes données avant de changer de navigateur. Les abonnements éventuellement souscrits sur Whop se gèrent séparément.')}</p></>}<Contact/></div>
}
