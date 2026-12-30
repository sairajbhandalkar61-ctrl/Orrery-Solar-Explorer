import {light,luminosity,projection,randomSequence,starScreen} from './starlight.js?v=17'
export {projection}
const TAU=Math.PI*2
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// Scale radius is 50,000 ly. The two principal arms start near the bar ends.
// This is a seeded population model, separate from the measured host positions.
export function makeField(seed=91724){
 const random=randomSequence(seed)
 const normal=()=>random()+random()+random()+random()-2
 const count=39000,positions=new Float32Array(count*3),colors=new Float32Array(count*4)
 const bar=-1.02,cb=Math.cos(bar),sb=Math.sin(bar)
 const add=(i,x,y,z,tone,power,s=1)=>{
  const [flux,size]=luminosity(random,power)
  positions.set([x,y,z],3*i)
  light(colors,i,tone,flux,s*size)
 }
 // A spherical nucleus and elongated stellar bar. A longer tail in the
 // distribution gives the bulge some height when viewed exactly edge-on.
 for(let i=0;i<4700;i++){
  const r=.005+.193*random()**1.46
  add(i,normal()*r,normal()*r,normal()*r*.76,random()**2*.82,.071+random()**5*.84,.87)
 }
 for(let i=4700;i<7300;i++){
  const x=(random()-.5)*.48,y=normal()*(.018+.035*random())
  add(i,x*cb-y*sb,x*sb+y*cb,normal()*.029,.12+random()**3*.88,.17+random()**5*.71)
 }
 // Arm segments break into a bright ridge, fainter spurs and loose associations.
 for(let i=7300;i<24800;){
  const minor=i>=21200
  const r=.189+.844*(.18*random()+.82*random())
  const side=random()>.5?Math.PI:0
  const twist=3.72*Math.log(r/.192)
  const a=bar+side+twist+(minor?1.46:0)+.097*Math.sin(22*r+side)+.026*Math.cos(51*r)
  const dust=normal()*(.038+.29*random()**3)
  const thick=.003+.017*random()**2
  const z=normal()*.012+Math.sin(2*a)*r**3*.034
  const association=random()>.72
  const flux=(minor?.37:1)*(.86+.52*random())*clamp((1.05-r)*5,.08,1)
  const group=association?5+Math.floor(16*random()):2
  for(let j=0;j<group&&i<24800;j++,i++){
   const radius=r+thick*normal(),angle=a+dust+normal()*(association?.027:.12)
   const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius
   const color=random()<.15?.65+random()*.35:-.12-random()**3*.72
   add(i,x+normal()*thick,y+normal()*thick,z+normal()*thick,color,flux*(j?1:1.23),1.04)
  }
 }
 // Orbit a distinct, diffuse disk through the pattern. With r in disk radii,
 // r*omega approaches a constant outside the softened central region.
 const start=24800
 const moving=new Float32Array((count-start)*3)
 for(let i=start;i<count;i++){
  const r=.042+random()**.74,a=TAU*random()
  const height=normal()*(random()<.065?.27:.036)
  const bright=random()<.042
  add(i,r*Math.cos(a),r*Math.sin(a),height,random()-.35,bright?.94:.08+.08*random(),bright?1:.86)
  moving.set([r,a,.036/Math.sqrt(r*r+.013)],(i-start)*3)
 }
 function advance(time){
  for(let k=0,j=start*3;k<moving.length;k+=3,j+=3){
   const a=moving[k+1]+time*moving[k+2],r=moving[k]
   positions[j]=r*Math.cos(a);positions[j+1]=r*Math.sin(a)
  }
 }
 return {positions,colors,advance,start}
}
export function makeDisk(layer,invalidate){
 const field=makeField(),screen=starScreen(layer,invalidate)
 let last=-1
 return {
  draw(proj,scale,w,h,dpr,time=0,deck=false){
   const update=time!==last
   if(update){field.advance(time);last=time}
   const flat=Math.abs(proj.n[2])
   const spread=clamp((scale/435)**.36,.69,1.63)
   const amplitude=clamp((scale/405)**.54,.46,1.68)*(.54+.46*Math.min(1,flat*3.5))
   screen.draw({a:field.positions,colors:field.colors,proj,scale,w,h,dpr,spread,amplitude:amplitude*.58,dynamic:update,deck})
  },
  get fast(){return screen.fast},
  dispose(){screen.dispose()}
 }
}
