// One transparent drawing surface for detailed planet views. The map and fallback
// projection remain available when WebGL2 is disabled or its context is lost.
export function gpuGlobe(canvas){
 let gl,prog,tex,source,locations={},blocked=false
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();blocked=true;canvas.hidden=true})
 canvas.addEventListener('webglcontextrestored',()=>{blocked=false;gl=null;source=null})
 function init(){
  gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false,desynchronized:true})
  if(!gl)throw Error('WebGL2 unavailable')
  locations={};prog=gl.createProgram()
  function compile(type,src){
   const sh=gl.createShader(type)
   gl.shaderSource(sh,src);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(prog,sh);gl.deleteShader(sh)
  }
  compile(gl.VERTEX_SHADER,`#version 300 es
  out vec2 xy;
  void main(){
   vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
   gl_Position=vec4(2.0*p-1.0,0,1);
   xy=gl_Position.xy*vec2(1.12,-1.12);
  }`)
  compile(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  in vec2 xy;
  uniform sampler2D skin;
  uniform float spin,lat,tilt,illum;
  uniform int body;
  out vec4 frag;
  void main(){
   float radius=length(xy);
   vec2 p=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*xy;
   float z=sqrt(max(0.,1.-dot(p,p)));
   vec3 normal=vec3(p,z);
   vec2 uv=vec2(0.5+(atan(p.x,z*cos(lat)-p.y*sin(lat))+spin)/6.2831853,0.5+asin(clamp(p.y*cos(lat)+z*sin(lat),-1.,1.))/3.14159265);
   vec3 rgb=texture(skin,uv).rgb;
   float az=-0.78-tilt;
   vec3 sun=vec3(vec2(cos(az),sin(az))*sqrt(max(0.,1.-illum*illum)),illum);
   float light=clamp(dot(normal,sun)+.04,0.,1.);
   if(body==2)rgb*=vec3(1.,.88,.68);
   if(body==5)rgb*=vec3(1.08,.99,.93);
   if(body==8)rgb*=vec3(.54,.77,1.2);
   if(body==7)rgb*=vec3(.93,1.18,1.23);
   rgb*=.13+1.07*sqrt(light);
   float rim=pow(1.-z,3.)*(.16+light*.84);
   rgb+=rim*(body==3?vec3(.17,.61,1.1):vec3(.31,.32,.34));
   float edge=max(.0001,fwidth(radius));
   float alpha=1.-smoothstep(1.-edge,1.+edge,radius);
   if(body==3){
    rgb+=light*vec3(0.,.036,.115);
    float glow=exp(-max(0.,radius-1.)*65.)*(.14+.46*light);
    rgb=mix(vec3(.18,.55,1.),rgb,alpha);
    alpha=max(alpha,glow);
   }
   frag=vec4(rgb,alpha);
  }`)
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }
 return function draw(i,img,x,y,r,spin,lat,tilt,illum){
  if(!img||blocked||i===0||i===6)return false
  try{
   if(!gl)init()
   let size=r*2.24,n=Math.min(window.maxDetail?2600:1850,Math.ceil(size*Math.min(2,devicePixelRatio)*(window.maxDetail?1.5:1)/128)*128)
   if(canvas.width!==n){canvas.width=canvas.height=n;gl.viewport(0,0,n,n)}
   if(img!==source){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    gl.generateMipmap(gl.TEXTURE_2D);source=img
   }
   const field=k=>locations[k]??=gl.getUniformLocation(prog,k)
   gl.uniform1i(field('body'),i);gl.uniform1f(field('lat'),lat);gl.uniform1f(field('tilt'),tilt)
   gl.uniform1f(field('spin'),spin+(i===3?1.72:i===5?.5:0));gl.uniform1f(field('illum'),illum)
   canvas.style.width=canvas.style.height=size+'px'
   canvas.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0)'
   canvas.hidden=false;gl.drawArrays(gl.TRIANGLES,0,3)
   return true
  }catch(error){blocked=true;canvas.hidden=true;return false}
 }
}
