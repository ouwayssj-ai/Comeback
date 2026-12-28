import {manageLink} from './contact.js'
import {tr,language} from './locale.js'
import React,{useEffect,useState} from 'react'
import {Check,Users,ChevronRight,Clock3} from 'lucide-react'
import {api,ui,Button,Label} from './ui'
const smallSteps=[
 ['Choisis ta prochaine séance','Note le lieu et l’heure de ta prochaine séance. Prépare ce dont tu auras besoin.'],
 ['Précise ton offre','Complète cette phrase en une ligne. J’aide … à … grâce à …'],
 ['Prépare ta reprise','Choisis une action que tu pourras faire demain en cinq minutes, même si tu as peu de temps.'],
 ['Trouve un exemple','Note un problème que ton client rencontre et un exemple de résultat que tu peux lui apporter.'],
 ['Libère dix minutes','Réserve un créneau pour ton projet et éloigne une source de distraction.'],
 ['Repère ce qui t’aide','Note une chose qui t’a aidé à bouger cette semaine. Prépare-la pour ta prochaine séance.'],
 ['Fais le point','Note une action que tu as terminée cette semaine et une chose à simplifier demain.']
]
export function AvailabilityNotice(){
 const {app}=ui()
 if(app.private)return null
 if(app.whopTrial)return <small className="seatNote">{app.capacity.full?tr('Les 25 places sont prises. La liste d’attente est gratuite.'):tr('25 places au maximum. L’essai commence à la confirmation sur Whop.')}</small>
 return <small className="seatNote">{app.capacity.full?tr('Les ')+app.capacity.limit+tr(' places payantes sont prises. Tu gardes tes 3 jours d’essai, puis une mission gratuite par jour tant que c’est complet.'):tr('L’abonnement est limité à ')+app.capacity.limit+tr(' clients. L’essai ne réserve pas de place.')}</small>
}
export function QueuePanel({simulate=false}:any){
 const {app,refresh}=ui()
 const [preview,set]=useState({...app.capacity,full:true,rank:0,done:false,completed:0})
 const state=simulate?preview:app.capacity
 const [busy,wait]=useState(false),[error,err]=useState('')
 const [title,desc]=smallSteps[Math.floor(Date.parse(state.day+'T00:00:00Z')/86400000)%7]
 const act=async action=>{
  if(busy)return
  wait(true);err('')
  try{
   if(simulate)set({...state,rank:action==='join'?1:action==='leave'?0:state.rank,done:state.done||action==='done',completed:state.completed+Number(action==='done'&&!state.done)})
   else {await api('queue',{action});await refresh()}
  }catch(e){err(e.message)}finally{wait(false)}
 }
 return <div className="stack waiting">
 {simulate&&<small>{tr("Simulation privée · Aucune inscription réelle")}</small>}
 <Label>{state.limit} {tr("places attribuées")}</Label>
 <h2>{tr("Garde ton")} <em>{tr("élan.")}</em></h2>
 <p>{tr("Toutes les places payantes sont prises. Ta progression reste enregistrée et aucun paiement n’est demandé.")}</p>
 <div className="box stack">
 <div className="row"><Users size={20}/><b>{tr("Liste d’attente gratuite")}</b></div>
 <div aria-live="polite">{state.rank?<><h3>Position <em>{tr("n°")} {state.rank}</em></h3><p>{tr("Tu es sur la liste. Retrouve ta position ici. Aucune commande automatique.")}</p></>:<p>{tr("Tu peux t’inscrire ici pour suivre ton rang sans carte. Aucune date de réouverture n’est garantie.")}</p>}</div>
 {state.rank?<button disabled={busy} className="link" onClick={()=>act('leave')}>{tr("Quitter la liste")}</button>:<Button disabled={busy} onClick={()=>act('join')}>{tr("Rejoindre la liste")}</Button>}
 </div>
 <div className="box stack">
 <Label>{tr("Mission gratuite du jour")}</Label>
 <h4>{tr(title)}</h4>
 <p>{tr(desc)}</p>
 {state.done?<div role="status" className="hint"><Check size={18}/> {tr("Mission validée. À demain !")}</div>:<Button disabled={busy} icon={false} style="secondary" onClick={()=>act('done')}>{tr("J’ai terminé la mission")}</Button>}
 <small> {language()==='en'?state.completed+' free mission'+(state.completed===1?'':'s')+' completed':state.completed+' mission'+(state.completed===1?'':'s')+' gratuite'+(state.completed===1?'':'s')+' validée'+(state.completed===1?'':'s')} {tr("· Nouvelle mission à minuit, heure de Paris. Accessible même sans rejoindre la liste.")}</small>
 </div>
 {error&&<p className="warn" role="alert">{error}</p>}
 </div>
}
export function PaymentOptions(){
 const {app,refresh,open}=ui()
 const [pending,wait]=useState(false),[error,err]=useState('')
 const cap=app.capacity,returning=location.hash==='#retour'
 const [checking,check]=useState(returning)
 useEffect(()=>{
  if(!returning||!app.whopTrial)return
  let ended=false,attempts=0,timer
  const verify=async()=>{
   try{await refresh()}catch{}
   if(ended)return
   if(++attempts<5)timer=setTimeout(verify,4500)
   else check(false)
  }
  timer=setTimeout(verify,1800)
  return ()=>{ended=true;clearTimeout(timer)}
 },[returning,app.whopTrial])
 const restore=async()=>{
  if(pending)return
  err('');wait(true)
  try{
   const r=await api('restore',{})
   await refresh()
   if(!r.linked)err(app.profile.viaWhop?tr("Aucun accès actif confirmé sur ce compte Whop. Vérifie ta commande avant de réessayer."):tr('Aucun accès actif confirmé pour cette adresse. Si tu as déjà souscrit, vérifie l’adresse de ton compte Whop avant de réessayer.'))
  }catch(e){err(e.message)}finally{wait(false)}
 }
 const restoreButton=app.whopTrial&&<button type="button" className="link" onClick={restore} disabled={pending}>{pending?tr('Vérification…'):tr('Retrouver mon abonnement Whop')}</button>
 useEffect(()=>{
  if(!cap.temporary&&!cap.full)return
  const verify=()=>{if(!document.hidden)refresh().catch(()=>err(tr('Actualise pour vérifier les places.')))}
  const tick=setInterval(verify,cap.temporary?30000:180000)
  window.addEventListener('focus',verify)
  return ()=>{clearInterval(tick);window.removeEventListener('focus',verify)}
 },[cap.temporary,cap.full])
 if(app.whopTrial&&(returning||app.profile.syncError||app.profile.phase||app.profile.viaWhop))return <>
 <Label>{tr("Ton abonnement")}</Label><h2>{checking?tr('Vérification en cours'):app.profile.phase==='closed'?tr('Abonnement terminé'):app.profile.phase==='refunded'?tr('Paiement remboursé'):tr('Vérifie ton accès')}</h2>
 <p>{checking?tr('On attend la confirmation de Whop. Ton accès s’ouvrira automatiquement.'):tr('Aucun nouvel achat n’est nécessaire pour vérifier ton abonnement. Si tu as déjà payé, ne règle pas une seconde fois.')}</p>
 {app.profile.manage&&<a className="link" href={manageLink(app.profile.manage)} target="_blank" rel="noopener noreferrer">{tr("Gérer sur Whop")}</a>}
 {!checking&&restoreButton}
 {error&&<p role="alert" className="warn">{error}</p>}</>
 if(cap.full)return <><QueuePanel/>{restoreButton}{error&&<p role="alert">{error}</p>}</>
 if(cap.temporary)return <div className="stack"><Label>{tr("Confirmation en cours")}</Label><h2>{tr("Une dernière")} <em>{tr("vérification.")}</em></h2><p>{tr("Les dernières places sont en cours de paiement. Tu n’as rien à payer ici. On vérifie les disponibilités automatiquement.")}</p><div className="hint"><Clock3 size={18}/> {tr("Chaque réservation provisoire dure au maximum 10 minutes.")}</div>{error&&<p role="alert">{error}</p>}</div>
 return <>
 <Label>{app.profile.trialUntil?tr('Fin de ton essai'):tr('Ton abonnement')}</Label><h2>{tr("Continue ton")} <em>{tr("ascension.")}</em></h2>
 {!!app.profile.trialUntil&&<p>{tr("Tes trois jours gratuits sont terminés. Rien n’a été prélevé. Retrouve ton parcours en choisissant un abonnement.")}</p>}
 {cap.rank>0&&<div className="hint">{tr("Les inscriptions ont rouvert. Tu décides si tu souhaites t’abonner.")}<button className="link" onClick={async()=>{await api('queue',{action:'leave'});await refresh()}}>{tr("Quitter la liste")}</button></div>}
 {app.whopTrial?<><h3>{tr("0 € pendant 3 jours")}</h3><p>{tr("Puis")} <b>{tr("3,99 € TTC tous les 30 jours")}</b>{tr(", sauf si tu résilies avant la fin de l’essai sur Whop. Renouvellement automatique. Whop te demandera un moyen de paiement.")}</p></>:<><h3>{tr("3,99 €")} <small>{tr("TTC tous les 30 jours")}</small></h3><p>{tr("Sport, Business et Total. Renouvellement automatique, résiliation possible à tout moment. Ton accès démarre dès confirmation du paiement par Whop.")}</p></>}
 {app.sales?<form className="stack" onSubmit={async e=>{
  e.preventDefault();if(pending)return
  err('');wait(true)
  try{
   const r=await api('checkout',{agree:true})
   if(r.capacity||r.linked){await refresh();return}
   if(!r.url)throw Error(tr('Le lien est indisponible. Actualise ton accès.'))
   location.assign(r.url)
  }catch(e){err(e.message)}finally{wait(false)}
 }}><label className="check"><input type="checkbox" required/><span>{tr("J’accepte les")} <button type="button" className="link" onClick={()=>open('legal','CGV')}>{tr("CGV")}</button> {tr("et demande expressément l’accès dès la confirmation sur Whop, avant la fin du délai de rétractation.")}</span></label>
 {error&&<p role="alert" className="warn">{error}</p>}
 <Button disabled={pending}>{pending?tr('Vérification en cours…'):tr('Continuer vers le paiement Whop')}</Button></form>:<p>{tr("Les inscriptions sont fermées.")}</p>}
 {restoreButton}
 </>
}
