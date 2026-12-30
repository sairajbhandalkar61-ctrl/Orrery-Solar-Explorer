// Volumetric light for the atlas, the isolated model, and both encounters.
// Keep the integrated tracers on their own layer, including at edge-on angles.
import {spiralLight,cloudNoise} from './spiral-light.js?v=17'
import {panorama} from './radiance.js?v=16'
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const maps=new Map()
function surface(w,h=w){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d')
}
function mapFor(second,redraw){
 if(!maps.has(second)){
  const listeners=new Set()
  const map={listeners}
  maps.set(second,map)
  const size=globalThis.lowPower?720:second?960:1440
  function put(width,rgba){
   const c=surface(width)
   if(rgba instanceof Uint8ClampedArray)c.putImageData(new ImageData(rgba,width,width),0,0)
   else c.drawImage(rgba,0,0,width,width)
   map.levels=[c.canvas]
   for(let w=width>>1;w>=140;w>>=1){
    const small=surface(w)
    small.drawImage(map.levels.at(-1),0,0,w,w)
    map.levels.push(small.canvas)
   }
  }
  // Draw promptly even on devices without module workers.
  put(112,spiralLight(112,second))
  const fallback=()=>{
   put(512,spiralLight(512,second));finish()
  }
  function finish(){
   map.ready=true
   for(const fn of listeners)fn()
   listeners.clear()
  }
  // A small baked WebP avoids evaluating millions of noise samples on
  // startup. Only the local emission map is cached. All views are live.
  const asset=new Image()
  asset.decoding='async'
  asset.onload=()=>{put(size,asset);finish()}
  asset.onerror=()=>{
   try{
    const job=new Worker(new URL('./spiral-light.js?v=17',import.meta.url),{type:'module'})
    job.onmessage=({data})=>{job.terminate();put(size,data);finish()}
    job.onerror=()=>{job.terminate();fallback()}
    job.postMessage({size,second})
   }catch{fallback()}
  }
  asset.src=new URL(second?'../assets/spiral-companion.webp':'../assets/spiral-primary.webp',import.meta.url).href
 }
 const map=maps.get(second)
 if(!map.ready&&redraw)map.listeners.add(redraw)
 return map
}
function halo(c,rx,ry,stops){
 c.save()
 c.scale(rx,ry)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 for(const [t,color] of stops)g.addColorStop(t,color)
 c.fillStyle=g;c.fillRect(-1,-1,2,2)
 c.restore()
}
const mist=[[0,'#ffdea86b'],[.19,'#f8c29346'],[.47,'#bd937a1e'],[1,'#8a91af00']]
const rim=[[0,'#ffedcc99'],[.25,'#ffca895a'],[.6,'#cdaca224'],[1,'#939ddd00']]
const nucleus=[[0,'#fffefbdc'],[.15,'#fff3d798'],[.44,'#ffd7a242'],[1,'#ffe2ca00']]
const plane=[[0,'#ffecd0cf'],[.18,'#ffe3c799'],[.41,'#d5d6ea66'],[.82,'#94b3e82a'],[1,'#8da5c200']]
const shadow=[[0,'#160a06df'],[.29,'#240f07b5'],[.7,'#180d0b48'],[1,'#29161200']]
const flare=[[0,'#f5faffdd'],[.22,'#d6dfff6f'],[.58,'#ff9caa25'],[1,'#dd7aff00']]
function disk(c,map,proj,body,S,x0,y0,trail){
 const {x=0,y=0,spin=0,tilt=0,size=1,strain=0,axis=0,opacity=1,burst=0}=body
 const {u,v,n}=proj,r=S*size,ct=Math.cos(tilt),st=Math.sin(tilt)
 const dy=u[1]*ct+u[2]*st,ey=v[1]*ct+v[2]*st
 const facing=n[2]*ct-n[1]*st
 const edge=clamp((.27-Math.abs(facing))/.25)
 const X=x0+S*(u[0]*x+u[1]*y),Y=y0+S*(v[0]*x+v[1]*y)
 const axisAngle=Math.atan2(v[0]*Math.cos(axis)+v[1]*Math.sin(axis),u[0]*Math.cos(axis)+u[1]*Math.sin(axis))
 c.save()
 c.translate(X,Y)
 c.globalCompositeOperation='screen'
 c.globalAlpha=.32
 halo(c,r*.46,r*.418,mist)
 c.save()
 // Tidal stretching follows the projected line of centres. Dispersion of
 // the two outer disks is handled separately by the tracer density field.
 c.rotate(axisAngle);c.scale(1+strain,1-strain*.42);c.rotate(-axisAngle)
 const lineAngle=Math.atan2(n[1]*ct+n[2]*st,-n[0])
 const lineX=u[0]*Math.cos(lineAngle)+dy*Math.sin(lineAngle)
 const lineY=v[0]*Math.cos(lineAngle)+ey*Math.sin(lineAngle)
 const line=Math.atan2(lineY,lineX)
 if(edge){
  c.save();c.rotate(line);c.globalAlpha=edge*opacity
  halo(c,r*1.02,r*(.084+.31*Math.abs(facing)),plane)
  halo(c,r*.39,r*.15,rim);c.restore()
 }
 if(Math.abs(facing)>.005&&opacity>.002){
  let texture=map.levels[0]
  for(const level of map.levels)if(level.width>=r*2.19)texture=level
  c.save()
  c.transform(u[0],v[0],dy,ey,0,0);c.rotate(spin)
  const b=1.11*r
  c.globalAlpha=opacity*(1-edge*.77)*(trail?.88:1)
  c.drawImage(texture,-b,-b,b*2,b*2)
  if(trail){
   c.rotate(trail)
   c.globalAlpha*=.14
   c.drawImage(texture,-b,-b,b*2,b*2)
  }
  c.restore()
 }
 c.restore()
 c.globalAlpha=.18+edge*.4+(1-opacity)*.47
 halo(c,r*.29,r*.25,rim)
 c.globalAlpha=.48
 halo(c,r*.061,r*.054,nucleus)
 if(burst>.001){
  c.globalAlpha=burst*.75
  halo(c,r*.38,r*.32,flare)
 }
 if(edge){
  c.rotate(line)
  c.globalCompositeOperation='source-over'
  c.globalAlpha=edge*.87*opacity
  halo(c,r*.93,r*(.015+Math.abs(facing)*.11),shadow)
 }
 c.restore()
}
// Two separate surface-density channels per cell, deposited with bilinear
// weights. Tails and bridges follow the exact same interpolated positions as
// the point renderer. No dependence on playback direction or previous frames.
export function deposit(A,B,W,H,{a,b,t,unit,proj},S,X0,Y0){
 const {u,v}=proj
 A.fill(0);B.fill(0)
 const K=S*unit
 for(let i=0;i<a.length;i+=3){
  const x=a[i]+(b[i]-a[i])*t,y=a[i+1]+(b[i+1]-a[i+1])*t,z=a[i+2]+(b[i+2]-a[i+2])*t
  const X=X0+K*(x*u[0]+y*u[1]+z*u[2]),Y=Y0+K*(x*v[0]+y*v[1]+z*v[2])
  if(X<0||Y<0||X>=W-1||Y>=H-1)continue
  const l=X|0,m=Y|0,p=m*W+l,dx=X-l,dy=Y-m,D=i%2?B:A
  D[p]+=(1-dx)*(1-dy);D[p+1]+=dx*(1-dy);D[p+W]+=(1-dx)*dy;D[p+W+1]+=dx*dy
 }
}
function debris(){
 let c,image,A,B,mips
 return (context,o,W,H,S,x,y)=>{
  // Spend fewer samples on the diffuse light at small display sizes.
  // The high-resolution point pass always keeps every tracer.
  const max=globalThis.lowPower?220:W*H<480000?296:432
  const k=clamp(max/Math.max(W,H),.065,.52)
  const w=Math.ceil(W*k),h=Math.ceil(H*k)
  if(!c||w!==c.canvas.width||h!==c.canvas.height){
   c=surface(w,h);image=c.createImageData(w,h)
   A=new Float32Array(w*h);B=new Float32Array(w*h)
   mips=[2,4,8].map(d=>surface(Math.ceil(w/d),Math.ceil(h/d)))
  }
  deposit(A,B,w,h,o,S*k,x*k,y*k)
  const D=image.data,rate=clamp((S*k/57)**1.35,.27,2.1)
  for(let i=0,j=0;i<A.length;i++,j+=4){
   const a=A[i]*rate,b=B[i]*rate
   if(a+b===0){D[j]=D[j+1]=D[j+2]=0;D[j+3]=255;continue}
   const t=1/(1+.48*(a+b)),p=a*t,q=b*t
   D[j]=p*53+q*100;D[j+1]=p*75+q*72;D[j+2]=p*105+q*55;D[j+3]=255
  }
  c.putImageData(image,0,0)
  context.save()
  context.globalCompositeOperation='lighter'
  const opacity=o.clouds
  let src=c.canvas
  for(let i=0;i<3;i++){
   const dest=mips[i],canvas=dest.canvas
   dest.drawImage(src,0,0,canvas.width,canvas.height)
   context.globalAlpha=opacity*[.52,.48,.3][i]
   context.drawImage(canvas,0,0,w/k,h/k)
   src=canvas
  }
  context.restore()
 }
}
// The optional display plane is separate from the astronomical scene.
// Cache a one-dimensional cut through a wave field. The channels are the
// tangent normal, roughness, and Schlick reflectance at the grazing angle.
export function waterMap(height){
 const ripple=cloudNoise(351),texels=new Float32Array(height*4)
 const heightAt=t=>ripple(4,t*39)+.65*ripple(9,t*136)
 for(let j=0;j<height;j++){
  const v=j/height,nx=heightAt(v)*.16,ny=(heightAt(v+.004)-heightAt(v-.004))*.19
  const rough=clamp(.14+v*.41+.14*ripple(1,v*23))
  const ndv=clamp((.116+v*.31+ny)/Math.sqrt(1+nx*nx+ny*ny))
  texels.set([nx,ny,rough,.02+.98*(1-ndv)**5],j*4)
 }
 return texels
}
function wetPlane(){
 let buffer,paint,width,height,mask,waves
 return (canvas,stars,horizon)=>{
  const w=canvas.width,h=canvas.height-Math.floor(horizon)
  if(w<1||h<1)return
  if(w!==width||h!==height){
   width=w;height=h
   buffer=surface(w,h);paint=surface(w,h)
   waves=waterMap(h)
   mask=paint.createLinearGradient(0,0,0,h)
   mask.addColorStop(0,'#fffc');mask.addColorStop(.52,'#fff9');mask.addColorStop(.77,'#fff7');mask.addColorStop(1,'#fff0')
  }
  const base=canvas.height-h
  buffer.fillStyle='#000';buffer.fillRect(0,0,w,h)
  buffer.save();buffer.translate(0,base*.71);buffer.scale(1,-.71)
  buffer.drawImage(canvas,0,0)
  if(stars){
   buffer.globalCompositeOperation='screen'
   buffer.drawImage(stars,0,0,w,canvas.height)
  }
  buffer.restore()
  paint.clearRect(0,0,w,h)
  // Gloss softens with distance. Short, bounded waves keep the image stable
  // when scrubbing or pausing the scene.
  const step=Math.max(1,Math.ceil(h/155))
  for(let j=0;j<h;j+=step){
   const i=j*4,rough=waves[i+2],spread=rough*165
   const drift=spread*waves[i],q=clamp(j+spread*waves[i+1],0,h-step)
   paint.globalAlpha=.61+.39*waves[i+3]
   paint.drawImage(buffer.canvas,0,q,w,step,drift,j,w,step)
  }
  paint.globalAlpha=1
  paint.save();paint.globalCompositeOperation='destination-in'
  paint.fillStyle=mask;paint.fillRect(0,0,w,h);paint.restore()
  const target=canvas.getContext('2d')
  target.fillStyle='#020306';target.fillRect(0,base,w,h)
  target.drawImage(paint.canvas,0,base)
  const g=target.createLinearGradient(0,base,w,base)
  g.addColorStop(0,'#8398bb00');g.addColorStop(.5,'#b6d9ff45');g.addColorStop(1,'#8398bb00')
  target.fillStyle=g;target.fillRect(0,base,w,1)
 }
}
export function galaxyLight(layer,redraw){
 const ctx=surface(1),el=ctx.canvas
 el.setAttribute('aria-hidden','true')
 el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 layer.prepend(el)
 const tail=debris()
 let mirror,skyTile
 return {
  draw(o,stars,fast){
   const {proj,scale,offset=0,bodies,deck,origin}=o
   const w=stars.width,h=stars.height
   const factor=Math.min(1,Math.sqrt((globalThis.lowPower?920000:3000000)/(w*h)))
   const W=Math.max(1,Math.round(w*factor)),H=Math.max(1,Math.round(h*factor))
   if(el.width!==W||el.height!==H){el.width=W;el.height=H}
   const S=scale*factor,X=W*.5+offset*factor,Y=H*(deck?.355:.5)
   if(!skyTile||skyTile.width!==W||skyTile.height!==Math.ceil(1.52*H)){
    const sky=surface(W,Math.ceil(1.52*H))
    skyTile=sky.canvas
    sky.fillStyle='black';sky.fillRect(0,0,W,skyTile.height)
    sky.globalAlpha=.088
    sky.drawImage(panorama(),0,0,W,skyTile.height)
   }
   const shift=Math.round(((Math.atan2(proj.u[1],proj.u[0])/(Math.PI*2)+1)%1)*W)
   const top=Math.round(-H*.26+H*.15*proj.n[2])
   ctx.drawImage(skyTile,shift-W,top);ctx.drawImage(skyTile,shift,top)
   if(!origin){
    if(o.clouds)tail(ctx,o,W,H,S,X,Y)
    for(const b of bodies)disk(ctx,mapFor(!!b.second,redraw),proj,b,S,X,Y,o.trail)
   }
   if(!fast){
    ctx.globalCompositeOperation='screen'
    ctx.drawImage(stars,0,0,W,H)
    ctx.globalCompositeOperation='source-over'
   }
   if(deck){
    mirror??=wetPlane()
    mirror(el,fast?stars:null,H*.67)
   }else mirror=null
  },
  dispose(){
   for(const m of maps.values())m.listeners.delete(redraw)
   mirror=skyTile=null;el.remove();el.width=el.height=0
  }
 }
}
