import {Contact,Portal,Policy,EmailRequest} from './support'
import {contact} from './contact.js'
import {tr,locale} from './locale.js'
import React,{useState} from 'react'
import {api,ui,Button,Field,Label,saveFile} from './ui'
export function Legal({name}:any){
 const {app,open,refresh}=ui(),a=app.profile,f={...contact,...app.info}
 const [check,set]=useState(false),[receipt,show]=useState(''),[content,body]=useState(''),[customer,who]=useState(''),[busy,wait]=useState(false)
 const [checking,verify]=useState(false),[checked,done]=useState(false),[mailFailed,failed]=useState(false),[error,alert]=useState('')
 const checkRenewal=async()=>{
  if(checking)return
  verify(true);done(false);alert('')
  try{
   // Reload the linked membership directly from Whop, bypassing the short read cache.
   await api('restore',{})
   await refresh()
   done(true)
  }catch(e){alert(e.message)}finally{verify(false)}
 }
 const kind=name==='Renoncer au contrat ici'?'Rétractation':name==='Résilier votre contrat'?'Résiliation':name
 const print=k=>f[k]||tr('À renseigner par l’éditeur')
 const ticket=['Résiliation','Rétractation','Remboursement','Support'].includes(kind)
 const identity=<><h4>{tr("Éditeur et interlocuteur du service")}</h4><p>{print('company')} · {print('form')}<br/>{print('address')}<br/>{print('register')}<br/>{print('vat')}</p><p>{print('phone')} · {f.support?<a className="link" href={'mailto:'+f.support}>{f.support}</a>:print('support')}</p></>
 const cancel=<><h4>{tr("Résiliation et remboursements")}</h4>
 <Policy kind="Résiliation"/><button className="link" onClick={()=>open('legal','Résilier votre contrat')}>{tr("Résilier votre contrat")}</button>
 <Policy kind="Remboursement"/><button className="link" onClick={()=>open('legal','Remboursement')}>{tr('Remboursement')}</button>
 <h4>{tr("Rétractation")}</h4><Policy kind="Rétractation"/>
 <button className="link" onClick={()=>open('legal','Renoncer au contrat ici')}>{tr("Renoncer au contrat ici")}</button>
 <h4>{tr("Modèle de rétractation")}</h4><p>{tr("À l’attention de")} {print('company')}, {print('address')}, {print('support')}{tr(". Je vous notifie ma rétractation du contrat d’abonnement COMEBACK souscrit le [date]. Nom, adresse et e-mail du consommateur, référence du contrat, date de la demande et signature si envoi papier.")}</p></>
 async function submit(e){
  e.preventDefault();if(busy||receipt)return;if(!check){set(true);return}
  wait(true);alert('')
  try{const r=await api('ticket',{kind,confirm:true,body:[customer,content].join('\n')});show(r.receipt);failed(r.acknowledged===false);await refresh().catch(()=>{})}catch(e){alert(e.message)}finally{wait(false)}
 }
 return <div className="stack law"><Label>COMEBACK</Label><h2>{tr(name)}</h2>
 {app.private&&<div className="hint">{tr("Espace privé. Les informations sont en cours de préparation. Aucun contrat ni paiement réel ici.")}</div>}
 {kind==='Mentions légales'&&<>{identity}<h4>{tr("Direction de publication")}</h4><p>{print('director')}</p><h4>{tr("Hébergement")}</h4><p>{print('host')}</p><h4>{tr("Propriété intellectuelle")}</h4><p>{tr("L’interface et les textes originaux sont réservés à leur titulaire. Les composants et polices distribués sous licence restent soumis à leurs propres conditions. Tu conserves tes droits sur tes notes et contenus.")}</p><h4>{tr("Médiation")}</h4><p>{print('mediator')}</p></>}
 {kind==='Confidentialité'&&<>{identity}<h4>{tr("Données et finalités")}</h4><p>{tr("Pour exécuter le service, nous utilisons ton adresse e-mail, ton pseudo, les paramètres d’objectif, les missions, les notes et les dossiers que tu saisis. Les suggestions sont calculées à partir de tes choix et de ton historique. Évite de saisir des données de santé ainsi que les coordonnées de tiers. L’accès est protégé par des empreintes de mot de passe et de code de secours.")}</p>
 <h4>{tr("Destinataires")}</h4><p>{tr("L’éditeur et son hébergeur Cloudflare assurent le fonctionnement du site. Whop traite les paiements et conserve les informations de facturation selon ses obligations. COMEBACK reçoit des identifiants, les éléments nécessaires à la vérification du reçu, le consentement au paiement et l’état de l’abonnement, sans numéro de carte. Les e-mails nécessaires au compte et au suivi de l’abonnement sont transmis par")} {app.mailService||tr('le prestataire configuré')}. {app.whopTrial&&tr('Après confirmation de ton adresse, COMEBACK la compare à celle du compte Whop pour retrouver un éventuel abonnement.')} {tr("Les notifications passent par le service de ton navigateur, uniquement après ton accord, révocable dans ton profil ou le navigateur.")}</p>
 <h4>{tr("Cookies et sécurité")}</h4><p>{tr("Le cookie de compte expire au bout de 30 jours. Les nouveaux accès privés de test durent au maximum 7 jours et ceux d’administration 12 heures. Aucun traceur publicitaire. Des identifiants techniques pseudonymisés limitent les tentatives abusives dans l’intérêt légitime de sécuriser le service. Les entrées expirent après 15 minutes ou une heure. Les liens de vérification et de récupération expirent au bout de 15 minutes.")} {app.whopTrial?tr('L’essai de l’abonnement débute après confirmation sur Whop.'):tr('L’essai débute après confirmation de l’adresse e-mail.')}</p>
 <h4>{tr("Liste d’attente et mission gratuite")}</h4><p>{tr("Si tu le demandes, nous rattachons ton rang et ta date d’inscription à ton compte. Quitter la liste, activer ton abonnement ou fermer ton compte supprime cette inscription. Pour les missions gratuites, seules la date de ta dernière validation et leur nombre sont conservés jusqu’à la suppression du compte. Aucun paiement ni inscription commerciale automatique.")}</p><h4>{tr("Conservation et transferts")}</h4><p>{tr("Les données du parcours sont rattachées au compte et effacées à sa suppression, hors obligations légales.")} {print('data')}</p><p>{print('transfers')}</p>
 <h4>{tr("Tes droits")}</h4><p>{tr("Accès, rectification, portabilité, effacement, limitation, opposition et retrait du consentement selon les cas. Utilise les fonctions de ton profil ou écris à")} {print('support')}. Tu peux saisir la <a className="link" href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noreferrer">CNIL</a>.</p></>}
 {kind==='CGU'&&<><h4>{tr("Conditions générales d’utilisation")}</h4><p>{tr("COMEBACK organise des objectifs personnels en sport et en business. Utilise un compte individuel, avec des renseignements exacts. Si tu n’as pas la capacité de contracter seul, obtiens l’accord de ton représentant légal. Ne partage ni ton code de secours ni ton mot de passe.")}</p>
 <h4>{tr("Utilisation responsable")}</h4><p>{tr("Les exercices généraux et les pistes de travail sont des suggestions. Adapte les activités à tes capacités. En cas de douleur, arrête et consulte un professionnel qualifié. Aucun résultat sportif ou financier n’est garanti. Utilise des alias pour tes contacts. Le démarchage abusif, la collecte illicite de données, l’usurpation et les tentatives d’accès à d’autres comptes sont interdits.")}</p>
 <h4>{tr("Accès et disponibilité")}</h4><p>{tr("Le site nécessite un navigateur récent, JavaScript et Internet. L’installation et les rappels dépendent du terminal et des permissions choisies. Des interventions de maintenance peuvent interrompre temporairement l’accès. En cas d’abus avéré, l’accès peut être suspendu de façon proportionnée. Les droits légaux du consommateur restent applicables.")}</p>
 <h4>{tr("Fin du service")}</h4><p>{tr("Exporte tes données dans ton profil avant de fermer ton compte. Pense à arrêter l’abonnement avant sa suppression. Pour toute question, utilise l’assistance.")}</p></>}
 {kind==='CGV'&&<><h4>{tr("Conditions générales de vente")}</h4>{identity}<h4>{tr("Essai gratuit")}</h4><p>{app.whopTrial?tr('La création de ton compte ne lance aucun abonnement. Pour activer l’essai de trois jours, confirme l’abonnement et le moyen de paiement sur Whop. Le montant initial est de 0 €. Sans résiliation avant la fin de l’essai, Whop prélève ensuite 3,99 € TTC tous les 30 jours. Tu peux arrêter le renouvellement dans Whop. La date de fin de l’essai est indiquée dans ton profil.'):tr("Un nouveau compte éligible bénéficie de 72 heures après confirmation de son inscription par e-mail. Aucune carte n’est demandée. L’accès aux missions personnalisées et aux rappels prend fin automatiquement, sans abonnement ni prélèvement. L’essai ne réserve pas de place.")} {tr("Les ventes sont limitées aux 25 premiers clients. Une résiliation ne libère pas automatiquement une place. Quand les places sont prises, une mission gratuite par jour reste disponible et la liste d’attente est facultative, sans carte ni délai garanti. Tu consultes ta position dans l’application. Tu peux exporter tes données ou fermer ton compte.")}</p><h4>{tr("Offre et prix")}</h4><p>{app.sales?tr('Un abonnement personnel à 3,99 € TTC tous les 30 jours'):tr('Le tarif cible est de 3,99 € TTC tous les 30 jours ; la vente n’est pas encore ouverte. L’abonnement')} {tr("donne accès aux parcours Sport, Business et Total, aux missions, aux outils de suivi et aux rappels disponibles. Les fonctions nécessitent un navigateur récent et Internet. Le service est disponible en français et en anglais.")}</p>
 <h4>{tr("Commande et règlement")}</h4><p>{tr("Vérifie ton compte et l’offre, corrige tes saisies, accepte les conditions, puis vérifie le total avant de confirmer l’obligation de paiement chez Whop. Le paiement et les prélèvements sont traités par Whop selon les conditions présentées à la commande. Après validation, une confirmation est envoyée à l’adresse de paiement. L’accès est ouvert sur confirmation de l’abonnement. Un paiement refusé peut suspendre l’accès.")}</p><p>{tr("Sans durée minimale au-delà de la période achetée, l’abonnement est reconduit automatiquement au tarif indiqué jusqu’à résiliation. Aucun supplément pour changer de parcours.")}</p>{cancel}
 <h4>{tr("Garantie légale de conformité")}</h4><p>{tr("Le vendeur répond des défauts de conformité du service pendant la fourniture continue. Le consommateur peut notamment obtenir la mise en conformité sans frais, puis dans les cas prévus par la loi une réduction du prix ou la résolution du contrat. Les mises à jour nécessaires au maintien de la conformité sont incluses.")}</p><p className="pre">{print('guarantee')}</p>
 <h4>{tr("Réclamations et médiation")}</h4><p>{tr("Adresse une réclamation écrite à")} {print('support')}{tr(". En cas de litige non résolu, tu peux saisir gratuitement le médiateur compétent.")} {print('mediator')}{tr(". Les règles françaises s’appliquent sous réserve des protections impératives du pays de résidence. Les recours devant les juridictions compétentes restent ouverts.")}</p></>}
 {ticket&&<>
 <Policy kind={kind}/>
 {!app.private&&<Portal kind={kind}/>}
 {kind==='Résiliation'&&a&&app.whopTrial&&<>
 <button className="link" disabled={checking} onClick={checkRenewal}>{checking?tr('Vérification en cours…'):tr('Vérifier ma résiliation')}</button>
 {checked&&(!a.cancelAtEnd||!a.endsAt)&&<p className="hint" role="status">{a.syncError?tr('Vérifie ton accès'):a.access?tr('Le renouvellement reste actif sur Whop.'):['closed','refunded'].includes(a.phase)?tr('Aucun abonnement actif sur ce compte.'):tr('Vérifie ton accès')}</p>}
 </>}
 {kind==='Résiliation'&&!a?.syncError&&a?.cancelAtEnd&&a?.endsAt>0&&<p className="hint" role="status">{tr('Renouvellement arrêté. Accès jusqu’au ')}{new Date(a.endsAt).toLocaleString(locale())}</p>}
 {!a&&<EmailRequest kind={kind} info={f}/>}
 <Contact info={f}/>
 {error&&<p role="alert" className="warn">{error}</p>}
 {mailFailed&&<p role="alert" className="warn">{tr('Télécharge cet accusé. L’envoi de la confirmation par e-mail a échoué.')}</p>}
 {!a?<Button onClick={()=>open('login')}>{tr("Identifier mon contrat")}</Button>:receipt?<><h4>{tr("Demande enregistrée")}{app.private?tr(' en test'):''}</h4><p className="pre">{receipt}</p>{!app.private&&<small>{tr('Cet accusé confirme la réception de ta demande. La date de résiliation ou la décision de remboursement sera confirmée séparément.')}</small>}<Button onClick={()=>saveFile(new Blob([receipt],{type:'text/plain;charset=utf-8'}),'COMEBACK-demande.txt')}>{tr("Télécharger l’accusé")}</Button></>:<form className="stack" onSubmit={submit}>
 <p>COMEBACK · {a.email}{a.paid?' · '+new Date(a.paid).toLocaleDateString(locale()):''}</p>
 {!check?<><Field label={tr("Nom et prénom")} value={customer} maxLength={100} onChange={e=>who(e.target.value)} required={!app.private}/><label>{tr("Précisions")} {kind==='Rétractation'||kind==='Résiliation'?tr('facultatives'):''}<textarea maxLength={1000} value={content} onChange={e=>body(e.target.value)} required={['Remboursement','Support'].includes(kind)}/></label></>:<><h4>{tr("Vérifie ta demande")}</h4><p>{tr(kind)} · {customer}</p><p>{content}</p><button type="button" className="link" onClick={()=>set(false)}>{tr("Modifier")}</button></>}
 <Button disabled={busy}>{!check?tr('Vérifier ma demande'):kind==='Rétractation'?tr('Confirmer la rétractation'):kind==='Résiliation'?tr('Confirmer ma résiliation'):tr('Envoyer ma demande')}</Button></form>}</>}
 {!ticket&&<Contact info={f}/>}
 {!ticket&&<button className="link" onClick={()=>window.print()}>{tr("Imprimer ou enregistrer en PDF")}</button>}
 </div>
}
