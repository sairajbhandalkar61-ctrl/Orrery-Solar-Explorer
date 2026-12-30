import {projection,makeDisk} from './stellar-disk.js?v=17'

// The original deep-space object and the exoplanet atlas share one 3D model.
export function model(_,state){
 const host=document.getElementById('craft')
 const layer=document.createElement('div')
 layer.style.cssText='position:absolute;pointer-events:none;mix-blend-mode:screen'
 let dirty=true,clock=0,last=0,key=''
 const disk=makeDisk(layer,()=>{dirty=true})
 function draw(time,alpha,spin,lat,zoom,mobile,box){
  if(host.firstChild!==layer)host.replaceChildren(layer)
  const w=innerWidth,h=innerHeight
  const width=box?box.width:mobile?w:w-Math.min(398,Math.max(320,w*.29))
  const height=box?box.height:mobile?h*.61:h
  const x=box?box.x:width*.5,y=box?box.y:height*.47
  const ratio=Math.min(window.maxDetail?2.4:1.8,devicePixelRatio)
  const next=[width,height,x,y,spin,lat,zoom,alpha,ratio].join()
  if(!dirty&&key===next){last=time;return}
  if(state?.auto&&last)clock+=Math.min(.25,(time-last)*.001)
  last=time;key=next;dirty=false
  Object.assign(layer.style,{width:width+'px',height:height+'px',left:(x-width/2)+'px',top:(y-height/2)+'px',opacity:alpha})
  disk.draw(projection(spin-.6,1.07+lat,-.17),Math.min(width*.489,height*.52)*zoom,width,height,ratio,clock)
 }
 draw.dispose=()=>{disk.dispose();layer.remove()}
 return draw
}
