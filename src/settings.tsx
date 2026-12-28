import {contact,manageLink} from './contact.js'
import {tr,locale,language} from './locale.js'
import {currentDevice,isInstalled,pushStatus,validTimes} from './device.js'
import {Language} from './language'
import {GuestSettings} from './guest'
import {PaymentOptions} from './availability'
import React,{useEffect,useRef,useState} from 'react'
import {Bell,CalendarDays,Settings2,Download,ArrowRight,ChevronRight,LogOut,KeyRound,FileText,ShieldCheck,Check,Plus,LockKeyhole,Mail,LifeBuoy,Wallet} from 'lucide-react'
import {api,ui,Button,Field,Label,saveFile,Logo,Footer,Choices,money} from './ui'
import {modes} from './plan'
export function Settings(){
 const {app,s,open,notify,showPreview}=ui(),a=app.profile
 if(app.local)return <GuestSettings/>
 const exportData=async()=>saveFile(new Blob([JSON.stringify(await api('export',{}),null,2)],{type:'application/json'}),'COMEBACK-donnees.json')
 const list=(items:any[])=>items.map(([t,Icon,op])=><button key={t} className="line textleft" onClick={()=>typeof op==='function'?op():open(op)}><Icon size={20}/><span className="grow">{t}</span><ChevronRight size={17}/></button>)
 return <><div className="top"><Label>{tr("Mon profil")}</Label><h2>{s.p.name}</h2><p>{a.viaWhop?tr("Compte Whop"):a.email}</p><Language/></div><div className="grid2"><div className="stack">
 <div className="box stack"><h4>{s.p.mode==='total'?'Sport + Business':modes[s.p.mode]}</h4><p>{s.p.days.length} {tr("jour")}{s.p.days.length>1?'s':''} {tr("par semaine ·")} {s.p.minutes} {tr("min par jour")}</p>{list([[tr('Modifier mon parcours'),Settings2,'wizard'],[tr('Mes notifications'),Bell,'reminders'],[tr('Installer l’application'),Download,'install'],[tr('Contacter le support'),LifeBuoy,()=>open('legal','Support')]])}</div>
 <details className="box fold" open={!app.private}><summary>{tr("Abonnement")} <Plus size={18}/></summary><div className="stack"><p>{app.private?tr('Accès privé · Aucun paiement'):app.whopTrial&&a.cancelAtEnd?tr('Renouvellement arrêté. Accès jusqu’au ')+new Date(a.endsAt).toLocaleString(locale())+'.':app.whopTrial&&a.phase==='trial'?tr('Essai Whop jusqu’au ')+new Date(a.endsAt).toLocaleString(locale())+tr('. Ensuite, 3,99 € TTC tous les 30 jours sauf résiliation avant cette date.'):a.trialUntil?tr('Essai gratuit jusqu’au ')+new Date(a.trialUntil).toLocaleString(locale())+tr('. Aucun prélèvement. Ensuite, sur demande uniquement, 3,99 € TTC tous les 30 jours.'):tr('3,99 € TTC tous les 30 jours · Renouvellement automatique')}</p>
 {app.admin&&<><Button style="secondary" onClick={()=>showPreview()}>{tr("Voir la page visiteur")}</Button>
 <button className="link" onClick={()=>open('capacityPreview')}>{tr("Simuler la 26ᵉ inscription")}</button></>}
 {!app.private&&!app.whopTrial&&a.trialUntil>0&&app.capacity.full&&<button className="link" onClick={()=>open('waiting')}>{tr("Voir la liste d’attente")}</button>}
 {a.manage&&<a href={manageLink(a.manage)} target="_blank" rel="noopener noreferrer" className="link">{tr("Gérer sur Whop")} <ArrowRight/></a>}
 {['Résilier votre contrat','Renoncer au contrat ici','Remboursement'].map(k=><button className="link" key={k} onClick={()=>open('legal',k)}>{tr(k)}</button>)}
 {a.tickets.map(t=><small key={t.key}>{tr(t.kind)} · {new Date(t.created).toLocaleDateString(locale())} · {tr(t.status)}</small>)}</div></details>
 </div><div className="stack"><details className="box fold"><summary>{tr("Compte et confidentialité")} <Plus size={18}/></summary><div className="stack">
 {list([...(a.viaWhop?[]:[[tr('Nouveau code de secours'),KeyRound,'renew']]),[tr('Exporter mes données'),Download,exportData],[tr('Confidentialité'),FileText,()=>open('legal','Confidentialité')],])}
 <button className="danger" onClick={()=>open('delete')}>{tr("Supprimer mon compte")}</button></div></details>
 {list([[tr('Me déconnecter'),LogOut,'logout']])}
 {app.admin&&<div className="box stack"><h4>{tr("Administration")}</h4><p>{tr("Renseigne les informations de ton entreprise, le support et les mentions légales.")}</p><Button style="secondary" onClick={()=>open('admin')}>{tr("Gérer COMEBACK")}</Button></div>}</div></div></>
}
export function Account({type}:any){
 const {app,replace,refresh,close,notify}=ui(),del=type==='delete',out=type==='logout'
 return <form className="stack" onSubmit={async e=>{e.preventDefault()
  const data=await api(out?'logout':del?'delete':'backup',Object.fromEntries(new FormData(e.currentTarget)))
  if(data.backup){replace('backup',data.backup);return}
  location.replace('/')
 }}><Label>{tr("Mon compte")}</Label><h2>{out?tr('Se déconnecter ?'):del?tr('Supprimer mon compte ?'):tr('Code de secours')}</h2>
 <p>{out?tr('Tes données enregistrées restent disponibles. Les rappels seront désactivés.'):del?tr('Tes missions, notes, dossiers et données de compte seront supprimés définitivement. Exporte-les si tu veux en garder une copie. Les pièces de paiement soumises à des obligations de conservation restent gérées par Whop.'):tr('Générer un nouveau code invalide immédiatement l’ancien.')}</p>
 {del&&app.profile.viaWhop&&<><label className="check"><input type="checkbox" required name="confirm"/>{tr("Je confirme la suppression définitive de mon compte COMEBACK.")}</label>
 <small>{tr("Pour supprimer ton compte, ta connexion doit dater de moins de cinq minutes.")}</small>
 <a className="link" href="/connexion">{tr("Se reconnecter avec Whop")}</a></>}
 {!out&&!app.profile.viaWhop&&<Field type="password"  autoComplete="current-password" name="password" label={tr("Ton mot de passe")} required/>}<Button>{out?tr('Me déconnecter'):del?tr('Supprimer définitivement'):tr('Générer mon code')}</Button></form>
}
export function Reminders(){
 const {app,s,save,refresh,notify,close,open}=ui(),[v,set]=useState(s.p.reminders),[pending,busy]=useState(''),[error,err]=useState(''),[success,done]=useState('')
 const available='Notification'in window&&'serviceWorker'in navigator&&'PushManager'in window
 const [permission,setPermission]=useState(()=>available?Notification.permission:'default')
 const status=pushStatus(currentDevice(),isInstalled(),available,permission)
 const localEndpoint=React.useRef('')
 const matchesDevice=async sub=>{
  if(!sub||!app.profile.deviceHash||Notification.permission!=='granted')return false
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(sub.endpoint))
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===app.profile.deviceHash
 }
 const [on,mark]=useState(false)
 const [editing,edit]=useState(false)
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone
 const enabled=v.filter(Boolean)
 useEffect(()=>{
  const update=()=>{if(available)setPermission(Notification.permission)}
  window.addEventListener('focus',update)
  return ()=>window.removeEventListener('focus',update)
 },[available])
 const registration=()=>Promise.race([navigator.serviceWorker.ready,new Promise<never>((_,reject)=>setTimeout(()=>reject(Error(tr('L’application n’est pas encore prête. Recharge cette page puis réessaie.'))),10000))])
 useEffect(()=>{
  let current=true
  if(available&&app.profile.device)navigator.serviceWorker.ready.then(r=>r.pushManager.getSubscription()).then(async sub=>{
   const linked=await matchesDevice(sub)
   if(current){localEndpoint.current=linked?sub.endpoint:'';mark(linked)}
  }).catch(()=>{})
  return ()=>{current=false}
 },[available,app.profile.deviceHash,permission])
 const getSubscription=async(reset=false)=>{
  if(!available)throw Error(tr('Ajoute COMEBACK à ton écran d’accueil puis réessaie dans l’application installée.'))
  const answer=Notification.permission==='default'?await Notification.requestPermission():Notification.permission
  setPermission(answer)
  if(answer!=='granted')throw Error(tr('Autorise les notifications dans les réglages de ton navigateur puis réessaie.'))
  const reg=await registration()
  const key=Uint8Array.from(atob(app.pub.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
  let sub=await reg.pushManager.getSubscription()
  if(sub){
   const old=sub.options.applicationServerKey&&new Uint8Array(sub.options.applicationServerKey)
   if(reset||old&&(old.length!==key.length||old.some((v,i)=>v!==key[i]))){await sub.unsubscribe();sub=null;mark(false)}
  }
  return sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 }
 const send=async(op,sub,extra={})=>{
  try{return await api(op,{...extra,sub:sub.toJSON()})}catch(e){if(e.code!=='PUSH_EXPIRED')throw e}
  const renewed=await getSubscription(true)
  return api(op,{...extra,sub:renewed.toJSON()})
 }
 const test=async()=>{
  busy('test');err('');done('')
  try{
   const sub=await getSubscription()
   await send('push-test',sub)
   done(tr('Notification acceptée par le service push. Regarde tes notifications sur ce téléphone. Tes horaires n’ont pas changé.'))
  }catch(e){err(e.status===429?tr('Tu as effectué plusieurs essais. Attends une minute et réessaie.'):e.message)}finally{busy('')}
 }
 const action=async off=>{
  busy(off?'off':'save');err('');done('')
  try{
   if(off){
    await api('unsubscribe',{});mark(false)
    if(available)try{const sub=await (await registration()).pushManager.getSubscription();if(await matchesDevice(sub))await sub.unsubscribe()}catch{}
   }
   else{
    if(!v.some(Boolean))throw Error(tr('Active un horaire ou choisis « Désactiver tous les rappels » si tes rappels sont déjà actifs.'))
    if(!validTimes(v))throw Error(tr('Choisis une heure différente pour chaque rappel et évite les doublons.'))
    const sub=await getSubscription()
    if(!on||sub.endpoint!==localEndpoint.current){
     // The server binds the device and saves the chosen schedule together.
     await send('subscribe',sub,{times:v,tz:zone,revision:app.profile.revision})
     mark(true)
    }else await save({...s,p:{...s.p,reminders:v,tz:zone}})
   }
   await refresh();close();notify(off?tr('Rappels désactivés'):tr('Rappels enregistrés'))
  }catch(e){err(e.status===429?tr('Tu as effectué plusieurs essais. Attends une minute et réessaie.'):e.message)}finally{busy('')}
 }
 return <div className="stack reminderGuide"><Label>Notifications</Label><h2>{tr("Mes rappels")}</h2>
 {status==='install'?<><p>{tr("Installe COMEBACK puis ouvre son icône sur l’écran d’accueil pour activer les rappels.")}</p><Button onClick={()=>open('install')}>{tr("Installer COMEBACK")}</Button></>:
 status==='blocked'?<p className="hint" role="alert">{tr("Notifications bloquées. Dans les réglages de ton appareil ou de ton navigateur, autorise les notifications pour COMEBACK, puis reviens ici.")}</p>:
 status==='unsupported'?<p className="hint">{tr("Ce navigateur ne prend pas en charge les notifications. Essaie Chrome sur Android ou l’application installée sur iPhone.")}</p>:
 <>
 <div className="reminderStatus"><Bell size={20}/><b>{on?tr('Rappels actifs'):tr('Activer les rappels')}</b></div>
 {!on&&app.profile.device&&<p>{tr('Activer les rappels ici remplacera l’appareil précédent.')}</p>}
 <p>{tr("Une pensée le matin. Les autres rappels s’arrêtent dès que tu as terminé tes missions.")}</p>
 <button type="button" className="scheduleStrip pushEdit" aria-expanded={editing} onClick={()=>edit(!editing)}>
 <span>{enabled.length?enabled.join(' · '):tr('Aucun horaire')}</span><b>{editing?tr('Fermer'):tr('Modifier')}</b></button>
 {editing&&<div>{[tr('Pensée du jour'),tr('Pause de midi'),tr('Missions en attente'),tr('Dernier rappel')].map((l,i)=><div className="timeRow" key={i}>
 <label htmlFor={'time'+i}>{l}</label>
 {v[i]!==''?<input id={'time'+i} type="time" value={v[i]} onChange={e=>set(v.map((x,j)=>j===i?e.target.value:x))}/>:<span>{tr("Inactif")}</span>}
 <button type="button" className="reminderSwitch" role="switch" aria-label={l} aria-checked={!!v[i]} onClick={()=>set(v.map((x,j)=>j===i?x?'':['08:00','12:30','17:00','20:30'][i]:x))}><span/></button>
 </div>)}</div>}
 <small>{tr("Heure locale ·")} {zone}{tr(". La réception dépend du réseau et de ton appareil.")}</small>
 {on||pending==='save'||enabled.length?<Button disabled={!!pending||!enabled.length} onClick={()=>action(false)}>{pending==='save'?tr('Enregistrement…'):on?tr('Enregistrer'):tr('Activer et tester les rappels')}</Button>:null}
 <button className="link" disabled={!!pending} onClick={test}><Bell size={17}/>{pending==='test'?tr('Envoi en cours…'):tr('Envoyer une notification de test')}</button>
 {success&&<div className="hint" role="status">{success}</div>}</>}
 {error&&<div className="warn" role="alert">{error}</div>}
 {app.profile.device&&<button disabled={!!pending} className="danger" onClick={()=>action(true)}>{tr("Désactiver tous les rappels")}</button>}</div>
}
const fields={company:'Nom légal ou raison sociale',form:'Forme juridique et capital si applicable',address:'Adresse du siège ou de domiciliation',register:'SIREN, immatriculation et ville du registre',vat:'N° TVA ou régime applicable',director:'Directeur de publication',phone:'Téléphone professionnel',support:'E-mail de support et de remboursement',mediator:'Médiateur de la consommation, adresse et site',host:'Hébergeur, raison sociale, adresse et téléphone',transfers:'Pays de traitement et garanties de transfert des données',data:'Durées de conservation, responsable et contact RGPD',guarantee:'Garantie légale des services numériques, encadré réglementaire et conditions applicables'}
export function Admin(){
 const form=useRef<HTMLFormElement>(null)
 const [authority,authorize]=useState(false),[failure,warn]=useState('')
 const [stock,report]=useState(''),[reading,checking]=useState(false),[budget,setBudget]=useState<any>()
 const verify=async()=>{
  checking(true);setBudget(null);report('')
  try {
   const v=await api('admin-stock')
   setBudget(v.budget)
   report((v.trial===3?tr('Essai de 3 jours · 3,99 € TTC / 30 j · '):'')+tr('Stock Whop disponible · ')+v.available+' / '+v.limit+(v.hidden?tr(' · Offre masquée'):''))
  } catch(e){report(e.message)} finally{checking(false)}
 }
 const {app,refresh,notify}=ui(),[a,set]=useState<any>(),[info,edit]=useState<any>({}),[busy,wait]=useState(false)
 const load=()=>api('admin').then(v=>{set(v);edit({...contact,...Object.fromEntries(Object.entries(v.info).filter(([,val])=>!!val))})})
 useEffect(()=>{load()},[])
 if(!a)return <p>{tr("Chargement…")}</p>
 const missing=Object.keys(fields).filter(k=>!info[k]?.trim())
 const firstMissing=()=>{
  const field=form.current?.elements.namedItem(missing[0])
  if(!(field instanceof HTMLElement))return
  const panel=field.closest('details')
  if(panel)panel.open=true
  field.focus()
  field.scrollIntoView({block:'center'})
 }
 const save=async e=>{
  e.preventDefault()
  if(busy)return
  const publish=e.nativeEvent.submitter?.name==='publish'
  if(publish&&(!authority||missing.length))return
  wait(true);warn('')
  try{
   if(publish)await api('admin-shop',{open:true,authorized:authority,info,revision:a.shop.version})
   else await api('admin',{info})
   await refresh();await load();authorize(false)
   notify(publish?tr('Ventes ouvertes sur le site.'):tr('Informations enregistrées.'))
  }catch(e){warn(e.message)}finally{wait(false)}
 }
 const stop=async()=>{
  if(busy)return
  wait(true);warn('')
  try{
   await api('admin-shop',{open:false,revision:a.shop.version})
   await load();authorize(false);notify(tr('Souscriptions suspendues sur le site.'))
  }catch(e){warn(e.message)}finally{wait(false)}
 }
 return <div className="stack"><Label>{tr("Accès propriétaire")}</Label><h2>{tr("Administration")}</h2>
 {a.shop&&<div className="stack box shopAdmin">
  <Label>COMEBACKAPPIO.COM</Label>
  <h3>{a.shop.sales?tr('Ventes ouvertes sur le site.'):tr('Ouvrir les ventes')}</h3>
  <p>{tr('0 € pendant 3 jours')} · {tr('3,99 € TTC tous les 30 jours')} · {tr('25 places maximum')}</p>
  <p>{tr('Le bouton Acheter utilise la connexion Whop. Aucun expéditeur e-mail supplémentaire n’est nécessaire.')}</p>
  <small>{tr('Le plafond de 100 € contrôle les départs vers Whop depuis le site. Les renouvellements et liens directs Whop restent indépendants.')}</small>
  {a.shop.sales&&<button type="button" disabled={busy} className="link" onClick={stop}>{tr('Suspendre les ventes sur le site')}</button>}
  {!!missing.length&&<div className="hint">{tr('Champs à compléter')} · {missing.length}<br/>{missing.map(k=>tr(fields[k])).join(' · ')}</div>}
 </div>}
 <p>{app.private?tr('Le test privé'):tr('L’environnement public')} {tr("contient")} {a.users} {tr("compte(s) et")} {a.devices.length} {tr("appareil(s) inscrit(s).")} {app.private?(a.shop?tr('Les comptes privés de test restent séparés de la boutique.'):tr('Les ventes et les e-mails sortants sont désactivés.')):app.sales?tr('Les ventes sont activées.'):tr('Les ventes sont fermées.')}</p>
 {a.billingWarning&&<p className="warn" role="alert">{tr("Une incohérence d’abonnement demande une vérification sur Whop. Ne relance aucun paiement.")}</p>}
 <button className="link" disabled={reading} onClick={verify}>{reading?tr('Lecture de Whop…'):tr('Vérifier les places et les paiements Whop')}</button>
 {stock&&<p role="status">{stock}</p>}
 {budget&&<div className="box group">
  <b>{tr('Encaissements bruts')} · {money(budget.collected/100)} / {money(budget.ceiling/100)}</b>
  <small>{tr('Prochaines échéances estimées')} · {money(budget.next/100)}</small>
  <small>{tr('Liens ou réservations en attente')} · {money(budget.reserved/100)}</small>
  {!budget.canIssue&&<b>{tr('Plafond atteint ou réservé. L’application bloque les nouvelles commandes.')}</b>}
  <p className="warn">{tr('Whop continue de gérer les renouvellements et les ventes directes. Cette vérification ne les arrête pas.')}</p>
 </div>}
 {failure&&<p role="alert" className="warn">{failure}</p>}
 <div className="hint">{tr("Ces informations apparaîtront sur les pages légales. Ne renseigne aucun mot de passe ni aucune clé. Vérifie les textes avant leur utilisation commerciale.")}</div>
 <details open><summary>{tr("Entreprise et support")} <Plus/></summary><form ref={form} onSubmit={save} className="stack" onChange={e=>{if(e.target.name!=='authority')authorize(false)}}>
 {a.shop&&!!a.suggested?.length&&<p>{tr('Les champs préremplis restent modifiables. Vérifie le nom légal du vendeur et les textes avant publication. Le brouillon reste privé.')}</p>}
 {Object.entries(fields).map(([k,l])=>{
  const long=['data','transfers','guarantee'].includes(k)
  const attrs={name:k,id:'seller-'+k,value:info[k]||'',disabled:busy,
   onChange:e=>edit({...info,[k]:e.target.value})}
  return <div key={k}>
   <label htmlFor={attrs.id}>{tr(l)}
    {a.suggested?.includes(k)&&a.info[k]===info[k]&&<small style={{display:'block',marginTop:4}}>{tr('Prérempli · à vérifier')}</small>}
    {long||['mediator','host'].includes(k)?<textarea rows={long?7:3} maxLength={2000} {...attrs}/>:<input type={k==='support'?'email':k==='phone'?'tel':'text'} maxLength={300} {...attrs}/>}
   </label>
   {a.shop&&k==='mediator'&&<small>{tr('Indique le médiateur auquel le vendeur a effectivement adhéré.')}</small>}
   {a.shop&&k==='data'&&info.data===a.info.data&&<small>{tr('Après le traitement d’une demande ou d’un litige, pense à supprimer de Gmail les échanges devenus inutiles. COMEBACK ne peut pas le faire automatiquement.')}</small>}
   {a.shop&&k==='guarantee'&&<a href="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000045981322" className="link" target="_blank" rel="noreferrer">{tr('Voir le modèle officiel sur Légifrance')}</a>}
  </div>
 })}
 <Button type="submit" name="draft" style={a.shop?'secondary':''} disabled={busy}>{a.shop?tr("Enregistrer le brouillon"):tr("Enregistrer les informations")}</Button>
 {a.shop&&<>
  <label className="shopConsent"><input name="authority" type="checkbox" checked={authority} onChange={e=>authorize(e.target.checked)}/>
   <span>{tr('Je confirme que les informations du vendeur sont exactes et peuvent être publiées, et que je dispose de toutes les autorisations nécessaires pour proposer cet abonnement.')}</span>
  </label>
  {!!missing.length&&<button type="button" className="link" onClick={firstMissing}>{tr('Revenir au premier champ manquant')} · {tr(fields[missing[0]])}</button>}
  <Button name="publish" type="submit" disabled={busy||!authority||!!missing.length}>{a.shop.sales?tr('Publier les modifications'):tr('Publier et ouvrir les ventes')}</Button>
  {failure&&<p role="alert" className="warn">{failure}</p>}
 </>}</form></details>
 <details><summary>{tr("État des services")} <Plus/></summary>{[[tr('Informations légales'),a.legal],...(a.shop?[]:[[tr('Clé Whop paiement'),a.checkout]]),[tr('Clé Whop produits'),a.products],[a.sync?tr('Vérification directe des abonnements Whop'):tr('Signature des événements Whop'),a.sync||a.hook],[tr('Vérification des reçus activée'),a.paymentReconciliation],a.shop?[tr('Connexion Whop'),true]:[tr('Expéditeur e-mail'),a.mail]].map(([k,b])=><div className="row status" key={k}><span>{tr(k)}</span><b>{b?tr('Renseigné'):tr('À configurer')}</b></div>)}
 {a.mailError&&<p role="alert" className="warn">{tr("Dernier échec d’envoi le")} {new Date(a.mailError.at).toLocaleString(locale())}.</p>}<p>{tr("La présence d’une clé ne confirme pas une transaction. La récupération par code fonctionne indépendamment du service e-mail.")}</p>{a.devices.map((o,i)=><small key={i}>{o.result}</small>)}</details>
 <details><summary>{tr("Message de bienvenue COMEBACK")} <Plus/></summary><p className="pre">{(language()==='en'?a.welcomeEnglish:a.welcome)}</p><Button onClick={async()=>{await navigator.clipboard.writeText((language()==='en'?a.welcomeEnglish:a.welcome));notify(tr('Message copié'))}}>{tr("Copier le message")}</Button></details>
 <details><summary>{tr("Demandes reçues (")}{a.tickets.length}) <Plus/></summary>{a.tickets.map(t=><div key={t.key} className="stack"><b>{t.public?'COMEBACK · ':''}{tr(t.kind)} · {tr(t.status)}</b><small>{new Date(t.created).toLocaleString(locale())} · {t.key}</small><p>{t.body}</p>{t.status!=='Traité'&&<button className="link" onClick={async()=>{await api('ticket-close',{key:t.key,public:t.public});load()}}>{tr("Marquer traité")}</button>}</div>)}</details></div>
}
export function Pay(){
 const {app,open}=ui()
 return <div className="fullpage"><div className="box stack wizard"><div className="row"><Logo/><Language compact/></div><PaymentOptions/>
 {!app.whopTrial&&<button onClick={()=>location.reload()} className="link">{tr("Vérifier mon accès")}</button>}<details><summary>{tr("Mon compte")}</summary><button className="line" onClick={async()=>saveFile(new Blob([JSON.stringify(await api('export',{}))],{type:'application/json'}),'COMEBACK-donnees.json')}>{tr("Exporter mes données")}</button><button className="danger" onClick={()=>open('delete')}>{tr("Supprimer mon compte")}</button></details><button onClick={()=>open('logout')}>{tr("Me déconnecter")}</button><Footer/></div></div>
}
