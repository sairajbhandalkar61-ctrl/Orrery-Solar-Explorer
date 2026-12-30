// Original illustrative surfaces. These are procedural visual cues, not observations.
const TAU=Math.PI*2
function hash(s){
 let x=31
 for(const c of s)x=(Math.imul(x,16777619)^c.charCodeAt(0))>>>0
 return x
}
const palettes=[
 ['#3f4653','#8796a3','#c1cdd4'],['#85412b','#cf855a','#ffe3bc'],
 ['#796058','#cb9d7f','#f5d6af'],['#304453','#5688a0','#c7eee9'],
 ['#733e19','#d28443','#ffe9b0'],['#405570','#70849f','#f2f3ed']
]
export function starColor(temp){
 return !temp?'#ffdfa9':temp<3300?'#ff884c':temp<4700?'#ffb361':temp<6000?'#ffda86':temp<7500?'#fff8de':'#b4d7ff'
}
export function planetColors(world){
 const h=hash(world.name)
 return palettes[world.teq>1300?1:h%palettes.length]
}
function rgb(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
function gradient(ctx,x,y,r,stops){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 stops.forEach(([p,color])=>g.addColorStop(p,color))
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
export function sprite(body,star=false){
 const seed=hash(body.name),gas=body.radius>3
 const tint=starColor(body.temp)
 const [dark,mid,bright]=(star?['#a73b15',tint,'#fffee4']:planetColors(body)).map(rgb)
 const canvas=document.createElement('canvas'),n=star?256:128
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(n,n),D=pixels.data
 let random=seed
 const rnd=()=>((random=Math.imul(random,1664525)+1013904223>>>0)/4294967296)
 const noise=Float32Array.from({length:65536},rnd)
 function field(u,v){
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const k=(i&255)+((j&255)<<8)
  return ((1-a)*noise[k]+a*noise[(k+1)&65535])*(1-b)+((1-a)*noise[(k+256)&65535]+a*noise[(k+257)&65535])*b
 }
 for(let i=0;i<n*n;i++){
  const x=2*((i%n)+.5)/n-1,y=2*(Math.floor(i/n)+.5)/n-1
  const z2=1-x*x-y*y
  if(z2<0)continue
  const z=Math.sqrt(z2),u=Math.atan2(x,z)*5,v=Math.asin(y)*5
  let a=0
  for(let j=1;j<=64;j*=2)a+=(field(u*j,v*j)-.5)/j**.58
  let t=.46+.76*a
  if(star)t=.68+.4*a+.28*(field(u*16,v*16)-.5)+.21*(rnd()-.5)
  else if(gas){
   const q=v+.34*a+.13*Math.sin(1.1*u+v)
   t=.45+.49*a+.24*Math.sin(q*6+seed%99)+.14*Math.sin(q*18)+.06*Math.sin(q*45)
  }else t+=.18*(rnd()-.5)+.24*field(u*6,v*6)
  t=Math.min(.999,Math.max(.001,t))
  const lo=t<.5?dark:mid,hi=t<.5?mid:bright,m=t*2%1
  for(let j=0;j<3;j++)D[4*i+j]=(lo[j]*(1-m)+hi[j]*m)*(star?.78+z*.35:1)+Math.pow(1-z,4)*90
  D[4*i+3]=Math.min(255,255*z2*n/3)
 }
 ctx.putImageData(pixels,0,0)
 return (out,x,y,r,angle)=>{
  if(star)gradient(out,x,y,5*r,[[0,tint],[.2,tint+'a9'],[.27,tint+'55'],[.48,tint+'1d'],[1,tint+'00']])
  out.save()
  out.translate(x,y);out.rotate(angle)
  out.drawImage(canvas,-r,-r,2*r,2*r)
  out.beginPath();out.arc(0,0,r,0,TAU);out.clip()
  if(!star){
   const g=out.createRadialGradient(-r*.72,0,.02*r,-r*.84,0,r*1.85)
   for(const [p,c] of [[0,'#fffad830'],[.24,'#fff4db05'],[.44,'#09090c24'],[.62,'#030309c0'],[1,'#010207f5']])g.addColorStop(p,c)
   out.fillStyle=g;out.fillRect(-r,-r,2*r,2*r)
   // Soft fill from the unlit hemisphere. These catalog worlds have no
   // measured surface maps, so give them a diffuse, illustrative sheen.
   gradient(out,-.48*r,-.08*r,r*.72,[[0,gas?'#fff5cf34':'#fff2ce1a'],[.52,'#ffe8d10d'],[1,'#ffe6d000']])
   gradient(out,0,0,r,[[0,'#ffffff00'],[.83,'#bef3ff00'],[.96,'#bfdcff17'],[1,'#e6faff64']])
  }else gradient(out,0,0,r,[[0,'#ffda8a0c'],[.93,'#ffffd209'],[1,'#ffffbeb8']])
  out.restore()
 }
}
