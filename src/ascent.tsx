import React,{useEffect,useRef,useState} from 'react'
import {Check,ChevronRight,Mountain,Play,RotateCcw,Flag, X} from 'lucide-react'
import {ui,IconBtn,Label} from './ui'
import {tasks,add,wd,diff,stats,nice,chapter} from './plan'
type Point=[number,number]
type Pen=CanvasRenderingContext2D
const TAU=Math.PI*2
const sat=(x:number)=>Math.max(0,Math.min(1,x))
const ease=(x:number)=>x*x*(3-2*x)
const rand=(i:number)=>{const a=Math.sin(i*12.189+21.05)*23188;return a-Math.floor(a)}
function path(c:Pen,arr:Point[],color:string){
 c.fillStyle=color;c.beginPath();arr.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()
}
function line(c:Pen,a:Point,b:Point,width:number,color:string){
 c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
}
function circle(c:Pen,x:number,y:number,r:number,color:string){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function joint(a:Point,b:Point,l:number,dir:number):Point{
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1
 const offset=Math.sqrt(Math.max(0,l*l-d*d/4))*dir/d
 return [(a[0]+b[0])/2+dy*offset,(a[1]+b[1])/2-dx*offset]
}
function limb(c:Pen,a:Point,b:Point,w1:number,w2:number,fill:string,rim:string){
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),len=Math.hypot(b[1]-a[1],b[0]-a[0])
 c.save();c.translate(...a);c.rotate(angle)
 path(c,[[0,-w1],[len*.76,-w2-.8],[len,-w2],[len,w2],[len*.63,w2+1.5],[0,w1]],fill)
 circle(c,0,0,w1,fill);circle(c,len,0,w2,fill)
 line(c,[1,-w1+.3],[len*.74,-w2],.8,rim)
 c.restore()
}
// The ankle stays planted for the support phase. The knee is solved from both joints.
function hiker(c:Pen,travel:number,walking:number,phase:number,slope:number,breath:number){
 const boot='#100e0d',shadow='#29190f',near='#171411',edge='#ea7932',cold='#514032'
 const kick=Math.cos(phase*TAU),bounce=Math.sin(phase*TAU*2)*1.45*walking
 const hip:Point=[0,-49-bounce],shoulder:Point=[9+2*walking,hip[1]-26-breath*.65]
 const legs=(back:boolean)=>{
  const t=(phase+(back?.5:0))%1
  const forward=(t<.5?1-t*4:2*ease((t-.5)*2)-1)
  const dx=forward*15*walking+(back?-9:9)*(1-walking)
  const lift=t<=.5?0:Math.sin((t-.5)*TAU)*11*walking
  const ankle:Point=[dx,-4.5-slope*dx-lift]
  const knee=joint(hip,ankle,26,1)
  const color=back?shadow:near,lit=back?'#975226':'#844425'
  limb(c,hip,knee,7.8,5.1,color,lit);limb(c,knee,ankle,5.2,3.8,color,lit)
  c.save();c.translate(...ankle);c.rotate(-Math.atan(slope)+lift*.038)
  path(c,[[-5,-4],[4,-4],[6,-.6],[12,1],[13,4],[-5,4.7]],boot)
  line(c,[-4,4],[12,3.6],1.6,'#392218')
  line(c,[4,-2],[10,1],.8,edge);c.restore()
 }
 const arm=(back:boolean)=>{
  const swing=(back?1:-1)*kick*walking
  const hand:Point=[shoulder[0]+(back?17:4)+swing*11,shoulder[1]+22-swing*4]
  const elbow=joint(shoulder,hand,17.2,-1)
  if(back){
    const end:Point=[hand[0]-12+5*swing,-slope*(hand[0]-12+5*swing)-1]
    line(c,[hand[0]+1,hand[1]-4],end,1.3,'#21160e')
    line(c,[hand[0]+1,hand[1]-4],hand,3.3,boot)
  }
  limb(c,shoulder,elbow,4.7,3.9,back?shadow:near,back?edge:'#914622')
  limb(c,elbow,hand,4,2.7,back?shadow:near,back?edge:cold)
  circle(c,...hand,3.3,boot)
 }
 c.lineCap='round';c.lineJoin='round'
 legs(true);arm(true);legs(false)
 c.save();c.translate(...hip)
 c.rotate(.23+.055*walking+.01*breath)
 path(c,[[-9,2],[-10,-18],[-8,-29],[0,-34],[10,-28],[10,-12],[8,-3],[10,3],[-8,4]],'#191411')
 line(c,[10,-26],[10,-14],1,edge);line(c,[9,-10],[8,-5],.9,edge)
 // Jacket hood, collar, neck, profile, brim and backpack.
 path(c,[[-9,-25],[-9,-34],[-2,-38],[7,-35],[11,-30],[6,-26]],near)
 path(c,[[-2,-28],[-1,-37],[6,-42],[10,-35],[7,-29]],boot)
 c.save();c.translate(4,-39-breath*.6);c.rotate(-.16-.07*kick*walking)
 circle(c,0,-1,6.8,boot)
 path(c,[[0,-5],[6,-4],[6.5,-1],[8.3,1.5],[6.5,2.4],[6,6],[1,6.5],[-3,3]],'#2a170e')
 line(c,[6,-3],[8,1.6],.8,'#ffb25d')
 line(c,[7,3],[6,6],.9,edge)
 path(c,[[-7,-1],[-6,-6],[-1,-8],[4,-7],[7,-4],[11,-3],[10,-2],[3,-2]],boot)
 line(c,[2,-7.3],[6,-4.4],.9,edge);c.restore()
 c.translate(-1,-1.2*walking*Math.abs(kick))
 path(c,[[-6,-29],[-12,-34],[-20,-31],[-23,-24],[-22,-6],[-18,-2],[-8,-4],[-7,-21]],'#211a16')
 line(c,[-19,-29],[-21,-9],3,'#13100e');line(c,[-17,-24],[-18,-9],2,'#ac451a')
 line(c,[-18,-31],[-11,-32],1.6,'#ff752e');line(c,[-22,-16],[-10,-15],1.6,'#100d0b')
 line(c,[-11,-25],[-10,-6],1.4,'#100d0b');line(c,[-1,-30],[-5,-15],2.2,'#653319')
 c.restore();arm(false)
}
function scene(c:Pen,w:number,h:number,start:number,goal:number,r:number,t:number,animated:boolean){
 const margin=w*.115,span=w*.69
 const terrain=(x:number)=>{
  const u=(x-margin)/span
  return h*(.795-.321*u-.014*Math.sin(6*u)+.009*Math.sin(17*u))
 }
 const unit=Math.min(h/276,w/382)
 const k=terrain
 c.clearRect(0,0,w,h)
 const ground=c.createLinearGradient(0,.42*h,0,h);ground.addColorStop(0,'#49210e');ground.addColorStop(.45,'#22150e');ground.addColorStop(1,'#0d0e10')
 const points:Point[]=[[0,h]]
 for(let i=0;i<210;i++){const x=i*w/209;points.push([x,k(x)+(rand(i)-.6)*6*unit])}
 points.push([w,h]);path(c,points,ground as any)
 for(let i=0;i<330;i++){
   const x=rand(i+9)*w,size=(4+rand(i+80)*30)*unit,y=k(x)+Math.pow(rand(i+33),1.85)*h*.43-1
   const high=y-k(x)<6*unit
   path(c,[[x-size,y+size*.6],[x-size*.32,y+2],[x,y],[x+size*.28,y+1],[x+size,y+size*.8]],['#151110','#211713','#2c1c15','#130e0c'][i%4])
   if(high||i%4===0)path(c,[[x-size*.41,y+3],[x,y],[x+size*.32,y+1],[x+size*.12,y+size*.12]],high?'#a24e22':'#432218')
 }
 const fog=c.createLinearGradient(0,h*.66,0,h);fog.addColorStop(0,'transparent');fog.addColorStop(1,'#0e0e10');c.fillStyle=fog;c.fillRect(0,h*.6,w,h*.4)
 const xFlag=margin+span+w*.087,fy=k(xFlag),flagHeight=unit*54
 line(c,[xFlag,fy+1],[xFlag,fy-flagHeight],2*unit,'#26150d')
 const wind=Math.sin(t*.006)*unit*2.7
 path(c,[[xFlag,fy-flagHeight],[xFlag+unit*12,fy-flagHeight+wind],[xFlag+unit*27,fy-flagHeight+9*unit+wind],[xFlag+unit*10,fy-flagHeight+13*unit+wind],[xFlag,fy-flagHeight+15*unit]],'#ff5708')
 const pos=start+(goal-start)*r,x=margin+span*pos,y=k(x),slope=(k(x-7)-k(x+7))/14
 const stride=Math.max(1,Math.round((goal-start)*span/(unit*55)))
 const phase=(r*stride+.08)%1
 const moving=animated?Math.min(1,r*24,(1-r)*24):0
 c.save();c.translate(x,y);c.scale(unit,unit)
 if(moving>0)for(let i=0;i<23;i++){
   const f=(t/850+rand(i+5))%1
   circle(c,-6-f*rand(i+19)*40,-1-f*rand(i+54)*9,rand(i+7)*1.7,'rgba(255,176,77,'+(.61*(1-f)*moving)+')')
 }
 hiker(c,r,moving,phase,slope,Math.sin(t*.003))
 c.restore()
}
export function Climb({from=0,to=0,play=false,compact=false,label='du sommet du jour',onEnd=()=>{}}:any){
 const ref=useRef<HTMLCanvasElement>(null),end=useRef(onEnd)
 end.current=onEnd
 useEffect(()=>{
  const el=ref.current,pen=el.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame=0,begin=0,ended=false,old=0,w=0,h=0
  const resize=()=>{const ratio=Math.min(2,window.devicePixelRatio||1);w=el.clientWidth;h=el.clientHeight;el.width=w*ratio;el.height=h*ratio;pen.setTransform(ratio,0,0,ratio,0,0)}
  resize()
  const draw=(t:number)=>{
   if(!begin)begin=t
   if(t-old<29&&frame){frame=requestAnimationFrame(draw);return}old=t
   const a=(!play||reduced||from===to)?1:sat((t-begin-170)/(1400+2200*Math.abs(to-from)))
   const r=.55*a+.45*ease(a)
   scene(pen,w,h,from,to,r,t,play&&!reduced)
   if(a<1)frame=requestAnimationFrame(draw)
   else if(!ended){ended=true;end.current()}
  }
  const obs=new ResizeObserver(()=>{resize();if(ended)scene(pen,w,h,from,to,1,0,false)})
  obs.observe(el);frame=requestAnimationFrame(draw)
  return()=>{obs.disconnect();cancelAnimationFrame(frame)}
 },[from,to,play])
 return <div className={'ridge '+(compact?'mini':'')}><canvas aria-label={'Grimpeur à '+Math.round(100*to)+' % '+label} role="img" ref={ref}/></div>
}
export function Expedition({s,d}:any){
 const {showClimb}=ui()
 const count=tasks(s,d).length,n=tasks(s,d).filter(a=>s.log[d]?.done?.includes(a.id)).length
 const st=stats(s,d),length=diff(d,s.p.start)+1
 const position=count?n/count:0
 return <button className="expedition" onClick={()=>showClimb({date:d,from:0,to:position,preview:!n,review:true})} aria-label={n?'Revoir mon ascension':'Découvrir l’ascension'}>
 <Climb compact to={position}/><div className="alttext"><span><Mountain size={15}/> Jour {length}</span><strong>{count?Math.round(position*100)+' %':'Repos'}</strong></div>
 <div className="trailcaption"><span>{st.finished} sommet{st.finished>1?'s':''} atteint{st.finished>1?'s':''}</span><span>{n?'Revoir':'Aperçu'} <Play size={12} fill="currentColor"/></span></div></button>
}
export function Celebration({data,exit}:any){
 const {s,d}=ui(),ref=useRef<HTMLDialogElement>(null),[done,finish]=useState(false),[loop,replay]=useState(0)
 const goal=data.preview?1:data.to
 useEffect(()=>{const el=ref.current;el.showModal();const before=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=before}},[])
 useEffect(()=>{
  if(!done||data.review)return
  const t=setTimeout(exit,2000);return()=>clearTimeout(t)
 },[done,data.review])
 const again=()=>{finish(false);replay(i=>i+1)}
 const finished=goal===1
 const total=stats(s,d).finished
 return <dialog className="climbDialog" ref={ref} aria-label="Mon ascension" onCancel={e=>{e.preventDefault();exit()}} onClick={e=>{if(e.target===ref.current)exit()}}>
 <div className="scene"><Climb key={loop} from={data.from} to={goal} play onEnd={()=>finish(true)}/>
 <div className="over"><span className="eyebrow"><Mountain size={17}/>{data.preview?'Aperçu':nice(data.date,{day:'numeric',month:'long'})}</span><IconBtn title="Fermer l’ascension" onClick={exit}><X size={20}/></IconBtn></div>
 <div className="reward"><div className="row"><h3 aria-live="polite">{data.preview?'Ton ascension':done&&finished?'Sommet atteint !':data.review?'Ton chemin':'Mission validée !'}</h3>{!data.review&&<b>+20 XP</b>}</div>
 <p>{data.preview?'Chaque mission te rapproche du sommet du jour. Demain, la montée reprend au pied d’une nouvelle pente.':finished?total+' sommet'+(total>1?'s':'')+' à ton actif. Ta progression est enregistrée.':Math.round(goal*100)+' % du chemin parcouru aujourd’hui.'}</p>
 <div className="row"><button onClick={again} className="link"><RotateCcw size={16}/> Rejouer</button><button className="btn" onClick={exit}>Continuer <ChevronRight size={17}/></button></div></div></div></dialog>
}
export function Traverse({s,d}:any){
 const {first,last,elapsed,target,summits,progress,number}=chapter(s,d)
 const [again,key]=useState(0)
 return <section className="longHill box">
 <div className="row"><Label>Cycle {number} · Jour {elapsed} sur {s.p.horizon}</Label><IconBtn title="Rejouer le parcours" onClick={()=>key(again+1)}><RotateCcw size={17}/></IconBtn></div>
 <div className="trailLong"><Climb key={again} compact play from={0} to={progress} label="de ton parcours"/><div className="trailLongLabel"><b>{summits} / {target}</b><small>sommets atteints</small></div></div>
 <p>{progress>=1?'Objectif atteint. Toutes tes prochaines missions compteront aussi dans ton historique.':'Chaque journée terminée te fait monter d’un cran sur cette pente.'}</p>
 <div className="row"><small>{nice(first,{day:'numeric',month:'long'})}</small><small>{nice(last,{day:'numeric',month:'long'})}</small></div>
 </section>
}
