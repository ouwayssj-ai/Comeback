import React,{useState} from 'react'
import {tr} from './locale.js'
import {privacyTexts} from './privacy.js'
import {contact,manageLink,draftLink} from './contact.js'
import {api,ui,Label,Button,Field,saveFile} from './ui'
import {ArrowUpRight,Mail} from 'lucide-react'

export const supportActions=['Résilier votre contrat','Renoncer au contrat ici','Remboursement','Support']
export function Contact({info}:any){
 const {app}=ui()
 const signed=info||app.info||contact
 const support=signed.support||contact.support
 return <p className="supportSignature"><b>{signed.director||contact.director}</b> · COMEBACK<br/><a className="link" href={'mailto:'+support}>{support}</a></p>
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
  <p>{tr("Pour une demande de geste commercial, écris-nous dans les trois jours suivant le débit concerné. Chaque demande est examinée individuellement. Cette limite ne s’applique jamais à tes droits légaux ni aux protections de Whop.")}</p>
  <p>{tr('Tu conserves notamment tes droits en cas de rétractation, de défaut de conformité, d’absence de fourniture, de débit en double ou de paiement non autorisé. Une demande de remboursement ne désactive pas le renouvellement.')}</p>
  <p>{tr("Le délai légal de rétractation est en principe de 14 jours à compter du contrat. Les trois jours pour solliciter un geste commercial ne le réduisent pas.")}</p>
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

export function PublicNotice({kind}){
 const [step,go]=useState(false),[busy,wait]=useState(false),[receipt,show]=useState(''),[error,alert]=useState('')
 const [form,set]=useState({name:'',email:'',reference:'',note:''})
 const field=k=>({value:form[k],onChange:e=>set({...form,[k]:e.target.value})})
 const submit=async e=>{
  e.preventDefault()
  if(busy||receipt)return
  if(!step){go(true);return}
  wait(true);alert('')
  try{
   const result=await api('notice',{...form,kind,confirm:true})
   if(!result.receipt)throw Error(tr('Réponse indisponible. Réessaie dans un instant.'))
   show(result.receipt)
  }catch(e){alert(e.message)}finally{wait(false)}
 }
 if(receipt)return <div className="box stack" role="status">
  <h4>{tr('Demande enregistrée')}</h4>
  <p className="pre">{receipt}</p>
  <small>{tr("Ce reçu confirme la date et le contenu de ta demande. La date de fin ou la décision de remboursement sera confirmée séparément. Télécharge ce reçu avant de fermer la page.")}</small>
  <Button onClick={()=>saveFile(new Blob([receipt],{type:'text/plain;charset=utf-8'}),'COMEBACK-demande.txt')}>{tr('Télécharger l’accusé')}</Button>
 </div>
 return <form className="stack box" onSubmit={submit}>
  <h4>{step?tr('Vérifie ta demande'):tr("Envoyer ma demande en ligne")}</h4>
  {step?<><p><b>{tr(kind)} · COMEBACK</b><br/>{form.name}<br/>{form.email}<br/>{form.reference}</p>
   <p className="pre">{form.note}</p>
   <button type="button" className="link" disabled={busy} onClick={()=>go(false)}>{tr('Modifier')}</button>
  </>:<>
   <Field required label={tr('Nom et prénom')} autoComplete="name" maxLength={100} {...field('name')}/>
   <Field type="email" required label={tr('Adresse e-mail')} autoComplete="email" maxLength={254} {...field('email')}/>
   <Field required label={tr("Référence Whop ou date de souscription")} maxLength={120} {...field('reference')}/>
   <label>{tr("Précisions facultatives")}<textarea maxLength={800} {...field('note')}/></label>
   <small>{tr("Ces informations servent au traitement de ta demande. N’indique aucune donnée bancaire. Un accusé sera disponible au téléchargement.")}</small>
  </>}
  {error&&<p role="alert" className="warn">{error}</p>}
  <Button type="submit" disabled={busy}>{busy?tr('Un instant…'):!step?tr('Vérifier ma demande'):kind==='Rétractation'?tr('Confirmer la rétractation'):kind==='Résiliation'?tr('Confirmer ma résiliation'):tr('Envoyer ma demande')}</Button>
 </form>
}

function PrivacyInfo({info}:any){
 // Only translate unmodified template paragraphs. Custom text stays verbatim.
 function paragraphs(field:string){
  const standard=privacyTexts[field],value=info?.[field]||standard
  return value.split(/\n\n/).map((part,i)=><p key={i} className="pre">{value===standard?tr(part):part}</p>)
 }
 return <>
  <h4>{tr('Accès et conservation des données')}</h4><p>{document.documentElement.lang==='fr'?'Pour reprendre ton programme après la connexion, tes réponses sont disponibles dans cet onglet pendant 24 heures au maximum.':'To resume your program after signing in, your answers are available in this tab for up to 24 hours.'}</p>{paragraphs('data')}
  <a className="link" href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noreferrer">{tr('Adresser une réclamation à la CNIL')}</a>
  <h4>{tr('Prestataires et transferts de données')}</h4>{paragraphs('transfers')}
  <p>{tr('En savoir plus sur les transferts')} · <a className="link" target="_blank" rel="noreferrer" href="https://www.cloudflare.com/cloudflare-customer-dpa/">Cloudflare</a> · <a className="link" target="_blank" rel="noreferrer" href="https://whop.com/privacy/">Whop</a> · <a className="link" target="_blank" rel="noreferrer" href="https://policies.google.com/privacy/frameworks?hl=fr">Google</a></p>
 </>
}
export function Seller({terms=false,privacy=false}){
 const {app}=ui(),f=app.info
 if(!f?.company||app.private)return privacy?<PrivacyInfo info={null}/>:null
 return <>
  <h4>{tr('Vendeur')}</h4>
  <p className="pre">{f.company} · {f.form}<br/>{f.address}<br/>{f.register}<br/>{f.vat}<br/>{f.phone} · {f.support}</p>
  {privacy?<PrivacyInfo info={f}/>:<>
   <h4>{tr('Médiation')}</h4>
   <p>{tr('Pour obtenir de l’aide, écris au support. Si ta réclamation écrite ne permet pas de résoudre le litige, tu peux saisir gratuitement le médiateur indiqué ci-dessous.')}</p><p className="pre">{f.mediator}</p>
   {terms&&<div className="box"><h4>{tr('Garantie légale de conformité')}</h4><p className="pre">{f.guarantee}</p></div>}
  </>}
 </>
}
export function Terms(){
 const {open,app}=ui(),f=app.info||{}
 return <div className="stack law publicHelp">
  <Label>COMEBACK</Label><h2>{tr('Conditions générales de vente')}</h2>
  <Seller terms/>
  <h4>{tr("Service et accès")}</h4>
  <p>{tr("COMEBACK propose un programme sportif personnalisé, un planning et un suivi de progression dans un navigateur récent connecté à Internet. Les rappels dépendent des autorisations de l’appareil. Aucun résultat sportif n’est garanti.")}</p>
  <p>{tr("Le questionnaire et l’aperçu sont gratuits. La confirmation sur Whop active l’abonnement. La connexion à Whop permet de retrouver un abonnement déjà souscrit.")}</p>
  <h4>{tr('Offre et prix')}</h4>
  <p>{tr("Pour l’offre avec essai sur Whop, vérifie le prix, le moyen de paiement et la date de renouvellement avant de confirmer. L’essai de trois jours coûte 0 €. Sans résiliation, Whop prélève ensuite 3,99 € TTC tous les 30 jours. L’accès commence dès confirmation de l’abonnement.")}</p>
  <h4>{tr('Résiliation et remboursements')}</h4>
  <Policy kind="Résiliation"/>
  <button type="button" className="link" onClick={()=>open('legal','Résilier votre contrat')}>{tr('Résilier votre contrat')}</button>
  <h4>{tr('Rétractation')}</h4><Policy kind="Rétractation"/>
  <p>{tr("Si tu as expressément demandé que le service commence avant la fin du délai et que les conditions légales sont réunies, un montant proportionnel au service déjà fourni peut rester dû.")}</p>
  <button type="button" className="link" onClick={()=>open('legal','Renoncer au contrat ici')}>{tr('Renoncer au contrat ici')}</button>
  <h4>{tr('Modèle de rétractation')}</h4>
  <p>{tr('À l’attention de')} {f.company||contact.director} · {f.address&&f.address+' · '}{f.support||contact.support}<br/>{tr('Je vous notifie ma rétractation du contrat d’abonnement COMEBACK.')} {tr("Indique ton nom, ton adresse, la date de souscription, la référence et la date de la demande. Signe si tu utilises un courrier papier.")}</p>
  <h4>{tr('Remboursement')}</h4><Policy kind="Remboursement"/>
  <button type="button" className="link" onClick={()=>open('legal','Remboursement')}>{tr('Remboursement')}</button>
  {(!f.company||app.private)&&<><h4>{tr('Garantie légale de conformité')}</h4>
  <p>{tr('Le vendeur répond des défauts de conformité du service pendant la fourniture continue. Le consommateur peut notamment obtenir la mise en conformité sans frais, puis dans les cas prévus par la loi une réduction du prix ou la résolution du contrat. Les mises à jour nécessaires au maintien de la conformité sont incluses.')}</p></>}
  <h4>{tr('Support')}</h4><Contact/>
  <button className="link" onClick={()=>window.print()}>{tr('Imprimer ou enregistrer en PDF')}</button>
 </div>
}
export function HelpPage({name}:any){
 const {app}=ui()
 if(name==='CGV')return <Terms/>
 const kind=name==='Renoncer au contrat ici'?'Rétractation':name==='Résilier votre contrat'?'Résiliation':name
 return <div className="stack law publicHelp"><Label>COMEBACK</Label><h2>{tr(name)}</h2>
 {name==='Mentions légales'?<>
  <Seller/><h4>{tr('Édition et assistance')}</h4><Contact/>
  <h4>{tr('Hébergement')}</h4><p>{app.info?.host||contact.host}</p>
  <h4>{tr('Propriété intellectuelle')}</h4>
  <p>{tr('Tes notes et tes contenus restent les tiens. Les textes et les illustrations du site appartiennent à leurs titulaires respectifs. Les composants tiers restent soumis à leurs licences.')}</p>
 </>:<>
  {kind==='Support'&&<p>{tr('La découverte sur ce site est gratuite. Elle ne crée aucun abonnement. Si tu as déjà souscrit sur Whop, tu peux gérer ta commande ici.')}</p>}
  <Policy kind={kind}/><Portal kind={kind}/>
  {app.whopLogin&&kind!=='Support'&&<PublicNotice kind={kind}/> }
  <EmailRequest kind={kind}/><Contact/>
 </>}
 <SupportLinks omit={name}/>
 </div>
}
