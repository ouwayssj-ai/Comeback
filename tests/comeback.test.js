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
 const env={SALES:'on',MODE:'private',BREVO_API_KEY:'test',MAIL_FROM:'a@example.org',WHOP_PRODUCTS_API_KEY:'a',WHOP_CHECKOUT_API_KEY:'b',WHOP_WEBHOOK_SECRET:'c',APP_ORIGIN:'https://example.org'}
 assert(!canSell(env,info));assert(canSell({...env,MODE:'production'},info))
 assert(!canSell({...env,MODE:'production',WHOP_WEBHOOK_SECRET:''},info))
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
