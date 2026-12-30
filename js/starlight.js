import {galaxyLight} from './galaxy-light.js?v=17'
// A shared additive point renderer. Two position buffers can be adjacent samples
// of the encounter. No screen-space deformation or prerecorded image is used.
export function projection(yaw,tilt,roll=0){
 const c=Math.cos(yaw),s=Math.sin(yaw),f=Math.sin(tilt),g=Math.cos(tilt)
 const t=Math.cos(roll),r=Math.sin(roll)
 const u=[t*c-r*f*s,-t*s-r*f*c,r*g]
 const v=[r*c+t*f*s,-r*s+t*f*c,-t*g]
 const n=[g*s,g*c,f]
 return {u,v,n,project:(x,y,z=0)=>[u[0]*x+u[1]*y+u[2]*z,v[0]*x+v[1]*y+v[2]*z,n[0]*x+n[1]*y+n[2]*z]}
}
export function randomSequence(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
// Color is an artistic stellar population cue. Apparent size is a point-spread
// width, not the physical size of a star. Only a few knots resolve into halos.
export function light(out,i,tone,flux,radius){
 const j=i*4
 const warm=Math.max(0,tone),cool=Math.max(0,-tone)
 out[j]=flux*(1-.51*cool)
 out[j+1]=flux*(1-.36*warm-.16*cool)
 out[j+2]=flux*(1-.67*warm)
 out[j+3]=radius
}
export function luminosity(rng,amount=1){
 const x=rng(),hi=x**48
 return [amount*(.102+.73*x**4+1.12*hi+1.69*hi**7),.46+.28*x**6+.83*hi**4+1.07*hi**15]
}
function gpu(canvas){
 const gl=canvas.getContext('webgl2',{depth:false,alpha:false,antialias:false,desynchronized:true})
 if(!gl)return
 const program=gl.createProgram(),buffers=[]
 function compile(type,src){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,'#version 300 es\n'+src)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`
 layout(location=0) in vec3 p0;
 layout(location=1) in vec3 p1;
 layout(location=2) in vec4 star;
 uniform vec3 u,v,n;
 uniform vec2 frame;
 uniform float t,unit,amplitude,spread,offset,lift;
 out vec3 col;
 out float halo;
 void main(){
  vec3 pos=mix(p0,p1,t)*unit;
  float depth=clamp(1.+dot(n,pos)*.16,.76,1.28);
  vec2 xy=vec2(dot(u,pos),dot(v,pos));
  gl_Position=vec4(xy*frame+vec2(offset,lift),0.,1.);
  halo=step(.82,star.w);
  gl_PointSize=max(2.,star.w*spread*depth*(5.+halo*4.));
  col=star.rgb*depth*amplitude;
 }`)
 compile(gl.FRAGMENT_SHADER,`
 precision highp float;
 in vec3 col;
 in float halo;
 out vec4 color;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float r=dot(p,p)*(25.+halo*56.);
  float weight=exp(-1.37*r)+halo*(.121*exp(-.205*r)+.019*exp(-.067*r));
  color=vec4(col*weight,1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc={}
 for(const k of ['u','v','n','frame','t','unit','amplitude','spread','offset','lift'])loc[k]=gl.getUniformLocation(program,k)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
 for(let i=0;i<3;i++){buffers.push(gl.createBuffer());gl.enableVertexAttribArray(i)}
 const loaded=[]
 function upload(i,arr,always=false){
  if(!always&&loaded[i]===arr)return
  gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i])
  if(loaded[i]?.constructor===arr.constructor&&loaded[i].length===arr.length)gl.bufferSubData(gl.ARRAY_BUFFER,0,arr)
  else gl.bufferData(gl.ARRAY_BUFFER,arr,gl.DYNAMIC_DRAW)
  gl.vertexAttribPointer(i,i===2?4:3,arr instanceof Int16Array?gl.SHORT:gl.FLOAT,false,0,0)
  loaded[i]=arr
 }
 return {
  draw({a,b,t,unit,colors,proj,scale,amplitude,spread,dynamic,offset,lift,accumulate}){
   const w=canvas.width,h=canvas.height
   gl.viewport(0,0,w,h);if(!accumulate)gl.clear(gl.COLOR_BUFFER_BIT)
   upload(0,a,dynamic)
   // A static disk uses just one position attribute.
   if(a===b){gl.disableVertexAttribArray(1);gl.vertexAttrib3f(1,0,0,0)}
   else{gl.enableVertexAttribArray(1);upload(1,b)}
   upload(2,colors)
   gl.uniform1f(loc.lift,lift);gl.uniform1f(loc.offset,2*offset/w);gl.uniform1f(loc.t,t);gl.uniform1f(loc.unit,unit)
   gl.uniform1f(loc.amplitude,amplitude);gl.uniform1f(loc.spread,spread)
   gl.uniform3fv(loc.u,proj.u);gl.uniform3fv(loc.v,proj.v);gl.uniform3fv(loc.n,proj.n)
   gl.uniform2f(loc.frame,2*scale/w,-2*scale/h)
   gl.drawArrays(gl.POINTS,0,a.length/3)
  },
  dispose(){for(const b of buffers)gl.deleteBuffer(b);gl.deleteProgram(program)}
 }
}
// Both paths integrate the same radial brightness profile. A lookup table keeps
// exponential functions out of the software renderer's pixel loop.
const kernel=Float32Array.from({length:4096},(_,i)=>Math.exp(-1.37*i/128))
const halo=Float32Array.from(kernel,(v,i)=>v+.121*Math.exp(-.205*i/128)+.019*Math.exp(-.067*i/128))
function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:false,desynchronized:true})
 let img,clear
 return {
  draw({a,b,t,unit,colors,proj,scale,amplitude,spread,offset,lift,accumulate}){
   const w=canvas.width,h=canvas.height
   if(!img||img.width!==w||img.height!==h){
    img=ctx.createImageData(w,h);clear=new Uint32Array(img.data.buffer)
   }
   if(!accumulate)clear.fill(0xff000000)
   const D=img.data,{u,v,n}=proj
   for(let i=0,j=0;i<a.length;i+=3,j+=4){
    const x=(a[i]+t*(b[i]-a[i]))*unit,y=(a[i+1]+t*(b[i+1]-a[i+1]))*unit,z=(a[i+2]+t*(b[i+2]-a[i+2]))*unit
    const X=w*.5+offset+scale*(x*u[0]+y*u[1]+z*u[2])-.5,Y=h*(.5-lift*.5)+scale*(x*v[0]+y*v[1]+z*v[2])-.5
    if(X<-32||Y<-32||X>=w+32||Y>=h+32)continue
    const depth=Math.max(.76,Math.min(1.28,1+.16*(x*n[0]+y*n[1]+z*n[2])))
    const weight=depth*amplitude*255,r=colors[j]*weight,g=colors[j+1]*weight,blue=colors[j+2]*weight
    const size=colors[j+3],radius=Math.max(.4,size*spread*depth)
    // Subpixel stars deposit their energy in the four nearest pixels.
    // Reserve the wider kernel for resolved stars and glowing cores.
    if(radius<.79&&size<.82&&X>=0&&Y>=0&&X<w-1&&Y<h-1){
     const ix=X|0,iy=Y|0,fx=X-ix,fy=Y-iy,k=4*(iy*w+ix)
     const energy=2.29*radius*radius
     const a0=energy*(1-fy),a1=energy*fy
     const f0=a0*(1-fx),f1=a0*fx,f2=a1*(1-fx),f3=a1*fx
     const p=k+4*w
     D[k]+=r*f0;D[k+1]+=g*f0;D[k+2]+=blue*f0
     D[k+4]+=r*f1;D[k+5]+=g*f1;D[k+6]+=blue*f1
     D[p]+=r*f2;D[p+1]+=g*f2;D[p+2]+=blue*f2
     D[p+4]+=r*f3;D[p+5]+=g*f3;D[p+6]+=blue*f3
     continue
    }
    const lut=size>=.82?halo:kernel,cut=radius*(size>=.82?4.5:2.35)
    const x1=Math.max(0,Math.ceil(X-cut)),x2=Math.min(w-1,Math.floor(X+cut))
    const y1=Math.max(0,Math.ceil(Y-cut)),y2=Math.min(h-1,Math.floor(Y+cut)),inv=128/(radius*radius)
    for(let yy=y1;yy<=y2;yy++){
     let k=4*(yy*w+x1)
     const dd=(yy-Y)*(yy-Y)
     for(let xx=x1;xx<=x2;xx++,k+=4){
      const q=(((xx-X)*(xx-X)+dd)*inv)|0
      if(q>=4096)continue
      const f=lut[q]
      D[k]+=f*r;D[k+1]+=f*g;D[k+2]+=f*blue
     }
    }
   }
   ctx.putImageData(img,0,0)
  },
  dispose(){img=clear=null}
 }
}
export function starScreen(layer,redraw){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let canvas,engine,backdrop,last,deckActive=false,dead=false,fast=false
 function fresh(){
  backdrop?.dispose();last=null;deckActive=false
  canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText='mix-blend-mode:screen;position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none'
  layer.replaceChildren(canvas)
  backdrop=galaxyLight(layer,redraw)
 }
 function fallback(){
  if(dead)return
  engine?.dispose();fresh()
  // Software compositing uses a single visible canvas. Keep the point
  // buffer offscreen and avoid a second full-window CSS blending pass.
  canvas.remove();engine=software(canvas);fast=false;redraw?.()
 }
 fresh()
 try{engine=gpu(canvas)}catch{}
 if(!engine)fallback()
 else{
  fast=true
  canvas.addEventListener('webglcontextlost',fallback,{once:true})
 }
 return {
  get fast(){return fast},
  draw({a,b=a,t=0,unit=1,colors,proj,scale,w,h,dpr=1,amplitude=1,spread=1,dynamic=false,offset=0,bodies=[{}],clouds=0,origin=false,deck=false,phase=0}){
   const ratio=Math.min(dpr,globalThis.lowPower?1.1:fast?2.25:1.55,Math.sqrt((fast?6600000:2850000)/(w*h)))
   const W=Math.max(1,Math.round(w*ratio)),H=Math.max(1,Math.round(h*ratio))
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   if(deck!==deckActive){
    canvas.style.clipPath=deck?'inset(0 0 33% 0)':''
    deckActive=deck
   }
   const frame={a,b,t,unit,colors,proj,scale:scale*ratio,spread:spread*ratio,dynamic,offset:offset*ratio,lift:deck?.29:0,bodies,clouds,origin,deck,phase}
   // Integrate two short exposures along the actual camera path. Do not
   // smear text, scrubs, a paused frame, or sudden changes of viewpoint.
   let trail=0
   if(last&&last.deck===deck&&last.origin===origin&&Math.abs(last.phase-phase)<.009&&!globalThis.lowPower&&!reduce.matches){
    const {u,v}=proj,U=last.proj.u,V=last.proj.v
    const movement=Math.hypot(u[0]-U[0],u[1]-U[1],v[2]-V[2],v[1]-V[1])
    if(movement*scale>(fast?2:7)&&movement<.21&&ratio>.7){
     const f=Math.min(.35,4/(movement*scale))
     const lerp=(vec,prev)=>vec.map((x,i)=>x+f*(prev[i]-x))
     const prior={u:lerp(u,U),v:lerp(v,V),n:proj.n}
     trail=f*(u[1]*U[0]-u[0]*U[1])
     engine.draw({...frame,proj:prior,amplitude:amplitude*.24})
     frame.accumulate=true;frame.dynamic=false
    }
   }
   frame.trail=trail;frame.amplitude=amplitude*(frame.accumulate?.76:1)
   engine.draw(frame)
   backdrop.draw(frame,canvas,fast)
   last={proj,phase,deck,origin}
  },
  dispose(){dead=true;backdrop.dispose();engine.dispose();canvas.width=canvas.height=0;canvas.remove()}
 }
}
