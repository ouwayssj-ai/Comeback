import {tr,missionTitle} from './locale.js'
import React,{useEffect,useRef,useState} from 'react'
import {Check,ChevronRight,Mountain,Flag,X,ArrowUpRight} from 'lucide-react'
import {ui,IconBtn} from './ui'
import {tasks,stats,nice,chapter,ascentProgress} from './plan'

type Point=[number,number]
type Pen=CanvasRenderingContext2D
const W=1200,H=800,TAU=Math.PI*2
const sat=(x:number)=>Math.max(0,Math.min(1,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const ease=(t:number)=>t*t*(3-2*t)
const rand=(i:number)=>{const a=Math.sin(i*12.189+21.05)*23188;return a-Math.floor(a)}
// Ridge contact points, in the coordinates of the photographic background.
const ridge:Point[]=[[0,680],[120,654],[240,627],[360,601],[480,574],[600,554],[720,527],[840,511],[960,481],[1080,451],[1200,406]]
function ground(x:number){
 const found=ridge.findIndex((p,j)=>j>0&&p[0]>=x),i=found<0?ridge.length-2:found-1
 if(x<=ridge[0][0])return ridge[0][1]
 const [a,b]=[ridge[i],ridge[i+1]]
 return mix(a[1],b[1],sat((x-a[0])/(b[0]-a[0])))
}
const stroke=(c:Pen,a:Point,b:Point,width:number,color:string)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
function shape(c:Pen,arr:Point[],fill:string|CanvasGradient){
 c.fillStyle=fill;c.beginPath();arr.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()
}
function oval(c:Pen,x:number,y:number,rx:number,ry:number,fill:string|CanvasGradient){
 c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()
}
function tone(c:Pen,a:Point,b:Point,colors:string[]){
 const g=c.createLinearGradient(...a,...b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
// Two-bone inverse kinematics: knee/elbow bend while the foot is fixed to the rock.
function joint(a:Point,b:Point,length:number,side:number):Point{
 const dx=b[0]-a[0],dy=b[1]-a[1],dist=Math.hypot(dx,dy)||1
 const h=Math.sqrt(Math.max(0,length*length-dist*dist/4))*side/dist
 return [(a[0]+b[0])/2+dy*h,(a[1]+b[1])/2-dx*h]
}
function limb(c:Pen,a:Point,b:Point,r1:number,r2:number,colors:string[]){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
 c.save();c.translate(...a);c.rotate(Math.atan2(dy,dx))
 const g=tone(c,[0,-r1],[0,r1],colors)
 c.fillStyle=g;c.beginPath();c.moveTo(0,-r1);c.quadraticCurveTo(len*.56,-r1*.94,len,-r2);c.quadraticCurveTo(len+r2,0,len,r2);c.quadraticCurveTo(len*.45,r1*.9,0,r1);c.quadraticCurveTo(-r1,0,0,-r1);c.fill()
 c.restore()
}
// Full profile rig: mountain boots, load-bearing knees, rain shell, pack and trekking pole.
// Travel drives feet, not time, so the step cadence slows naturally while the camera stops.
function hiker(c:Pen,x:number,travel:number,motion:number,scale:number,breath:number){
 const y=ground(x),slope=(ground(x-5)-ground(x+5))/10
 const stride=39,cycle=(travel/scale/stride)%1
 const bounce=Math.sin(cycle*TAU*2)*1.8*motion
 const hip:Point=[0,-51-bounce],shoulder:Point=[9+3*motion,hip[1]-29-breath*.35]
 const foot=(back:boolean)=>{
  const phase=(cycle+(back?.5:0))%1
  const rel=phase<.55?stride*(.275-phase):mix(-stride*.275,stride*.275,ease((phase-.55)/.45))
  const lift=phase<.55?0:Math.sin(Math.PI*(phase-.55)/.45)*11
  const dx=mix(back?-8:8,rel,motion)
  return [dx,(ground(x+dx*scale)-y)/scale-4-lift*motion] as Point
 }
 c.save();c.translate(x,y);c.scale(scale,scale);c.lineJoin='round';c.lineCap='round'
 // Soft contact shadow, following the incline instead of floating above it.
 c.save();c.rotate(-Math.atan(slope));const sh=c.createRadialGradient(1,1,1,1,1,30);sh.addColorStop(0,'rgba(6,5,5,.65)');sh.addColorStop(1,'rgba(6,5,5,0)');c.scale(1,.17);oval(c,1,4,36,22,sh);c.restore()
 const legs=(back:boolean)=>{
  const ankle=foot(back),knee=joint(hip,ankle,26.5,1)
  const colors=back?['#664833','#292421','#171718']:['#a17a50','#45403c','#222326']
  limb(c,hip,knee,7.8,5.6,colors);limb(c,knee,ankle,5.4,3.8,colors)
  stroke(c,[knee[0]-2,knee[1]+3],[ankle[0]-2,ankle[1]-4],.75,back?'#493b2c':'#76604b')
  c.save();c.translate(...ankle);c.rotate(-Math.atan(slope)+Math.max(0,-(ankle[1]-(ground(x+ankle[0]*scale)-y)/scale+4))*.025)
  shape(c,[[-5,-5],[4,-5],[6,-1],[12,0],[14,3],[-6,4]],'#171515')
  stroke(c,[-5,4],[13,3.5],2,'#aa7850');stroke(c,[1,-3],[8,0],.9,'#c29b70');c.restore()
 }
 const arm=(back:boolean)=>{
  // The near pole plants on contact, moves behind the shoulder, then lifts to replant.
  const armPhase=(cycle+(back?0:.5))%1
  const swing=(armPhase<.55?1-armPhase*2/.55:-1+2*ease((armPhase-.55)/.45))*motion
  const hand:Point=[shoulder[0]+(back?20:11)+swing*11,shoulder[1]+24-swing*4]
  const elbow=joint(shoulder,hand,17,-1)
  if(!back){
   const endX=26+swing*stride*.275
   const rise=armPhase<.55?0:Math.sin(Math.PI*(armPhase-.55)/.45)*9*motion
   const endY=(ground(x+endX*scale)-y)/scale-rise
   stroke(c,[hand[0]-1,hand[1]-5],[endX,endY],1.2,'#242325')
   stroke(c,[hand[0]-1,hand[1]-5],hand,3,'#151616')
   stroke(c,[endX-3,endY-4],[endX+3,endY-4],1.5,'#433322')
  }
  const colors=back?['#ae5d28','#67351f','#2a2826']:['#ffb156','#d96522','#6c331a']
  limb(c,shoulder,elbow,4.9,4,colors);limb(c,elbow,hand,4,2.7,colors)
  oval(c,...hand,3.6,3.4,'#272322')
 }
 legs(true);arm(true);legs(false)
 c.save();c.translate(...hip);c.rotate(.20+.045*motion)
 const jacket=tone(c,[-10,-25],[12,-12],['#ff9137','#c74d1c','#602b19'])
 c.fillStyle=jacket;c.beginPath();c.moveTo(-9,3);c.bezierCurveTo(-12,-9,-10,-27,-3,-33);c.quadraticCurveTo(6,-37,12,-27);c.lineTo(9,-4);c.quadraticCurveTo(8,3,11,5);c.closePath();c.fill()
 stroke(c,[9,-26],[7,-5],.8,'#e1a369');stroke(c,[-6,-8],[6,-9],.8,'#603c29')
 // Collar and neck, side-lit face tucked under a cap.
 shape(c,[[-6,-30],[-5,-38],[3,-39],[8,-35],[9,-29]],'#292525')
 c.save();c.translate(4,-41-breath*.48);c.rotate(-.16-.07*motion*Math.cos(cycle*TAU))
 oval(c,-.8,-1,7.2,8.2,'#282421')
 shape(c,[[0,-6],[5,-5],[6,-2],[9,1],[6,2],[5,6],[1,7],[-2,4]],tone(c,[0,0],[7,0],['#74513c','#bc8b64']))
 stroke(c,[5,-2],[6,-2],.85,'#201e1c')
 c.fillStyle='#24282a';c.beginPath();c.ellipse(-1,-5,7.7,4.5,0,Math.PI,0);c.lineTo(10,-2);c.lineTo(8,0);c.lineTo(-8,-2);c.closePath();c.fill()
 stroke(c,[-5,-7],[4,-7],.95,'#ba854d');c.restore()
 // Structured technical backpack with straps and a reflective seam.
 c.fillStyle=tone(c,[-23,-24],[-6,-15],['#b98650','#55504a','#2c2d2e'])
 c.beginPath();c.moveTo(-8,-29);c.quadraticCurveTo(-17,-36,-23,-28);c.quadraticCurveTo(-27,-17,-23,-7);c.quadraticCurveTo(-19,0,-9,-4);c.closePath();c.fill()
 stroke(c,[-21,-27],[-23,-9],2,'#2b2b2b');stroke(c,[-21,-14],[-10,-15],1.5,'#d58d44')
 stroke(c,[-11,-29],[-8,-5],2.7,'#262424');stroke(c,[-7,-31],[2,-14],1.9,'#3a3330')
 c.restore();arm(false);c.restore()
}
const location=(camp:number,stage:number)=>W*(.185+.41*sat(camp)+.17*sat(stage))
function render(c:Pen,w:number,h:number,img:HTMLImageElement|null,camp:number,from:number,to:number,t:number,walking:boolean,wide:boolean){
 const a=location(camp,from),b=location(camp,to),r=ease(t)
 const x=mix(a,b,r),y=ground(x),delta=b-a
 // Wide card stays composed. The cinematic view follows the character, only within the current stage.
 const scale=Math.max(w/(wide?1130:970),h/(wide?580:492))
 const vw=w/scale,vh=h/scale
 const cameraX= Math.max(0,Math.min(W-vw,x-vw*(.42+.065*Math.sin(r*Math.PI)*(walking?1:0))))
 const cameraY=Math.max(0,Math.min(H-vh,y-vh*(wide?.678:.72)))
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.clearRect(0,0,w,h);c.fillStyle='#241e1c';c.fillRect(0,0,w,h)
 c.save();c.scale(scale,scale);c.translate(-cameraX,-cameraY)
 if(img&&img.complete&&img.naturalWidth)c.drawImage(img,0,0,W,H)
 else{
  c.fillStyle=tone(c,[0,0],[0,H],['#292529','#916242','#342522']);c.fillRect(0,0,W,H)
  shape(c,[[0,H],...ridge,[W,H]],'#241d18')
 }
 const motion=walking?Math.min(1,t*12,(1-t)*9):0
 // Three restrained dust motes at ground level during contact, not a screen-wide confetti effect.
 if(motion>.2){
  for(let i=0;i<5;i++){
   const k=(r*5+rand(i+9))%1,px=x-5-k*24,py=ground(px)-2-k*8
   oval(c,px,py,.8+rand(i+2),.7+rand(i+2),'rgba(223,169,100,'+(.35*(1-k)*motion)+')')
  }
 }
 hiker(c,x,Math.abs(delta)*r,motion,wide?1.34:1.28,Math.sin(t*TAU)*.7)
 c.restore()
 // Fade only the edges: the character and the terrain are the focus.
 const top=c.createLinearGradient(0,0,0,h*.36);top.addColorStop(0,'#0809098c');top.addColorStop(1,'#08090900')
 c.fillStyle=top;c.fillRect(0,0,w,h*.36)
 const bottom=c.createLinearGradient(0,h*.78,0,h);bottom.addColorStop(0,'#0e0e1000');bottom.addColorStop(1,'#0e0e10bb');c.fillStyle=bottom;c.fillRect(0,h*.78,w,h*.22)
}
export function Climb({from=0,to=0,camp=0,play=false,compact=false,onProgress=(v:number)=>{},onEnd=()=>{}}:any){
 const ref=useRef<HTMLCanvasElement>(null),end=useRef(onEnd)
 end.current=onEnd
 useEffect(()=>{
  const el=ref.current,pen=el?.getContext('2d');if(!el||!pen)return
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame=0,begin=0,finished=false,progress=0,w=0,h=0,active=true
  let photo:HTMLImageElement|null=null
  const resize=()=>{const ratio=Math.min(3.5,Math.max(1,window.devicePixelRatio||1));w=el.clientWidth;h=el.clientHeight;el.width=Math.max(1,w*ratio);el.height=Math.max(1,h*ratio);pen.setTransform(ratio,0,0,ratio,0,0)}
  const draw=()=>render(pen,w,h,photo,camp,from,to,progress,play&&!reduced,compact)
  const tick=(time:number)=>{
   if(!active)return
   if(!begin)begin=time
   progress=(!play||reduced||from===to)?1:sat((time-begin-140)/(1150+2100*Math.abs(to-from)))
   draw()
   if(play)onProgress(mix(from,to,ease(progress)))
   if(progress<1)frame=requestAnimationFrame(tick)
   else if(!finished){finished=true;draw();end.current()}
  }
  const ready=(img:HTMLImageElement|null)=>{if(!active)return;photo=img;frame=requestAnimationFrame(tick)}
  const im=new Image();im.onload=()=>ready(im);im.onerror=()=>ready(null);im.src='/mountain.webp'
  resize()
  const obs=new ResizeObserver(()=>{resize();if(photo||finished)draw()})
  obs.observe(el)
  return()=>{active=false;obs.disconnect();cancelAnimationFrame(frame);im.onload=null;im.onerror=null}
 },[from,to,camp,play,compact])
 return <div className={'ridge ridgeCinematic '+(compact?'mini':'')}><canvas aria-label={tr('Grimpeur : ')+Math.round(100*to)+tr(' % de l’étape du jour')} role="img" ref={ref}/></div>
}
function Meter({value,total=0,n=0}:any){
 return <div className="ascentMeter"><div className="ascentMeterTrack" role="progressbar" aria-label={tr("Progression du jour")} aria-valuenow={Math.round(value*100)} aria-valuemin={0} aria-valuemax={100}><span style={{width:Math.round(value*100)+'%'}}/></div>{total>0&&total<=8&&<div className="ascentSteps" aria-hidden="true">{Array.from({length:total},(_,i)=><span key={i} className={i<n?'passed':''}/>)}</div>}</div>
}
export function Expedition({s,d}:any){
 const {open}=ui()
 const {count,n,position,camp,elapsed}=ascentProgress(s,d)
 return <button className="expedition ascentCard" onClick={()=>open('mountain')} aria-label={tr("Voir ma montagne en 3D")}>
  <Climb compact from={position} to={position} camp={camp}/>
  <div className="ascentTop"><span><Mountain size={15}/> {tr("Jour")} {elapsed} / {s.p.horizon}</span><span>{tr("Voir en 3D")} <ArrowUpRight size={14}/></span></div>
  <div className="ascentCardFoot"><div className="row"><b>{!count?tr('Jour de repos'):n===count?tr('Étape terminée'):n+' / '+count+' mission'+(count>1?'s':'')}</b><span>{count?Math.round(position*100)+tr(' % du jour'):''}</span></div>
  <Meter value={position}/></div>
 </button>
}
export function Celebration({data,exit}:any){
 const {s,open,d}=ui(),ref=useRef<HTMLDialogElement>(null),[done,finish]=useState(!!data.review)
 const next=data.date===d&&tasks(s,d).find(t=>!s.log[d]?.done?.includes(t.id))
 const nextLabel=next?.id==='sport'?tr('Voir ma séance'):next?.id==='business'?tr('Ouvrir ma mission Business'):tr('Ouvrir la mission suivante')
 const proceed=()=>{exit();if(next)open('session',{task:next,date:d})}
 const [fraction,update]=useState(data.from)
 const current=ascentProgress(s,data.date),goal=data.to
 const camp=data.camp??current.camp, count=data.count??current.count,n=data.n??current.n
 const reached=!data.review&&goal>=1
 const summit=reached&&(data.progress??current.progress)>=1&&camp<1
 useEffect(()=>{const el=ref.current;el.showModal();const before=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=document.querySelector('dialog[open]')?'hidden':before}},[])
 const finished=done||data.review
 return <dialog className="climbDialog cinematicDialog" ref={ref} aria-label={tr("Ton ascension")} onCancel={e=>{e.preventDefault();exit()}} onClick={e=>{if(e.target===ref.current)exit()}}>
  <div className="cinemaVisual">
   <Climb from={data.from} to={goal} camp={camp} play={!data.review} onProgress={update} onEnd={()=>finish(true)}/>
   <div className="cinemaHeader"><div><span className="cinemaKicker"><Mountain size={15}/> {tr("JOUR")} {data.elapsed??current.elapsed}</span><small>{nice(data.date,{day:'numeric',month:'long'})}</small></div><IconBtn title={tr("Fermer l’ascension")} onClick={exit}><X size={20}/></IconBtn></div>
   <div className={'cinemaStatus '+(finished?'arrived':'')}><span className="cinemaDot"/>{data.review?tr('Ton étape'):finished?tr('Progression enregistrée'):tr('En ascension')}</div>
  </div>
  <div className="cinemaReward">
   {!data.review&&<div className="cinemaRewardTop"><span className="cinemaCheck"><Check size={18}/></span><span>{data.title||tr('Mission accomplie')}</span><b>+20 XP</b></div>}
   <h3 aria-live="polite">{data.review?tr('Ton étape du jour'):!finished?tr('Un pas de plus.'):summit?tr('Sommet atteint.'):reached?tr('Journée terminée !'):tr('Mission accomplie !')}</h3>
   <div className="cinemaMetrics"><span>{tr("Étape du jour")}</span><b>{n}/{count} mission{count>1?'s':''}</b></div>
   <Meter value={finished?goal:fraction} total={count} n={finished?n:Math.max(0,n-1)}/>
   <p>{data.review?(count?tr('Chaque mission te fait avancer. Le chemin continue demain.'):tr('Aujourd’hui, tu récupères.')):!finished?tr('Chaque pas compte, même le plus petit.'):summit?tr('Ton objectif de parcours est atteint. Tu peux être fier de toi.'):reached?tr('Tes missions sont terminées. Ta progression est enregistrée.'):next?tr('Prochaine mission · ')+missionTitle(next):tr('Ta progression est enregistrée.')}</p>
   <div className="cinemaActions"><button className="btn" onClick={proceed}>{next?nextLabel:tr('Retour à ma journée')} <ChevronRight size={17}/></button></div>
  </div>
 </dialog>
}
export function Traverse({s,d}:any){
 const a=ascentProgress(s,d),{first,last,number,elapsed,target,summits,progress}=chapter(s,d)
 return <section className="longHill box">
  <div className="row"><span className="eyebrow"><Mountain size={15}/> {tr("Mon grand parcours")}</span><small>Cycle {number}</small></div>
  <div className="ascentPanorama"><div><small>{tr("JOUR")} {elapsed} / {s.p.horizon}</small><strong>{Math.round(a.progress*100)} %</strong><span>{tr("Vers le sommet")}</span></div><Flag size={23}/></div>
  <div className="cinemaMetrics"><span>{tr("Journées terminées")}</span><b>{summits} / {target}</b></div><Meter value={a.progress}/>
  <p>{progress>=1?tr('Objectif atteint. Tes prochaines missions comptent aussi dans ton historique.'):tr('Chaque mission compte, même quand tu ne termines pas toute ta journée.')}</p>
  <div className="row"><small>{nice(first,{day:'numeric',month:'long'})}</small><small>{nice(last,{day:'numeric',month:'long'})}</small></div>
 </section>
}
