// Initial cohort: distinct customers who have paid at least once. Never count
// signups, test users, renewals, or the end of a free trial as a paid place.
export const LIMIT=25
export const HOLD_MS=10*60*1000
const dayAt=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(t))
// The recurring price alone is not the first charge: the provider may add an
// initial charge or introduce a trial. Check the actual first-charge list price.
export const trialDays=e=>e.WHOP_TRIAL_DAYS==='3'?3:e.WHOP_TRIAL_DAYS===undefined||e.WHOP_TRIAL_DAYS==='0'?0:-1
export const priceOK=(v,days=0)=>[0,3].includes(days)&&v?.adaptive_pricing_enabled!==true&&v?.expiration_days==null&&v?.billing_type==='renewal'&&v.billing_period===30&&v.currency==='eur'&&v.renewal_price===3.99&&v.initial_price===0&&(v.trial_period_days===days||days===0&&v.trial_period_days===null)&&v.release_method==='buy_now'
const priceError=()=>Response.json({error:'Impossible de vérifier l’offre. Aucun paiement lancé.'},{status:503})
export function verifyOffer(v,id,account,product,days=0){
 if(v?.id!==id||v.account?.id!==account||v.product?.id!==product||v.unlimited_stock!==false||!Number.isInteger(v.stock)||v.stock<0||v.stock>LIMIT||v.allow_multiple_quantity!==false||v.tax_type!=='inclusive'||v.split_pay_required_payments!==null||!priceOK(v,days)||v.initial_price_due?.currency!=='eur'||v.initial_price_due?.amount!==(days===3?'0.00':'3.99'))throw priceError()
 return v.stock
}
export function verifyCheckout(c,env){
 if(c?.mode!=='payment'||c.account_id!==env.WHOP_ACCOUNT||c.variant?.id!==env.WHOP_VARIANT||!priceOK(c.variant,trialDays(env))||c.redirect_url!==env.APP_ORIGIN+'/#retour')throw priceError()
}
export function capacity(db){
 const {first,run,get,set}=db
 run('CREATE TABLE IF NOT EXISTS places_pending(uid TEXT PRIMARY KEY, expires INTEGER NOT NULL, url TEXT)')
 run('CREATE TABLE IF NOT EXISTS places_queue(seq INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL UNIQUE, joined INTEGER NOT NULL)')
 run('CREATE TABLE IF NOT EXISTS places_free(uid TEXT PRIMARY KEY, last_day TEXT NOT NULL, total INTEGER NOT NULL)')
 const cleanup=now=>run('DELETE FROM places_pending WHERE expires<=?',now)
 const count=()=>first('SELECT COUNT(*) AS n FROM accounts WHERE paid IS NOT NULL').n+(get('paidRemoved')||0)
 function status(uid,now){
  cleanup(now)
  const me=uid&&first('SELECT * FROM places_queue WHERE uid=?',uid)
  const free=uid&&first('SELECT * FROM places_free WHERE uid=?',uid)
  const rank=me?first('SELECT COUNT(*) AS n FROM places_queue WHERE seq<=?',me.seq).n:0
  const trials=first('SELECT COUNT(*) AS n FROM accounts WHERE active=1 AND paid IS NULL').n
  const sold=count(),full=sold+trials>=LIMIT||(get('whopFullUntil')||0)>now
  const pending=first('SELECT COUNT(*) AS n FROM places_pending WHERE uid<>?',uid||'').n
  const held=!!(uid&&first('SELECT 1 FROM places_pending WHERE uid=?',uid))
  const day=dayAt(now)
  return {limit:LIMIT,full,temporary:!full&&!held&&sold+trials+pending>=LIMIT,rank,day,done:free?.last_day===day,completed:free?.total||0}
 }
 function release(uid,expires){if(expires!==undefined)run('DELETE FROM places_pending WHERE uid=? AND expires=?',uid,expires);else run('DELETE FROM places_pending WHERE uid=?',uid)}
 function leave(uid){run('DELETE FROM places_queue WHERE uid=?',uid)}
 function activated(uid){release(uid);leave(uid)}
 function erase(a){
  if(a.paid!=null)set('paidRemoved',(get('paidRemoved')||0)+1)
  activated(a.uid);run('DELETE FROM places_free WHERE uid=?',a.uid)
 }
 // Called synchronously on the single live Durable Object, before any network
 // I/O. Whop independently applies the stock limit when the buyer confirms.
 function reserve(uid,now){
  const state=status(uid,now)
  if(state.full||state.temporary)return {state}
  const old=first('SELECT url,expires FROM places_pending WHERE uid=?',uid)
  if(old)return old.url?{url:old.url,expires:old.expires}:{state:{...state,temporary:true}}
  run('INSERT INTO places_pending(uid,expires) VALUES(?,?)',uid,now+HOLD_MS)
  return {ok:true,expires:now+HOLD_MS}
 }
 function queue(uid,action,now){
  const s=status(uid,now)
  if(action==='leave')leave(uid)
  else if(action==='join'&&s.full)run('INSERT OR IGNORE INTO places_queue(uid,joined) VALUES(?,?)',uid,now)
  else if(action==='done'&&s.full)run('INSERT INTO places_free VALUES(?,?,1) ON CONFLICT(uid) DO UPDATE SET last_day=excluded.last_day,total=total+1 WHERE last_day<>excluded.last_day',uid,s.day)
  return status(uid,now)
 }
 return {status,reserve,release,activated,erase,queue,count,
  soldOut(now=Date.now()){set('whopFullUntil',now+5*60*1000)},
  remember(uid,url,expires,now=Date.now()){if(expires===undefined){run('UPDATE places_pending SET url=? WHERE uid=?',url,uid);return true}return !!first('UPDATE places_pending SET url=? WHERE uid=? AND expires=? AND expires>? RETURNING uid',url,uid,expires,now)},
  hasHold(uid,now,expires){return !!(expires===undefined?first('SELECT 1 FROM places_pending WHERE uid=? AND expires>?',uid,now):first('SELECT 1 FROM places_pending WHERE uid=? AND expires=? AND expires>?',uid,expires,now))},
  exported(uid){return {queue:first('SELECT joined FROM places_queue WHERE uid=?',uid)||null,free:first('SELECT last_day,total FROM places_free WHERE uid=?',uid)||null}}
 }
}
