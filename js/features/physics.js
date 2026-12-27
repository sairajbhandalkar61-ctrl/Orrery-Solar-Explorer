import {xyz,velocity,AU,TAU,names,masses,radii,distance,G} from './math.js'
export const EPS=100
export function object(name,p,v,mass,r,i=-1){
 return {name,p,v,mass,r,i,a:[0,0,0],b:[0,0,0],trail:new Float64Array(3000),count:0}
}
export function solar(ms){
 const bodies=names.map((name,i)=>object(name,xyz(i,ms),velocity(i,ms),masses[i],radii[i],i))
 for(const field of ['p','v']){
  const mass=bodies.reduce((s,b)=>s+b.mass,0)
  for(let j=0;j<3;j++){
   const cm=bodies.reduce((s,b)=>s+b.mass*b[field][j],0)/mass
   for(const b of bodies)b[field][j]-=cm
  }
 }
 return bodies
}
function acceleration(list,mult,slot){
 for(const b of list)b[slot].fill(0)
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const a=list[i],b=list[j],d=distance(a.p,b.p)
  if(d<=a.r+b.r)return a.name+' hit '+b.name
  const f=G*mult/(d*d+EPS*EPS)**1.5
  for(let k=0;k<3;k++){
   const delta=(b.p[k]-a.p[k])*f
   a[slot][k]+=delta*b.mass;b[slot][k]-=delta*a.mass
  }
 }
}
export function step(list,h,mult=1){
 if(!Number.isFinite(h)||Math.abs(h)>21600||!(mult>=0&&mult<=5))throw Error('Invalid step')
 let impact=acceleration(list,mult,'a')
 if(impact)return impact
 for(const b of list)for(let k=0;k<3;k++)b.p[k]+=h*(b.v[k]+.5*h*b.a[k])
 impact=acceleration(list,mult,'b')
 if(impact)return impact
 for(const b of list){
  const index=b.count++%1000*3
  for(let k=0;k<3;k++){b.v[k]+=.5*h*(b.a[k]+b.b[k]);b.trail[index+k]=b.p[k]}
 }
}
export function invariants(list,mult=1){
 let e=0,p=[0,0,0]
 list.forEach((b,i)=>{
  e+=.5*b.mass*Math.hypot(...b.v)**2
  for(let k=0;k<3;k++)p[k]+=b.v[k]*b.mass
  for(let j=i+1;j<list.length;j++)e-=G*mult*b.mass*list[j].mass/Math.hypot(distance(b.p,list[j].p),EPS)
 })
 return {e,p}
}
export function relative(anchor,name,m,r,x,y,speed){
 return object(name,[anchor.p[0]+x,anchor.p[1]+y,anchor.p[2]],[anchor.v[0],anchor.v[1]+speed,anchor.v[2]],m,r)
}
export function escape(m,d){return Math.sqrt(2*G*m/d)}
export function build(ms,cfg){
 const bodies=solar(ms),earth=bodies[3],sun=bodies[0],target=bodies[cfg.body]
 sun.mass*=cfg.mass
 for(let k=0;k<3;k++)target.v[k]=sun.v[k]+(target.v[k]-sun.v[k])*cfg.velocity
 const q=cfg.scenario
 if(q===1||q===3){
  const d=384400
  bodies.push(relative(earth,'Moon',7.342e22,1737,-d,0,-1.022))
  if(q===1)bodies.push(relative(earth,'Moon II',7.342e22,1737,d*1.6,0,.805))
  if(q===3){const j=relative(earth,'Jupiter',masses[5],radii[5],d,0,1.022);j.i=5;bodies[5]=j}
 }
 if(q===2)bodies.shift()
 if(q===6||q===7){
  const m=masses[0]*(q===6?2:.5),d=AU*3
  bodies.push(relative(sun,q===6?'Intruder':'Rogue star',m,q===6?6:460000,.6*AU,-d,1.4*escape((sun.mass+m)*cfg.gravity,d)))
 }
 if(q===8){
  const v=Math.sqrt(G*sun.mass*cfg.gravity/(2*AU))
  bodies.splice(1);sun.p=[-AU*.5,0,0];sun.v=[0,-v,0]
  bodies.push(object('Companion',[AU*.5,0,0],[0,v,0],sun.mass,sun.r))
 }
 if(cfg.remove)bodies.splice(bodies.indexOf(target),1)
 if(cfg.planet){
  const p=cfg.planet
  bodies.push(relative(sun,p.name,p.mass*masses[3],p.radius*radii[3],p.orbit*AU,0,Math.sqrt(G*sun.mass*cfg.gravity/(AU*p.orbit))*(p.unstable?1.5:1)))
 }
 if(cfg.launch){const {x,y,vx,vy}=cfg.launch;bodies.push(object('Probe',[x,y,0],[vx,vy,0],1000,.01))}
 return bodies
}
