import assert from 'node:assert/strict'
import {AU,C,G,roche,leg,masses,DAY} from '../js/features/math.js'
import {step,object,invariants,solar} from '../js/features/physics.js'
assert.ok(Math.abs(AU/C-499)<.1);assert.equal(roche(1,2,2),2.44)
assert.ok(leg(3,4,Date.UTC(2026,1,1))>170)
let pair=[object('A',[0,0,0],[0,0,0],1e23,2),object('B',[0,0,0],[0,0,0],1e23,2)]
assert.match(step(pair,10),/hit/)
function trial(dt){
 const speed=Math.sqrt(G*(masses[0]+masses[3])/AU)
 let a=object('A',[0,0,0],[0,0,0],masses[0],1),b=object('B',[AU,0,0],[0,speed,0],masses[3],1)
 let list=[a,b],E=invariants(list).e,max=0
 for(let t=0;t<DAY*365;t+=dt){
  assert.ok(!step(list,dt));max=Math.max(max,Math.abs((invariants(list).e-E)/E))
 }
 const phase=365*DAY*speed/AU
 return {dt,drift:max,error:Math.hypot(b.p[0]-a.p[0]-AU*Math.cos(phase),b.p[1]-a.p[1]-AU*Math.sin(phase))}
}
const a=trial(21600),b=trial(10800)
assert.ok(a.drift<1e-8&&b.error<a.error*.26)
console.log('1 AU',AU/C,a,b)
