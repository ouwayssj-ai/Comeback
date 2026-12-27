import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {capacity,verifyOffer,HOLD_MS} from '../server/capacity.js'
import {bearing,drawRock,markerAt,projectRoute,routeMetrics} from '../src/relief.js'
const time=Date.parse('2026-12-27T13:00:00Z')
function setup(n=0){
 const base=new DatabaseSync(':memory:'),settings=new Map
 function run(sql,...values){
  const stmt=base.prepare(sql)
  if(stmt.columns().length)return stmt.all(...values)
  stmt.run(...values)
  return []
 }
 const first=(...args)=>run(...args)[0]
 const db={run,first,get:k=>settings.get(k),set:(k,v)=>settings.set(k,v)}
 run('CREATE TABLE accounts(uid TEXT PRIMARY KEY,paid INTEGER,active INTEGER)')
 for(let i=0;i<n;i++)run('INSERT INTO accounts VALUES(?,?,1)','u'+i,time)
 for(let i=n;i<40;i++)run('INSERT INTO accounts VALUES(?,NULL,0)','u'+i)
 return {db,cap:capacity(db)}
}
test('Les essais ne comptent pas. Une seule réservation pour la dernière place',async()=>{
 const {db,cap}=setup(24)
 assert.equal(cap.count(),24)
 let calls=0
 const pay=async uid=>{
  const r=cap.reserve(uid,time)
  if(!r.ok)return r
  calls++;await new Promise(r=>setTimeout(r,4))
  cap.remember(uid,'url')
  return r
 }
 const [a,b]=await Promise.all([pay('u24'),pay('u25')])
 assert.equal(calls,1);assert.equal(a.ok,true);assert.equal(b.state.temporary,true)
 assert.equal(cap.reserve('u24',time+1).url,'url')
 db.run("UPDATE accounts SET paid=?,active=1 WHERE uid='u24'",time);cap.activated('u24')
 assert.equal(cap.reserve('u25',time+100).state.full,true)
 assert.equal(cap.count(),25)
 db.run("UPDATE accounts SET active=0 WHERE uid='u2'")
 assert.equal(cap.count(),25)
 cap.erase({uid:'u2',paid:time})
 db.run("DELETE FROM accounts WHERE uid='u2'")
 assert.equal(cap.count(),25)
 assert.equal(cap.status(null,time+2*HOLD_MS).full,true)
})
test('Abandon ou erreur Whop, expiration au bout de dix minutes',()=>{
 const {cap}=setup(24)
 assert.ok(cap.reserve('u24',time).ok)
 assert.equal(cap.reserve('u25',time+HOLD_MS-1).state.temporary,true)
 assert.ok(cap.reserve('u25',time+HOLD_MS).ok)
 cap.release('u25')
 assert.ok(cap.reserve('u27',time+HOLD_MS+1).ok)
})
test('Liste facultative par ordre d’arrivée, sans doublons, départ, export et suppression',()=>{
 const {cap}=setup(25)
 assert.equal(cap.queue('u25','join',time).rank,1)
 assert.equal(cap.queue('u25','join',time+1).rank,1)
 assert.equal(cap.queue('u26','join',time+2).rank,2)
 assert.equal(cap.queue('u25','leave',time+3).rank,0)
 assert.equal(cap.status('u26',time+4).rank,1)
 assert.equal(cap.exported('u26').queue.joined,time+2)
 cap.activated('u26')
 assert.equal(cap.status('u26',time+5).rank,0)
 assert.equal(cap.queue('u27','join',time+6).rank,1)
 cap.erase({uid:'u27',paid:null})
 assert.equal(cap.exported('u27').queue,null)
})
test('Une mission gratuite par date à Paris, même hors liste',()=>{
 const {cap}=setup(25)
 const m=Date.parse('2026-12-27T23:00:00Z')
 assert.equal(cap.queue('u25','done',m-1000).completed,1)
 assert.equal(cap.queue('u25','done',m-1).completed,1)
 assert.equal(cap.status('u25',m).done,false)
 assert.equal(cap.queue('u25','done',m).completed,2)
 assert.equal(cap.status('u25',m).rank,0)
})
test('Échec fermé si les conditions de vente Whop ont changé, stock nul respecté',()=>{
 const {cap}=setup(4)
 const v={id:'plan_x',allow_multiple_quantity:false,unlimited_stock:false,stock:25,tax_type:'inclusive',split_pay_required_payments:null,renewal_price:3.99,initial_price:0,trial_period_days:null,initial_price_due:{currency:'eur',amount:'3.99'},account:{id:'biz_test'},product:{id:'prod_test'},billing_type:'renewal',billing_period:30,currency:'eur',release_method:'buy_now'}
 assert.equal(verifyOffer(v,v.id,'biz_test','prod_test'),25)
 for(const alt of [{stock:26},{stock:-1},{unlimited_stock:true},{allow_multiple_quantity:true},{currency:'usd'},{id:'other'},{stock:null},{tax_type:'exclusive'},{split_pay_required_payments:3},{initial_price:100},{trial_period_days:3},{initial_price_due:{currency:'eur',amount:'8.99'}},{account:{id:'other'}},{product:{id:'other'}},{initial_price_due:null}]){
  assert.throws(()=>verifyOffer({...v,...alt},v.id,'biz_test','prod_test'))
 }
 assert.equal(verifyOffer({...v,stock:0},v.id,'biz_test','prod_test'),0);cap.soldOut(time)
 assert.equal(cap.reserve('u24',time+5).state.full,true)
})
test('Repère dans le relief 3D à toutes les étapes et sur chaque orientation',()=>{
 for(const a of [-2,-.4,0,.4,2]){
  const p=projectRoute(bearing(a))
  assert.ok(markerAt(p,0)[1]>markerAt(p,1)[1])
  for(let i=0;i<=100;i++)for(let n of markerAt(p,i/100))assert.ok(n>.04&&n<.96)
 }
 assert.equal(routeMetrics(.99999).percent,99.9)
 assert.equal(routeMetrics(.25).next,.5)
 assert.equal(routeMetrics(1).next,null)
 let image
 drawRock({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>image=im.data},100,108,.12)
 assert.ok(new Set(image).size>90)
})
