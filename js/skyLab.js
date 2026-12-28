const {cos,sin,PI}=Math,TAU=2*PI,rad=PI/180
export function signal(t,o){
 const a=o.tilt*rad,z=o.view*rad
 return Math.exp((Math.abs(cos(a)*cos(z)+sin(a)*sin(z)*cos(t*TAU))-1)/.055)
}
function halo(c,x,y,r,col,mid=0.16){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col[0]);g.addColorStop(mid,col[1]);g.addColorStop(1,col[2]||'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function core(){
 const s=document.createElement('canvas')
 s.width=s.height=400
 const c=s.getContext('2d'),d=c.createImageData(400,400)
 for(let j=0;j<400;j++)for(let i=0;i<400;i++){
  let x=(i-200)/199,y=(j-200)/199,r=x*x+y*y
  if(r>1)continue
  const z=Math.sqrt(1-r),u=Math.atan2(x,z),v=Math.asin(y)
  let h=0
  for(let k=1;k<=16;k*=2){
   h+=sin(u*k*17+sin(v*k*14)*2.1+h)*cos(v*k*21+cos(u*k*16)*3+h*1.7)/Math.sqrt(k)
  }
  let light=(z*.59-x*.34-y*.41)*.75+.23+Math.pow(r,7)*.99+h*.16+Math.random()*.065
  const p=(j*400+i)*4
  d.data[p]=light*220;d.data[p+1]=95+light*184;d.data[p+2]=206+light*106;d.data[p+3]=255
 }
 c.putImageData(d,0,0);return s
}
let star
export function pulseScene(c,w,h,o){
 star??=core()
 const unit=Math.min(w*.104,h*.116)*o.zoom
 const a=o.tilt*rad,z=o.view*rad,p=o.phase*TAU,sa=sin(a),ca=cos(a),sz=sin(z),cz=cos(z),sp=sin(p),cp=cos(p)
 c.save();c.translate(w/2,h*.5);c.rotate(-.28)
 // Orthographic projection of the co-rotating magnetic frame
 const X=[ca*sp,ca*cp*cz+sa*sz,ca*cp*sz-sa*cz],Y=[cp,-sp*cz,-sp*sz],Z=[sa*sp,sa*cp*cz-ca*sz,sa*cp*sz+ca*cz]
 let nx=Z[0]*unit,ny=Z[1]*unit,l=Math.hypot(nx,ny)
 halo(c,0,0,unit*6,['#4384ffaa','#2334b064','#190f6900'],.38)
 c.strokeStyle='#a1dff679';c.setLineDash([3,7]);c.beginPath();c.moveTo(0,-sz*unit*4.5);c.lineTo(0,sz*unit*4.5);c.stroke();c.setLineDash([])
 c.globalCompositeOperation='lighter'
 if(o.fields)for(let orbit=0;orbit<3;orbit++){
  let radius=[2.35,3.65,5.25][orbit],start=Math.asin(1/Math.sqrt(radius))
  for(let k=0;k<14;k++){
   let t=k*TAU/14+.1*orbit,dx=(cos(t)*X[0]+sin(t)*Y[0])*unit,dy=(cos(t)*X[1]+sin(t)*Y[1])*unit
   c.beginPath()
   for(let j=0;j<=80;j++){
    let b=start+(PI-2*start)*j/80,r=radius*sin(b)**2,f=r*sin(b),g=r*cos(b)
    c.lineTo(dx*f+nx*g,dy*f+ny*g)
   }
   c.lineWidth=orbit===0?1.15:.83
   c.strokeStyle=['#6e9cff73','#8a75ef61','#79ceff3d'][orbit];c.stroke()
   for(let m=0;m<3;m++){
    let b=start+(PI-2*start)*((o.phase*2+m/3+k*.618+orbit*.48)%1),r=radius*sin(b)**2
    c.fillStyle=['#bcdcffdc','#ccbaffad','#96f5fbb0'][orbit]
    c.fillRect(r*(dx*sin(b)+nx*cos(b))-1,r*(dy*sin(b)+ny*cos(b))-1,1.8,1.8)
   }
  }
 }
 for(let side of [-1,1]){
  c.save();c.rotate(Math.atan2(ny*side,nx*side))
  let length=8.7*l
  if(length>.01){
   for(let j=0;j<16;j++){
    let r=unit*(.032+.024*j),end=r*5
    let g=c.createLinearGradient(0,0,length,0)
    g.addColorStop(0,'#acfdff3e');g.addColorStop(.19,'#50caff29');g.addColorStop(.5,'#2ba6ff14');g.addColorStop(1,'#288aff00')
    c.fillStyle=g;c.beginPath();c.moveTo(l*.65,r*.32);c.lineTo(length,end);c.lineTo(length,-end);c.lineTo(l*.65,-r*.32);c.fill()
   }
   for(let i=0;i<230;i++){
    let t=(o.phase*2+.618033*i)%1,b=1+t*7,dy=unit*(.05+t)*sin(i*48.68)*cos(i*5.17)
    c.fillStyle='rgba(190,244,255,'+(.64*(1-t))+')'
    c.fillRect(l*b,dy,2+t*6,1.2)
   }
  }
  c.restore()
 }
 halo(c,0,0,unit*2.34,['#ecffff','#5ad7ffc2','#186df700'],.41)
 c.globalCompositeOperation='source-over';c.save()
 c.rotate(p*.999);c.drawImage(star,-unit,-unit,2*unit,2*unit);c.restore()
 c.globalCompositeOperation='lighter'
 const s=Z[2]>=0?1:-1
 halo(c,s*nx,s*ny,unit*.84,['#fff','#8feaffcc','#4286fa00'],.28)
 c.beginPath();c.arc(0,0,unit,0,TAU);c.lineWidth=1.2;c.strokeStyle='#afffff';c.stroke()
 c.restore()
}
