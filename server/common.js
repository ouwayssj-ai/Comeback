import {z} from 'zod'
import {sports,sectors,zones,styles,gear,audiences,priorities} from '../src/plan.js'
import {argon2id} from '@noble/hashes/argon2.js'
import {bytesToHex} from '@noble/hashes/utils.js'
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto'
export const id=()=>randomBytes(24).toString('base64url')
export const sha=s=>createHash('sha256').update(s).digest('hex')
export const same=(a,b)=>!!a&&!!b&&timingSafeEqual(Buffer.from(sha(a)),Buffer.from(sha(b)))
export const password=(pass,salt)=>bytesToHex(argon2id(pass,salt,{m:19456,t:2,p:1,dkLen:32}))
export const fail=(status,error)=>{throw Response.json({error},{status})}
const date=z.iso.date()
const times=z.array(z.union([z.literal(''),z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)])).length(4).refine(a=>a.filter(Boolean).length===new Set(a.filter(Boolean)).size)
const text=z.string().max(2000)
const caption=z.string().trim().min(1).max(85)
const integer=z.number().int().min(0)
const task=z.object({id:caption,title:caption,body:text,minutes:integer.max(240),list:z.array(z.tuple([caption,text,integer.max(1800)])).max(35).optional()})
const profile=z.object({name:z.string().trim().min(1).max(32),start:date,tz:z.string().max(60).refine(s=>{try{new Intl.DateTimeFormat('fr',{timeZone:s});return true}catch{return false}}),mode:z.enum(['sport','business','total']),days:z.array(integer.max(6)).min(1).max(7),minutes:integer.min(10).max(180),sport:z.enum(sports),level:integer.max(2),equipment:z.enum(gear),zones:z.array(z.enum(zones)).min(1).max(3).optional(),style:z.enum(styles).optional(),sportDetail:z.string().max(85).optional(),specialty:z.string().max(85).optional(),audience:z.enum(audiences).optional(),priority:z.enum(priorities).optional(),project:z.string().max(45),sector:z.enum(sectors),stage:integer.max(3),target:z.number().min(1).max(10000000),why:text,horizon:integer.min(7).max(365),reminders:times,tone:integer.max(1)})
const entry=z.object({done:z.array(caption).max(25).optional(),base:z.array(task).max(2).optional(),custom:z.array(task).max(20).optional(),effort:integer.max(2).optional(),short:z.boolean().optional(),note:text.optional(),time:integer.optional(),record:z.string().max(150).optional()})
export const model=z.object({p:profile,log:z.record(date,entry),deals:z.array(z.object({id:caption,name:caption,stage:integer.max(4),amount:z.number().min(0).max(100000000),next:z.union([date,z.literal('')]),note:text})).max(500),letter:text,unlock:z.union([date,z.literal('')]),focus:integer})
export const email=z.string().trim().max(254).toLowerCase().email()
export const code=z.string().min(10).max(128)
export const fields=['company','form','address','register','vat','director','phone','support','mediator','host','transfers','data','guarantee']
export const legalSchema=z.object(Object.fromEntries(fields.map(k=>[k,text.optional()])))
export function legalReady(info){return fields.every(k=>info[k]?.trim())&&email.safeParse(info.support).success}
export const endpointOk=x=>{try{const u=new URL(x)
 return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/^(fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname)
}catch{return false}}
export const subscription=z.object({endpoint:z.string().max(3000).refine(endpointOk),keys:z.object({auth:z.string().regex(/^[A-Za-z0-9_-]{22}={0,2}$/),p256dh:z.string().regex(/^B[A-Za-z0-9_-]{86}=?$/)})})
export const mailOK=e=>!!(e.BREVO_API_KEY&&email.safeParse(e.MAIL_FROM).success)
export const canSell=(e,info)=>!!(e.MODE==='production'&&e.SALES==='on'&&e.WHOP_WEBHOOK_SECRET&&e.WHOP_CHECKOUT_API_KEY&&e.WHOP_PRODUCTS_API_KEY&&legalReady(info)&&mailOK(e)&&e.APP_ORIGIN?.startsWith('https://'))
export async function whop(e,route,body){
 const key=body?e.WHOP_CHECKOUT_API_KEY:e.WHOP_PRODUCTS_API_KEY
 const r=await fetch('https://api.whop.com/api/v1/'+route,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Api-Version-Date':'2026-12-16-2'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(9000)})
 if(!r.ok) fail(503,'Whop ne répond pas pour le moment. Réessaie plus tard.')
 return r.json()
}
export const whopUrl=url=>{try{let u=new URL(url);return /^https:$/.test(u.protocol)&&/(^|\.)whop\.com$/.test(u.hostname)&&!/fondateur/i.test(decodeURIComponent(u.href))}catch{return false}}
export function memberOK(m,e){return m.product_id===e.WHOP_PRODUCT&&m.variant_id===e.WHOP_VARIANT&&(m.account_id||m.account?.id)===e.WHOP_ACCOUNT&&/^user_\w+$/.test(m.user_id)&&/^mem_\w+$/.test(m.id)}
export function gatePage(bad=false){
 return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Accès privé · COMEBACK</title><style>
 *{box-sizing:border-box}body{display:grid;place-items:center;min-height:100svh;margin:0;background:radial-gradient(ellipse at 75% 110%,#462512,transparent 58%),#0c0c0d;color:#fff;font:16px system-ui}
 main{width:min(415px,90%);padding:36px 26px;background:#151515;border-radius:22px;border:1px solid #343331;box-shadow:0 40px 90px #07070780}
 strong{font:italic 1000 23px system-ui;letter-spacing:-1px}i{color:#ff7528}h1{font-size:30px;margin:36px 0 8px;letter-spacing:-1.3px}p,label{color:#c4c4c4;font-size:15px;line-height:1.55}input,button{width:100%;border-radius:11px;font-size:16px;padding:16px}input{margin:8px 0 18px;background:#090909;color:white;border:1px solid #555;outline-color:#ff7528}button{background:#ff7225;color:#100b09;border:none;font-weight:800;cursor:pointer}form{margin-top:24px}
 </style></head><body><main><strong><svg width="37" style="vertical-align:middle" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 88" fill="#ff6c21">
<path d="M22 84 47 67h9L82 13l33 71H96L81 48 65 84Z"/>
<circle cx="45" cy="12.5" r="9" fill="#fff9f3"/>
<path fill="#fff9f3" d="M0 84 16 60 29 30q4-9 13-5l12 10 12-10q4-3 6 1l-2 5-15 15q-2 2-6 0l-9-6-4 9 16-1q6 0 5 6l-3 9-12 1 1-5-14 3-14 22Z"/>
<path d="M10 48 20 25q2-4 6-3l5 2-11 27-7 1Z"/>
</svg>
 COMEBACK</strong><h1>Accès privé</h1><p>Utilise ton code d’accès personnel pour ouvrir l’application sur cet appareil.</p>
 <form action="/unlock" method="post"><label>Code d’accès<input name="key" type="password" maxlength="96" required autocomplete="current-password"></label>${bad?'<p role="alert">Code incorrect. Vérifie que tu as copié le code complet.</p>':''}<button>Ouvrir COMEBACK →</button></form></main></body></html>`,{status:401,headers:{'Content-Type':'text/html;charset=UTF-8'}})
}
