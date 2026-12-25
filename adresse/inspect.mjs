export async function inspect(){
 const get=async route=>{
  const r=await fetch('https://api.cloudflare.com/client/v4/'+route,{headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN}})
  const v=await r.json()
  return v.success?v.result:null
 }
 const list=await get('accounts?per_page=50')
 if(list?.length!==1)throw Error('Vérifier le compte Cloudflare')
 const account=list[0].id,base='accounts/'+account+'/'
 const [workers,space,pages]=await Promise.all([get(base+'workers/scripts'),get(base+'workers/subdomain'),get(base+'pages/projects?per_page=100')])
 if(space?.subdomain!=='ouwayssj'||!workers?.some(w=>w.id==='comeback-prive-25'))throw Error('Application privée introuvable')
 const available=!workers.some(w=>w.id==='comeback')
 console.log('ADR-workers-nom-libre',available)
 console.log('ADR-pages-autorisé',Array.isArray(pages))
 console.log('ADR-pages-projet-libre',!!pages&&!pages.some(p=>p.name==='toncomeback'))
 return {account,available,pages}
}
if(process.argv[1]?.endsWith('/inspect.mjs'))await inspect()
