import {buildPushHTTPRequest} from '@pushforge/builder'
import {day,notification} from '../src/plan.js'
import {mailOK} from './common.js'
export async function keys(){
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
 return {privateJWK:await crypto.subtle.exportKey('jwk',pair.privateKey),pub:Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url')}
}
export async function push(key,subscription,origin,body,tag){
 const args=await buildPushHTTPRequest({privateJWK:key.privateJWK,subscription,message:{payload:{title:'COMEBACK',body,tag},adminContact:origin,options:{ttl:900}}})
 return (await fetch(args.endpoint,{method:'POST',headers:args.headers,body:args.body,redirect:'error',signal:AbortSignal.timeout(7000)})).status
}
export function readyReminders(s,now){
 const tz=s.p.tz,d=day(now,tz)
 const local=new Intl.DateTimeFormat('fr-FR',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now)
 const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
 return s.p.reminders.flatMap((time,i)=>{
  const delta=mins(local)-mins(time)
  if(!time||delta<0||delta>=10)return []
  const body=notification(s,d,i)
  return body?[{tag:d+'-'+i,body}]:[]
 })
}
export async function sendMail(env,to,subject,textContent){
 if(!mailOK(env))return false
 try{return (await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({sender:{name:'COMEBACK',email:env.MAIL_FROM},to:[{email:to}],subject,textContent}),signal:AbortSignal.timeout(9000)})).ok}catch{return false}
}
export const welcome='Bienvenue dans COMEBACK !\n\nChoisis ton parcours Sport, Business ou Total. Fixe un objectif qui compte pour toi et réserve ton premier créneau. Ouvre « Aujourd’hui » pour lancer ta première mission. Si ton planning change, passe en version courte.\n\nUn pas suffit pour reprendre. À toi de jouer.'
