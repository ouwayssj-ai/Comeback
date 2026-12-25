// Netlify handles the primary domain and its www alias. Keep previews closed.
// All credential checks, cookies, data and payment controls stay on that Worker.
const allowedOrigins=new Set([
  'https://comebackappio.com',
  'https://www.comebackappio.com',
  'https://toncomeback.netlify.app'
])
const target='https://comeback-prive-25.ouwayssj.workers.dev'
const privateHeaders={'cache-control':'private, no-store','netlify-cdn-cache-control':'no-store','x-robots-tag':'noindex, nofollow'}
const stop=status=>new Response('COMEBACK · Accès privé',{status,headers:privateHeaders})

export default async function handle(request,context){
  const u=new URL(request.url)
  if(context.site?.name!=='toncomeback'||!allowedOrigins.has(u.origin))return stop(404)
  if(!['GET','HEAD','POST'].includes(request.method))return stop(405)
  if(u.pathname.startsWith('/.netlify/')||u.pathname.startsWith('/cdn-cgi/')||u.pathname==='/api/whop')return stop(404)
  const post=request.method==='POST'
  if(post&&request.headers.get('origin')!==u.origin)return stop(403)
  if(Number(request.headers.get('content-length'))>800000)return stop(413)
  const upstream=new URL(target)
  upstream.pathname=u.pathname
  upstream.search=u.search
  const headers=new Headers()
  for(const name of ['accept','content-type','accept-language','user-agent']){
    const value=request.headers.get(name)
    if(value)headers.set(name,value)
  }
  const cookie=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>/^__Host-cb[gs]=[a-zA-Z0-9_-]+$/.test(x)).join('; ')
  if(cookie)headers.set('cookie',cookie)
  if(post)headers.set('origin',target)
  try {
    const body=post?await request.arrayBuffer():undefined
    if(body?.byteLength>800000)return stop(413)
    const result=await fetch(upstream,{method:request.method,headers,body,redirect:'manual'})
    if(result.status>=500)return stop(503)
    const returned=new Headers(privateHeaders)
    for(const name of ['content-type','content-security-policy','x-frame-options','x-content-type-options','permissions-policy','referrer-policy','retry-after','service-worker-allowed']){
      const value=result.headers.get(name)
      if(value)returned.set(name,value)
    }
    const cookies=result.headers.getSetCookie?.()||[result.headers.get('set-cookie')]
    for(const value of cookies){
      if(value&&/^__Host-cb[gs]=/.test(value))returned.append('set-cookie',value)
    }
    if(result.headers.has('location')){
      const to=new URL(result.headers.get('location'),upstream)
      if(to.origin!==target||to.pathname.startsWith('//'))return stop(502)
      returned.set('location',u.origin+to.pathname+to.search+to.hash)
    }
    return new Response(result.body,{headers:returned,status:result.status})
  }catch{return stop(503)}
}
