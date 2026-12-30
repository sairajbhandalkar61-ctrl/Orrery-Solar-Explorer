// An optically thin stellar population and a clumpy, absorbing dust lane.
// Coordinates are measured in disk radii. Maps live in the disk frame so
// changing the line of sight never regenerates the noise.
import {hdrSky} from './radiance.js?v=16'
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=t=>t*t*(3-2*t)
const sq=x=>x*x
export function cloudNoise(seed){
 const table=Float32Array.from({length:65536},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5)
 return (x,y)=>{
  const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
  const i=a&255,j=(a+1)&255,k=(b&255)<<8,m=((b+1)&255)<<8
  return (1-v)*(table[i+k]*(1-u)+u*table[j+k])+v*(table[i+m]*(1-u)+u*table[j+m])
 }
}
export function spiralLight(size,second=false){
 const pixels=size*size,rgba=new Uint8ClampedArray(pixels*4)
 const height=new Float32Array(pixels),density=new Float32Array(pixels)
 const old=new Float32Array(pixels),blue=new Float32Array(pixels)
 const dust=new Float32Array(pixels),pink=new Float32Array(pixels)
 const noise=cloudNoise(second?184:4536)
 const bars=second?.81:-1.02,ca=Math.cos(bars),sa=Math.sin(bars)
 const pitch=second?3.17:3.72
 const sky=hdrSky().values
 for(let j=0;j<size;j++){
  const y=((j+.5)/size-.5)*2.22
  for(let i=0;i<size;i++){
   const x=((i+.5)/size-.5)*2.22,k=j*size+i
   const r=Math.sqrt(x*x+y*y)
   if(r>1.1)continue
   const a=Math.atan2(y,x),u=x*ca+y*sa,v=y*ca-x*sa
   // Spiral coordinates stretch turbulence along the direction of rotation.
   const w=a-pitch*Math.log(Math.max(.10,r)/.192)-bars
   const l=r*Math.cos(w),m=r*Math.sin(w)
   const long=noise(l*6,m*6),puff=noise(10*x,10*y)
   const twist=.095*Math.sin(r*22)*Math.cos(w)+.026*Math.cos(51*r)
   const z=w-twist-.32*long-.33*puff-.11*noise(45*l,45*m)-.15*noise(33*x,33*y)-.09*noise(63*x,63*y)
   const branch=Math.sin(z),spur=Math.cos(z+.15+.32*noise(x*5,y*5))
   const inner=smooth(sat((r-.185)/.10)),edge=smooth(sat((1.086-r+.14*puff)/.31))
   const ridge=Math.exp(-sq(branch/.322))+.53*Math.exp(-sq(spur/.20))*(1.1+long)
   const broad=Math.exp(-sq(branch/.48))+.45*Math.exp(-sq(spur/.39))
   const lane=Math.exp(-sq((Math.sin(z+.31+.10*noise(24*x,24*y)))/.104))+.52*Math.exp(-sq(Math.cos(z+.31)/.092))
   const A=x*25+long*1.3,B=y*25+puff*1.3
   const clouds=.68*noise(l*27,m*27)+.52*noise(A,B)+.39*noise(B*2.3,-A*2.3)
      +.31*noise(l*113,m*113)+.24*noise(A*7.9,B*7.9)+.20*noise(x*420,y*420)
   const fine=noise(750*x,750*y)
   const filaments=1.87*clouds+.76*puff+.51*long+.48*fine+.35*noise(155*x,155*y)
   const patches=Math.max(.09,1+filaments)
   const disk=edge*inner*(1.13-.59*r)
   const knot=1.18*ridge+.23*broad
   blue[k]=disk*knot**.9*patches**1.9
   density[k]=disk*(.22+.87*broad+.6*ridge)
   const bulb=1.22*Math.exp(-r*14)+.29*Math.exp(-r*5.7)
   const bar=1.28*Math.exp(-sq(u/.235)-sq(v/(.03+.019*Math.abs(u))))*(1+.66*clouds+.22*fine)
   old[k]=edge*(bulb+bar+.064*sat(1-r))*Math.max(.18,1+.61*filaments)
   const absorbing=(.18+.9*lane+.4*ridge)*disk+.62*Math.exp(-sq((r-.187)/.128))
   dust[k]=absorbing*Math.max(.03,1+2.1*noise(29*l+4,29*m)+1.72*clouds+.7*long+1.63*noise(x*18,y*18)+.4*fine)
   height[k]=.68*dust[k]+.32*blue[k]
   pink[k]=disk*ridge*Math.max(0,noise(x*42,y*42)+.51*noise(l*53,m*53)+.33*noise(x*212,y*212)-.34)**2*17
  }
 }
 // Bake a tangent normal, roughness and ambient occlusion from the density.
 // GGX highlights belong to scattering dust. The stars emit their own light.
 const step=Math.max(2,Math.round(size*.005))
 for(let y=step;y<size-step;y++)for(let x=step;x<size-step;x++){
  const i=y*size+x,j=i*4
  if(old[i]+density[i]<.001)continue
  const h=height[i],nx=(height[i-1]-height[i+1])*1.42,ny=(height[i-size]-height[i+size])*1.42
  const nz=1/Math.sqrt(1+nx*nx+ny*ny)
  const bowl=(height[i-step]+height[i+step]+height[i-step*size]+height[i+step*size])*.25-h
  const ao=1/(1+1.4*Math.max(0,bowl))
  const X=x-size*.5,Y=y-size*.5,L=1/Math.sqrt(1+X*X+Y*Y)
  const facing=-(X*nx+Y*ny)*L
  const ndl=sat((.62+.78*facing)*nz)
  const ndh=sat((.90+.436*facing)*nz)
  const rough=.46+.43*sat(dust[i]*.64),alpha=rough**4
  const D=alpha/(Math.PI*sq(1+(alpha-1)*ndh*ndh))
  const mask=sq(1+rough)*.125
  const vis=1/((ndl*(1-mask)+mask)*(nz*(1-mask)+mask))
  const specular=.04*D*vis*.25
  const skyIndex=((y*256/size|0)*512+(x*512/size|0))*4
  const ambient=.46+Math.min(.11,sky[skyIndex]*2.8)
  const soft=1/(1+Math.max(0,height[i-step*size-step]-h)*.81)
  const lighting=(ambient+(.72+specular)*ndl*soft)*ao
  const gas=blue[i]*(.40+.60*lighting),dustLight=density[i]*lighting
  const ruby=pink[i],bulge=old[i],depth=dust[i]
  // Dust reddens the transmitted light. Exponential fit rolls off the bright
  // central bar without bleaching the fainter blue outskirts.
  const red=(bulge+.155*gas+.064*dustLight+.91*ruby)*Math.exp(-depth*.71)
  const green=(bulge*.776+.178*gas+.081*dustLight+.112*ruby)*Math.exp(-depth*.92)
  const cyan=(bulge*.584+.234*gas+.109*dustLight+.257*ruby)*Math.exp(-depth*1.07)
  rgba[j]=255*(1-Math.exp(-red*1.28))
  rgba[j+1]=255*(1-Math.exp(-green*1.28))
  rgba[j+2]=255*(1-Math.exp(-cyan*1.28))
  rgba[j+3]=255
 }
 return rgba
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=({data:{size,second}})=>{
  const image=spiralLight(size,second)
  self.postMessage(image,[image.buffer])
 }
}
