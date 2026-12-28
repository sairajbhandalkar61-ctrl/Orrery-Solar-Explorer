// The map uses exaggerated distances. All geometry below goes through the same
// camera transform as the planets, including during drags and perspective changes.
const tau=2*Math.PI, {sin,cos}=Math
export function solarWell(ctx,project,mag,mobile,moving,perspective){
 // A softened inverse-radius potential. Compress the far field for visibility.
 const light=window.lowPower||moving
 const count=mobile?light?32:42:light?52:76,sections=mobile?light?22:28:light?32:52
 const points=Array.from({length:count},(_,i)=>[cos(tau*i/count),sin(tau*i/count)])
 const depth=r=>-264/(1+(r/137)**2)
 const [x,y]=project(0,0,depth(0)),[u,v]=project(0,0,0)
 ctx.save()
 const ramp=ctx.createLinearGradient(u,v,x,y)
 for(const [stop,color] of [[0,'#6398aa4f'],[.34,'#6bbdcb66'],[.6,'#59e1efbb'],[.8,'#90e9d7aa'],[1,'#ffb45dbe']])ramp.addColorStop(stop,color)
 function ellipse(r,z){
  const line=new Path2D()
  if(perspective){
   const n=light?80:160
   for(let j=0;j<n;j++){
    const [a,b]=project(r*cos(tau*j/n),r*sin(tau*j/n),z)
    line.lineTo(a,b)
   }
   line.closePath()
  }else{
   const [a,b]=project(0,0,z),[c,d]=project(r,0,z),[e,f]=project(0,r,z)
   const unit=new Path2D();unit.arc(0,0,1,0,tau)
   line.addPath(unit,new DOMMatrix([c-a,d-b,e-a,f-b,a,b]))
  }
  return line
 }
 const fade=Math.min(1,Math.max(.25,Math.hypot(x-u,y-v)/mag/160))
 ctx.lineWidth=mobile?.61:.76
 const strips=[new Path2D(),new Path2D(),new Path2D(),new Path2D()]
 let prev
 for(let i=0;i<=sections;i++){
  const r=18+770*(i/sections)**1.42,z=depth(r)
  const alpha=r<285?.92:r<520?.68:Math.max(0,(790-r)/405)
  ctx.globalAlpha=alpha*fade
  ctx.strokeStyle=r<285?ramp:'#8db5c88e'
  ctx.stroke(ellipse(r,z))
  // Decimate spokes near the core so they never merge into a solid patch.
  const lines=strips[r<275?0:r<480?1:r<645?2:3]
  const next=[]
  for(let j=0;j<count;j++){
   const pt=project(points[j][0]*r,points[j][1]*r,z)
   if(prev&&(r>87||j%2===0)){
    lines.moveTo(prev[j][0],prev[j][1]);lines.lineTo(pt[0],pt[1])
   }
   next.push(pt)
  }
  prev=next
 }
 strips.forEach((line,i)=>{
  ctx.globalAlpha=fade*[.8,.44,.29,.14][i];ctx.strokeStyle=i?'#8fbed0':ramp
  ctx.stroke(line)
 })
 const glow=ctx.createRadialGradient(x,y,0,x,y,92*mag)
 glow.addColorStop(0,'#ffa44929');glow.addColorStop(1,'#ef8b3200')
 ctx.fillStyle=glow;ctx.globalAlpha=fade
 ctx.fillRect(x-96*mag,y-96*mag,192*mag,192*mag)
 ctx.restore()
}

export function meridians(c,x,y,r,tilt,angle){
 if(r<6)return
 c.save();c.translate(x,y);c.rotate(tilt)
 c.lineWidth=.78;c.strokeStyle='#b1f7ffc9'
 c.beginPath();c.arc(0,0,r,0,tau);c.stroke();c.clip()
 c.beginPath()
 for(let j=-3;j<=3;j++){
  const a=j*Math.PI/8
  c.moveTo(-r*cos(a),r*sin(a));c.lineTo(r*cos(a),r*sin(a))
 }
 for(let j=0;j<8;j++){
  const u=r*sin(angle+j*Math.PI/8)*Math.sign(cos(angle+j*Math.PI/8))
  c.moveTo(0,-r)
  c.bezierCurveTo(u*1.33,-r,u*1.33,r,0,r)
 }
 c.globalAlpha=.76;c.stroke();c.restore()
}

