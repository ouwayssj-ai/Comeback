import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {discovery,guest} from '../server/discovery.js'
import {dailyStep,loadLocal,localProfile,writeLocal,duration,storageKey} from '../src/discovery.js'
import {fresh,newProfile,tasks,stats,ascentProgress,add} from '../src/plan.js'

const origin='https://comebackappio.com',config=JSON.parse(readFileSync('wrangler.jsonc','utf8')).vars
const get=(path,base=origin,method='GET',env=config)=>discovery(new Request(base+path,{method}),env)
const today='2026-12-27'
const make=mode=>fresh({...newProfile(today,'Europe/Paris',mode),name:'Test',project:'Démo'})
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}}
test('Le domaine de découverte ouvre seulement les fichiers publics et un profil vide',()=>{
 for(const path of ['/','/app.js','/app.css','/app.webmanifest','/sw.js','/launch.webp','/mark.svg?v=4','/manrope-latin-400-ZZ.woff2'])assert.equal(get(path),'asset',path)
 assert.equal(get('/api/me'),'guest')
 assert.equal(get('/','https://other.invalid'),null)
 assert.equal(get('/','http://comebackappio.com'),null)
 assert.equal(get('/',origin,'POST'),null)
 assert.equal(get('/',origin,'GET',{...config,SALES:'on'}),null)
 for(const path of ['/api/checkout','/api/signup','/api/state','/api/admin','/owner','/api/export','/api/whop','/secret.js'])assert.equal(get(path),null,path)
 assert.deepEqual(guest(),{local:true,private:false,profile:null,sales:false,admin:false,mail:false,info:{},capacity:{full:false,limit:25}})
})
for(const mode of ['sport','business','total'])test(mode+' : première mission, validation, ascension et reprise après réouverture',()=>{
 const store=storage(),state=make(mode),steps=tasks(state,today)
 assert.deepEqual(steps.map(t=>t.id),mode==='total'?['sport','business']:[mode])
 assert.equal(loadLocal(store),null)
 const current=writeLocal(store,{revision:0},state)
 const after={...state,log:{[today]:{base:steps,done:[steps[0].id]}}}
 const saved=writeLocal(store,current,after),loaded=localProfile(loadLocal(store))
 assert.equal(saved.revision,2);assert.deepEqual(loaded.state,JSON.parse(JSON.stringify(after)))
 assert.equal(stats(loaded.state,today).total,1)
 assert.equal(stats(loaded.state,today).xp,20)
 assert(ascentProgress(loaded.state,today).progress>0)
 assert.equal(current.trialUntil,saved.trialUntil)
 assert.throws(()=>writeLocal(store,current,state),/onglet/)
 store.removeItem(storageKey);assert.equal(loadLocal(store),null)
 assert.throws(()=>writeLocal(store,saved,state),/onglet/)
})
test('Fin à 72 heures sans prélèvement, puis une mission locale quotidienne',()=>{
 const store=storage(),start=Date.parse(today),state=make('total')
 writeLocal(store,{revision:0},state,start)
 const saved=loadLocal(store)
 assert.equal(duration,3*24*3600000)
 assert(localProfile(saved,start+duration-1).access)
 assert(!localProfile(saved,start+duration).access)
 assert.notDeepEqual(dailyStep(state,today),dailyStep(state,add(today,1)))
 const done=writeLocal(store,saved,{...state,log:{[today]:{free:true}}},start+duration)
 assert(!done.access);assert(loadLocal(store).state.log[today].free)
})
test('Une sauvegarde illisible ou un stockage plein ne remplace jamais la progression',()=>{
 const store=storage()
 store.setItem(storageKey,'{}')
 assert.throws(()=>loadLocal(store));assert.equal(store.getItem(storageKey),'{}')
 store.removeItem(storageKey);store.setItem=()=>{throw Error('quota')}
 assert.throws(()=>writeLocal(store,{revision:0},make('sport')),/insuffisant/)
 assert.equal(store.getItem(storageKey),null)
})
