import test from 'node:test'
import assert from 'node:assert/strict'
import {newProfile,fresh,plan} from '../src/plan.js'
import {moveOptions,workout} from '../src/personal.js'
import {storefront,readSetup,setupKey,loadLocal} from '../src/discovery.js'
import {model} from '../server/common.js'

test('Les choix influencent les séances et respectent les zones et la récupération',()=>{
 const p=newProfile('2026-12-28','Europe/Paris','sport')
 p.name='Sam'
 p.zones=['Jambes']
 p.favorites=moveOptions(p).slice(0,3).map(([m])=>m)
 const state=model.parse(fresh(p))
 const [t]=plan(state,p.start)
 assert.equal(t.id,'sport')
 assert.deepEqual(t.list.slice(1,6).filter((_,i)=>!(i%2)).map(m=>m[0]),p.favorites)
 assert.deepEqual(workout(p,0,false,-1),workout({...p,favorites:[]},0,false,-1))
 p.zones=['Bras']
 assert.deepEqual(workout(p),workout({...p,favorites:[]}))
})
test('Les réponses au questionnaire ne créent pas un accès et expirent après 24 h',()=>{
 const state=fresh(newProfile('2026-12-28','Europe/Paris','sport'))
 const data=new Map([[setupKey,JSON.stringify({at:100,state})]])
 const store={getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k)}
 assert.equal(storefront({local:true,whopLogin:true,sales:true,offerVersion:'published'}),true)
 assert.equal(storefront({local:false,whopLogin:true,sales:true}),false)
 assert.deepEqual(readSetup(store,101).state,state)
 assert.equal(loadLocal(store),null)
 assert.equal(readSetup(store,86400100),null)
 assert.equal(data.size,0)
})
