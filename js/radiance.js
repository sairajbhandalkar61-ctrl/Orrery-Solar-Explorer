// A seeded equirectangular sky in linear HDR. Stars exceed display white.
// One panorama supplies both the visible backdrop and reflected starlight.
let sky,tile
export function hdrSky(){
 if(sky)return sky
 const width=512,height=256,values=new Float32Array(width*height*4)
 let seed=704
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const lattice=Float32Array.from({length:256*256},rand)
 function noise(x,y){
  const ix=Math.floor(x),iy=Math.floor(y)
  let a=x-ix,b=y-iy
  a*=a*(3-2*a);b*=b*(3-2*b)
  const i=ix&255,j=(ix+1)&255,k=(iy&255)<<8,l=((iy+1)&255)<<8
  return (1-b)*((1-a)*lattice[k+i]+a*lattice[k+j])+b*((1-a)*lattice[l+i]+a*lattice[l+j])
 }
 for(let x=0;x<width;x++){
  const lon=(x+.5)/width*Math.PI*2
  for(let y=0;y<height;y++){
   const v=(y+.5)/height-.5,z=v+.09*Math.sin(2*lon)+.045*Math.cos(lon)
   let t=0
   for(let f=1;f<=16;f*=2)t+=(noise(7*f*Math.cos(lon)+y*f*.12,7*f*Math.sin(lon)+y*f*.22)-.5)/Math.sqrt(f)
   const veil=.069*Math.exp(-205*z*z)*Math.max(0,.21+t)**1.7
   const star=rand()>.997?(.45+rand()**7*21)*Math.cos(v*Math.PI):0
   const tone=rand(),k=4*(x+y*width)
   values[k]=star*(.65+.6*tone)+veil*1.1
   values[k+1]=star+veil*.87
   values[k+2]=star*(1.34-.71*tone)+veil*.81
   values[k+3]=1
  }
 }
 return sky={width,height,values}
}
export function panorama(){
 if(tile)return tile
 const {width,height,values}=hdrSky()
 tile=document.createElement('canvas');tile.width=width;tile.height=height
 const c=tile.getContext('2d'),img=c.createImageData(width,height)
 for(let j=0;j<values.length;j+=4){
  for(let i=j;i<j+3;i++){
   const v=values[i]
   img.data[i]=255*(v/(1+v))**.58
  }
  img.data[j+3]=255
 }
 c.putImageData(img,0,0)
 return tile
}
