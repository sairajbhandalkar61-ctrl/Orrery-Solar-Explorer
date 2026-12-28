import {encounter} from './vectors.js'
import {catalog} from '../data/missions/catalog.js'
import {$,select,how,label,dot,ellipse} from './ui.js'
import {TAU,clamp} from './math.js'
export function enter({body,params,signal,clock:k,drawBody,kind,go,opts}){
 kind('Replay · milestone sketch')
 let dataset,seq=0,i,row,events,progress=0,lock=false,descent=false
 body.innerHTML=select('mission','Mission',catalog.map(a=>a[0]))+'<button id="dataView">Open JPL encounter</button><button hidden id="rotateFrame">Earth–Moon rotating view</button><div id="milestone"  class="readout"></div><div class="group"><button id="fly" class="primary">Play</button><button id="startOver">Replay</button><button id="lock">Follow</button></div><label>Story progress<input id="seek" type="range" min="0" max="1000" value="0"></label>'+select('pace','Speed',['0.5×','1×','4×'])+
 '<div class="group" id="events"></div><p id="missionText"></p><a href="#" id="missionSource" target="_blank" rel="noopener">Mission source</a><button id="lander">Replay Vikram descent</button><button id="vectors">JPL trajectory archive</button><button data-mode="flight">Pilot mode</button>'+
 how('Waypoints show the order of published events. Each segment uses equal screen time. Positions between pins and their spacing are schematic. For measured units, open the existing JPL trajectory archive. Its Hermite interpolator uses position and velocity data.')
 $('pace').value=1
 function sync(){
  $('fly').textContent=k.playing?'Pause':'Play'
  $('seek').value=progress*1000
  if(dataset){$('milestone').textContent=dataset.info(progress);return}
  const j=Math.floor(progress*(events.length-1)+1e-6)
  $('milestone').textContent=descent?'23 August 2023 · '+(progress<.65?'Braking':progress<1?'Approach':'Touchdown'):events[j].join(' · ')
 }
 function set(){
  i=params.scenario=+$('mission').value;row=catalog[i];events=row[4]
  dataset=null;seq++;kind('Replay · milestone sketch');$('dataView').hidden=i>2;$('dataView').textContent='Open JPL encounter'
  $('events').hidden=false;$('rotateFrame').hidden=true;$('rotateFrame').textContent='Earth–Moon rotating view'
  k.epoch=Date.parse(events[0][0]);progress=0;descent=k.playing=false;lock=false;$('lock').textContent='Follow'
  $('missionText').textContent=row[3];$('missionSource').href=row[2]
  $('lander').hidden=i!==5;$('events').replaceChildren()
  events.forEach(([date,title],j)=>{
   const b=document.createElement('button');b.textContent=title;b.title=date
   b.onclick=()=>{progress=j/(events.length-1);descent=k.playing=false;sync()}
   $('events').append(b)
  });sync()
 }
 let rotating=false
 $('dataView').onclick=async()=>{
  if(dataset){set();return}
  const request=++seq
  $('dataView').textContent='Loading vectors…'
  try{
   const data=await encounter(i,signal)
   if(signal.aborted||request!==seq)return
   dataset=data;rotating=false;progress=0;k.playing=false
   kind('Replay · JPL Horizons');$('dataView').textContent='Return to milestones'
   $('events').hidden=true;$('rotateFrame').hidden=i!==2
   $('missionText').textContent='JPL geometric vectors projected into the ecliptic plane. TDB is a dynamical time scale. The displayed segment covers the encounter only. The light time is instantaneous range divided by c.'
   sync()
  }catch{if(request===seq&&!signal.aborted)$('dataView').textContent='Vectors unavailable · retry'}
 }
 $('rotateFrame').onclick=()=>{rotating=!rotating;$('rotateFrame').textContent=rotating?'Earth-centred view':'Earth–Moon rotating view'}
 $('mission').value=params.scenario%catalog.length;$('mission').onchange=set;set()
 $('fly').onclick=()=>{if(progress>=1)progress=0;k.playing=!k.playing;sync()}
 if(opts?.encounter&&i===0)$('dataView').click()
 $('startOver').onclick=()=>{progress=0;k.playing=true;sync()}
 $('seek').oninput=e=>{progress=e.target.value/1000;k.playing=false;sync()}
 $('lock').onclick=()=>{lock=!lock;$('lock').textContent=lock?'Unlock':'Follow'}
 $('lander').onclick=()=>{descent=true;$('startOver').click()}
 $('vectors').onclick=()=>go('replay',i===1?'voyagerout':'voyager')
 return {update(dt){if(k.playing){progress=clamp(progress+dt*[.5,1,4][+$('pace').value]/16,0,1);if(progress===1)k.playing=false;sync()}},draw(c,w,h){
  if(dataset)return dataset.draw(c,w,h,progress,lock,rotating,drawBody)
  const scale=Math.min(w,h),a=w*.22,b=w*.78,y=h*.55
  label(c,row[0],w*.5,38,'#fff',20)
  function at(t){
   if(descent)return [a+(b-a)*(1-(1-t)**2),h*(.25+.52*t)]
   if(i===8)return [a+(b-a)*t,y-h*.28*Math.sin(t*Math.PI)]
   if(i===2)return [a+(b-a+scale*.1)*Math.sin(t*Math.PI),y-h*.18*Math.sin(t*TAU)]
   if(i===7&&t>=.5)return [b-scale*.26+Math.cos(t*TAU*2)*scale*.055,y+Math.sin(t*TAU*2)*scale*.12]
   return [a+(b-a)*t*(i===7?1.27:1),y-h*.22*Math.sin(t*Math.PI)]
  }
  const [x,y0]=at(progress)
  c.save();if(lock)c.translate(w/2-x,h/2-y0)
  if(descent)drawBody(c,9,w*.6,h*.79+scale*.59,scale*.59,.9)
  else{drawBody(c,3,a,y,scale*.09,0);if(i!==8)drawBody(c,row[1],b,y,scale*.075,1)}
  const line=(t0,t1,solid)=>{
   c.setLineDash(solid?[]:[5,5]);c.strokeStyle=solid?'#8be9fd':'#ffffff66';c.lineWidth=2;c.beginPath()
   for(let n=0;n<=140;n++)c.lineTo(...at(t0+(t1-t0)*n/140));c.stroke()
  }
  line(progress,1,false);line(0,progress,true);c.setLineDash([])
  if(!descent)events.forEach((_,j)=>dot(c,...at(j/(events.length-1)),4,'#ffb347'))
  dot(c,x,y0,6,'#8be9fd',18);ellipse(c,x,y0,13,13,'#8be9fd');c.restore()
  label(c,'Schematic  /  event spacing compressed',w/2,h-24,'#bbb')
 }}
}
