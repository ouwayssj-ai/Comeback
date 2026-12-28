import {ritual} from './discipline.js'
import {tr,locale} from './locale.js'
import {dueNow} from './business.js'
export const days=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim']
export const modes={sport:'Sport',business:'Business',total:'Total'}
import {sports,sectors,stages,zones,gear,styles,audiences,priorities,workout,businessMission,sportTitle} from './personal.js'
export {sports,sectors,stages,zones,gear,styles,audiences,priorities,workout}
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
export const nice=(d,options=undefined)=>new Date(d+'T12:00Z').toLocaleDateString(locale(),{...(options||{weekday:'long',day:'numeric',month:'long'}),timeZone:'UTC'})
export const quote=d=>quotes[Math.floor(Date.parse(d)/86400000)%quotes.length]
export function newProfile(date,tz,mode='total'){
 return {name:'',mode,tz,start:date,days:[wd(date),(wd(date)+2)%7,(wd(date)+4)%7],minutes:30,sport:sports[0],zones:[zones[0]],style:styles[0],sportDetail:'',level:0,equipment:gear[0],project:'',sector:sectors[0],specialty:'',audience:audiences[0],priority:priorities[0],stage:0,target:500,why:'',horizon:30,reminders:['08:00','12:30','17:00','20:30'],tone:0}
}
export const fresh=p=>({p,log:{},deals:[],letter:'',unlock:'',focus:0})
const flows=[
 [['Écoute ton public','Décris une personne précise. Note trois situations où elle perd du temps.'],['Cherche une preuve','Relève deux problèmes exprimés publiquement. Reformule-les sans copier de données personnelles.'],['Compare deux idées','Pour chaque idée, estime son utilité, sa facilité et le temps de réalisation. Choisis-en une.'],['Teste ton intuition','Pose une question ouverte à une personne volontaire. Note ce qu’elle fait déjà pour résoudre ce problème.']],
 [['Écris ta promesse','Formule une phrase qui précise qui tu aides, avec quel livrable et sous quel délai.'],['Construis un exemple','Prépare un extrait concret à montrer. Limite-toi à un seul bénéfice.'],['Cadre ton prix','Liste tes coûts et ton temps. Écris un tarif et ce qui est inclus, puis compare-le à deux offres.'],['Répète ton pitch','Explique ton offre en 30 secondes. Retire une phrase vague, puis refais une prise.']],
 [['Qualifie tes prospects','Repère deux personnes ou structures qui ont explicitement besoin de ton offre. Ajoute leurs alias dans ton suivi.'],['Ouvre une conversation','Prépare un message personnel pour un contact qui accepte les échanges. Termine par une question simple.'],['Prépare une proposition','Résume le besoin en une phrase. Ajoute ton livrable, le prix et une date réaliste.'],['Fais le point sur tes relances','Relis les échanges. Programme une relance utile uniquement si elle est bienvenue.']],
 [['Demande un retour','Choisis un client. Demande-lui quel résultat lui a le plus servi et ce qui lui manque.'],['Améliore ton offre','Transforme un retour en une modification concrète du livrable ou de l’accueil.'],['Prépare la suite','Décris une suite pertinente pour un client existant avec le bénéfice attendu.'],['Fais tes comptes','Vérifie les montants encaissés, les coûts et le temps passé. Choisis une amélioration pour la semaine.']]
]
export function plan(s,d,short=false){
 const p=s.p, hist=Object.entries(s.log).filter(([k])=>k<d).sort(([a],[b])=>a.localeCompare(b))
 const count=k=>hist.filter(([,a])=>a.done?.includes(k)).length
 const tasks=[], minutes=short?5:Math.floor(p.minutes/(p.mode==='total'?2:1))
 if(d>=p.start&&p.days.includes(wd(d))){
  if(p.mode!=='business'){
    const past=hist.filter(([,a])=>a.done?.includes('sport')),last=past.at(-1)?.[1]?.effort
    const light=last===2||past.filter(([k])=>diff(d,k)<3).length>=2
    const list=workout(p,count('sport'),short||light||minutes<8,light?-1:last===0&&past.length>=3?1:0)
    const body=[(p.sport===sports.at(-1)&&p.sportDetail)||p.sport,p.equipment,p.style&&p.style!==styles[0]?p.style:''].filter(Boolean).join(' · ')
    tasks.push({id:'sport',title:sportTitle(p,short,light,count('sport')),body,minutes:Math.ceil(list.reduce((a,b)=>a+Number(b[2]),0)/60),list})
  }
  if(p.mode!=='sport'){
    const n=count('business'),index=Math.min(3,p.stage+Math.floor(n/4)),due=dueNow(s.deals,d)
    tasks.push({id:'business',minutes,...businessMission(p,n,flows[index][n%4],due,short)})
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
export function notification(s,d,i,lang='fr'){
 const message=text=>tr(text,lang)
 const undone=tasks(s,d).filter(t=>!s.log[d]?.done?.includes(t.id))
 if(s.p.barrier!=null){
  const en=lang==='en',pending=!s.log[d]?.ritual
  const training=undone.some(t=>t.id==='sport')
  if(training&&i===Math.min(s.p.slot??2,2)){
   const cue=s.p.tone?(en?'One step at a time. Your workout is ready.':'Un pas à la fois. Ta séance est prête.'):(en?'Time for your workout.':'C’est l’heure de ta séance.')
   return cue+(en?' Short on time? Try 5 minutes.':' Peu de temps ? Essaie 5 minutes.')
  }
  if(i===0)return pending?ritual(s.p,d,lang):(en?'You kept your word today.':'Tu as tenu parole aujourd’hui.')
  if(!pending&&!undone.length)return null
  if(i===1&&pending)return (en?'Your daily challenge · ':'Ton défi du jour · ')+ritual(s.p,d,lang)
  if(!undone.length)return i===3?(en?'A moment to check off your daily challenge?':'Un moment pour valider ton défi du jour ?'):null
 }
 if(i===0)return message(quote(d))
 if(!undone.length)return null
 if(i===1)return message('Un moment pour toi ? Il te reste ')+undone.length+message(' action')+(undone.length>1?'s':'')+message(' pour aujourd’hui.')
 if(i===2)return message(s.p.tone?'Ton objectif compte toujours.':'Hé, souviens-toi de ce que tu t’étais promis.')+message(' On s’y remet cinq minutes ?')
 return message('Le soir est là. Choisis une petite action ou note ce que tu veux reprendre demain.')
}
// Fixed-length chapters. Only recorded completions count, including a real mission on a rest day.
export function chapter(s,d){
 const p=s.p,offset=Math.max(0,diff(d,p.start)),index=Math.floor(offset/p.horizon)
 const first=add(p.start,index*p.horizon),last=add(first,p.horizon-1)
 const dates=Array.from({length:p.horizon},(_,i)=>add(first,i))
 const target=dates.filter(k=>p.days.includes(wd(k))).length
 const summits=Object.keys(s.log).filter(k=>k>=first&&k<=d&&complete(s,k)).length
 const progress=Math.min(1,summits/Math.max(1,target))
 return {first,last,number:index+1,elapsed:offset%p.horizon+1,target,summits,progress}
}

// A day's camp begins where the preceding completed stage ended. Today's fraction
// counts toward the long expedition, but never animates earlier days again.
export function ascentProgress(s,d){
 const c=chapter(s,d),list=tasks(s,d),count=list.length
 const n=list.filter(t=>s.log[d]?.done?.includes(t.id)).length
 const prior=Object.keys(s.log).filter(k=>k>=c.first&&k<d&&s.log[k]?.done?.length).reduce((sum,k)=>{
  const items=tasks(s,k)
  return sum+(items.length?items.filter(t=>s.log[k].done.includes(t.id)).length/items.length:0)
 },0)
 const position=count?n/count:0,den=Math.max(1,c.target)
 return {...c,count,n,position,camp:Math.min(1,prior/den),progress:Math.min(1,(prior+position)/den)}
}
