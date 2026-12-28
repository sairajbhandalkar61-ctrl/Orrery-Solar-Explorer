// Backward null-ray tracing, with lengths measured in Schwarzschild radii.
// Each impact parameter has one radial trajectory, independent of inclination.
// The disk rotates. The lens is a spherically symmetric, non-spinning mass.
const TAU=2*Math.PI, PI=Math.PI,crit=Math.sqrt(27)/2
const N=576, stride=N*3, step=PI/N,steps=3800
const rad=new Float32Array(steps*stride)
const exit=new Float32Array(steps)
const sat=x=>Math.min(1,Math.max(0,x))
const accel=u=>1.5*u*u-u
function trace(){
 for(let i=1;i<steps;i++){
  let u=0,v=250/i
  for(let j=1;j<stride;j++){
   v+=step*.5*accel(u);u+=v*step;v+=step*.5*accel(u)
   if(u>=1)break
   if(u<=0){exit[i]=j*step-u/v-PI;break}
   rad[i*stride+j]=u
  }
 }
}
function inverse(i,a){
 let q=i*stride+a|0,f=a%1
 return rad[q]+(rad[q+1]-rad[q])*f
}
const L=1024,M=670,field=new Float32Array(L*M),palette=new Uint8ClampedArray(4096*3)
let seed=43016
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
let nm=Float32Array.from({length:65536},()=>rand())
function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y)
 x-=a;y-=b;x*=x*(3-2*x);y*=y*(3-2*y)
 let i=a&255,j=(a+1)&255,k=(b&255)*256,l=((b+1)&255)*256
 return (nm[i+k]*(1-x)+nm[j+k]*x)*(1-y)+(nm[i+l]*(1-x)+nm[j+l]*x)*y
}
function gas(){
 for(let i=0;i<4096;i++){
  const t=i/770
  palette[i*3]=272*(1-Math.exp(-t*2.75))
  palette[i*3+1]=255*(1-Math.exp(-t*1.13))
  palette[i*3+2]=247*(1-Math.exp(-t*t*.28))
 }
 for(let r=0;r<M;r++){
  const f=r/M
  let ring=noise(16,r*.47)*.47+noise(14,r*.09)*.34+noise(9,r*.033)*.38
  for(let t=0;t<L;t++){
   let a=t/L*TAU+f*8,x=Math.sin(a),y=Math.cos(a)
   let l=noise(12+x*3,12+y*3+r*.07),q=r*.74+l*3
   let clumps=noise(42+x*7,70+y*7+q*.16)*.61+noise(71+x*23,40+y*23+q*.34)*.31+noise(100+x*46,80+y*46+q)*.22
   let power=(ring*.75+l*.33+clumps*.86+rand()*.09)
   field[r*L+t]=power*power*.78
  }
 }
}
let setup=false
function surface(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
export function model(settings){
 if(!setup){gas();trace();setup=true}
 const holder=settings.target||document.querySelector('#craft'),canvas=surface(1,1),ctx=canvas.getContext('2d',{desynchronized:true})
 const temp=surface(1,1),tempCtx=temp.getContext('2d')
 const gasLayer=surface(1,1),gasCtx=gasLayer.getContext('2d')
 const bloom=surface(1,1),bctx=bloom.getContext('2d'),soft=surface(1,1),sctx=soft.getContext('2d')
 let w,h,n,cx,cy,pixel,buf,base,loc,row,start,power,count=0,prev='',prevTime=0,age=0,oldPhase=0,oldTilt=0,movingUntil=0
 const offset=new Int32Array(M)
 function init(W,H,X,Y,size,dpr){
  w=Math.round(W*dpr);h=Math.round(H*dpr);cx=X*dpr;cy=Y*dpr;pixel=size*dpr
  if(canvas.width===w&&canvas.height===h&&buf)return
  for(let c of [canvas,temp,gasLayer]){c.width=w;c.height=h}
  canvas.style.width=W+'px';canvas.style.height=H+'px'
  soft.width=bloom.width=w>>2;soft.height=bloom.height=h>>2
  n=w*h;buf=gasCtx.createImageData(w,h);base=tempCtx.createImageData(w,h)
  loc=new Uint32Array(n);row=new Uint16Array(n);start=new Int32Array(n);power=new Float32Array(n)
 }
 function prepare(tilt,lens){
  const st=Math.sin(tilt),ct=Math.cos(tilt),cos=.9968,sin=.07991
  const sky=base.data
  count=0;buf.data.fill(0);sky.fill(0)
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
   let u=(x-cx)/pixel,v=(cy-y)/pixel,b=Math.sqrt(u*u+v*v)+1e-6
   if(b>15)continue
   let X=(u*cos+v*sin)/b,Y=(v*cos-u*sin)/b
   let bi=Math.round(b*250)
   // Near and far disk crossings. Rays that enter the horizon terminate.
   let a=Math.atan2(st,-Y*ct)
   let r=0,order=0
   if(lens){
    for(let j=0;j<3;j++){
     let inv=inverse(bi,a/step+j*N)
     if(inv>=1/13&&inv<=1/3){r=1/inv;order=j;break}
    }
   }else if(b>1){r=b/Math.sin(a)}
   if(lens&&b<crit||!lens&&b<1)sky[k+3]=255
   else if(lens){
    // A distant, sparse sky of point sources. Deflection remaps the source angles.
    let theta=b*.036-exit[bi],q=Math.sin(theta)*408
    let sx=X*q,sy=Y*q,ax=Math.floor(sx),ay=Math.floor(sy)
    let rnd=(Math.imul(ax,16237839)^Math.imul(ay,5495421))>>>0
    rnd=Math.imul(rnd^(rnd>>>16),123459391)>>>0
    if(rnd%191===1){
     let star=1-((sx-ax-.5)**2+(sy-ay-.5)**2)*3.6
     sky[k]=197;sky[k+1]=216;sky[k+2]=255;sky[k+3]=star*142*sat((14-b)*.21)
    }else sky[k+3]=165*sat((10-b)*.18)
   }
   if(lens&&Math.abs(b-crit)<.041){
    let f=Math.exp(-Math.abs(b-crit)*126)
    sky[k]=255*f;sky[k+1]=212*f;sky[k+2]=155*f;sky[k+3]=255
   }
   if(r<3||r>=13)continue
   let phi=Math.atan2(Y*st*Math.sin(a)-ct*Math.cos(a),X*Math.sin(a))+order*PI
   let z=(r-3)/10
   let d=Math.min(M-1,Math.floor(z*M))
   // Approximate beaming and thermal emission. No fitted observational spectrum.
   let beam=1-.49*ct*Math.cos(phi)*Math.sqrt(3/r)
   let brightness=Math.min(1,(r-3)*3)*Math.pow(3.3/r,1.72)*1.65*beam*sat((13-r)/4.2)
   loc[count]=k;row[count]=d;start[count]=Math.floor(phi/TAU*L)
   power[count++]=brightness*(order===0?1:order===1?.94:.76)
  }
  tempCtx.putImageData(base,0,0)
 }
 function draw(phase){
  const data=buf.data
  for(let i=0;i<M;i++)offset[i]=Math.floor((phase-age*1.52*Math.pow(3/(3+10*i/M),1.5))/TAU*L)
  for(let j=0;j<count;j++){
   let k=loc[j],r=row[j],p=(start[j]+offset[r])&1023
   let t=power[j]*(field[r*L+p]*.77+field[r*L+((p*2-(offset[r]>>1))&1023)]*.23)
   let l=Math.min(4095,t*770|0)*3
   data[k]=palette[l];data[k+1]=palette[l+1];data[k+2]=palette[l+2];data[k+3]=255*sat(t*9)
  }
  gasCtx.putImageData(buf,0,0)
  ctx.clearRect(0,0,w,h);ctx.drawImage(temp,0,0);ctx.drawImage(gasLayer,0,0)
  bctx.clearRect(0,0,bloom.width,bloom.height);bctx.drawImage(gasLayer,0,0,bloom.width,bloom.height)
  ctx.globalCompositeOperation='lighter'
  for(let [blur,opacity] of [[pixel*.63,.39],[pixel*.14,.25],[pixel*.048,.11]]){
   sctx.clearRect(0,0,soft.width,soft.height)
   sctx.filter='blur('+blur*.25+'px)';sctx.drawImage(bloom,0,0)
   ctx.globalAlpha=opacity;ctx.drawImage(soft,0,0,w,h)
  }
  ctx.filter='none';ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
 }
 return function render(time,alpha,spin,lat,zoom,mob,box){
  if(holder.firstChild!==canvas)holder.replaceChildren(canvas)
  canvas.style.opacity=alpha
  let W=settings.target?.clientWidth||innerWidth,H=settings.target?.clientHeight||innerHeight
  let panel=settings.cinema?0:(mob?0:Math.min(398,Math.max(320,W*.29)))
  let Cx=(W-panel)*.5,Cy=H*(settings.cinema?.49:mob?.31:.47)
  let rad=Math.min((W-panel)/17.4,H*(settings.cinema?.071:mob?.05:.066))*zoom
  if(box&&!settings.cinema){Cx=box.x;Cy=box.y;rad=Math.min(box.width/17.4,box.height*.095)*zoom}
  rad*=1+1.9*(settings.approach||0)**2
  const tilt=Math.min(1.565,Math.max(.015,Math.abs(.117+lat)))
  if(Math.abs(oldTilt-tilt)>.001||Math.abs(oldPhase-spin)>.022)movingUntil=time+130
  let moving=time<movingUntil
  let dpr=Math.min(window.maxDetail?Math.max(1.35,devicePixelRatio):devicePixelRatio,(moving?860:window.maxDetail?2160:1600)/W,(moving?620:window.maxDetail?1440:1040)/H)
  let key=[W,H,dpr,Math.round(rad*4),Math.round(tilt*900),settings.lens,settings.cinema,moving].join('|')
  let dt=(time-prevTime)*.001
  if(key===prev&&(!settings.flow||!settings.running)&&oldPhase===spin){prevTime=time;return}
  if(settings.flow&&settings.running)age+=Math.min(dt,.18)*settings.flow
  prevTime=time;oldPhase=spin;oldTilt=tilt
  if(key!==prev){
   prev=key;init(W,H,Cx,Cy,rad,dpr)
   prepare(tilt,settings.lens)
  }
  draw(spin)
  settings.onFrame?.(Cx,Cy,rad,tilt)
 }
}
