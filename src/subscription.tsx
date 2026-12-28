import React from 'react'
import {ArrowUpRight,Check,ChevronRight,CreditCard} from 'lucide-react'
import {tr,locale,language} from './locale.js'
import {Button,Label,ui} from './ui'
import {manageLink} from './contact.js'
import './subscription.css'

export function Checkout({small=false}){
 return <a className={'buyDirect whopOrder'+(small?' mini':' planEntry')} href="/abonnement" rel="nofollow">
  {small?tr('S’abonner'):tr('S’abonner avec Whop')}<ArrowUpRight size={small?16:21} aria-hidden="true"/>
 </a>
}
export function ExitTest(){
 return <div className="testExit"><small>{language()==='fr'?'Mode test privé · sans abonnement':'Private test · no subscription'}</small><Checkout/>
 <form action="/lock" method="post"><button type="submit">{language()==='fr'?'Quitter le test':'Exit test'}</button></form></div>
}
export function SubscriptionLink({compact=false}){
 const {open,app}=ui()
 if(app.local&&app.sales&&app.whopLogin&&app.offerVersion)return <Checkout/>
 return <button type="button" className="planEntry" onClick={()=>open('subscription')}>{tr('Voir l’abonnement')}<ChevronRight size={17}/></button>
}

export function PlanTerms(){
 return <div className="planTerms">
  <div className="planPrice"><strong>{tr('3,99 €')}</strong><span>{tr('TTC tous les 30 jours')}</span></div>
  <small>{tr('Renouvellement automatique. Résilie quand tu veux sur Whop.')}</small>
 </div>
}

export function PlanAction({dialog=false}){
 const {app,open,replace}=ui()
 const enter=name=>dialog?replace(name):open(name)
 const active=app.offer||app
 if(active.local&&active.sales&&active.whopLogin&&active.offerVersion){
  return <Checkout/>
 }
 if(active.private||active.local||!active.sales)return <div className="planClosed">
  <small>{app.private?tr('Accès privé · Aucun paiement'):tr("Les nouvelles souscriptions sont fermées sur ce site.")}</small>
  {active.whopLogin&&!active.private&&<>
   <a className="btn secondary whopConnect" href="/connexion">{tr("Déjà abonné ? Connexion Whop")}<ArrowUpRight size={18}/></a>
   <small>{tr("Whop confirme ton identité et ton accès. Aucun paiement à la connexion.")}</small>
  </>}
 </div>
 if(app.capacity.full)return <Button onClick={()=>enter('signup')}>{tr('Voir la liste d’attente')}</Button>
 if(app.capacity.temporary)return <small>{tr('Les dernières places sont en cours de réservation. Réessaie dans quelques minutes.')}</small>
 return <Button onClick={()=>enter('signup')}>{tr('S’abonner avec Whop')}</Button>
}

export function Subscription({lost=false}={}){
 const {app,open,close,replace,leaveDiscovery}=ui(),a=app.profile
 const account=!app.local&&a
 const available=app.offer?.sales||(!app.private&&app.sales&&(!app.local||!!app.offerVersion))

 if(account)return <div className="stack planSheet">
  <Label>COMEBACK</Label><h2>{tr('Mon abonnement')}</h2>
  {app.private?<ExitTest/>:<>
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
  {lost&&<small role="alert">{language()==='fr'?'Ce navigateur ne conserve pas tes réponses. Tu devras les saisir après la connexion.':'Your browser cannot save your answers. Fill them in again after sign-in.'}</small>}
  <ul className="planPerks">
   {[...(language()==='fr'?['Séances de sport personnalisées','Chronomètre guidé','Série et progression']:['Personalized workouts','Guided timer','Streak and progress'])].map(t=><li key={t}><Check size={17} aria-hidden="true"/>{t}</li>)}
  </ul>
  <PlanTerms/>
  {available&&(app.whopTrial||app.offer?.whopTrial)&&<p>{tr('À la confirmation sur Whop, tu paies 0 € pendant 3 jours. Un moyen de paiement est demandé. Résilie avant la fin de l’essai pour éviter le premier débit.')}</p>}
  <button className="link" type="button" onClick={()=>open('legal','CGV')}>{tr("Conditions de vente et remboursement")}</button>
  <PlanAction dialog/>
  {app.local&&a?.state&&<button className="link" onClick={close}>{tr('Retour à ma journée')}</button>}
  {available&&!app.offerVersion&&<button className="link" onClick={()=>replace('login')}>{tr('J’ai déjà un compte')}</button>}
  <div className="planHelp"><button type="button" onClick={()=>replace('legal','Support')}>{tr('Support')}</button>
   <button type="button" onClick={()=>replace('legal','Résilier votre contrat')}>{tr('Résilier votre contrat')}</button></div>
 </div>
}

export function SignInResult({status}){
 const {close,replace,app}=ui()
 if(status==='#retour')return <div className="stack planSheet">
  <h2>{language()==='fr'?'Retrouve ton programme':'Access your plan'}</h2>
  <p>{language()==='fr'?'Utilise le compte Whop de ta commande pour vérifier ton abonnement.':'Verify your subscription with the Whop account used at checkout.'}</p>
  <a className="btn" href="/connexion">{tr('Se connecter avec Whop')}</a>
 </div>
 if(status==='#achat-indisponible')return <div className="stack planSheet">
  <Label>COMEBACK</Label><h2>{tr('Commande indisponible')}</h2>
  <p>{tr('L’offre a changé, les places sont prises ou Whop ne répond pas. Aucun paiement lancé.')}</p>
  <Button onClick={()=>replace('subscription')}>{tr('Voir l’abonnement')}</Button>
  <a className="link" href="/connexion">{tr("Déjà abonné ? Connexion Whop")}</a>
 </div>
 const absent=status==='#sans-abonnement',cancelled=status==='#connexion-annulee'
 return <div className="stack planSheet">
  <Label>COMEBACK · WHOP</Label>
  <h2>{absent?tr("Aucun abonnement actif"):cancelled?tr("Connexion annulée"):tr("Connexion interrompue")}</h2>
  <p>{absent?tr("Aucun essai ni abonnement COMEBACK actif sur ce compte Whop. Si tu as déjà souscrit, vérifie l’adresse associée à ta commande."):tr("Aucun paiement lancé. Tu peux te reconnecter avec le compte Whop utilisé pour COMEBACK.")}</p>
  {app.local&&app.offerVersion&&app.sales&&!absent&&<Checkout/>}{absent&&app.sales&&<Checkout/>}
  {absent&&<a className="btn" href={manageLink(null)}>{tr('Voir mes commandes Whop')}<ArrowUpRight size={18}/></a>}
  <a className="btn secondary" href="/connexion">{tr("Se connecter avec Whop")}</a>
  <div className="planHelp"><button className="link" onClick={close}>{tr('Retour')}</button>
   <button className="link" onClick={()=>replace('legal','Support')}>{tr('Support')}</button></div>
 </div>
}
