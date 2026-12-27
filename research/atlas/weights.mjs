// Follow-up experiment. Run after check.mjs, from this folder.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {planetPath,calibration} from '../../js/orbits.js'
import {anchors} from '../../js/residuals.js'
const h=JSON.parse(fs.readFileSync('horizons.json','utf8')),au=149597870.7
const dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0),mean=x=>x.reduce((s,v)=>s+v,0)/x.length
const rows=[],weights=[],all=[],csv=['date,planet,split,weight,base_km,full_km,weighted_km']
for(const [i,b] of h.bodies.entries()){
 const obs=[]
 for(let j=0;j<599;j++){
  if(j%3===0||j===298||j===299)continue
  // Split the complete anchor-to-anchor intervals. No future test anchors enter the fit.
  const day=h.jd[j]-2451545,base=planetPath(i+1,day).current
  let lo=Math.floor(j/3),a=anchors[i][lo],c=anchors[i][lo+1],t=(day-a[0])/(c[0]-a[0])
  const r=b.xyz[j].map((x,k)=>x-base[k]),d=base.map((x,k)=>a[k+1]*(1-t)+t*c[k+1])
  obs.push({r,d,day,j,i})
 }
 let train=obs.filter(e=>e.j<300),test=obs.filter(e=>e.j>=300)
 assert.equal(train.length,198);assert.equal(test.length,199)
 let w=mean(train.map(x=>dot(x.r,x.d)))/mean(train.map(x=>dot(x.d,x.d)))
 w=Math.min(1,Math.max(0,w));weights.push(w)
 for(let x of obs){
  const err=k=>au*Math.hypot(...x.r.map((r,i)=>r-k*x.d[i]))
  x.base=err(0);x.full=err(1);x.weighted=err(w)
  csv.push([h.dates[x.j],b.planet,x.j<300?'fit':'test',w,x.base,x.full,x.weighted].join(','))
 }
 all.push(...test)
 rows.push({planet:b.planet,weight:w,base:mean(test.map(x=>x.base)),full:mean(test.map(x=>x.full)),weighted:mean(test.map(x=>x.weighted)),better:test.filter(x=>x.weighted<x.full).length})
}
console.table(rows)
const result={rows,n:all.length,better:all.filter(x=>x.weighted<x.full).length,worse:all.filter(x=>x.weighted>x.full).length}
for(let k of ['base','full','weighted'])result[k]={mean:mean(all.map(x=>x[k])),rmse:Math.sqrt(mean(all.map(x=>x[k]**2))),max:Math.max(...all.map(x=>x[k]))}
console.log({...result,rows:undefined})
assert.equal(result.n,1592)
calibration(anchors,weights)
for(const x of all){
 const v=planetPath(x.i+1,x.day).current
 const err=au*Math.hypot(...v.map((p,k)=>p-h.bodies[x.i].xyz[x.j][k]))
 assert(Math.abs(x.weighted-err)<.0001)
}
fs.writeFileSync('blend.csv',csv.join('\n')+'\n')
fs.writeFileSync('blend.json',JSON.stringify(result))
fs.writeFileSync('../../js/blend.js','export const strengths='+JSON.stringify(weights)+'\n')
