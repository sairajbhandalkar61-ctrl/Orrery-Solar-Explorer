import {cities,local,overlap,circumstances} from '../js/features/bessel.js'
import assert from 'node:assert/strict'
const refs=[[-4380,-720,2820],[-1740,1680,4860]]
for(const [i,[name,lat,lon]] of cities.entries()){
 const result=circumstances(lat,lon),p=local(result[2],lat,lon)
 assert.equal(p.type,i===2?'Partial':'Total')
 if(i===2)assert.equal(result[1],null)
 else{
  let delta=[0,2,4].map((k,j)=>result[k]-refs[i][j])
  console.log(name,'differences from published minute labels, seconds',delta)
  assert.ok(delta.every(d=>Math.abs(d)<60))
 }
}
assert.equal(local(0,0,110).type,'Below horizon')
assert.equal(overlap(0,1,.5),.25)
assert.equal(overlap(2,1,1),0)
