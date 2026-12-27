// Run with node check.mjs from the atlas directory. Requires Node 20+.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {planetPath} from '../../js/orbits.js'
const read=k=>JSON.parse(fs.readFileSync(k+'.json','utf-8'))
const AU=149597870.7,H=read('horizons'),N=H.jd.length
assert.equal(N,600)
let csv='date,body,anchor,base_km,adjusted_km,angle_arcsec\n'
const stats=a=>{let sorted=a.slice().sort((x,y)=>x-y);return {n:a.length,mean:a.reduce((x,y)=>x+y,0)/a.length,median:(sorted[Math.floor((a.length-1)/2)]+sorted[Math.floor(a.length/2)])/2,p95:sorted[Math.ceil(a.length*.95)-1],max:sorted.at(-1)}}
let all=[],subset=[],tuned=[],anchors=[],summary=[]
for(let [i,b] of H.bodies.entries()){
 const residual=b.xyz.map((v,j)=>{let a=planetPath(i+1,H.jd[j]-2451545).current;return v.map((x,k)=>x-a[k])})
 const knots=H.jd.map((d,j)=>j).filter(j=>j%3===0||j===N-1)
 anchors.push(knots.map(j=>[H.jd[j]-2451545,...residual[j]]))
 let base=[],comp=[],raw=[],angles=[]
 for(let [j,v] of b.xyz.entries()){
  let a=Math.floor(j/3)*3,z=Math.min(a+3,N-1),frac=(H.jd[j]-H.jd[a])/(H.jd[z]-H.jd[a])
  let r=residual[j],err=AU*Math.hypot(...r)
  let delta=AU*Math.hypot(...r.map((x,k)=>x-((1-frac)*residual[a][k]+frac*residual[z][k])))
  let u=v.map((x,k)=>x-r[k]),angle=Math.atan2(Math.hypot(...v.map((x,k)=>x*u[(k+1)%3]-v[(k+1)%3]*u[k])),v.reduce((s,x,k)=>s+x*u[k],0))*648000/Math.PI
  assert(Number.isFinite(delta+angle+err))
  raw.push(err);angles.push(angle)
  let anchor=knots.includes(j)
  if(!anchor){base.push(err);comp.push(delta)}
  csv += [H.dates[j],b.planet,Number(anchor),err,delta,angle].join(',')+'\n'
 }
 all.push(...raw);subset.push(...base);tuned.push(...comp)
 summary.push({name:b.planet,base:stats(raw),angle:stats(angles),hold:stats(base),adjusted:stats(comp),better:comp.filter((e,i)=>e<base[i]).length})
}
assert.equal(all.length,4800);assert.equal(tuned.length,3192)
let result={summary,base:stats(all),hold:stats(subset),adjusted:stats(tuned),better:tuned.filter((e,i)=>e<subset[i]).length}
console.table(summary.map(r=>[r.name,r.hold.mean.toFixed(1),r.adjusted.mean.toFixed(1),r.better,r.angle.median.toFixed(1)]))
console.log(result.hold,result.adjusted,result.better)
fs.writeFileSync('comparison.csv',csv)
fs.writeFileSync('statistics.json',JSON.stringify(result))
fs.writeFileSync('../../js/residuals.js','export const anchors='+JSON.stringify(anchors)+'\n')


// Leave out odd-numbered samples, interpolate from the two even neighbors.
const {tracks}=await import('../../js/trajectories.js')
let rows=[],allL=[],allC=[],csv2='track,index,tdb_day_j2000,linear_km,hermite_km\n'
for(const [name,[start,step,v]] of Object.entries(tracks)){
 const linear=[],cubic=[]
 for(let k=1;k<v.length-1;k+=2){
  let d=[],e=[]
  for(let j=0;j<3;j++){
   const a=v[k-1],b=v[k+1],x=v[k][j],mid=(a[j]+b[j])/2
   d.push(mid-x);e.push(mid+step/4*(a[j+3]-b[j+3])-x)
  }
  let l=AU*Math.hypot(...d),c=AU*Math.hypot(...e)
  linear.push(l);cubic.push(c)
  csv2+=[name,k,start+k*step,l,c].join(',')+'\n'
 }
 rows.push({name,step,n:v.length,linear:stats(linear),hermite:stats(cubic),better:cubic.filter((e,i)=>e<linear[i]).length})
 allL.push(...linear);allC.push(...cubic)
}
let paths={rows,linear:stats(allL),hermite:stats(allC),better:allC.filter((e,i)=>e<allL[i]).length}
fs.writeFileSync('trajectories.csv',csv2)
fs.writeFileSync('missions.json',JSON.stringify(paths))
const {calibration}=await import('../../js/orbits.js')
calibration(anchors)
let discrepancies=0
for(let [i,b] of H.bodies.entries())for(let [j,v] of b.xyz.entries()){
 const u=planetPath(i+1,H.jd[j]-2451545).current
 const ref=Number(csv.split('\n')[1+i*600+j].split(',')[4])
 if(Math.abs(ref-AU*Math.hypot(...v.map((x,k)=>x-u[k])))>1e-4)discrepancies++
}
assert.equal(discrepancies,0)
console.log(paths.linear,paths.hermite,paths.better,rows.reduce((a,b)=>a+b.n,0))
console.table(rows.map(q=>[q.name,q.hermite.median,q.hermite.max]))

