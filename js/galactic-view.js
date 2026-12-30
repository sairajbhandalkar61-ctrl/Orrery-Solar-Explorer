import {projection,makeDisk} from './stellar-disk.js?v=17'
import {sprite} from './planet-art.js?v=16'
import {locationOnOrbit} from './exoplanets.js'
const TAU=2*Math.PI
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
const ice='#8ff5ff',amber='#ffcf82'
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
const CENTRE=26000,DISK=50000
export function galacticView(stage,onPick){
 const canvas=stage.querySelector('#mwCanvas'),ctx=canvas.getContext('2d')
 const layer=stage.querySelector('#mwDisk'),scaleBar=stage.querySelector('#mwScale')
 const tip=stage.querySelector('#mwTip')
 let w,h,dpr,cx,cy,R,disk,background,dirty=true,diskDirty=true,animation,dead=false,previous=0
 let mode,systems=[],star,planet,bodies,days=0,speed=1,hit=[],labels=[],yaw,tilt,zoom,hover
 const auto=!matchMedia('(prefers-reduced-motion: reduce)').matches
 let playing=auto,playChoice=null,cinema=false,deck=false,elapsed=0,intro=0,pose=null
 const pointers=new Map()
 let drag=null,pinch=0,autoDetail=1,historyStart=0,samples=0
 const invalidate=(geometry=false)=>{dirty=true;diskDirty||=geometry;if(!animation&&!dead)animation=requestAnimationFrame(frame)}
 function resize(){
  w=stage.clientWidth;h=stage.clientHeight;cx=w/2;cy=h/2
  dpr=Math.min(window.devicePixelRatio||1,2.4,2250/Math.max(w,h,1))
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  ctx.setTransform(dpr,0,0,dpr,0,0)
  if(!background){
   background=document.createElement('canvas')
   background.id='mwSky'
   layer.before(background)
  }
  background.width=canvas.width;background.height=canvas.height
  const b=background.getContext('2d')
  b.fillStyle='black';b.fillRect(0,0,background.width,background.height)
  let seed=91478
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  b.scale(dpr,dpr)
  for(let i=0;i<w*h/215;i++){
   const x=rand()*w,y=rand()*h,t=rand()**7,r=.36+t*.64
   b.fillStyle=rand()>.3?'#cee0ff':'#fff1db';b.globalAlpha=.12+rand()*.4+t*.4
   b.beginPath();b.arc(x,y,r,0,TAU);b.fill()
   if(t>.96){
    b.fillStyle='#abcfff19';b.beginPath();b.arc(x,y,2.6,0,TAU);b.fill()
   }
  }
  invalidate(true)
 }
 const observer=new ResizeObserver(resize)
 observer.observe(stage);resize()
 function reset(){
  yaw=mode==='disk'?-.83:mode==='near'?.18:.32
  tilt=mode==='disk'?1.04:mode==='near'?.56:.62
  zoom=1;intro=cinema&&playing&&!deck?1:0;pose=null;previous=0
  invalidate(true)
 }
 function scene(kind,list,host,focus){
  mode=kind;systems=list;star=host;planet=focus
  hideTip()
  layer.hidden=kind!=='disk'
  if(kind==='disk'&&!disk){
   disk=makeDisk(layer,()=>invalidate(true))
  }
  playing=playChoice??auto
  if(kind==='system'){
   const count=host.worlds.length
   days=0
   bodies=[{art:sprite(star,true)},...host.worlds.map((p,i)=>({
    world:p,art:sprite(p),angle:(.47+i*2.4)%TAU,
    a:count===1?.68:.28+.63*i/(count-1)
   }))]
  }
  reset()
 }
 function dot(x,y,r,color,stroke=false){
  ctx.beginPath();ctx.arc(x,y,r,0,TAU)
  if(stroke){ctx.strokeStyle=color;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
 }
 function glow(x,y,r,c){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,c+'ba');g.addColorStop(.27,c+'51');g.addColorStop(1,c+'00')
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function line(x,y,a,b,c){
  ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
 }
 function ring(project,r,color,dx=0,ratio=1){
  ctx.beginPath()
  for(let i=0;i<=176;i++){
   const u=i*TAU/176,[x,y]=project(r*Math.cos(u)+dx,r*ratio*Math.sin(u))
   ctx.lineTo(cx+x,cy+y)
  }
  ctx.strokeStyle=color;ctx.stroke()
 }
 function tag(x,y,name,color,r,value,priority=false){
  ctx.font=(w<550?'11':'12')+'px Mono, monospace'
  const width=Math.ceil(ctx.measureText(name).width)+14,height=w<550?21:24
  const gap=r+10
  const edgeY=h<330?37:54
  for(const [dir,side] of [[1,-1],[-1,-1],[1,1],[-1,1],[0,-1],[0,1],[1,0],[-1,0]]){
   const a=Math.round(x+(dir===1?gap:dir===-1?-gap-width:-width/2))
   const b=Math.round(y+(side===1?gap:side===-1?-gap-height:-height/2))
   if(a<4||a+width>w-4||b<edgeY||b+height>h-edgeY)continue
   if(labels.some(([l,t,ww,hh])=>a+width+4>l&&a<l+ww+4&&b+height+3>t&&b<t+hh+3))continue
   const lx=clamp(x,a,a+width),ly=clamp(y,b,b+height),angle=Math.atan2(ly-y,lx-x)
   line(x+Math.cos(angle)*r,y+Math.sin(angle)*r,lx,ly,color+'a3')
   ctx.beginPath();ctx.roundRect(a+.5,b+.5,width,height,4)
   ctx.fillStyle=priority?'#0b1c22f0':'#050c11dd';ctx.fill()
   ctx.strokeStyle=color+(priority?'8c':'45');ctx.stroke()
   ctx.fillStyle=color;ctx.textBaseline='middle';ctx.fillText(name,a+7,b+height/2+1)
   labels.push([a,b,width,height])
   if(value)hit.push({box:[a,b,width,height],value})
   return true
  }
 }
 function map(proj){
  const near=mode==='near',origin=near?0:CENTRE
  const ly=near?54:DISK
  const s=R/ly
  const [sx,sy]=proj.project(-origin*s,0)
  const x0=cx+sx,y0=cy+sy
  if(!near&&diskDirty){disk.draw(proj,R,w,h,dpr*(playing&&!hover&&!window.maxDetail?autoDetail:1),elapsed,cinema&&deck);diskDirty=false}
  if(cinema)return
  if(near){
   for(const rad of [5,10,25,50,100,250,500,1000,2500,5000]){
    if(rad*s<28||rad*s>w*1.4)continue
    ring(proj.project,rad*s,'#8bdae344')
    const [tx,ty]=proj.project(rad*s,0)
    ctx.font='10px Mono,monospace';ctx.fillStyle='#b6d5dbaf'
    ctx.fillText(rad+' ly',cx+tx+4,cy+ty+6)
   }
  }
  const dots=[],important=[]
  for(const sys of systems){
   if(!sys.pos)continue
   const [a,b,c]=sys.pos
   if(near&&sys.dist*s>R/zoom*1.17)continue
   const [dx,dy,dz]=proj.project((a-origin)*s,b*s,c*s),x=cx+dx,y=cy+dy
   if(x<0||x>w||y<0||y>h)continue
   const p={x,y,dz,value:sys}
   dots.push(p)
   if(near&&sys.dist*s>R/zoom*.18&&important.length<12)important.push(p)
  }
  const sparse=near&&dots.length<420||dots.length<34
  if(near&&dots.length<180)for(const p of dots){
   const [a,b]=p.value.pos,[dx,dy]=proj.project(a*s,b*s)
   line(p.x,p.y,cx+dx,cy+dy,'#7cecff36');dot(cx+dx,cy+dy,1.1,'#96dfed6a')
  }
  for(const p of dots){
   const {x,y,dz,value}=p
   const radius=sparse?clamp(2.7+dz/Math.max(w,h)*2,1.7,4.6):.9
   if(sparse){glow(x,y,radius*4,ice);dot(x,y,radius,value===hover?'white':ice)}
   else{ctx.fillStyle='#68ecff6e';ctx.fillRect(x,y,1.4,1.4)}
   hit.push(p)
  }
  if(!near){
   glow(cx,cy,R*.125,'#ffe6bf')
   dot(cx,cy,4,'#ffeacb',true)
   tag(cx,cy,'Galactic centre','#ffdcac',12)
  }
  glow(x0,y0,18,amber);dot(x0,y0,4,amber);dot(x0,y0,8,'#ffca76c2',true)
  hit.push({x:x0,y:y0,value:'solar'})
  tag(x0,y0,'Sun',amber,10,'solar',true)
  if(!near&&dots.length>=34){
   const p=dots.find(p=>Math.hypot(p.x-x0,p.y-y0)>18)||dots[0]
   tag(p.x,p.y,'Host stars',ice,22,'near',true)
  }
  let taken=0
  if(sparse)for(const p of (near&&dots.length>10?important:dots)){
   if(taken>=(w<510?3:6))break
   if(tag(p.x,p.y,p.value.name,ice,5,p.value))taken++
  }
  const text=near?fmt(54*1.17/zoom)+' ly radius  ·  '+fmt(dots.length)+' in view':fmt(Math.round(w/s/100)*100)+' ly span'
  if(scaleBar.textContent!==text)scaleBar.textContent=text
 }
 function orbit(proj){
  const n=star.worlds.length
  const objects=[]
  const systemSize=R
  const maxR=Math.max(1,...bodies.slice(1).map(b=>b.a*(1+(b.world.ecc||0))))
  const scale=systemSize/maxR
  const sunSize=Math.max(10,scale*(n>3?.105:.136))
  for(const b of bodies.slice(1)){
   const p=b.world,e=p.ecc>=0&&p.ecc<1?p.ecc:0
   const a=b.a*scale
   ctx.lineWidth=p===planet?1.35:1
   if(!(p.period>0))ctx.setLineDash([3,5])
   ring(proj.project,a,p===planet?'#75f0ffce':'#afc9d35a',-a*e,Math.sqrt(1-e*e))
   ctx.lineWidth=1;ctx.setLineDash([])
   const [u,v]=locationOnOrbit(p,days,b.angle)
   const [x,y,depth]=proj.project(u*a,v*a)
   const r=Math.max(5,scale*clamp(.033+.014*Math.log2(p.radius||1),.022,.084)*(n>3?.84:1.3))
   objects.push({x:cx+x,y:cy+y,depth,r,p,art:b.art})
  }
  objects.push({x:cx,y:cy,r:sunSize,depth:0,art:bodies[0].art})
  objects.sort((a,b)=>a.depth-b.depth)
  for(const {x,y,r,p,art} of objects){
   if(p===planet){
    glow(x,y,r*2.3,'#57d9ff');dot(x,y,r+5,ice,true)
   }
   art(ctx,x,y,r,p?Math.atan2(y-cy,x-cx):days*.03)
   labels.push([x-r-3,y-r-3,2*r+6,2*r+6])
   if(p)hit.push({x,y,value:p,r})
  }
  for(const {x,y,p,r} of objects.sort((a,b)=>(b.p===planet)-(a.p===planet))){
   if(!p)continue
   const name=w>560||star.worlds.length<3||p===planet?p.name:p.name.split(' ').pop()
   tag(x,y,name,p===planet?ice:'#e7f1f8',r+4,p,p===planet)
  }
  const text='Day '+fmt(Math.floor(days*10)/10)
  if(scaleBar.textContent!==text)scaleBar.textContent=text
 }
 function frame(time){
  animation=0
  if(dead||document.hidden||w<1||h<1||!mode)return
  const dt=previous?Math.min(.5,(time-previous)/1000):0
  const step=playing&&!pointers.size
  previous=time
  if(step&&mode==='disk'&&!hover&&!window.maxDetail){
   if(!historyStart||dt>=.5){historyStart=time;samples=0}
   if(time-historyStart>1200){
    const fps=1000*samples/(time-historyStart)
    autoDetail=clamp(autoDetail+(fps<28?-.14:fps>54?.05:0),.72,1)
    historyStart=time;samples=0
   }
   samples++
  }else historyStart=0
  if(step){
   if(mode==='system')days+=dt*speed
   else if(!hover){
    elapsed+=dt
    if(mode==='disk'){
     intro=Math.max(0,intro-dt/5.6)
     yaw+=dt*(cinema?.166:.084)
    }else yaw+=dt*.045
    diskDirty=true
   }
  }
  if(dirty||(step&&(mode==='system'||!hover))){
   dirty=false;hit=[];labels=[]
   ctx.clearRect(0,0,w,h)
   const swoop=intro*intro*(3-2*intro)
   const elevation=pose??(tilt+(cinema?.26*Math.sin(elapsed*.205)+.32*swoop:0))
   const proj=projection(yaw-swoop*.46,elevation,mode==='disk'?-.23:mode==='near'?-.1:-.17)
   R=Math.min(w*(mode==='disk'?.495:.46),h*(mode==='disk'?.53:.52))*zoom
   if(cinema)R=Math.min(w*.485,h*(deck?.317:.468))*zoom*(1+.12*swoop)
   if(mode==='system')orbit(proj)
   else map(proj)
  }
  if(step&&(!hover||mode==='system'))animation=requestAnimationFrame(frame)
 }
 function pick(x,y){
  let value=null,best=Infinity
  for(const p of hit){
   if(p.box){
    const [a,b,c,d]=p.box
    if(x>=a&&x<=a+c&&y>=b&&y<=b+d)return p.value
   }else{
    const dist=Math.hypot(p.x-x,p.y-y)
    if(dist<=Math.max(p.r||0,13)&&dist<best){value=p.value;best=dist}
   }
  }
  return value
 }
 function hideTip(){const resume=!!hover;tip.hidden=true;hover=null;canvas.style.cursor='grab';if(resume){previous=0;invalidate()}}
 function settle(){
  if(!cinema)return
  const f=intro*intro*(3-2*intro)
  yaw-=.46*f;zoom*=1+.12*f
  tilt=pose??(tilt+.26*Math.sin(elapsed*.205)+.32*f)
  pose=tilt;intro=0
 }
 function zoomBy(k){
  if(intro)settle()
  zoom=clamp(zoom*k,mode==='near'?.002:.42,mode==='near'?10:6)
  hideTip();invalidate(true)
 }
 function turn(dx,dy){
  settle();yaw+=dx*.007;tilt+=dy*.007;if(cinema)pose=tilt;invalidate(true)
 }
 function point(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 function span(){const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
 canvas.onpointerdown=e=>{
  hideTip();canvas.setPointerCapture(e.pointerId)
  const pos=point(e);pointers.set(e.pointerId,pos)
  drag=pointers.size===1?pos:null
  if(pointers.size===2)pinch=span()
 }
 canvas.onpointermove=e=>{
  const pos=point(e),[x,y]=pos,old=pointers.get(e.pointerId)
  if(!old){
   if(e.pointerType==='touch')return
   const t=pick(x,y)
   if(!t){hideTip();return}
   canvas.style.cursor='pointer';hover=t
   tip.textContent=t==='solar'?'Open Solar System':t==='near'?'Explore nearby stars':t.name+(t.dist?' · '+fmt(t.dist)+' ly':'')
   tip.hidden=false;tip.style.left=clamp(x+13,4,w-tip.offsetWidth-6)+'px';tip.style.top=Math.max(4,y-40)+'px'
   return
  }
  pointers.set(e.pointerId,pos)
  if(pointers.size===2){
   const d=span()
   if(d&&pinch)zoomBy(d/pinch)
   pinch=d
  }else{
   if(drag&&Math.hypot(x-drag[0],y-drag[1])>5)drag=null
   if(!drag)turn(x-old[0],y-old[1])
  }
 }
 canvas.onpointerleave=hideTip
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId))return
  if(drag&&e.type==='pointerup'){
   const value=pick(...point(e))
   if(value)onPick(value)
  }
  drag=null;invalidate()
 }
 canvas.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-clamp(e.deltaY,-130,130)*.002))}
 canvas.onkeydown=e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','=','-','0'].includes(e.key)){
   e.preventDefault()
   if(e.key==='0')reset()
   else if(e.key.length===1)zoomBy(e.key==='-'?.8:1.25)
   else turn(22*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),22*((e.key==='ArrowDown')-(e.key==='ArrowUp')))
  }
 }
 const visibility=()=>{previous=0;invalidate()}
 document.addEventListener('visibilitychange',visibility)
 return {
  scene,zoomBy,
  reflect(value){deck=value;intro=0;invalidate(true)},
  reset(){elapsed=0;reset()},
  immersive(value){cinema=value;elapsed=0;hideTip();hit=[];reset()},
  face(edge){intro=0;zoom=1;pose=edge?0:Math.PI/2;tilt=pose;invalidate(true)},
  select(p){planet=p;hideTip();invalidate()},
  filter(list){systems=list;hideTip();invalidate()},
  speed(x){speed=x},
  get playing(){return playing},
  toggle(){playChoice=playing=!playing;previous=0;invalidate(true)},
  dispose(){dead=true;observer.disconnect();cancelAnimationFrame(animation);disk?.dispose();document.removeEventListener('visibilitychange',visibility)}
 }
}
