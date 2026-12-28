// An illustrative spiral disk. Particle colors stand for stellar populations and gas.
let seed=7153,stars
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const gaussian=()=>rnd()+rnd()+rnd()+rnd()-2
const PI=Math.PI
function field(){
 const pts=[]
 const add=(x,y,z,r,g,b,p)=>pts.push(x,y,z,r*p,g*p,b*p)
 for(let i=0;i<51000;i++){
  const s=.028+Math.pow(rnd(),2)*.31
  add(gaussian()*s,gaussian()*s,gaussian()*s*.55,255,184,96,.018+.17*rnd()**4)
 }
 for(let i=0;i<95000;i++){
  let a=rnd()*PI*2,r=Math.sqrt(rnd())*(.4+.68*rnd())
  add(Math.cos(a)*r,Math.sin(a)*r,gaussian()*.043,186,202,255,(.07+.5*rnd()**5)*(1-.7*r))
 }
 for(let i=0;i<3700;i++){
  const r=.105+.84*(.55*rnd()+.45*rnd()),arm=i%4
  const arc=arm*PI*.5-3.9*Math.log(r+.12)+.08*Math.sin(31*r+arm*4)+gaussian()*.105+(arm%2===1?.2:0)
  let x=r*Math.cos(arc),y=r*Math.sin(arc),z=gaussian()*.01,spread=.004+.05*rnd()
  let pink=rnd()<.078,ice=rnd()>.75
  const count=arm%2===1?20:55
  for(let j=0;j<count;j++){
   let f=(.033+.46*rnd()**5)*(.42+r*.98)
   let u=x+gaussian()*spread,v=y+gaussian()*spread,h=z+gaussian()*spread*.55
   if(pink)add(u,v,h,255,78,155,f*1.5)
   else if(ice)add(u,v,h,190,233,255,f)
   else add(u,v,h,79,140,255,f)
  }
 }
 return Float32Array.from(pts)
}
export function spiralField(){return stars??=field()}
export function model(){
 spiralField()
 const host=document.getElementById('craft')
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{desynchronized:true})
 let tmp=document.createElement('canvas'),work=tmp.getContext('2d'),raw,last='',before=0
 return function draw(time,alpha,spin,lat,zoom,mob,box){
  if(host.firstChild!==canvas)host.replaceChildren(canvas)
  canvas.style.mixBlendMode="screen";canvas.style.opacity=alpha
  const w=innerWidth,h=innerHeight
  const key=[spin,lat,zoom,w,h,window.maxDetail].join(',')
  if(key===last)return
  before=time;last=key
  let x=mob?w*.5:(w-Math.min(398,Math.max(320,w*.29)))*.538,y=mob?(h*.61+5)*.5:h*.47
  let size=mob?Math.min(w*1.07,Math.max(130,h*.61-148)):Math.min(w-410,h*.92)
  if(box){x=box.x;y=box.y;size=Math.min(box.width*1.07,box.height*1.18)}
  let n=window.maxDetail?(mob?912:1360):(mob?660:960)
  if(!raw||n!==canvas.width){
   canvas.width=canvas.height=tmp.width=tmp.height=n;raw=work.createImageData(n,n)
  }
  canvas.style.width=canvas.style.height=size+'px'
  canvas.style.left=(x-size*.5)+'px';canvas.style.top=(y-size*.5)+'px'
  const D=raw.data;D.fill(0)
  let s=Math.sin(spin),c=Math.cos(spin),e=Math.sin(.61+lat),t=Math.cos(.61+lat),mag=n*.49*zoom,amp=Math.min(1.7,zoom**1.35)*n/820*(.54+.46*Math.min(1,Math.abs(e)*2.5))
  for(let j=0;j<stars.length;j+=6){
   const u=(stars[j]*c-stars[j+1]*s),v=(stars[j]*s+stars[j+1]*c)*e+stars[j+2]*t
   let X=n*.5+mag*(u*.964+v*.266),Y=n*.5+mag*(v*.964-u*.266)
   if(X<1||X>=n-1||Y<1||Y>=n-1)continue
   let a=X|0,b=Y|0,k=(b*n+a)*4,fx=X-a,fy=Y-b
   let f=amp*Math.min(1,a/40,b/40,(n-a)/40,(n-b)/40)
   for(let q=0;q<3;q++,k++){
    const value=stars[j+3+q]*f
    D[k]+=value*(1-fx)*(1-fy);D[k+4]+=value*fx*(1-fy)
    D[k+n*4]+=value*(1-fx)*fy;D[k+n*4+4]+=value*fx*fy
   }
  }
  for(let k=3;k<D.length;k+=4){
   let v=Math.max(D[k-3],D[k-2],D[k-1]);if(!v)continue
   D[k]=v
   const a=255/v
   D[k-1]*=a;D[k-2]*=a;D[k-3]*=a
  }
  work.putImageData(raw,0,0)
  ctx.clearRect(0,0,n,n);ctx.globalCompositeOperation='lighter'
  for(const [blur,opacity] of [[18,.79],[4,.85],[0,1]]){
   ctx.filter=blur?'blur('+blur+'px)':'none';ctx.globalAlpha=opacity;ctx.drawImage(tmp,0,0)
  }
  ctx.globalCompositeOperation='source-over'
  ctx.filter='none';ctx.globalAlpha=1
 }
}
