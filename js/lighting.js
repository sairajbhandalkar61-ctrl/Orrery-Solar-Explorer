import {hdrSky} from './radiance.js'
// A small linear-radiance probe. The key, strip light and cool horizon
// remain fixed while a model turns, so reflections move across its surface.
import * as T from './three.js'

export function environment(renderer,scene){
 const {width:w,height:h,values:sky}=hdrSky(),values=sky.slice()
 for(let y=0;y<h;y++){
  const lat=Math.PI*((y+.5)/h-.5),sy=Math.sin(lat),c=Math.cos(lat)
  for(let x=0;x<w;x++){
   const lon=Math.PI*2*((x+.5)/w-.5),sx=c*Math.cos(lon),sz=c*Math.sin(lon)
   const sun=32*Math.pow(Math.max(0,sx*.57+sy*.57+sz*.59),150)
   const strip=5*Math.exp(-Math.pow((sx+.53)*19,2)-Math.pow((sy-.19)*2.8,2))*Math.max(0,sz)
   const dust=.32*Math.exp(-Math.pow((sy+.21+sx*.18)*12,2))
   const fill=.05+.12*(1+sy)+.17*Math.max(0,-sz)
   const k=(y*w+x)*4
   values[k]+=sun+strip*.72+dust*.37+fill*.92
   values[k+1]+=sun*.91+strip*.86+dust*.71+fill
   values[k+2]+=sun*.75+strip+dust+fill*1.18
   values[k+3]=1
  }
 }
 const tex=new T.DataTexture(values,w,h,T.RGBAFormat,T.FloatType)
 tex.mapping=T.EquirectangularReflectionMapping
 if(renderer.extensions.has('OES_texture_float_linear'))tex.minFilter=tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 const probe=new T.PMREMGenerator(renderer)
 try{scene.environment=probe.fromEquirectangular(tex).texture}
 finally{tex.dispose();probe.dispose()}
}

// Repeating material grain for metal and woven cloth. Respect authored maps
// and UVs, and reuse this small texture set for every model in the fleet.
const materials=new Map()
function microSurface(fabric){
 if(materials.has(fabric))return materials.get(fabric)
 const n=128,normal=new Uint8Array(n*n*4),orm=new Uint8Array(n*n*4)
 let seed=159
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=4*(x+y*n),s=x*Math.PI/4,t=y*Math.PI/4
  const a=fabric?Math.sin(s)*Math.cos(t):rand()-.5
  const b=fabric?Math.sin(t)*Math.cos(s):Math.sin(t*3)+rand()-.5
  const pits=Math.max(0,-a*b)
  normal[k]=128+19*a;normal[k+1]=128+22*b;normal[k+2]=253;normal[k+3]=255
  orm[k]=255-Math.min(55,pits*100);orm[k+1]=Math.min(255,220+23*rand()+10*b);orm[k+2]=orm[k+3]=255
 }
 function tile(data){
  const tex=new T.DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(6,6)
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true;tex.userData.sharedFinish=true
  return tex
 }
 const maps={normal:tile(normal),orm:tile(orm)}
 materials.set(fabric,maps)
 return maps
}
export function finish(mesh,key){
 if(!mesh.isMesh)return
 mesh.receiveShadow=true
 mesh.castShadow=!mesh.material.transparent
 for(const m of [mesh.material].flat()){
  if(!m.isMeshStandardMaterial)continue
  const id=m.name.toLowerCase()
  const mirror=/mirror/.test(id)
  const visor=key==='emu'&&/blinn/.test(id)&&m.color.r>m.color.b*2
  const pane=visor||/glass|visor|transparent|clear|shiny.panel|solarpanel|aceshelme.008/.test(id)
  const foil=/foil|gold|brass|aluminum|metal|gunmetal/.test(id)
  if(mirror||visor){
   m.color.set(mirror?0xffc660:0xd29244)
   m.metalness=.94;m.roughness=mirror?.15:.19
  }else if(pane){
   m.roughness=.17;m.metalness=.32
  }else if(foil){
   m.metalness=Math.max(.72,m.metalness)
   if(!m.roughnessMap)m.roughness=T.MathUtils.clamp(m.roughness,.22,.57)
  }else if(key==='emu'||key==='crewSuit'||key==='Astra'){
   m.roughness=/blinn/.test(id)?.46:.89
   m.metalness=.02
  }
  if(mesh.geometry.attributes.uv&&mesh.geometry.attributes.normal&&!mirror&&!pane&&!m.transparent){
   const cloth=key==='emu'||key==='crewSuit'||key==='Astra'
   const maps=microSurface(cloth)
   if(!m.normalMap){
    m.normalMap=maps.normal
    m.normalScale.setScalar(cloth?.34:.15)
   }
   m.roughnessMap??=maps.orm
   if(!m.aoMap){m.aoMap=maps.orm;m.aoMapIntensity=.68}
  }
  m.envMapIntensity=mirror||pane?1.65:m.metalness>.6?1.25:.68
 }
}

