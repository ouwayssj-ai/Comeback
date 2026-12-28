import React from 'react'
import {ArrowUpRight,Check,ChevronRight,CreditCard,LockKeyhole} from 'lucide-react'
import {tr,locale} from './locale.js'
import {Button,Label,ui} from './ui'
import {manageLink} from './contact.js'
import './subscription.css'

// The public preview and a confirmed Whop trial have different billing rules.
// Only an authenticated account can get a checkout URL from the Worker.
export function SubscriptionLink({compact=false}){
 const {open}=ui()
 return <button type="button" className={'planEntry'+(compact?' compact':'')} onClick={()=>open('subscription')}>
  <CreditCard size={19} aria-hidden="true"/>
  <span>{tr('Voir l’abonnement')}</span>
  <b>{tr('3,99 €')} <span>{tr('/ 30 j')}</span></b><ChevronRight size={17} aria-hidden="true"/>
 </button>
}

export function PlanTerms(){
 return <div className="planTerms">
  <div className="planPrice"><strong>{tr('3,99 €')}</strong><span>{tr('TTC tous les 30 jours')}</span></div>
  <small>{tr('Renouvellement automatique. Résilie quand tu veux sur Whop.')}</small>
 </div>
}

export function PlanAction({dialog=false}){
 const {app,open,replace,leaveDiscovery}=ui()
 const enter=name=>app.offer?leaveDiscovery(name):dialog?replace(name):open(name)
 const active=app.offer||app
 if(active.private||active.local||!active.sales)return <div className="planClosed">
  <button type="button" className="btn" disabled><LockKeyhole size={17}/>{tr('S’abonner avec Whop')}</button>
  <small>{app.private?tr('Accès privé · Aucun paiement'):tr('Paiement indisponible pour le moment.')}</small>
 </div>
 if(app.capacity.full)return <Button onClick={()=>enter('signup')}>{tr('Voir la liste d’attente')}</Button>
 if(app.capacity.temporary)return <small>{tr('Les dernières places sont en cours de réservation. Réessaie dans quelques minutes.')}</small>
 return <Button onClick={()=>enter('signup')}>{tr('S’abonner avec Whop')}</Button>
}

export function Subscription(){
 const {app,close,replace,leaveDiscovery}=ui(),a=app.profile
 const account=!app.local&&a
 const available=app.offer?.sales||(!app.local&&!app.private&&app.sales)
 const choose=()=>{
  close()
  requestAnimationFrame(()=>document.getElementById('parcours')?.focus())
 }
 if(account)return <div className="stack planSheet">
  <Label>COMEBACK</Label><h2>{tr('Mon abonnement')}</h2>
  {app.private?<p>{tr('Accès privé · Aucun paiement')}</p>:<>
   {a.access&&a.cancelAtEnd&&a.endsAt?<p>{tr('Renouvellement arrêté. Accès jusqu’au ')}{new Date(a.endsAt).toLocaleString(locale())}</p>:
    a.access&&a.phase==='trial'?<p>{tr('Essai Whop jusqu’au ')}{new Date(a.endsAt).toLocaleString(locale())}{tr('. Ensuite, 3,99 € TTC tous les 30 jours sauf résiliation avant cette date.')}</p>:
    a.access&&a.paid?<PlanTerms/>:<p>{tr('Ferme cette fenêtre pour retrouver les options de ton compte.')}</p>}
   {a.manage&&<a className="btn" href={manageLink(a.manage)} target="_blank" rel="noopener noreferrer">{tr('Gérer sur Whop')}<ArrowUpRight size={18}/></a>}
   <button className="link" onClick={()=>replace('legal','Résilier votre contrat')}>{tr('Résilier votre contrat')}</button>
  </>}
  <Button style="secondary" onClick={close}>{tr('Retour à mon compte')}</Button>
 </div>
 return <div className="stack planSheet">
  <Label>{tr('Abonnement COMEBACK')}</Label>
  <h2>{tr('Accès complet')}</h2>
  <ul className="planPerks">
   {[tr('Sport, Business ou les deux'),tr('Missions adaptées à ton planning'),tr('Suivi de tes séances et de tes projets')].map(t=><li key={t}><Check size={17} aria-hidden="true"/>{t}</li>)}
  </ul>
  <PlanTerms/>
  {app.local&&<p>{tr('Après 3 jours sans carte, l’abonnement est nécessaire pour continuer ton parcours personnalisé.')}</p>}
  {available&&(app.whopTrial||app.offer?.whopTrial)&&<p>{tr('À la confirmation sur Whop, tu paies 0 € pendant 3 jours. Un moyen de paiement est demandé. Résilie avant la fin de l’essai pour éviter le premier débit.')}</p>}
  <PlanAction dialog/>
  {app.local&&!a&&<Button style="secondary" onClick={choose}>{tr('Essayer 3 jours sans carte')}</Button>}
  {app.local&&a&&<button className="link" onClick={close}>{tr('Retour à ma journée')}</button>}
  {available&&<button className="link" onClick={()=>app.offer?leaveDiscovery('login'):replace('login')}>{tr('J’ai déjà un compte')}</button>}
  <div className="planHelp"><button type="button" onClick={()=>replace('legal','Support')}>{tr('Support')}</button>
   <button type="button" onClick={()=>replace('legal','Résilier votre contrat')}>{tr('Résilier votre contrat')}</button></div>
 </div>
}
