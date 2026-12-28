import assert from 'node:assert/strict'
import {routeSketch,moonArc,jovianMoons,polarLight,meridians} from '../js/features/solar-art.js'
import {solarDistance,planetPath} from '../js/orbits.js'
import {J2000,DAY} from '../js/features/math.js'
globalThis.window={lowPower:false}
const stroke=[]
globalThis.Path2D=class{lineTo(x,y){stroke.push([x,y])}}
let depth=0
const c=new Proxy({
 save(){depth++},restore(){depth--},stroke(path){if(path)assert.ok(path instanceof Path2D)}
},{get:(o,k)=>o[k]||((...args)=>assert.ok(args.every(Number.isFinite)))})
const b=new Float32Array(36)
for(const date of [Date.UTC(2000,0,1),Date.UTC(2026,11,3),Date.UTC(2027,4,17),Date.UTC(2050,11,31)]){
 const day=(date-J2000)/(DAY*1000)
 for(let i=1;i<=8;i++){
  const {current}=planetPath(i,day)
  b.set(current,4*i)
  assert.ok(Math.abs(Math.hypot(...current)-solarDistance(i,date))<1e-10)
 }
 for(const mobile of [true,false]){
  stroke.length=0
  const project=(x,y,z)=>[x+y*.2,z+y*.4]
  routeSketch(c,project,b,0,mobile,false,true)
  for(const [i,pt] of [[3,stroke[0]],[5,stroke.at(-1)]]){
   const [x,y]=project(...b.slice(i*4,i*4+3))
   assert.ok(Math.hypot(pt[0]-x,pt[1]-y)<1e-5)
  }
  assert.ok(routeSketch(c,project,b,20,mobile,true).every(Number.isFinite))
  assert.ok(moonArc(c,12,32,1.5,day,true).every(Number.isFinite))
  jovianMoons(c,120,310,41,day,[1.769,3.551,7.155,16.69],true)
  meridians(c,20,30,40,.5,day)
  polarLight(c,110,310,30,12)
  assert.equal(depth,0)
 }
}
console.log('PASS · distances, projected route endpoints, annotation drawing')
