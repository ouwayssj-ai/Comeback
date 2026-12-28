import {tr,locale,language} from './locale.js'
export const stagesClient=['Prospect','En discussion','Devis envoyé','Encaissé','Sans suite']
export function draftOffer(p){
 return {offer:p.specialty||'',client:p.audience&&p.audience!=='Je ne sais pas encore'?tr(p.audience):'',benefit:'',delay:'',price:0,cost:0,hours:0}
}
export function lineFor(o){
 return [o.offer.trim()||tr('Ton offre'),o.client.trim()&&tr('pour ')+o.client.trim(),o.benefit.trim()&&tr('afin de ')+o.benefit.trim()].filter(Boolean).join(' ')+(o.delay.trim()?' · '+o.delay.trim():'')+(o.price>0?' · '+new Intl.NumberFormat(locale(),{style:'currency',currency:'EUR'}).format(o.price):'')
}
export function projections(o,goal,income){
 const margin=Math.round((o.price-o.cost)*100)/100
 const remaining=Math.max(0,Math.round((goal-income)*100)/100)
 return {margin,hourly:o.hours?margin/o.hours:null,remaining,sales:o.price?Math.ceil(Math.round(remaining*100)/Math.round(o.price*100)):null}
}
export const dueNow=(deals,d)=>deals.filter(a=>a.next&&a.next<=d&&a.stage<3).sort((a,b)=>a.next.localeCompare(b.next))
export function followup(o,deal,project){
 const what=o.offer?o.offer:project
 if(deal?.stage===2)return language()==='en'?'Hello, have you had a chance to look at the quote for “'+what+'”? I can clarify the scope or timing if helpful. What would you like to go over?':'Bonjour, avez-vous eu le temps de regarder le devis pour « '+what+' » ? Je peux préciser le périmètre ou le calendrier si besoin. Quel point aimeriez-vous revoir ?'
 if(deal?.stage===1)return tr('Bonjour, je reviens vers vous au sujet de « ')+what+(language()==='en'?'”. ':' ». ')+(o.benefit?tr('L’idée serait de ')+o.benefit+'. ':'')+tr('Est-ce toujours une priorité pour vous ?')
 return tr('Bonjour, je vous écris au sujet de votre demande. Je propose « ')+what+(language()==='en'?'”':' »')+(o.delay?' ('+o.delay+')':'')+tr('. Est-ce que je peux vous montrer un exemple adapté à votre projet ?')
}
export function guide(p,t,o,due){
 const topic=(p.specialty||tr(p.sector)).toLowerCase(), target=o.client||tr('ton public')
 const title=t.title.toLowerCase()
 if(/écoute ton public|liste trois problèmes/.test(title)){
  const examples={
   'Montage vidéo':'Un créateur passe ses soirées à trier ses prises, couper les silences et synchroniser les sous-titres.',
   'SaaS et applications':'Une équipe perd du temps à recopier ses contacts, chercher des documents et suivre ses relances.',
   'Commerce':'Une boutique manque de temps pour vérifier ses stocks, renseigner ses clients et préparer ses commandes.',
   'Création de contenu':'Un créateur cherche des idées, prépare ses scripts et adapte ses vidéos pour chaque réseau.',
   'E-commerce':'Une boutique répond sans cesse aux questions sur les tailles, les délais et les retours.'
  }
  return [tr('Ta réponse'),examples[p.sector]||tr('Un indépendant perd du temps à écrire ses devis, relancer ses clients et classer ses factures.'), tr('Qui je veux aider\n\nCe qui lui prend du temps\n1. \n2. \n3. ')]
 }
 if(/cherche une preuve|compare deux idées|choisis une piste/.test(title))return [tr('Tes observations'),tr('Par exemple, deux personnes cherchent une solution pour centraliser leurs devis.'),tr('Problème observé · \nCe que je peux proposer · \nComment le vérifier · ')]
 if(/demande un retour|prépare un suivi/.test(title))return [tr('Ta question'),tr('Demande un retour sur une partie précise de ton travail.'),tr('Bonjour, quel détail vous a fait gagner le plus de temps ? Que pourrais-je simplifier pour vous ?')]
 if(/rendez-vous|invitation/.test(title))return [tr('Ton rendez-vous'),tr('Commence par une question sur le besoin du client.'),tr('Quel résultat recherchez-vous ?\nQu’avez-vous déjà essayé ?\nQuand en avez-vous besoin ?')]
 if(due||/relance|réponse|conversation|suivi/.test(title))return [tr('Ton message'),tr('Reprends une phrase de votre échange. Termine par une seule question.'),followup(o,due,p.project)]
 if(/prix|coût|comptes|marge|offres/.test(title))return [tr('Ton calcul'),tr('Identifie la dépense qui change le plus ta marge.'),tr('Prix envisagé · ')+o.price+tr(' €\nCoûts directs · ')+o.cost+tr(' €\nMarge avant charges · ')+projections(o,0,0).margin+tr(' €\nÀ ajuster · ')]
 if(/pitch|promesse|offre|proposition|limites/.test(title))return [tr('Ta proposition'),tr('Ajoute ce que tu livres et ce que le client doit te fournir.'),lineFor(o)+tr('\nInclus · \nHors périmètre · \nProchaine étape · ')]
 if(/sujets|brouillon|exemple|contenu/.test(title))return [tr('Ton brouillon'),tr('Montre un exemple concret dès la deuxième phrase.'),tr('Accroche · La question qu’on me pose sur ')+topic+tr('\nExemple · \nAction à tester · ')]
 if(/pistes|échanges|prospects/.test(title))return [tr('Tes deux pistes'),tr('Garde seulement des alias. Ajoute la meilleure piste dans tes dossiers.'),tr('Piste 1 · \nBesoin observé · \nPiste 2 · \nBesoin observé · \nJe privilégie ')]
 if(/semaine|liste|revue|temps/.test(title))return [tr('Ton plan'),tr('Choisis une action que tu pourras finir au prochain créneau.'),tr('À faire pour ')+p.project+tr(' · \nÀ planifier · \nÀ retirer · ')]
 if(/rendez-vous|besoin|invitation|retour/.test(title))return [tr('Tes questions'),tr('Prépare un échange qui laisse la place à la réponse.'),tr('Comment faites-vous aujourd’hui pour ')+(o.benefit||tr('résoudre ce problème'))+tr(' ?\nQu’est-ce qui prend le plus de temps ?\nQu’avez-vous déjà essayé ?')]
 return [tr('Ton travail du jour'),tr('Pose une hypothèse simple, puis cherche un exemple réel qui la confirme ou la contredit.'),tr('Public · ')+target+tr('\nProblème observé · \nIndice concret · \nProchain test · ')]
}
