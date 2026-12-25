import {test} from 'node:test'
import assert from 'node:assert/strict'
import handle from './edge-functions/comeback.js'
const origin='https://toncomeback.netlify.app'
const context={site:{name:'toncomeback'}}
const call=(path='/',options={})=>handle(new Request(origin+path,options),context)
test('Refuse les autres domaines, les aperçus et les formulaires externes',async()=>{
  for(const host of ['https://other.invalid','https://preview--toncomeback.netlify.app',
    'https://comebackappio.com.invalid','http://comebackappio.com','https://demo.comebackappio.com']){
    assert.equal((await handle(new Request(host),context)).status,404)
  }
  assert.equal((await call('/unlock',{method:'POST',headers:{origin:'https://other.invalid'}})).status,403)
  assert.equal((await call('/api/whop',{method:'POST'})).status,404)
})
for(const host of ['https://comebackappio.com','https://www.comebackappio.com']){
  test('Accès privé et retour de connexion sur '+host,async t=>{
    const hook=t.mock.method(globalThis,'fetch',async()=>new Response('Accès privé',{status:401}))
    const unlock=from=>handle(new Request(host+'/unlock',{method:'POST',headers:{origin:from},body:'key=test'}),context)
    assert.equal((await unlock(origin)).status,403)
    assert.equal((await handle(new Request(host),{site:{name:'another'}})).status,404)
    assert.equal(hook.mock.calls.length,0)
    assert.equal((await handle(new Request(host),context)).status,401)
    hook.mock.mockImplementation(async()=>new Response(null,{status:303,headers:{location:'/?source=app#home','set-cookie':'__Host-cbg=abc; HttpOnly; Secure; Path=/'}}))
    const res=await unlock(host)
    assert.equal(res.status,303)
    assert.equal(res.headers.get('location'),host+'/?source=app#home')
    assert.equal(res.headers.get('set-cookie'),'__Host-cbg=abc; HttpOnly; Secure; Path=/')
    assert.equal(res.headers.get('cache-control'),'private, no-store')
  })
}
test('Conserve le verrou et empêche la mise en cache des données privées',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('Accès privé',{status:401,headers:{'cache-control':'public'}}))
  const res=await call()
  assert.equal(res.status,401);assert.equal(res.headers.get('cache-control'),'private, no-store')
})
test('Reste sur la marque après connexion et préserve le cookie sécurisé',async t=>{
  const hook=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:303,headers:{location:'/','set-cookie':'__Host-cbg=abc; HttpOnly; Secure; Path=/'}}))
  const res=await call('/unlock',{method:'POST',headers:{origin,cookie:'x=bad; __Host-cbs=session'},body:'key=test'})
  assert.equal(res.status,303);assert.equal(res.headers.get('location'),origin+'/')
  assert.match(res.headers.get('set-cookie'),/HttpOnly; Secure/)
  assert.equal(hook.mock.calls[0].arguments[1].headers.get('cookie'),'__Host-cbs=session')
  assert.equal(hook.mock.calls[0].arguments[1].redirect,'manual')
})
test('Refuse une redirection externe et ne montre jamais les détails du serveur en panne',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:302,headers:{location:'https://other.invalid/'}}))
  assert.equal((await call()).status,502)
  mock.mock.mockImplementation(async()=>new Response('Erreur du serveur',{status:500}))
  const error=await call();assert.equal(error.status,503);assert.doesNotMatch(await error.text(),/Erreur du serveur/)
})
