import {tables,TAU,framing} from './disk.js?v=16'
import {gpu} from './disk-gl.js?v=16'
import {cpu} from './disk-canvas.js?v=16'

// The azimuth and density are evaluated at the display time, independent
// of refresh rate. Switching flow speeds never jumps back to orbital zero.
export function model(settings){
 const holder=settings.target||document.querySelector('#craft')
 let canvas,engine,hardware,prev='',stamp,age=0,orbit=0,disposed=false,loss=false
 let tiltBefore,zoomBefore,movingUntil=0,drawn=-1,lastSpin,lastAlpha,reset=settings.reset,lastLabels
 const motion=new Float32Array(4)
 function create(accelerated){
  engine?.dispose()
  canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  if(accelerated){
   try{engine=gpu(canvas,tables())}catch{engine=null}
   if(!engine){create(false);return}
   canvas.onwebglcontextlost=e=>{e.preventDefault();loss=true}
  }else engine=cpu(canvas,tables())
  hardware=accelerated
  canvas.dataset.renderer=accelerated?'webgl2':'canvas'
  holder.replaceChildren(canvas)
  lastAlpha=null;prev='';loss=false
 }
 function render(time,alpha,spin,lat,zoom,mob,box){
  if(disposed)return
  if(!canvas||loss)create(!loss)
  if(lastAlpha!==alpha){canvas.style.opacity=alpha;lastAlpha=alpha}
  const dt=stamp==null||time-stamp>500?0:Math.max(0,(time-stamp)*.001)
  stamp=time
  if(settings.reset!==reset){reset=settings.reset;orbit=0;age=0;prev=''}
  if(settings.running){
   age+=dt*settings.flow
   if(settings.orbit)orbit=(orbit+dt*TAU/23)%TAU
  }
  const W=settings.target?.clientWidth||innerWidth,H=settings.target?.clientHeight||innerHeight
  // A full azimuth sweep climbs above the plane, then returns to grazing incidence.
  const sweep=(1-Math.cos(orbit))*.5
  const tilt=Math.min(1.56,Math.max(.014,Math.abs(.151+lat+sweep*1.17)))
  const roll=(settings.intro?.124:.095)+.16*Math.sin(orbit)
  const {cx,cy,rad}=settings.intro?{cx:W/2,cy:H*settings.introY,rad:settings.introRadius}:framing(W,H,box,settings.cinema,mob,zoom,settings.approach||0)
  const room=settings.cinema||!box?H*.86:box.height*.9
  const radius=settings.intro?rad:rad/Math.max(1,Math.sin(tilt)*rad*25/room/zoom/(1+1.9*(settings.approach||0)**2))
  if(Math.abs(tiltBefore-tilt)>.001||Math.abs(zoomBefore-rad)>.06)movingUntil=time+130
  tiltBefore=tilt;zoomBefore=rad
  const moving=movingUntil>time
  const low=window.lowPower,high=window.maxDetail
  // Crop off the empty half of a tall phone screen. Allocate in fixed
  // viewport units, so dragging, pinching and orbiting do not resize buffers.
  const left=settings.cinema||!box?0:Math.max(0,Math.floor(cx-box.width*.57))
  const right=settings.cinema?W:box?Math.min(W,Math.ceil(cx+box.width*.57)):Math.min(W,Math.round(2*cx+60))
  const top=settings.cinema||!box?0:Math.max(0,Math.floor(cy-box.height*.54))
  const bottom=settings.cinema||!box?H:Math.min(H,Math.ceil(cy+box.height*.54))
  const cw=Math.max(1,right-left),ch=Math.max(1,bottom-top)
  const budget=hardware?(low?800000:high?4800000:2520000):(low?380000:high?1500000:920000)
  const drag=moving&&!settings.intro?(hardware?.72:.42):1
  const dpr=Math.min(Math.max(high?1.5:hardware&&!moving&&!low?1.32:1,devicePixelRatio),low?1.25:high?3:2.5,
   Math.sqrt(budget*drag/(cw*ch)),4096/cw,4096/ch)
  const w=Math.max(2,Math.round(cw*dpr)),h=Math.max(2,Math.round(ch*dpr))
  const key=[w,h,cw,ch,left,top,cx,cy,Math.round(radius*dpr*8),Math.round(tilt*2200),Math.round(roll*2200),settings.lens].join(',')
  const fixed=prev===key
  if(fixed&&lastSpin===spin&&(!settings.running||!settings.flow)){
   if(lastLabels!==settings.labels){settings.onFrame?.(cx,cy,radius,tilt);lastLabels=settings.labels}
   return
  }
  if(fixed&&lastSpin===spin&&(low||!hardware)&&time-drawn<31)return
  if(!hardware&&moving&&time>drawn&&time-drawn<33&&lastAlpha===1&&settings.running&&drawn>=0&&prev)return
  if(!fixed){
   const params={w,h,x:(cx-left)*dpr,y:(cy-top)*dpr,pixel:radius*dpr,tilt,roll,bent:settings.lens}
   try{engine.prepare(params)}catch(error){
    if(!hardware)throw error
    create(false);render(time,alpha,spin,lat,zoom,mob,box);return
   }
   const css=canvas.style
   css.position='absolute';css.inset='auto';css.left=left+'px';css.top=top+'px';css.width=cw+'px';css.height=ch+'px'
   prev=key
  }
  const loop=age%7
  motion[0]=loop-3.5;motion[1]=(loop+3.5)%7-3.5
  motion[2]=.5+.5*Math.cos(loop*TAU/7);motion[3]=(spin-orbit)/TAU%1
  engine.draw(motion)
  lastSpin=spin;drawn=time;lastLabels=settings.labels
  settings.onFrame?.(cx,cy,radius,tilt)
 }
 render.dispose=()=>{
  disposed=true
  if(canvas)canvas.onwebglcontextlost=null
  engine?.dispose()
  canvas?.remove()
  canvas=engine=null
 }
 return render
}
