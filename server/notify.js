import {day,notification} from '../src/plan.js'
import {mailOK} from './common.js'
export async function keys(){
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
 return {privateJWK:await crypto.subtle.exportKey('jwk',pair.privateKey),pub:Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url')}
}
// RFC 8291 / RFC 8188: modern Web Push content coding (aes128gcm).
const enc=new TextEncoder()
const bytes=v=>Buffer.from(v,'base64url')
const b64=v=>Buffer.from(v).toString('base64url')
const concat=(...v)=>Buffer.concat(v.map(x=>Buffer.from(x)))
async function hkdf(ikm,salt,info,len){
 const k=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits'])
 return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,len*8))
}
export async function makePushRequest(key,subscription,origin,body,tag){
 const ua=bytes(subscription.keys.p256dh),auth=bytes(subscription.keys.auth)
 if(ua.length!==65||ua[0]!==4||auth.length!==16)throw Error('Souscription push invalide')
 const device=await crypto.subtle.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[])
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])
 const pub=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey))
 const secret=await crypto.subtle.deriveBits({name:'ECDH',public:device},pair.privateKey,256)
 const ikm=await hkdf(secret,auth,concat(enc.encode('WebPush: info'),[0],ua,pub),32)
 const salt=crypto.getRandomValues(new Uint8Array(16))
 const cek=await hkdf(ikm,salt,enc.encode('Content-Encoding: aes128gcm\0'),16)
 const nonce=await hkdf(ikm,salt,enc.encode('Content-Encoding: nonce\0'),12)
 const cipher=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt'])
 const plaintext=concat(enc.encode(JSON.stringify({title:'COMEBACK',body,tag})),[2])
 if(plaintext.length>3994)throw Error('Notification trop longue')
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,tagLength:128},cipher,plaintext)
 const record=Buffer.alloc(5);record.writeUInt32BE(4096,0);record[4]=pub.length
 const payload=concat(salt,record,pub,ciphertext)
 const jwt=b64(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+b64(JSON.stringify({aud:new URL(subscription.endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:origin}))
 const signing=await crypto.subtle.importKey('jwk',key.privateJWK,{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signing,enc.encode(jwt))
 return {endpoint:subscription.endpoint,headers:{'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream','TTL':'900','Urgency':'high','Authorization':'vapid t='+jwt+'.'+b64(sig)+', k='+key.pub},body:payload}
}
export async function push(key,subscription,origin,body,tag){
 const args=await makePushRequest(key,subscription,origin,body,tag)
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
