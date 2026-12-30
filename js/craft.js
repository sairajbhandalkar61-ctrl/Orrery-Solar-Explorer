import * as THREE from './three.js'
import {finish,environment,highlights} from './lighting.js'
import {GLTFLoader} from './gltf.js'
const host=document.getElementById('craft')
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.01,1000)
const group=new THREE.Group()
const lamp=new THREE.DirectionalLight(0xffefdd,2.6)
lamp.position.set(5,5,5.2)
lamp.castShadow=true
Object.assign(lamp.shadow.camera,{left:-1.69,right:1.69,top:1.69,bottom:-1.69,near:6.8,far:10.8})
lamp.shadow.camera.updateProjectionMatrix()
lamp.shadow.bias=-.00017
lamp.shadow.normalBias=.0035
lamp.shadow.mapSize.set(1024,1024)
const rim=new THREE.DirectionalLight(0x9bcaff,2)
rim.position.set(-5,2,-3)
scene.add(group,lamp,rim,new THREE.HemisphereLight(0xffffff,0x96add1,.82))
let gl,post,cache={},prev='',previousSize=''
const lru=[]
function evict(name){
 const index=lru.indexOf(name)
 if(index>=0)lru.splice(index,1)
 lru.push(name)
 while(lru.length>3){
  const key=lru.shift()
  cache[key]?.traverse(o=>{
   if(!o.isMesh)return
   o.geometry.dispose()
   for(const m of [o.material].flat()){
    for(const value of Object.values(m))if(value?.isTexture&&!value.userData.sharedFinish)value.dispose()
    m.dispose()
   }
  })
  delete cache[key]
 }
}
export async function model(key,state,target=host){
 if(!gl){
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(context){
   gl=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true})
   gl.setPixelRatio(Math.min(2,devicePixelRatio))
   gl.toneMapping=THREE.ACESFilmicToneMapping
   gl.toneMappingExposure=1.03
   gl.shadowMap.type=THREE.PCFSoftShadowMap
   if(context.getExtension('EXT_color_buffer_float')){
    try{
     environment(gl,scene)
     post=highlights(gl)
    }catch{
     // A driver may expose WebGL2 but reject an HDR render target.
     gl.setRenderTarget(null)
    }
   }
  }else gl=(await import('./software.js?v=16')).software()
 }
 if(!cache[key]){
  let data=await new GLTFLoader().loadAsync('assets/models/'+key+'.glb')
  const obj=data.scene
  const bounds=new THREE.Box3().setFromObject(obj),size=bounds.getSize(new THREE.Vector3()).length()
  obj.traverse(o=>finish(o,key))
  obj.position.sub(bounds.getCenter(new THREE.Vector3()))
  let norm=new THREE.Group();norm.add(obj);norm.scale.setScalar(3.03/size);cache[key]=norm
 }
 const model=cache[key]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let lastAngle=0,lastTime=-1e6
 return function show(time,alpha,spin,lat,zoom,mob,box){
  if(target.firstChild!==gl.domElement||group.children[0]!==model){target.replaceChildren(gl.domElement);group.clear();group.add(model);cache[key]=model;evict(key);prev=''}
  let w=target===host?innerWidth:target.clientWidth,h=target===host?innerHeight:target.clientHeight,dim=[w,h,zoom,window.maxDetail,target===host,window.lowPower,devicePixelRatio].join(':')
  if(!w||!h)return
  if(gl.isWebGLRenderer){
   const want=window.maxDetail?2048:1024
   gl.shadowMap.enabled=!window.lowPower
   if(want!==lamp.shadow.mapSize.x){
    lamp.shadow.map?.dispose();lamp.shadow.map=null
    lamp.shadow.mapSize.set(want,want)
   }
  }
  if(dim!==prev){
   prev=dim
   const size=[w,h,window.maxDetail,devicePixelRatio,window.lowPower].join()
   if(size!==previousSize){previousSize=size;if(gl.isWebGLRenderer)gl.setPixelRatio(Math.min(Math.sqrt((window.lowPower?1100000:window.maxDetail?4800000:2300000)/(w*h)),window.maxDetail?Math.min(2.5,Math.max(1.5,devicePixelRatio)):Math.min(2,devicePixelRatio)));gl.setSize(w,h)}camera.aspect=w/h
   let centerX=mob?w*.5:(w-Math.min(398,Math.max(320,w*.29)))*.538,centerY=mob?(h*.61+5)*.5:h*.47
   if(target!==host){centerX=w*.5;centerY=h*.5}
   else if(box){centerX=box.x;centerY=box.y}
   camera.setViewOffset(w,h,w*.5-centerX,h*.5-centerY,w,h)
   camera.position.z=(mob?Math.max(5.5*h/w,8.8):Math.max(5.9,5.8*h/(w-398)))/zoom
   if(target!==host)camera.position.z=Math.max(5.8,5.8*h/w)/zoom
   else if(box)camera.position.z=5.65*h/Math.max(55,Math.min(box.width,box.height))/zoom
   camera.updateProjectionMatrix()
  }
  group.rotation.set((key==='juno'?.98:key==='webb'||key==='perseverance'?.5:.21)+lat,(key==='emu'||key==='crewSuit'?3.55:.47)-spin,-.13,'XYZ')
  lamp.intensity=1.3+state.light*2;rim.intensity=1.6+state.light*.5
  if(!gl.isWebGLRenderer)gl.domElement.style.filter='brightness('+(.64+.56*state.light)+') contrast(1.05) saturate(1.06)'
  gl.domElement.style.opacity=alpha
  const delta=spin-lastAngle
  const motion=!reduced&&!window.lowPower&&time-lastTime<160&&Math.abs(delta)>.035&&Math.abs(delta)<.65?Math.min(.012,Math.abs(delta)*.085):0
  lastAngle=spin;lastTime=time
  if(post&&!window.lowPower&&(window.maxDetail||w*h<1650000))post(scene,camera,target!==host,motion)
  else if(gl.isWebGLRenderer)gl.render(scene,camera)
  else gl.render(scene,camera,target!==host,motion)
 }
}
