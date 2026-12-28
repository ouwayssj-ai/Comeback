import test from 'node:test'
import assert from 'node:assert/strict'
import {budgetSummary} from '../server/budget.js'
const e={WHOP_ACCOUNT:'biz_a',WHOP_PRODUCT:'prod_a',WHOP_VARIANT:'plan_a'}
const item={account_id:'biz_a',product_id:'prod_a',variant_id:'plan_a'}
const price={currency:'eur',amount:'3.99'}
const payment={...item,id:'pay_1',currency:'eur',total:price,status:'paid',membership_id:'mem_1'}
const member={...item,id:'mem_1',status:'active',renewal_price:price}
const page=(...data)=>({data,page_info:{total_count:data.length,has_next_page:false}})
test('Les montants sont calculés en centimes et le remboursement ne réouvre pas de place',()=>{
 const first=page(payment,{...payment,id:'pay_2',billing_reason:'subscription_cycle',refunded_amount:price})
 assert.deepEqual(budgetSummary(first,page(member,{...member,id:'mem_2',status:'trialing'},{...member,id:'mem_3',cancel_at_period_end:true}),e),{ceiling:10000,collected:798,next:798})
 const paid=page(...Array.from({length:25},(_,i)=>({...payment,id:'pay_'+i})))
 const b=budgetSummary(paid,page(member),e)
 assert.equal(b.collected,9975)
 assert.equal(b.collected+b.next,10374)
})
test('Si la liste, la devise ou le produit ne correspond pas, le budget reste inconnu',()=>{
 const bad=[{},page(payment,payment),{data:[],page_info:{total_count:1,has_next_page:false}},...[
  {total:null},{total:{...price,amount:'3.999'}},{currency:'usd'},{product_id:'prod_b'},{status:'open'},{account_id:'biz_other'}
 ].map(v=>page({...payment,...v}))]
 for(const p of bad)assert.throws(()=>budgetSummary(p,page(),e),r=>r.status===503)
 for(const sub of [{status:'unknown'},{renewal_price:null},{variant_id:'other'}])assert.throws(()=>budgetSummary(page(),page({...member,...sub}),e),r=>r.status===503)
})
