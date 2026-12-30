import {panorama} from './radiance.js'
import {relief} from './finish-map.js'
import {solarWell,routeSketch,meridians,moonArc,polarLight,jovianMoons} from './features/solar-art.js'
import {gpuGlobe} from './surface.js?v=16'
import {worldIds,days,satellites,groups} from './catalog.js'
import {bodies} from './data.js'
let phaseLight=.79
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
import {elementsAt,pos,refine} from './orbits.js'
export {spanAU,solarDistance,planetPath} from './orbits.js'
const PI=Math.PI, TAU=PI*2, RAD=PI/180,cos=Math.cos,sin=Math.sin,clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const distance=[0,175,230,283,355,476,566,638,703]
const radius=[78,13,23,43,25,54,42,29,27,8]
const world=['Sun','Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune','Moon']
const colors=['#ffb04f','#ccc4bd','#ffcf86','#67caff','#ff8258','#ffc392','#f5d89f','#8decf5','#709cff','#d2d4df']
const obliquity=[.1,.03,.06,-.32,-.2,.12,-.34,1.65,-.4,.04]
for(const i of worldIds.slice(10)){
 world[i]=bodies[i][0];obliquity[i]=-.12;colors[i]='#c7d7e7'
}
export function drawBody(ctx,i,x,y,r,a,lat=0,studio=false){
 globe(ctx,i,x,y,r,-1,-1,0,r>75,a,lat,false,studio)
}

