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
const profile=z.object({name:z.string().trim().min(1).max(32),start:date,tz:z.string().max(60).refine(s=>{try{new Intl.DateTimeFormat('fr',{timeZone:s});return true}catch{return false}}),mode:z.enum(['sport','business','total']),days:z.array(integer.max(6)).min(1).max(7),minutes:integer.min(10).max(180),sport:z.enum(sports),level:integer.max(2),equipment:z.enum(gear),favorites:z.array(z.string().max(85)).max(3).optional(),zones:z.array(z.enum(zones)).min(1).max(3).optional(),style:z.enum(styles).optional(),sportDetail:z.string().max(85).optional(),specialty:z.string().max(85).optional(),audience:z.enum(audiences).optional(),priority:z.enum(priorities).optional(),project:z.string().max(45),sector:z.enum(sectors),stage:integer.max(3),target:z.number().min(1).max(10000000),why:text,horizon:integer.min(7).max(365),reminders:times,barrier:integer.max(3).optional(),slot:integer.max(3).optional(),tone:integer.max(1)})
// The trial belongs to the account, never the editable profile or the device clock.
export function trialUntil(a){
 if(!a||a.active||a.paid!=null||a.mid||!Number.isSafeInteger(a.created)||a.created<=0)return 0
 try{const accepted=JSON.parse(a.accepted||'{}');return accepted.trial===1&&accepted.verified===a.created?a.created+72*3600000:0}catch{return 0}
}
export const inTrial=(a,now)=>now>=a?.created&&now<trialUntil(a)
const studio=z.object({offer:z.string().max(140),client:z.string().max(85),benefit:z.string().max(140),delay:z.string().max(55),price:z.number().min(0).max(1e7),cost:z.number().min(0).max(1e7),hours:z.number().min(0).max(1e5)})
const entry=z.object({ritual:z.boolean().optional(),work:text.optional(),done:z.array(caption).max(25).optional(),base:z.array(task).max(2).optional(),custom:z.array(task).max(20).optional(),effort:integer.max(2).optional(),short:z.boolean().optional(),note:text.optional(),time:integer.optional(),record:z.string().max(150).optional()})
export const model=z.object({studio:studio.optional(),p:profile,log:z.record(date,entry),deals:z.array(z.object({id:caption,name:caption,draft:text.optional(),stage:integer.max(4),amount:z.number().min(0).max(100000000),next:z.union([date,z.literal('')]),note:text})).max(500),letter:text,unlock:z.union([date,z.literal('')]),focus:integer})
export const email=z.string().trim().max(254).toLowerCase().email()
export const code=z.string().min(10).max(128)
export const fields=['company','form','address','register','vat','director','phone','support','mediator','host','transfers','data','guarantee']
export const legalSchema=z.object(Object.fromEntries(fields.map(k=>[k,text.optional()])))
export function legalReady(info){return fields.every(k=>info[k]?.trim())&&email.safeParse(info.support).success}
export const endpointOk=x=>{try{const u=new URL(x)
 return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/^(fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname)
}catch{return false}}
export const subscription=z.object({endpoint:z.string().max(3000).refine(endpointOk),keys:z.object({auth:z.string().regex(/^[A-Za-z0-9_-]{22}={0,2}$/),p256dh:z.string().regex(/^B[A-Za-z0-9_-]{86}=?$/)})})
export const mailOK=e=>!!((e.RESEND_API_KEY||e.BREVO_API_KEY)&&email.safeParse(e.MAIL_FROM).success)
export const apiSync=e=>e.WHOP_SYNC==='api'&&e.WHOP_TRIAL_DAYS==='3'&&e.PAYMENT_RECONCILIATION==='on'&&!!e.WHOP_PRODUCTS_API_KEY
export const canSell=(e,info)=>!!(e.MODE==='production'&&e.SALES==='on'&&e.PAYMENT_RECONCILIATION==='on'&&(apiSync(e)||(!e.WHOP_SYNC&&e.WHOP_WEBHOOK_SECRET))&&e.WHOP_CHECKOUT_API_KEY&&e.WHOP_PRODUCTS_API_KEY&&legalReady(info)&&mailOK(e)&&e.APP_ORIGIN?.startsWith('https://'))
export async function whop(e,route,body,idempotencyKey){
 const key=body?e.WHOP_CHECKOUT_API_KEY:/^payments[?\/]/.test(route)?(e.WHOP_PAYMENT_READ_API_KEY||e.WHOP_PRODUCTS_API_KEY):e.WHOP_PRODUCTS_API_KEY
 const r=await fetch('https://api.whop.com/api/v1/'+route,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Api-Version-Date':'2026-12-16-2',...(idempotencyKey?{'Idempotency-Key':idempotencyKey}:{})},redirect:'manual',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(9000)})
 if(!r.ok) fail(503,'Whop ne répond pas pour le moment. Réessaie plus tard.')
 return r.json()
}
export const whopUrl=url=>{try{let u=new URL(url);return /^https:$/.test(u.protocol)&&!u.username&&!u.password&&!u.port&&/(^|\.)whop\.com$/.test(u.hostname)&&!/fondateur/i.test(decodeURIComponent(u.href))}catch{return false}}
export function memberOK(m,e){return !!m&&m.product_id===e.WHOP_PRODUCT&&m.variant_id===e.WHOP_VARIANT&&(m.account_id||m.account?.id)===e.WHOP_ACCOUNT&&/^user_\w+$/.test(m.user_id)&&/^mem_\w+$/.test(m.id)}
export function gatePage(bad=false,lang='fr',shop=false){
 const en=lang==='en'
 const title=shop?(en?'Manage sales':'Gérer les ventes'):(en?'Private access':'Accès privé')
 return new Response(`<!doctype html><html lang="${en?'en':'fr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · COMEBACK</title><style>
 *{box-sizing:border-box}body{display:grid;place-items:center;min-height:100svh;margin:0;background:radial-gradient(ellipse at 75% 110%,#462512,transparent 58%),#0c0c0d;color:#fff;font:16px system-ui}
 main{width:min(415px,90%);padding:36px 26px;background:#151515;border-radius:22px;border:1px solid #343331;box-shadow:0 40px 90px #07070780}
 strong{font:italic 1000 23px system-ui;letter-spacing:-1px}i{color:#ff7528}h1{font-size:30px;margin:36px 0 8px;letter-spacing:-1.3px}p,label{color:#c4c4c4;font-size:15px;line-height:1.55}input,button{width:100%;border-radius:11px;font-size:16px;padding:16px}input{margin:8px 0 18px;background:#090909;color:white;border:1px solid #555;outline-color:#ff7528}button{background:#ff7225;color:#100b09;border:none;font-weight:800;cursor:pointer}form{margin-top:24px}
 </style></head><body><main><strong><svg width="40" style="vertical-align:middle" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
<path fill="#ff762b" d="M114 23A60 60 0 1 0 117 94L91 94A40 40 0 1 1 98 37Z"/>
<path fill="#ff762b" d="M44 104 88 61l7 10 14-24 18 42h-16l-4-10-10 15-10-11-22 23Z"/>
<circle fill="#fff9f3" cx="65" cy="38" r="8.5"/>
<path fill="#fff9f3" d="M27 89 46 64 34 66l8-12 16-6q5-2 10 1l8 3 19-17 8-2-2 8-24 24-12-4-6 7 11 4-17 17-11 1 11-12-5-2-14 17Z"/>
</svg>
 COMEBACK</strong><h1>${title}</h1><p>${en?'Use your personal access code to open COMEBACK on this device.':'Utilise ton code d’accès personnel pour ouvrir l’application sur cet appareil.'}</p>
 <form action="/unlock" method="post">${shop?'<input type="hidden" name="next" value="sales">':''}<input type="hidden" name="lang" value="${en?'en':'fr'}"><label>${en?'Access code':'Code d’accès'}<input name="key" type="password" maxlength="96" required autocomplete="current-password"></label>${bad?'<p role="alert">'+(en?'Invalid code. Check that you copied the whole code.':'Code incorrect. Vérifie que tu as copié le code complet.')+'</p>':''}<button>${en?'Open':'Ouvrir'} COMEBACK →</button></form><p><a style="color:#ff985b" href="/owner?${shop?'ventes=1&':''}lang=${en?'fr':'en'}" lang="${en?'fr':'en'}">${en?'Français':'English'}</a></p></main></body></html>`,{status:401,headers:{'Content-Type':'text/html;charset=UTF-8'}})
}
