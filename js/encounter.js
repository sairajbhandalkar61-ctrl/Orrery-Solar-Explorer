import {light,luminosity,projection,randomSequence,starScreen} from './starlight.js?v=17'

export function encounterEvents(centers){
 const distances=centers.map(([x,y,X,Y])=>Math.hypot(x-X,y-Y))
 const fraction=i=>i/(centers.length-1)
 const extrema=[]
 for(let i=1;i<distances.length-1;i++){
  const a=distances[i]-distances[i-1],b=distances[i+1]-distances[i]
  if(a*b<0)extrema.push(fraction(i))
 }
 const [first,apart,second]=extrema
 return {first,apart,second}
}
export function sampleEncounter({frames,centers},phase){
 const t=Math.max(0,Math.min(1,phase))*(frames.length-1)
 const i=Math.min(frames.length-2,Math.floor(t)),blend=t-i
 const ct=centers[i].map((a,k)=>a+blend*(centers[i+1][k]-a))
 return {a:frames[i],b:frames[i+1],t:blend,ct,sep:Math.hypot(ct[0]-ct[2],ct[1]-ct[3])}
}
export function phaseName({first,apart,second},phase){
 if(phase<first-.045)return 'Approach'
 if(phase<first+.036)return 'First pass'
 if(!apart)return 'Separation'
 if(phase<apart+.03)return 'Tidal tails'
 if(phase<second-.025)return 'Return'
 if(phase<second+.035)return 'Second pass'
 return phase<.71?'Infall':'Coalescence'
}
function population(count){
 const natural=new Float32Array(count*4),origin=new Float32Array(count*4)
 const rand=randomSequence(901)
 for(let i=0;i<count;i++){
  const [flux,size]=luminosity(rand,1)
  const warm=i%2
  const tint=(warm?.21:-.16)+(rand()-.5)*1.12
  light(natural,i,tint,flux,size)
  light(origin,i,warm?1:-1,flux,size)
 }
 return {natural,origin}
}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
function smooth(x){
 const t=clamp(x)
 return t*t*(3-2*t)
}
// Light is illustrative. Both positions, the tidal axis, and the trigger
// for each luminous passage come from the integrated orbit.
export function encounterLight(mode,phase,events,ct,sep){
 const fly=mode==='flyby'
 const first=events.first,second=events.second
 const shorn=smooth((phase-first+.078)/.167)
 const mixed=fly?0:smooth((phase-second+.068)/.22)
 const proximity=clamp((2.13-sep)/1.66)
 const flash=p=>p==null?0:Math.exp(-(((phase-p-.011)/.046)**2))
 const burst=clamp(.78*flash(first)+flash(second)+.27*mixed)
 const axis=Math.atan2(ct[3]-ct[1],ct[2]-ct[0])
 const bodies=[0,1].map(i=>{
  const spinRate=i?(mode==='retro'?-1:1)*1.13:1
  return {
   x:ct[i*2],y:ct[i*2+1],axis,second:!!i,tilt:i?-.7:.22,
   spin:(i?.39:-.44)+spinRate*phase*(fly?6.5:11.6),
   size:(i?1.06:1.24)*(1-shorn*(fly?.18:.33)-mixed*.20),
   opacity:(1-(fly?.42:.62)*shorn)*(1-mixed),
   strain:proximity*(1-mixed)*(.27-.1*shorn),
   burst
  }
 })
 return {bodies,clouds:.24+.42*proximity+.34*shorn,shorn,mixed}
}
export function encounter(stage,redraw){
 const layer=document.createElement('div')
 layer.className='scStars'
 stage.prepend(layer)
 const screen=starScreen(layer,redraw)
 let stars,events,previous
 function draw(c,w,h,o,data){
  layer.hidden=!data
  if(!data)return
  const {a,b,t,ct,sep}=sampleEncounter(data,o.phase)
  if(previous!==data.centers){previous=data.centers;events=encounterEvents(previous)}
  if(!stars||stars.origin.length!==a.length/3*4)stars=population(a.length/3)
  const {bodies,clouds,shorn,mixed}=encounterLight(data.mode,o.phase,events,ct,sep)
  // In portrait, place the pair diagonally along the long axis of the phone.
  const portrait=smooth((h/w-1.02)/.56)
  const proj=projection(o.yaw,-Math.PI/2-o.view*Math.PI/180,-.075-portrait*1.10)
  const [dx,dy]=proj.project(ct[2]-ct[0],ct[3]-ct[1])
  const fly=data.mode==='flyby'
  const margin=2.60+(fly?.6:1.94)*shorn+.68*mixed
  const available=o.deck?h*.61:h*.875
  const shift=o.preview?0:-Math.min(25,w*.035)
  const distance=Math.min((w+shift*2)/(margin+Math.abs(dx)*1.12),available/(margin+Math.abs(dy)*1.12))
  const unit=distance*o.zoom
  const size=clamp((unit/165)**.36,.52,1.58)
  const gain=clamp((unit/175)**.64,.31,1.7)*(o.origin?1:.49+.38*shorn)
  screen.draw({a,b,t,unit:1/1024,colors:o.origin?stars.origin:stars.natural,proj,scale:unit,w,h,
   dpr:o.scale??(c.canvas.width/w),spread:size,amplitude:gain,offset:shift,bodies,clouds,deck:o.deck,origin:o.origin,phase:o.phase})
  return sep
 }
 draw.dispose=()=>{screen.dispose();layer.remove()}
 return draw
}
