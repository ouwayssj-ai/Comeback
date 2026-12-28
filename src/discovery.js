// Public preview only. Nothing here is an entitlement for an online account.
export const storageKey='comeback:discovery:1'
export const duration=72*3600000
export function loadLocal(store){
 const raw=store.getItem(storageKey)
 if(raw===null)return null
 const v=JSON.parse(raw)
 const s=v?.state,p=s?.p
 if(!Number.isSafeInteger(v?.revision)||v.revision<1||!Number.isFinite(v.began)||
    typeof p?.name!=='string'||!['sport','business','total'].includes(p.mode)||
    !Array.isArray(p.days)||!p.days.length||!Array.isArray(s.deals)||!s.log||
    typeof p.start!=='string'||!Number.isFinite(Date.parse(p.start)))throw Error('Sauvegarde illisible')
 new Intl.DateTimeFormat('fr',{timeZone:p.tz})
 return v
}
export function localProfile(record,now=Date.now()){
 if(!record)return null
 const trialUntil=record.began+duration
 return {...record,trialUntil,serverNow:now,localStart:now,access:now<trialUntil}
}
export function writeLocal(store,previous,state,now=Date.now()){
 const current=loadLocal(store)
 if((current?.revision??0)!==previous.revision||current?.began!==previous.began)
   throw Error('Ta progression a changé dans un autre onglet. Recharge la page avant de continuer.')
 const next={began:current?.began??now,revision:previous.revision+1,state}
 try{store.setItem(storageKey,JSON.stringify(next))}
 catch(error){
  if(!current&&['SecurityError','QuotaExceededError'].includes(error.name))throw error
  throw Error('Espace insuffisant. Exporte ta progression puis libère de la place.')
 }
 return localProfile(next,now)
}
export function dailyStep(s,d){
 const n=Math.floor(Date.parse(d)/86400000)
 const sport=s.p.mode==='sport'||(s.p.mode==='total'&&n%2===0)
 const list=sport?[
  ['Prépare ta séance','Choisis une heure et un lieu pour ta prochaine séance. Prépare ta tenue.'],
  ['Deux minutes pour bouger','Marche tranquillement à ton rythme, en faisant une pause si besoin.'],
  ['Trouve ton rythme','Choisis un moment de la semaine où tu peux bouger sans te presser. Réserve-le dans ton agenda.'],
  ['Récupération','Prends une minute pour détendre tes épaules et respirer tranquillement.'],
  ['Ton prochain pas','Note un mouvement qui t’a plu. Choisis quand tu souhaites le refaire.']
 ]:[
  ['Clarifie ton offre','Résume en une phrase le problème que résout ton projet et pour qui.'],
  ['Donne une preuve','Trouve un exemple concret qui montre le résultat de ton offre.'],
  ['Teste ton message','Lis ton offre à voix haute. Remplace un terme vague par un résultat précis.'],
  ['Ton prix de départ','Note tes coûts, puis le temps que demande une commande.'],
  ['Une question utile','Prépare une question pour comprendre la dernière difficulté de ton client type.']
 ]
 return list[n%list.length]
}

// A questionnaire is a draft, never a membership or a local trial.
// Keep it separate from historical progress, scoped to this browser tab.
export const setupKey='comeback:setup:1'
export function readSetup(store,now=Date.now()){
 try{
  const draft=JSON.parse(store.getItem(setupKey)||'null')
  if(!draft||!Number.isFinite(draft.at)||draft.at>now||now-draft.at>=86400000){store.removeItem(setupKey);return null}
  return loadLocal({getItem:()=>JSON.stringify({began:draft.at,revision:1,state:draft.state})})
 }catch{return null}
}
export const storefront=app=>!!(app?.local&&app.whopLogin&&(app.sales||app.offerVersion))
