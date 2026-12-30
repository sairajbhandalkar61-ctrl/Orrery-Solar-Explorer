// A texture-mapped triangle rasterizer for browsers without hardware acceleration.
// The model, camera and object transforms are shared with the WebGL path.
import {Matrix3, Matrix4, Vector3} from './three.js'
const make=()=>document.createElement('canvas')
export function software(){
 const canvas=make(),ctx=canvas.getContext('2d',{desynchronized:true})
 let image,depth,w,h,redraw=true,last='',then=0
 const buffers=new WeakMap(),maps=new WeakMap()
 const m=new Matrix4(),mat=new Matrix3(),v=new Vector3()
 function mapPixels(tex){
  if(!tex)return null
  if(maps.has(tex))return maps.get(tex)
  let el=make(),im=tex.image;el.width=im.width;el.height=im.height
  let b=el.getContext('2d');b.drawImage(im,0,0)
  let p=b.getImageData(0,0,im.width,im.height);maps.set(tex,p);return p
 }
 function draw(mesh,pv){
  const g=mesh.geometry,part=mesh.material
  if(!mesh.isMesh||!g.attributes.position)return
  const {position:pos,normal:nor,uv:uv}=g.attributes
  const indices=g.index?.array
  if(!buffers.has(g))buffers.set(g,new Float32Array(pos.count*6))
  const verts=buffers.get(g)
  const base=part.color.clone().convertLinearToSRGB()
  const map=mapPixels(part.map)
  mat.getNormalMatrix(mesh.matrixWorld);m.multiplyMatrices(pv,mesh.matrixWorld)
  for(let i=0,j=0;i<pos.count;i++,j+=6){
   v.fromBufferAttribute(pos,i).applyMatrix4(m)
   verts[j]=(v.x+1)*w*.5;verts[j+1]=(1-v.y)*h*.5;verts[j+2]=v.z
   if(nor)v.fromBufferAttribute(nor,i).applyNormalMatrix(mat)
   else v.set(0,0,1)
   const side=v.z<0?-1:1
   let light=side*(.48*v.x+.59*v.y+.64*v.z)
   const rough=part.roughness??.7,metal=part.metalness??0
   const strip=side*(-.33*v.x+.16*v.y+.93*v.z)
   const glint=Math.max(0,strip)**(7+(1-rough)*66)
   const rim=1-Math.abs(v.z)
   verts[j+3]=.24+.1*(1+v.y*side)+.87*Math.max(0,light)+.25*Math.max(0,-side*v.x)+
    glint*(.08+1.26*metal+.37*(1-rough))+rim*rim*(.09+metal*.3)
   if(map&&uv){verts[j+4]=uv.getX(i)*map.width;verts[j+5]=uv.getY(i)*map.height}
  }
  let n=indices?indices.length:pos.count,pixels=image.data
  for(let i=0;i<n;i+=3){
   const a=(indices?indices[i]:i)*6,b=(indices?indices[i+1]:i+1)*6,c=(indices?indices[i+2]:i+2)*6
   let ax=verts[a],ay=verts[a+1],bx=verts[b],by=verts[b+1],cx=verts[c],cy=verts[c+1]
   let area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
   if(Math.abs(area)<.01)continue
   let x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.max(ax,bx,cx))
   let y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.max(ay,by,cy))
   let dx=(by-cy)/area,dy=(cx-bx)/area,du=(cy-ay)/area,dv=(ax-cx)/area
   for(let y=y0;y<=y1;y++){
    let f=dx*(x0-cx)+dy*(y-cy),k=du*(x0-cx)+dv*(y-cy)
    for(let x=x0,idx=y*w+x;x<=x1;x++,idx++,f+=dx,k+=du){
     let l=1-f-k
     if(f<0||k<0||l<0)continue
     let z=f*verts[a+2]+k*verts[b+2]+l*verts[c+2]
     if(z>depth[idx])continue
     depth[idx]=z
     let light=f*verts[a+3]+k*verts[b+3]+l*verts[c+3]
     let r=255,g=255,bv=255
     if(map){
      let u=(f*verts[a+4]+k*verts[b+4]+l*verts[c+4])|0,t=(f*verts[a+5]+k*verts[b+5]+l*verts[c+5])|0
      let z=4*((t%map.height+map.height)%map.height*map.width+(u%map.width+map.width)%map.width)
      r=map.data[z];g=map.data[z+1];bv=map.data[z+2]
     }
     let j=idx*4
     pixels[j]=r*base.r*light+1;pixels[j+1]=g*base.g*light+3;pixels[j+2]=bv*base.b*light+7;pixels[j+3]=255
    }
   }
  }
 }
 return {domElement:canvas,setSize(width,height){
  let scale=window.maxDetail?Math.min(2,1920/width,1536/height):Math.min(1.65,1420/width,1250/height)
  canvas.style.width=width+'px';canvas.style.height=height+'px'
  let width2=Math.round(width*scale),height2=Math.round(height*scale)
  if(width2!==w||height2!==h){
   w=canvas.width=width2;h=canvas.height=height2
   image=ctx.createImageData(w,h);depth=new Float32Array(w*h)
  }
  redraw=true
 },render(scene,camera,platform,motion){
  let now=performance.now()
  let key=scene.children[0].rotation.toArray().join(',')+camera.position.z+':'+platform+':'+motion
  if(!redraw&&(last===key))return
  then=now;last=key;redraw=false
  depth.fill(1);image.data.fill(0)
  scene.updateMatrixWorld();camera.updateMatrixWorld()
  const pv=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  scene.traverseVisible(mesh=>{if(mesh.isMesh)draw(mesh,pv)})
  ctx.putImageData(image,0,0)
  if(motion){
   ctx.save();ctx.globalAlpha=.19
   ctx.drawImage(canvas,w*motion*.52,0)
   ctx.drawImage(canvas,-w*motion*.52,0);ctx.restore()
  }
  if(platform&&!window.lowPower){
   // Software preview uses a screen-space reflection at the foot of the model.
   let edge=w*h-1
   while(edge>=0&&depth[edge]===1)edge--
   if(edge<0)return
   const y=Math.floor(edge/w)+Math.ceil(.015*h)
   if(y>=h)return
   ctx.save();ctx.translate(0,2*y);ctx.scale(1,-1)
   ctx.beginPath();ctx.rect(0,0,w,y);ctx.clip()
   ctx.globalAlpha=.28;ctx.filter='blur(1.2px)';ctx.drawImage(canvas,0,0);ctx.restore()
   const shade=ctx.createLinearGradient(0,y,0,h)
   shade.addColorStop(0,'#11131a12');shade.addColorStop(1,'#050509f0')
   ctx.fillStyle=shade;ctx.fillRect(0,y,w,h-y)
  }
 }}
}
