export function deviceInfo(ua,platform,touches){
 const apple=/iphone|ipad|ipod/i.test(ua)||platform==='MacIntel'&&touches>1
 const android=/android/i.test(ua)
 const embedded=/ChatGPT|Instagram|FBAN|FBAV|TikTok|Bytedance|; wv\)|Line\/|Snapchat/i.test(ua)||
  (apple&&/AppleWebKit/i.test(ua)&&!/Safari|CriOS|FxiOS|EdgiOS/i.test(ua))
 return {apple,android,embedded,mac:/macintosh/i.test(ua)&&!apple,index:apple?1:android?0:2}
}
export const currentDevice=()=>deviceInfo(navigator.userAgent,navigator.platform,navigator.maxTouchPoints)
export const isInstalled=()=>Boolean(navigator.standalone||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches&&document.referrer.startsWith('android-app://'))
export function pushStatus(device,installed,available,permission){
 if(!installed&&(device.apple||device.embedded))return 'install'
 if(!available)return 'unsupported'
 if(permission==='denied')return 'blocked'
 return 'ready'
}
export function validTimes(times){
 const active=times.filter(Boolean)
 return times.length===4&&active.length>0&&active.every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))&&new Set(active).size===active.length
}
