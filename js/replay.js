import {tracks} from './trajectories.js'
import {bodies} from './data.js'
import {planetPath,drawBody} from './render.js?v=13'
import {icon} from './icons.js'
const $=s=>document.getElementById(s)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2
const AU=149597870.7
const names={
 voyager:['Voyager 1','Jupiter and Saturn flybys'],w3d:['Cassini','Journey to Saturn'],juno:['Juno','Earth flyby to Jupiter'],perseverance:['Mars 2020','Perseverance and Ingenuity'],parker:['Parker Solar Probe','Venus gravity assists'],webb:['Webb Telescope','Journey toward Sun–Earth L2'],voyagerout:['Voyager 1 · Interstellar','Beyond the heliopause'],halley:['Halley’s Comet','1986 return'],bennu:['Bennu','Near-Earth asteroid'],ceres:['Ceres','Main asteroid belt'],pluto:['Pluto','Beyond Neptune']
}
const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
const date=d=>fmt.format(new Date(d*86400000+946728000000))
export function sample(k,t){
 const [start,step,vec]=tracks[k],f=clamp(t,0,1)*(vec.length-1),i=Math.min(vec.length-2,f|0),s=f-i
 const a=vec[i],b=vec[i+1],ans=[]
 for(let j=0;j<3;j++){
  let y=a[j],v=a[j+3]*step,q=3*(b[j]-y)-2*v-b[j+3]*step,r=2*(y-b[j])+v+b[j+3]*step
  ans[j]=y+s*(v+s*(q+s*r))
  ans[j+3]=(v+s*(2*q+s*3*r))/step
 }
 return ans
}
export function startReplay(key,show,exit){
 const root=$('replay'),canvas=$('trajectory'),ctx=canvas.getContext('2d',{desynchronized:true}),bar=$('along')
 let k=key,track,step,start,vs,t=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,rate=1,zoom=1,follow=false,yaw=.12,elevation=1.07,radius,meshId,drag,then=0,done=false
 let select=$('trackList')
 select.innerHTML=Object.entries(names).map(([s,v])=>'<option value="'+s+'">'+v[0]+'</option>').join('')
 function set(name){
  k=Object.hasOwn(tracks,name)?name:'voyager';select.value=k
  ;[start,step,vs]=tracks[k]
  meshId=bodies.findIndex(b=>b[7]===(k==='voyagerout'?'voyager':k))
  t=0;zoom=1;follow=false;yaw=.12;elevation=1.07
  $('rangeDates').textContent=date(start)+' – '+date(start+(vs.length-1)*step)
  $('trackTitle').textContent=names[k][1]
  $('trackModel').hidden=meshId<0; $('trackModel').title='Inspect '+(bodies[meshId]?.[0]||'object')
  let size=Math.max(...vs.map(([x,y,z])=>Math.hypot(x,y,z)))
  radius=size*1.08
  track=Array.from({length:Math.min(2800,vs.length*3)},(_,i)=>sample(k,i/(Math.min(2800,vs.length*3)-1)))
  history.replaceState(null,'','#/flight/'+k)
  sync()
 }
 function sync(){
  $('lockOn').classList.toggle('active',follow)
  $('lockOn').setAttribute('aria-pressed',String(follow))
  $('runPath').innerHTML=icon(playing?'pause':'play')
  $('runPath').setAttribute('aria-label',playing?'Pause replay':'Play replay')
  $('trackRate').textContent=rate+'×'
 }
 function stop(){
  done=true;root.hidden=true;exit()
 }
 select.onchange=()=>{if(t===1)playing=true;set(select.value)}
 $('leaveReplay').onclick=stop
 $('trackModel').onclick=()=>{stop();show(meshId)}
 $('runPath').onclick=()=>{if(t>=1)t=0;playing=!playing;sync()}
 $('trackRate').onclick=()=>{rate=rate===4?.25:rate*2;sync()}
 $('lockOn').onclick=()=>{follow=!follow;sync()}
 $('recenter').onclick=()=>{yaw=.12;elevation=1.07;zoom=1;follow=false;sync()}
 bar.oninput=()=>{playing=false;t=+bar.value/10000;sync()}
 const scale=f=>zoom=clamp(zoom*f,.2,60)
 $('nearer').onclick=()=>scale(1.4);$('farther').onclick=()=>scale(1/1.4)
 canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-clamp(e.deltaY,-200,200)*.002))}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,elevation]}
 canvas.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*.006;elevation=clamp(drag[3]+(e.clientY-drag[1])*.006,-1.57,1.57)}}
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null
 let lastPicture=''
 function frame(ts){
  if(done)return
  requestAnimationFrame(frame)
  let dt=Math.min(80,ts-then);then=ts
  if(playing){
   t=Math.min(1,t+dt*rate/42000)
   if(t===1){playing=false;sync()}
  }
  const picture=[k,t,zoom,yaw,elevation,follow,innerWidth,innerHeight,devicePixelRatio].join()
  if(!playing&&picture===lastPicture)return
  lastPicture=picture
  bar.value=Math.round(t*10000)
  let w=innerWidth,h=innerHeight,small=w<=700,dpr=Math.min(1.6,devicePixelRatio)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
   ctx.setTransform(dpr,0,0,dpr,0,0)
  }
  ctx.clearRect(0,0,w,h)
  const day=start+(vs.length-1)*step*t,s=sample(k,t),au=Math.hypot(...s.slice(0,3))
  let cx=w*.5,cy=small?h*.51:h*.49
  const factor=Math.min(w*.426,Math.max(110,(h-(small?335:220))*.5))*zoom/radius
  const ca=Math.cos(yaw),sa=Math.sin(yaw),ce=Math.cos(elevation),se=Math.sin(elevation)
  const project=([x,y,z])=>[cx+factor*(ca*x-sa*y),cy-factor*(se*(sa*x+ca*y)+ce*z)]
  if(follow){let [x,y]=project(s);cx+=cx-x;cy+=cy-y}
  const line=(v,j)=>{let [x,y]=project(v);if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y)}
  let labels=[]
  function label(str,x,y,c){
   ctx.font='14px Inter, sans-serif';ctx.textAlign='center'
   let ww=ctx.measureText(str).width
   if(x<ww*.5+5||x>w-ww*.5-5||y<(small?135:82)||y>h-(small?181:110)||labels.some(d=>Math.abs(x-d[0])<(ww+d[2])/2+6&&Math.abs(y-d[1])<20))return
   labels.push([x,y,ww])
   ctx.lineWidth=4;ctx.strokeStyle='#020812';ctx.strokeText(str,x,y);ctx.fillStyle=c;ctx.fillText(str,x,y)
  }
  let planets=[]
  for(let i=1;i<=8;i++){
   let o=planetPath(i,day)
   if(o.size*factor<(small?37:29)||o.size>radius*1.45&&zoom>=1)continue
   ctx.beginPath()
   for(let j=0;j<=190;j++)line(o.at(j*TAU/190),j)
   ctx.lineWidth=1;ctx.strokeStyle='#95a9cf51';ctx.stroke()
   planets.push([i,...project(o.current)])
  }
  const cutoff=Math.floor(t*(track.length-1))
  ctx.beginPath();track.forEach(line);ctx.strokeStyle='#7bf3f462';ctx.lineWidth=1.25;ctx.setLineDash([4,5]);ctx.stroke();ctx.setLineDash([])
  ctx.beginPath()
  for(let j=0;j<=cutoff;j++)line(track[j],j)
  line(s,1);ctx.lineWidth=2.2;ctx.strokeStyle='#6aeaf5';ctx.stroke()
  drawBody(ctx,0,cx,cy,clamp(.08*factor,7,18),0)
  let [x,y]=project(s)
  ctx.beginPath();ctx.arc(x,y,14,0,TAU);ctx.fillStyle='#5ef1ff46';ctx.fill()
  ctx.beginPath();ctx.arc(x,y,6,0,TAU);ctx.fillStyle='#e0ffff';ctx.fill();ctx.strokeStyle='#44d9f3';ctx.lineWidth=2;ctx.stroke()
  label(names[k][0],x,y-22,'#98f2ff')
  for(const [i,X,Y] of planets.reverse()){
   const r=clamp((small?4:6)+Math.log10(factor)*1.5,4,11)
   if(Math.hypot(x-X,y-Y)>r+4)drawBody(ctx,i,X,Y,r,day*.2)
   label(bodies[i][0],X,Y+24,'#dae5f5')
  }
  label('Sun',cx,cy+30,'#ffdba3')
  $('pathDate').textContent=date(day)
  $('pathRange').textContent=au.toFixed(3)+' AU'
  $('pathSpeed').textContent=(Math.hypot(...s.slice(3))*AU/86400).toFixed(1)+' km/s'
  let seconds=Math.round(au*AU/299792.458)
  $('pathTime').textContent=(seconds>=3600?Math.floor(seconds/3600)+'h ':'')+Math.floor(seconds/60)%60+'m '+seconds%60+'s'
 }
 root.hidden=false;set(k);requestAnimationFrame(frame)
}
