import * as THREE from './three.js'
import {GLTFLoader} from './gltf.js'
const host=document.getElementById('craft')
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.01,1000)
const group=new THREE.Group()
const lamp=new THREE.DirectionalLight(0xffefdd,2.6)
lamp.position.set(5,4,6)
const rim=new THREE.DirectionalLight(0x9bcaff,2)
rim.position.set(-5,2,-3)
scene.add(group,lamp,rim,new THREE.HemisphereLight(0xffffff,0x96add1,1.65))
let gl,cache={},prev='',previousSize=''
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
    for(const value of Object.values(m))if(value?.isTexture)value.dispose()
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
  }else gl=(await import('./software.js')).software()
 }
 if(!cache[key]){
  let data=await new GLTFLoader().loadAsync('assets/models/'+key+'.glb')
  const obj=data.scene
  const bounds=new THREE.Box3().setFromObject(obj),size=bounds.getSize(new THREE.Vector3()).length()
  obj.traverse(o=>{if(o.isMesh&&o.material.metalness>.6)o.material.metalness=.47})
  obj.position.sub(bounds.getCenter(new THREE.Vector3()))
  let norm=new THREE.Group();norm.add(obj);norm.scale.setScalar(3.03/size);cache[key]=norm
 }
 const model=cache[key]
 return function show(time,alpha,spin,lat,zoom,mob,box){
  if(target.firstChild!==gl.domElement){target.replaceChildren(gl.domElement);group.clear();group.add(model);cache[key]=model;evict(key);prev=''}
  let w=target===host?innerWidth:target.clientWidth,h=target===host?innerHeight:target.clientHeight,dim=[w,h,zoom,window.maxDetail,target===host].join(':')
  if(dim!==prev){
   prev=dim
   const size=[w,h,window.maxDetail,devicePixelRatio,window.lowPower].join()
   if(size!==previousSize){previousSize=size;if(gl.isWebGLRenderer)gl.setPixelRatio(Math.min(Math.sqrt(8000000/(w*h)),window.maxDetail?Math.min(2.5,Math.max(1.5,devicePixelRatio)):Math.min(2,devicePixelRatio)));gl.setSize(w,h)}camera.aspect=w/h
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
  if(!gl.isWebGLRenderer)gl.domElement.style.filter='brightness('+(.64+.56*state.light)+')'
  gl.domElement.style.opacity=alpha;gl.render(scene,camera)
 }
}
