import {mailOK,email,sha} from './common.js'

const escape=t=>t.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function accountLetter(env,kind,token,lang='fr'){
 if(lang==='en'){
  const verify=kind==='verify'
  const text=verify?'Confirm your email to set a password.'+(env.WHOP_TRIAL_DAYS==='3'?' Creating an account does not trigger a payment.':''):'Follow the link to set a new password. You’ll keep your progress.'
  return [verify?'Confirm your COMEBACK account':'Reset your COMEBACK password',text+'\n\n'+env.APP_ORIGIN+'/?lang=en#'+kind+'='+token+'\n\nThis personal link works once and expires in 15 minutes. Never share it.\n\nIf you didn’t request this email, ignore it.']
 }
 const verify=kind==='verify'
 const text=verify
 ?'Confirme ton adresse pour choisir ton mot de passe.'+(env.WHOP_TRIAL_DAYS==='3'?' Créer ton compte ne déclenche aucun paiement.':'')
 :'Utilise ce lien pour choisir un nouveau mot de passe. Ta progression sera conservée.'
 return [verify?'Confirme ton compte COMEBACK':'Réinitialise ton mot de passe COMEBACK',text+'\n\n'+env.APP_ORIGIN+'/#'+kind+'='+token+'\n\nCe lien est personnel. Il expire dans 15 minutes et ne fonctionne qu’une fois. Ne le partage jamais.\n\nSi tu n’as rien demandé, ignore ce message.']
}
export function htmlLetter(subject,text,origin,lang='fr'){
 const en=lang==='en'
 const linkBase=origin+(en?'/?lang=en':'/')
 const body=text.split('\n').map(line=>{
  if(origin&&line.startsWith(linkBase+'#')&&/^#(reset|verify)=[a-zA-Z0-9_-]{32}$/.test(line.slice(linkBase.length))){
   const label=en?(line.includes('#reset=')?'Choose a new password':'Confirm my email'):line.includes('#reset=')?'Choisir mon mot de passe':'Confirmer mon adresse'
   return '<a href="'+escape(line)+'" style="display:inline-block;font-weight:700;border-radius:12px;padding:15px 20px;background:#ff782b;color:#160f09;text-decoration:none">'+label+'</a>'
  }
  if(origin&&line===origin)return '<a href="'+escape(origin)+'/" style="color:#ff985b">'+(en?'Open COMEBACK':'Ouvrir COMEBACK')+'</a>'
  return escape(line)
 }).join('<br>')
 return '<!doctype html><html lang="'+(en?'en':'fr')+'"><meta charset="utf-8"><body style="margin:0;padding:24px 12px;background:#0b0b0d"><div style="max-width:480px;margin:auto;padding:28px 22px;background:#19191d;color:#fafafa;border-radius:18px;font:16px/1.55 Arial,sans-serif"><div style="font-size:19px;font-style:italic;letter-spacing:1px;color:#ff873f"><b>COMEBACK</b></div><h1 style="font-size:25px;line-height:1.2">'+escape(subject)+'</h1><p style="color:#e5e5e8">'+body+'</p><div style="margin-top:24px;border-top:1px solid #444;padding-top:16px;color:#b8b8bf;font-size:13px">COMEBACK · Sport &amp; Discipline</div></div></body></html>'
}
export async function sendMail(env,to,subject,textContent,unique,lang='fr'){
 if(!mailOK(env)||!email.safeParse(to).success)return false
 const resend=!!env.RESEND_API_KEY
 const htmlContent=htmlLetter(subject,textContent,env.APP_ORIGIN,lang)
 const key='cb-'+sha(unique||JSON.stringify([to,subject,textContent]))
 const opt=resend?{
  url:'https://api.resend.com/emails',
  headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Idempotency-Key':key},
  payload:{from:'COMEBACK <'+env.MAIL_FROM+'>',to:[to],subject,text:textContent,html:htmlContent}
 }:{
  url:'https://api.brevo.com/v3/smtp/email',
  headers:{'api-key':env.BREVO_API_KEY},
  payload:{sender:{name:'COMEBACK',email:env.MAIL_FROM},to:[{email:to}],subject,textContent,htmlContent}
 }
 try{
  const r=await fetch(opt.url,{method:'POST',redirect:'manual',headers:{...opt.headers,'Content-Type':'application/json'},body:JSON.stringify(opt.payload),signal:AbortSignal.timeout(9000)})
  if(!r.ok)return false
  const ack=await r.json()
  return resend?!!ack?.id:!!ack?.messageId
 }catch{return false}
}
