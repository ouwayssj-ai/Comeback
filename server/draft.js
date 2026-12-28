import {contact} from '../src/contact.js'
import {privacyTexts} from '../src/privacy.js'

// Draft for continuous supply under art. D. 211-4 of the French Consumer Code.
// No registration, tax status, address, phone, mediator or consent is inferred.
const guarantee=`COMEBACK est un service numérique fourni en continu. La garantie légale de conformité couvre les défauts qui apparaissent dès le début de l’accès et pendant toute la durée du contrat, y compris les 3 jours d’essai et chaque période de 30 jours renouvelée. Le vendeur fournit les mises à jour nécessaires sur toute cette durée. Il suffit en principe de montrer que le défaut existe. Sous réserve des exceptions légales, il revient au vendeur de prouver la conformité pendant cette période.

Tu peux demander au vendeur, par exemple par e-mail, de rétablir la conformité gratuitement, sans délai injustifié ni gêne majeure. La garantie est suspendue pendant l’indisponibilité liée à la correction et reprend quand le service est de nouveau conforme.

Tu peux conserver l’accès avec une réduction proportionnelle du prix ou mettre fin au contrat et obtenir le remboursement des sommes dues en renonçant à l’accès si le vendeur refuse la correction, tarde sans justification, t’impose des frais ou une gêne majeure, ou si le défaut subsiste malgré une tentative. Un défaut suffisamment grave te permet d’exercer ces recours immédiatement. Pour un contrat payant, la résolution est exclue si le vendeur démontre que le défaut est de faible gravité.

Ces droits découlent des articles L. 224-25-1 à L. 224-25-31 du Code de la consommation. Une entrave de mauvaise foi à la garantie expose le professionnel à une amende civile pouvant atteindre 300 000 € ou, si le plafond est relevé, 10 % du chiffre d’affaires annuel moyen (art. L. 242-18-1).

La garantie des vices cachés (articles 1641 à 1649 du Code civil) peut aussi être invoquée dans les deux ans suivant la découverte du vice. Tu peux alors garder le service avec réduction du prix ou y renoncer et obtenir un remboursement intégral.`

export function prepareDraft(saved={}){
 const info={...saved}
 const defaults={...contact,...privacyTexts,guarantee}
 // Propose the confirmed civil name for a new individual draft only.
 if(!['form','register','vat'].some(key=>saved[key]?.trim())&&
    (!saved.director?.trim()||saved.director.trim()===contact.director))defaults.company=contact.director
 const suggested=[]
 for(const [key,value] of Object.entries(defaults)){
  if(info[key]?.trim())continue
  info[key]=value
  suggested.push(key)
 }
 return {info,suggested}
}
