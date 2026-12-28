import {grid} from './grid.js'
import {xyz,velocity} from './math.js'
import {label} from './ui.js'
// Fall back to a small CPU mesh in low power mode or when WebGL2 is unavailable.
export function overlays(flags,c,p,project,mag,day,linear,w,h,persp,wells,behind){
 c.save()
 if(behind&&flags&1&&!grid(c,project,mag,w,h,persp,wells)){
  c.lineWidth=.72
  const cells=window.lowPower?22:38
  for(let n=0;n<2;n++)for(let i=-cells;i<=cells;i++){
   const a=i*730/cells
   c.strokeStyle='rgba(139,233,253,'+(.28*(1-i*i/(cells*cells)))+')'
   c.beginPath()
   for(let j=-cells;j<=cells;j++){
    const b=j*730/cells,x=n?b:a,y=n?a:b
    if(x*x+y*y>730**2)continue
    const [u,v]=project(x,y,0)
    let depth=0
    for(let k=0;k<9;k++){
     const d=((p[k][0]-u)**2+(p[k][1]-v)**2)/(mag*mag)
     depth+=(k===0?5200:k===5||k===6?1600:630)/Math.sqrt(d+620)
    }
    const [sx,sy]=project(x,y,-Math.min(175,depth))
    c.lineTo(sx,sy)
   }
   c.stroke()
  }
 }
 if(!behind&&flags&2){
  const [x,y]=p[3],v=velocity(3,946728000000+day*86400000),speed=Math.hypot(...v)
  for(let i=0;i<4;i++){
   const [u,w]=project(...(i===3?v.map(q=>q*3):[+(i===0)*40,+(i===1)*40,+(i===2)*40]))
   const a=x+u-p[0][0],b=y+w-p[0][1]
   c.strokeStyle=['#f87655','#81ed8c','#87baff','#ffb347'][i]
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
   label(c,i===3?speed.toFixed(2)+' km/s · enlarged':'XYZ'[i],a,b-6,c.strokeStyle,12)
  }
 }
 c.restore()
}
export function tones(state,view){
 const ctx=new AudioContext(),master=ctx.createGain(),filter=ctx.createBiquadFilter()
 let last=0,side=0
 master.gain.value=0;filter.connect(master);master.connect(ctx.destination)
 function tone(hz){
  const o=ctx.createOscillator();o.frequency.value=hz;o.connect(filter);o.start();return o
 }
 const notes=[1,2,3,4].map(()=>tone(150))
 return {volume:24,update(){
  if(performance.now()-last<120)return
  last=performance.now();const z=view.pose().z
  master.gain.setTargetAtTime(state.playing?this.volume*.00025:0,ctx.currentTime,.08)
  filter.frequency.value=300+z*320
  notes.forEach((o,i)=>{const v=velocity(i+1,state.date);o.frequency.setTargetAtTime(90+Math.hypot(...v)*4,ctx.currentTime,.08);})
  const a=xyz(3,state.date),b=xyz(4,state.date),sign=Math.sign(a[0]*b[1]-a[1]*b[0])
  if(side&&sign!==side&&a[0]*b[0]+a[1]*b[1]>0&&ctx.currentTime>(this.next||0)){
   tone(660).stop(ctx.currentTime+.14);this.next=ctx.currentTime+5
  }
  side=sign
 },stop(){for(const o of notes)o.stop();ctx.close()}}
}
