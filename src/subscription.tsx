import React,{useState} from 'react'
import {ArrowUpRight,Check,ChevronRight,CreditCard} from 'lucide-react'
import {storefront} from './discovery.js'
import {tr,locale,language} from './locale.js'
import {Button,Label,ui,api} from './ui'
import {manageLink} from './contact.js'
import './subscription.css'

// The public preview and a confirmed Whop trial have different billing rules.
// Only an authenticated account can get a checkout URL from the Worker.
export function ExitTest(){
 return <form action="/lock" method="post"><button className="planEntry" type="submit"><CreditCard size={19}/>{language()==='fr'?'Quitter le test et voir l’offre Whop':'Exit test and view Whop offer'}<ChevronRight size={17}/></button></form>
}
export function SubscriptionLink({compact=false}){
 const {open,app}=ui()
 return <button type="button" className={'planEntry'+(compact?' compact':'')} onClick={()=>open('subscription')}>
  <CreditCard size={19} aria-hidden="true"/>
  <span>{app.local&&app.sales&&app.offerVersion?tr('S’abonner avec Whop'):tr('Voir l’abonnement')}</span>
  <b>{tr('3,99 €')} <span>{tr('/ 30 j')}</span></b><ChevronRight size={17} aria-hidden="true"/>
 </button>
}

export function PlanTerms(){
 return <div className="planTerms">
  <div className="planPrice"><strong>{tr('3,99 €')}</strong><span>{tr('TTC tous les 30 jours')}</span></div>
  <small>{tr('Renouvellement automatique. Résilie quand tu veux sur Whop.')}</small>
 </div>
}

function WhopOrder(){
 const {app,open}=ui()
 const [busy,wait]=useState(false),[error,show]=useState('')
 const pay=async event=>{
  event.preventDefault()
  if(busy)return
  wait(true);show('')
  try{
   const {url}=await api('buy',{agree:true,version:app.offerVersion})
   const target=new URL(url)
   if(target.origin!=='https://api.whop.com'||target.pathname!=='/oauth/authorize')throw Error(tr('Connexion interrompue. Réessaie.'))
   location.assign(target.href)
  }catch(e){show(e.message);wait(false)}
 }
 return <form className="whopOrder" onSubmit={pay}>
  <p>{tr('Seule la confirmation sur Whop crée ton abonnement. Après ta commande, reviens ici et choisis Connexion Whop.')}</p>
  <div className="planHelp">
   <button type="button" onClick={()=>open('legal','Mentions légales')}>{tr('Mentions légales')}</button>
   <button type="button" onClick={()=>open('legal','Confidentialité')}>{tr('Confidentialité')}</button>
  </div>
  <label className="shopConsent"><input type="checkbox" required/>
   <span>{tr('J’accepte les CGV et je demande l’accès immédiat dès confirmation sur Whop. Je conserve mes droits légaux.')}</span>
  </label>
  <Button disabled={busy} type="submit">{busy?tr('Vérification…'):tr('Acheter avec Whop')}</Button>
  {error&&<p role="alert" className="warn">{error}</p>}
  <a className="link" href="/connexion">{tr("Déjà abonné ? Connexion Whop")}</a>
 </form>
}

export function PlanAction({dialog=false}){
 const {app,open,replace,leaveDiscovery}=ui()
 const enter=name=>app.offer?leaveDiscovery(name):dialog?replace(name):open(name)
 const active=app.offer||app
 if(active.local&&active.sales&&active.whopLogin&&active.offerVersion){
  return dialog?<WhopOrder/>:<Button onClick={()=>open('subscription')}>{tr('S’abonner')}</Button>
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
 const choose=()=>{
  close()
  requestAnimationFrame(()=>document.getElementById('parcours')?.focus())
 }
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
  {app.local&&!storefront(app)&&<p>{tr('Après 3 jours sans carte, l’abonnement est nécessaire pour continuer ton parcours personnalisé.')}</p>}
  {available&&(app.whopTrial||app.offer?.whopTrial)&&<p>{tr('À la confirmation sur Whop, tu paies 0 € pendant 3 jours. Un moyen de paiement est demandé. Résilie avant la fin de l’essai pour éviter le premier débit.')}</p>}
  <button className="link" type="button" onClick={()=>open('legal','CGV')}>{tr("Conditions de vente et remboursement")}</button>
  <PlanAction dialog/>
  {app.local&&!storefront(app)&&!a&&<Button style="secondary" onClick={choose}>{tr('Essayer 3 jours sans carte')}</Button>}
  {app.local&&a?.state&&<button className="link" onClick={close}>{tr('Retour à ma journée')}</button>}
  {available&&!app.offerVersion&&<button className="link" onClick={()=>app.offer?leaveDiscovery('login'):replace('login')}>{tr('J’ai déjà un compte')}</button>}
  <div className="planHelp"><button type="button" onClick={()=>replace('legal','Support')}>{tr('Support')}</button>
   <button type="button" onClick={()=>replace('legal','Résilier votre contrat')}>{tr('Résilier votre contrat')}</button></div>
 </div>
}

export function SignInResult({status}){
 const {close,replace,app}=ui()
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
  {absent&&app.offerVersion&&app.sales&&<Button onClick={()=>replace('subscription')}>{tr('S’abonner')}</Button>}
  {absent&&<a className="btn" href={manageLink(null)}>{tr('Voir mes commandes Whop')}<ArrowUpRight size={18}/></a>}
  <a className="btn secondary" href="/connexion">{tr("Se connecter avec Whop")}</a>
  <div className="planHelp"><button className="link" onClick={close}>{tr('Retour')}</button>
   <button className="link" onClick={()=>replace('legal','Support')}>{tr('Support')}</button></div>
 </div>
}
