import {panorama} from './radiance.js'
// The opening and the instrument share the same Schwarzschild light paths.
// Scrolling moves an illustrative camera. It doesn't integrate a falling observer.
import {model} from './horizon.js?v=16'

const tau=2*Math.PI
const clamp=x=>Math.max(0,Math.min(1,x))
function ramp(x,a,b){
 const u=clamp((x-a)/(b-a))
 return u*u*(3-2*u)
}

export function approach(canvas){
 const ctx=canvas.getContext('2d',{alpha:false})
 const layer=document.createElement('div')
 layer.className='eventLens'
 layer.setAttribute('aria-hidden','true')
 canvas.after(layer)
 const sparks=document.createElement('canvas')
 sparks.className='eventDust';sparks.setAttribute('aria-hidden','true')
 canvas.after(sparks)
 const particles=sparks.getContext('2d')
 let seed=137,paths=[],last=-1
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function field(time,travel,still){
  const count=window.lowPower?55:185
  if(!paths.length){
   paths=Array.from({length:count},()=>[random()*tau,.08+.63*random(),random(),random()**2])
  }
  if(still||Math.abs(time-last)<.032&&travel===0)return
  last=time
  particles.clearRect(0,0,w,h)
  const size=Math.max(w,h)
  for(const [a,r,o,l] of paths){
   const z=(o+time*.026+travel*.45)%1,dist=r*size/(1.65-1.48*z)
   const phi=a+turn*.08+.012*time/(r+.1)
   const x=Math.cos(phi)*dist,y=Math.sin(phi)*dist
   const x0=w*.5+x,y0=h*.495+y
   if(x0<0||x0>w||y0<0||y0>h)continue
   const flight=(1-travel)*travel*.21+.004*l
   particles.globalAlpha=(.14+.57*l)*Math.sin(Math.PI*z)
   particles.strokeStyle=l>.63?'#ffcf9d':'#d4e6ff'
   particles.lineWidth=.72+l*.8
   particles.beginPath();particles.moveTo(x0,y0)
   particles.lineTo(x0+x*flight-y*.001,y0+y*flight+x*.001)
   particles.stroke()
  }
 }
 const optics={target:layer,cinema:true,intro:true,lens:true,running:true,flow:.46}
 let lens,w,h,turn=0,pitch=0,grab,drag=0
 function sky(){
  w=canvas.clientWidth;h=canvas.clientHeight
  const d=Math.min(devicePixelRatio||1,2,Math.sqrt(2900000/(w*h)))
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  ctx.setTransform(d,0,0,d,0,0)
  sparks.width=w;sparks.height=h;last=-1
  ctx.fillStyle='#030304';ctx.fillRect(0,0,w,h)
  const span=Math.max(w,h*1.55)
  ctx.save();ctx.globalAlpha=.33;ctx.globalCompositeOperation='lighter'
  ctx.translate(w/2,h*.48);ctx.rotate(-.29)
  ctx.drawImage(panorama(),-span*.66,-span*.33,span*1.32,span*.66)
  ctx.restore()
  let seed=148
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)

  for(let k=0;k<Math.min(w*h*.002,3600);k++){
   const x=w*rnd(),y=h*rnd(),heat=rnd(),a=rnd()**6,r=.23+.68*a
   const hue=heat>.62?'205,222,255':heat>.27?'255,248,232':'255,192,143'
   if(a>.88){
    const g=ctx.createRadialGradient(x,y,0,x,y,5*r)
    g.addColorStop(0,'rgba('+hue+',.20)');g.addColorStop(1,'rgba('+hue+',0)')
    ctx.fillStyle=g;ctx.fillRect(x-5*r,y-5*r,10*r,10*r)
   }
   ctx.fillStyle='rgba('+hue+','+(.15+.62*a)+')'
   ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
  }
  const shade=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,.5*span)
  shade.addColorStop(0,'#2c130615');shade.addColorStop(.48,'#04040821');shade.addColorStop(1,'#000000c9')
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
 }
 function draw(time,p,px,py,still){
  if(!canvas.clientWidth||!canvas.clientHeight)return
  if(w!==canvas.clientWidth||h!==canvas.clientHeight)sky()
  const phone=w<=735&&h>w,travel=ramp(p,.03,.89)
  // Leave room for the live text at narrow widths and larger font settings.
  let scale=Math.min(w*(phone?.079:.046),h*(phone?.042:.052))
  let y=phone?.473:.495
  if(phone){
   const title=document.getElementById('secondTitle'),copy=document.querySelector('#prologue .invitation')
   const top=title.offsetTop+title.offsetHeight,bottom=copy.offsetTop
   if(bottom>top){
    scale=Math.max(5,Math.min(scale,(bottom-top-23)/12))
    y=(top*.48+bottom*.52)/h
   }
  }
  // Reuse the full resolution light map while scrolling. Reproject only for
  // inclination changes, never for small pointer parallax or roll.
  const magnify=Math.min(9,1+.56*travel+.54*Math.hypot(w,h)/scale*travel**6)
  const alpha=1-ramp(p,.63,.85)
  layer.style.opacity=alpha
  canvas.style.opacity=1-ramp(p,.43,.85)
  sparks.style.opacity=canvas.style.opacity
  if(alpha<=0)return
  field(time,travel,still)
  const move=still?0:1-travel
  const shiftX=px*22*move,shiftY=py*16*move
  canvas.style.transform='scale('+(1.06+travel*.48)+') translate('+(-.45*shiftX)+'px,'+(-.45*shiftY)+'px)'
  layer.style.transformOrigin='50% '+(100*y)+'%'
  layer.style.transform='translate('+shiftX+'px,'+(shiftY+h*(.5-y)*travel)+'px) rotate('+(travel*12+turn*2.3+py*2*move)+'deg) scale('+magnify+')'
  optics.introRadius=scale
  optics.introY=y
  lens??=model(optics)
  lens(time*1000,1,turn,pitch-.035,1,phone)
 }
 canvas.onpointerdown=e=>{
  if(grab)return
  grab={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==grab?.id)return
  turn+=(e.clientX-grab.x)*.009
  pitch=Math.min(.97,Math.max(-.094,pitch+(e.clientY-grab.y)*.003))
  grab.x=e.clientX;grab.y=e.clientY;drag++
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(grab?.id===e.pointerId)grab=null}
 return {draw,get revision(){return drag},release(){
  lens?.dispose();lens=null;sparks.width=sparks.height=canvas.width=canvas.height=1;w=h=0;grab=null
 }}
}
