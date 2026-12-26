// Orthographic 3-D relief. Height, surface light and occlusion are calculated
// once, then resampled along view rays. No map tiles, GPU or third-party API.
const N=584, span=3.08, scale=N/span, half=N/2, step=1/scale
const mix=(a,b,t)=>a+(b-a)*t, sat=x=>Math.min(1,Math.max(0,x)), smooth=x=>(x=sat(x),x*x*(3-2*x))
const hash=(x,y)=>{let v=Math.imul(x,73856093)^Math.imul(y,19349663);v=Math.imul(v^(v>>>15),0xa51af23d);return ((v^(v>>>13))&65535)/65535}
function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j)
 return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
}
const spine=z=>.112*Math.sin(z*5.2)+.052*Math.sin(13*z+.1)+.022*Math.cos(z*22)
function height(x,z){
 const edge=x-spine(z),dz=z-.38
 let h=.775-Math.sqrt(edge*edge*.95+dz*dz*.36)+.04*Math.cos(13*x-6*z)
 h=Math.max(h,.045-.17*Math.abs(z)+.07*Math.cos(18*x+1.1*z),
  .37-1.42*Math.abs(x+.64+.06*Math.sin(z*8))-.35*Math.abs(z-.34),
  .47-1.31*Math.abs(x-.57+.05*Math.sin(z*9))-.55*Math.abs(z-.33))
 let a=x*4.5+.31*noise(4*x,3*z),b=z*3.1+.24*noise(z,x),f=.10,w=1,ridge=0
 for(let k=0;k<6;k++){
  const r=(1-Math.abs(2*noise(a+13.97,b+2.6)-1))**2
  ridge+=(r-.47)*f*(.51+.49*w);w=sat(2*r);f*=.53
  const t=a;a=a*1.76-b*1.04;b=1.04*t+1.76*b
 }
 return h+ridge*(.54+.92*smooth(Math.abs(edge)*10))
}
let terrain
export function surface(){
 if(terrain)return terrain
 const heights=new Float32Array(N*N),rgb=new Uint8ClampedArray(N*N*3)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)heights[j*N+i]=height((i-half)*step,(j-half)*step)
 for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
  const p=j*N+i,h=heights[p]
  const x=(heights[p-1]-heights[p+1])*scale*.5,z=(heights[p-N]-heights[p+N])*scale*.5
  const y=1/Math.sqrt(x*x+z*z+1)
  let vis=1
  for(let k=2;k<90&&i>k&&j+k<N;k=Math.ceil(k*1.54)){
   const above=(heights[p-k+N*Math.floor(k*.55)]-h)*scale/k
   vis=Math.min(vis,1-smooth((above-.42)*1.6))
  }
  const warm=(.19+.81*vis)*Math.max(0,(-x*.81+z*.44+.38)*y)**2
  const g=(7+20*y+Math.max(0,x*y-.19)*37+Math.max(0,-z*y)*11)*(1+sat((h-.19)*2.1)*smooth((y-.48)*2.8))
  rgb[3*p]=g*.84+218*warm;rgb[3*p+1]=g*.97+113*warm;rgb[3*p+2]=g*1.11+45*warm
 }
 return terrain={heights,rgb}
}
export const bearing=a=>Math.min(.62,Math.max(-.62,a))
export function projectRoute(angle){
 const cos=Math.cos(angle),sin=Math.sin(angle)
 // Normalized coordinates on the same physical ridge used by drawRock.
 const points=[]
 for(let i=0;i<=120;i++){
  const k=i/120,z=-.64+1.027*k,x=spine(z)+.105*Math.sin(k*17.4-.7)*Math.sin(Math.PI*k)-.125*(1-k)
  const h=height(x,z)
  points.push([.5+.635*(x*cos+z*sin),.687-.586*(h*.802+(-x*sin+z*cos)*.598)])
 }
 return points.map((p,j)=>p.map((v,axis)=>{
   if(!j||j===120)return v
   let sum=0;for(let i=-5;i<=5;i++)sum+=points[Math.max(0,Math.min(120,j+i))][axis]*(6-Math.abs(i))
   return sum/36
 }))
}
export function drawRock(c,w,h,angle,quick=false){
 const {heights:ht,rgb}=surface(),cos=Math.cos(angle),sin=Math.sin(angle)
 const im=c.createImageData(w,h),out=im.data
 const ground=.687*h,sy=.586*h,iterations=quick?515:1100,inc=2.38/iterations
 for(let i=0;i<w;i++){
  let last=h,prev=h+1,pr=5,pg=8,pb=9
  const sx=(i/w-.5)/.635
  let x=(sx*cos+1.18*sin)*scale+half,z=(sx*sin-1.18*cos)*scale+half
  const dx=-sin*inc*scale,dz=cos*inc*scale
  for(let j=0;j<iterations;j++,x+=dx,z+=dz){
   const u=x|0,v=z|0,idx=u+v*N
   if(u<1||v<1||u>=N-2||v>=N-2)continue
   const fx=x-u,fz=z-v,a=(1-fx)*(1-fz),b=fx*(1-fz),d=(1-fx)*fz,e=fx*fz
   const alt=ht[idx]*a+ht[idx+1]*b+ht[idx+N]*d+ht[idx+N+1]*e
   const y=ground-sy*(alt*.802+(-1.18+j*inc)*.598)
   if(y>last+8){prev=y;continue}
   const l=idx*3,k=l+N*3
   const contour=1-smooth((Math.abs(alt*25-Math.round(alt*25))-.009)*18)
   const r=rgb[l]*a+rgb[l+3]*b+rgb[k]*d+rgb[k+3]*e+23*contour
   const g=rgb[l+1]*a+rgb[l+4]*b+rgb[k+1]*d+rgb[k+4]*e+17*contour
   const bl=rgb[l+2]*a+rgb[l+5]*b+rgb[k+2]*d+rgb[k+5]*e+12*contour
   while(y<last-.5&&last>0){
    const row=--last,p=(row*w+i)*4,t=sat((row+.5-y)/Math.max(.0001,prev-y))
    const grain=(hash(i,row)-.5)*7
    out[p]=mix(r,pr,t)+grain;out[p+1]=mix(g,pg,t)+grain;out[p+2]=mix(bl,pb,t)+grain;out[p+3]=255
   }
   prev=y;pr=r;pg=g;pb=bl
  }
  for(let row=0;row<last;row++){
   const p=(row*w+i)*4,v=(i/w-.28+angle*.16)*1.9,u=(row/h-.26)*4
   const n=Math.exp(-v*v-u*u),g=9+(hash(i,row)-.5)*5
   out[p]=g+118*n;out[p+1]=g+48*n;out[p+2]=g+15*n+4;out[p+3]=255
  }
 }
 c.putImageData(im,0,0)
}
export function markerAt(points,fraction){
 const r=sat(fraction)*(points.length-1),k=Math.floor(r),a=points[k],b=points[k+1]||a
 return [mix(a[0],b[0],r-k),mix(a[1],b[1],r-k)]
}
export function routeMetrics(progress){
 const v=sat(progress)
 return {percent:v>=1?100:v===0?0:Math.min(99.9,Math.max(.1,Math.round(v*1000)/10)),
         next:[.25,.5,.75,1].find(m=>m>v+1e-10)??null}
}
