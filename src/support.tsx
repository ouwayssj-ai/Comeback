import React from 'react'
import {tr} from './locale.js'
import {contact,manageLink,draftLink} from './contact.js'
import {ui,Label} from './ui'
import {ArrowUpRight,Mail} from 'lucide-react'

export const supportActions=['Résilier votre contrat','Renoncer au contrat ici','Remboursement','Support']
export function Contact({info}:any){
 const support=info?.support||contact.support
 return <p className="supportSignature"><b>{info?.director||contact.director}</b> · COMEBACK<br/><a className="link" href={'mailto:'+support}>{support}</a></p>
}
export function Policy({kind}:any){
 if(kind==='Résiliation')return <>
  <p>{tr('Tu peux résilier à tout moment. Confirme avant la fin de l’essai de trois jours pour éviter le premier débit de 3,99 € TTC, ou avant la prochaine échéance pour éviter le renouvellement de 30 jours.')}</p>
  <p>{tr('L’accès reste normalement ouvert jusqu’à la fin de la période en cours. Vérifie la date affichée par Whop et conserve sa confirmation. Supprimer l’application ne résilie pas ton abonnement.')}</p>
 </>
 if(kind==='Rétractation')return <>
  <p>{tr('Pour un abonnement souscrit à distance, un consommateur dispose en principe de 14 jours à compter de la conclusion du contrat pour se rétracter sans motif. Les trois jours d’essai ne réduisent pas ce délai.')}</p>
  <p>{tr('Envoie ta décision avant l’expiration du délai. En cas de rétractation valable, les sommes dues sont remboursées sous 14 jours à compter de la notification, par le moyen de paiement initial sauf accord exprès contraire. Les droits plus favorables restent applicables.')}</p>
 </>
 if(kind==='Remboursement')return <>
  <p>{tr('La résiliation seule ne rembourse pas automatiquement les périodes déjà facturées. Aucun remboursement commercial systématique n’est prévu en dehors de tes droits légaux et des protections applicables sur Whop.')}</p>
  <p>{tr('Tu conserves notamment tes droits en cas de rétractation, de défaut de conformité, d’absence de fourniture, de débit en double ou de paiement non autorisé. Une demande de remboursement ne désactive pas le renouvellement.')}</p>
  <p>{tr('Pour un problème de facturation, ouvre la commande dans Whop. Tu peux aussi saisir son centre de résolution. Pour l’accès à COMEBACK, contacte directement le support ci-dessous.')}</p>
 </>
 return <p>{tr('Précise ce qui bloque et l’appareil utilisé. Pour un achat, indique la date et la référence de commande. Ne communique ni mot de passe, ni code de secours, ni coordonnées bancaires.')}</p>
}

export function Portal({kind}:any){
 const {app}=ui()
 if(!['Résiliation','Remboursement'].includes(kind))return null
 const cancel=kind==='Résiliation'
 return <div className="stack supportPortal">
  <a className="btn" target="_blank" rel="noopener noreferrer" href={manageLink(cancel?app.profile?.manage:null)}>{cancel?tr('Gérer la résiliation sur Whop'):tr('Voir mes commandes Whop')}<ArrowUpRight size={19}/></a>
  <small>{cancel?tr('Utilise l’adresse de paiement. Sélectionne COMEBACK dans tes commandes, choisis Annuler l’abonnement et confirme sur Whop.'):tr('Connecte-toi avec l’adresse utilisée lors du paiement et sélectionne COMEBACK.')}</small>
 </div>
}
export function SupportLinks({omit=''}){
 const {replace}=ui()
 return <div className="supportLinks">{supportActions.filter(k=>k!==omit).map(k=><button type="button" className="link" key={k} onClick={()=>replace('legal',k)}>{tr(k)}</button>)}</div>
}

export function EmailRequest({kind,info}:any){
 const text=kind==='Rétractation'?tr('Je vous notifie ma rétractation du contrat d’abonnement COMEBACK.'):
  kind==='Résiliation'?tr('Je demande la résiliation de mon abonnement COMEBACK avant son prochain renouvellement. Merci de me confirmer la date de fin.'):
  kind==='Remboursement'?tr('Je demande l’examen du remboursement de mon paiement COMEBACK pour le motif suivant…'):tr('J’ai besoin d’aide pour utiliser COMEBACK.')
 const details=kind==='Support'?'':tr('\n\nNom et prénom…\nAdresse e-mail de la commande…\nDate de souscription…\nRéférence de commande…')
 return <>
 <a className="link" href={draftLink(info?.support||contact.support,tr(kind),text+details)}><Mail size={18}/>{kind==='Rétractation'?tr('Préparer mon e-mail de rétractation'):tr('Écrire au support')}</a>
 <small>{tr('Un brouillon s’ouvre dans ta messagerie. Complète-le, envoie-le puis garde une copie. Si rien ne s’ouvre, utilise l’adresse ci-dessous.')}</small>
 {kind==='Rétractation'&&<p>{text}</p>}
 </>
}

export function HelpPage({name}:any){
 const kind=name==='Renoncer au contrat ici'?'Rétractation':name==='Résilier votre contrat'?'Résiliation':name
 return <div className="stack law publicHelp"><Label>COMEBACK</Label><h2>{tr(name)}</h2>
 {name==='Mentions légales'?<>
  <h4>{tr('Édition et assistance')}</h4><Contact/>
  <h4>{tr('Hébergement')}</h4><p>{contact.host}</p>
  <h4>{tr('Propriété intellectuelle')}</h4>
  <p>{tr('Tes notes et tes contenus restent les tiens. Les textes et les illustrations du site appartiennent à leurs titulaires respectifs. Les composants tiers restent soumis à leurs licences.')}</p>
 </>:<>
  {kind==='Support'&&<p>{tr('La découverte sur ce site est gratuite. Elle ne crée aucun abonnement. Si tu as déjà souscrit sur Whop, tu peux gérer ta commande ici.')}</p>}
  <Policy kind={kind}/><Portal kind={kind}/>
  <EmailRequest kind={kind}/><Contact/>
 </>}
 <SupportLinks omit={name}/>
 </div>
}
