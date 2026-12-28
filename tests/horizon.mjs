import assert from 'node:assert/strict'
import {tables,critical,turns,inverse,rayIndex,framing} from '../js/disk.js'
import {model} from '../js/horizon.js'

const {lut,field}=tables()
assert.ok(lut.byteLength+field.byteLength<3500000)
assert.strictEqual(tables().lut,lut)
for(const b of [1.7,2.45,critical-.005])assert.equal(inverse(lut,rayIndex(b),turns*3),1)
for(const b of [critical+.005,3,8,14])assert.equal(inverse(lut,rayIndex(b),turns*3),0)
for(const [w,h] of [[320,568],[390,844],[844,390],[1366,768],[1920,1080]]){
 const {cx,cy,rad}=framing(w,h,null,true,w<700,1,0)
 assert.equal(cx,w/2)
 assert.ok(rad*critical<Math.min(cx,cy))
}

// Stub just the Canvas storage. Test real CPU lens pixels and control state
// without a browser, a dependency on a GPU, or a network connection.
globalThis.window={lowPower:false,maxDetail:false}
globalThis.devicePixelRatio=1
globalThis.innerWidth=390
globalThis.innerHeight=844
let image,draws=0,removed=false
const ctx={
 createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},
 putImageData(frame){image=frame.data.slice();draws++}
}
globalThis.document={createElement(){return {style:{},dataset:{},setAttribute(){},remove(){removed=true},getContext(type){return type==='2d'?ctx:null}}}}
const holder={clientWidth:390,clientHeight:844,replaceChildren(c){this.canvas=c}}
const settings={target:holder,lens:true,running:true,flow:1,reset:0}
const render=model(settings)
const frame=(time)=>render(time,1,0,0,1,true,{x:195,y:276,width:366,height:338})
frame(0)
const first=image,{width,height}=holder.canvas
assert.equal(holder.canvas.dataset.renderer,'canvas')
assert.ok(height<500)
assert.equal(first[4*(Math.floor(height/2)*width+Math.floor(width/2))],0)
function diff(a,b){return a.reduce((n,x,i)=>n+(Math.abs(x-b[i])>12),0)}
frame(83)
assert.ok(diff(first,image)>1000)
settings.running=false;frame(165);frame(250)
assert.equal(draws,2)
const stopped=image
settings.lens=false;frame(333);assert.ok(diff(stopped,image)>1500)
settings.reset++;settings.lens=true;frame(416);assert.deepEqual(image,first)
settings.running=settings.orbit=true;frame(516);frame(616)
assert.ok(diff(first,image)>1000)
render.dispose();assert.equal(removed,true)
const end=draws;frame(716);assert.equal(draws,end)
console.log('Shadow, optical table, playback, pause, reset, orbit and disposal passed')
