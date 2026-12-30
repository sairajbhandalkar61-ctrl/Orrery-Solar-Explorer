// The same viewing direction drives the projected poles and the pulse profile.
const {cos,sin,PI,sqrt,abs,exp}=Math,TAU=2*PI,rad=PI/180
export function signal(t,o){
 const a=o.tilt*rad,z=o.view*rad
 return exp((abs(cos(a)*cos(z)+sin(a)*sin(z)*cos(t*TAU+(o.yaw||0)))-1)/.055)
}
export function magneticFrame(o){
 const a=o.tilt*rad,z=o.view*rad,p=o.phase*TAU+(o.yaw||0)
 const sa=sin(a),ca=cos(a),sz=sin(z),cz=cos(z),sp=sin(p),cp=cos(p)
 return [
  [ca*sp,ca*cp*cz+sa*sz,ca*cp*sz-sa*cz],
  [cp,-sp*cz,-sp*sz],
  [sa*sp,sa*cp*cz-ca*sz,sa*cp*sz+ca*cz]
 ]
}
function halo(c,x,y,r,stops){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 for(const [d,col] of stops)g.addColorStop(d,col)
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function surface(w,h=w){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d')
}
// A periodic emissive texture. Orthographic mapping rotates it around the
// actual spin axis, including for observers looking straight down either pole.
function plasma(){
 const map=new Uint8ClampedArray(512*256)
 for(let j=0;j<256;j++)for(let i=0;i<512;i++){
  const u=i*TAU/512,v=PI*(j/256-.5)
  const x=cos(v)*cos(u),y=cos(v)*sin(u),z=sin(v)
  let h=0
  for(let k=1;k<=16;k*=2){
   h+=sin(x*k*12+sin(z*k*15+h)*2.4+h)*cos(y*k*10+cos(x*k*11+h)*3+z*16*k+h*1.2)/sqrt(k)
  }
  const thread=1/(1+95*h*h)
  map[j*512+i]=95+61*h+90*thread+10*sin(244*x+187*y+49*h)
 }
 return map
}
let texture,core
function star(c,r,[X,Y,Z],scale=1){
 texture??=plasma()
 const n=r*scale<59?144:r*scale<123?256:r*scale<185?384:512
 if(core?.n!==n){
  const ctx=surface(n),img=ctx.createImageData(n,n),normal=new Float32Array(n*n*3)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let x=(2*i+1)/n-1,y=(2*j+1)/n-1,s=1-x*x-y*y
   if(s<=0)continue
   let k=j*n+i
   normal[k*3]=x;normal[k*3+1]=y;normal[k*3+2]=sqrt(s)
   img.data[k*4+3]=Math.min(255,s*n*75)
  }
  core={ctx,n,img,normal}
 }
 const {ctx,img,normal}=core,d=img.data
 for(let i=0,k=0;i<normal.length;i+=3,k+=4){
  const z=normal[i+2];if(!z)continue
  const x=normal[i],y=normal[i+1]
  const m=x*Z[0]+y*Z[1]+z*Z[2]
  const u=Math.atan2(x*X[0]+y*X[1]+z*X[2],x*Y[0]+y*Y[1]+z*Y[2])
  const tx=(256+u*512/TAU)&511,ty=Math.min(255,Math.max(0,128+Math.asin(Math.min(1,Math.max(-1,m)))*256/PI))|0
  const heat=texture[ty*512+tx]/255,cap=1/(1+130*(1-abs(m))),rim=1/(1+14*z*z)
  const l=.48*heat+.28*z-.21*x-.21*y+.12+1.35*cap+.76*rim
  d[k]=8+227*l;d[k+1]=61+224*l;d[k+2]=153+153*l
 }
 ctx.putImageData(img,0,0)
 c.drawImage(ctx.canvas,-r,-r,r*2,r*2)
}
// Cross-section of a scattering cone. Its length foreshortens with the
// magnetic axis. The moving filaments below are projected individually.
function makeBeam(){
 const w=1280,h=384,ctx=surface(w,h),img=ctx.createImageData(w,h),d=img.data
 for(let x=0;x<w;x++){
  const t=x/w,spread=.016+.42*t,fade=(1-t)**1.7
  for(let j=0;j<h;j++){
   const k=4*(x+w*j),q=(j-h*.5)/h/spread,a=abs(q)
   const streak=.85+.09*cos(q*59+sin(q*42+t*3))+.06*cos(q*167+t*2.9)
   const intensity=(1.9*exp(-q*q*44)+.64*exp(-q*q*6)+.21*exp(-q*q*2)+.19*exp(-((a-.42)**2)*160))*streak
   d[k]=52+intensity*77;d[k+1]=131+intensity*62;d[k+2]=255
   d[k+3]=Math.min(255,fade*210*intensity)
  }
 }
 ctx.putImageData(img,0,0)
 return ctx.canvas
}
let beam
function jet(c,unit,side,Z,time){
 beam??=makeBeam()
 const z=Z[2]*side,l=Math.hypot(Z[0],Z[1])
 const x=unit*l,run=x*10
 c.save();c.rotate(Math.atan2(side*Z[1],side*Z[0]))
 c.globalCompositeOperation='lighter'
 if(run>.02){
  c.globalAlpha=Math.min(1,l*4)*.88
  c.drawImage(beam,x*.92,-unit*1.86,run,unit*3.72)
  c.globalAlpha=1
  // Project narrow strands from the cone onto the image plane.
  for(let k=0;k<3;k++){
   c.beginPath()
   for(let j=0;j<86;j++){
    const i=k*86+j,t=(i*.618034+time*3)%1,angle=i*2.39996+time*TAU
    const b=(.081+1.14*t)*unit*(.27+.67*sin(i*155.1)**2)
    const f=x+t*run*.73+b*cos(angle)*z,g=sin(angle)*b
    c.moveTo(f,g);c.lineTo(f+(.012+t*.055)*unit*l,g+sin(angle)*.004*unit)
   }
   c.strokeStyle=['#7bbfff52','#c8faff87','#80b6ff47'][k]
   c.lineWidth=.48+k*.32;c.stroke()
  }
 }
 halo(c,x,0,unit*(z>0?1.22:.92),[[0,'#faffff'],[.095,'#cbffff'],[.23,'#46caffbc'],[.5,'#167dff3d'],[1,'#1237ff00']])
 c.restore()
}
// Ideal dipole r = L sin²(theta). Cache the meridians in magnetic coordinates.
const loops=[1.72,2.45,3.28,4.36].map(L=>{
 const b0=Math.asin(1/sqrt(L))
 return Array.from({length:73},(_,i)=>{
  const b=b0+(PI-2*b0)*i/72,r=L*sin(b)**2
  return [r*sin(b),r*cos(b)]
 })
})
function dipole(c,unit,[X,Y,Z],phase,front){
 const colors=['#70dfff','#5ba4ff','#966dfd','#9579ff']
 for(let band=0;band<loops.length;band++){
  const line=loops[band],count=band<2?12:16
  for(let k=0;k<count;k++){
   const t=k*TAU/count+band*.23,u=cos(t),v=sin(t)
   const dx=(u*X[0]+v*Y[0])*unit,dy=(u*X[1]+v*Y[1])*unit,dz=u*X[2]+v*Y[2]
   const px=unit*Z[0],py=unit*Z[1]
   c.beginPath()
   let drawing=false
   for(let i=0;i<line.length;i++){
    const [a,b]=line[i]
    const visible=(a*dz+b*Z[2]>=0)===front
    if(!visible){
     if(drawing)c.lineTo(a*dx+b*px,a*dy+b*py)
     drawing=false;continue
    }
    if(!drawing)c.moveTo(a*dx+b*px,a*dy+b*py)
    else c.lineTo(a*dx+b*px,a*dy+b*py)
    drawing=true
   }
   c.strokeStyle=colors[band]
   const alpha=(front?.59:.22)*(1-.14*band)*(.66+.34*cos(t*3)**2)
   if(unit>62){c.lineWidth=4;c.globalAlpha=alpha*.14;c.stroke()}
   c.lineWidth=.85;c.globalAlpha=alpha;c.stroke()
   for(let j=0;j<4;j++){
    const f=((phase*(band<2?2:1)+k*.618034+band*.37+j*.25)%1)*72
    const i=Math.floor(f),a=line[i],b=line[i+1]
    const A=a[0]+(b[0]-a[0])*(f-i),B=a[1]+(b[1]-a[1])*(f-i)
    if((A*dz+B*Z[2]>=0)!==front)continue
    const x=A*dx+B*px,y=A*dy+B*py,r=j===0?1.9:1.2
    c.globalAlpha=front?.85:.38;c.fillStyle=j%2?'#deeaff':colors[band]
    c.fillRect(x-r*.5,y-r*.5,r,r)
   }
  }
 }
 c.globalAlpha=1
}
export function pulseScene(c,w,h,o){
 const unit=Math.min(w*.114,h*.119)*o.zoom
 const frame=magneticFrame(o),Z=frame[2],side=Z[2]>=0?1:-1
 c.save();c.translate(w*.5,h*.49);c.rotate(-.34)
 halo(c,0,0,unit*6.7,[[0,'#193e84'],[.29,'#12216a77'],[.66,'#20156327'],[1,'#130e4c00']])
 if(o.fields&&!o.wide){
  c.strokeStyle='#a3d5e994';c.setLineDash([3,7]);c.beginPath()
  const end=unit*4.4*sin(o.view*rad)
  c.moveTo(0,-end);c.lineTo(0,end);c.stroke();c.setLineDash([])
 }
 c.globalCompositeOperation='lighter'
 if(o.fields)dipole(c,unit,frame,o.phase,false)
 jet(c,unit,-side,Z,o.phase)
 halo(c,0,0,unit*2.55,[[0,'#6ca7ff'],[.37,'#3bbdffcc'],[.44,'#2366ee87'],[.68,'#2145da2a'],[1,'#0c24ce00']])
 c.globalCompositeOperation='source-over'
 star(c,unit,frame,o.scale)
 c.globalCompositeOperation='lighter'
 c.beginPath();c.arc(0,0,unit,0,TAU);c.lineWidth=1.15;c.strokeStyle='#81efffd0';c.stroke()
 if(o.fields)dipole(c,unit,frame,o.phase,true)
 jet(c,unit,side,Z,o.phase)
 // Light from the two caps follows the projected magnetic axis.
 if(!window.lowPower){
  const cap=side*Z[2]
  c.globalAlpha=.22+.36*cap
  halo(c,unit*side*Z[0],unit*side*Z[1],unit*.87,[[0,'#f7fcff'],[.17,'#73ceff9b'],[.38,'#477dff4a'],[1,'#3742ff00']])
  c.globalAlpha=1
 }
 const peak=signal(o.phase,o)
 if(peak>.003){
  const x=unit*side*Z[0],y=unit*side*Z[1]
  c.globalAlpha=peak*.73
  halo(c,x,y,unit*2.75,[[0,'#ffffff'],[.18,'#adfcff9f'],[.52,'#69beff47'],[1,'#2978ff00']])
  c.translate(x,y);c.rotate(.34);c.scale(1,.035)
  halo(c,0,0,unit*4,[[0,'#faffff'],[.24,'#79dcffce'],[1,'#3a8cff00']])
 }
 c.restore()
}