// Stylized spacecraft with two 5-segment photovoltaic wings.
function ship(c,x,y,size,heading){
 c.save();c.translate(x,y);c.rotate(heading+.95);c.scale(size,size)
 c.strokeStyle='#c8effa';c.lineWidth=1.2
 c.beginPath();c.moveTo(-10,0);c.lineTo(10,0);c.stroke()
 for(const side of [-1,1]){
  c.save();c.scale(side,1);c.lineWidth=.62
  for(let j=0;j<5;j++){
   const a=6+3.8*j
   c.fillStyle='#2b566c';c.fillRect(a,-3.8,3.5,7.6)
   c.strokeStyle='#a4ced7';c.strokeRect(a,-3.8,3.5,7.6)
   c.fillStyle='#7198ae';c.fillRect(a,-.25,3.5,.5)
  }
  c.restore()
 }
 c.fillStyle='#a1804a';c.fillRect(-3,-7,6,13);c.strokeStyle='#ffe3ac';c.strokeRect(-3,-7,6,13)
 c.fillStyle='#e4edf0';c.beginPath();c.ellipse(0,-3,6,4,0,0,tau);c.fill()
 c.fillStyle='#627686';c.beginPath();c.arc(0,-3,1.5,0,tau);c.fill()
 c.restore()
}
export function routeSketch(c,project,bodies,t,mobile,reduced,bake=false){
 const start=Math.atan2(bodies[13],bodies[12]),end=Math.atan2(bodies[21],bodies[20])
 const a=Math.hypot(bodies[12],bodies[13]),b=Math.hypot(bodies[20],bodies[21])
 const arc=(end-start+tau)%tau
 function point(q){
  const ang=start+arc*q,r=a+(b-a)*q*(2-q)+82*sin(Math.PI*q)
  return project(r*cos(ang),r*sin(ang),bodies[14]*(1-q)+bodies[22]*q)
 }
 if(bake){
  const path=new Path2D(),n=mobile?72:122
  for(let i=0;i<=n;i++){const p=point(i/n);path.lineTo(p[0],p[1])}
  c.save()
  for(const [width,color] of [[13,'#38ddd909'],[6,'#42deff18'],[2.7,'#4bddfa76'],[1.25,'#b3ffff']]){
   c.lineWidth=width*(mobile?.83:1);c.strokeStyle=color;c.stroke(path)
  }
  c.restore()
  return
 }
 c.save()
 const phase=reduced?0:t/13%1
 for(let i=0;i<4;i++){
  const q=(phase+i*.25+.12)%1,[x,y]=point(q)
  c.fillStyle='#58f1ff38';c.beginPath();c.arc(x,y,mobile?3:5,0,tau);c.fill()
  c.fillStyle='#acffff';c.beginPath();c.arc(x,y,mobile?1.6:2.4,0,tau);c.fill()
 }
 const q=.402
 const [x,y]=point(q),[u,v]=point(q+.001)
 ship(c,x,y,mobile?.58:.94,Math.atan2(v-y,u-x))
 c.restore()
 return [x,y]
}

export function moonArc(c,x,y,size,angle,paths){
 if(paths){
  c.save();c.translate(x,y);c.rotate(-.38);c.scale(size,size)
  c.strokeStyle='#b9d7e862';c.lineWidth=.74/size
  c.beginPath();c.ellipse(0,0,68,39,0,0,tau);c.stroke()
  c.restore()
 }
 const u=68*cos(angle),v=39*sin(angle)
 return [x+(u*cos(.38)+v*sin(.38))*size,y+(v*cos(.38)-u*sin(.38))*size]
}

// A polar curtain for context, independent of the dated NOAA weather mode.
export function polarLight(c,x,y,r,time){
 if(r<14)return
 c.save();c.translate(x,y);c.rotate(-.32)
 c.globalCompositeOperation='lighter'
 for(let i=0;i<40;i+=window.lowPower?2:1){
  const a=tau*i/40,xx=r*.45*cos(a),yy=r*(-.9+.095*sin(a))
  const height=r*(.07+.07*(1+sin(time*1.2+3*a))*.5+.045*cos(time+7*a))
  c.strokeStyle=i<21?'#35f49f70':'#55edec45'
  c.lineWidth=Math.max(.7,r*.038)
  c.beginPath();c.moveTo(xx,yy);c.lineTo(xx*1.11,yy-height);c.stroke()
 }
 c.beginPath();c.ellipse(0,-.9*r,r*.45,.095*r,0,0,tau)
 c.lineWidth=1.15;c.strokeStyle='#96ffc4bb';c.stroke()
 c.restore()
}
export function jovianMoons(c,x,y,r,day,periods,paths){
 if(r<21)return
 c.save();c.translate(x,y);c.rotate(.19)
 const colors=['#ffc276','#ecdcc4','#baa995','#9f8d80']
 for(let i=0;i<4;i++){
  const a=day*tau/periods[i]+i*1.47,R=r*(1.25+i*.26),u=cos(a)*R,v=sin(a)*R*.31
  if(paths){
   c.strokeStyle='#b7deff40';c.lineWidth=.66
   c.beginPath();c.ellipse(0,0,R,R*.31,0,0,tau);c.stroke()
  }
  if(u*u+v*v<r*r)continue
  const size=Math.max(1.5,r*(i===2?.079:.06))
  c.beginPath();c.arc(u,v,size,0,tau)
  c.fillStyle=colors[i];c.fill()
  c.fillStyle='#110d0c69';c.beginPath();c.arc(u,v,size,Math.PI*.55,Math.PI*1.55);c.fill()
 }
 c.restore()
}
