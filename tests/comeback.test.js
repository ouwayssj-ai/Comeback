import test from 'node:test'
import assert from 'node:assert/strict'
import {day,add,newProfile,fresh,stats,tasks,complete,notification} from '../src/plan.js'
import {model,canSell,memberOK,endpointOk,whopUrl,fields,subscription} from '../server/common.js'
import {keys,readyReminders,push} from '../server/notify.js'
const d='2026-12-25'
const state=(m='total')=>fresh({...newProfile(d,'Europe/Paris',m),name:'Test',project:'Montage'})
test('Les trois parcours ont leurs propres missions',()=>{
 for(const [m,ids] of [['business',['business']],['sport',['sport']],['total',['sport','business']]]){
  const s=state(m)
  assert.deepEqual(tasks(s,d).map(t=>t.id),ids)
  assert.equal(model.safeParse(s).success,true)
  assert.deepEqual(tasks(s,add(d,1)),[])
 }
})
test('Le jour local respecte les changements de date et de saison',()=>{
 assert.equal(day(new Date('2026-12-24T23:01Z'),'Europe/Paris'),d)
 assert.equal(day(new Date('2026-06-05T22:15Z'),'Europe/Paris'),'2026-06-06')
})
test('Le format court tient dans cinq minutes par discipline',()=>{
 const s=state();s.log[d]={short:true}
 assert.deepEqual(tasks(s,d).map(t=>t.minutes),[5,5])
})
test('Un jour de repos ne casse pas la série, une séance difficile allège la suivante',()=>{
 const s=state();s.log[d]={done:['sport','business'],effort:2}
 const next=add(d,2)
 assert.equal(tasks(s,next)[0].title,'Récupération active')
 assert.equal(stats(s,next).streak,1)
 assert.equal(stats(s,add(d,3)).streak,0)
})
test('Le rappel de 17 h dépend de la progression, la citation reste disponible',()=>{
 const s=state(), at=new Date(d+'T16:01:00Z')
 assert.equal(readyReminders(s,at).length,1)
 assert.equal(readyReminders(s,new Date(d+'T16:15:00Z')).length,0)
 s.log[d]={done:['sport','business']}
 assert(complete(s,d))
 assert.deepEqual(readyReminders(s,at),[])
 assert(notification(s,d,0))
 assert.equal(stats(s,d).xp,40)
})
test('Au plus quatre créneaux par compte, sans doublons de clé sur 25 comptes',()=>{
 const s=state()
 const tags=new Set()
 for(let n=0;n<25;n++)for(const t of ['07:00','11:30','16:00','19:30']){
  for(const a of readyReminders(s,new Date(d+'T'+t+':00Z')))tags.add(n+'-'+a.tag)
 }
 assert.equal(tags.size,100)
})
test('Le suivi distingue devis et encaissements',()=>{
 const s=state();s.deals=[{stage:2,amount:900},{stage:3,amount:25.5}]
 assert.equal(stats(s,d).income,25.5)
})
test('Les ventes restent impossibles en privé, même avec toutes les clés',()=>{
 const info=Object.fromEntries(fields.map(k=>[k,'a@example.org']))
 const env={SALES:'on',PAYMENT_RECONCILIATION:'on',MODE:'private',BREVO_API_KEY:'test',MAIL_FROM:'a@example.org',WHOP_PRODUCTS_API_KEY:'a',WHOP_CHECKOUT_API_KEY:'b',WHOP_WEBHOOK_SECRET:'c',APP_ORIGIN:'https://example.org'}
 assert(!canSell(env,info));assert(canSell({...env,MODE:'production'},info))
 assert(!canSell({...env,MODE:'production',WHOP_WEBHOOK_SECRET:''},info))
 assert(!canSell({...env,MODE:'production',PAYMENT_RECONCILIATION:'off'},info))
 assert(!canSell({...env,MODE:'production'},{}))
})
test('Refus des adhésions étrangères et des redirections invalides',()=>{
 const m={id:'mem_test',product_id:'p',account:{id:'b'},variant_id:'v',user_id:'user_abc'},e={WHOP_PRODUCT:'p',WHOP_ACCOUNT:'b',WHOP_VARIANT:'v'}
 assert(memberOK(m,e));assert(!memberOK({...m,variant_id:'wrong'},e));assert(!memberOK({...m,account:{id:'x'}},e))
 assert(whopUrl('https://whop.com/checkout/test'));assert(!whopUrl('https://whop.com.example.org/test'))
 assert(!endpointOk('https://127.0.0.1/x'));assert(!endpointOk('https://fcm.googleapis.com.example.org/x'))
})
test('Construction Web Push avec une souscription de test sans envoi réseau',async()=>{
 const v=await keys(),device=await keys()
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/testing',keys:{auth:Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url'),p256dh:device.pub}}
 assert(subscription.safeParse(sub).success)
 const actual=globalThis.fetch
 let checked=false
 globalThis.fetch=async (url,opt)=>{assert.equal(url,sub.endpoint);assert.equal(opt.method,'POST');assert(opt.body.byteLength>0);checked=true;return new Response(null,{status:201})}
 try{assert.equal(await push(v,sub,'https://example.org','Essai','matin'),201);assert(checked)}finally{globalThis.fetch=actual}
})
import {chapter} from '../src/plan.js'
import {gear,zones,styles,sectors,priorities,sports} from '../src/personal.js'
test('Une nouvelle journée remet le grimpeur en bas, les sommets restent dans le cycle et dans l’historique',()=>{
 const s=state()
 s.log[d]={done:['sport']}
 assert.equal(chapter(s,d).summits,0)
 s.log[d].done.push('business')
 assert.equal(chapter(s,d).summits,1)
 assert.equal(chapter(s,add(d,2)).summits,1)
 assert(!complete(s,add(d,2)))
 assert.equal(chapter(s,add(d,30)).summits,0)
 assert.equal(stats(s,add(d,30)).finished,1)
})
test('Les anciens profils sont acceptés sans migration ni perte du journal',()=>{
 const s=state()
 for(const k of ['zones','style','priority','specialty','sportDetail','audience'])delete s.p[k]
 s.log[d]={note:'Jour 1',done:['sport'],base:tasks(s,d)}
 const restored=model.parse(s)
 assert.equal(restored.log[d].note,'Jour 1')
 assert.equal(tasks(restored,add(d,2)).length,2)
})
test('Le parcours prend en compte les zones et le matériel',()=>{
 const s=state('sport')
 Object.assign(s.p,{zones:['Dos','Bras','Épaules'],equipment:'Avec élastique',style:'Tout debout',sport:'Renforcer mon corps'})
 const plan=tasks(s,d)[0]
 assert.match(plan.title,/Dos \+ Bras \+ Épaules/)
 assert(plan.list.some(a=>a[0]==='Écartés avec élastique'))
 assert(plan.list.some(a=>a[0]==='Serrer les omoplates'))
 assert(!plan.list.some(a=>a[0]==='Pont fessier'))
 s.p.zones=['Jambes','Dos','Bras','Épaules']
 assert.equal(model.safeParse(s).success,false)
})
test('La spécialité et la priorité changent la prochaine étape business',()=>{
 const s=state('business')
 Object.assign(s.p,{sector:'Montage vidéo',priority:'Décrocher un premier client',specialty:'Formats courts',audience:'Créateurs'})
 const initial=tasks(s,d)[0]
 assert.match(initial.body,/Formats courts · Créateurs/)
 assert.match(initial.body,/quinze secondes/)
 s.p.priority='Mieux m’organiser'
 assert.notEqual(initial.title,tasks(s,d)[0].title)
})
test('Tous les objectifs et variantes sont enregistrables sans dépasser le créneau',()=>{
 const s=state()
 for(const sport of sports)for(const style of styles)for(const equipment of gear){
   s.p={...s.p,sport,style,equipment,level:2,zones:['Jambes','Abdos et gainage','Dos']}
   const base=tasks(s,d)
   assert(base.reduce((n,a)=>n+a.minutes,0)<=s.p.minutes)
   assert(model.safeParse({...s,log:{[d]:{base,done:[]}}}).success)
 }
 for(const sector of sectors)for(const priority of priorities){
   Object.assign(s.p,{sector,priority})
   const task=tasks(s,d)[1]
   assert(!task.body.includes('undefined'));assert(task.title.length>0)
 }
})

