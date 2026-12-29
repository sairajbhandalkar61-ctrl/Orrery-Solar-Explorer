// A stylized approach. Radii are Schwarzschild units, not a trajectory or a ray-traced observation.
const tau=2*Math.PI
const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export function approach(canvas){
 const ctx=canvas.getContext('2d',{alpha:false})
 let w,h,res,disc,halo,edge,depth,turn=0,pitch=0,grab,drag=0
 let seed=148
 const rnd=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
 const dust=Array.from({length:1400},()=>[rnd()*tau,.09+rnd()*1.5,rnd(),rnd()**4])
 function layer(size,paint){
  const c=document.createElement('canvas');c.width=c.height=size
  const pen=c.getContext('2d')
  pen.translate(size/2,size/2);pen.scale(size/2,size/2);paint(pen)
  return c
 }
 function gradient(c,colors){
  const g=c.createRadialGradient(0,0,0,0,0,1)
  for(const [s,k] of colors)g.addColorStop(s,k)
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
 }
 function bake(){
  halo=layer(800,c=>gradient(c,[[0,'#00000000'],[.29,'#ff6710dd'],[.34,'#fe541f9e'],[.41,'#fb490046'],[.53,'#e937001a'],[.7,'#c337000a'],[1,'#88240000']]))
  edge=layer(720,c=>gradient(c,[[0,'#050403'],[.76,'#080503'],[.798,'#1a0a05'],[.805,'#ba3907'],[.81,'#fff7de'],[.813,'#ffc392'],[.82,'#ff691acc'],[.86,'#ff580146'],[.93,'#ff390014'],[1,'#ec290000']]))
  // Bake radial structure once. Three bands of gas orbit at different angular rates.
  disc=Array.from({length:3},(_,i)=>layer(i===0?1360:884,c=>{
   if(!i)gradient(c,[[0,'#ff520000'],[.28,'#ff520003'],[.42,'#ff37001a'],[.49,'#ff55004d'],[.55,'#ff742291'],[.585,'#ffae67cc'],[.603,'#ffe3baff'],[.62,'#ffb87bd9'],[.658,'#ff6f28a3'],[.73,'#f544124c'],[.84,'#db360015'],[1,'#ff490000']])
   for(let k=0;k<(i?920:530);k++){
    const d=(rnd()+rnd()+rnd()-1.5)*.18
    const r=.604+d,phase=tau*rnd(),arc=.018+rnd()**2*1.08
    c.globalAlpha=(.07+rnd()*.48)*Math.exp(-Math.abs(d)*13)
    c.strokeStyle=i===0&&k%3===0?'#6e1e0c':d>.04?'#ff773c':k%2?'#ffe0b2':'#ffa557'
    c.lineWidth=.0005+rnd()**3*.004
    c.beginPath();c.arc(0,0,r,phase,phase+arc);c.stroke()
   }
  }))
 }
 function fit(){
  w=canvas.clientWidth;h=canvas.clientHeight
  if(!w||!h)return false
  res=Math.min(devicePixelRatio||1,2,Math.sqrt((window.lowPower?950000:2400000)/(w*h)))
  canvas.width=Math.round(w*res);canvas.height=Math.round(h*res)
  return true
 }
 function draw(t,p,px,py,still){
  if((w!==canvas.clientWidth||h!==canvas.clientHeight)&&!fit())return
  const c=ctx,small=w<736&&h>w
  const cross=ramp(p,.05,.9),inward=ramp(p,.1,.86)
  const x=w*.5+px*18*(1-inward),y=h*(small?.462:.521)+py*13-h*(small?-.064:.021)*cross
  const base=Math.min(w*(small?.163:.115),h*(small?.126:.17))
  const r=base*(1+.35*cross+(Math.hypot(w,h)/base*.62)*Math.pow(inward,5))
  c.setTransform(res,0,0,res,0,0)
  // Once the shadow covers every corner, skip the enlarged off-screen layers.
  if(r>Math.hypot(Math.max(x,w-x),Math.max(y,h-y))*1.06){
   c.fillStyle='#070504';c.fillRect(0,0,w,h);return
  }
  c.fillStyle='#100e0c';c.fillRect(0,0,w,h)
  c.save();c.translate(x,y)
  c.fillStyle='#ffe6cf'
  depth=still?0:t*.003
  for(let i=0;i<dust.length;i++){
   const [a,z,b,l]=dust[i],dist=.08+(z+1.7-(depth+cross*.24)%1.7)%1.7
   const radi=(.06+b*.7)*Math.min(w*1.4,h)/dist
   if(radi<r||radi>Math.hypot(w,h))continue
   const s=.4+1.27*l
   c.globalAlpha=(.06+l*.41)*clamp((1.776-dist)*4)
   const theta=a+turn*.038+t*.00085/(.1+dist)
   const u=radi*Math.cos(theta),v=radi*Math.sin(theta)
   if(cross>.05&&cross<.95&&l>.23){
    const m=(cross-cross*cross)*.14
    c.strokeStyle='#ffb77c';c.lineWidth=s*.65
    c.beginPath();c.moveTo(u,v);c.lineTo(u*(1+m),v*(1+m));c.stroke()
   }else c.fillRect(u,v,s,s)
  }
  c.globalAlpha=1
  if(!disc)bake()
  const paint=(tex,r)=>c.drawImage(tex,-r,-r,r*2,r*2)
  c.globalCompositeOperation='lighter'
  paint(halo,r*3.12)
  c.save()
  c.rotate(-.126+.026*Math.sin(t*.22)+py*.12+cross*.4+turn*.028)
  c.scale(1,Math.max(.06,Math.sin(.218+.018*Math.sin(t*.31)+pitch+py*.08+cross*.18)))
  for(let i=0;i<3;i++){
   c.save();c.rotate(t*(.064+i*.137)+turn*(1+i*.23));c.globalAlpha=i?.64:1
   paint(disc[i],r*3.27);c.restore()
  }
  c.restore()
  c.globalCompositeOperation='source-over';paint(edge,r/.81)
  c.restore()
 }
 canvas.onpointerdown=e=>{
  if(grab)return
  grab={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==grab?.id)return
  turn+=(e.clientX-grab.x)*.007;pitch=Math.min(.88,Math.max(-.14,pitch+(e.clientY-grab.y)*.003))
  grab.x=e.clientX;grab.y=e.clientY;drag++
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(grab?.id===e.pointerId)grab=null}
 return {draw,get revision(){return drag},release(){canvas.width=canvas.height=1;w=h=0;disc=edge=halo=null;grab=null}}
}
