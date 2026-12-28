import {tr,locale,language,apiError} from './locale.js'
import {currentDevice,isInstalled} from './device.js'
import React,{createContext,useContext,useEffect,useRef,useState} from 'react'
import {ArrowRight,X,Download,Share,Copy,ShieldCheck,Check,LockKeyhole,ArrowUpRight,Plus,ChevronRight,Settings2} from 'lucide-react'
export const Context=createContext<any>(null)
export const ui=()=>useContext(Context)
export async function api(op:string,b?:any){
 const r=await fetch('/api/'+op,b===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...b,lang:language()})})
 const j=await r.json().catch(()=>null)
 if(!j||typeof j!=='object'||(op==='me'&&r.ok&&(!j.capacity||!('profile' in j))))throw Object.assign(Error(tr('Réponse indisponible. Réessaie dans un instant.')),{status:r.status})
 if(!r.ok)throw Object.assign(Error(apiError(j.error)),{code:j.code,status:r.status})
 return j
}
export function saveFile(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
export const money=n=>new Intl.NumberFormat(locale(),{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(n)
export function Logo(){return <a className="logo" href="/" aria-label={tr("COMEBACK, accueil")}><img width="42" height="42" src="/mark.svg?v=4" alt=""/>COMEBACK</a>}
export function Button({children,style='',icon=true,...props}:any){return <button className={'btn '+style} {...props}>{children}{icon&&<ArrowRight size={19}/>}</button>}
export function IconBtn({title,children,...props}:any){return <button type="button" className="iconbtn" aria-label={title} title={title} {...props}>{children}</button>}
export function Label({children}:any){return <div className="eyebrow"><span/>{children}</div>}
export function Field({label,...props}:any){return <label>{label}<input {...props}/></label>}
export function Choices({items,value,change}:any){return <div className="choices">{items.map((v,i)=><button type="button" key={v} aria-pressed={i===value} className={i===value?'selected':''} onClick={()=>change(i)}>{tr(v)}</button>)}</div>}
export function Progress({v}:any){return <div className="track" role="progressbar" aria-valuenow={Math.round(Math.min(100,v))} aria-valuemin={0} aria-valuemax={100}><i style={{width:Math.min(100,v)+'%'}}/></div>}
export function Dialog({children,title,wide=false,sticky=false,guardOutside=false}:any){
 const {close}=ui(),ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current;el.showModal();document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=document.querySelector('dialog[open]')?'hidden':''}},[])
 return <dialog ref={ref} aria-label={tr(title)} className={wide?'wide':''} onCancel={e=>{e.preventDefault();if(!sticky)close()}} onClick={e=>{if(e.target===ref.current&&!sticky&&!guardOutside)close()}}>
 <div className="inside">{!sticky&&<IconBtn title={tr("Fermer")} onClick={close}><X size={21}/></IconBtn>}{children}</div></dialog>
}
let prompt:any
window.addEventListener('appinstalled',()=>{prompt=null})
window.addEventListener('beforeinstallprompt',(e)=>{e.preventDefault();prompt=e})
export function Install(){
 const {app,notify,close}=ui()
 const [showUrl,reveal]=useState(false)
 const shareUrl=location.origin+'/'
 async function copyAddress(){
  try{await navigator.clipboard.writeText(shareUrl);notify(tr('Lien copié. Ouvre-le dans ')+target+'.')}
  catch{reveal(true)}
 }
 const [installed,set]=useState(isInstalled)
 const [manual,show]=useState(!prompt)
 useEffect(()=>{
  const ready=()=>show(false),done=()=>{prompt=null;set(true)}
  if(prompt)ready()
  window.addEventListener('beforeinstallprompt',ready)
  window.addEventListener('appinstalled',done)
  return()=>{window.removeEventListener('beforeinstallprompt',ready);window.removeEventListener('appinstalled',done)}
 },[])
 const {mac,index,embedded}=currentDevice()
 const [device,select]=useState(index)
 const target=device===1?'Safari':device===0?'Chrome':mac?'Safari':tr('Chrome ou Edge')
 const instructions=[
  [tr('Dans Chrome, ouvre le menu ⋮ en haut à droite.'), tr('Choisis « Ajouter à l’écran d’accueil », puis « Installer » si proposé.'), tr('Confirme. Tu retrouveras l’icône COMEBACK sur ton téléphone.')],
  [tr('Ouvre le site dans Safari. Touche Partager, parfois dans le menu « … ».'), tr('Descends dans la liste et choisis « Sur l’écran d’accueil ».'), tr('Active « Ouvrir comme app web » si proposé, puis touche « Ajouter ».')],
  mac?[tr('Ouvre le site dans Safari.'), tr('Clique sur Partager, puis « Ajouter au Dock ».'), tr('Confirme avec « Ajouter ».')]:[tr('Ouvre le site dans Chrome ou Edge.'), tr('Clique sur l’icône d’installation dans la barre d’adresse, si elle apparaît.'), tr('Clique sur « Installer ». Si cette option est absente, tu peux enregistrer la page en favori.')]
 ]
 async function go(){
  if(!prompt||embedded)return show(true)
  try{
   const e=prompt;prompt=null;await e.prompt()
   if((await e.userChoice).outcome==='accepted')set(true)
   else show(true)
  }catch{show(true)}
 }
 const copy=<><Button style={embedded?'':'secondary'} icon={false} onClick={copyAddress}><Copy size={17}/>{tr("Copier le lien")}{device===2?'':tr(' pour ')+target}</Button>
 {showUrl&&<Field label={tr("Lien à copier")} readOnly value={shareUrl} onFocus={e=>e.target.select()}/>}</>
 return <div className="stack installGuide"><Label>{tr("Accès rapide")}</Label><h2>{installed?tr('Application ajoutée'):tr('Installer COMEBACK')}</h2>
 {installed?<><p>{tr("Ouvre COMEBACK depuis son icône sur ton appareil.")}</p><Button onClick={close}>{tr("Fermer")}</Button></>:
 <>
 {embedded&&<><p>{tr("Ouvre le lien dans")} {target} {tr("pour installer COMEBACK.")}</p>{copy}</>}
 {!manual&&!embedded?<><p>{tr("Ajoute une icône pour ouvrir tes missions en un geste.")}</p><Button onClick={go} icon={false}><Download/> {tr("Installer sur cet appareil")}</Button></>:
 <>
 <div className="deviceLine"><b>{tr("Ton appareil")}</b><select aria-label={tr("Changer d’appareil")} value={device} onChange={e=>select(Number(e.target.value))}>
 {['Android','iPhone / iPad',tr('Ordinateur')].map((name,i)=><option key={i} value={i}>{name}</option>)}</select></div>
 <ol className="installSteps">{instructions[device].map((line,i)=><li key={line}><b>{i+1}</b><span>{line}</span></li>)}</ol>
 {!embedded&&copy}</>}
 {app.local&&<small>{tr("La découverte reste sur cet appareil. Si tu changes de navigateur, ta progression peut être différente.")}</small>}
 </>}</div>
}
export function Footer(){
 const {open,app}=ui()
 return <footer><Logo/><div>{(app.local?['Support','Résilier votre contrat','Renoncer au contrat ici','Remboursement','Conditions d’utilisation','Confidentialité','Mentions légales']:['Support','Mentions légales','Confidentialité','CGU','CGV','Résilier votre contrat','Renoncer au contrat ici','Remboursement']).map(k=><button key={k} onClick={()=>open('legal',k)}>{tr(k)}</button>)}
 {app.admin&&<button onClick={()=>open('admin')}>{tr("Administration")}</button>}
 {(app.private||app.admin)&&<form action="/lock" method="post"><button>{tr("Verrouiller")}</button></form>}</div></footer>
}
export function Auth({type,resetKey=''}:any){
 const {open,replace,refresh,close,app,notify}=ui()
 const [kind,set]=useState(type),[loading,busy]=useState(false),[error,err]=useState(''),[email,mail]=useState(''),[key,keyset]=useState(resetKey),[sent,msg]=useState(false)
 const signup=kind==='signup',reset=kind==='reset',verify=kind==='verify',forgot=kind==='forgot'
 const signupEmailOnly=signup&&!app.private
 const change=k=>{set(k);err('');msg(false);keyset('')}
 const handle=async(e)=>{
  e.preventDefault()
  if(loading)return
  err('');busy(true)
  try{
   const data=Object.fromEntries(new FormData(e.currentTarget))
   const r=await api(kind,{...data,email,code:key})
   if(forgot||r.verify){msg(true);return}
   if(r.backup)replace('backup',r.backup);else{await refresh();close();window.scrollTo(0,0)}
  }catch(e){err(e.message)}finally{busy(false)}
 }
 if(sent)return <div className="stack"><Logo/><h2>{tr("Vérifie tes e-mails")}</h2>
 <p role="status">{forgot?tr('Si un compte existe pour cette adresse, tu recevras un lien pour changer ton mot de passe.'):tr('Si cette adresse est disponible, tu recevras un lien de confirmation.')}</p>
 <p>{tr("Le lien est valable 15 minutes. Regarde aussi dans les indésirables.")}</p>
 <Button onClick={()=>change('login')}>{tr("Retour à la connexion")}</Button>
 <button className="link" onClick={()=>change(kind)}>{tr("Vérifier mon adresse")}</button>
 {forgot&&<button className="link" onClick={()=>change('reset')}>{tr("Utiliser mon code de secours")}</button>}</div>
 return <div className="stack"><Logo/><h2>{signup?tr('Crée ton compte'):verify?tr('Confirme ton compte'):forgot?tr('Mot de passe oublié ?'):reset?tr('Retrouve ton accès'):tr('Bon retour')}</h2>
 {signup&&<p>{app.private?tr('Ton accès privé inclut tous les parcours. Aucun paiement ne sera demandé.'):app.whopTrial?tr('Vérifie ton adresse. Si tu as déjà souscrit sur Whop, utilise la même adresse pour retrouver ton accès. Créer le compte seul ne déclenche aucun paiement.'):app.capacity.full?tr('Les 25 places payantes sont prises. Essai gratuit de 72 h sans carte, puis une mission gratuite par jour tant que c’est complet. Liste d’attente facultative.'):tr('3 jours gratuits sans carte ni débit. L’essai ne réserve aucune des 25 places payantes. Abonnement facultatif à 3,99 € TTC tous les 30 jours lorsque les ventes seront ouvertes.')}</p>}
 {verify&&<p>{app.whopTrial?tr('Choisis un mot de passe. Si tu as déjà un abonnement Whop, nous le recherchons avec ton adresse confirmée.'):tr('Choisis ton mot de passe. Ton essai de 72 h commence à la confirmation de ton adresse.')}</p>}
 {forgot&&<p>{tr("Indique l’adresse de ton compte. Tu recevras un lien personnel valable 15 minutes.")}</p>}
 {reset&&<p>{resetKey&&key===resetKey?tr('Saisis ton adresse et choisis ton nouveau mot de passe. Ta progression sera conservée.'):tr('Saisis le code de secours remis à la création du compte.')}</p>}
 <form key={kind} className="stack" onSubmit={handle}>
 {!verify&&<Field label={tr("Adresse e-mail")} type="email" name="email" autoComplete="email" required value={email} onChange={e=>mail(e.target.value)}/>}
 {reset&&(!resetKey||key!==resetKey)&&<Field label={tr("Code de secours")} value={key} onChange={e=>keyset(e.target.value)} required autoComplete="one-time-code"/>}
 {!signupEmailOnly&&!forgot&&<Field label={reset?tr('Nouveau mot de passe'):tr('Mot de passe')} name="password" type="password" required minLength={10} maxLength={128} placeholder={tr("10 caractères minimum")} autoComplete={signup||reset||verify?'new-password':'current-password'}/>}
 {(signup||verify)&&<label className="check"><input type="checkbox" name="agree" required/><span>{tr("J’accepte les")} <button type="button" className="link" onClick={()=>open('legal','CGU')}>{tr("CGU")}</button> {tr("et j’ai lu la")} <button type="button" className="link" onClick={()=>open('legal','Confidentialité')}>{tr("politique de confidentialité")}</button>.</span></label>}
 {error&&<div role="alert" className="warn">{error}</div>}
 <Button disabled={loading}>{loading?tr('Un instant…'):signupEmailOnly||forgot?tr('Recevoir mon lien'):signup?tr('Créer mon compte'):verify?tr('Confirmer et commencer'):reset?tr('Changer mon mot de passe'):tr('Se connecter')}</Button>
 </form>{kind==='login'&&<button className="link" onClick={()=>change(app.mail?'forgot':'reset')}>{tr("Mot de passe oublié ?")}</button>}
 {forgot&&<button className="link" onClick={()=>change('reset')}>{tr("Utiliser mon code de secours")}</button>}
 {reset&&app.mail&&<button className="link" onClick={()=>change('forgot')}>{tr("Recevoir un nouveau lien")}</button>}
 {verify&&error&&<button className="link" onClick={()=>change('signup')}>{tr("Recommencer l’inscription")}</button>}
 <button className="subtle" disabled={loading} onClick={()=>change(kind==='login'?'signup':'login')}>{kind==='login'?tr('Créer un compte'):reset||forgot?tr('Retour à la connexion'):tr('J’ai déjà un compte')}</button>
 </div>
}
export function Backup({value}:any){
 const {refresh,close,notify}=ui()
 return <div className="stack"><ShieldCheck size={37} color="var(--a)"/><h2>{tr("Garde ton code de secours")}</h2><p>{tr("Il te permet de récupérer ton compte sans e-mail. Conserve-le dans ton gestionnaire de mots de passe. Il ne sera affiché qu’une fois et ne doit être partagé avec personne.")}</p>
 <code>{value}</code><Button style="secondary" icon={false} onClick={async()=>{try{await navigator.clipboard.writeText(value);notify(tr('Code copié'))}catch{notify(tr('Sélectionne le code pour le copier.'))}}}><Copy size={18}/> {tr("Copier le code")}</Button><Button onClick={async()=>{await refresh();close();window.scrollTo(0,0)}}>{tr("J’ai enregistré mon code")}</Button></div>
}
