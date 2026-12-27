import {AU,C,DAY,distance,clamp} from './math.js'
import {label,dot,ellipse} from './ui.js'
export function interpolate(a,b,f){
 const dt=(b[0]-a[0])*DAY,q=[]
 for(let j=1;j<=3;j++){
  const y=a[j],v=a[j+3]*dt,delta=b[j]-y
  const s=3*delta-2*v-b[j+3]*dt,t=-2*delta+v+b[j+3]*dt
  q[j-1]=y+f*(v+f*(s+f*t));q[j+2]=(v+f*(2*s+3*f*t))/dt
 }
 return q
}
export function sample(rows,jd){
 let left=0,right=rows.length-1
 if(jd<rows[0][0]-1e-8||jd>rows[right][0]+1e-8)throw RangeError('Outside coverage')
 while(right-left>1){const mid=(left+right)>>1;if(rows[mid][0]>jd)right=mid;else left=mid}
 return interpolate(rows[left],rows[right],(jd-rows[left][0])/(rows[right][0]-rows[left][0]))
}
export async function encounter(index,signal){
 const keys=[['clipper','clipperEarth'],['voyager','voyagerEarth','jupiter'],['artemis','earth','moon']][index]
 const rows=await Promise.all(keys.map(async id=>{
  const r=await fetch('js/data/missions/'+id+'.json',{signal})
  if(!r.ok)throw Error('No trajectory')
  return (await r.json()).rows
 }))
 const [ship,earth,other]=rows,start=ship[0][0],end=ship.at(-1)[0]
 function at(t,rot){
  const jd=start+t*(end-start),v=sample(ship,jd),e=sample(earth,jd),m=other?sample(other,jd):null
  const o=index===1?m:e,theta=rot&&index===2?Math.atan2(m[1]-e[1],m[0]-e[0]):0
  function rel(p){
   const x=p[0]-o[0],y=p[1]-o[1]
   return [x*Math.cos(theta)+y*Math.sin(theta),y*Math.cos(theta)-x*Math.sin(theta)]
  }
  const dist=distance(v,e)
  return {x:rel(v),m:m&&rel(m),speed:Math.hypot(...v.slice(3)),dist,jd}
 }
 const paths=[false,true].map(rot=>ship.map(r=>at((r[0]-start)/(end-start),rot).x))
 const radius=Math.max(...paths[0].map(a=>Math.hypot(...a)))
 return {start,end,info(t){
  const {jd,speed,dist}=at(t,false)
  return new Date((jd-2440587.5)*86400000).toISOString().slice(0,16).replace('T',' ')+' TDB\n'+speed.toFixed(2)+' km/s heliocentric\nEarth '+(dist/AU).toFixed(6)+' AU · '+(dist/C).toFixed(2)+' s light time'
 },draw(c,w,h,t,follow,rot,drawBody){
  const route=paths[+rot],q=at(t,rot),scale=.41*Math.min(w,h)/radius*(follow?2.6:1)
  const X=w/2-(follow?q.x[0]*scale:0),Y=h/2+(follow?q.x[1]*scale:0)
  function project([x,y]){return [X+x*scale,Y-y*scale]}
  c.lineWidth=1.7
  for(const past of [false,true]){
   c.beginPath();c.setLineDash(past?[]:[5,6]);c.strokeStyle=past?'#8be9fd':'#ffffff77'
   for(let i=0;i<route.length;i++){
    if(past&&ship[i][0]>q.jd)break
    c.lineTo(...project(route[i]))
   }
   if(past)c.lineTo(...project(q.x))
   c.stroke()
  }
  c.setLineDash([])
  drawBody(c,index===1?5:3,X,Y,13,1)
  if(index===2){const [x,y]=project(q.m);drawBody(c,9,x,y,8,1);label(c,'Moon',x,y+26)}
  const [x,y]=project(q.x);dot(c,x,y,5,'#8be9fd',20);ellipse(c,x,y,11,11,'#8be9fd')
  label(c,['Earth flyby','Jupiter flyby','Lunar flyby'][index],w/2,36,'#fff',18)
  label(c,(index===1?'Jupiter':rot?'Earth–Moon rotating':'Earth')+' frame  /  enlarged markers',w/2,h-21,'#aaa')
 }}
}
