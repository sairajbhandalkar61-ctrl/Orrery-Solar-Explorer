import {columns,rows,width,height} from './disk.js?v=16'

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
 // Pixel footprint limits the brightness of the unresolved photon ring.
 float forward=clamp(1.-.88*view.y*v.x,.18,1.9);
 float ring=bent?(.076/(.076+px))*exp(-delta*delta/(.00018+px*px*.42))*forward:0.;
 float glow=bent?forward*(.17*exp(-delta*17.)+.065*exp(-delta*4.5)):0.;
 float shadow=1.-smoothstep(boundary-px,boundary+px,b);
 float fade=1.-smoothstep(8.,14.5,b);
 float vstar=0.;
 if(bent){
  float x=b<2.48?b*512./2.48:b<2.92?512.+(b-2.48)*512./.44:1024.+(b-2.92)*1023./12.08;
  for(int n=0;n<3;n++){
   float inv=readRay(x,a/pi+float(n));
   if(inv>=1./13.&&inv<=1./3.){
    float hit=1./inv;
    // The tenuous outer fringe can reveal a second image behind it.
    if(r==0.||hit<r){r=hit;order=float(n);}
    if(r<8.8)break;
   }
  }
  if(b>boundary+.1&&b<12.){
   float theta=b*.036-2./b-1.42/(b*(b-2.36));
   vstar=stars(v*sin(theta)*94.)*.68*smoothstep(2.7,4.7,b)*fade*smoothstep(.02,.094,abs(theta));
  }
 }else if(b>1.)r=b/max(sin(a),.001);
 float alpha=max(shadow,fade*(bent?.76:.2));
 // Broad light spill is static for a given camera. Keep the shadow black.
 float rim=b-3.85;
 float front=dot(p,vec2(-axis.y,axis.x))+5.*view.x;
 float halo=(.14/(1.+1.6*rim*rim)*smoothstep(2.45,3.6,b)+.134/(1.+1.05*front*front))*fade*forward;
 halo*=bent?(1.-.83*view.x)*smoothstep(1.9,3.5,b):0.;
 vec3 glowColor=vec3(1.,.52,.23)*glow+vec3(1.,.74,.48)*ring+vec3(1.,.38,.1)*halo;
 sky=vec4(glowColor+vec3(.84,.92,1.)*vstar,max(alpha,min(1.,glow+ring+vstar)));
 if(r<3.||r>=13.)return;
 float phi=atan(v.y,v.x*view.x)+order*pi;
 float z=(r-3.)*.1;
 // Circular-orbit frequency ratio for a distant observer, in units of Rs.
 // v.x*b is the horizontal impact parameter. The bright side disappears
 // face-on. Compress the bolometric contrast for display.
 float shift=sqrt(1.-1.5/r)/max(.28,1.+b*v.x*view.y*inversesqrt(2.*r*r*r));
 float beam=pow(shift,2.25);
 float depth=smoothstep(3.,3.66,r)*pow(3.75/r,2.32)*(1.-smoothstep(7.,13.,r));
 float power=depth*beam/(1.+.28*order);
 vec2 code=floor(vec2(fract(phi/(2.*pi)),z)*4095.+.5);
 vec2 hi=floor(code/16.);
 vec2 lo=code-hi*16.;
 disk=vec4(hi,(lo.x*16.+lo.y),sqrt(max(0.,power)*.32)*255.)/255.;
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
 vec2 a=vec2(u-speed*motion.x,uv.y);
 vec2 b=vec2(u-speed*motion.y+.39,uv.y);
 float f=textureLod(clouds,a,0.).r;
 float s=textureLod(clouds,b,0.).r;
 float detail=textureLod(clouds,vec2(u*3.-motion.x*speed*3.,uv.y*.64+.1),0.).r;
 float dust=textureLod(clouds,vec2(u*3.-motion.y*speed*3.+.39,uv.y*.64+.1),0.).r;
 float density=mix(f,s,motion.z)*.82+mix(detail,dust,motion.z)*.18;
 float energy=code.w*code.w/.32;
 float t=energy*(.114+7.2*density*density);
 // Temperature ramp with a soft highlight shoulder. Cool, thin filaments
 // retain their amber colour even against a hot, almost white inner lane.
 vec3 emission=1.-exp(-vec3(2.25*t,.77*t+.05*t*t,.255*t+.079*t*t));
 float alpha=smoothstep(.0,.128,t);
 vec3 c=sky.rgb*(1.-alpha*.77)+emission;
 color=vec4(c,max(sky.a,max(alpha,c.r)));
}`

// The mip pyramid is generated from the changing emission, not the UI or
// the star canvas. A small inner radius and a wide tail give localized bloom.
const bloom=`#version 300 es
precision highp float;
uniform highp sampler2D frame;
uniform float spread;
out vec4 color;
vec3 diffuse(vec2 uv,float level){
 vec2 d=exp2(level)*.56/vec2(textureSize(frame,0));
 vec3 s=textureLod(frame,uv+d,level).rgb+textureLod(frame,uv-d,level).rgb
  +textureLod(frame,uv+vec2(d.x,-d.y),level).rgb+textureLod(frame,uv+vec2(-d.x,d.y),level).rgb;
 return .25*s;
}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 vec4 center=texelFetch(frame,p,0);
 vec2 uv=gl_FragCoord.xy/vec2(textureSize(frame,0));
 vec3 light=diffuse(uv,2.35+spread)*.34+diffuse(uv,4.15+spread)*.45+diffuse(uv,5.9+spread)*.36;
 float luma=dot(light,vec3(.4,.5,.1));
 vec3 spill=light*smoothstep(.006,.26,luma)*vec3(.87,.72,.54);
 vec3 rgb=center.rgb+(1.-center.rgb)*spill;
 color=vec4(rgb,max(center.a,rgb.r));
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
 const resolve=program(bloom,{frame:4},['spread'])
 const target=g.createFramebuffer(),light=texture(4,g.LINEAR)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
 let active=false,spread=0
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
    g.bindFramebuffer(g.FRAMEBUFFER,target)
    g.activeTexture(g.TEXTURE4)
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null)
    g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,light,0)
    active=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE
    g.bindFramebuffer(g.FRAMEBUFFER,fbo)
    allocated=true
   }
   spread=Math.max(-.9,Math.min(1,Math.log2(pixel/40)))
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
   const glow=active&&!window.lowPower
   if(glow)g.bindFramebuffer(g.FRAMEBUFFER,target)
   g.useProgram(flow.p)
   g.uniform4fv(flow.u.motion,motion)
   g.drawArrays(g.TRIANGLES,0,3)
   if(glow){
    g.bindFramebuffer(g.FRAMEBUFFER,null)
    g.activeTexture(g.TEXTURE4)
    g.generateMipmap(g.TEXTURE_2D)
    g.useProgram(resolve.p)
    g.uniform1f(resolve.u.spread,spread)
    g.drawArrays(g.TRIANGLES,0,3)
   }
  },
  dispose(){
   for(const t of [paths,clouds,light,...maps])g.deleteTexture(t)
   g.deleteFramebuffer(target);g.deleteProgram(resolve.p)
   g.deleteFramebuffer(fbo);g.deleteProgram(trace.p);g.deleteProgram(flow.p)
  }
 }
}
