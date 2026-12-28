import assert from 'node:assert/strict'
import {gpuGlobe} from '../js/surface.js'
import {magneticFrame,signal} from '../js/skyLab.js'

// Check that the drawn pole, observer and displayed pulse share a frame, including
// both poles, arbitrary orbit yaw and the wrap between successive revolutions.
for(const tilt of [0,48,90])for(const view of [0,31,48,90,132,180]){
 for(const yaw of [0,1.32,2*Math.PI])for(const phase of [0,.12,.42,.5,.95,1]){
  const o={tilt,view,yaw,phase},basis=magneticFrame(o)
  for(const axis of basis)assert.ok(Math.abs(Math.hypot(...axis)-1)<1e-10)
  for(const [i,j] of [[0,1],[0,2],[1,2]]){
   const dot=basis[i].reduce((a,v,k)=>a+v*basis[j][k],0)
   assert.ok(Math.abs(dot)<1e-10)
  }
  assert.ok(Math.abs(signal(phase,o)-Math.exp((Math.abs(basis[2][2])-1)/.055))<1e-10)
  assert.ok(Math.abs(signal(phase+1,o)-signal(phase,o))<1e-10)
 }
}
assert.equal(signal(0,{view:48,tilt:48}),1)
assert.equal(signal(.5,{view:90,tilt:90}),1)

// WebGL can accept a draw without producing any pixels. Never composite that
// frame in place of a globe. Check the actual CPU projection below, too.
const noop=()=>{},handlers={}
let reads=0,composites=0,pixel=[0,0,0,0]
const gl=new Proxy({
 getProgramParameter:()=>true,getShaderParameter:()=>true,isContextLost:()=>false,
 readPixels:(...args)=>{reads++;args.at(-1).set(pixel)},NO_ERROR:0,getError:()=>0
},{get:(o,k)=>o[k]??noop})
const gpu={addEventListener:(k,h)=>handlers[k]=h,getContext:()=>gl}
globalThis.devicePixelRatio=1
globalThis.window={fastDisplay:true,addEventListener:noop}
const map={},ctx={drawImage(){composites++}}
const detail=gpuGlobe(gpu,noop)
const draw=img=>detail(ctx,5,img,340,280,158,0,0,.12,.79,{},0)
assert.equal(draw(map),false)
assert.equal(composites,0)
handlers.webglcontextlost({preventDefault:noop})
assert.equal(draw(map),false)
handlers.webglcontextrestored()
pixel=[181,120,67,255]
assert.ok(draw(map)&&draw(map))
assert.equal(reads,2)
assert.equal(composites,2)
pixel=[0,0,0,255]
assert.equal(draw({}),false)
assert.equal(composites,2)

let result
const image=(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)})
function node(id){
 const el={width:0,height:0,clientWidth:1366,clientHeight:640,style:{setProperty:noop},dataset:{},
  setAttribute:noop,addEventListener:noop,before:noop,appendChild:noop}
 const brush=new Proxy({
  measureText:()=>({width:44}),createImageData:image,
  putImageData(img){el.pixels=img},
  createRadialGradient:()=>({addColorStop:noop}),
  getImageData(x,y,w,h){
   const m=image(w,h)
   for(let i=0;i<w*h;i++)m.data.set([30+(i%w)%185,109,161,255],4*i)
   return m
  },
  drawImage(canvas,x,y,w,h){
   if(id==='system'&&canvas.pixels){
    assert.ok(w>0&&h>0)
    const {width:n,data}=canvas.pixels,k=((n>>1)*n+(n>>1))*4
    result=data.slice(k,k+4)
   }
  }
 },{get:(o,k)=>o[k]??noop})
 el.getContext=type=>type==='webgl2'?gl:brush
 return el
}
const dom={}
globalThis.document={getElementById:id=>dom[id]??=node(id),createElement:()=>node()}
globalThis.getComputedStyle=()=>({paddingTop:0,paddingBottom:0,paddingLeft:0,paddingRight:0})
globalThis.Image=class{set src(url){if(url.includes('overview'))this.onload()}}
const {renderer}=await import('../js/render.js')
const state={flags:{},index:-1,zoom:1,reduced:true,auto:false,date:Date.UTC(2026,11,29)}
const scene=renderer(state,noop)
let now=0
for(const i of [5,1,2,3,4,6,7,8]){
 result=null;scene.focus(i);scene.frame(now+=100)
 assert.equal(dom.system.dataset.renderer,'canvas')
 assert.ok(result?.[0]>0&&result[3]===255,'Visible centre on planet '+i)
 const start=result
 scene.turn(.65,0);scene.frame(now+=100)
 assert.notDeepEqual(result,start)
 scene.turn(2*Math.PI-.65,2*Math.PI);scene.frame(now+=100)
 assert.deepEqual(result,start)
}
console.log('PASS · silent GPU failure, restoration, eight visible 360° globes, pulse geometry')
