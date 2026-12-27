// Secondary evaluation on the 16th of each month. Keep fitted weights frozen.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {planetPath,calibration} from '../../js/orbits.js'
import {anchors} from '../../js/residuals.js'
import {strengths} from '../../js/blend.js'
const h=JSON.parse(fs.readFileSync('midmonth.json','utf8'))
assert(h.jd.length===299 && h.bodies.length===8 && h.dates.every(s=>s.endsWith('-16')))
const csv=['date,planet,base_km,full_km,weighted_km']
const mean=a=>a.reduce((p,v)=>p+v,0)/a.length
const stats=rows=>({
 n:rows.length,
 base:mean(rows.map(r=>r[0])),
 full:mean(rows.map(r=>r[1])),
 fitted:mean(rows.map(r=>r[2])),
 better:rows.filter(r=>r[2]<r[1]).length,
 worse:rows.filter(r=>r[2]>r[1]).length,
 worstFull:Math.max(...rows.map(r=>r[1])),
 worstFitted:Math.max(...rows.map(r=>r[2]))
})
let all=[],perPlanet=[]
const samples=h.bodies.map((b,i)=>h.jd.map((d,j)=>[]))
for(let method=0;method<3;method++){
 calibration(method?anchors:null,method===2?strengths:null)
 h.bodies.forEach((b,i)=>h.jd.forEach((d,j)=>{
  let u=planetPath(i+1,d-2451545).current
  let e=149597870.7*Math.hypot(...u.map((v,k)=>v-b.xyz[j][k]))
  assert(Number.isFinite(e))
  samples[i][j].push(e)
 }))
}
for(const [i,b] of h.bodies.entries()){
 const rows=samples[i]
 perPlanet.push({planet:b.planet,...stats(rows)})
 rows.forEach((r,j)=>csv.push([h.dates[j],b.planet,...r].join(',')))
 all.push(...rows)
}
let result={all:stats(all),perPlanet}
console.table(perPlanet);console.log(result.all)
fs.writeFileSync('offset.json',JSON.stringify(result))
fs.writeFileSync('offset.csv',csv.join('\n')+'\n')
