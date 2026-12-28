import {columns,rows,width,height} from './disk.js'

const quad=`#version 300 es
void main(){
 vec2 xy=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(xy*2.-1.,0.,1.);
}`

// Camera pass. No ray tracing or trigonometry is needed during normal playback.
// The first target packs 12-bit azimuth and radius, plus 8-bit sqrt intensity.
// The second stores the shadow, lensed starlight and an antialiased light ring.
const lens=`#version 300 es
precision highp float;
uniform highp sampler2D paths;
uniform vec2 origin,axis,view;
uniform float scale;
uniform bool bent;
layout(location=0) out vec4 disk;
layout(location=1) out vec4 sky;
const float pi=3.141592653589793;
float readRay(float x,float y){
 vec2 uv=(vec2(x,y*256.)+.5)/vec2(2048.,769.);
 return dot(texture(paths,uv).rg,vec2(256.,1.)/257.);
}
float stars(vec2 p){
 vec2 i=floor(p),f=fract(p)-.5;
 vec3 c=fract(i.xyx*vec3(.1031,.1030,.0973));
 c+=dot(c,c.yzx+33.33);
 float key=fract((c.x+c.y)*c.z);
 return smoothstep(.986,1.,key)*exp(-dot(f,f)*45.);
}
void main(){
 vec2 p=(gl_FragCoord.xy-origin)/scale;
 float b=max(.0001,length(p));
 disk=vec4(0.);sky=vec4(0.);
 if(b>15.)return;
 vec2 v=vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x)))/b;
 float a=atan(view.x,-v.y*view.y),r=0.,order=0.;
 float boundary=bent?2.598076211:1.;
 float px=1./scale;
 float delta=abs(b-boundary);
 float ring=bent?1.-smoothstep(.009,.022+px*.94,delta):0.;
 float glow=bent?.26*exp(-delta*13.)+.12*exp(-delta*3.):0.;
 float shadow=1.-smoothstep(boundary-px,boundary+px,b);
 float fade=1.-smoothstep(8.,14.5,b);
 float vstar=0.;
 if(bent){
  float x=b<2.48?b*512./2.48:b<2.92?512.+(b-2.48)*512./.44:1024.+(b-2.92)*1023./12.08;
  for(int n=0;n<3;n++){
   float inv=readRay(x,a/pi+float(n));
   if(inv>=1./13.&&inv<=1./3.){r=1./inv;order=float(n);break;}
  }
  if(b>boundary+.1&&b<12.){
   float theta=b*.036-2./b-1.42/(b*(b-2.36));
   vstar=stars(v*sin(theta)*94.)*.68*smoothstep(2.7,4.7,b)*fade*smoothstep(.02,.094,abs(theta));
  }
 }else if(b>1.)r=b/max(sin(a),.001);
 float alpha=max(shadow,fade*(bent?.76:.2));
 // Broad light spill is static for a given camera. Keep the shadow black.
 float rim=b-3.94;
 float front=dot(p,vec2(-axis.y,axis.x))+5.*view.x;
 float halo=(.178/(1.+2.4*rim*rim)*smoothstep(2.4,3.4,b)+.17/(1.+1.8*front*front))*fade;
 halo*=bent?(1.-.83*view.x)*smoothstep(.5,1.6,b):0.;
 vec3 glowColor=vec3(1.,.52,.23)*glow+vec3(1.,.87,.64)*ring+vec3(1.,.38,.1)*halo;
 sky=vec4(glowColor+vec3(.84,.92,1.)*vstar,max(alpha,min(1.,glow+ring+vstar)));
 if(r<3.||r>=13.)return;
 float phi=atan(v.y,v.x*view.x)+order*pi;
 float z=(r-3.)*.1;
 float beam=1.-.44*view.y*cos(phi)*sqrt(3./r);
 float power=smoothstep(3.,3.36,r)*pow(3.4/r,1.66)*beam*(1.-smoothstep(8.3,13.,r))*(1.-.13*order);
 vec2 code=floor(vec2(fract(phi/(2.*pi)),z)*4095.+.5);
 vec2 hi=floor(code/16.);
 vec2 lo=code-hi*16.;
 disk=vec4(hi,(lo.x*16.+lo.y),sqrt(max(0.,power)*.6)*255.)/255.;
}`

