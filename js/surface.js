import {relief} from './finish-map.js'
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
  uniform sampler2D skin,city,terrain;
  uniform float shutter;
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
   if(abs(shutter)>.00005){
    vec2 offset=vec2(shutter,0.);
    rgb=rgb*.56+.22*(texture(skin,uv-offset).rgb+texture(skin,uv+offset).rgb);
   }
   vec4 surface=texture(terrain,uv);
   vec3 east=vec3(z*cos(lat)-p.y*sin(lat),p.x*sin(lat),-p.x*cos(lat));
   east/=max(length(east),.01);
   vec2 slope=(surface.rg*255.-128.)/128.;
   normal=normalize(normal+east*slope.x+cross(normal,east)*slope.y);
   float az=-0.78-tilt;
   vec3 sun=vec3(vec2(cos(az),sin(az))*sqrt(max(0.,1.-illum*illum)),illum);
   float nl=dot(normal,sun);
   float light=max(nl,0.);
   float terminator=smoothstep(-.085,.085,nl);
   float wrapped=.5*(nl+sqrt(nl*nl+.0049));
   if(body==2)rgb*=vec3(1.,.88,.68);
   if(body==5)rgb=(rgb-0.55)*1.18+0.55;
   if(body==8)rgb*=vec3(.54,.77,1.2);
   if(body==7)rgb*=vec3(.93,1.18,1.23);
   rgb=clamp(rgb,0.,1.);
   // Approximate ocean mask from the day map. Exclude white ice and clouds.
   bool earth=body==3;
   float water=earth?smoothstep(.032,.145,rgb.b-rgb.r)*(1.-smoothstep(.28,.68,rgb.r)):0.;
   float cloud=0.;
   if(earth&&clouds){
    float lon=6.2831853*(uv.x+drift);
    vec2 w=vec2(cos(lon)*5.+sin(lon)*4.,uv.y*29.+sin(lon)*1.6);
    float wisps=noise2(w)+.52*noise2(w*2.3)+.28*noise2(w*5.7)+.13*noise2(w*12.);
    cloud=smoothstep(1.02,1.5,wisps)*.5;
    water*=1.-cloud;
    rgb=mix(rgb,vec3(.95,.98,1.),cloud);
   }
   bool gas=body==2||(body>=5&&body<=8);
   float roughness=clamp(mix(surface.b,.245,water),.22,.96);
   float a2=roughness*roughness;
   a2*=a2;
   vec3 V=vec3(0,0,1);
   vec3 H=normalize(sun+V+vec3(0.,0.,.00001));
   float nh=max(0.,dot(normal,H));
   float d=1.+(a2-1.)*nh*nh;
   float D=a2/(3.14159265*d*d);
   float k=(roughness+1.)*(roughness+1.)*.125;
   float visible=.25/max(.0001,(z*(1.-k)+k)*(light*(1.-k)+k));
   float F0=mix(.035,.021,water);
   float F=F0+(1.-F0)*pow(max(0.,1.-H.z),5.);
   float spec=D*visible*F*light;
   vec3 reflection=reflect(-V,normal);
   float sky=.5-.5*reflection.y;
   float fresnel=F0+(1.-F0)*pow(1.-z,5.);
   vec3 env=mix(vec3(.014,.017,.026),vec3(.17,.29,.47),sky);
   vec3 linear=pow(rgb,vec3(2.2));
   linear*=vec3(.017,.023,.036)*surface.a+vec3(1.16,1.12,1.065)*wrapped*(1.-F)*mix(surface.a,1.,.64);
   linear+=env*surface.a*fresnel*(.06+water*.94)*(.08+.92*terminator);
   linear+=vec3(1.,.945,.87)*spec*1.8;
   // Split-tone the display image in linear light. Retain the city map colors.
   float grade=smoothstep(.025,.62,dot(linear,vec3(.22,.71,.07)));
   linear*=mix(vec3(.968,.995,1.058),vec3(1.046,1.013,.984),grade);
   // Smoothly roll the solar glint into white and retain texture at the limb.
   linear=min(linear,.73)+.27*(1.-exp(-max(linear-.73,0.)/.27));
   rgb=pow(max(linear,0.),vec3(1./2.2));
   float rim=pow(1.-z,3.)*(.16+light*.84);
   rgb+=rim*(earth?vec3(.17,.61,1.1):gas?vec3(.31,.32,.34):vec3(.095,.10,.115));
   float edge=max(.0001,fwidth(radius));
   float alpha=1.-smoothstep(1.-edge,1.+edge,radius);
   if(earth){
    if(lights){
     vec3 n=texture(city,uv).rgb;
     rgb+=smoothstep(.14,.58,n.r)*vec3(1.,.72,.35)*.88*(1.-terminator)*(1.-cloud);
    }
    rgb+=light*vec3(0.,.036,.115);
    float dist=max(0.,radius-1.);
    float glow=(exp(-dist*74.)+.12*exp(-dist*22.))*(.09+.44*light);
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
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.uniform1i(gl.getUniformLocation(prog,'terrain'),2)
  gl.activeTexture(gl.TEXTURE0);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }
 let previousSpin,previousTime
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
    gl.generateMipmap(gl.TEXTURE_2D)
    const surface=relief(img,i)
    gl.activeTexture(gl.TEXTURE2)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,surface.width,surface.height,0,gl.RGBA,gl.UNSIGNED_BYTE,surface.data)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.activeTexture(gl.TEXTURE0)
    source=img;verified=false;previousSpin=spin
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
   const delta=Math.abs(spin-previousSpin)
   const moving=elapsed-previousTime<.14&&delta>.018&&delta<.68&&!window.lowPower&&!flags.reduced
   gl.uniform1f(field('shutter'),moving?Math.min(.0024,delta*.016):0)
   previousSpin=spin;previousTime=elapsed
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
