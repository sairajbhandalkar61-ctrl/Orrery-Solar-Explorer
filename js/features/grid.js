// Illustrative potential surface in map coordinates. Mass is compressed for legibility.
const vertex=`#version 300 es
in vec2 plane;
uniform vec4 bodies[9];
uniform vec3 origin,ax,ay,az;
uniform vec2 viewport;
uniform float persp;
out vec2 uv; out float depth;
void main(){
 float phi=0.;
 for(int i=0;i<9;i++){
  vec3 delta=vec3(plane,0.)-bodies[i].xyz;
  phi+=bodies[i].w*inversesqrt(dot(delta,delta)+500.);
 }
 depth=1.-exp(-phi/115.);
 vec3 v=plane.x*ax+plane.y*ay-az*depth*175.;
 float factor=max(.35,1.-persp*v.z/2460.);
 vec2 p=(origin.xy*factor+v.xy)*2./viewport-vec2(factor);
 gl_Position=vec4(p.x,-p.y,0.,factor);uv=plane;
}`
const fragment=`#version 300 es
precision highp float;in vec2 uv;in float depth;out vec4 col;
void main(){
 vec2 v=uv/26.;
 vec2 d=abs(fract(v-.5)-.5)/max(fwidth(v),vec2(.0001));
 float a=(1.-smoothstep(.12,1.05,min(d.x,d.y)))*(1.-smoothstep(505.,766.,length(uv)));
 vec3 rgb=mix(vec3(.545,.91,.99),vec3(1.,.7,.278),smoothstep(.32,.78,depth));
 col=vec4(rgb,a*(.26+.34*depth));
}`
let target,render,failed=false,last='',cache
function init(){
 target=document.createElement('canvas')
 const g=target.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false})
 if(!g)throw Error('WebGL2 unavailable')
 target.onwebglcontextlost=e=>{e.preventDefault();failed=true}
 target.onwebglcontextrestored=()=>{failed=false;render=null;last=''}
 const prog=g.createProgram()
 for(const [type,src] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
  const sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh)
  if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh))
  g.attachShader(prog,sh);g.deleteShader(sh)
 }
 g.linkProgram(prog)
 if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog))
 g.useProgram(prog)
 const n=156,verts=[],tri=[]
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  verts.push(1550*(i/n-.5),1550*(j/n-.5))
  const k=j*(n+1)+i
  if(i<n&&j<n)tri.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
 }
 const loc=g.getAttribLocation(prog,'plane')
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(verts),g.STATIC_DRAW)
 g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0)
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri),g.STATIC_DRAW)
 const u=Object.fromEntries(['bodies[0]','origin','ax','ay','az','viewport','persp'].map(k=>[k,g.getUniformLocation(prog,k)]))
 return function paint(w,h,project,mag,persp,xyz){
  g.viewport(0,0,target.width,target.height);g.clear(g.COLOR_BUFFER_BIT)
  const origin=project(0,0,0)
  g.uniform3fv(u.origin,origin);g.uniform2f(u.viewport,w,h);g.uniform1f(u.persp,+persp)
  for(const [i,key] of ['ax','ay','az'].entries()){
   const v=project(+(i===0),+(i===1),+(i===2)),z=v[2]/mag,f=persp?1-z/2460:1
   g.uniform3f(u[key],(v[0]-origin[0])*f,(v[1]-origin[1])*f,z)
  }
  g.uniform4fv(u['bodies[0]'],xyz)
  g.drawElements(g.TRIANGLES,tri.length,g.UNSIGNED_SHORT,0)
 }
}
export function grid(c,project,mag,w,h,perspective,bodies){
 if(failed||window.lowPower)return false
 try{
  if(!render)render=init()
  const stamp=[w,h,perspective,...project(0,0,0),...project(100,100,100),...project(300,-400,-200),...bodies.map(v=>Math.round(v*mag*3))].join(',')
  if(last!==stamp){
   if(!cache)cache=document.createElement('canvas')
   if(target.width!==w||target.height!==h){target.width=cache.width=w;target.height=cache.height=h}
   render(w,h,project,mag,perspective,bodies)
   const ink=cache.getContext('2d');ink.clearRect(0,0,w,h);ink.drawImage(target,0,0)
   last=stamp
  }
  c.drawImage(cache,0,0,w,h);return true
 }catch{failed=true;return false}
}
