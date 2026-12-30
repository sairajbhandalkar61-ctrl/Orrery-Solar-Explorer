import {light,luminosity,projection,randomSequence,starScreen} from './starlight.js?v=16'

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
export function encounter(stage,redraw){
 const layer=document.createElement('div')
 layer.className='scStars'
 stage.prepend(layer)
 const screen=starScreen(layer,redraw)
 let stars
 function draw(c,w,h,o,data){
  layer.hidden=!data
  if(!data)return
  const {a,b,t,ct,sep}=sampleEncounter(data,o.phase)
  if(!stars||stars.origin.length!==a.length/3*4)stars=population(a.length/3)
  const proj=projection(o.yaw,-Math.PI/2-o.view*Math.PI/180,-.075)
  const [dx,dy]=proj.project(ct[2]-ct[0],ct[3]-ct[1])
  // Frame the cores throughout the pass and allow space for the tidal arms.
  // The two bodies have different masses so the barycentre is slightly offset.
  const tail=data.mode==='flyby'?1.1:2.8
  const q=Math.min(1,Math.max(0,(o.phase-.13)*3.9))
  const margin=2.92+tail*q*q*(3-2*q)
  const shift=-Math.min(24,w*.045)
  const distance=Math.min((w+2*shift)/(margin+Math.abs(dx)*1.15),h*.83/(margin+Math.abs(dy)*1.15))
  const unit=distance*o.zoom
  const size=Math.max(.68,Math.min(1.56,(unit/141)**.35))
  const gain=Math.max(.53,Math.min(1.56,Math.sqrt(unit/132)))
  screen.draw({a,b,t,unit:1/1024,colors:o.origin?stars.origin:stars.natural,proj,scale:unit,w,h,
   dpr:c.canvas.width/w,spread:size,amplitude:gain,offset:shift})
  c.save()
  c.globalCompositeOperation='lighter'
  for(let i=0;i<4;i+=2){
   const [x,y]=proj.project(ct[i],ct[i+1])
   const X=w*.5+shift+x*unit,Y=h*.5+y*unit
   const r=unit*(i?.59:.7),g=c.createRadialGradient(X,Y,0,X,Y,r)
   g.addColorStop(0,'#fffef4b3');g.addColorStop(.11,i?'#ffcd9052':'#dfebff4a')
   g.addColorStop(.36,i?'#ffb27514':'#a9c6ff15');g.addColorStop(1,'#00000000')
   c.fillStyle=g;c.fillRect(X-r,Y-r,2*r,2*r)
  }
  c.restore()
  return sep
 }
 draw.dispose=()=>{screen.dispose();layer.remove()}
 return draw
}
