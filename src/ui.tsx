import React,{createContext,useContext,useEffect,useRef,useState} from 'react'
import {ArrowRight,X,Download,Share,Copy,ShieldCheck,Check,LockKeyhole,ArrowUpRight,Plus,ChevronRight,Settings2} from 'lucide-react'
export const Context=createContext<any>(null)
export const ui=()=>useContext(Context)
export async function api(op:string,b?:any){
 const r=await fetch('/api/'+op,b===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
 const j=await r.json().catch(()=>null)
 if(!j||typeof j!=='object'||(op==='me'&&r.ok&&(!j.capacity||!('profile' in j))))throw Object.assign(Error('Réponse indisponible. Réessaie dans un instant.'),{status:r.status})
 if(!r.ok)throw Object.assign(Error(j.error||'Connexion interrompue. Réessaie.'),{code:j.code,status:r.status})
 return j
}
export function saveFile(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
export const money=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(n)
export function Logo(){return <a className="logo" href="/" aria-label="COMEBACK, accueil"><img width="42" height="42" src="/mark.svg?v=4" alt=""/>COMEBACK</a>}
export function Button({children,style='',icon=true,...props}:any){return <button className={'btn '+style} {...props}>{children}{icon&&<ArrowRight size={19}/>}</button>}
export function IconBtn({title,children,...props}:any){return <button type="button" className="iconbtn" aria-label={title} title={title} {...props}>{children}</button>}
export function Label({children}:any){return <div className="eyebrow"><span/>{children}</div>}
export function Field({label,...props}:any){return <label>{label}<input {...props}/></label>}
export function Choices({items,value,change}:any){return <div className="choices">{items.map((v,i)=><button type="button" key={v} aria-pressed={i===value} className={i===value?'selected':''} onClick={()=>change(i)}>{v}</button>)}</div>}
export function Progress({v}:any){return <div className="track" role="progressbar" aria-valuenow={Math.round(Math.min(100,v))} aria-valuemin={0} aria-valuemax={100}><i style={{width:Math.min(100,v)+'%'}}/></div>}
export function Dialog({children,title,wide=false,sticky=false}:any){
 const {close}=ui(),ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current;el.showModal();document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=''}},[])
 return <dialog ref={ref} aria-label={title} className={wide?'wide':''} onCancel={e=>{e.preventDefault();if(!sticky)close()}} onClick={e=>{if(e.target===ref.current&&!sticky)close()}}>
 <div className="inside">{!sticky&&<IconBtn title="Fermer" onClick={close}><X size={21}/></IconBtn>}{children}</div></dialog>
}
let prompt:any
window.addEventListener('beforeinstallprompt',(e)=>{e.preventDefault();prompt=e})
export function Install(){
 const {app,notify}=ui()
 const [showUrl,reveal]=useState(false)
 const shareUrl=location.origin+'/'
 async function copyAddress(){
  try{await navigator.clipboard.writeText(shareUrl);notify('Lien copié. Ouvre-le dans Chrome ou Safari.')}
  catch{reveal(true)}
 }
 const [installed,set]=useState(matchMedia('(display-mode: standalone)').matches||(navigator as any).standalone)
 const [manual,show]=useState(!prompt)
 useEffect(()=>{
  const ready=()=>show(false),done=()=>{prompt=null;set(true)}
  if(prompt)ready()
  window.addEventListener('beforeinstallprompt',ready)
  window.addEventListener('appinstalled',done)
  return()=>{window.removeEventListener('beforeinstallprompt',ready);window.removeEventListener('appinstalled',done)}
 },[])
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 async function go(){if(!prompt)return show(true);try{const e=prompt;prompt=null;await e.prompt();if((await e.userChoice).outcome==='accepted')set(true);else show(true)}catch{show(true)}}
 return <div className="stack"><Label>Sur ton écran d’accueil</Label><h2>{installed?'Application ajoutée':'Installer COMEBACK'}</h2>
 {installed?<p>Tu peux maintenant ouvrir l’application depuis ton écran d’accueil.</p>:<><p>{app.local?'Pour retrouver ta progression, installe COMEBACK avant de démarrer ton parcours.':'Retrouve tes missions en un geste, avec la même progression et les mêmes identifiants.'}</p>
 {!manual?<Button onClick={go} icon={false}><Download/> Installer sur cet appareil</Button>:<ol className="steps">{(ios?['Ouvre cette page dans Safari.','Appuie sur le bouton Partager.','Choisis « Sur l’écran d’accueil », puis « Ajouter ».']:['Ouvre cette page dans Chrome ou Edge, en dehors du navigateur d’une messagerie.','Ouvre le menu ⋮ en haut du navigateur.','Choisis « Ajouter à l’écran d’accueil » ou « Installer COMEBACK », puis confirme.']).map(s=><li key={s}>{s}</li>)}</ol>}
 {manual&&<><button className="link" onClick={copyAddress}><Copy size={18}/>Copier le lien pour {ios?'Safari':'Chrome'}</button>{showUrl&&<Field label="Lien à copier" readOnly value={shareUrl} onFocus={e=>e.target.select()}/>}</>}
 <p className="muted">L’installation dépend du navigateur. {app.local?'Le stockage peut différer de celui du navigateur.':'Une connexion est nécessaire pour synchroniser tes données.'}</p></>}</div>
}
export function Footer(){
 const {open,app}=ui()
 return <footer><Logo/><div>{(app.local?['Confidentialité','Conditions d’utilisation']:['Mentions légales','Confidentialité','CGU','CGV','Résilier votre contrat','Renoncer au contrat ici','Remboursement']).map(k=><button key={k} onClick={()=>open('legal',k)}>{k}</button>)}
 {app.admin&&<button onClick={()=>open('admin')}>Administration</button>}
 {(app.private||app.admin)&&<form action="/lock" method="post"><button>Verrouiller</button></form>}</div></footer>
}
export function Auth({type,resetKey=''}:any){
 const {open,replace,refresh,close,app,notify}=ui()
 const [kind,set]=useState(type),[loading,busy]=useState(false),[error,err]=useState(''),[email,mail]=useState(''),[key,keyset]=useState(resetKey),[sent,msg]=useState(false)
 const signup=kind==='signup',reset=kind==='reset',verify=kind==='verify'
 const signupEmailOnly=signup&&!app.private
 const change=k=>{set(k);err('');msg(false)}
 const handle=async(e,ask=false)=>{
  e.preventDefault();err('');busy(true)
  try{
   const data=Object.fromEntries(new FormData(e.currentTarget))
   const r=await api(ask?'forgot':kind,{...data,email,code:key})
   if(ask||r.verify){msg(true);return}
   if(r.backup)replace('backup',r.backup);else{await refresh();close();window.scrollTo(0,0)}
  }catch(e){err(e.message)}finally{busy(false)}
 }
 return <div className="stack"><Logo/><h2>{signup?'Crée ton compte':verify?'Confirme ton compte':reset?'Retrouve ton accès':'Bon retour'}</h2>
 {signup&&<p>{app.private?'Ton accès privé inclut tous les parcours. Aucun paiement ne sera demandé.':app.capacity.full?'Les 25 places payantes sont prises. Essai gratuit de 72 h sans carte, puis une mission gratuite par jour tant que c’est complet. Liste d’attente facultative.':'3 jours gratuits sans carte ni débit. L’essai ne réserve aucune des 25 places payantes. Abonnement facultatif à 3,99 € TTC tous les 30 jours lorsque les ventes seront ouvertes.'}</p>}
 {verify&&<p>Choisis ton mot de passe. Ton essai de 72 h commence à la confirmation de ton adresse.</p>}
 {reset&&<p>Utilise le code de secours reçu à l’inscription{app.mail?' ou demande un lien par e-mail':''}. Le nouveau code remplacera le précédent.</p>}
 <form className="stack" onSubmit={e=>handle(e)}>
 {!verify&&<Field label="Adresse e-mail" type="email" name="email" autoComplete="email" required value={email} onChange={e=>mail(e.target.value)}/>}
 {reset&&<><Field label="Code de secours ou de réinitialisation" value={key} onChange={e=>keyset(e.target.value)} required autoComplete="one-time-code"/>
 {app.mail&&<button className="link" type="button" onClick={e=>handle({preventDefault:()=>{},currentTarget:e.currentTarget.form},true)} disabled={!email||loading}>Recevoir un lien par e-mail</button>}{sent&&<p role="status">Si cette adresse est inscrite, un lien valable 15 minutes lui a été envoyé.</p>}</>}
 {!signupEmailOnly&&<Field label={reset?'Nouveau mot de passe':'Mot de passe'} name="password" type="password" required minLength={10} maxLength={128} placeholder="10 caractères minimum" autoComplete={signup||reset||verify?'new-password':'current-password'}/>}
 {signupEmailOnly&&sent&&<p role="status">Si cette adresse peut être inscrite, un lien de confirmation valable 15 minutes lui est envoyé. Vérifie aussi les courriers indésirables.</p>}
 {(signup||verify)&&<label className="check"><input type="checkbox" name="agree" required/><span>J’accepte les <button type="button" className="link" onClick={()=>open('legal','CGU')}>CGU</button> et j’ai lu la <button type="button" className="link" onClick={()=>open('legal','Confidentialité')}>politique de confidentialité</button>.</span></label>}
 {error&&<div role="alert" className="warn">{error}</div>}
 <Button disabled={loading}>{loading?'Un instant…':signupEmailOnly?'Recevoir mon lien':signup?'Créer mon compte':verify?'Confirmer et commencer':reset?'Changer mon mot de passe':'Se connecter'}</Button>
 </form>{kind==='login'&&<button className="link" onClick={()=>change('reset')}>Mot de passe oublié ?</button>}
 <button className="subtle" onClick={()=>change(kind==='login'?'signup':'login')}>{kind==='login'?'Créer un compte':'J’ai déjà un compte'}</button>
 </div>
}
export function Backup({value}:any){
 const {refresh,close,notify}=ui()
 return <div className="stack"><ShieldCheck size={37} color="var(--a)"/><h2>Garde ton code de secours</h2><p>Il te permet de récupérer ton compte sans e-mail. Conserve-le dans ton gestionnaire de mots de passe. Il ne sera affiché qu’une fois et ne doit être partagé avec personne.</p>
 <code>{value}</code><Button style="secondary" icon={false} onClick={async()=>{try{await navigator.clipboard.writeText(value);notify('Code copié')}catch{notify('Sélectionne le code pour le copier.')}}}><Copy size={18}/> Copier le code</Button><Button onClick={async()=>{await refresh();close();window.scrollTo(0,0)}}>J’ai enregistré mon code</Button></div>
}
