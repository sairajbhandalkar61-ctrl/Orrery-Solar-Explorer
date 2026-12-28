import {PI,TAU,clamp,critical,width,height,inverse,rayIndex,turns} from './disk.js'

// Canvas fallback. Store compact coordinates for emitting pixels only. The
// background stays in the image buffer, avoiding three full-frame blurs.
export function cpu(canvas,{lut,field}){
 const ctx=canvas.getContext('2d',{desynchronized:true})
 const palette=new Uint8ClampedArray(4096*4)
 const offsets=new Int32Array(height*2),speeds=new Float32Array(height)
 for(let i=0;i<height;i++)speeds[i]=width*.345*(3/(3+10*i/height))**1.5
 for(let i=0;i<4096;i++){
  const t=i/705
  palette[i*4]=255*(1-Math.exp(-t*3.14))
  palette[i*4+1]=250*(1-Math.exp(-t*1.19))
  palette[i*4+2]=232*(1-Math.exp(-.34*t*t-.08*t))
  palette[i*4+3]=255*clamp(t*8)
 }
 let frame,loc,tex,power,count
 function prepare({w,h,x:cx,y:cy,pixel,tilt,roll,bent}){
  if(!frame||canvas.width!==w||canvas.height!==h){
   canvas.width=w;canvas.height=h
   frame=ctx.createImageData(w,h)
   loc=new Uint32Array(w*h);tex=new Uint32Array(w*h);power=new Float32Array(w*h)
  }
  const data=frame.data,st=Math.sin(tilt),ct=Math.cos(tilt),cr=Math.cos(roll),sr=Math.sin(roll)
  count=0;data.fill(0)
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
   const u=(x+.5-cx)/pixel,v=(cy-y-.5)/pixel,b=Math.sqrt(u*u+v*v)+1e-7
   if(b>=15)continue
   const X=(u*cr+v*sr)/b,Y=(v*cr-u*sr)/b
   const delta=Math.abs(b-critical),a=Math.atan2(st,-Y*ct)
   if(b<(bent?critical:1))data[k+3]=255
   else data[k+3]=(bent?180:52)*clamp((14-b)/5)
   if(bent&&b<14){
    const rim=b-3.94,front=Y*b+5*st
    const halo=(.178/(1+2.4*rim*rim)*clamp(b-2.4)+.17/(1+1.8*front*front))*clamp((14-b)/5)*(1-.83*st)*clamp((b-.5)/1.1)
    data[k]=320*halo;data[k+1]=119*halo;data[k+2]=27*halo
   }
   if(bent&&delta<1.7){
    const edge=clamp(1.16-(delta-.009)*pixel/(1+.015*pixel))
    const glow=.28*Math.exp(-delta*11)+.1*Math.exp(-delta*3)
    data[k]+=255*(edge+glow);data[k+1]+=220*edge+135*glow;data[k+2]+=167*edge+52*glow
    data[k+3]=255
   }
   let r=0,order=0
   if(bent){
    const i=rayIndex(b)
    for(let j=0;j<3;j++){
     const inv=inverse(lut,i,(a/PI+j)*turns)
     if(inv>=1/13&&inv<=1/3){r=1/inv;order=j;break}
    }
   }else if(b>1)r=b/Math.sin(a)
   if(r<3||r>=13)continue
   const phi=Math.atan2(Y,X*st)+order*PI
   const beam=1-.44*ct*Math.cos(phi)*Math.sqrt(3/r)
   let fade=clamp((13-r)/4.7);fade=fade*fade*(3-2*fade)
   loc[count]=k
   tex[count]=Math.floor((r-3)*height/10)*width+(Math.floor(phi/TAU*width)&511)
   power[count++]=705*clamp((r-3)/.36)*(3.4/r)**1.66*beam*fade*(1-order*.13)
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
   const p=Math.min(4095,power[j]*(.13+5.3*density*density)|0)*4
   data[k]=palette[p];data[k+1]=palette[p+1];data[k+2]=palette[p+2];data[k+3]=palette[p+3]
  }
  ctx.putImageData(frame,0,0)
 }
 return {draw,prepare,dispose(){frame=loc=tex=power=null}}
}
