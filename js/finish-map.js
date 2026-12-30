// Packed tangent slopes (RG), roughness (B), local occlusion (A).
// Relief is an illustrative estimate from texture contrast, not topography.
const cache=new WeakMap()
const clip=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
export function relief(image,id){
 const {data,width:w,height:h}=image
 if(!data||!w||!h||w<2)return {width:1,height:1,data:new Uint8Array([128,128,210,255])}
 if(cache.has(image))return cache.get(image)
 const width=Math.min(w,1024),height=width>>1
 const size=width*height,buf=new Uint8ClampedArray(size*4)
 const levels=new Float32Array(size)
 const gas=id===2||id===5||id===6||id===7||id===8
 let seed=23+id
 for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i++){
  const k=4*(Math.floor(x*w/width)+w*Math.floor(y*h/height))
  const r=data[k],g=data[k+1],b=data[k+2]
  seed=Math.imul(1664525,seed)+1013904223>>>0
  const grain=seed/4294967296-.5
  const water=id===3?clip((b-r-8)/33,0,1)*clip((170-r)/100,0,1):0
  levels[i]=((.27*r+.62*g+.11*b)/255+grain*.035)*(1-water*.87)
  buf[i*4+2]=255*clip((gas?.704:.859)+grain*.063-.60*water,.22,.97)
 }
 for(let y=0;y<height;y++){
  const row=y*width,up=Math.max(0,y-1)*width,down=Math.min(height-1,y+1)*width
  const falloff=(gas?.13:id===3?.34:.78)*Math.min(1,y*.15,(height-1-y)*.15)
  for(let x=0;x<width;x++){
   const i=row+x,l=levels[row+(x||width)-1],r=levels[row+(x+1)%width],u=levels[up+x],d=levels[down+x]
   buf[i*4]=128+clip((l-r)*falloff*111,-54,54)
   buf[i*4+1]=128+clip((u-d)*falloff*111,-54,54)
   const hollow=(l+r+u+d)*.25-levels[i]
   buf[i*4+3]=255-clip(hollow*falloff*250,0,65)
  }
 }
 const result={width,height,data:new Uint8Array(buf.buffer)}
 cache.set(image,result)
 return result
}
