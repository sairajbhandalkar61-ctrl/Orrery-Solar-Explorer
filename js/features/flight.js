import {random,clamp,TAU} from './math.js'
import {$,label,dot,ellipse,select,slider,how,badge} from './ui.js'
const worlds=['Moon','Mars','Venus','Europa','Titan','Jupiter','Saturn']
const ids=[9,4,2,17,20,5,6],palette=['#a7a3a1','#cd7750','#d8a14e','#afa993','#aa7337','#cc915f','#c3a67c']
export function enter({body,stage,signal,drawBody,texture,kind}){
 kind('Illustration · cinematic flight')
 let i,dx,dy,range,surface,auto,fuel,air,speed,move,heading,offset,third,ready
 const keys=new Set(),rand=random(167),stars=Array.from({length:300},()=>[rand(),rand()])
 body.innerHTML=select('destination','Target lock',worlds)+'<div id="telemetry2" class="readout"></div>'+
 '<div class="group"><button class="primary" id="autoFlight">Autopilot</button><button id="brake">Brake</button><button id="pilotCamera">Chase view</button></div>'+
 slider('throttle','Warp throttle · %',0,100,0)+'<button id="surfaceView">Descend</button><button id="orbit">Return to orbit</button><label><input type="checkbox" id="limited"> Fuel & oxygen challenge</label><p>Drag in space to steer or use WASD. Centre the marker and raise throttle. Autopilot will align the craft.</p>'+
 how('Flight is a virtual tour with compressed travel, synthetic terrain and abstract fuel units. The gas giants have no walkable surface. No navigation or landing predictions are made.')
 function reset(){
  i=+$('destination').value;texture(ids[i]);dx=.12;dy=-.08;range=1;surface=false;auto=false;fuel=air=100;speed=heading=offset=0;move=null;ready=false
  $('throttle').value=$('throttleOut').textContent=0;$('autoFlight').textContent='Autopilot'
  $('surfaceView').textContent=i===6?'Ring fly-through':i===5?'Atmospheric descent':'Descend to surface';$('surfaceView').disabled=true
 }
 $('destination').onchange=$('orbit').onclick=reset;reset()
 $('brake').onclick=()=>{auto=false;$('autoFlight').textContent='Autopilot';$('throttle').value=$('throttleOut').textContent=speed=0}
 $('autoFlight').onclick=()=>{auto=!auto;$('autoFlight').textContent=auto?'Disengage':'Autopilot';if(auto)$('throttle').value=$('throttleOut').textContent=85}
 $('surfaceView').onclick=()=>{if(!ready)return;surface=true;if(i===0)badge('moon');$('surfaceView').disabled=true}
 $('pilotCamera').onclick=()=>{third=!third;$('pilotCamera').textContent=third?'Cockpit':'Chase view'}
 $('throttle').oninput=e=>{auto=false;$('autoFlight').textContent='Autopilot';$('throttleOut').textContent=e.target.value}
 stage.onpointerdown=e=>{move=[e.offsetX,e.offsetY,0,0];stage.setPointerCapture(e.pointerId)}
 stage.onpointermove=e=>{if(move){move[2]=clamp((e.offsetX-move[0])/65,-1,1);move[3]=clamp((e.offsetY-move[1])/65,-1,1)}}
 stage.onpointerup=()=>move=null;stage.addEventListener('pointercancel',()=>move=null,{signal})
 document.addEventListener('keyup',e=>keys.delete(e.code),{signal})
 window.addEventListener('blur',()=>keys.clear(),{signal})
 function terrain(c,w,h){
  const y=h*.45,col=palette[i]
  const g=c.createLinearGradient(0,0,0,y);g.addColorStop(0,'#010103');g.addColorStop(1,col);c.fillStyle=g;c.fillRect(0,0,w,y)
  dot(c,w*.72,y*.55,12,'#ffebbe',28)
  c.fillStyle=col;c.fillRect(0,y,w,h)
  for(let z=34;z>0;z--){
   const d=z-(offset%1),scale=h/(d+3)
   c.beginPath();c.moveTo(0,h)
   for(let x=-5;x<w+9;x+=6){
    let u=(x-w/2)/scale+heading,v=z+Math.floor(offset)
    const f=i===5?Math.sin(u*.8+v*2)*.13:i===6?.01*Math.sin(v):Math.sin(u*.35+v*.6)*.48+Math.cos(u+v*.38)*.4+Math.sin(u*2.4-v)*.2
    c.lineTo(x,y+scale*(2.2-f))
   }
   c.lineTo(w,h);c.closePath();c.fillStyle=col;c.fill()
   c.fillStyle='rgba(0,0,0,'+(.12+.35*(.5+.5*Math.sin((z+Math.floor(offset))*.72)))+')';c.fill()
  }
 }
 return {key:e=>keys.add(e.code),update(dt){
  let x=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+(move?.[2]||0),y=Number(keys.has('KeyS'))-Number(keys.has('KeyW'))+(move?.[3]||0)
  if(auto){dx*=Math.exp(-dt*4);dy*=Math.exp(-dt*4)}else{dx=clamp(dx-x*dt*.38,-.37,.37);dy=clamp(dy-y*dt*.38,-.37,.37)}
  speed=+$('throttle').value/100
  if($('limited').checked){fuel=Math.max(0,fuel-speed*dt*2.6);air=Math.max(0,air-dt);if(!fuel||!air)speed=0}
  if(surface){heading+=dt*x*2;offset+=dt*(speed*6-y)}
  else if(Math.hypot(dx,dy)<.09){range=Math.max(0,range-speed*dt*.28);if(range===0&&!ready){ready=true;$('surfaceView').disabled=false;if(i===1)badge('mars')}}
  $('telemetry2').textContent=(surface?'Local flight':ready?'In orbit':'Approach '+Math.round(100*(1-range))+'%')+' · '+worlds[i]+($('limited').checked?'\nFuel '+Math.round(fuel)+' · O₂ '+Math.round(air):'')
 },draw(c,w,h,t){
  if(surface)terrain(c,w,h)
  else{
   const r=Math.min(w,h)*(.05+.24*(1-range))
   drawBody(c,ids[i],w*(.5+dx),h*(.5+dy),r,t*.16)
   ellipse(c,w/2,h/2,24,24,'#8be9fd');dot(c,w/2,h/2,2,'#8be9fd')
  }
  if(third){
   c.fillStyle='#bbc2ce';c.beginPath();c.moveTo(w/2,h*.65);c.lineTo(w/2+48,h*.8);c.lineTo(w/2,h*.77);c.lineTo(w/2-48,h*.8);c.fill();dot(c,w/2,h*.77,4+speed*6,'#8be9fd',20)
  }else{c.strokeStyle='#455565';c.lineWidth=8;c.beginPath();c.moveTo(0,h*.72);c.lineTo(w*.25,h*.88);c.lineTo(w*.75,h*.88);c.lineTo(w,h*.72);c.stroke()}
  if(move){ellipse(c,move[0],move[1],48,48);dot(c,move[0]+move[2]*40,move[1]+move[3]*40,9,'#8be9fd')}
  label(c,worlds[i]+'  /  '+(surface?'Local view':'Cinematic warp'),w/2,30)
 }}
}
