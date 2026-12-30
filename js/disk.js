// Backwards null rays. Length unit = Schwarzschild radius. The spherical
// lens has no spin. Disk material follows an illustrative Keplerian flow.
export const PI=Math.PI, TAU=2*PI, critical=Math.sqrt(27)/2
export const columns=2048, turns=256, rows=3*turns+1
export const width=512,height=448
export const clamp=x=>Math.min(1,Math.max(0,x))
const step=PI/turns
const accel=u=>1.5*u*u-u
let cache

// Concentrate samples near the unstable photon orbit. RG8 gives interpolated
// 16-bit inverse radii without optional floating point texture extensions.
export function rayIndex(b){
 return b<2.48?b*512/2.48:b<2.92?512+(b-2.48)*512/.44:1024+(b-2.92)*1023/12.08
}
function rays(){
 const lut=new Uint8Array(columns*rows*2)
 for(let i=1;i<columns;i++){
  const b=i<512?2.48*i/512:i<1024?2.48+.44*(i-512)/512:2.92+12.08*(i-1024)/1023
  let u=0,v=1/b
  for(let j=1;j<rows;j++){
   const k=2*(j*columns+i)
   if(u<1){
    // Two leapfrog substeps per table interval.
    for(let it=0;it<2;it++){
     v+=step*.25*accel(u);u+=v*step*.5;v+=step*.25*accel(u)
    }
    if(u<=0)break
   }
   const packed=Math.round(65535*Math.min(1,u))
   lut[k]=packed>>>8;lut[k+1]=packed&255
  }
 }
 return lut
}

export function inverse(lut,x,y){
 const i=Math.min(columns-2,Math.floor(x)),j=Math.min(rows-2,Math.floor(y))
 const k=2*(j*columns+i),l=k+2*columns
 const a=(lut[k]*256+lut[k+1])*(1-x+i)+(lut[k+2]*256+lut[k+3])*(x-i)
 const b=(lut[l]*256+lut[l+1])*(1-x+i)+(lut[l+2]*256+lut[l+3])*(x-i)
 return (a+(b-a)*(y-j))/65535
}

// Seamless, stretched density waves with a few hotter knots. The texture is
// generated once and also used by the Canvas renderer on phones without GL.
function gas(){
 let seed=43016
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const nm=Float32Array.from({length:65536},random)
 function noise(x,y){
  const a=Math.floor(x),b=Math.floor(y)
  x-=a;y-=b;x*=x*(3-2*x);y*=y*(3-2*y)
  const i=a&255,j=(a+1)&255,k=(b&255)*256,l=((b+1)&255)*256
  return (nm[i+k]*(1-x)+nm[j+k]*x)*(1-y)+(nm[i+l]*(1-x)+nm[j+l]*x)*y
 }
 const field=new Uint8Array(width*height)
 for(let j=0;j<height;j++){
  const z=j/height,ring=noise(46,j*.54)*.55+noise(11,j*.17)*.45
  for(let i=0;i<width;i++){
   const angle=i*TAU/width+7*Math.log1p(2*z)
   const x=Math.cos(angle),y=Math.sin(angle)
   const cloud=noise(33+1.8*x,38+y*1.8+j*.017)
   const r=j+6*cloud+2.4*noise(12+x*3,12+y*3+j*.046)+1.5*noise(19+x*13,11+y*13+j*.091)
   const broad=noise(x*3+40,y*3+52+r*.064)
   const line=noise(71+6*x,48+y*6+r*.36)
   const detail=noise(64+x*19,80+y*19+r*.95)
   const turbulence=cloud*.244+broad*.238+ring*.108+line*.247+detail*.163
   const filament=Math.sin(r*1.45+3*angle+3*broad)
   const arc=Math.max(0,Math.cos(2*angle+z*2.1))**6
   field[j*width+i]=Math.round(255*clamp(.435+1.72*(turbulence-.5)+.058*filament+.203*arc+.028*(random()-.5)))
  }
 }
 return field
}

export function tables(){
 return cache??={lut:rays(),field:gas()}
}

// Bound drawing buffers to the visible part of the lens. Keep the same
// physical camera when quality changes and allow zoom to crop intentionally.
export function framing(W,H,box,cinema,mob,zoom,approach){
 const panel=cinema||mob?0:Math.min(398,Math.max(320,W*.29))
 const frame=box&&!cinema?box:{x:(W-panel)*.5,y:H*(cinema?.49:.47),width:W-panel,height:H}
 const size=Math.min(frame.width/(mob?16.4:18.6),frame.height*(cinema?.065:box?.078:.061))
 const rad=Math.max(.5,size*zoom*(1+1.9*approach**2))
 return {cx:frame.x,cy:frame.y,rad}
}
