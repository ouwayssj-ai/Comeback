import {currentDevice,isInstalled,pushStatus} from './device.js'
import {api} from './ui'

// Ask synchronously on the user's tap. Only bind after the account has a saved plan.
export async function permissionForPlan(pub:string){
 try{
  const available='Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window
  const status=pushStatus(currentDevice(),isInstalled(),available,available?Notification.permission:'default')
  if(status!=='ready'||!pub)return false
  return (Notification.permission==='default'?await Notification.requestPermission():Notification.permission)==='granted'
 }catch{return false}
}

export async function bindPlan(pub:string){
 const reg=await Promise.race([navigator.serviceWorker.ready,new Promise<never>((_,reject)=>setTimeout(()=>reject(Error('timeout')),10000))])
 const key=Uint8Array.from(atob(pub.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
 const subscribe=()=>reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 const sub=await reg.pushManager.getSubscription()||await subscribe()
 const send=sub=>api('subscribe',{sub:sub.toJSON()})
 // The schedule and zone are already in the saved state. Do not overwrite subsequent edits.
 try{await send(sub)}catch(e){
  if(e.code!=='PUSH_EXPIRED')throw e
  await sub.unsubscribe()
  await send(await subscribe())
 }
}
