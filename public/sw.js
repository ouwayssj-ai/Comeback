self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
  if(e.request.mode==='navigate') e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#111;color:#fff;font:18px system-ui;padding:10vw"><h1 style="color:#ff7028">COMEBACK</h1><p>Connexion interrompue. Reconnecte-toi pour retrouver ta progression.</p><a style="color:white" href="/">Réessayer</a></body></html>',{headers:{'Content-Type':'text/html;charset=UTF-8'}})))
})
self.addEventListener('push',e=>{
  const data=e.data?.json()||{}
  e.waitUntil(self.registration.showNotification(data.title||'COMEBACK',{body:data.body,icon:'/icon-v3-192.png',badge:'/badge-v3.png',tag:data.tag||'comeback',data:{path:'/'}}))
})
self.addEventListener('notificationclick',e=>{
  e.notification.close()
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>list[0]?.focus()||self.clients.openWindow('/')))
})