// HDR compositing for bright mirror and foil reflections. Preserve the
// transparent background so highlights never affect labels or the UI.
export function highlights(renderer){
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,samples:2})
 const reflected=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
 const bounds=new T.Box3()
 const pass=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const size=new T.Vector2()
 const material=new T.ShaderMaterial({
  uniforms:{source:{value:target.texture},mirrorView:{value:reflected.texture},deck:{value:-1},motion:{value:0}},depthTest:false,depthWrite:false,blending:T.NoBlending,
  vertexShader:`varying vec2 vUv;
   void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 vUv;
   uniform sampler2D source,mirrorView;
   uniform float deck,motion;
   vec3 glow(float level){
    vec4 c=textureLod(source,vUv,level);
    return max(vec3(0.),c.rgb-c.a*.93);
   }
   void main(){
    vec4 c=texture2D(source,vUv);
    if(abs(motion)>.0001){
     vec2 stepUV=vec2(motion*(.6-abs(vUv.y-.5)),0.);
     c=c*.52+.24*(texture2D(source,vUv+stepUV)+texture2D(source,vUv-stepUV));
    }
    if(deck>0.&&vUv.y<deck+.035){
     float d=max(0.,deck-vUv.y);
     float wave=.0007*sin(vUv.y*532.+vUv.x*31.)+.0004*cos(731.*vUv.y);
     vec2 uv=vUv+vec2(wave,0.);
     vec4 reflected=.5*texture2D(mirrorView,uv)+.25*texture2D(mirrorView,uv+vec2(.002,0.))+.25*texture2D(mirrorView,uv-vec2(.002,0.));
     float ground=1.-smoothstep(deck-.018,deck+.035,vUv.y);
     float contact=exp(-pow(abs(vUv.x-.5)*6.,2.)-d*d*480.);
     vec3 floorLight=vec3(.029,.032,.04)*(1.-contact*.92);
     float reflectance=.32*exp(-d*11.);
     vec3 under=floorLight+reflected.rgb*reflectance;
     c.rgb+=under*ground*(1.-c.a);
     c.a+=ground*(1.-c.a);
    }
    vec3 light=glow(2.8)*.18+glow(4.8)*.16+glow(6.)*.08;
    vec3 grade=mix(vec3(.93,.99,1.08),vec3(1.035,1.01,.965),smoothstep(.024,.7,dot(c.rgb,vec3(.22,.71,.07))));
    gl_FragColor=vec4((c.rgb+light)*grade,c.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.a=max(c.a,max(max(gl_FragColor.r,gl_FragColor.g),gl_FragColor.b));
   }`
 })
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
 return (scene,view,platform,motion)=>{
  renderer.getDrawingBufferSize(size)
  target.setSize(size.x,size.y)
  renderer.setRenderTarget(target)
  renderer.render(scene,view)
  const u=material.uniforms
  u.motion.value=motion
  u.deck.value=-1
  if(platform){
   // The showroom uses a horizontal mirror plane just below the model.
   // Reflect the world transform, then sample the second view on the floor.
   const item=scene.children[0]
   const y=bounds.setFromObject(item).min.y-.045
   const edge=.5+y*view.projectionMatrix.elements[5]/(2*view.position.z)-view.projectionMatrix.elements[9]*.5
   if(edge>.005){
    reflected.setSize(Math.max(1,size.x>>1),Math.max(1,size.y>>1))
    const refresh=renderer.shadowMap.autoUpdate
    try{
     renderer.shadowMap.autoUpdate=false
     item.position.y=2*y;item.scale.y=-1
     renderer.setRenderTarget(reflected)
     renderer.render(scene,view)
     u.deck.value=edge
    }finally{
     item.scale.y=1;item.position.y=0;item.updateMatrixWorld()
     renderer.shadowMap.autoUpdate=refresh
    }
   }
  }
  renderer.setRenderTarget(null)
  renderer.render(pass,camera)
 }
}
