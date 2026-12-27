// Check the actual deployment credentials against the merchant's own account.
// Read only, no payment list, link, message, PII or provider payload logged.
import {verifyOffer} from '../server/capacity.js'
export async function checkWhop(vars,secrets,request=fetch){
 const account=vars.WHOP_ACCOUNT
 if(account!=='biz_qv7kuIQzGpCaXk'||vars.WHOP_VARIANT!=='plan_SNCZuXgIiC8l6')return {offre:'compte différent'}
 async function get(key,path){
  if(!key)return null
  const r=await request('https://api.whop.com/api/v1/'+path,{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+key,'Api-Version-Date':'2026-12-16-2'},signal:AbortSignal.timeout(6000)})
  if(!r.ok)return null
  return r.json()
 }
 const permissions=async(key,actions)=>{
  const query=new URLSearchParams({resource_id:account,actions:actions.join(',')})
  const p=await get(key,'permissions?'+query).catch(()=>null)
  return actions.map(a=>{
   const flag=p?.data?.find?.(row=>row.action===a)?.granted
   return flag===true?'OK':flag===false?'manquant':'non vérifié'
  })
 }
 const [offer,[catalogue,adhesions,recus],[commande]]=await Promise.all([
  get(secrets.WHOP_PRODUCTS_API_KEY,'variants/'+vars.WHOP_VARIANT).catch(()=>null),
  permissions(secrets.WHOP_PRODUCTS_API_KEY,['plan:basic:read','member:basic:read','payment:basic:read']),
  permissions(secrets.WHOP_CHECKOUT_API_KEY,['checkout_configuration:create'])
 ])
 let tarif='non vérifié'
 if(offer)try{
  const qty=verifyOffer(offer,vars.WHOP_VARIANT,account,vars.WHOP_PRODUCT)
  tarif='3,99 EUR TTC / 30 j, stock '+qty+(offer.visibility==='hidden'?', masqué':', visibilité à vérifier')
 }catch{tarif='écart détecté'}
 return {tarif,catalogue,adhesions,recus,commande,signature:secrets.WHOP_WEBHOOK_SECRET?'présente':'absente',courriel:secrets.BREVO_API_KEY&&secrets.MAIL_FROM?'à tester':'incomplet'}
}
