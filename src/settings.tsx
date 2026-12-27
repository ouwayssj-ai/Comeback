import {GuestSettings} from './guest'
import {PaymentOptions} from './availability'
import React,{useEffect,useState} from 'react'
import {Bell,CalendarDays,Settings2,Download,ArrowRight,ChevronRight,LogOut,KeyRound,FileText,ShieldCheck,Check,Plus,LockKeyhole,Mail,LifeBuoy,Wallet} from 'lucide-react'
import {api,ui,Button,Field,Label,saveFile,Logo,Footer,Choices} from './ui'
import {modes} from './plan'
export function Settings(){
 const {app,s,open,notify,showPreview}=ui(),a=app.profile
 if(app.local)return <GuestSettings/>
 const exportData=async()=>saveFile(new Blob([JSON.stringify(await api('export',{}),null,2)],{type:'application/json'}),'COMEBACK-donnees.json')
 const list=(items:any[])=>items.map(([t,Icon,op])=><button key={t} className="line textleft" onClick={()=>typeof op==='function'?op():open(op)}><Icon size={20}/><span className="grow">{t}</span><ChevronRight size={17}/></button>)
 return <><div className="top"><Label>Mon profil</Label><h2>{s.p.name}</h2><p>{a.email}</p></div><div className="grid2"><div className="stack">
 <div className="box stack"><h4>{s.p.mode==='total'?'Sport + Business':modes[s.p.mode]}</h4><p>{s.p.days.length} jour{s.p.days.length>1?'s':''} par semaine · {s.p.minutes} min par jour</p>{list([['Modifier mon parcours',Settings2,'wizard'],['Mes notifications',Bell,'reminders'],['Installer l’application',Download,'install'],['Contacter le support',LifeBuoy,()=>open('legal','Support')]])}</div>
 <details className="box fold" open={!app.private}><summary>Abonnement <Plus size={18}/></summary><div className="stack"><p>{app.private?'Accès privé · Aucun paiement':app.whopTrial&&a.cancelAtEnd?'Renouvellement arrêté. Accès jusqu’au '+new Date(a.endsAt).toLocaleString('fr-FR')+'.':app.whopTrial&&a.phase==='trial'?'Essai Whop jusqu’au '+new Date(a.endsAt).toLocaleString('fr-FR')+'. Ensuite, 3,99 € TTC tous les 30 jours sauf résiliation avant cette date.':a.trialUntil?'Essai gratuit jusqu’au '+new Date(a.trialUntil).toLocaleString('fr-FR')+'. Aucun prélèvement. Ensuite, sur demande uniquement, 3,99 € TTC tous les 30 jours.':'3,99 € TTC tous les 30 jours · Renouvellement automatique'}</p>
 {app.admin&&<><Button style="secondary" onClick={()=>showPreview()}>Voir la page visiteur</Button>
 <button className="link" onClick={()=>open('capacityPreview')}>Simuler la 26ᵉ inscription</button></>}
 {!app.private&&!app.whopTrial&&a.trialUntil>0&&app.capacity.full&&<button className="link" onClick={()=>open('waiting')}>Voir la liste d’attente</button>}
 {a.manage&&<a href={a.manage} className="link">Gérer sur Whop <ArrowRight/></a>}
 {['Résilier votre contrat','Renoncer au contrat ici','Remboursement'].map(k=><button className="link" key={k} onClick={()=>open('legal',k)}>{k}</button>)}
 {a.tickets.map(t=><small key={t.key}>{t.kind} · {new Date(t.created).toLocaleDateString('fr-FR')} · {t.status}</small>)}</div></details>
 </div><div className="stack"><details className="box fold"><summary>Compte et confidentialité <Plus size={18}/></summary><div className="stack">
 {list([['Nouveau code de secours',KeyRound,'renew'],['Exporter mes données',Download,exportData],['Confidentialité',FileText,()=>open('legal','Confidentialité')],])}
 <button className="danger" onClick={()=>open('delete')}>Supprimer mon compte</button></div></details>
 {list([['Me déconnecter',LogOut,'logout']])}
 {app.admin&&<div className="box stack"><h4>Administration</h4><p>Renseigne les informations de ton entreprise, le support et les mentions légales.</p><Button style="secondary" onClick={()=>open('admin')}>Gérer COMEBACK</Button></div>}</div></div></>
}
export function Account({type}:any){
 const {replace,refresh,close,notify}=ui(),del=type==='delete',out=type==='logout'
 return <form className="stack" onSubmit={async e=>{e.preventDefault()
  const data=await api(out?'logout':del?'delete':'backup',Object.fromEntries(new FormData(e.currentTarget)))
  if(data.backup){replace('backup',data.backup);return}
  location.replace('/')
 }}><Label>Mon compte</Label><h2>{out?'Se déconnecter ?':del?'Supprimer mon compte ?':'Code de secours'}</h2>
 <p>{out?'Tes données enregistrées restent disponibles. Les rappels seront désactivés.':del?'Tes missions, notes, dossiers et données de compte seront supprimés définitivement. Exporte-les si tu veux en garder une copie. Les pièces de paiement soumises à des obligations de conservation restent gérées par Whop.':'Générer un nouveau code invalide immédiatement l’ancien.'}</p>
 {!out&&<Field type="password" autoComplete="current-password" name="password" label="Ton mot de passe" required/>}<Button>{out?'Me déconnecter':del?'Supprimer définitivement':'Générer mon code'}</Button></form>
}
export function Reminders(){
 const {app,s,save,refresh,notify,close}=ui(),[v,set]=useState(s.p.reminders),[pending,busy]=useState(''),[error,err]=useState(''),[success,done]=useState('')
 const available='Notification'in window&&'serviceWorker'in navigator&&'PushManager'in window
 const [on,mark]=useState(false)
 useEffect(()=>{if(available&&app.profile.device)navigator.serviceWorker.ready.then(r=>r.pushManager.getSubscription()).then(sub=>mark(!!sub)).catch(()=>{})},[])
 const getSubscription=async(reset=false)=>{
  if(!available)throw Error('Ajoute COMEBACK à ton écran d’accueil puis réessaie dans l’application installée.')
  if(await Notification.requestPermission()!=='granted')throw Error('Autorise les notifications dans les réglages de ton navigateur puis réessaie.')
  const reg=await Promise.race([navigator.serviceWorker.ready,new Promise<never>((_,reject)=>setTimeout(()=>reject(Error('L’application n’est pas encore prête. Recharge cette page puis réessaie.')),10000))])
  const key=Uint8Array.from(atob(app.pub.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
  let sub=await reg.pushManager.getSubscription()
  if(sub){
   const old=sub.options.applicationServerKey&&new Uint8Array(sub.options.applicationServerKey)
   if(reset||old&&(old.length!==key.length||old.some((v,i)=>v!==key[i]))){await sub.unsubscribe();sub=null;mark(false)}
  }
  return sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 }
 const send=async(op,sub)=>{
  try{return await api(op,{sub:sub.toJSON()})}catch(e){if(e.code!=='PUSH_EXPIRED')throw e}
  const renewed=await getSubscription(true)
  return api(op,{sub:renewed.toJSON()})
 }
 const test=async()=>{
  busy('test');err('');done('')
  try{
   const sub=await getSubscription()
   await send('push-test',sub)
   done('Notification acceptée par le service push. Regarde tes notifications sur ce téléphone. Tes horaires n’ont pas changé.')
  }catch(e){err(e.status===429?'Tu as effectué plusieurs essais. Attends une minute et réessaie.':e.message)}finally{busy('')}
 }
 const action=async off=>{
  busy(off?'off':'save');err('');done('')
  try{
   if(off){await api('unsubscribe',{});if(available)await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe();mark(false)}
   else{
    if(!v.some(Boolean))throw Error('Active un horaire ou choisis « Désactiver tous les rappels » si tes rappels sont déjà actifs.')
    if(new Set(v.filter(Boolean)).size!==v.filter(Boolean).length)throw Error('Choisis une heure différente pour chaque rappel et évite les doublons.')
    const sub=await getSubscription()
    if(!on){await send('subscribe',sub);mark(true)}
    await save({...s,p:{...s.p,reminders:v,tz:Intl.DateTimeFormat().resolvedOptions().timeZone}})
   }
   await refresh();close();notify(off?'Rappels désactivés':'Rappels enregistrés')
  }catch(e){err(e.status===429?'Tu as effectué plusieurs essais. Attends une minute et réessaie.':e.message)}finally{busy('')}
 }
 return <div className="stack reminderGuide"><Label>Notifications</Label><h2>Mes rappels</h2>
 <p>Choisis tes horaires. Une fois tes missions terminées, seule la pensée du jour reste active.</p>
 <div>{['Pensée du jour','Pause de midi','Missions en attente','Dernier rappel'].map((l,i)=><div className="timeRow" key={i}>
 <label htmlFor={'time'+i}>{l}</label>
 {v[i]?<input id={'time'+i} type="time" value={v[i]} onChange={e=>set(v.map((x,j)=>j===i?e.target.value:x))}/>:<span>Inactif</span>}
 <button type="button" className="reminderSwitch" role="switch" aria-label={l} aria-checked={!!v[i]} onClick={()=>set(v.map((x,j)=>j===i?x?'':['08:00','12:30','17:00','20:30'][i]:x))}><span/></button>
 </div>)}</div>
 <small>Heure locale · {Intl.DateTimeFormat().resolvedOptions().timeZone}. La réception dépend du réseau et de ton appareil.</small>
 {!available&&<div className="hint">Sur iPhone, ouvre l’application depuis l’écran d’accueil. Sur Android, utilise Chrome.</div>}{error&&<div className="warn" role="alert">{error}</div>}
 <Button disabled={!!pending||!available} onClick={()=>action(false)}>{pending==='save'?'Enregistrement…':on?'Enregistrer':'Activer et tester les rappels'}</Button>
 <button className="link" disabled={!!pending||!available} onClick={test}><Bell size={17}/>{pending==='test'?'Envoi en cours…':'Envoyer une notification de test'}</button>
 {success&&<div className="hint" role="status">{success}</div>}
 {app.profile.device&&<button disabled={!!pending} className="danger" onClick={()=>action(true)}>Désactiver tous les rappels</button>}</div>
}
const fields={company:'Nom légal ou raison sociale',form:'Forme juridique et capital si applicable',address:'Adresse du siège ou de domiciliation',register:'SIREN, immatriculation et ville du registre',vat:'N° TVA ou régime applicable',director:'Directeur de publication',phone:'Téléphone professionnel',support:'E-mail de support et de remboursement',mediator:'Médiateur de la consommation, adresse et site',host:'Hébergeur, raison sociale, adresse et téléphone',transfers:'Pays de traitement et garanties de transfert des données',data:'Durées de conservation, responsable et contact RGPD',guarantee:'Garantie légale des services numériques, encadré réglementaire et conditions applicables'}
export function Admin(){
 const [stock,report]=useState(''),[reading,checking]=useState(false)
 const verify=async()=>{
  checking(true)
  try {
   const v=await api('admin-stock')
   report((v.trial===3?'Essai de 3 jours · 3,99 € TTC / 30 j · ':'')+'Stock Whop disponible · '+v.available+' / '+v.limit+(v.hidden?' · Offre masquée':''))
  } catch(e){report(e.message)} finally{checking(false)}
 }
 const {app,refresh,notify}=ui(),[a,set]=useState<any>(),[info,edit]=useState<any>({}),[busy,wait]=useState(false)
 const load=()=>api('admin').then(v=>{set(v);edit(v.info)})
 useEffect(()=>{load()},[])
 if(!a)return <p>Chargement…</p>
 const save=async e=>{e.preventDefault();wait(true);try{await api('admin',{info});await refresh();await load();notify('Informations enregistrées.')}finally{wait(false)}}
 return <div className="stack"><Label>Accès propriétaire</Label><h2>Administration</h2>
 <p>{app.private?'Le test privé':'L’environnement public'} contient {a.users} compte(s) et {a.devices.length} appareil(s) inscrit(s). {app.private?'Les ventes et les e-mails sortants sont désactivés.':app.sales?'Les ventes sont activées.':'Les ventes sont fermées.'}</p>
 {a.billingWarning&&<p className="warn" role="alert">Une incohérence d’abonnement demande une vérification sur Whop. Ne relance aucun paiement.</p>}
 <button className="link" disabled={reading} onClick={verify}>{reading?'Lecture de Whop…':'Vérifier le stock Whop'}</button>
 {stock&&<p role="status">{stock}</p>}
 <div className="hint">Ces informations apparaîtront sur les pages légales. Ne renseigne aucun mot de passe ni aucune clé. Vérifie les textes avant leur utilisation commerciale.</div>
 <details open><summary>Entreprise et support <Plus/></summary><form onSubmit={save} className="stack">{Object.entries(fields).map(([k,l])=><label key={k}>{l}{['guarantee','transfers','data','mediator','host'].includes(k)?<textarea rows={3} value={info[k]||''} maxLength={2000} onChange={e=>edit({...info,[k]:e.target.value})}/>:<input type={k==='support'?'email':'text'} value={info[k]||''} maxLength={300} onChange={e=>edit({...info,[k]:e.target.value})}/>}</label>)}<Button disabled={busy}>Enregistrer les informations</Button></form></details>
 <details><summary>État des services <Plus/></summary>{[['Informations légales',a.legal],['Clé Whop paiement',a.checkout],['Clé Whop produits',a.products],[a.sync?'Vérification directe des abonnements Whop':'Signature des événements Whop',a.sync||a.hook],['Vérification des reçus activée',a.paymentReconciliation],['Expéditeur e-mail',a.mail]].map(([k,b])=><div className="row status" key={k}><span>{k}</span><b>{b?'Renseigné':'À configurer'}</b></div>)}
 {a.mailError&&<p role="alert" className="warn">Dernier échec d’envoi le {new Date(a.mailError.at).toLocaleString('fr-FR')}.</p>}<p>La présence d’une clé ne confirme pas une transaction. La récupération par code fonctionne indépendamment du service e-mail.</p>{a.devices.map((o,i)=><small key={i}>{o.result}</small>)}</details>
 <details><summary>Message de bienvenue COMEBACK <Plus/></summary><p className="pre">{a.welcome}</p><Button onClick={async()=>{await navigator.clipboard.writeText(a.welcome);notify('Message copié')}}>Copier le message</Button></details>
 <details><summary>Demandes reçues ({a.tickets.length}) <Plus/></summary>{a.tickets.map(t=><div key={t.key} className="stack"><b>{t.kind} · {t.status}</b><small>{new Date(t.created).toLocaleString('fr-FR')} · {t.key}</small><p>{t.body}</p>{t.status!=='Traité'&&<button className="link" onClick={async()=>{await api('ticket-close',{key:t.key});load()}}>Marquer traité</button>}</div>)}</details></div>
}
export function Pay(){
 const {app,open}=ui()
 return <div className="fullpage"><div className="box stack wizard"><Logo/><PaymentOptions/>
 {!app.whopTrial&&<button onClick={()=>location.reload()} className="link">Vérifier mon accès</button>}<details><summary>Mon compte</summary><button className="line" onClick={async()=>saveFile(new Blob([JSON.stringify(await api('export',{}))],{type:'application/json'}),'COMEBACK-donnees.json')}>Exporter mes données</button><button className="danger" onClick={()=>open('delete')}>Supprimer mon compte</button></details><button onClick={()=>open('logout')}>Me déconnecter</button><Footer/></div></div>
}
