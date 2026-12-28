// Restricted gravitational encounter, dimensionless code units. Runs off the UI thread.
export function integrate(mode,substeps=6){
 const fly=mode==='flyby',retro=mode==='retro',M=1.72,eps=.048,count=24000,S=3*count
 const pos=new Float64Array(S),vel=new Float64Array(S)
 let seed=1753
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 let x=3.35,y=-1.15,u=fly?-.91:-.58,v=fly?.91:.59
 const scaleA=-.72/M,scaleB=1/M,dt=.078/substeps,N=fly?105:196
 const q=(d)=>1/(Math.sqrt(d)*d)
 for(let i=0;i<count;i++){
  const j=i*3,B=i%2,k=B?scaleB:scaleA,m=B?.72:1
  let r=(.01+1.22*rand()**1.33)*(B?.875:1)
  let a=rand()*Math.PI*2
  if(rand()<.78&&r>.12){
   // Concentrate two trailing strands outside each bulge.
   a=(i%4<2?Math.PI:0)+(B?1.2:0)+3.82*Math.log(r+.092)+(rand()+rand()-1)*.36+.09*Math.cos(18*r)
  }
  let h=(r<.13?.095:.052)*(rand()+rand()+rand()-1.5),t=B?-.7:.22,rr=r*r
  let speed=r*Math.sqrt(m*q(rr+eps))*(retro&&B?-1:1)
  pos[j]=k*x+r*Math.cos(a);pos[j+1]=k*y+r*Math.sin(a)*Math.cos(t)-h*Math.sin(t);pos[j+2]=r*Math.sin(a)*Math.sin(t)+h*Math.cos(t)
  vel[j]=k*u-speed*Math.sin(a);vel[j+1]=k*v+speed*Math.cos(a)*Math.cos(t);vel[j+2]=speed*Math.cos(a)*Math.sin(t)
 }
 // Leapfrog with centered drift. The drag acts only on the two massive centers.
 const frames=[],centers=[]
 for(let s=0;s<=N*substeps;s++){
  if(s%substeps===0){
   let f=new Int16Array(S)
   for(let i=0;i<S;i++)f[i]=Math.round(Math.max(-31,Math.min(31,pos[i]))*1024)
   frames.push(f);centers.push([x*scaleA,y*scaleA,x*scaleB,y*scaleB])
  }
  if(s===N*substeps)break
  x+=dt*u*.5;y+=dt*v*.5
  let d=x*x+y*y,drag=fly?1:Math.exp(-dt*.0875/(d+.56)),g=M*q(d+.12)
  u=(u*drag-dt*g*x)*drag;v=(v*drag-dt*g*y)*drag
  const ax=x*scaleA,ay=y*scaleA,bx=x*scaleB,by=y*scaleB
  for(let i=0;i<S;i+=3){
   let px=pos[i]+vel[i]*dt*.5,py=pos[i+1]+vel[i+1]*dt*.5,pz=pos[i+2]+vel[i+2]*dt*.5
   let dx=ax-px,dy=ay-py,ex=bx-px,ey=by-py,z2=pz*pz+eps
   let fa=q(dx*dx+dy*dy+z2),fb=.72*q(ex*ex+ey*ey+z2)
   vel[i]+=dt*(dx*fa+ex*fb);vel[i+1]+=dt*(dy*fa+ey*fb);vel[i+2]-=dt*pz*(fa+fb)
   pos[i]=px+vel[i]*dt*.5;pos[i+1]=py+vel[i+1]*dt*.5;pos[i+2]=pz+vel[i+2]*dt*.5
  }
  x+=u*dt*.5;y+=v*dt*.5
 }
 return {frames,centers,mode,interval:dt*substeps}
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=({data})=>{
  const result=integrate(data)
  postMessage(result,result.frames.map(f=>f.buffer))
 }
}
