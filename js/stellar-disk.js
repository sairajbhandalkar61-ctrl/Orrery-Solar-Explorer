// Project the same spiral particle field as the original galaxy exhibit.
// A single vertex buffer carries every star. The catalogue uses the identical
// projection on the CPU so a marker stays attached as the view is rotated.
import {spiralField} from './galaxy.js'
export function projection(yaw,tilt,roll){
 const c=Math.cos(yaw),s=Math.sin(yaw),f=Math.sin(tilt),g=Math.cos(tilt)
 const t=Math.cos(roll),r=Math.sin(roll)
 const u=[t*c-r*f*s,-t*s-r*f*c,r*g]
 const v=[r*c+t*f*s,-r*s+t*f*c,-t*g]
 return {u,v,project:(x,y,z=0)=>[u[0]*x+u[1]*y+u[2]*z,v[0]*x+v[1]*y+v[2]*z,g*(s*x+c*y)+z*f]}
}
// Give this view its own central bar, a warm diffuse disk and wisps along
// the arms. The synthetic star field is independent of the measured markers.
let diskPoints
function milkyField(){
 if(diskPoints)return diskPoints
 let seed=87211
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const normal=()=>random()+random()+random()+random()-2
 const source=spiralField(),pts=new Float32Array(source.length+6*46000)
 for(let j=0;j<source.length;j+=6){
  const x=source[j],y=source[j+1],r=Math.hypot(x,y)
  const warp=.024*Math.sin(18*x+4*y)*Math.sin(21*y-7*x)+.009*Math.cos(41*y+27*x)
  const spread=random()**5*.13*r
  pts[j]=x-y*warp+spread*normal()
  pts[j+1]=y+x*warp+spread*normal()
  pts[j+2]=source[j+2]+spread*normal()*.27
  const tint=Math.min(1,r*1.9)
  const dust=.78+.22*Math.sin(32*x+14*y+5*Math.cos(9*y+8*x))
  pts[j+3]=source[j+3]*dust*(1.38-.22*tint)
  pts[j+4]=source[j+4]*dust*1.07
  pts[j+5]=source[j+5]*dust*(.66+.37*tint)
 }
 for(let j=source.length;j<pts.length;j+=6){
  const a=normal()*.214,b=normal()*.049
  const f=.055*random()*(1-Math.min(1,Math.abs(a)*2.97))
  pts[j]=a*.89-b*.456;pts[j+1]=a*.456+b*.89;pts[j+2]=normal()*.035
  pts[j+3]=255*f;pts[j+4]=189*f;pts[j+5]=113*f
 }
 diskPoints=pts
 return pts
}
function hardware(canvas,points){
 const gl=canvas.getContext('webgl2',{alpha:true,depth:false,antialias:false,premultipliedAlpha:true})
 if(!gl)return
 const program=gl.createProgram(),buffer=gl.createBuffer()
 function compile(type,source){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,'#version 300 es\n'+source)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
  gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`
  layout(location=0) in vec3 star;
  layout(location=1) in vec3 light;
  uniform vec3 horizontal,vertical;
  uniform vec2 frame;
  uniform float intensity,diameter;
  out vec3 flux;
  void main(){
    vec2 xy=vec2(dot(horizontal,star),dot(vertical,star));
    gl_Position=vec4(xy*frame,0.,1.);
    gl_PointSize=diameter;
    flux=light*intensity;
  }`)
 compile(gl.FRAGMENT_SHADER,`
  precision mediump float;
  in vec3 flux;
  out vec4 frag;
  void main(){
   vec2 r=gl_PointCoord*2.-1.;
   float energy=max(0.,1.-dot(r,r));
   vec3 rgb=flux*energy*energy;
   frag=vec4(rgb,max(rgb.r,max(rgb.g,rgb.b)));
  }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Galaxy shader link failed')
 gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i)
 }
 gl.enable(gl.BLEND)
 gl.blendFunc(gl.ONE,gl.ONE)
 const loc=key=>gl.getUniformLocation(program,key)
 const axisU=loc('horizontal'),axisV=loc('vertical'),frame=loc('frame'),intensity=loc('intensity'),diameter=loc('diameter')
 return {
  draw({u,v},scale,ratio){
   const w=canvas.width,h=canvas.height
   gl.viewport(0,0,w,h)
   gl.clear(gl.COLOR_BUFFER_BIT)
   gl.uniform3fv(axisU,u)
   gl.uniform3fv(axisV,v)
   gl.uniform2f(frame,2*scale*ratio/w,-2*scale*ratio/h)
   const brightness=Math.min(2.7,scale/310)*(.57+.43*Math.min(1,2.5*Math.abs(u[0]*v[1]-u[1]*v[0])))
   for(const [sz,power,stride] of [[11,.8,7],[4.3,.95,1],[1.95,1.35,1]]){
    gl.uniform1f(diameter,sz*ratio)
    gl.uniform1f(intensity,brightness*power*stride/(.262*sz*sz*255))
    for(let i=0;i<2;i++)gl.vertexAttribPointer(i,3,gl.FLOAT,false,24*stride,12*i)
    gl.drawArrays(gl.POINTS,0,Math.floor(points.length/6/stride))
   }
  },
  dispose(){gl.deleteProgram(program);gl.deleteBuffer(buffer)}
 }
}
// Canvas fallback for older GPUs, software-only browsers and context loss.
function software(canvas,points){
 const ctx=canvas.getContext('2d'),tmp=document.createElement('canvas'),work=tmp.getContext('2d')
 let raw
 return {
  draw({u,v},scale,ratio){
   const w=canvas.width,h=canvas.height
   if(!raw||raw.width!==w||raw.height!==h){
    tmp.width=w;tmp.height=h;raw=work.createImageData(w,h)
   }
   const D=raw.data;D.fill(0)
   const mag=scale*ratio,f=Math.min(2.8,mag/365)*Math.min(1,mag/330+.22)
   for(let j=0;j<points.length;j+=6){
    const x=points[j],y=points[j+1],z=points[j+2]
    const X=w/2+mag*(u[0]*x+u[1]*y+u[2]*z),Y=h/2+mag*(v[0]*x+v[1]*y+v[2]*z)
    if(X<1||X>=w-1||Y<1||Y>=h-1)continue
    const a=X|0,b=Y|0,k=(b*w+a)*4,fx=X-a,fy=Y-b
    for(let q=0;q<3;q++){
     const val=points[j+3+q]*f
     D[k+q]+=val*(1-fx)*(1-fy);D[k+q+4]+=val*fx*(1-fy)
     D[k+q+w*4]+=val*(1-fx)*fy;D[k+q+w*4+4]+=val*fx*fy
    }
   }
   for(let k=3;k<D.length;k+=4){
    const m=Math.max(D[k-3],D[k-2],D[k-1])
    if(m){D[k]=m;D[k-1]*=255/m;D[k-2]*=255/m;D[k-3]*=255/m}
   }
   work.putImageData(raw,0,0)
   ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter'
   for(const [blur,opacity] of [[14,.93],[3,.92],[0,1]]){
    ctx.filter=blur?'blur('+blur+'px)':'none';ctx.globalAlpha=opacity;ctx.drawImage(tmp,0,0)
   }
   ctx.filter='none';ctx.globalAlpha=1
  },
  dispose(){tmp.width=tmp.height=0}
 }
}
export function makeDisk(layer,invalidate){
 const points=milkyField()
 let engine,canvas,fast=false,dead=false
 function fallback(){
  if(dead)return
  engine?.dispose()
  canvas=document.createElement('canvas')
  layer.replaceChildren(canvas)
  engine=software(canvas,points)
  fast=false
  invalidate()
 }
 canvas=document.createElement('canvas')
 layer.replaceChildren(canvas)
 try{engine=hardware(canvas,points)}catch{}
 if(!engine)fallback()
 else{
  fast=true
  canvas.addEventListener('webglcontextlost',fallback,{once:true})
 }
 return {
  draw(proj,scale,w,h,dpr){
   const r=fast?Math.min(1.75,dpr):Math.min(1.4,dpr,1050/Math.max(w,h))
   const width=Math.ceil(w*r),height=Math.ceil(h*r)
   if(canvas.width!==width||canvas.height!==height){
    canvas.width=width;canvas.height=height
   }
   engine.draw(proj,scale,r)
  },
  get fast(){return fast},
  dispose(){dead=true;engine.dispose();canvas.width=canvas.height=0}
 }
}
