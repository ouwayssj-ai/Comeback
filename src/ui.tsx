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
export function Dialog({children,title,wide=false,sticky=false,guardOutside=false}:any){
 const {close}=ui(),ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current;el.showModal();document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=document.querySelector('dialog[open]')?'hidden':''}},[])
 return <dialog ref={ref} aria-label={title} className={wide?'wide':''} onCancel={e=>{e.preventDefault();if(!sticky)close()}} onClick={e=>{if(e.target===ref.current&&!sticky&&!guardOutside)close()}}>
 <div className="inside">{!sticky&&<IconBtn title="Fermer" onClick={close}><X size={21}/></IconBtn>}{children}</div></dialog>
}
let prompt:any
window.addEventListener('beforeinstallprompt',(e)=>{e.preventDefault();prompt=e})
export function Install(){
 const {app,notify}=ui()
 const [showUrl,reveal]=useState(false)
 const shareUrl=location.origin+'/'
 async function copyAddress(){
  try{await navigator.clipboard.writeText(shareUrl);notify('Lien copié. Ouvre-le dans '+target+'.')}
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
 const ua=navigator.userAgent
 const ios=/iphone|ipad|ipod/i.test(ua)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 const android=/android/i.test(ua)
 const mac=/macintosh/i.test(ua)&&!ios
 const embedded=/ChatGPT|Instagram|FBAN|FBAV|TikTok|Bytedance|; wv\)/i.test(ua)
 const [device,select]=useState(ios?1:android?0:2)
 const target=device===1?'Safari':device===0?'Chrome':mac?'Safari':'Chrome ou Edge'
 const instructions=[
  ['Dans Chrome, ouvre le menu ⋮ en haut à droite.', 'Choisis « Ajouter à l’écran d’accueil », puis « Installer » si proposé.', 'Confirme. Tu retrouveras l’icône COMEBACK sur ton téléphone.'],
  ['Ouvre le site dans Safari. Touche Partager, parfois dans le menu « … ».', 'Descends dans la liste et choisis « Sur l’écran d’accueil ».', 'Active « Ouvrir comme app web » si proposé, puis touche « Ajouter ».'],
  mac?['Ouvre le site dans Safari.', 'Clique sur Partager, puis « Ajouter au Dock ».', 'Confirme avec « Ajouter ».']:['Ouvre le site dans Chrome ou Edge.', 'Clique sur l’icône d’installation dans la barre d’adresse, si elle apparaît.', 'Clique sur « Installer ». Si cette option est absente, tu peux enregistrer la page en favori.']
 ]
 async function go(){
  if(!prompt)return show(true)
  try{
   const e=prompt;prompt=null;await e.prompt()
   if((await e.userChoice).outcome==='accepted')set(true)
   else show(true)
  }catch{show(true)}
 }
 return <div className="stack installGuide"><Label>Accès rapide</Label><h2>{installed?'Application ajoutée':'Installer COMEBACK'}</h2>
 {installed?<p>Ouvre COMEBACK depuis son icône sur ton appareil.</p>:<>
 {!manual?<><p>Ajoute une icône pour ouvrir tes missions en un geste.</p><Button onClick={go} icon={false}><Download/> Installer sur cet appareil</Button></>:
 <><Choices items={['Android','iPhone / iPad','Ordinateur']} value={device} change={select}/>
 {embedded&&<p className="hint">Tu es dans une autre application. Copie le lien, puis colle-le dans {target}.</p>}
 <ol className="installSteps">{instructions[device].map((line,i)=><li key={line}><b>{i+1}</b><span>{line}</span></li>)}</ol>
 <Button style="secondary" icon={false} onClick={copyAddress}><Copy size={17}/>Copier le lien{device===2?'':' pour '+target}</Button>
 {showUrl&&<Field label="Lien à copier" readOnly value={shareUrl} onFocus={e=>e.target.select()}/>}</>}
 {app.local&&<small>La découverte reste sur cet appareil. Si tu changes de navigateur, ta progression peut être différente.</small>}
 </>}</div>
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
 if(sent)return <div className="stack"><Logo/><h2>Vérifie tes e-mails</h2>
 <p role="status">{forgot?'Si un compte existe pour cette adresse, tu recevras un lien pour changer ton mot de passe.':'Si cette adresse est disponible, tu recevras un lien de confirmation.'}</p>
 <p>Le lien est valable 15 minutes. Regarde aussi dans les indésirables.</p>
 <Button onClick={()=>change('login')}>Retour à la connexion</Button>
 <button className="link" onClick={()=>change(kind)}>Vérifier mon adresse</button>
 {forgot&&<button className="link" onClick={()=>change('reset')}>Utiliser mon code de secours</button>}</div>
 return <div className="stack"><Logo/><h2>{signup?'Crée ton compte':verify?'Confirme ton compte':forgot?'Mot de passe oublié ?':reset?'Retrouve ton accès':'Bon retour'}</h2>
 {signup&&<p>{app.private?'Ton accès privé inclut tous les parcours. Aucun paiement ne sera demandé.':app.whopTrial?'Vérifie ton adresse. Si tu as déjà souscrit sur Whop, utilise la même adresse pour retrouver ton accès. Créer le compte seul ne déclenche aucun paiement.':app.capacity.full?'Les 25 places payantes sont prises. Essai gratuit de 72 h sans carte, puis une mission gratuite par jour tant que c’est complet. Liste d’attente facultative.':'3 jours gratuits sans carte ni débit. L’essai ne réserve aucune des 25 places payantes. Abonnement facultatif à 3,99 € TTC tous les 30 jours lorsque les ventes seront ouvertes.'}</p>}
 {verify&&<p>{app.whopTrial?'Choisis un mot de passe. Si tu as déjà un abonnement Whop, nous le recherchons avec ton adresse confirmée.':'Choisis ton mot de passe. Ton essai de 72 h commence à la confirmation de ton adresse.'}</p>}
 {forgot&&<p>Indique l’adresse de ton compte. Tu recevras un lien personnel valable 15 minutes.</p>}
 {reset&&<p>{resetKey&&key===resetKey?'Saisis ton adresse et choisis ton nouveau mot de passe. Ta progression sera conservée.':'Saisis le code de secours remis à la création du compte.'}</p>}
 <form key={kind} className="stack" onSubmit={handle}>
 {!verify&&<Field label="Adresse e-mail" type="email" name="email" autoComplete="email" required value={email} onChange={e=>mail(e.target.value)}/>}
 {reset&&(!resetKey||key!==resetKey)&&<Field label="Code de secours" value={key} onChange={e=>keyset(e.target.value)} required autoComplete="one-time-code"/>}
 {!signupEmailOnly&&!forgot&&<Field label={reset?'Nouveau mot de passe':'Mot de passe'} name="password" type="password" required minLength={10} maxLength={128} placeholder="10 caractères minimum" autoComplete={signup||reset||verify?'new-password':'current-password'}/>}
 {(signup||verify)&&<label className="check"><input type="checkbox" name="agree" required/><span>J’accepte les <button type="button" className="link" onClick={()=>open('legal','CGU')}>CGU</button> et j’ai lu la <button type="button" className="link" onClick={()=>open('legal','Confidentialité')}>politique de confidentialité</button>.</span></label>}
 {error&&<div role="alert" className="warn">{error}</div>}
 <Button disabled={loading}>{loading?'Un instant…':signupEmailOnly||forgot?'Recevoir mon lien':signup?'Créer mon compte':verify?'Confirmer et commencer':reset?'Changer mon mot de passe':'Se connecter'}</Button>
 </form>{kind==='login'&&<button className="link" onClick={()=>change(app.mail?'forgot':'reset')}>Mot de passe oublié ?</button>}
 {forgot&&<button className="link" onClick={()=>change('reset')}>Utiliser mon code de secours</button>}
 {reset&&app.mail&&<button className="link" onClick={()=>change('forgot')}>Recevoir un nouveau lien</button>}
 {verify&&error&&<button className="link" onClick={()=>change('signup')}>Recommencer l’inscription</button>}
 <button className="subtle" disabled={loading} onClick={()=>change(kind==='login'?'signup':'login')}>{kind==='login'?'Créer un compte':reset||forgot?'Retour à la connexion':'J’ai déjà un compte'}</button>
 </div>
}
export function Backup({value}:any){
 const {refresh,close,notify}=ui()
 return <div className="stack"><ShieldCheck size={37} color="var(--a)"/><h2>Garde ton code de secours</h2><p>Il te permet de récupérer ton compte sans e-mail. Conserve-le dans ton gestionnaire de mots de passe. Il ne sera affiché qu’une fois et ne doit être partagé avec personne.</p>
 <code>{value}</code><Button style="secondary" icon={false} onClick={async()=>{try{await navigator.clipboard.writeText(value);notify('Code copié')}catch{notify('Sélectionne le code pour le copier.')}}}><Copy size={18}/> Copier le code</Button><Button onClick={async()=>{await refresh();close();window.scrollTo(0,0)}}>J’ai enregistré mon code</Button></div>
}
