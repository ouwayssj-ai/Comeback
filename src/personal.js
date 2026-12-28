// Display names persist in saved profiles. Preserve older choices when expanding the catalogue.
export const sports=['Reprendre le sport','Renforcer mon corps','Gagner en endurance','Bouger plus souvent','Développer ma mobilité','Améliorer mon équilibre','Gagner en souplesse','Préparer une course','Travailler ma coordination','Progresser en gainage','Préparer le football','Autre objectif']
export const zones=['Corps entier','Jambes','Fessiers','Abdos et gainage','Dos','Pectoraux','Épaules','Bras','Mollets','Hanches','Chevilles']
export const gear=['Sans matériel','Avec haltères','En salle','Avec élastique','Avec tapis','Avec vélo','Avec corde à sauter']
export const styles=['Équilibré','Sans saut','Tout debout','Doux']
const sectorActions={
 'Service freelance':['Écris un devis type avec un périmètre et une échéance.','Fais une étude de cas sur un projet que tu as le droit de montrer.'],
 'Produit numérique':['Prépare une page d’exemple consultable avant achat.','Fais essayer une fonctionnalité précise et note les hésitations.'],
 'Commerce':['Calcule la marge sur un produit en incluant les coûts de livraison.','Rédige une fiche produit qui répond à la principale objection.'],
 'Création de contenu':['Écris trois accroches pour une même vidéo.','Choisis une publication et compare les réactions aux vues.'],
 'E-commerce':['Vérifie la lisibilité de ta fiche sur mobile.','Refais le parcours du panier sans aller jusqu’au paiement.'],
 'Achat-revente':['Compare trois prix observés pour un objet similaire.','Fixe ton prix plancher, frais et livraison inclus.'],
 'Montage vidéo':['Monte quinze secondes de démonstration à partir de tes propres images.','Prépare un extrait avec et sans sous-titres pour ton portfolio.'],
 'Design et photo':['Compose une planche de trois références dont tu détiens les droits.','Explique une décision visuelle sur une de tes créations.'],
 'SaaS et applications':['Dessine le chemin le plus court jusqu’à la première action utile.','Fais tester un écran et relève le premier blocage.'],
 'Développement web':['Teste le parcours principal sur petit écran.','Liste deux lenteurs et corrige celle qui se voit le plus.'],
 'Agence et marketing':['Prépare un mini-audit avec une amélioration mesurable.','Crée une trame de compte rendu de campagne.'],
 'Réseaux sociaux':['Prépare un calendrier de trois publications.','Propose une série de réponses aux questions fréquentes.'],
 'Coaching et formation':['Crée un exercice de départ avec un critère de réussite.','Rédige un exemple de retour utile sur un exercice.'],
 'Artisanat':['Chronomètre une étape de fabrication.','Additionne le coût des matières pour une pièce.'],
 'Services locaux':['Définis le rayon de déplacement et le temps de trajet.','Écris une offre claire avec une durée et une zone desservie.'],
 'Événementiel':['Prépare le déroulé minute par minute de l’accueil.','Vérifie les trois postes de coût les plus importants.'],
 'Restauration':['Calcule le coût matière d’une portion.','Prépare un exemple de menu lisible sur téléphone.'],
 'Autre activité':['Construis un exemple concret de ce que tu proposes.','Note une question fréquente et prépare ta réponse.']
}
export const sectors=Object.keys(sectorActions)
export const stages=['Je cherche une idée','Je crée mon offre','Je cherche des clients','Je veux fidéliser']
export const audiences=['Je ne sais pas encore','Particuliers','Entreprises','Indépendants','Créateurs','Commerces de proximité','Associations','Étudiants']
const strategy={
 'Selon mon avancement':[],
 'Trouver une idée':[['Liste trois problèmes','Repère un problème fréquent pour ton public.'],['Choisis une piste','Classe tes idées selon l’utilité et l’effort nécessaire.'],['Teste le besoin','Prépare une question ouverte pour un échange volontaire.']],
 'Lancer mon offre':[['Écris ton offre','Formule ton résultat en une phrase et précise le délai.'],['Définis tes limites','Liste trois choses incluses et deux exclusions.'],['Propose un prix','Calcule un tarif à partir du temps et des coûts.']],
 'Décrocher un premier client':[['Choisis deux pistes','Repère deux demandes publiques adaptées à ta spécialité.'],['Prépare une réponse','Rédige une réponse personnalisée à une demande ouverte.'],['Prépare ton rendez-vous','Écris trois questions sur le besoin et un exemple à montrer.']],
 'Obtenir des rendez-vous':[['Clarifie l’invitation','Propose une rencontre de quinze minutes avec un ordre du jour.'],['Trie tes échanges','Priorise les personnes qui ont accepté un suivi.'],['Prépare une relance','Ajoute une information utile à une conversation en cours.']],
 'Créer du contenu':[['Prépare trois sujets','Transforme les questions de ton public en titres courts.'],['Prépare un brouillon','Écris un exemple avec une introduction et une conclusion.'],['Mesure un résultat','Compare tes publications sur un même indicateur.']],
 'Développer mes ventes':[['Analyse les hésitations','Reprends une objection et apporte une preuve concrète.'],['Teste une amélioration','Simplifie une étape entre la découverte et la commande.'],['Fais tes comptes','Compare les devis acceptés aux propositions envoyées.']],
 'Fidéliser mes clients':[['Prépare un suivi','Rédige un message pour recueillir un retour utile.'],['Améliore la livraison','Transforme un retour en une étape de contrôle.'],['Soigne la suite','Prépare une proposition facultative pour un besoin identifié.']],
 'Gagner en rentabilité':[['Détaille tes coûts','Classe tes coûts en trois catégories.'],['Repère un gain de temps','Choisis une tâche fréquente et crée un modèle réutilisable.'],['Compare deux offres','Compare la marge et le temps de travail pour deux prestations.']],
 'Mieux m’organiser':[['Vide ta liste','Trie les tâches à faire, à planifier et à retirer.'],['Prépare ta semaine','Bloque deux créneaux réservés à ton projet.'],['Fais une revue','Écris ce qui a avancé et choisis le prochain livrable.']]
}
export const priorities=Object.keys(strategy)
export function businessMission(p,n,base,due,short){
 const focus=strategy[p.priority]||[]
 // Rotate goal-specific sessions with the next step for the current business stage.
 const phase=n%5
 const [t,instruction]=focus.length&&phase<3?focus[phase%focus.length]:base
 const context=[p.project,p.specialty||p.sector,p.audience&&p.audience!==audiences[0]?p.audience:''].filter(Boolean).join(' · ')
 const detail=sectorActions[p.sector][n%2]
 const title=due.length?'Relance à préparer':t
 const brief=due.length?'Reprends le dossier « '+due[0].name+' ». Mets à jour le suivi uniquement si un échange est bienvenu.':instruction
 return {title:short?'5 min · '+title:title,body:context+'\n\n'+(short?'Garde uniquement la première action. '+brief:brief+'\n\n'+detail)}
}
const catalogue={
 'Jambes':[['Assis-debout','Prends une chaise stable. Redresse-toi puis rassieds-toi lentement.'],['Demi-flexions','Pieds à plat, fléchis un peu les genoux puis remonte.'],['Extension de jambe','Assis, tends un genou doucement et alterne.']],
 'Fessiers':[['Pas latéraux','Fais deux pas de chaque côté en restant légèrement fléchi.'],['Extension de hanche','En appui stable, amène une jambe vers l’arrière sans cambrer.'],['Pont fessier','Allongé sur le dos, genoux fléchis, monte puis repose le bassin.']],
 'Abdos et gainage':[['Gainage au mur','Pose les avant-bras contre le mur, garde le corps aligné et respire.'],['Marche contrôlée','Debout, lève un genou à la fois en maintenant le buste stable.'],['Talons alternés','Sur le dos, genoux fléchis, fais glisser un talon puis l’autre.']],
 'Dos':[['Serrer les omoplates','Debout, rapproche doucement les omoplates, puis relâche.'],['Bras en W','Coudes pliés, ouvre les bras sans creuser le dos.'],['Oiseau à quatre pattes','À quatre pattes, tends un bras en gardant le buste immobile. Alterne.']],
 'Pectoraux':[['Pompes au mur','Mains à hauteur des épaules, rapproche le buste du mur puis repousse.'],['Pression des paumes','Paumes réunies devant le buste, presse doucement puis relâche.'],['Pompes inclinées au mur','Écarte légèrement les mains au mur. Avance et recule en douceur.']],
 'Épaules':[['Glissés au mur','Dos près du mur, fais glisser les avant-bras vers le haut sans forcer.'],['Petits cercles','Bras écartés à hauteur confortable, dessine de petits cercles.'],['Élévations latérales','Monte les bras jusqu’à une hauteur confortable, puis redescends.']],
 'Bras':[['Flexions lentes','Garde les coudes près des côtes, fléchis puis tends les bras.'],['Pompes serrées au mur','Mains proches au mur, plie les coudes près du corps puis repousse.'],['Extensions des coudes','Coudes le long du corps, déplie les avant-bras vers l’arrière.']],
 'Mollets':[['Montées sur pointes','En appui stable, monte sur les deux pointes et redescends lentement.'],['Talons alternés','Debout, soulève les talons à tour de rôle.'],['Déroulé du pied','Transfère progressivement ton appui du talon à l’avant du pied.']],
 'Hanches':[['Ouverture de hanche','En appui stable, lève un genou et ouvre-le légèrement vers le côté.'],['Pas de côté','Garde le bassin stable et reviens au centre après chaque pas.'],['Cercles de bassin','Trace de petits cercles puis inverse le sens.']],
 'Chevilles':[['Cercles de cheville','Assis, trace un cercle avec un pied puis avec l’autre.'],['Pointe et talon','En appui stable, alterne pointe du pied et talon.'],['Mobilité de cheville','Près du mur, avance le genou sans décoller le talon. Alterne.']]
}
const goalMoves=[
 ['Marche sur place','Balance les bras et augmente très progressivement le rythme.'],
 ['Flexions contrôlées','Plie les genoux dans une amplitude confortable. Reviens lentement.'],
 ['Marche active','Adopte une allure permettant de parler.'],
 ['Pas libres','Alterner petits pas en avant et de côté.'],
 ['Mobilité du buste','Debout, pivote légèrement le buste en gardant les hanches stables.'],
 ['Équilibre assisté','Près d’un support stable, allège un pied quelques secondes puis change.'],
 ['Étirement dynamique','Monte doucement les bras puis redescends-les sans forcer.'],
 ['Alternance marche et trot','Si tu es à l’aise, trottine quelques secondes puis reprends la marche.'],
 ['Pas croisés','Touche le genou opposé avec ta main puis change de côté.'],
 ['Gainage debout','Pousse contre un mur en gardant le tronc stable et la respiration fluide.'],
 ['Appuis de football','Enchaîne deux petits pas sur le côté puis reviens au centre.'],
 ['Marche facile','Avance à une allure confortable en relâchant les épaules.']
]
const extras={
 'Avec haltères':['Marche avec charge légère','Si tu maîtrises le geste, tiens une charge légère le long du corps et marche lentement.'],
 'Avec tapis':['Bascule du bassin','Sur le dos, plie les genoux et bascule légèrement le bassin en expirant.'],
 'Avec élastique':['Écartés avec élastique','Tiens une bande souple entre les mains. Écarte-les un peu, puis reviens lentement.'],
 'Avec vélo':['Vélo facile','Pédale souplement sur terrain plat ou vélo fixe.'],
 'En salle':['Marche sur tapis','Marche à allure confortable sur un tapis à plat.'],
 'Avec corde à sauter':['Corde tranquille','Alterner de petits sauts souples et des pauses selon ton confort.']
}
const standingOnly=new Set(['Talons alternés','Pont fessier','Bascule du bassin','Oiseau à quatre pattes','Extension de jambe','Cercles de cheville','Assis-debout','Vélo facile'])
const easy=['Marche lente','Prends ton temps et respire normalement.']
const rest=['Récupération','Respire et prolonge la pause si besoin.']
export function selection(p,n=0){
 const focus=(p.zones||[]).filter(z=>z!==zones[0]&&catalogue[z])
 const keys=focus.length?focus:[['Jambes','Dos','Abdos et gainage'],['Hanches','Mollets','Épaules'],['Fessiers','Pectoraux','Bras']][n%3]
 return keys
}
// Select only moves compatible with the user's zones and workout style.
export function moveOptions(p){
 const focus=(p.zones||[]).filter(z=>z!==zones[0]&&catalogue[z])
 return (focus.length?focus:Object.keys(catalogue)).flatMap(z=>catalogue[z])
  .filter(m=>p.style!=='Tout debout'||!standingOnly.has(m[0]))
}
export function workout(p,n=0,short=false,effort=0){
 const recovery=effort<0, gentle=p.style==='Doux'||p.sport===sports[3]
 const level=gentle||recovery?0:Math.min(2,p.level+effort)
 const duration=Math.floor(p.minutes/(p.mode==='total'?2:1))
 const brief=short||duration<8
 const sets=brief||recovery?1:Math.min(level+1,Math.floor((duration-1)/6))
 const permitted=m=>m&&!(p.style==='Tout debout'&&standingOnly.has(m[0]))&&!(['Sans saut','Doux','Tout debout'].includes(p.style)&&['Corde tranquille','Alternance marche et trot'].includes(m[0]))
 const keys=selection(p,n),primary=goalMoves[sports.indexOf(p.sport)]
 const moves=keys.map(z=>catalogue[z].filter(permitted)).filter(l=>l.length)
 const target=i=>moves[i%moves.length]?.[(n+Math.floor(i/moves.length))%moves[i%moves.length].length]||easy
 const bonus=extras[p.equipment]
 const sequence=recovery?[easy,goalMoves[4],easy]:[target(0),permitted(primary)?primary:goalMoves[2],target(1),...(permitted(bonus)?[bonus]:[]),target(2)]
 if(!recovery&&p.favorites?.length){
  const pool=moveOptions(p).filter(m=>permitted(m)&&p.favorites.includes(m[0]))
  const picked=Array.from({length:Math.min(3,pool.length)},(_,i)=>pool[(i+n)%pool.length])
  const others=sequence.filter(m=>!picked.some(v=>v[0]===m[0]))
  sequence.splice(0,sequence.length,...[...picked,...others,...sequence].slice(0,sequence.length))
 }
 const list=[['Mise en route','Marche tranquillement. Relâche les épaules et respire.',60]]
 const size=brief||recovery?3:sequence.length
 for(let r=0;r<sets;r++)for(let j=0;j<size;j++){
  const move=sequence[j],sec=brief||recovery?50:[30,35,40][level]
  list.push([move[0],move[1],sec])
  if(j<size-1||r<sets-1)list.push([...rest,brief||recovery?15:[30,25,20][level]])
 }
 list.push(['Retour au calme','Marche doucement et retrouve ton souffle.',60])
 return list
}
export function sportTitle(p,short,light,n){
 if(light)return 'Récupération active'
 if(short)return 'Bouger cinq minutes'
 const target=(p.zones||[]).filter(z=>z!==zones[0]).join(' + ')
 const label=['Reprise','Renforcement','Endurance','Mouvement','Mobilité','Équilibre','Souplesse','Course','Coordination','Gainage','Football','Séance'][sports.indexOf(p.sport)]
 return target?label+' · '+target:label+' · '+(n+1)
}
