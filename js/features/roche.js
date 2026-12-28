import {radii,masses,roche,G,TAU,random,clamp} from './math.js'
import {$,label,ellipse,dot,select,slider,how} from './ui.js'
const bodies=[6,3,5]
export function enter({body,clock:k,drawBody,params,stage,s,opts}){
 let approach,host,R,rho,r,limit,D,phase,age=0,origin,particles,pin,period,contact,ratio
 body.innerHTML=select('host','Planet',['Saturn','Earth','Jupiter'])+select('material','Moon composition',['Comet ice','Rock','Iron-rich'])+
 '<div class="readout" id="boundary"></div>'+slider('separation','Centre distance · planet radii',1,6,4,.01)+
 '<div class="group"><button id="inward" class="primary">Move inward</button><button id="again">Reset moon</button></div>'+
 slider('size','Moon radius · km',10,3000,350,10)+slider('rho','Density · g/cm³',.2,10,1,.1)+select('rocheSpeed','Illustration speed',['0.2×','1×','5×'])+
 '<p id="fate"></p>'+how('For a fluid satellite the critical centre distance is 2.44 R × ∛(ρ planet / ρ moon). Mean radii and bulk densities are used. The strength of real rock can resist stripping. The debris uses circular speeds √(GM/r³) in angular units. The falling core is one possible illustration, not a prediction.','https://science.nasa.gov/saturn/facts/','NASA Saturn')
 $('host').value=params.scenario%3;$('rocheSpeed').value=1
 function init(){
  params.scenario=+$('host').value;host=bodies[params.scenario];R=radii[host];rho=masses[host]/(4/3*Math.PI*R**3)/1e12
  r=+$('size').value;limit=roche(R,rho,+$('rho').value)/R;contact=1+r/R
  $('separation').value=Math.min(6,Math.max(4,limit+.45));phase=0;age=0;particles=null;k.seconds=0;k.playing=false
  $('inward').textContent='Move inward';$('inward').disabled=false;$('separation').disabled=false
  update()
 }
 function update(){
  D=+$('separation').value;ratio=(limit/D)**3
  for(const key of ['separation','rho','size'])$(key+'Out').textContent=$(key).value
  if(!phase&&!k.playing)params.roche=[+$('rho').value,r,D,+$('rocheSpeed').value]
  $('boundary').style.color=ratio<.75?'#8be9fd':ratio<1?'#ffb347':'#ff5574'
  $('boundary').textContent='Roche limit '+limit.toFixed(3)+' R · '+Math.round(R*limit).toLocaleString()+' km\nAltitude '+Math.round((D-1)*R).toLocaleString()+' km · tides '+ratio.toFixed(2)+'×'
  if(!phase&&D<=Math.max(contact,limit)){
   phase=limit<=contact?2:1
   origin=Math.max(contact,limit);age=0;k.playing=true
   $('separation').disabled=true;$('inward').textContent='Pause'
   period=Math.sqrt(G*masses[host]/(origin*R)**3)
   const rand=random(params.seed)
   particles=new Float32Array((window.maxDetail?10000:innerWidth<700||window.lowPower?1100:3600)*4)
   for(let i=0;i<particles.length;i+=4){
    const rad=Math.max(1.005,origin*(.88+rand()*.24));particles[i]=rad;particles[i+1]=Math.sqrt(G*masses[host]/(rad*R)**3);particles[i+2]=(rand()-.5)*.1;particles[i+3]=rand()
   }
  }
  $('fate').textContent=phase===2?'Surface impact comes before the fluid boundary.':phase?'Illustration · the mantle spreads into a ring as a surviving core falls inward.':'Drag the moon or move the distance slider. A tidal ratio above one crosses the fluid threshold.'
 }
 $('rocheSpeed').onchange=()=>{params.roche[3]=+$('rocheSpeed').value}
 $('again').onclick=$('host').onchange=$('size').oninput=$('rho').oninput=init
 $('material').onchange=e=>{$('rho').value=[1,3.3,7.8][e.target.value];init()}
 $('separation').oninput=update
 $('inward').onclick=()=>{if(age>11){init();return}if(!phase&&!k.playing){approach=D;k.seconds=0}k.playing=!k.playing;$('inward').textContent=k.playing?'Pause':'Resume'}
 function move(e){if(!pin||phase)return;$('separation').value=clamp(Math.hypot(e.offsetX-pin.x,(e.offsetY-pin.y)/.53)/pin.r,1,6);update()}
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);move(e)}
 stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId))move(e)}
 init()
 if(opts.roche){
  const [density,size,d,speed]=opts.roche
  $('rho').value=density;$('size').value=size;$('rocheSpeed').value=speed
  init();$('separation').value=d;update()
 }
 return {update(dt){
  if(!k.playing)return
  const d=dt*[.2,1,5][+$('rocheSpeed').value]
  if(!phase){k.seconds+=d;$('separation').value=approach-k.seconds*.7

   update()
  }else{age+=d;if(age>11){k.playing=false;$('inward').textContent='Replay'}}
 },draw(c,w,h,t){
  const x=w/2,y=h*.52,unit=Math.min(w*.43,h*.67)/Math.max(D,limit,2.55)
  pin={x,y,r:unit};c.lineWidth=1.4;c.globalAlpha=s.reduced?1:.85+.14*Math.sin(t*3)
  ellipse(c,x,y,unit*limit,unit*limit*.53,'#ffb347',[6,6]);c.globalAlpha=1
  label(c,'ROCHE LIMIT',x,y-unit*limit*.53-14,'#ffb347',12)
  function fragments(near){
   if(phase!==1)return
   const elapsed=age*3.2/period
   c.fillStyle='#ffddae'
   for(let i=0;i<particles.length;i+=4){
    const a=elapsed*particles[i+1]+particles[i+2],v=Math.sin(a);if((v>0)!==near)continue
    const d=unit*particles[i];c.globalAlpha=.3+particles[i+3]*.65;c.fillRect(x+d*Math.cos(a),y+d*v*.53+unit*particles[i+2],1.4,1.4)
   }
   c.globalAlpha=1
  }
  fragments(false);drawBody(c,host,x,y,unit,age*.25);fragments(true)
  const d=phase?Math.max(1,origin-age*(origin-1)*.25):D,angle=phase===1?age*3.2:0
  const mx=x+unit*d*Math.cos(angle),my=y+unit*d*Math.sin(angle)*.53
  if(!phase||phase===1&&age<4){drawBody(c,9,mx,my,Math.max(6,unit*r/R)*(phase?1-age/4:1),0);if(!phase)label(c,'Test moon',clamp(mx,42,w-42),my-19)}
  else if(!s.reduced&&age-(phase===2?0:4)<.25)dot(c,mx,my,10,'#ffe4ab',30)
  label(c,'Fluid satellite  /  '+(D*R).toFixed(0)+' km from centre',x,h-16,'#ddd')
 }}
}
