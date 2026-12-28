// Public contact confirmed by the author. These are never login credentials.
// A contact address alone does not establish a registered business or enable sales.
export const contact={director:'Ouwayss Jelassi',support:'ouwayssj@gmail.com',host:'Cloudflare, Inc. · 101 Townsend St, San Francisco, CA 94107, USA · +1 888 993 5273'}
export const orders='https://whop.com/@me/settings/orders/'
const pages=new Map([
 ['#support','Support'],['#resiliation','Résilier votre contrat'],['#retractation','Renoncer au contrat ici'],
 ['#remboursement','Remboursement'],['#mentions-legales','Mentions légales'],
 ['#confidentialite','Confidentialité'],['#conditions','Conditions d’utilisation'],['#cgv','CGV']
])
export const supportPage=hash=>pages.get(hash)
export function manageLink(raw){
 try{
  const u=new URL(raw)
  if(u.origin==='https://whop.com'&&!u.username&&!u.password&&/^\/billing\/manage\/(mem|mber)_[A-Za-z0-9_-]+\/?$/.test(u.pathname))return u.href
 }catch{}
 return orders
}
export function draftLink(to,subject,body){
 const recipient=/^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+$/.test(to)?to:contact.support
 return 'mailto:'+recipient+'?subject='+encodeURIComponent('COMEBACK — '+subject.replace(/[\r\n]/g,' '))+'&body='+encodeURIComponent(body)
}
