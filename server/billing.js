// A membership event grants access, but doesn't prove that a first payment
// was collected. Verify the exact receipt against a checkout created by us.
export const amount=m=>{
 if(m?.currency!=='eur'||typeof m.amount!=='string'||!/^\d{1,8}(?:\.\d{1,2})?$/.test(m.amount))return null
 const [whole,fraction='']=m.amount.split('.')
 return Number(whole)*100+Number(fraction.padEnd(2,'0'))
}
export function paymentOK(p,e,intent){
 return !!p&&!!intent&&/^pay_\w+$/.test(p.id)&&/^mem_\w+$/.test(p.membership_id)&&/^user_\w+$/.test(p.user?.id)&&p.account_id===e.WHOP_ACCOUNT&&p.product_id===e.WHOP_PRODUCT&&p.variant_id===e.WHOP_VARIANT&&p.checkout_configuration_id===intent.checkout_id&&p.metadata?.customer_id===intent.uid&&p.metadata?.checkout_token===intent.token&&p.status==='paid'&&p.substatus==='succeeded'&&p.currency==='eur'&&Number.isFinite(Date.parse(p.paid_at))&&['subscription_create','subscription'].includes(p.billing_reason)&&p.promo_code_id===null&&amount(p.subtotal)>0&&amount(p.subtotal)<=399&&amount(p.total)===399&&(p.refunded_amount===null||amount(p.refunded_amount)===0)
}
