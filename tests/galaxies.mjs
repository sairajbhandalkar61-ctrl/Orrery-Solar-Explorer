import assert from 'node:assert/strict'
import {integrate} from '../js/tides.js'
import {makeField,projection} from '../js/stellar-disk.js'
import {sampleEncounter,phaseName,encounterEvents} from '../js/encounter.js'

// A complete turn must preserve depth and distance as well as the image plane.
for(const point of [[.4,.8,-.2],[-.25,.3,.55],[0,0,1]]){
 for(const tilt of [0,-.5,1.1,Math.PI/2,2.9]){
  const original=projection(.51,tilt,.17).project(...point)
  const turned=projection(.51+Math.PI*2,tilt,.17).project(...point)
  assert.ok(Math.hypot(...original.map((v,i)=>v-turned[i]))<1e-10)
  assert.ok(Math.abs(Math.hypot(...point)-Math.hypot(...original))<1e-10)
 }
}
const field=makeField(),initial=field.positions.slice()
assert.equal(initial.length,39000*3)
assert.equal(field.colors.length,39000*4)
assert.ok(initial.every(Number.isFinite)&&field.colors.every(Number.isFinite))
field.advance(2.4)
let moved=0
for(let j=field.start*3;j<initial.length;j+=3){
 const pos=field.positions
 if(pos[j]!==initial[j])moved++
 assert.ok(Math.abs(Math.hypot(initial[j],initial[j+1])-Math.hypot(pos[j],pos[j+1]))<1e-6)
 assert.equal(initial[j+2],pos[j+2])
}
assert.equal(moved,14200)
function run(data,fine=false){
 const result=integrate(data,fine?12:6)
 assert.equal(result.interval,.078)
 assert.equal(result.centers.length,result.frames.length)
 assert.equal(result.frames[0].length,72000)
 for(const [x,y,a,b] of result.centers)assert.ok(Math.hypot(x+.72*a,y+.72*b)<1e-9)
 return result
}
const bound=run('capture'),rev=run('retro'),fly=run('flyby')
const revD=sampleEncounter(rev,.33),boundD=sampleEncounter(bound,.33)
assert.equal(JSON.stringify(bound.centers),JSON.stringify(rev.centers))
assert.equal(revD.a[0],boundD.a[0])
assert.notDeepEqual(revD.a,boundD.a)
for(const d of [bound,rev,fly]){
 const e=encounterEvents(d.centers)
 assert.ok(e.first>.15&&e.first<.4)
 assert.equal(phaseName(e,e.first),'First pass')
 assert.equal(sampleEncounter(d,1).t,1)
 assert.equal(sampleEncounter(d,0).t,0)
 if(d===fly){
  assert.equal(e.apart,undefined)
  assert.ok(sampleEncounter(d,1).sep>sampleEncounter(d,0).sep)
 }else{
  assert.ok(e.first<e.apart&&e.apart<e.second)
  assert.equal(phaseName(e,e.apart),'Tidal tails')
  assert.equal(phaseName(e,e.second),'Second pass')
  assert.ok(sampleEncounter(d,1).sep<.15)
 }
}
const fine=run('capture',true)
const closest=d=>sampleEncounter(d,encounterEvents(d.centers).first).sep
const error=Math.abs(closest(bound)-closest(fine))
assert.ok(error<.001)
console.log('PASS · 3D rotation, circular tracer motion, all encounters, barycentre, event jumps.')
console.log('First pass separation at dt .013 and .0065',closest(bound),closest(fine),'difference in model units',error)
