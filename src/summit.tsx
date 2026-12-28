import {tr,locale} from './locale.js'
import React,{useEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,RotateCcw,Mountain,LocateFixed,Flag} from 'lucide-react'
import {ascentProgress,nice,stats} from './plan'
import {bearing,drawRock,markerAt,projectRoute,routeMetrics} from './relief'
import {money,ui} from './ui'
import './summit.css'

const percent=(f:number)=>routeMetrics(f).percent.toLocaleString(locale())+' %'
function drawTrail(canvas:HTMLCanvasElement,yaw:number,progress:number){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 if(!c||!w||!h)return
 const path=projectRoute(yaw).map(([x,y])=>[x*360,y*388])
 const [x,y]=markerAt(path,progress),[sx,sy]=path[120]
 c.setTransform(w/360,0,0,h/388,0,0);c.clearRect(0,0,360,388)
 c.lineJoin=c.lineCap='round'
 function trace(from:number,to:number,color:string,size:number){
  c.beginPath()
  const [a,b]=markerAt(path,from);c.moveTo(a,b)
  for(let i=Math.floor(120*from)+1;i<to*120;i++)c.lineTo(path[i][0],path[i][1])
  const [u,v]=markerAt(path,to);c.lineTo(u,v)
  c.lineWidth=size;c.strokeStyle=color;c.stroke()
 }
 function disk(xx,yy,r,col){c.beginPath();c.arc(xx,yy,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
 const g=c.createLinearGradient(0,0,0,388);g.addColorStop(0,'#06060791');g.addColorStop(.24,'#0c090802');g.addColorStop(.68,'#10100f22');g.addColorStop(1,'#060609b3');c.fillStyle=g;c.fillRect(0,0,360,388)
 trace(0,1,'#0c0b0b80',5);c.setLineDash([2,5]);trace(progress,1,'#fff4ddc9',1.9);c.setLineDash([])
 if(progress){c.shadowColor='#ff5a14';c.shadowBlur=10;trace(0,progress,'#ff630c',5);c.shadowBlur=0;trace(0,progress,'#ffd7a4',1.5)}
 for(const k of [.25,.5,.75]){
  if(Math.abs(k-progress)<.062)continue
  const [xx,yy]=markerAt(path,k)
  c.save();c.translate(xx,yy);c.rotate(Math.PI/4);c.fillStyle=k<=progress?'#ff7b32':'#101014';c.strokeStyle='#ffefd6';c.lineWidth=1.5;c.fillRect(-3,-3,6,6);c.strokeRect(-3,-3,6,6);c.restore()
 }
 c.beginPath();c.moveTo(sx,sy);c.lineTo(sx,sy-25);c.strokeStyle='white';c.lineWidth=2;c.stroke()
 c.beginPath();c.moveTo(sx,sy-25);c.lineTo(sx+18,sy-20);c.lineTo(sx,sy-14);c.fillStyle='#ff7935';c.fill()
 if(progress<.91)disk(sx,sy,3.8,'#fffcf3')
 // High-contrast locator with a dark bezel, heading and a warm halo.
 const halo=c.createRadialGradient(x,y,0,x,y,40);halo.addColorStop(0,'#ff6300df');halo.addColorStop(1,'#ff720000');disk(x,y,40,halo)
 disk(x,y,15,'#fff9ee');disk(x,y,13,'#16130f');disk(x,y,10.5,'#ff7429')
 c.beginPath();c.moveTo(x,y-7);c.lineTo(x+6,y+5);c.lineTo(x,y+2);c.lineTo(x-6,y+5);c.closePath();c.fillStyle='#fff9ed';c.fill()
 const flip=x>181,l=flip?x-101:x+22
 c.beginPath();c.roundRect(l,y-14,79,28,14);c.fillStyle='#121214f5';c.fill();c.strokeStyle='#ffffff63';c.lineWidth=1;c.stroke()
 c.fillStyle='#fffbf5';c.font='bold 12px sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillText(progress>=1?tr('Sommet'):percent(progress),l+39.5,y+.5)
}
export function ReliefCard({s,d,dialog=false}:any){
 const {open}=ui()
 const [sales,select]=useState(false)
 const a=ascentProgress(s,d),income=stats(s,d).income,p=s.p
 const f=sales?Math.min(1,income/p.target):a.progress
 const {next}=routeMetrics(f)
 const rock=useRef<HTMLCanvasElement>(null),line=useRef<HTMLCanvasElement>(null)
 const drag=useRef<any>(null),angle=useRef(.13),paint=useRef<any>(()=>{}),value=useRef(f)
 value.current=f
 useEffect(()=>{
  let frame=0,live=true,first=true
  const base=rock.current,over=line.current
  const draw=(quick=false)=>{
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{
    if(!live||!base.clientWidth)return
    const width=Math.min(quick?408:1120,Math.round(base.clientWidth*Math.min(devicePixelRatio||1,3)))
    const height=Math.round(width*388/360)
    if(base.width!==width){base.width=width;base.height=height}
    const ctx=base.getContext('2d')
    if(!ctx)return
    drawRock(ctx,width,height,angle.current,quick)
    if(first||!quick){over.width=width;over.height=height;first=false}
    drawTrail(over,angle.current,value.current)
   })
  }
  paint.current=draw
  const ro=new ResizeObserver(()=>draw());ro.observe(base);draw()
  return ()=>{live=false;cancelAnimationFrame(frame);ro.disconnect()}
 },[])
 useEffect(()=>{if(line.current)drawTrail(line.current,angle.current,f)},[f])
 const rotate=(v:number,fast=false)=>{angle.current=bearing(v);paint.current(fast)}
 function stop(){if(drag.current){drag.current=null;paint.current(false)}}
 const title=sales?tr('Chiffre d’affaires'):p.mode==='sport'?tr(p.sport):p.mode==='business'?p.project:'Sport + '+(p.project||'Business')
 return <section className={'reliefCard'+(dialog?' largeRelief':'')} aria-label={tr("Ma montagne 3D")}>
 <div className="reliefTitle"><div className="row"><span className="eyebrow"><Mountain size={15}/> {tr("Objectif 3D")}</span><small>{tr("Jour")} {a.elapsed} / {p.horizon}</small></div>
 <h4>{title}</h4>
 {p.mode!=='sport'&&<div className="reliefSwitch">{[tr('Parcours'),tr('Revenus')].map((k,i)=><button type="button" aria-pressed={sales===!!i} key={k} onClick={()=>select(!!i)}>{tr(k)}</button>)}</div>}</div>
 <div className="reliefCanvas" onPointerDown={e=>{if(e.isPrimary){drag.current={start:e.clientX,angle:angle.current};e.currentTarget.setPointerCapture(e.pointerId)}}} onPointerMove={e=>{if(e.isPrimary&&drag.current)rotate(drag.current.angle+(e.clientX-drag.current.start)*1.5/e.currentTarget.clientWidth,true)}} onPointerCancel={stop} onPointerUp={stop} onLostPointerCapture={stop}>
 <canvas ref={rock} aria-hidden="true"/><canvas ref={line} role="img" aria-label={title+' · '+percent(f)+tr(' de l’objectif')}/>
 </div>
 <div className="reliefControls"><button aria-label={tr("Tourner vers la gauche")} onClick={()=>rotate(angle.current-.23)}><ChevronLeft size={17}/></button><button onClick={()=>rotate(.13)}><RotateCcw size={14}/> {tr("Recentrer")}</button><button aria-label={tr("Tourner vers la droite")} onClick={()=>rotate(angle.current+.23)}><ChevronRight size={17}/></button></div>
 <div className="reliefNumbers" aria-live="polite">
 <div className="row"><b>{sales?money(income)+' / '+money(p.target):a.summits+' / '+a.target+tr(' journées terminées')}</b><strong>{percent(f)}</strong></div>
 <div className="summitTrack" role="progressbar" aria-label={title} aria-valuenow={routeMetrics(f).percent} aria-valuemin={0} aria-valuemax={100}><div style={{width:100*f+'%'}}/></div>
 <p>{!next?tr('Sommet atteint. Bravo, ')+p.name+' !':sales?tr('Prochain palier à ')+money(p.target*next)+tr('. Encore ')+money(Math.max(0,p.target-income))+tr(' pour atteindre ton objectif.'):tr('Prochain palier à ')+percent(next)+tr('. Les journées partielles comptent au prorata des missions validées.')}</p>
 <small>{sales?tr('Total des ventes marquées encaissées'):'Cycle '+a.number+' · '+nice(a.first,{day:'numeric',month:'short'})+tr(' au ')+nice(a.last,{day:'numeric',month:'short'})}</small>
 {!dialog&&<button className="link" onClick={()=>open('mountain')}><LocateFixed size={16}/> {tr("Agrandir la montagne")}</button>}
 </div></section>
}