const jovianPeriods=groups[5].map(i=>satellites[i][1])
const tilt=.49
const initialAngle=-21*RAD
let seed=1887
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function surface(w,h=w){let result=document.createElement('canvas');result.width=w;result.height=h;return result}
function load(file,cb){let im=new Image();im.onload=()=>cb(im);im.src='assets/'+file;return im}
function imageData(im){let c=surface(im.width,im.height),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);return ctx.getImageData(0,0,im.width,im.height)}
const belt=Array.from({length:5200},(_,i)=>{
 let R=410+((random()+random()+random())-1.5)*36
 if(i%6===0)R-=37
 let a=random()*TAU
 return [cos(a)*R,sin(a)*R,(random()+random()-1)*13,random()**5*1.5+.45,random()*.54+.13]
})
const stars=Array.from({length:4800},()=>[random(),random(),random()**5+.2,random()*.67+.22])
const textures=[],thumbs=[],sprites=[]
let rings,starfield
function ringSurface(im){
 // Integrate the thin radial bands over the pixel footprint before
 // projecting the ring plane. Point sampling the 4096-wide strip aliases.
 const pix=imageData(im),n=window.lowPower?768:1280,half=n/2
 const out=surface(n),ctx=out.getContext('2d'),data=ctx.createImageData(n,n)
 const row=pix.width*Math.floor(pix.height/2)*4,profile=new Float32Array((half+1)*4)
 for(let j=0;j<half;j++){
  for(let i=0;i<16;i++){
   const f=((j+(i+.5)/16)*2.34/half-1.232)/1.099
   if(f<0||f>=1)continue
   const src=row+4*Math.floor(f*pix.width)
   for(let q=0;q<4;q++)profile[4*j+q]+=pix.data[src+q]/16
  }
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const radius=Math.sqrt((x+.5-half)**2+(y+.5-half)**2)-.5
  if(radius<half*.52||radius>=half)continue
  const k=4*Math.floor(radius),j=4*(y*n+x),a=radius%1
  for(let q=0;q<4;q++)data.data[j+q]=(1-a)*profile[k+q]+a*profile[k+q+4]
 }
 ctx.putImageData(data,0,0)
 // A broad penumbra falls across the far side of the ring plane.
 ctx.globalCompositeOperation='source-atop'
 const shadow=ctx.createLinearGradient(half,0,n,0)
 shadow.addColorStop(0,'#130c0800');shadow.addColorStop(1,'#1b10084a')
 ctx.fillStyle=shadow;ctx.fillRect(0,0,n,n)
 return out
}
// Inverse orthographic projection onto a rotating sphere. Cache normals and longitude across frames.
function makeGlobe(n){
 let c=surface(n),ctx=c.getContext('2d'),img=ctx.createImageData(n,n),arr=new Float32Array(n*n*5)
 for(let y=0;y<n;y++) for(let x=0;x<n;x++){
  let u=(2*x+1)/n-1,v=(2*y+1)/n-1,z=Math.sqrt(1-u*u-v*v),j=(y*n+x)*5
  if(!z)continue
  arr[j]=u;arr[j+1]=v;arr[j+2]=z;arr[j+3]=Math.atan2(u,z)/TAU;arr[j+4]=.5+Math.asin(v)/PI
  img.data[(y*n+x)*4+3]=clamp(z*z*n*65,0,255)
 }
 return {n,c,ctx,img,arr}
}
function shade(i,g,angle,lat,lx,ly,lz,studio){
 let {n,ctx,img,arr}=g,D=img.data,{data:t,width:w,height:h}=textures[i],ct=cos(lat),st=sin(lat)
 if(lat!==0&&g.view!==lat){
  if(!g.projected)g.projected=new Float32Array(n*n*2)
  g.view=lat
  for(let j=0,v=0;j<arr.length;j+=5,v+=2){
   let z=arr[j+2];if(!z)continue
   let x=arr[j],y=arr[j+1]
   g.projected[v]=Math.atan2(x,z*ct-y*st)/TAU
   g.projected[v+1]=.5+Math.asin(clamp(y*ct+z*st,-1,1))/PI
  }
 }
 let phase=((angle/TAU+.5)%1+1)%1
 const invH=1/Math.sqrt(Math.max(.0001,2+2*lz))
 const gas=i===2||i>=5&&i<=8
 const map=i!==0&&n>150?relief(textures[i],i):null
 const scale=map?map.width/w:0
 const delta=Math.abs(angle-g.spin)
 const blur=map&&!window.lowPower&&!reduced&&delta>.018&&delta<.68?Math.min(Math.round(w*.0024),Math.round(delta*w*.016)):0
 g.spin=angle;g.blurred=!!blur
 for(let j=0,p=0;j<arr.length;j+=5,p+=4){
  let z=arr[j+2];if(!z)continue
  let x=arr[j],y=arr[j+1],u=arr[j+3],v=arr[j+4]
  if(lat!==0){u=g.projected[p/2];v=g.projected[p/2+1]}
  let texel=u+phase;let tx=((texel<0?texel+1:texel>=1?texel-1:texel)*w)|0,ty=Math.min(h-1,(v*h)|0)
  let k=4*(ty*w+tx),r=t[k],gr=t[k+1],b=t[k+2]
  if(i===0){
   let fire=(gr*.8+r*.17+b*.4),edge=(1-z)
   D[p]=Math.min(255,201+fire*.28);D[p+1]=(fire-126)*1.27+75+edge*46;D[p+2]=Math.max(0,(fire-186)*1.37+edge*48)
   continue
  }
  // The map, comparison view, gallery and low-power path share this
  // soft terminator and a two-material approximation of the globe shader.
  let nl=x*lx+y*ly+z*lz,ao=1,wet=0
  if(map){
   const j=4*((ty*scale|0)*map.width+(tx*scale|0)),mat=map.data
   const sx=(mat[j]-128)/128,sy=(mat[j+1]-128)/128
   nl+=((lx-nl*x)*sx+(ly-nl*y)*sy)*z
   ao=mat[j+3]/255
   if(i===3)wet=clamp((200-mat[j+2])/126,0,1)
   if(blur){
    const left=4*(ty*w+(tx-blur+w)%w),right=4*(ty*w+(tx+blur)%w)
    r=.56*r+.22*(t[left]+t[right]);gr=.56*gr+.22*(t[left+1]+t[right+1]);b=.56*b+.22*(t[left+2]+t[right+2])
   }
  }
  const light=Math.max(0,nl)
  const diffuse=.5*(nl+Math.sqrt(nl*nl+.0049))
  const edge=1-z,nh=clamp((nl+z)*invH,0,1)
  let amp=Math.sqrt((studio?.006:.024)*ao+diffuse*1.12)*(.65+.35*ao)
  const rim=edge*edge*edge*(.14+.86*light)
  let spec=nh*nh
  spec*=spec;spec*=spec;spec*=light*(gas?13:4)
  if(i===3){
   if(!map)wet=clamp((b-r-8)/33,0,1)*clamp((170-r)/100,0,1)
   const denom=1-.9958*nh*nh
   const glint=wet*light*Math.min(192,.036/(denom*denom))
   spec+=glint+wet*rim*45
  }
  if(i===6){
    // Trace the direction to the Sun to cast the rings onto the cloud tops.
    const plane=y*ct+z*st,den=ly*ct+lz*st
    const dist=-plane/den
    if(dist>0&&Math.abs(den)>.001){
     const rho=(x+lx*dist)**2+(y+ly*dist)**2+(z+lz*dist)**2
     const mask=clamp((rho-1.48)*9,0,1)*clamp((5.49-rho)*6,0,1)
     const gap=clamp((.18-Math.abs(rho-4.1))*10,0,1)
     const strength=mask*(1-gap)*(.15+.37*clamp((rho-2.15)*6,0,1))
     amp*=1-strength;spec*=1-strength
    }
  }
  const fill=(.085+.915*light)*(1-y)*3
  if(i===3){D[p]=r*amp+52*rim+spec;D[p+1]=gr*amp+148*rim+8*light+spec;D[p+2]=b*amp+275*rim+30*light+spec+fill}
  else{
   if(i===8){r*=.51;gr*=.74;b*=1.21}
   if(i===7){r*=.93;gr*=1.18;b*=1.23}
   if(i===2){gr*=.88;b*=.68}
   if(i===5){r=(r-140)*1.18+140;gr=(gr-140)*1.18+140;b=(b-140)*1.18+140}
   const haze=(gas?78:27)*rim+spec
   D[p]=r*amp+haze;D[p+1]=gr*amp+haze+fill*.5;D[p+2]=b*amp+haze+fill
  }
 }
 ctx.putImageData(img,0,0)
}
function glow(ctx,r,color,stops){
 let grad=ctx.createRadialGradient(0,0,0,0,0,r)
 for(let [d,a] of stops) grad.addColorStop(d,'rgba('+color+','+a+')')
 ctx.fillStyle=grad;ctx.fillRect(-r,-r,2*r,2*r)
}
function corona(){
 let cv=surface(640),ctx=cv.getContext('2d');ctx.scale(640/1200,640/1200);ctx.translate(600,600)
 ctx.globalCompositeOperation='lighter'
 glow(ctx,600,'255,73,5',[[0,.85],[.28,.57],[.38,.24],[.5,.1],[.8,.02],[1,0]])
 glow(ctx,290,'255,126,10',[[0,1],[.55,.62],[.6,.21],[.68,.09],[1,0]])
 for(let j=0;j<2500;j++){
  let a=random()*TAU,wave=.35+.4*Math.abs(sin(8*a)+.66*cos(17*a)+.37*sin(34*a))
  let len=(random()**4*84+12)*wave
  ctx.save();ctx.rotate(a)
  ctx.strokeStyle='rgba(255,116,26,'+(.02+random()*.075)+')';ctx.lineWidth=random()*.93
  ctx.beginPath();ctx.moveTo(156,0);ctx.bezierCurveTo(172,1,174+len*.7,sin(15*a)*len*.24,164+len,sin(12*a)*len*.3);ctx.stroke();ctx.restore()
 }
 for(let i=0;i<19;i++){
  ctx.rotate(random()*TAU)
  let rad=random()*25
  for(let j=0;j<30;j++){
   ctx.strokeStyle='rgba(255,102,20,'+(.04+random()*.045)+')';ctx.lineWidth=.8
   ctx.beginPath();ctx.moveTo(156,0);ctx.bezierCurveTo(171+rad,random()*9,178+rad*random(),-rad-12,146,-rad*1.1);ctx.stroke()
  }
 }
 return cv
}
let flare
// Start on the Great Red Spot and keep that longitude through the HD transition.
function initialLongitude(i){return i===3?1.72:i===5?-1.64:0}
function globe(ctx,i,x,y,r,lx,ly,time,inspect=false,spin=0,lat=0,thumb=false,studio=false){
 if(r<=0)return
 ctx.save();ctx.translate(x,y)
 let angle=obliquity[i]
 ctx.rotate(angle)
 if(i===0){
  ctx.save();ctx.rotate(spin*.16+time*.00002);ctx.drawImage(flare??=corona(),-r*3.75,-r*3.75,r*7.5,r*7.5);ctx.restore()
  glow(ctx,r*1.26,'255,188,68',[[0,1],[.78,.8],[.83,.26],[1,0]])
 }else if(i===3)glow(ctx,r*1.45,'51,157,255',[[0,.45],[.65,.33],[.78,.08],[1,0]])
 let ringHeight=sin(.35-lat)
 function band(reverse){
  if(!rings)return
  let h=Math.max(.4,Math.abs(ringHeight)*r*2.34)
  let m=reverse===(ringHeight>0)?1:0
  ctx.drawImage(rings,0,m*rings.height/2,rings.width,rings.height/2,-2.34*r,(m-1)*h-.35,r*4.68,h+.7)
 }
 if(i===6)band(false)
 if(textures[i]){
  let n=inspect?(window.fastDisplay?(window.lowPower?416:r>330?800:r>215?640:512):window.maxDetail?(r>340?1152:r>230?928:720):r>250?736:544):r>100?320:r>52?176:r>27?108:r>14?72:44
  let g=thumb?makeGlobe(134):sprites[i]
  if(!g||g.n!==n&&!thumb){
   if(inspect)for(let k=0;k<sprites.length;k++)if(sprites[k]?.n>=512&&k!==i)sprites[k]=null
   g=makeGlobe(n);sprites[i]=g
  }
  let a=spin+initialLongitude(i)
  let azimuth=studio?-2.72:inspect||thumb?-.78:Math.atan2(ly,lx),lz=studio?.37:thumb?.64:inspect?phaseLight:.63
  if(i===0)azimuth=0
  let key=[Math.round(a*n*.45),Math.round(lat*n*.45),Math.round(azimuth*100),lz,studio].join(':')
  if(key!==g.key||g.blurred){
   let d=Math.sqrt(1-lz*lz)
   shade(i,g,a,i===6?lat-.35:lat,cos(azimuth-angle)*d,sin(azimuth-angle)*d,lz,studio);g.key=key
  }
  ctx.drawImage(g.c,-r,-r,2*r,2*r)
 }else{
  let grad=ctx.createRadialGradient(-r*.3,-r*.2,0,0,0,r)
  grad.addColorStop(0,colors[i]);grad.addColorStop(1,i?'#1b202c':'#ff6d00');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill()
 }
 if(i===6)band(true)
 ctx.restore()
}
function thumb(i){
 let c=surface(128,104)
 globe(c.getContext('2d'),i,64,52,i===6?27:i===0?34:44,-1,-1,0,false,0,0,true)
 thumbs[i]=c.toDataURL()
 document.querySelectorAll('[data-thumb="'+i+'"]').forEach(x=>x.src=thumbs[i])
}
let version=0
const small=[],hdMaps=new Map(),requested=new Set(),pending=new Set()
function install(i,map){
 textures[i]=map;sprites[i]=null;version++;window.dispatchEvent?.(new Event("orrerytexture"))
 if(requested.has(i)&&!thumbs[i])thumb(i)
}
function sheet(name,ids,cols,width){
 if(pending.has(name))return
 pending.add(name)
 const h=width/2,ctx=surface(width,h).getContext('2d',{willReadFrequently:true})
 const image=load('textures/'+name+'.webp',im=>ids.forEach((i,k)=>{
  ctx.drawImage(im,k%cols*width,Math.floor(k/cols)*h,width,h,0,0,width,h)
  small[i]=ctx.getImageData(0,0,width,h)
  if(!hdMaps.has(i))install(i,small[i])
 }))
 // A failed atlas is attempted only once. Keep small fallback images outside the HD cache.
 image.onerror=()=>ids.forEach(i=>{
  load('textures/'+world[i].toLowerCase()+'.jpg',im=>{
   ctx.drawImage(im,0,0,width,h)
   small[i]=ctx.getImageData(0,0,width,h)
   if(!hdMaps.has(i))install(i,small[i])
  })
 })
}
export function preview(i){
 requested.add(i)
 if(!thumbs[i]&&textures[i])thumb(i)
 return thumbs[i]||'assets/mark.svg'
}
export function texture(i,detail=false){
 if(i>=15)sheet('moons',worldIds.slice(10),3,384)
 if(!detail||pending.has(i))return
 if(hdMaps.has(i)){hdMaps.delete(i);hdMaps.set(i,true);return}
 pending.add(i)
 const img=load('textures/'+world[i].toLowerCase()+'.jpg',im=>{
  pending.delete(i);hdMaps.set(i,true);install(i,imageData(im))
  if(hdMaps.size>3){const old=hdMaps.keys().next().value;hdMaps.delete(old);install(old,small[old])}
 })
 img.onerror=()=>pending.delete(i)
}
sheet('overview',worldIds.slice(0,10),2,512)
load('textures/rings.png',im=>{rings=ringSurface(im);version++;window.dispatchEvent?.(new Event("orrerytexture"));if(thumbs[6])thumb(6)})
let starTile
function sky(ctx,w,h,ang,el,show){
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,h)
 if(!show)return
 let raw=(ang-27*RAD),s=Math.max(w*1.8,h*3.15)
 if(starfield){
  ctx.save();ctx.translate(w*.48,h*.43);ctx.rotate(-.36)
  ctx.globalAlpha=.94;ctx.globalCompositeOperation="lighter"
  let q=raw/TAU-Math.round(raw/TAU),dy=sin(el-tilt)*.06
  for(let j=-1;j<=1;j++){
   ctx.save();ctx.translate(0,(dy+j*.5)*s);ctx.scale(1,j===0?1:-1)
   if(Math.abs(dy+j*.5)>.25+Math.hypot(w,h)*.58/s){ctx.restore();continue}
   for(let i=-1;i<=1;i++)if(Math.abs(i+q)<.5+Math.hypot(w,h)*.58/s)ctx.drawImage(starfield,(i-.5+q)*s,-s*.25,s,s*.5)
   ctx.restore()
  }
  ctx.restore()
 }
 if(!window.lowPower){
  ctx.save();ctx.globalAlpha=.14;ctx.globalCompositeOperation='lighter'
  const offset=raw/TAU-Math.floor(raw/TAU)
  const span=Math.max(2*h,w)*1.32
  for(const x of [offset-1,offset])ctx.drawImage(panorama(),x*span,h*.5-span*.25,span,span*.5)
  ctx.restore()
 }
 // Bake the fine star layer once, then tile it in camera space.
 if(!starTile||starTile.width!==ctx.canvas.width||starTile.height!==ctx.canvas.height){
  starTile=surface(ctx.canvas.width,ctx.canvas.height)
  const pen=starTile.getContext('2d')
  pen.scale(starTile.width/w,starTile.height/h)
  const count=stars.length*(window.lowPower?.36:.68)*Math.min(1,Math.sqrt(w*h/1130000))
  for(let i=0;i<count;i++){
   const [u,v,size,alpha]=stars[i]
   let x=u*w,y=v*h
   pen.globalAlpha=alpha*.98;pen.fillStyle=i%9===1?'#ffebd4':'#f6f6f6'
   pen.fillRect(x,y,size,size)
   if(size>1.14&&alpha>.78){
    pen.globalAlpha=.19;pen.fillRect(x-2.5,y+.3,6,.6);pen.fillRect(x+.3,y-2.5,.6,6)
   }
  }
 }
 const x=((raw/TAU)%1+1)%1*w,y=sin(el-tilt)*.23*h
 for(const u of [x,x-w])for(const v of [y,y+(y>0?-h:h)])ctx.drawImage(starTile,u,v,w,h)
}
export function renderer(state,choose){
 const canvas=document.getElementById('system'),back=document.getElementById('sky'),layer=document.getElementById('labels')
 const detail=gpuGlobe(surface(1),()=>version++)
 let spinning=false,displayScale=false,orbitCache=[]
 const ctx=canvas.getContext('2d'),bg=back.getContext('2d',{alpha:false,desynchronized:true})
 let beltLayer=surface(1),wellCache,wellKey=''
 beltLayer.setAttribute('aria-hidden','true')
 beltLayer.style.cssText='position:fixed;inset:0;pointer-events:none;width:100%;height:100%'
 canvas.before(beltLayer)
 let w,h,scale,units,prevSky='',scene=[],zsort=[],zoom=1,panX=0,panY=0,yaw=initialAngle,elev=tilt,roll=-.064,spin=0,latitude=0,fade=0,focus=0,fly=0,elapsed=0,last=0,focused=-1,clickables=[],hover=-1,snap=null
 let labels=world.slice(0,10).map((name,i)=>{
  let label=document.createElement('button');label.className='tag';label.style.setProperty('--tint',colors[i]);label.textContent=name;label.setAttribute('aria-label','Visit '+name);layer.appendChild(label)
  label.onclick=()=>choose(i);label.onpointerenter=()=>hover=i;label.onpointerleave=()=>hover=-1;return label
 })
 const pin=document.getElementById('clipperPin')
 const unitsAU=labels.map((el,i)=>{
  if(!i||i>8)return null
  const node=document.createElement('span');node.className='rangeAU';el.appendChild(node)
  return node
 })
 let bounds,defaultView=true,homeTilt=tilt,tagWidth=[]
 const space=document.getElementById('space')
 const compact=()=>w<=700||h<=590
 const sideways=()=>w>h&&h<=590
 function measureLabels(){
  const style=getComputedStyle(labels[0])
  ctx.save()
  ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
  tagWidth=world.slice(0,10).map(name=>Math.ceil(ctx.measureText(name.toUpperCase()).width+name.length*(parseFloat(style.letterSpacing)||0)+24))
  ctx.restore()
 }
 function resize(){
  // A hidden map must keep its last usable drawing buffer until it is visible.
  if(!space.clientWidth||!space.clientHeight)return
  w=space.clientWidth;h=space.clientHeight
  const layout=getComputedStyle(space),detailBox=getComputedStyle(space,'::before')
  const top=parseFloat(layout.paddingTop),bottom=h-parseFloat(layout.paddingBottom)
  const left=parseFloat(layout.paddingLeft),right=w-parseFloat(layout.paddingRight)
  const detailTop=parseFloat(detailBox.top)||0,detailBottom=h-(parseFloat(detailBox.bottom)||0)
  const width=Math.max(100,right-left),height=Math.max(100,bottom-top)
  const vertical=h>w*1.12
  bounds={top,bottom,left,right,width,height,detailTop,detailBottom}
  const shortSide=vertical?width:height,longSide=vertical?height:width
  homeTilt=compact()?Math.asin(clamp(shortSide/longSide-.09,.32,.78)):tilt
  if(defaultView){elev=homeTilt;if(snap)snap.e=homeTilt}
  version++;orbitCache=[];starTile=null
  const dpr=Math.min(window.lowPower?1:3,window.fastDisplay?(compact()?2:1.25):3,window.maxDetail?Math.max(1.5,devicePixelRatio):devicePixelRatio,window.maxDetail?2.5:2,Math.sqrt(8500000/(w*h)))
  for(let c of [canvas,back]){
   c.width=w*dpr;c.height=h*dpr;c.style.width=w+'px';c.style.height=h+'px'
   c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)
  }
  measureLabels()
  prevSky=''
 }
 resize();window.addEventListener('resize',resize)
 if(window.ResizeObserver)new ResizeObserver(()=>{if(space.clientHeight!==h||space.clientWidth!==w)resize()}).observe(space)
 document.fonts?.ready.then(()=>{measureLabels();version++})
 load('sky.webp',im=>{starfield=im;prevSky='';version++})
 function detailFrame(){
  const {left,right,detailTop,detailBottom}=bounds
  const end=sideways()?right-w*.37-8:right
  return {x:(left+end)/2,y:(detailBottom+detailTop)/2,width:end-left,height:Math.max(60,detailBottom-detailTop)}
 }
 const wells=new Float32Array(9*4)
 const massScale=[1.98847e30,3.3011e23,4.8675e24,5.97237e24,6.4171e23,1.8982e27,5.6834e26,8.681e25,1.02413e26]
 massScale.forEach((m,i)=>wells[4*i+3]=5200*(m/massScale[0])**.15)
 function framing(i,mob){
  const wide=state.globeWide,box=mob?detailFrame():null
  const span=w-Math.min(398,Math.max(320,w*.29))
  const x=wide?w/2:mob?box.x:span*.538
  const y=wide?h*.515:mob?box.y:h*.47
  const rx=wide?w*.46:mob?box.width*.448:Math.max(60,span*.425-46)
  const ry=wide?Math.max(48,Math.min(h*.4,h*.5-(mob?82:102))):mob?box.height*.46:h*.34
  // The full ring plane must fit, even when viewed pole-on.
  const r=i===6?Math.min(rx/2.34,ry/Math.max(1.05,2.34*Math.hypot(.34,sin(.35-latitude)*.94))):Math.min(rx,ry)
  return {x,y,r:Math.max(20,r)*zoom}
 }
 let lastStill='',pathStamp='',holeOnly=false
 function frame(time){
  if(!w||!h){resize();if(!w||!h)return}
  let dt=Math.min(.18,(time-last)/1000);last=time
  if(state.playing)elapsed+=dt
  if(spinning&&state.index<0&&!ptrs.size&&!snap)yaw+=dt*.105
  let mob=compact(),portrait=h>w*1.12
  if(snap){
   let k=1-Math.exp(-dt*8)
   yaw+=(snap.y-yaw)*k;elev+=(snap.e-elev)*k;panX*=1-k;panY*=1-k;spin*=1-k;latitude*=1-k
   if(Math.abs(yaw-snap.y)+Math.abs(elev-snap.e)+Math.abs(panX)+Math.abs(panY)+Math.abs(spin)+Math.abs(latitude)<.001)snap=null
  }
  zoom+=(state.zoom-zoom)*(1-Math.exp(-dt*10))
  fly=clamp(fly+(state.index>=0?1:-1)*dt*(state.reduced?8:1.12),0,1)
  focus=fly*fly*(3-2*fly)
  phaseLight=state.light??.79
  if(state.index>=0&&state.index!==14&&state.auto&&fly>.85&&!snap&&!ptrs.size&&!state.group)spin=(spin+dt*(worldIds.includes(state.index)?.185:.128))%TAU
  if(Math.abs(state.zoom-zoom)<.0002)zoom=state.zoom
  const still=!state.experiment&&!state.playing&&!spinning&&!snap&&!ptrs.size&&!state.showCraft&&zoom===state.zoom&&
    (state.index<0?fly===0:fly===1&&!state.auto)&&!state.overlay
  const key=still?[state.date,state.index,version,yaw,elev,panX,panY,spin,latitude,zoom,hover,state.group,displayScale,state.perspective,state.follow,state.syncSpin,state.light,...Object.values(state.flags)].join():''
  if(key&&key===lastStill)return
  lastStill=key
  let sk=[Math.round(yaw*1100),Math.round(elev*900),state.flags.stars]
  if(sk.join()!==prevSky){prevSky=sk.join();sky(bg,w,h,yaw,elev,state.flags.stars)}
  // Once the lens fills the view, skip all orbit, planet and label work.
  if(state.index===14&&focus===1&&!state.experiment){
   if(!holeOnly){
    ctx.clearRect(0,0,w,h);beltLayer.hidden=true
    for(const tag of labels)tag.hidden=true
    holeOnly=true
   }
   state.showCraft?.(time,1,spin,latitude,zoom,mob,mob?detailFrame():null)
   return
  }
  holeOnly=false
  ctx.clearRect(0,0,w,h)
  if(state.experiment){
   if(!beltLayer.hidden)beltLayer.hidden=true
   for(const l of labels)if(!l.hidden)l.hidden=true
   ctx.save();state.experiment(ctx,w,h);ctx.restore()
   return
  }
  // Render selected worlds independently of map visibility, orbit positions,
  // the time scale and other layers. This also works for direct #/planet links.
  if(focus===1&&!state.group&&worldIds.includes(state.index)){
   ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over"
   const i=state.index,{x,y,r}=framing(i,mob)
   if(!beltLayer.hidden)beltLayer.hidden=true
   if(!pin.hidden)pin.hidden=true
   for(const tag of labels)if(!tag.hidden)tag.hidden=true
   const day=(state.date-946728000000)/86400000
   const angle=spin+(state.syncSpin?(day-9997)/days[i]%1*TAU:0)
   const gpu=detail(ctx,i,textures[i],x,y,r,angle+initialLongitude(i),latitude,obliquity[i],phaseLight,{...state.flags,reduced},elapsed)
   if(!gpu)globe(ctx,i,x,y,r,1,-1,elapsed*1000,true,angle,latitude)
   const mode=gpu?'webgl':'canvas'
   if(canvas.dataset.renderer!==mode)canvas.dataset.renderer=mode
   return
  }
  const {well,route,wire,distances,phoneAU}=state.observe||{}
  const stacked=w<=970||h<=590
  const showRange=stacked?phoneAU:distances
  layer.classList.toggle('stackAU',!!(showRange&&stacked))
  const showRoute=route&&!displayScale&&!focus&&zoom<2.4
  if(!showRoute&&!pin.hidden)pin.hidden=true
  let orbitAngle=portrait?1.47:roll
  let t=sin(elev)
  let ox=w/2+panX,oy=(portrait?(h-90)*.5:h*.475)+panY
  if(h<=590&&!portrait)oy=h*.455+panY
  let base=portrait?Math.min((h-165)/1440,(w-20)/620):Math.min(w/1450,h/890)
  if(!mob&&!portrait){
   base=Math.min((w-194)/1410,(h-161)/746)
   oy=(h-30)*.5+panY
  }
  if(mob){
   // Reserve the visible controls and safe areas. Fit both axes at every tilt.
   const {left,right,top,bottom,width,height}=bounds
   ox=(left+right)/2+panX;oy=(top+bottom)/2+panY
   const minor=Math.min(1,Math.hypot(t,portrait?cos(orbitAngle):sin(orbitAngle))+.046)
   base=Math.min(portrait?height:width,(portrait?width:height)/minor)/(state.perspective?1610:1510)
  }
  let mag=base*(1+(zoom-1)*(1-focus)),sizing=Math.pow(base,.75)*(1+(zoom**.72-1)*(1-focus))
  let c=cos(yaw),s=sin(yaw),cr=cos(orbitAngle),sr=sin(orbitAngle),st=cos(elev)
  function project(x,y,z){
   let X=x*c-y*s,Y=-(x*s+y*c)*t-z*st
   const Z=(-(x*s+y*c)*st+z*t),lens=state.perspective?1/(1-Z/2460):1
   return [ox+(X*cr-Y*sr)*mag*lens,oy+(X*sr+Y*cr)*mag*lens,Z*mag]
  }
  let day=(state.date-946728000000)/86400000,orbs=[]
  const positions=[[ox,oy,0]],axis=[0]
  for(let i=1;i<=8;i++){
   let o=elementsAt(i,day);orbs.push(o)
   let r=displayScale?o.a*22.6:distance[i]
   axis.push(r)
   const v=refine(i,day,pos(o,o.E,o.a))
   if(state.overlay||showRoute)for(let k=0;k<3;k++)wells[i*4+k]=v[k]*r/o.a
   const au=showRange?Math.hypot(...v).toFixed(2)+' AU':''
   if(unitsAU[i].textContent!==au)unitsAU[i].textContent=au
   positions.push(project(v[0]*r/o.a,v[1]*r/o.a,v[2]*r/o.a))
  }
  if(state.follow>0&&state.index<0){
   const dx=ox-positions[state.follow][0],dy=oy-positions[state.follow][1]
   ox+=dx;oy+=dy
   for(let p of positions){p[0]+=dx;p[1]+=dy}
  }
  let earth=positions[3],ma=day*TAU/27.3217+3.62
  positions[9]=[earth[0],earth[1],earth[2]+10]
  const showBelt=focus<1&&(well||showRoute||state.flags.orbits||state.flags.asteroids&&!displayScale)
  const moving=spinning||snap||ptrs.size||state.zoom!==zoom
  const stamp=[canvas.width,canvas.height,w,h,ox,oy,yaw,elev,mag,orbitAngle,state.perspective,displayScale,!!moving,
    well,showRoute,state.flags.orbits,state.flags.asteroids,hover,Math.round(day*Math.max(.35,mag)*35),version].join()
  if(beltLayer.hidden===showBelt)beltLayer.hidden=!showBelt
  if(showBelt&&beltLayer.style.opacity!==String(1-focus))beltLayer.style.opacity=1-focus
  if(showBelt&&stamp!==pathStamp){
   pathStamp=stamp
   if(beltLayer.width!==canvas.width||beltLayer.height!==canvas.height){beltLayer.width=canvas.width;beltLayer.height=canvas.height}
   const ctx=beltLayer.getContext('2d')
   ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h)
   ctx.save()
   // The Sun's potential does not change with simulation time. Repaint its
   // geometry only for a camera change, and bound the extra buffer on phones.
   if(well){
    if(moving||state.follow>0)solarWell(ctx,project,mag,mob,true,state.perspective)
    else{
     const nextKey=[w,h,canvas.width,canvas.height,ox,oy,mag,yaw,elev,orbitAngle,state.perspective,window.lowPower].join()
     if(wellKey!==nextKey){
      const ratio=Math.min(canvas.width/w,Math.sqrt(3000000/(w*h)))
      wellCache??=surface(1)
      wellCache.width=Math.round(w*ratio);wellCache.height=Math.round(h*ratio)
      const field=wellCache.getContext('2d')
      field.setTransform(wellCache.width/w,0,0,wellCache.height/h,0,0)
      solarWell(field,project,mag,mob,false,state.perspective)
      wellKey=nextKey
     }
     ctx.drawImage(wellCache,0,0,w,h)
    }
   }else{wellCache=null;wellKey=''}
   if(state.flags.orbits){
    const pathKey=[Math.round(day/7),displayScale,mag,ox,oy,yaw,elev,orbitAngle,state.perspective].join(',')
    orbs.forEach((o,j)=>{
     let i=j+1
     // The orbit is the affine projection of an ellipse in orthographic mode.
     let line=orbitCache[j]?.line
     if(orbitCache[j]?.key!==pathKey){
      line=new Path2D()
      if(!state.perspective){
       const origin=project(0,0,0),a=project(o.ax*axis[i],o.ay*axis[i],o.az*axis[i]),b=project(o.bx*axis[i],o.by*axis[i],o.bz*axis[i])
       const unit=new Path2D();unit.arc(0,0,1,0,TAU);unit.closePath()
       let x=a[0]-origin[0],y=a[1]-origin[1]
       line.addPath(unit,new DOMMatrix([x,y,b[0]-origin[0],b[1]-origin[1],origin[0]-x*o.e,origin[1]-y*o.e]))
      }else{
       for(let a=0;a<=256;a++){
        const p=project(...pos(o,a/256*TAU,axis[i]))
        line.lineTo(p[0],p[1])
       }
       line.closePath()
      }
      orbitCache[j]={line,key:pathKey}
     }
     ctx.strokeStyle=hover===i?'#8ef1ffcf':'rgba(191,219,231,'+(i>5?.42:.47)+')'
     ctx.lineWidth=hover===i?1.65:mob?.83:.93;ctx.stroke(line)
     let start=positions[i],end=project(...pos(o,o.E-1.48,axis[i]))
     let gr=ctx.createLinearGradient(start[0],start[1],end[0],end[1]);gr.addColorStop(0,colors[i]+'ad');gr.addColorStop(1,colors[i]+'00')
     ctx.beginPath()
     const steps=window.fastDisplay&&mag<1.6?26:52
     for(let a=0;a<=steps;a++){
      let [x,y]=project(...pos(o,o.E-a*1.456/steps,axis[i]))
      if(!a)ctx.moveTo(x,y);else ctx.lineTo(x,y)
     }
     ctx.strokeStyle=gr;ctx.lineWidth=1.18;ctx.stroke()
    })
   }
   if(state.flags.asteroids&&!displayScale){
    // Reuse the belt until the outer edge has moved by a fraction of a pixel.
    const theta=day*TAU/1690
    const ct=cos(theta),sn=sin(theta)
    const stride=window.lowPower?(moving?10:3):moving?4:1
    const bins=Array.from({length:16},()=>new Path2D())
    for(let j=0;j<belt.length;j+=stride){
     const [u,v,z,size,alpha]=belt[j],[x,y]=project(u*ct-v*sn,u*sn+v*ct,z)
     if(x<0||x>w||y<0||y>h)continue
     const r=Math.max(.48,size*sizing)
     bins[(j%3?8:0)+Math.min(7,Math.floor(alpha*8))].rect(x,y,r,r)
    }
    bins.forEach((path,i)=>{
     ctx.globalAlpha=((i%8+.5)/8)*(moving?.8:mob?.44:.58)
     ctx.fillStyle=i>7?'#b6b6bc':'#dcbfa7';ctx.fill(path)
    })
   }
   if(showRoute)routeSketch(ctx,project,wells,elapsed,mob||w<970,state.reduced,true)
   ctx.restore()
  }
  const radii=radius.map((r,i)=>displayScale?Math.max(2.8,Math.min(r*.55,r*.11*zoom)):Math.max(r*sizing,i===9?2.4:4))
  if(!displayScale&&mob){radii[3]*=.85;radii[0]*=.91}
  let anchorPin
  if(showRoute)anchorPin=routeSketch(ctx,project,wells,elapsed,mob||w<970,state.reduced)
  if(!displayScale||focused===9){
   const [x,y]=moonArc(ctx,earth[0],earth[1],sizing,ma,!focus&&state.flags.orbits&&state.flags.moon)
   if(!focus&&state.flags.moon)jovianMoons(ctx,positions[5][0],positions[5][1],radii[5],day,jovianPeriods,state.flags.orbits)
   positions[9]=[x,y,earth[2]+Math.sin(ma)*sizing*35]
  }
  let active=focused,box=mob?detailFrame():null
  if(state.group&&groups[active]&&focus>.9){
   labels.forEach(el=>el.hidden=true)
   moonSystem(active,mob,spin,latitude,day,zoom)
   return
  }
  if(active>=15&&active<=26){positions[active]=[w*.5,h*.47,0];radii[active]=0}
  if(active>=0&&positions[active]){
   let center=positions[active]
   const {x:cx,y:cy,r:large}=framing(active,mob)
   let dx=cx-center[0],dy=cy-center[1]
   center[0]+=dx*focus;center[1]+=dy*focus
   radii[active]+=(large-radii[active])*focus
  }
  scene=positions.map(([x,y,z],i)=>({x,y,z,r:radii[i],i})).filter(b=>b.i!==9||state.flags.moon&&!displayScale||active===9)
  zsort=scene.slice().sort((a,b)=>(a.i===active?1e6:a.z)-(b.i===active?1e6:b.z))
  if(!focus)state.overlay?.(ctx,positions,project,mag,day,displayScale,w,h,state.perspective,wells,true)
  for(let b of zsort){
   let {i,x,y,r}=b
   let on=i===active&&focus>.03
   if(!on&&focus>.998||x+r*4<0||x-r*4>w||y<-r*4||y-r*4>h)continue
   ctx.globalAlpha=on?1:1-focus
   const angle=(on?spin:0)+((!on||state.syncSpin)?((day-9997)/days[i]%1)*TAU:0)
   globe(ctx,i,x,y,r,ox-x,oy-y-42*mag,elapsed*1000,on&&focus>.32,angle,on?latitude:0)
   if(i===3&&!focus&&!displayScale&&state.flags.aurora)polarLight(ctx,x,y,r,state.reduced?0:elapsed)
   if(wire&&!focus)meridians(ctx,x,y,r,obliquity[i],angle)
   if(hover===i&&state.index<0){
    ctx.lineWidth=1.25;ctx.strokeStyle='#82f2ffc4';ctx.beginPath();ctx.arc(x,y,r+7,0,TAU);ctx.stroke()
   }
  }
  ctx.globalAlpha=1
  if(!focus)state.overlay?.(ctx,positions,project,mag,day,displayScale,w,h,state.perspective,wells,false)
  let used=[]
  const margin=mob?6:7,lo=mob?bounds.top+17:82,hi=mob?bounds.bottom-17:h-100
  const avoid=[]
  if(!mob){
   avoid.push([w-94,h/2-156,w,h/2+156],[w/2-272,h-140,w/2+272,h])
   if(w>1050&&h>665){
    avoid.push([0,67,Math.max(w*.0265,20)+250,document.getElementById('readings').hidden?132:322],[w-653,65,w,126])
   }
  }
  const obstructed=(x,y,width,height)=>avoid.some(([l,t,r,b])=>x+width/2>l&&x-width/2<r&&y+height/2>t&&y-height/2<b)
  const minX=mob?Math.max(6,bounds.left-5):margin,maxX=mob?Math.min(w-6,bounds.right+5):w-margin
  const priority=showRange&&stacked?[0,8,7,6,5,3,4,1,2,9]:[0,1,2,3,4,5,6,7,8,9]
  if(state.follow>0)priority.unshift(...priority.splice(priority.indexOf(state.follow),1))
  for(let i of priority){
   let tag=labels[i], [x,y]=positions[i], r=radii[i]
   let hide=focus>.1||!state.flags.labels||i===9&&(displayScale||!state.flags.moon||zoom<1.55)||x<-8||x>w+8||y<30||y>h-35
   if(hide){if(!tag.hidden)tag.hidden=true;continue}
   const extended=showRange&&i>0&&i<=8,tall=extended&&stacked
   const tw=tall?Math.max(i>=7?73:65,tagWidth[i]-12):tagWidth[i]+(extended?(i>6?80:73):0)
   const dx=(i===6?2.18:1)*r+6+tw/2,dy=(i===6?1.12:1)*r+(tall?24:mob?16:21)
   const above=(i===7||i===8)?y>oy:i===5&&y<oy||i===0&&portrait
   const dir=above?-1:1,side=x>ox?-1:1
   // Prefer the closest clear slot. Never force a name through another label.
   const slots=extended&&!stacked?[[ -side*dx,0],[side*dx,0],[0,dir*dy],[0,-dir*dy]]:[[0,dir*dy],[0,-dir*dy],[side*dx,0],[-side*dx,0]]
   for(const z of [dir,-dir])for(const k of [side,-side])slots.push([k*(dx-4),z*(dy*.72)])
   for(const z of [dir,-dir]){
    slots.push([0,z*(dy+17)],[side*dx,z*(dy+13)],[-side*dx,z*(dy+13)])
   }
   if(tall&&i===1&&portrait)slots.unshift([dx+21,-19],[dx+36,-21],[dx+52,-22])
   if(tall)for(const k of [-side,side])for(const offset of [18,36,54]){
    slots.push([k*(dx+offset),0],[k*(dx+offset),-22],[k*(dx+offset),22])
   }
   if(!mob||tall)for(const z of [dir,-dir])for(const k of [side,-side])slots.push([k*24,z*(dy+28)],[k*48,z*(dy+50)],[k*dx,z*(dy+55)])
   let spot
   for(const [sx,sy] of slots){
    const u=clamp(x+sx,minX+tw/2,maxX-tw/2),v=clamp(y+sy,lo,hi)
    if(obstructed(u,v,tw,tall?38:28))continue
    if(used.some(([xx,yy,ww])=>Math.abs(xx-u)<(tw+ww)/2+2&&Math.abs(yy-v)<(showRange&&stacked?42:32)))continue
    if(scene.some(b=>Math.abs(u-b.x)<tw/2+b.r*(b.i===6?1.85:1)-.5&&Math.abs(v-b.y)<b.r+(tall?19:12)))continue
    spot=[u,v,tw];break
   }
   if(!spot){if(!tag.hidden)tag.hidden=true;continue}
   if(tag.hidden)tag.hidden=false
   const [center,v]=spot
   // Leader lines make the more distant labels unambiguous on small screens.
   if(tall){
    const a=clamp(x,center-tw/2+3,center+tw/2-3),b=clamp(y,v-17,v+17),d=Math.hypot(a-x,b-y)
    if(d>r+11){
     ctx.strokeStyle='#a2daeb94';ctx.lineWidth=.85;ctx.beginPath()
     ctx.moveTo(x+(a-x)*(r+2)/d,y+(b-y)*(r+2)/d);ctx.lineTo(a,b);ctx.stroke()
    }
   }
   used.push(spot)
   tag.classList.toggle('highlight',hover===i)
   const motion='translate3d('+Math.round(center)+'px,'+Math.round(v)+'px,0) translateX(-50%)'
   if(tag.lastPlacement!==motion){tag.lastPlacement=motion;tag.style.transform=motion}
  }
  if(anchorPin){
   const [x,y]=anchorPin
   let placed=false
   const compactPin=mob||w<=1050
   if(state.flags.labels&&x>0&&x<w&&y>lo-20&&y<hi+20){
    const slots=compactPin?[[0,0]]:[[116,0],[-116,0],[93,-46],[-93,-46],[0,-58],[0,58]]
    for(const [dx,dy] of slots){
     const u=x+dx,v=y+dy,tw=compactPin?36:172
     if(u<tw/2+8||u>w-tw/2-8||v<lo+9||v>hi-10||obstructed(u,v,tw,50))continue
     if(!compactPin&&used.some(([xx,yy,ww])=>Math.abs(xx-u)<(tw+ww)*.5+4&&Math.abs(yy-v)<42))continue
     if(compactPin&&used.some(([xx,yy,ww])=>Math.abs(xx-u)<ww/2+10&&Math.abs(yy-v)<(showRange?33:25)))continue
     if(scene.some(b=>Math.abs(u-b.x)<tw/2+b.r*(b.i===6?2:1)&&Math.abs(v-b.y)<b.r+(compactPin?12:24)))continue
     const motion='translate3d('+Math.round(u)+'px,'+Math.round(v)+'px,0) translate(-50%,-50%)'
     if(pin.lastPlacement!==motion){pin.lastPlacement=motion;pin.style.transform=motion}
     if(!compactPin){
      ctx.strokeStyle='#92e6f998';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
     }
     placed=true;break
    }
   }
   if(pin.hidden===placed)pin.hidden=!placed
  }
  if(state.index<0&&fly===0)focused=-1
  state.showCraft?.(time,focus,spin,latitude,zoom,mob,box)
 }
 const moonLabels=document.getElementById('moonLabels')
 function moonSystem(i,mob,angle,lat,day,zoom){
  const box=mob?detailFrame():null
  const ids=groups[i],cX=mob?box.x:(w-Math.min(398,Math.max(320,w*.29)))*.529,cY=mob?box.y:h*.47
  let R=(mob?Math.min(box.width*.445,box.height*.48):Math.min((w-405)*.427,h*.363))*zoom
  let tilt=Math.sin(clamp(.62+lat,-1.55,1.55)),rot=-.16
  let placed=[]
  let arr=[{id:i,x:cX,y:cY,r:R*(i===6?.176:.245),z:0}]
  for(let [j,id] of ids.entries()){
   let a=(day/satellites[id][1]%1)*TAU+j+angle
   let q=R*(ids.length===1?.85:.49+.5*j/(ids.length-1))
   if(state.flags.orbits){
    ctx.beginPath();ctx.ellipse(cX,cY,q,Math.abs(q*tilt),rot,0,TAU);ctx.strokeStyle='#aad2f77d';ctx.lineWidth=1;ctx.stroke()
   }
   let x=cos(a)*q,y=sin(a)*q*tilt
   let X=cX+x*cos(rot)-y*sin(rot),Y=cY+x*sin(rot)+y*cos(rot),r=R*(id===21?.029:.052)
   arr.push({id,x:X,y:Y,r,z:sin(a)})
   let el=moonLabels.children[j]
   if(el){
    let nameW=world[id].length*7.7+19,sgn=Y>cY?1:-1
    let candidates=[[X,Y+sgn*(r+17)],[X+nameW*.5+r+6,Y],[X-nameW*.5-r-6,Y],[X,Y-sgn*(r+17)]]
    let target=candidates.find(([xx,yy])=>xx>nameW/2&&xx<w-nameW/2&&yy>(mob?bounds.detailTop+14:85)&&yy<(mob?bounds.detailBottom-14:h-110)&&!placed.some(([px,py,pw])=>Math.abs(yy-py)<24&&Math.abs(xx-px)<(nameW+pw)*.5))
    el.hidden=!target||!state.flags.labels
    if(target){el.style.left=target[0]+'px';el.style.top=target[1]+'px';placed.push([...target,nameW])}
   }
  }
  zsort=arr.sort((a,b)=>a.z-b.z).map(b=>({...b,i:b.id}))
  for(let b of zsort)globe(ctx,b.i,b.x,b.y,b.r,1,-1,0,true,day/days[b.i]*TAU+angle,0)
 }
 function hit(x,y){return zsort.slice().reverse().find(b=>Math.hypot(b.x-x,b.y-y)<Math.max(22,b.r+6))?.i??-1}
 const area=document.getElementById('space'),ptrs=new Map()
 let anchor,dragging=false,gesture=0
 area.onpointerdown=e=>{
  // A phone drag or pinch may start on a planet name.
  const label=e.target.closest('button')
  if(label&&e.pointerType!=='touch')return
  ptrs.set(e.pointerId,[e.clientX,e.clientY]);(label||area).setPointerCapture(e.pointerId)
  anchor=[e.clientX,e.clientY];dragging=ptrs.size>1;gesture=0;snap=null;hover=-1
  area.classList.add('dragging')
 }
 area.onpointermove=e=>{
  let old=ptrs.get(e.pointerId),x=e.clientX,y=e.clientY
  if(!old){
   if(e.target.closest('button'))return
   hover=state.index<0?hit(x,y):-1;area.style.cursor=hover>=0?'pointer':'grab';return
  }
  ptrs.set(e.pointerId,[x,y])
  if(ptrs.size>1){
   const [a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1])
   if(gesture)scaleBy(d/gesture)
   gesture=d;dragging=true;return
  }
  let dx=x-old[0],dy=y-old[1]
  if(Math.hypot(x-anchor[0],y-anchor[1])>3)dragging=true
  if(!dragging)return
  if(worldIds.includes(state.index)&&!state.group){
   const tilt=obliquity[state.index],sensitivity=clamp(1.6/framing(state.index,compact()).r,.003,.016)
   spin=(spin-(dx*cos(tilt)+dy*sin(tilt))*sensitivity)%TAU
   latitude=(latitude+(dx*sin(tilt)-dy*cos(tilt))*sensitivity)%TAU
  }else if(state.index>=0){spin-=dx*.008;latitude=state.index===14?clamp(latitude+dy*.007,-1.47,1.47):(latitude+dy*.007)%TAU}
  else if(e.shiftKey||e.buttons===2){panX+=dx;panY+=dy}
  else{defaultView=false;yaw+=(portraitDir()?dy:dx)*.006;elev+=(portraitDir()?-dx:dy)*.006}
 }
 function portraitDir(){return h>w*1.12}
 area.onpointerup=e=>{
  if(!ptrs.has(e.pointerId))return
  ptrs.delete(e.pointerId)
  if(!ptrs.size)area.classList.remove('dragging')
  if(!e.target.closest('button')&&!dragging&&(state.index<0||state.group)){let i=hit(e.clientX,e.clientY);if(i>=0)choose(i)}
 }
 area.addEventListener('click',e=>{
  if(e.pointerType==='touch'&&dragging&&e.target.closest('button')){e.stopPropagation();e.preventDefault()}
 },true)
 area.onpointercancel=area.onlostpointercapture=e=>{ptrs.delete(e.pointerId);area.classList.remove('dragging')}
 area.oncontextmenu=e=>e.preventDefault()
 function scaleBy(k){state.zoom=clamp(state.zoom*k,state.index<0?.42:.45,state.index<0?8:2.85)}
 area.addEventListener('wheel',e=>{e.preventDefault();scaleBy(Math.exp(-clamp(e.deltaY,-240,240)*.0018))},{passive:false})
 return {frame,scaleBy,
  snapshot(){return {yaw,elev,panX,panY,zoom,roll,spin,latitude,fly,focus,focused,defaultView,displayScale}},
  restore(o){({yaw,elev,panX,panY,zoom,roll,spin,latitude,fly,focus,focused,defaultView,displayScale}=o);snap=null;version++},
  spinView(v){spinning=v},
  distances(v){displayScale=v;state.zoom=1},
  vantage(a){
   defaultView=false
   const portrait=portraitDir()
   const base=portrait?Math.min((h-165)/1440,(w-20)/620):Math.min(w/1450,(h-(compact()?95:0))/890)
   const available=portrait?w-38:h-(compact()?155:226)
   state.zoom=!compact()&&Math.abs(sin(a))>.98?clamp(available/(base*1490),.42,1):1
   snap={y:yaw,e:elev+Math.atan2(sin(a-elev),cos(a-elev))}
  },
  pose(){return {yaw,elev,x:panX/w,y:panY/h,z:state.zoom,displayScale}},
  setPose(o){defaultView=false;yaw=o.yaw;elev=o.elev;panX=w*o.x;panY=h*o.y;zoom=state.zoom=o.z;displayScale=o.displayScale;snap=null},
  refresh(){version++},
  capture(){
   const shot=surface(canvas.width,canvas.height),c=shot.getContext('2d')
   c.drawImage(back,0,0);if(!beltLayer.hidden)c.drawImage(beltLayer,0,0);c.drawImage(canvas,0,0)
   c.scale(canvas.width/w,canvas.height/h)
   c.font="15px Roboto,Arial";c.textAlign="center";c.fillStyle="white";c.shadowBlur=5;c.shadowColor="#000"
   labels.forEach(l=>{if(!l.hidden){let b=l.getBoundingClientRect();c.fillText(l.firstChild.textContent+(l.querySelector('.rangeAU')?.textContent?' · '+l.lastChild.textContent:''),b.x+b.width/2,b.y+b.height/2+5)}})
   c.textAlign='left';c.fillText('ORRERY   /   '+new Date(state.date).toISOString().slice(0,10)+'   /   '+(displayScale?'Linear distances':'Illustrative scale'),25,h-22)
   shot.toBlob(blob=>{let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Orrery.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)})
  },angle:a=>{latitude=a;spin=0;snap=null},reset:(top=false)=>{defaultView=!top;yaw=initialAngle+Math.atan2(sin(yaw-initialAngle),cos(yaw-initialAngle));elev=Math.atan2(sin(elev),cos(elev));snap={y:initialAngle,e:top?PI/2:homeTilt};state.zoom=top&&!compact()?clamp((portraitDir()?w-38:h-215)/Math.max(1,1490*(portraitDir()?Math.min((h-165)/1440,(w-20)/620):Math.min(w/1450,h/890))),.42,1):1},focus:i=>{state.zoom=zoom=1;snap=null;hover=-1;delete canvas.dataset.renderer;spin=0;latitude=0;if(i>=0){focused=i;fly=worldIds.includes(i)&&(last===0||state.reduced||focus===1)?1:0}state.index=i},getOrbit:()=>yaw,turn:(x,y)=>{snap=null;if(state.index>=0){spin+=x;latitude=state.index===14?clamp(latitude+y,-1.45,1.45):latitude+y}else{defaultView=false;yaw+=x;elev+=y}}}
}
