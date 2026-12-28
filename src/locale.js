import {english} from './english.js'

// French is the source language. Profile values, task IDs and free text never
// change when switching languages. Workers always pass a recipient explicitly.
export const languageKey='comeback:language:1'
export const supported=value=>value==='en'||value==='fr'
export const language=()=>typeof document!=='undefined'&&document.documentElement.lang==='en'?'en':'fr'
export const locale=()=>language()==='en'?'en-GB':'fr-FR'
export function tr(source,lang=language()){
 if(lang!=='en'||typeof source!=='string')return source
 const key=source.trim()
 return Object.hasOwn(english,key)?source.replace(key,()=>english[key]):source
}
export function initialLanguage(read,browser){
 try{
  const stored=read(languageKey)
  if(supported(stored))return stored
 }catch{}
 return /^en(-|$)/i.test(browser)?'en':'fr'
}
export function applyLanguage(value,persist=true){
 const lang=supported(value)?value:'fr'
 document.documentElement.lang=lang
 const meta=document.querySelector('meta[name=description]')
 if(meta)meta.content=lang==='fr'?'Choisis ton objectif. Transforme-le en actions quotidiennes en sport, en business ou dans les deux.':'Pick a goal and turn it into daily fitness or business missions, or combine both.'
 const manifest=document.querySelector('link[rel=manifest]')
 if(manifest)manifest.href=lang==='en'?'/app-en.webmanifest':'/app.webmanifest'
 if(persist)try{localStorage.setItem(languageKey,lang)}catch{}
 if('serviceWorker' in navigator)navigator.serviceWorker.ready.then(reg=>reg.active?.postMessage({type:'language',lang:language()})).catch(()=>{})
 return lang
}

// Only the built-in mission catalogue is translated, including older saved
// sessions. A custom mission or journal entry stays exactly as the user typed it.
export function missionTitle(task){
 if(!task||!['sport','business'].includes(task.id))return task?.title
 return task.title.split(' · ').map(s=>s.split(' + ').map(part=>tr(part)).join(' + ')).join(' · ')
}
export function instruction(task){
 const text=task.body.split('\n\n')[1]||task.body
 if(task.id!=='business'||language()!=='en')return text
 const prefix='Garde uniquement la première action. '
 const line=text.startsWith(prefix)?text.slice(prefix.length):text
 const follow=line.match(/^Reprends le dossier « (.*) ». Mets à jour le suivi uniquement si un échange est bienvenu\.$/s)
 return (line===text?'':'Focus on the first action only. ')+(follow?'Review “'+follow[1]+'”. Follow up only if the other person welcomes it.':tr(line))
}
export function apiError(error){
 if(!error)return tr('Connexion interrompue. Réessaie.')
 if(language()==='en'){
  if(error.startsWith('Envoi push impossible ('))return 'Notification unavailable. Please try again.'
  if(error.startsWith('Le service push a refusé la notification'))return 'The push service declined this notification. Please try again.'
 }
 return tr(error)
}
