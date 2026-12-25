export const days=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim']
export const modes={sport:'Sport',business:'Business',total:'Total'}
export const sports=['Reprendre le sport','Renforcer mon corps','Gagner en endurance','Bouger plus souvent']
export const stages=['Je cherche une idée','Je crée mon offre','Je cherche des clients','Je veux fidéliser']
export const sectors=['Service freelance','Produit numérique','Commerce','Création de contenu']
export const quotes=[
'La version de toi que tu imagines commence par ce que tu fais aujourd’hui.',
'Ta dernière pause ne décide pas de ta prochaine étape.',
'Tu n’as rien à rattraper. Reprends là où tu es.',
'Une petite action terminée vaut plus qu’un plan parfait oublié.',
'Le sommet ne bouge pas. Toi, si.',
'Tu peux réduire la séance sans abandonner ton rendez-vous.',
'Un détour fait aussi partie du parcours.',
'La confiance vient après le premier pas. Fais-le à ta façon.',
'Garde la promesse, adapte le rythme.',
'La discipline, c’est aussi savoir quand souffler.',
'Ce que tu répètes finit par devenir naturel.',
'Tu n’as besoin de convaincre personne. Donne-toi une preuve.',
'Regarde le chemin parcouru avant de mesurer celui qui reste.',
'Tu as déjà fait le plus dur une fois. Tu peux recommencer.',
'Un jour difficile mérite un objectif plus simple.',
'Le vrai changement se construit aussi les jours ordinaires.',
'Laisse une trace concrète de ton effort, même petite.',
'La constance se mesure en retours, pas en journées parfaites.',
'Fais de la place à ce qui compte pour toi.',
'Ta prochaine victoire peut tenir en cinq minutes.',
'Tu sais pourquoi tu as commencé. Reviens à cette raison.',
'Un objectif devient réel quand tu lui réserves une heure.',
'Commence avant d’avoir trouvé toutes les réponses.',
'Chaque essai te donne une information pour la suite.',
'Sois précis sur ton prochain geste, souple sur le reste.',
'Un message envoyé change plus qu’un brouillon de plus.',
'Le repos prépare aussi la suite.',
'L’important aujourd’hui, c’est une chose de moins à remettre à demain.',
'Compare-toi à ton point de départ.',
'Choisis un pas assez petit pour le faire maintenant.',
'La prochaine page est encore à écrire.'
]
export function day(date=new Date(),tz='Europe/Paris'){
 return new Intl.DateTimeFormat('sv-SE',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(date)
}
export const add=(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10)
export const diff=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000)
export const wd=d=>(new Date(d).getUTCDay()+6)%7
export const weekstart=d=>add(d,-wd(d))
export const nice=(d,options=undefined)=>new Date(d+'T12:00Z').toLocaleDateString('fr-FR',{...(options||{weekday:'long',day:'numeric',month:'long'}),timeZone:'UTC'})
export const quote=d=>quotes[Math.floor(Date.parse(d)/86400000)%quotes.length]
export function newProfile(date,tz,mode='total'){
 return {name:'',mode,tz,start:date,days:[wd(date),(wd(date)+2)%7,(wd(date)+4)%7],minutes:30,sport:sports[0],level:0,equipment:'Sans matériel',project:'',sector:sectors[0],stage:0,target:500,why:'',horizon:30,reminders:['08:00','12:30','17:00','20:30'],tone:0}
}
export const fresh=p=>({p,log:{},deals:[],letter:'',unlock:'',focus:0})
const flows=[
 [['Écoute ton public','Décris une personne précise. Note trois situations où elle perd du temps.'],['Cherche une preuve','Relève deux problèmes exprimés publiquement. Reformule-les sans copier de données personnelles.'],['Compare deux idées','Pour chaque idée, estime son utilité, sa facilité et le temps de réalisation. Choisis-en une.'],['Teste ton intuition','Pose une question ouverte à une personne volontaire. Note ce qu’elle fait déjà pour résoudre ce problème.']],
 [['Écris ta promesse','Formule une phrase qui précise qui tu aides, avec quel livrable et sous quel délai.'],['Construis un exemple','Prépare un extrait concret à montrer. Limite-toi à un seul bénéfice.'],['Cadre ton prix','Liste tes coûts et ton temps. Écris un tarif et ce qui est inclus, puis compare-le à deux offres.'],['Répète ton pitch','Explique ton offre en 30 secondes. Retire une phrase vague, puis refais une prise.']],
 [['Qualifie tes prospects','Repère deux personnes ou structures qui ont explicitement besoin de ton offre. Ajoute leurs alias dans ton suivi.'],['Ouvre une conversation','Prépare un message personnel pour un contact qui accepte les échanges. Termine par une question simple.'],['Prépare une proposition','Résume le besoin en une phrase. Ajoute ton livrable, le prix et une date réaliste.'],['Fais le point sur tes relances','Relis les échanges. Programme une relance utile uniquement si elle est bienvenue.']],
 [['Demande un retour','Choisis un client. Demande-lui quel résultat lui a le plus servi et ce qui lui manque.'],['Améliore ton offre','Transforme un retour en une modification concrète du livrable ou de l’accueil.'],['Prépare la suite','Décris une suite pertinente pour un client existant avec le bénéfice attendu.'],['Fais tes comptes','Vérifie les montants encaissés, les coûts et le temps passé. Choisis une amélioration pour la semaine.']]
]
const tips=['Montre un exemple avant et après.','Fais essayer une fonctionnalité précise.','Vérifie aussi les frais liés à la vente.','Prépare une accroche autour d’un problème réel.']
export function workout(p,n=0,short=false,effort=0){
 const level=Math.max(0,Math.min(2,p.level+effort)), endurance=p.sport===sports[2], light=short||p.sport===sports[3]
 const reps=[5,8,10][level]+Math.min(2,Math.floor(n/6)), strength=p.sport===sports[1]
 const minutes=short?5:Math.floor(p.minutes/(p.mode==='total'?2:1))
 const sets=light?1:Math.min(level+1,Math.max(1,Math.floor((minutes-1)/6)))
 const equip=p.equipment==='Avec haltères'?'Flexions avec charge légère':p.equipment==='En salle'?'Vélo à allure facile':'Assis-debout sur une chaise'
 const list=[['Mise en route','Marche tranquille, épaules relâchées',60]]
 for(let i=0;i<sets;i++){
  const block=endurance||light?[['Marche active','Garde une allure qui te permet de parler.',light?50:120+level*30],['Pas de côté','Garde le mouvement confortable.',40],['Marche lente','Ralentis pour récupérer.',60]]:[
 [equip,p.equipment==='En salle'?'Garde une résistance confortable.':reps+' répétitions lentes, pieds bien à plat.',50],
 [strength?'Pompes au mur':'Montées sur les pointes',reps+' répétitions contrôlées.',45],
 ['Marche sur place','Bouge les bras sans forcer.',45],
 ['Pont fessier',reps+' répétitions au sol, sans creuser le dos.',45]]
  block.forEach((v,j)=>{list.push(v);if(j<block.length-1||i<sets-1)list.push(['Récupération','Respire et prolonge la pause si besoin.',light?15:30])})
 }
 list.push(['Retour au calme','Marche doucement et retrouve ton souffle.',60])
 return list
}
export function plan(s,d,short=false){
 const p=s.p, hist=Object.entries(s.log).filter(([k])=>k<d).sort(([a],[b])=>a.localeCompare(b))
 const count=k=>hist.filter(([,a])=>a.done?.includes(k)).length
 const tasks=[], minutes=short?5:Math.floor(p.minutes/(p.mode==='total'?2:1))
 if(d>=p.start&&p.days.includes(wd(d))){
  if(p.mode!=='business'){
    const past=hist.filter(([,a])=>a.done?.includes('sport')),last=past.at(-1)?.[1]?.effort
    const light=last===2||past.filter(([k])=>diff(d,k)<3).length>=2
    const list=workout(p,count('sport'),short||light||minutes<8,light?-1:last===0&&past.length>=3?1:0)
    tasks.push({id:'sport',title:light?'Récupération active':short?'Bouger cinq minutes':p.sport===sports[2]?'Endurance douce':p.sport===sports[1]?'Renforcement complet':'Remise en mouvement',body:light?'Après tes derniers efforts, garde une allure douce.':p.sport+' · '+p.equipment,minutes:Math.ceil(list.reduce((a,b)=>a+Number(b[2]),0)/60),list})
  }
  if(p.mode!=='sport'){
    const n=count('business'),index=Math.min(3,p.stage+Math.floor(n/4)),due=s.deals.filter(a=>a.next&&a.next<=d&&a.stage<3)
    const [title,body]=flows[index][n%4]
    tasks.push({id:'business',title:short?'Fais avancer '+p.project:due.length?'Relance à préparer':title,body:short?'Écris le prochain geste utile pour ton projet, puis fais-le.':due.length?'Reprends le dossier « '+due[0].name+' ». Mets à jour le suivi après ton échange.':p.project+' · '+body+' '+tips[sectors.indexOf(p.sector)],minutes})
  }
 }
 return [...tasks,...(s.log[d]?.custom||[])]
}
export function tasks(s,d){
 const entry=s.log[d]||{}
 return [...(entry.base||plan(s,d,entry.short).filter(t=>['sport','business'].includes(t.id))),...(entry.custom||[])]
}
export const complete=(s,d)=>tasks(s,d).length>0&&tasks(s,d).every(t=>s.log[d]?.done?.includes(t.id))
export function stats(s,d){
 const entries=Object.entries(s.log).filter(([k])=>k<=d)
 const tally=k=>entries.filter(([,a])=>a.done?.includes(k)).length
 const total=entries.reduce((a,[,e])=>a+(e.done?.length||0),0),xp=total*20+entries.filter(([,e])=>e.note).length*5
 let streak=0
 for(let k=d;k>=s.p.start;k=add(k,-1)){
   if(complete(s,k))streak++
   else if(k!==d&&tasks(s,k).length)break
 }
 return {xp,total,level:Math.floor(xp/150)+1,streak,sport:tally('sport'),business:tally('business'),income:s.deals.filter(x=>x.stage===3).reduce((a,b)=>a+b.amount,0),active:entries.filter(([,e])=>e.done?.length).length,finished:entries.filter(([k])=>complete(s,k)).length}
}
export function notification(s,d,i){
 const undone=tasks(s,d).filter(t=>!s.log[d]?.done?.includes(t.id))
 if(i===0)return quote(d)
 if(!undone.length)return null
 if(i===1)return 'Un moment pour toi ? Il te reste '+undone.length+' action'+(undone.length>1?'s':'')+' pour aujourd’hui.'
 if(i===2)return (s.p.tone?'Ton objectif compte toujours.':'Hé, souviens-toi de ce que tu t’étais promis.')+' On s’y remet cinq minutes ?'
 return 'Le soir est là. Choisis une petite action ou note ce que tu veux reprendre demain.'
}
