import {PI,TAU,clamp,critical,width,height,inverse,rayIndex,turns} from './disk.js?v=16'

// Canvas fallback. Store compact coordinates for emitting pixels only. The
// background stays in the image buffer, avoiding three full-frame blurs.
export function cpu(canvas,{lut,field}){
 const ctx=canvas.getContext('2d',{desynchronized:true})
 const palette=new Uint8ClampedArray(4096*4)
 const offsets=new Int32Array(height*2),speeds=new Float32Array(height)
 for(let i=0;i<height;i++)speeds[i]=width*.345*(3/(3+10*i/height))**1.5
 for(let i=0;i<4096;i++){
  const t=i/705
  palette[i*4]=255*(1-Math.exp(-t*2.25))
  palette[i*4+1]=250*(1-Math.exp(-t*.77-.05*t*t))
  palette[i*4+2]=250*(1-Math.exp(-.079*t*t-.255*t))
  palette[i*4+3]=255*clamp(t*8)
 }
 let frame,loc,tex,power,count,blur,baseLight,glowTick=0
 function prepare({w,h,x:cx,y:cy,pixel,tilt,roll,bent}){
  if(!frame||canvas.width!==w||canvas.height!==h){
   canvas.width=w;canvas.height=h
   frame=ctx.createImageData(w,h)
   baseLight=new Uint8Array(w*h*4)
   loc=new Uint32Array(w*h);tex=new Uint32Array(w*h);power=new Float32Array(w*h)
  }
  const data=frame.data,st=Math.sin(tilt),ct=Math.cos(tilt),cr=Math.cos(roll),sr=Math.sin(roll)
  count=0;glowTick=0;data.fill(0)
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
   const u=(x+.5-cx)/pixel,v=(cy-y-.5)/pixel,b=Math.sqrt(u*u+v*v)+1e-7
   if(b>=15)continue
   const X=(u*cr+v*sr)/b,Y=(v*cr-u*sr)/b
   const forward=clamp(.5-.44*ct*X)*2,delta=Math.abs(b-critical),a=Math.atan2(st,-Y*ct)
   if(b<(bent?critical:1))data[k+3]=255
   else data[k+3]=(bent?180:52)*clamp((14-b)/5)
   if(bent&&b<14){
    const rim=b-3.85,front=Y*b+5*st
    const halo=(.178/(1+2.4*rim*rim)*clamp(b-2.4)+.17/(1+1.8*front*front))*clamp((14-b)/5)*(1-.83*st)*clamp((b-1.65)/1.7)*forward
    data[k]=320*halo;data[k+1]=119*halo;data[k+2]=27*halo
   }
   if(bent&&delta<1.7){
    const edge=.076/(.076+1/pixel)*Math.exp(-delta*delta/(.00018+.42/(pixel*pixel)))*forward
    const glow=(.17*Math.exp(-delta*17)+.065*Math.exp(-delta*4.5))*forward
    data[k]+=255*(edge+glow);data[k+1]+=220*edge+135*glow;data[k+2]+=167*edge+52*glow
    data[k+3]=255
   }
   let r=0,order=0
   if(bent){
    const i=rayIndex(b)
    for(let j=0;j<3;j++){
     const inv=inverse(lut,i,(a/PI+j)*turns)
     if(inv>=1/13&&inv<=1/3){
      if(!r||inv>1/r){r=1/inv;order=j}
      if(r<8.8)break
     }
    }
   }else if(b>1)r=b/Math.sin(a)
   if(r<3||r>=13)continue
   const phi=Math.atan2(Y,X*st)+order*PI
   const shift=Math.sqrt(1-1.5/r)/Math.max(.28,1+b*X*ct/Math.sqrt(2*r*r*r))
   const on=clamp((r-3)/.66)
   let fade=clamp((13-r)/6);fade=fade*fade*(3-2*fade)
   for(let q=0;q<4;q++)baseLight[4*count+q]=data[k+q]
   loc[count]=k
   tex[count]=Math.floor((r-3)*height/10)*width+(Math.floor(phi/TAU*width)&511)
   power[count++]=705*on*on*(3-2*on)*(3.75/r)**2.32*shift**2.25*fade/(1+.28*order)
  }
 }
 function draw([t1,t2,mix,angle]){
  const data=frame.data
  for(let j=0;j<height;j++){
   offsets[2*j]=Math.round(256*(angle*width-speeds[j]*t1))
   offsets[2*j+1]=Math.round(256*((angle+.39)*width-speeds[j]*t2))
  }
  for(let j=0;j<count;j++){
   const k=loc[j],uv=tex[j],i=uv>>>9,base=i<<9
   const m=offsets[i*2],n=offsets[i*2+1]
   const x=(uv+(m>>8))&511,y=(uv+(n>>8))&511
   const a=field[base+x]+(field[base+((x+1)&511)]-field[base+x])*(m&255)/256
   const b=field[base+y]+(field[base+((y+1)&511)]-field[base+y])*(n&255)/256
   const density=(a+(b-a)*mix)/255
   const p=Math.min(4095,power[j]*(.114+7.2*density*density)|0)*4
   const f=1-palette[p+3]*.0032,basePixel=j*4
   data[k]=palette[p]+baseLight[basePixel]*f
   data[k+1]=palette[p+1]+baseLight[basePixel+1]*f
   data[k+2]=palette[p+2]+baseLight[basePixel+2]*f
   data[k+3]=Math.max(baseLight[basePixel+3],palette[p+3])
  }
  ctx.putImageData(frame,0,0)
  // A reduced-resolution copy keeps the halo affordable in software.
  if(!window.lowPower&&ctx.drawImage&&'filter' in ctx){
   blur??=document.createElement('canvas')
   const w=Math.max(1,canvas.width>>3),h=Math.max(1,canvas.height>>3)
   if(blur.width!==w||blur.height!==h){blur.width=w;blur.height=h}
   if(glowTick++%3===0){
    const b=blur.getContext('2d')
    b.clearRect(0,0,w,h)
    b.filter='blur('+Math.max(1,Math.min(3,w*.016))+'px)'
    b.drawImage(canvas,0,0,w,h)
   }
   ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.44
   ctx.drawImage(blur,0,0,canvas.width,canvas.height);ctx.restore()
  }
 }
 return {draw,prepare,dispose(){frame=loc=tex=power=blur=baseLight=null}}
}
