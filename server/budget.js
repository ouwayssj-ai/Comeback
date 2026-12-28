import {amount} from './billing.js'
import {fail,whop} from './common.js'

const ceiling=10000, price=399
const unavailable=()=>fail(503,'Impossible de vérifier les paiements. Aucun paiement lancé.')

// Count gross receipts, including repeat payments on the same membership.
// A refund never increases the allowance. An incomplete list is not a zero.
function scoped(page,env,prefix){
 const info=page?.page_info,rows=page?.data
 if(!Array.isArray(rows)||info?.has_next_page!==false||info.total_count_capped===true||info.total_count!==rows.length)unavailable()
 const ids=new Set()
 for(const item of rows){
  if(typeof item?.id!=='string'||!item.id.startsWith(prefix)||item.id.length<=prefix.length||ids.has(item.id)||
     (item.account_id??item.account?.id)!==env.WHOP_ACCOUNT||item.product_id!==env.WHOP_PRODUCT)unavailable()
  ids.add(item.id)
 }
 return rows
}

export function budgetSummary(receipts,subscriptions,env){
 let collected=0,next=0
 for(const p of scoped(receipts,env,'pay_')){
  const cents=amount(p.total)
  if(p.status!=='paid'||p.currency!=='eur'||cents===null)unavailable()
  collected+=cents
 }
 for(const m of scoped(subscriptions,env,'mem_')){
  if(['completed','canceled','expired'].includes(m.status))continue
  if(!['active','trialing','scheduled','past_due'].includes(m.status)||m.variant_id!==env.WHOP_VARIANT||amount(m.renewal_price)!==price)unavailable()
  if(m.cancel_at_period_end!==true)next+=price
 }
 return {ceiling,collected,next}
}

export async function readBudget(e){
 const query=new URLSearchParams({account_id:e.WHOP_ACCOUNT,product_id:e.WHOP_PRODUCT,first:'100',include_total_count:'true'})
 const [payments,memberships]=await Promise.all([
  whop(e,'payments?'+query+'&status=paid'),
  whop(e,'memberships?'+query)
 ])
 return budgetSummary(payments,memberships,e)
}

// One next bill per live subscription, plus all other unclaimed checkout links
// and concurrent reservations. Only Whop can stop renewals and direct orders.
export function forCheckout(db,budget,uid,now){
 const {n}=db.first(`SELECT COUNT(*) AS n FROM (
  SELECT uid FROM places_pending WHERE expires>?
  UNION
  SELECT c.uid FROM checkout_intents c JOIN accounts a USING(uid)
    WHERE c.checkout_id IS NOT NULL AND a.mid IS NULL AND a.paid IS NULL
 ) WHERE uid<>?`,now,uid)
 const reserved=n*price
 const room=budget.ceiling-budget.collected-budget.next-reserved
 return {...budget,reserved,canIssue:room>=price}
}
