import {names,AU,DAY,distance,clamp} from './math.js'
import {step,solar,build,invariants,escape} from './physics.js'
import {$,label,dot,select,slider,how,date,badge} from './ui.js'
const presets=['Control','Second moon','Missing Sun','Jupiter near Earth','Non-rotating Earth','Double gravity','Compact intruder','Rogue star','Binary stars']
const info=['Change one condition and watch the new path diverge from the control.','Two moons start on opposite sides. This is a magnified view centred on Earth.','Without the Sun, planets continue along their tangents and attract one another.','Jupiter starts at lunar distance with lunar speed. Impact stops the calculation.','Earth stops spinning relative to the stars. Its orbital velocity is unchanged.','Every gravitational acceleration doubles at the starting epoch. Speeds are initially unchanged.','A two-solar-mass point enters on a hyperbolic path. No general relativity.','This half-solar-mass star starts above two-body escape speed.','Two equal stars orbit their common centre. The control still shows the original Solar System.']
export function enter({body,stage,clock:k,params,drawBody,launch,opts,signal}){
 let cfg,list,base,energy,ctrl,dt,acc=0,impact,near,history=[],mapping,pointer,preview
 body.innerHTML=select('preset','What if?',presets)+'<p id="premise"></p><div class="group"><button class="primary" id="run">Run</button><button id="step">Step</button><button id="undo">Undo</button></div><div id="drift" class="readout"></div>'+
 '<label><input type="checkbox" id="reference" checked> Compare with original</label>'+select('target','Target',names.slice(1))+slider('solarMass','Sun mass ×',.1,3,1,.1)+slider('gravity','Gravity ×',.1,3,1,.1)+slider('velocity','Initial speed ×',0,2,1,.05)+
 '<div class="group"><button id="remove">Remove target</button><button id="clear">Reset Solar System</button><button data-mode="studio">Planet Studio</button></div><p>Drag in space to launch a probe. A dotted line previews its path. Edits restart the run at the same epoch.</p>'+
 how('The fixed-step velocity Verlet calculation uses km, kg, seconds and 100 km softening. We initialise inertial barycentric velocities from ±60 s differences. A maximum of 12 steps per frame slows playback on busy devices. Circular trails retain 1,000 samples. A surface collision stops the run. Energy after an edit is measured from the new initial conditions. Marker sizes are exaggerated.','https://ssd.jpl.nasa.gov/planets/approx_pos.html','JPL')
 function reset(q=0){
  cfg={scenario:q,mass:1,gravity:q===5?2:1,velocity:1,body:3,remove:false}
 }
 reset(params.scenario<presets.length?params.scenario:0)
 if(opts.planet)cfg.planet=opts.planet
 if(opts.settings)Object.assign(cfg,opts.settings)
 const run=val=>{k.playing=val;$('run').textContent=val?'Pause':impact?'Replay':'Run'}
 function restart(){
  impact='';params.scenario=cfg.scenario
  params.settings={mass:cfg.mass,velocity:cfg.velocity,gravity:cfg.gravity,body:cfg.body,remove:cfg.remove}
  $('shareExperiment').hidden=!!(cfg.launch||cfg.planet)
  list=build(k.epoch,cfg);base=solar(k.epoch);energy=invariants(list,cfg.gravity);ctrl=invariants(base)
  k.seconds=acc=0;near=Infinity;dt=cfg.scenario===3?20:cfg.scenario===1?300:14400
  run(false);$('preset').value=cfg.scenario;$('target').value=cfg.body-1
  $('premise').textContent=info[cfg.scenario]+(cfg.planet?' Added '+cfg.planet.name+'.':'')
  for(const n of ['solarMass','gravity','velocity'])$(n).value=$(n+'Out').textContent=n==='solarMass'?cfg.mass:cfg[n]
  $('remove').disabled=cfg.scenario===8;$('remove').textContent=cfg.remove?'Restore target':'Remove target'
  $('undo').disabled=!history.length;telemetry()
 }
 function edit(fn){history.push(structuredClone(cfg));if(history.length>40)history.shift();fn();restart()}
 $('preset').onchange=e=>edit(()=>reset(+e.target.value))
 $('target').onchange=e=>edit(()=>{cfg.body=+e.target.value+1;cfg.remove=false})
 for(const n of ['solarMass','gravity','velocity']){
  $(n).oninput=e=>$(n+'Out').textContent=e.target.value
  $(n).onchange=e=>edit(()=>cfg[n==='solarMass'?'mass':n]=+e.target.value)
 }
 $('undo').onclick=()=>{if(history.length){cfg=history.pop();restart()}}
 $('remove').onclick=()=>edit(()=>cfg.remove=!cfg.remove)
 $('clear').onclick=()=>{history=[];reset();restart()}
 $('run').onclick=()=>{if(impact)restart();run(!k.playing)}
 $('step').onclick=()=>{run(false);if(!impact)advance();telemetry()}
 function advance(){
  impact=step(list,dt,cfg.gravity)||step(base,dt)
  if(impact){run(false);return}
  k.seconds+=dt
  const b=list.find(b=>b.i===cfg.body)
  if(b)for(const other of list)if(other!==b)near=Math.min(near,distance(b.p,other.p))
  if(cfg.planet&&!cfg.planet.unstable&&k.seconds>365.25*DAY*cfg.planet.orbit**1.5&&!cfg.remove){
   const planet=list.find(b=>b.name===cfg.planet.name)
   if(planet&&Math.abs(distance(planet.p,list[0].p)/(cfg.planet.orbit*AU)-1)<.05)badge('stable')
  }
 }
 function telemetry(){
  let b=list.find(b=>b.i===cfg.body),sun=list.find(b=>b.i===0),diff=invariants(base),v=base[cfg.body]
  $('drift').textContent=(impact||date(k.epoch+k.seconds*1000)+' · '+(k.seconds/DAY).toFixed(3)+' d')+'\n'+
   (b?'Δ position '+(distance(b.p,v.p)/AU).toFixed(5)+' AU · Δ speed '+(Math.hypot(...b.v)-Math.hypot(...v.v)).toFixed(3)+' km/s\n'+(isFinite(near)?'Closest body '+Math.round(near).toLocaleString()+' km\n':'')+(sun?'Solar escape '+escape(sun.mass*cfg.gravity,distance(b.p,sun.p)).toFixed(1)+' km/s\n':''):'')+
   'ΔE/E '+Math.abs((invariants(list,cfg.gravity).e-energy.e)/energy.e).toExponential(1)+' · control '+Math.abs((diff.e-ctrl.e)/ctrl.e).toExponential(1)+'\nControl |Δp| '+distance(diff.p,ctrl.p).toExponential(1)+' kg km/s'
 }
 let last=0
 restart()
 stage.onpointerdown=e=>{run(false);pointer=[e.offsetX,e.offsetY];stage.setPointerCapture(e.pointerId)}
 stage.onpointermove=e=>{
  if(!pointer||!mapping)return
  const {w,h,scale,origin}=mapping
  const x=(pointer[0]-w/2)/scale+origin[0],y=(h/2-pointer[1])/scale+origin[1]
  const vx=(e.offsetX-pointer[0])*.28,vy=(pointer[1]-e.offsetY)*.28
  const launch={x,y,vx,vy},sim=build(k.epoch,{...cfg,launch})
  preview={launch,path:[]}
  for(let i=0;i<90;i++){if(step(sim,dt,cfg.gravity))break;preview.path.push([...sim.at(-1).p])}
 }
 stage.onpointerup=()=>{if(preview){edit(()=>cfg.launch=preview.launch);run(true)}pointer=preview=null}
 stage.addEventListener('pointercancel',()=>pointer=preview=null,{signal})
 return {update(d,t){
  if(!k.playing)return
  acc=Math.min(12*dt,acc+d*dt*260)
  while(acc>=dt&&!impact){acc-=dt;advance()}
  if(impact||t-last>.18){telemetry();last=t}
 },draw(c,w,h){
  const local=[1,3].includes(cfg.scenario),origin=local?(list.find(b=>b.i===3)?.p||[0,0,0]):[0,0,0]
  const scale=Math.min(w,h)*.43/(local?800000:AU*Math.max(2.1,cfg.planet?.orbit*1.18||0,[0,.6,1,1,1.7,5.5,10,20,31][cfg.body]))
  mapping={w,h,scale,origin}
  const X=x=>w/2+(x-origin[0])*scale,Y=y=>h/2-(y-origin[1])*scale
  function curve(a,ghost){
   for(const b of a){
    c.beginPath()
    for(let j=Math.max(0,b.count-1000);j<b.count;j++){
     const n=j%1000*3
     if(local&&a[3]?.i===3){c.lineTo(w/2+(b.trail[n]-a[3].trail[n])*scale,h/2-(b.trail[n+1]-a[3].trail[n+1])*scale)}
     else c.lineTo(X(b.trail[n]),Y(b.trail[n+1]))
    }
    c.strokeStyle=ghost?'#ffffff45':b.i===cfg.body?'#8be9fd':'#ffb34799';c.stroke()
    let x=X(b.p[0]),y=Y(b.p[1])
    if(x<-30||x>w+30||y<-30||y>h+30)continue
    if(ghost){dot(c,x,y,4,'#fffa');continue}
    const r=b.i===0?17*Math.sqrt(cfg.mass):b.i===cfg.body?12:7
    if(b.i>=0)drawBody(c,b.i,x,y,r,cfg.scenario===4&&b.i===3?0:k.seconds/86400*6.28)
    else dot(c,x,y,r,b.mass>1e29?'#ffae40':cfg.planet?.color||'#ccc',12)
    label(c,b.name,x,y+r+17)
   }
  }
  if($('reference').checked&&!local)curve(base,true)
  curve(list,false)
  if(preview)for(const p of preview.path)dot(c,X(p[0]),Y(p[1]),1,'#8be9fd')
  label(c,(local?'Earth frame':'Barycentric')+'  /  '+(dt/3600).toFixed(3)+' h per step',w/2,28,'#bbb')
 }}
}
