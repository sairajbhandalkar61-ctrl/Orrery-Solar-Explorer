// Use WebGL for projection only. The visible canvas is shared with the map and
// CPU renderer so switching renderers never depends on an overlay being painted.
export function gpuGlobe(canvas,invalidate){
 let nightImage,uploaded=false,verified=false
 let gl,prog,tex,source,locations={},blocked=false
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();blocked=true;verified=false;invalidate()})
 canvas.addEventListener('webglcontextrestored',()=>{blocked=false;gl=null;source=null;uploaded=false;invalidate()})
 function init(){
  gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false,stencil:false})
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
  uniform sampler2D skin,city;
  uniform float drift;
  uniform bool lights,clouds;
  float noise2(vec2 u){
   vec2 f=fract(u);f=f*f*(3.-2.*f);
   vec2 h=floor(u);
   vec4 seed=dot(h,vec2(1.,57.))+vec4(0.,1.,57.,58.);
   vec4 a=fract(sin(seed)*43758.5453);
   return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
  }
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
   // Suppress the mip seam where longitude wraps behind a tilted pole.
   if(abs(dFdx(uv.x))+abs(dFdy(uv.x))>.48)rgb=textureLod(skin,uv,0.).rgb;
   float az=-0.78-tilt;
   vec3 sun=vec3(vec2(cos(az),sin(az))*sqrt(max(0.,1.-illum*illum)),illum);
   float light=clamp(dot(normal,sun)+.04,0.,1.);
   if(body==2)rgb*=vec3(1.,.88,.68);
   if(body==5)rgb=(rgb-0.55)*1.18+0.55;
   if(body==8)rgb*=vec3(.54,.77,1.2);
   if(body==7)rgb*=vec3(.93,1.18,1.23);
   rgb*=.19+.92*sqrt(light);
   float rim=pow(1.-z,3.)*(.16+light*.84);
   rgb+=rim*(body==3?vec3(.17,.61,1.1):vec3(.31,.32,.34));
   float edge=max(.0001,fwidth(radius));
   float alpha=1.-smoothstep(1.-edge,1.+edge,radius);
   if(body==3){
    if(lights){
     vec3 n=texture(city,uv).rgb;
     rgb+=smoothstep(.14,.58,n.r)*vec3(1.,.72,.35)*(.88-.88*smoothstep(0.,.12,light));
    }
    if(clouds){
     float lon=6.2831853*(uv.x+drift);
     vec2 w=vec2(cos(lon)*5.+sin(lon)*4.,uv.y*29.+sin(lon)*1.6);
     float wisps=noise2(w)+.52*noise2(w*2.3)+.28*noise2(w*5.7)+.13*noise2(w*12.);
     rgb=mix(rgb,vec3(.95,.98,1.)*sqrt(light),smoothstep(1.02,1.5,wisps)*.48);
    }
    rgb+=light*vec3(0.,.036,.115);
    float glow=exp(-max(0.,radius-1.)*65.)*(.14+.46*light);
    rgb=mix(vec3(.18,.55,1.),rgb,alpha);
    alpha=max(alpha,glow);
   }
   frag=vec4(rgb,alpha);
  }`)
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  gl.uniform1i(gl.getUniformLocation(prog,'city'),1)
  gl.activeTexture(gl.TEXTURE0);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }
 return function draw(ctx,i,img,x,y,r,spin,lat,tilt,illum,flags,elapsed){
  if(!img||blocked||i===0||i===6)return false
  try{
   if(!gl)init()
   if(gl.isContextLost())return false
   let size=r*2.24,n=Math.min(window.lowPower?960:window.maxDetail?2600:1850,Math.ceil(size*Math.min(2,devicePixelRatio)*(window.maxDetail?1.5:1)/128)*128)
   if(canvas.width!==n||canvas.height!==n){
    canvas.width=canvas.height=n;gl.viewport(0,0,n,n);verified=false
   }
   if(img!==source){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    gl.generateMipmap(gl.TEXTURE_2D);source=img;verified=false
   }
   const field=k=>locations[k]??=gl.getUniformLocation(prog,k)
   if(i===3&&flags.lights&&!nightImage){
    nightImage=new Image();nightImage.onload=invalidate;nightImage.src='assets/textures/night.webp'
   }
   if(!uploaded&&nightImage?.naturalWidth){
    gl.activeTexture(gl.TEXTURE1)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,nightImage)
    gl.activeTexture(gl.TEXTURE0);uploaded=true
   }
   gl.uniform1i(field('lights'),uploaded&&flags.lights?1:0)
   gl.uniform1i(field('clouds'),flags.clouds&&!window.lowPower?1:0)
   gl.uniform1f(field('drift'),elapsed*.003)
   gl.uniform1i(field('body'),i);gl.uniform1f(field('lat'),lat);gl.uniform1f(field('tilt'),tilt)
   gl.uniform1f(field('spin'),spin);gl.uniform1f(field('illum'),illum)
   gl.drawArrays(gl.TRIANGLES,0,3)
   // Texture upload and drawing failures can set an error without throwing.
   // Probe only on a map/buffer change, never synchronize the GPU every frame.
   if(!verified){
    const sample=new Uint8Array(4)
    gl.readPixels(n>>1,n>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample)
    if(gl.getError()!==gl.NO_ERROR||sample[3]<245||Math.max(...sample.subarray(0,3))<3){
     blocked=true;return false
    }
    verified=true
   }
   ctx.drawImage(canvas,x-size*.5,y-size*.5,size,size)
   return true
  }catch{blocked=true;return false}
 }
}
