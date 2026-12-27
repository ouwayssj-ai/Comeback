export const stagesClient=['Prospect','En discussion','Devis envoyé','Encaissé','Sans suite']
export function draftOffer(p){
 return {offer:p.specialty||'',client:p.audience&&p.audience!=='Je ne sais pas encore'?p.audience:'',benefit:'',delay:'',price:0,cost:0,hours:0}
}
export function lineFor(o){
 return [o.offer.trim()||'Ton offre',o.client.trim()&&'pour '+o.client.trim(),o.benefit.trim()&&'afin de '+o.benefit.trim()].filter(Boolean).join(' ')+(o.delay.trim()?' · '+o.delay.trim():'')+(o.price>0?' · '+new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(o.price):'')
}
export function projections(o,goal,income){
 const margin=Math.round((o.price-o.cost)*100)/100
 const remaining=Math.max(0,Math.round((goal-income)*100)/100)
 return {margin,hourly:o.hours?margin/o.hours:null,remaining,sales:o.price?Math.ceil(Math.round(remaining*100)/Math.round(o.price*100)):null}
}
export const dueNow=(deals,d)=>deals.filter(a=>a.next&&a.next<=d&&a.stage<3).sort((a,b)=>a.next.localeCompare(b.next))
export function followup(o,deal,project){
 const what=o.offer?o.offer:project
 if(deal?.stage===2)return 'Bonjour, avez-vous eu le temps de regarder le devis pour « '+what+' » ? Je peux préciser le périmètre ou le calendrier si besoin. Quel point aimeriez-vous revoir ?'
 if(deal?.stage===1)return 'Bonjour, je reviens vers vous au sujet de « '+what+' ». '+(o.benefit?'L’idée serait de '+o.benefit+'. ':'')+'Est-ce toujours une priorité pour vous ?'
 return 'Bonjour, je vous écris au sujet de votre demande. Je propose « '+what+' »'+(o.delay?' ('+o.delay+')':'')+'. Est-ce que je peux vous montrer un exemple adapté à votre projet ?'
}
export function guide(p,t,o,due){
 const topic=(p.specialty||p.sector).toLowerCase(), target=o.client||'ton public'
 const title=t.title.toLowerCase()
 if(/écoute ton public|liste trois problèmes/.test(title)){
  const examples={
   'Montage vidéo':'Un créateur passe ses soirées à trier ses prises, couper les silences et synchroniser les sous-titres.',
   'SaaS et applications':'Une équipe perd du temps à recopier ses contacts, chercher des documents et suivre ses relances.',
   'Commerce':'Une boutique manque de temps pour vérifier ses stocks, renseigner ses clients et préparer ses commandes.',
   'Création de contenu':'Un créateur cherche des idées, prépare ses scripts et adapte ses vidéos pour chaque réseau.',
   'E-commerce':'Une boutique répond sans cesse aux questions sur les tailles, les délais et les retours.'
  }
  return ['Ta réponse',examples[p.sector]||'Un indépendant perd du temps à écrire ses devis, relancer ses clients et classer ses factures.', 'Qui je veux aider\n\nCe qui lui prend du temps\n1. \n2. \n3. ']
 }
 if(/cherche une preuve|compare deux idées|choisis une piste/.test(title))return ['Tes observations','Par exemple, deux personnes cherchent une solution pour centraliser leurs devis.','Problème observé · \nCe que je peux proposer · \nComment le vérifier · ']
 if(/demande un retour|prépare un suivi/.test(title))return ['Ta question','Demande un retour sur une partie précise de ton travail.','Bonjour, quel détail vous a fait gagner le plus de temps ? Que pourrais-je simplifier pour vous ?']
 if(/rendez-vous|invitation/.test(title))return ['Ton rendez-vous','Commence par une question sur le besoin du client.','Quel résultat recherchez-vous ?\nQu’avez-vous déjà essayé ?\nQuand en avez-vous besoin ?']
 if(due||/relance|réponse|conversation|suivi/.test(title))return ['Ton message','Reprends une phrase de votre échange. Termine par une seule question.',followup(o,due,p.project)]
 if(/prix|coût|comptes|marge|offres/.test(title))return ['Ton calcul','Identifie la dépense qui change le plus ta marge.','Prix envisagé · '+o.price+' €\nCoûts directs · '+o.cost+' €\nMarge avant charges · '+projections(o,0,0).margin+' €\nÀ ajuster · ']
 if(/pitch|promesse|offre|proposition|limites/.test(title))return ['Ta proposition','Ajoute ce que tu livres et ce que le client doit te fournir.',lineFor(o)+'\nInclus · \nHors périmètre · \nProchaine étape · ']
 if(/sujets|brouillon|exemple|contenu/.test(title))return ['Ton brouillon','Montre un exemple concret dès la deuxième phrase.','Accroche · La question qu’on me pose sur '+topic+'\nExemple · \nAction à tester · ']
 if(/pistes|échanges|prospects/.test(title))return ['Tes deux pistes','Garde seulement des alias. Ajoute la meilleure piste dans tes dossiers.','Piste 1 · \nBesoin observé · \nPiste 2 · \nBesoin observé · \nJe privilégie ']
 if(/semaine|liste|revue|temps/.test(title))return ['Ton plan','Choisis une action que tu pourras finir au prochain créneau.','À faire pour '+p.project+' · \nÀ planifier · \nÀ retirer · ']
 if(/rendez-vous|besoin|invitation|retour/.test(title))return ['Tes questions','Prépare un échange qui laisse la place à la réponse.','Comment faites-vous aujourd’hui pour '+(o.benefit||'résoudre ce problème')+' ?\nQu’est-ce qui prend le plus de temps ?\nQu’avez-vous déjà essayé ?']
 return ['Ton travail du jour','Pose une hypothèse simple, puis cherche un exemple réel qui la confirme ou la contredit.','Public · '+target+'\nProblème observé · \nIndice concret · \nProchain test · ']
}