const shade=`#version 300 es
precision highp float;
uniform highp sampler2D surfaceMap,background,clouds;
uniform vec4 motion;
out vec4 color;
void main(){
 ivec2 pixel=ivec2(gl_FragCoord.xy);
 vec4 code=texelFetch(surfaceMap,pixel,0);
 vec4 sky=texelFetch(background,pixel,0);
 if(code.w==0.){color=sky;return;}
 vec3 packedUV=floor(code.xyz*255.+.5);
 float l=floor(packedUV.z/16.);
 vec2 uv=(packedUV.xy*16.+vec2(l,packedUV.z-l*16.))/4095.;
 // Overlap two shearing flows. Each restarts only while its weight is zero,
 // so the visible texture stays coherent even after a long session.
 float ratio=3./(3.+10.*uv.y);
 float speed=ratio*sqrt(ratio)*.345;
 float u=uv.x+motion.w;
 float f=texture(clouds,vec2(u-speed*motion.x,uv.y)).r;
 float s=texture(clouds,vec2(u-speed*motion.y+.39,uv.y)).r;
 float density=mix(f,s,motion.z);
 float t=code.w*code.w*(1./.6)*(.13+5.3*density*density);
 vec3 emission=vec3(1.)-exp(-vec3(3.14*t,1.19*t,.34*t*t+.08*t));
 emission*=vec3(1.,.98,.91);
 float alpha=smoothstep(.0,.135,t);
 vec3 c=mix(sky.rgb,emission,alpha);
 color=vec4(c,max(sky.a,alpha));
}`

export function gpu(canvas,{lut,field}){
 const g=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,powerPreference:'default'})
 if(!g)return null
 const program=(fragment,inputs,names)=>{
  const p=g.createProgram()
  for(const [type,source] of [[g.VERTEX_SHADER,quad],[g.FRAGMENT_SHADER,fragment]]){
   const s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s)
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s))
   g.attachShader(p,s);g.deleteShader(s)
  }
  g.linkProgram(p)
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p))
  g.useProgram(p)
  for(const [name,slot] of Object.entries(inputs))g.uniform1i(g.getUniformLocation(p,name),slot)
  const u=Object.fromEntries(names.map(key=>[key,g.getUniformLocation(p,key)]))
  return {p,u}
 }
 const trace=program(lens,{paths:0},['origin','scale','view','axis','bent'])
 const flow=program(shade,{clouds:1,surfaceMap:2,background:3},['motion'])
 function texture(slot,filter){
  g.activeTexture(g.TEXTURE0+slot)
  const t=g.createTexture()
  g.bindTexture(g.TEXTURE_2D,t)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,filter)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,slot===1?g.REPEAT:g.CLAMP_TO_EDGE)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  return t
 }
 g.disable(g.DITHER)
 const paths=texture(0,g.LINEAR)
 g.texImage2D(g.TEXTURE_2D,0,g.RG8,columns,rows,0,g.RG,g.UNSIGNED_BYTE,lut)
 const clouds=texture(1,g.LINEAR)
 g.texImage2D(g.TEXTURE_2D,0,g.R8,width,height,0,g.RED,g.UNSIGNED_BYTE,field)
 const maps=[texture(2,g.NEAREST),texture(3,g.NEAREST)]
 const fbo=g.createFramebuffer()
 let allocated=false
 return {
  prepare({w,h,x,y,pixel,tilt,roll,bent}){
   g.bindFramebuffer(g.FRAMEBUFFER,fbo)
   if(!allocated||canvas.width!==w||canvas.height!==h){
    canvas.width=w;canvas.height=h
    maps.forEach((m,i)=>{
     g.activeTexture(g.TEXTURE2+i)
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null)
     g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,m,0)
    })
    g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1])
    if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('No lens framebuffer')
    allocated=true
   }
   g.viewport(0,0,w,h)
   g.useProgram(trace.p)
   const u=trace.u
   g.uniform2f(u.origin,x,h-y);g.uniform1f(u.scale,pixel)
   g.uniform2f(u.axis,Math.cos(roll),Math.sin(roll));g.uniform2f(u.view,Math.sin(tilt),Math.cos(tilt))
   g.uniform1i(u.bent,+bent)
   g.drawArrays(g.TRIANGLES,0,3)
   g.bindFramebuffer(g.FRAMEBUFFER,null)
  },
  draw(motion){
   g.useProgram(flow.p)
   g.uniform4fv(flow.u.motion,motion)
   g.drawArrays(g.TRIANGLES,0,3)
  },
  dispose(){
   for(const t of [paths,clouds,...maps])g.deleteTexture(t)
   g.deleteFramebuffer(fbo);g.deleteProgram(trace.p);g.deleteProgram(flow.p)
  }
 }
}
