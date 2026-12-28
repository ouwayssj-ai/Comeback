import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {initialLanguage,languageKey,tr,missionTitle,instruction} from '../src/locale.js'
import {english} from '../src/english.js'
import {deviceInfo,pushStatus,validTimes} from '../src/device.js'
import * as plan from '../src/plan.js'
import {htmlLetter} from '../server/mail.js'
import {messageFor} from '../server/sync.js'
import {discovery} from '../server/discovery.js'

test('Le choix enregistré prime sur la langue du navigateur, même après rechargement',()=>{
 assert.equal(initialLanguage(k=>k===languageKey?'en':null,'fr-FR'),'en')
 assert.equal(initialLanguage(()=>{throw Error('storage disabled')},'en-GB'),'en')
 assert.equal(initialLanguage(()=>'de','es-ES'),'fr')
 assert.equal(initialLanguage(()=>'fr','en-US'),'fr')
 assert.equal(tr('3,99 €','en'),'€3.99')
 assert.equal(tr('3,99 €','fr'),'3,99 €')
 assert.equal(tr('toString','en'),'toString')
})
test('Chaque libellé littéral, objectif, citation et consigne sportive a une version anglaise',()=>{
 const missing=new Set()
 const check=x=>{if(x.trim()&&!Object.hasOwn(english,x.trim()))missing.add(x)}
 for(const file of readdirSync('src').filter(x=>x.endsWith('.tsx'))){
  const code=readFileSync('src/'+file,'utf8')
  for(const [,q,raw] of code.matchAll(/\btr\((['"])(.*?)\1\s*\)/gu)){
   if(!raw.includes(q)&&!raw.includes('\\'))check(raw)
  }
 }
 for(const list of [plan.sports,plan.sectors,plan.stages,plan.zones,plan.gear,plan.styles,plan.audiences,plan.priorities,plan.quotes])list.forEach(check)
 const p=plan.newProfile('2026-12-28','Europe/Paris')
 for(const zone of plan.zones)for(const sport of plan.sports)for(let i=0;i<plan.gear.length;i++){
  for(const [name,tip] of plan.workout({...p,zones:[zone],sport,equipment:plan.gear[i]},i)){
   check(name);check(tip)
  }
 }
 assert.deepEqual([...missing],[])
})
test('Les missions historiques changent de langue sans modifier le contenu personnel',()=>{
 const t={id:'sport',title:'Renforcement · Jambes + Bras'}
 const mine={id:'custom-1',title:'Jambes',body:'Ne rien modifier'}
 const before=JSON.stringify([t,mine])
 try{
  globalThis.document={documentElement:{lang:'en'}}
  assert.equal(missionTitle(t),'Strength · Legs + Arms')
  assert.equal(missionTitle(mine),mine.title)
  assert.equal(instruction(mine),mine.body)
  assert.match(instruction({id:'business',body:'Reprends le dossier « Jambes ». Mets à jour le suivi uniquement si un échange est bienvenu.'}),/Review “Jambes”/)
  assert.equal(JSON.stringify([t,mine]),before)
 }finally{delete globalThis.document}
})
test('Les rappels suivent la langue du compte et respectent les missions terminées',()=>{
 const d='2026-12-28',s=plan.fresh(plan.newProfile(d,'Europe/Paris'))
 for(let i=0;i<4;i++)assert.notEqual(plan.notification(s,d,i,'fr'),plan.notification(s,d,i,'en'))
 assert.match(plan.notification(s,d,1,'en'),/2 actions/)
 s.log[d]={done:['sport','business']}
 for(let i=1;i<4;i++)assert.equal(plan.notification(s,d,i,'en'),null)
 assert.equal(plan.notification(s,d,0,'en'),english[plan.quote(d)])
})
test('Installation iPhone, iPad, Android, navigateur intégré et permissions bloquées',()=>{
 const iphone=deviceInfo('iPhone AppleWebKit Safari','iPhone',1)
 const ipad=deviceInfo('Macintosh Safari','MacIntel',5)
 const android=deviceInfo('Android Chrome Mobile','Linux',1)
 const webview=deviceInfo('Android; wv) ChatGPT','Linux',2)
 for(const device of [iphone,ipad,webview])assert.equal(pushStatus(device,false,true,'default'),'install')
 assert.equal(pushStatus(iphone,true,true,'default'),'ready')
 assert.equal(pushStatus(android,false,true,'denied'),'blocked')
 assert.equal(pushStatus(android,false,false,'default'),'unsupported')
 assert.equal(pushStatus(android,false,true,'granted'),'ready')
 assert.equal(validTimes(['08:00','12:30','','20:30']),true)
 for(const bad of [['','','',''],['25:30','','',''],['08:00','','08:00',''],['00:00']])assert.equal(validTimes(bad),false)
})
test('Le manifeste anglais est public en découverte, les préférences du compte restent privées',()=>{
 const env={PUBLIC_ORIGIN:'https://comeback.test',MODE:'private',SALES:'off'}
 const access=path=>discovery(new Request(env.PUBLIC_ORIGIN+path),env)
 assert.equal(access('/app-en.webmanifest'),'asset')
 assert.equal(access('/api/language'),null)
 assert.equal(access('/api/export'),null)
})
test('Les reçus en anglais confirment le tarif TTC et échappent le texte fourni',()=>{
 const origin='https://comeback.test'
 for(const event of ['trial','welcome','refund']){
  const [subject,body]=messageFor(event,origin,'en')
  assert.match(body,/€3\.99/)
  const html=htmlLetter(subject,body+'\n<img src=x>',origin,'en')
  assert.match(html,/<html lang="en">/)
  assert(!html.includes('<img'))
  assert.match(html,/Open COMEBACK/)
 }
})

import {contact,orders,manageLink,supportPage,draftLink} from '../src/contact.js'
test('La résiliation mène au portail Whop et le support ne partage aucun détail du compte dans le lien',()=>{
 assert.equal(supportPage('#resiliation'),'Résilier votre contrat')
 assert.equal(supportPage('#retractation'),'Renoncer au contrat ici')
 assert.equal(supportPage('#reset=example'),undefined)
 const direct='https://whop.com/billing/manage/mber_123/'
 assert.equal(manageLink(direct),direct)
 for(const target of [undefined,'https://whop.com/checkout/test','http://whop.com/','https://user@whop.com/billing/manage/mem_1/','https://example.invalid/'])assert.equal(manageLink(target),orders)
 const draft=new URL(draftLink(contact.support,'Demande','a & b'))
 assert.equal(draft.protocol,'mailto:');assert.equal(draft.pathname,contact.support)
 assert.equal(draft.searchParams.get('body'),'a & b')
})