// A receiver implemented independently with Node's crypto must decrypt the exact
// single-record Web Push body and verify its VAPID signature.
import {createECDH,hkdfSync,createDecipheriv,createPublicKey,verify as verifySignature} from 'node:crypto'
import {makePushRequest} from '../server/notify.js'
test('Web Push moderne aes128gcm : déchiffrement indépendant et signature VAPID',async()=>{
 const ua=createECDH('prime256v1');ua.generateKeys()
 const auth=Buffer.from(crypto.getRandomValues(new Uint8Array(16))),key=await keys()
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/testing',keys:{auth:auth.toString('base64url'),p256dh:ua.getPublicKey().toString('base64url')}}
 const r=await makePushRequest(key,sub,'https://comebackappio.com','Notification réelle','test')
 assert.equal(r.headers['Content-Encoding'],'aes128gcm');assert.equal(r.headers.Urgency,'high')
 assert.equal(r.body.readUInt32BE(16),4096);assert.equal(r.body[20],65)
 const salt=r.body.subarray(0,16),as=r.body.subarray(21,86),encrypted=r.body.subarray(86)
 const secret=ua.computeSecret(as)
 const ikm=hkdfSync('sha256',secret,auth,Buffer.concat([Buffer.from('WebPush: info\0'),ua.getPublicKey(),as]),32)
 const cek=hkdfSync('sha256',ikm,salt,Buffer.from('Content-Encoding: aes128gcm\0'),16)
 const nonce=hkdfSync('sha256',ikm,salt,Buffer.from('Content-Encoding: nonce\0'),12)
 const decipher=createDecipheriv('aes-128-gcm',Buffer.from(cek),Buffer.from(nonce))
 decipher.setAuthTag(encrypted.subarray(-16))
 const plain=Buffer.concat([decipher.update(encrypted.subarray(0,-16)),decipher.final()])
 assert.equal(plain.at(-1),2);assert.deepEqual(JSON.parse(plain.subarray(0,-1).toString()),{title:'COMEBACK',body:'Notification réelle',tag:'test'})
 const match=r.headers.Authorization.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/)
 assert(match);assert.equal(match[4],key.pub)
 assert.equal(JSON.parse(Buffer.from(match[2],'base64url')).aud,'https://fcm.googleapis.com')
 const {kty,crv,x,y}=key.privateJWK
 assert(verifySignature('sha256',Buffer.from(match[1]+'.'+match[2]),{key:createPublicKey({key:{kty,crv,x,y},format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(match[3],'base64url')))
})
import {ascentProgress} from '../src/plan.js'
test('L’ascension avance seulement de la fraction de mission, et le jour suivant reprend au camp précédent',()=>{
 const s=state('total')
 assert.equal(ascentProgress(s,d).position,0)
 const target=ascentProgress(s,d).target
 s.log[d]={done:['sport']}
 const half=ascentProgress(s,d)
 assert.equal(half.position,.5);assert.equal(half.progress,.5/target)
 s.log[d].done.push('business')
 const end=ascentProgress(s,d)
 assert.equal(end.position,1);assert.equal(end.progress,1/target)
 const tomorrow=ascentProgress(s,add(d,1))
 assert.equal(tomorrow.position,0);assert.equal(tomorrow.camp,1/target)
 assert.equal(tomorrow.progress,end.progress)
})
test('Une seule mission complète une étape quotidienne, pas toute la montagne',()=>{
 const s=state('business')
 s.log[d]={done:['business']}
 const a=ascentProgress(s,d)
 assert.equal(a.position,1);assert(a.progress>0&&a.progress<1)
})
import {trialUntil,inTrial} from '../server/common.js'
test('Essai de 72 heures côté serveur, sans réactivation des anciens comptes',()=>{
 const created=Date.parse('2026-12-26T14:00:00Z'),a={created,accepted:JSON.stringify({trial:1,verified:created})}
 const end=created+72*3600*1000
 assert.equal(trialUntil(a),end)
 assert.equal(inTrial(a,created-1),false)
 assert.equal(inTrial(a,created),true)
 assert.equal(inTrial(a,end-1),true)
 assert.equal(inTrial(a,end),false)
 for(const mod of [{paid:created},{mid:'m'},{active:1},{accepted:'{}'},{accepted:'{"trial":1}'},{accepted:'bad'},{created:null}])assert.equal(trialUntil({...a,...mod}),0)
})
import {draftOffer,projections,dueNow,guide,lineFor} from '../src/business.js'
test('L’atelier distingue coûts, chiffre encaissé, temps et ventes manquantes',()=>{
 const s=state(),o={...draftOffer(s.p),offer:'3 vidéos',price:180,cost:30,hours:3}
 const income=stats(s,d).income
 assert.deepEqual(projections(o,500,income),{remaining:500,sales:3,margin:150,hourly:50})
 assert.equal(projections(o,500,141).sales,2)
 assert.equal(projections({...o,price:0},500,0).sales,null)
 assert.equal(projections({...o,price:0.1},0.3,0).sales,3)
 assert.equal(projections({...o,cost:250},500,500).margin,-70)
 assert.match(lineFor(o),/3 vidéos/)
 s.studio=o;s.log[d]={work:'Préparer un exemple'}
 assert.equal(model.parse(s).log[d].work,s.log[d].work)
 assert.equal(model.parse(s).studio.price,180)
 assert.equal(model.safeParse({...s,studio:{...o,hours:-2}}).success,false)
})
test('Les relances les plus anciennes passent avant les nouveaux dossiers et les ventes conclues',()=>{
 const s=state('business')
 s.deals=[0,1,2,3].map(i=>({id:'c'+i,stage:i,name:'Client '+i,next:add(d,-i),note:'',amount:0,draft:'Bonjour'}))
 const due=dueNow(s.deals,d)
 assert.equal(due.length,3)
 assert.equal(due[0].name,'Client 2')
 assert.match(tasks(s,d)[0].body,/Client 2/)
 assert.match(guide(s.p,tasks(s,d)[0],draftOffer(s.p),due[0])[2],/devis/)
 assert.equal(model.parse(s).deals[0].draft,'Bonjour')
})
test('Une demi-journée de missions reste dans la progression du lendemain',()=>{
 const s=state()
 s.log[d]={done:['sport']}
 assert.equal(ascentProgress(s,add(d,1)).camp,ascentProgress(s,d).progress)
})
test('Discipline : rappel à chaque créneau choisi, défi indépendant du sport et arrêt des relances',async()=>{
 const {slots,ritual}=await import('../src/discipline.js')
 for(const [slot,reminders] of slots.entries()){
  const s=state('sport')
  Object.assign(s.p,{slot,barrier:slot,reminders})
  assert.equal(model.parse(s).p.slot,slot)
  const hour=['07:00','12:00','17:00','19:30'][slot]
  const now=new Date(d+'T'+hour+':00+01:00')
  assert.match(readyReminders(s,now)[0].body,/séance/)
  assert.notEqual(ritual(s.p,d,'fr'),ritual(s.p,add(d,1),'fr'))
  s.log[d]={done:['sport']}
  assert.equal(notification(s,d,1).includes(ritual(s.p,d,'fr')),true)
  s.log[d].ritual=true
  assert.equal(model.parse(s).log[d].ritual,true)
  for(const i of [1,2,3])assert.equal(notification(s,d,i),null)
  assert.ok(notification(s,add(d,1),1))
 }
})
