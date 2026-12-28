self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
// Store a language code only. Never cache pages, account responses or links.
const prefs='comeback-preferences-v1'
self.addEventListener('message',e=>{
 if(e.data?.type!=='language'||!['en','fr'].includes(e.data.lang))return
 e.waitUntil(caches.open(prefs).then(c=>c.put('/language',new Response(e.data.lang))).catch(()=>{}))
})
async function offline(){
 let lang
 try{lang=await (await (await caches.open(prefs)).match('/language'))?.text()}catch{}
 const en=lang?lang==='en':/^en(-|$)/i.test(navigator.language)
 const msg=en?'You’re offline. Reconnect to see your progress.':'Connexion interrompue. Reconnecte-toi pour retrouver ta progression.'
 return new Response(`<!doctype html><html lang="${en?'en':'fr'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#111;color:#fff;font:18px system-ui;padding:10vw"><h1 style="color:#ff7028">COMEBACK</h1><p>${msg}</p><a style="color:white" href="/">${en?'Try again':'Réessayer'}</a></body></html>`,{status:503,headers:{'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store'}})
}
self.addEventListener('fetch',e=>{
 if(e.request.mode==='navigate'&&e.request.method==='GET')e.respondWith(fetch(e.request).catch(offline))
})
self.addEventListener('push',e=>{
  const data=e.data?.json()||{}
  e.waitUntil(self.registration.showNotification(data.title||'COMEBACK',{body:data.body,icon:'/icon-v4-192.png',badge:'/badge-v4.png',tag:data.tag||'comeback',data:{path:'/'}}))
})
self.addEventListener('notificationclick',e=>{
  e.notification.close()
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>list[0]?.focus()||self.clients.openWindow('/')))
})
