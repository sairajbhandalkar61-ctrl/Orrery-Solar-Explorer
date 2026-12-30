import {icon} from './icons.js'
import {drawBody} from './render.js?v=16'
import {pulseScene} from './skyLab.js?v=16'
const $=id=>document.getElementById(id)
const TAU=Math.PI*2,{sin,cos}=Math
const path=[
 ['Earth','Departure','High above the blue planet, a narrow atmosphere separates the oceans from the vacuum of space. Drag to turn the globe. Scan each stop to identify two features.','Inspect Earth','world:3',['Atmosphere','The blue rim comes from sunlight scattered by gases.'],['Ocean','Liquid water stores heat and carries it around the globe.']],
 ['The Sun','Inside a star','Trace how fusion energy moves out of the Sun. Follow the last eight light-minutes from the visible surface to Earth.','Follow the light','light',['Core','Hydrogen fusion releases energy in the dense core.'],['Photosphere','The visible surface is much cooler than the core.']],
 ['Voyager','A long-distance messenger','Turn a NASA model of Voyager. Gravity assists from giant planets changed the path and speed of these probes without a matching expenditure of fuel.','Inspect spacecraft','world:27',['High-gain antenna','The large dish directs weak radio signals toward Earth.'],['Power supply','Radioisotope generators supply electricity far from sunlight.']],
 ['Main belt','Flight exercise','Fly a sample collector between Mars and Jupiter. Steer toward the cyan targets and avoid orange debris. Density and speeds are exaggerated for this flight exercise.','Launch flight','flight',['Rocky fragments','Asteroids include remnants of early planet formation.'],['Orbital gaps','Resonances with Jupiter can clear parts of the main belt.']],
 ['Saturn','A world of ice rings','Saturn’s disk of ice and rock is strikingly thin. Drag vertically to see the rings almost disappear when viewed edge-on.','Explore Saturn','world:6',['Cassini Division','This darker band separates the bright A and B rings.'],['Ring particles','Each fragment follows its own orbit around Saturn.']],
 ['A pulsar','Radio observatory','A magnetized neutron star sweeps out a radio beam. Tune the receiver to isolate a synthetic periodic signal from noise. The frequency is illustrative.','Tune the signal','tune',['Rotation','The time between successive sweeps gives a clue to the rotation period.'],['Magnetic pole','The magnetic and spin axes can point in different directions.']],
 ['Cosmic Cliffs','Carina Nebula','Young stars sculpt the edge of a cloud in NGC 3324. Webb’s infrared view shows newly forming stars in dusty regions. The foreground points are illustrative.','See observation','observations/carina',['Dust ridge','Dust blocks much visible light but lets longer wavelengths through.'],['Young stars','Intense radiation from young stars can erode surrounding gas.']],
 ['Black hole','The gravity experiment','Send a clock toward a black hole and compare its rate with a faraway clock. Hold the sky to add a movable lens.','Lower a clock','clock',['Photon paths','Curved spacetime allows light from the far side of the disk to reach us.'],['Event horizon','Light emitted inside this boundary cannot reach a distant observer.']],
 ['Cosmic history','Rewind the universe','Look back from nearby galaxies to the earliest light we can detect. This jump in scale is a change of viewpoint, with no physical route through a black hole.','Open universe map','universe',['Galaxy clusters','Gravity builds groups and clusters of galaxies.'],['Early light','The cosmic microwave background is the cooled radiation of a young universe.']],
 ['Mission log','Expedition complete','Your local record includes the places you visited, scans you collected and your best flight score. Open the log for missed discoveries or save a certificate.','View log','log',['Our location','The observer is always at the center of their own observable sphere.'],['Our horizon','A finite cosmic age limits how far back we can see.']]
]
const lightStages=[
 ['Core','Fusion converts hydrogen into helium and releases energy. Neutrinos escape readily. Radiation repeatedly interacts with surrounding matter.'],
 ['Radiative region','Energy travels outward in a random walk of absorption and re-emission. The identity of a single photon is lost.'],
 ['Convection','Rising hot plasma transports energy while cooling material sinks back down.'],
 ['Photosphere','Most visible sunlight escapes here. This is the disk seen from Earth.'],
 ['Free flight','At light speed, the trip across one astronomical unit takes about 499 seconds.'],
 ['Earth','Some light reflects from clouds, some warms land and water, and some powers photosynthesis.']
]
const hints=['Turn the globe','Follow the energy','Inspect the spacecraft','Try a sample flight','Tilt the rings','Tune the signal','Inspect an image','Compare clocks','Explore the web','Check the log']
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function glow(c,x,y,r,a,b){
 let g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,a);g.addColorStop(.25,b);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export function expedition(root,key,visit){
 root.innerHTML='<div class="voyage"><div id="vSpace"><div id="vRender"></div><canvas id="vCanvas" aria-label="Space expedition. Drag to rotate or hold to bend starlight."></canvas><div id="vTargets"></div></div><div id="vHUD"><button id="vLog">'+icon('book')+'<span></span></button><button id="soundFX" title="Toggle ambient sound" aria-pressed="false">Sound off</button><button id="scan">'+icon('target')+'Scan <kbd>F</kbd></button></div><div id="vText"></div><div id="vPopup" hidden></div><div id="vFoot"><button id="vPrev" class="icon" aria-label="Previous stop">'+icon('prev')+'</button><div id="vDots"></div><button id="vNext" class="icon" aria-label="Next stop">'+icon('right')+'</button></div><div id="vMessage" hidden></div><div id="vModal" hidden></div></div>'
 const cv=$('vCanvas'),c=cv.getContext('2d',{desynchronized:true}),holder=$('vRender'),box=$('vSpace'),modal=$('vModal'),popup=$('vPopup'),scene=root.firstElementChild
 let w,h,unit,rate,stage=-1,elapsed=0,stamp=performance.now(),start=stamp,raf,dead=false,serial=0,prevWheel=0,drag=null,lens=null,timer,steer=[.5,.7],mark=[.5,.5],flashes=0,gear=1,orbit=0,lat=0,mode='',running=null,sound=null,ac=null,best=0,seen=[],collected=[],score=0,shield=3,round=0,frequency=74,chapter=0,clock=0,far=0,height=5,probe=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const stars=Array.from({length:1250},()=>[Math.random()-.5,Math.random()-.5,Math.random(),Math.random()])
 const dust=Array.from({length:90},(_,i)=>[Math.random()-.5,Math.random()-.5,Math.random(),i%5===0,0])
 const storage='orrery-flight-v1'
 try{let s=JSON.parse(localStorage.getItem(storage));if(s){best=s.best||0;collected=s.collected||[];seen=s.seen||[]}}catch{}
 function commit(){
  $('vLog').querySelector('span').textContent=collected.length+' / 20'
  try{localStorage.setItem(storage,JSON.stringify({best,seen,collected}))}catch{}
 }
 function message(txt){
  clearTimeout(timer);$('vMessage').hidden=false;$('vMessage').textContent=txt
  timer=setTimeout(()=>{if(!dead)$('vMessage').hidden=true},3900)
 }
 function resize(){
  w=box.clientWidth;h=box.clientHeight;unit=Math.min(w,h)
  rate=Math.min(window.fastDisplay?1.22:2,devicePixelRatio)
  cv.width=w*rate;cv.height=h*rate;c.setTransform(rate,0,0,rate,0,0)
 }
 const watch=new ResizeObserver(resize);watch.observe(box);resize()
 function toggleAudio(){
  if(ac){ac.close();ac=null;$('soundFX').textContent='Sound off';$('soundFX').setAttribute('aria-pressed','false');return}
  try{
   ac=new AudioContext();let b=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),arr=b.getChannelData(0)
   for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
   sound=ac.createBufferSource();sound.buffer=b;sound.loop=true
   let f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=240;g.gain.value=.15
   sound.connect(f).connect(g).connect(ac.destination);sound.start();ac.resume()
   $('soundFX').textContent='Sound on';$('soundFX').setAttribute('aria-pressed','true')
  }catch{message('Audio is unavailable in this browser.')}
 }
 function clear(){
  mode='';popup.hidden=true;popup.replaceChildren();modal.hidden=true;modal.replaceChildren();scene.classList.remove('flight','submode');gear=1
 }
 function collect(k){
  if(!collected.includes(k))collected.push(k)
  commit();let [title,body]=path[Math.floor(k/2)][5+k%2];message(title+' · '+body)
  const b=$('pick'+k);if(b)b.classList.add('collected')
 }
 function scan(){
  if(mode)return
  flashes=elapsed+1.6
  $('vTargets').innerHTML=path[stage].slice(5).map(([title],j)=>'<button class="vTag '+(collected.includes(stage*2+j)?'collected':'')+'" id="pick'+(stage*2+j)+'" data-pick="'+(stage*2+j)+'">'+title+'</button>').join('')
 }
 function choose(k){
  clear();stage=clamp(k,0,path.length-1);start=performance.now();let req=++serial
  if(!seen.includes(stage))seen.push(stage)
  commit();running?.dispose?.();running=null;orbit=0;lat=0;holder.replaceChildren();$('vTargets').replaceChildren();$('vMessage').hidden=true
  const [name,type,body,button]=path[stage]
  $('vText').innerHTML='<span class="kicker">'+String(stage+1).padStart(2,'0')+' / 10 &nbsp; · &nbsp; '+type+'</span><h1>'+name+'</h1><p>'+body+'</p><button class="vAction" id="vAct">'+button+icon('right')+'</button>'
  $('vDots').innerHTML=path.map(([n],j)=>'<button aria-label="'+n+'" title="'+n+'" data-stop="'+j+'" class="'+(stage===j?'current':seen.includes(j)?'visited':'')+'">'+(j===stage?n:'')+'</button>').join('')
  $('vPrev').disabled=stage===0;$('vNext').disabled=stage===path.length-1
  holder.className=stage===6?'nebula':''
  history.replaceState(null,'','#/expedition/'+stage)
  if(stage===2)import('./craft.js?v=16').then(m=>!dead&&serial===req&&m.model('voyager',{light:.69},holder)).then(f=>{if(!dead&&serial===req)running=f}).catch(()=>{if(!dead&&serial===req)message('Open Inspect spacecraft for the mission model.')})
  if(stage===7)import('./horizon.js?v=16').then(m=>{if(!dead&&serial===req)running=m.model({target:holder,cinema:true,lens:true,running:!reduced,flow:1})})
  if(path[stage][4].startsWith('world:'))$('vAct').dataset.world=path[stage][4].split(':')[1]
  $('vAct').onclick=()=>activity(path[stage][4])
 }
 function certificate(){
  const card=document.createElement('canvas');card.width=1800;card.height=1100;let ctx=card.getContext('2d')
  ctx.fillStyle='#040813';ctx.fillRect(0,0,1800,1100)
  stars.forEach(([x,y,z])=>{ctx.fillStyle='rgba(174,209,237,'+z*.63+')';ctx.fillRect(900+x*1800,550+y*1100,2,2)})
  ctx.strokeStyle='#acd1dc';ctx.strokeRect(53,53,1694,994);ctx.fillStyle='#a6ebf4';ctx.textAlign='center';ctx.font='36px Roboto, sans-serif';ctx.fillText('O R R E R Y     /     E X P E D I T I O N',900,200)
  ctx.fillStyle='white';ctx.font='300 94px Roboto,sans-serif';ctx.fillText('Certificate of exploration',900,382)
  ctx.font='500 80px Roboto,sans-serif';ctx.fillText($('pilot').value.trim()||'Explorer',900,565,1450)
  ctx.font='40px Roboto,sans-serif';ctx.fillText(seen.length+' of 10 stops visited    ·    '+collected.length+' observations recorded    ·    '+best+' flight points',900,724)
  ctx.font='32px Roboto,sans-serif';ctx.fillText('Personal mission log   /   '+new Date().toISOString().slice(0,10),900,893)
  let a=document.createElement('a');a.download='Orrery-expedition.png';a.href=card.toDataURL();a.click()
 }
 function logbook(){
  clear();modal.hidden=false;mode='log'
  modal.innerHTML='<div class="logCard"><button id="vClose" class="icon" title="Close">'+icon('close')+'</button><span class="kicker">Personal flight record</span><h2>Mission log</h2><p>'+seen.length+' / 10 stops · '+collected.length+' / 20 scans · Best flight '+best+'</p><div class="quick"><input id="pilot" aria-label="Name for certificate" maxlength="46" placeholder="Explorer name"><button class="soft" id="getCert">Save certificate ↓</button></div><p>Visit a stop and press F or Scan to reveal its two markers. Select a marker to save the observation on this device.</p>'+path.map(([name],i)=>'<button class="scLink" data-stop="'+i+'">'+name+' · '+path[i].slice(5).map(([t],j)=>collected.includes(i*2+j)?t:'?').join(' / ')+icon('right')+'</button>').join('')+'<button class="soft" id="vReset">Reset records</button></div>'
  $('vClose').onclick=clear;$('getCert').onclick=certificate;$('vReset').onclick=e=>{if(e.currentTarget.textContent==='Reset records'){e.currentTarget.textContent='Confirm reset';return}seen=[stage];best=0;collected=[];commit();logbook()}
 }
 function activity(id){
  if(id==='log')return logbook()
  if(id.startsWith('world'))return
  if(!['light','flight','tune','clock'].includes(id))return visit(id)
  clear();mode=id;popup.hidden=false;scene.classList.add('submode');$('vTargets').replaceChildren()
  popup.innerHTML='<button class="icon" aria-label="Exit activity" id="endAct">'+icon('close')+'</button><div id="vDetail"></div>'
  $('endAct').onclick=clear
  let d=$('vDetail')
  if(mode==='light'){
   chapter=0
   function page(){
    d.innerHTML='<span class="kicker">Energy transport · '+(chapter+1)+' / 6</span><h2>'+lightStages[chapter][0]+'</h2><p>'+lightStages[chapter][1]+'</p><div class="quick"><button class="soft" id="photonPrev" '+(!chapter?'disabled':'')+'>Back</button><button class="soft" id="photonNext">'+(chapter===5?'Finish':'Next stage')+'</button><a href="https://science.nasa.gov/sun/facts/" target="_blank" rel="noopener">NASA ↗</a></div>'
    $('photonPrev').onclick=()=>{chapter--;page()};$('photonNext').onclick=()=>{if(chapter===5){clear();collect(2);return}chapter++;page()}
   }
   page()
  }
  if(mode==='tune'){
   d.innerHTML='<h2>Find a pulse</h2><p>Slide until repeating peaks stand out from the noise.</p><input type="range" min="60" max="160" value="'+frequency+'" id="vRadio" aria-label="Receiver frequency"><div id="waveRead"></div>'
   $('vRadio').oninput=e=>{frequency=+e.target.value;$('waveRead').textContent=frequency+' MHz · '+(Math.abs(frequency-119)<3?'Signal locked':'Searching');if(Math.abs(frequency-119)<3)collect(10)}
   $('waveRead').textContent=frequency+' MHz'
  }
  if(mode==='clock'){
   height=5;clock=far=0;probe=false
   d.innerHTML='<h2>Clock experiment</h2><p>A hypothetical clock hovers outside a non-rotating horizon. The local rate is √(1 − Rₛ/r). The slider changes its height. Holding position very near the horizon would require enormous thrust.</p><input aria-label="Radius in Schwarzschild radii" id="vHeight" type="range" min="1.01" max="10" value="5" step=".01"><div id="clockText"></div><button class="vAction" id="probe">Lower probe</button>'
   $('vHeight').oninput=e=>{height=+e.target.value;probe=false}
   $('probe').onclick=()=>{height=7;clock=far=0;probe=true;collect(15)}
  }
  if(mode==='flight'){
   scene.classList.add('flight');score=0;shield=3;round=0;steer=[.5,.7]
   d.innerHTML='<b id="scoreboard"></b><p>Steer with pointer or arrows · Space boosts · Cyan targets score · Avoid orange rocks</p>'
   dust.forEach(q=>{q[4]=-1})
  }
 }
 function finish(){
  mode='result';best=Math.max(score,best);commit();scene.classList.remove('flight')
  $('vDetail').innerHTML='<h2>Flight report</h2><p>Score '+score+' · Best '+best+'</p><button class="vAction" id="again">Fly again</button>'
  $('again').onclick=()=>activity('flight')
 }
 function click(e){
  let target=e.target.closest('button');if(!target)return
  if(target.dataset.stop!=null)choose(+target.dataset.stop)
  if(target.dataset.pick!=null)collect(+target.dataset.pick)
 }
 scene.addEventListener('click',click)
 $('vLog').onclick=logbook;$('scan').onclick=scan;$('soundFX').onclick=toggleAudio
 $('vPrev').onclick=()=>choose(stage-1);$('vNext').onclick=()=>choose(stage+1)
 scene.onwheel=e=>{if(mode||Math.abs(e.deltaY)<10||performance.now()-prevWheel<750)return;prevWheel=performance.now();choose(stage+Math.sign(e.deltaY))}
 let zoomed=false
 function local(e){const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 cv.onpointerdown=e=>{let [x,y]=local(e);drag=[x,y,performance.now(),x,y];cv.setPointerCapture(e.pointerId);if(mode==='flight')gear=1.6}
 cv.onpointermove=e=>{
  const [x,y]=local(e)
  if(mode==='flight')steer=[clamp(x/w,0,1),clamp(y/h,0,1)]
  if(!drag)return
  orbit+=(x-drag[0])*.008;lat+=(y-drag[1])*.008;drag[0]=x;drag[1]=y
 }
 cv.onpointerup=cv.onpointercancel=e=>{
  if(drag&&!mode&&!lens){
   const [x,y]=local(e)
   if(Math.hypot(x-drag[3],y-drag[4])<7)scan()
   else if(Math.abs(drag[4]-y)>60&&e.pointerType==='touch'&&stage!==4&&stage!==2&&stage!==0)choose(stage+Math.sign(drag[4]-y))
  }
  drag=lens=null;gear=1
 }
 function keys(e){
  if(e.target.matches('input,select')||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.type==='keydown'&&!mode&&e.key.toLowerCase()==='f'){scan();return}
  if(e.type==='keydown'&&e.key==='Escape'&&mode){e.stopImmediatePropagation();clear();return}
  if(mode==='flight'){
   if(e.key===' '){gear=e.type==='keydown'?1.6:1;e.preventDefault()}
   if(e.type==='keydown'){
    steer[0]=clamp(steer[0]+(e.key==='ArrowRight'?.065:e.key==='ArrowLeft'?-.065:0),0,1)
    steer[1]=clamp(steer[1]+(e.key==='ArrowDown'?.065:e.key==='ArrowUp'?-.065:0),0,1)
   }
   return
  }
  if(e.type==='keyup')return
  if(!mode&&e.key==='ArrowRight')choose(stage+1)
  if(!mode&&e.key==='ArrowLeft')choose(stage-1)
 }
 document.addEventListener('keydown',keys,true);document.addEventListener('keyup',keys,true)
 let flightT=0,lastDisplay=-1
 function debris(dt){
  let game=mode==='flight'
  flightT+=dt*(game?.27:.042)*gear
  for(let q of dust){
   const f=flightT+q[2],a=f%1,r=1/(1.07-a),x=w*(.5+q[0]*.36*r),y=h*(.5+q[1]*.36*r),size=unit*.011*r
   if(x<0||x>w||y<0||y>h)continue
   if(game&&a>.7&&a<.93&&q[4]!==Math.floor(f)&&Math.hypot(x-w*steer[0],y-h*steer[1])<size+18){
    q[4]=Math.floor(f)
    if(q[3])score+=gear>1?20:10;else shield--
   }
   if(game&&q[4]===Math.floor(f))continue
   c.beginPath()
   if(q[3]){c.arc(x,y,size,0,TAU);c.strokeStyle='#74fffa';c.lineWidth=2;c.stroke()}
   else{
    for(let j=0;j<9;j++){let g=TAU*j/9,t=size*(.85+.2*sin(j*73+q[2]*40));c.lineTo(x+cos(g+f)*t,y+sin(g+f)*t)}
    let gradient=c.createRadialGradient(x-size*.4,y-size*.6,.1,x,y,size)
    gradient.addColorStop(0,'#ffc57b');gradient.addColorStop(.5,'#9b552f');gradient.addColorStop(1,'#251e20')
    c.fillStyle=gradient;c.fill()
   }
  }
  if(game){
   let x=w*steer[0],y=h*steer[1]
   c.beginPath();c.moveTo(x,y-13);c.lineTo(x-11,y+10);c.lineTo(x,y+6);c.lineTo(x+11,y+10);c.closePath();c.fillStyle='white';c.fill()
   round+=dt;let second=Math.ceil(35-round)
   if(lastDisplay!==second+score*100+shield*10000){lastDisplay=second+score*100+shield*10000;$('scoreboard').textContent=second+' s    ·    '+score+' pts    ·    Shields '+Math.max(0,shield)}
   if(round>=35||shield<=0)finish()
  }
 }
 function frame(now){
  if(dead)return
  raf=requestAnimationFrame(frame)
  let dt=clamp((now-stamp)*.001,0,.1);stamp=now
  if(!w||!h||mode==='log')return
  if(!reduced||mode)elapsed+=dt
  if(drag&&!mode&&now-drag[2]>450&&Math.hypot(drag[0]-drag[3],drag[1]-drag[4])<12)lens=drag
  let fly=reduced?1:clamp((now-start)/1150,0,1),arrival=1-(1-fly)**3
  c.clearRect(0,0,w,h)
  c.fillStyle='white'
  for(let p of stars){
   let z=(p[2]+elapsed*.013)%1+.025,x=w/2+(p[0]*w)/z,y=h/2+(p[1]*h)/z
   if(lens){let a=x-lens[0],b=y-lens[1],s=1200/(25+a*a+b*b);x+=a*s;y+=b*s}
   if(x<0||x>w||y<0||y>h)continue
   c.globalAlpha=Math.min(.9,p[3]*.53+.1);c.fillRect(x,y,(.55+p[3]*1.18)+(1-arrival)*7,1.15)
  }
  c.globalAlpha=1
  let r=unit*.34*arrival,a=orbit+elapsed*.083
  if([0,1,4].includes(stage)&&r>1){
   c.save();c.translate(w*.5,h*.5);c.scale(arrival,arrival)
   drawBody(c,stage===0?3:stage===1?0:6,0,0,unit*(stage===4?.196:.339),a,lat)
   c.restore()
  }
  if(running)running(now,arrival,stage===7?orbit:a,lat,1,false)
  if(stage===3)debris(reduced&&!mode?0:dt)
  if(stage===5) pulseScene(c,w,h,{tilt:46,phase:((elapsed*.15+orbit/TAU)%1+1)%1,view:68+lat*40,fields:true,zoom:.7*arrival})
  if(stage>=8){
   c.save();c.translate(w*.5,h*.51);c.rotate(orbit+elapsed*.025);c.globalCompositeOperation='lighter'
   glow(c,0,0,r*1.6,'#fff4d5','#455ee142')
   for(let j=0;j<6600;j++){
    let f=(j*.6180339)%1,b=4*Math.log(f+.09)+j%4*1.571+.25*sin(j*9),t=r*f*(1+.14*sin(j*7)),s=1+.65*cos(j*13)
    c.fillStyle=j%3?'#85baff96':'#ffe5aba0';c.fillRect(cos(b)*t,sin(b)*t*.67+sin(j)*9,s,s)
   }
   c.restore()
  }
  if(mode==='light'){
   c.lineWidth=2;c.strokeStyle='#fff';c.setLineDash([3,7]);c.beginPath();c.arc(w*.5,h*.5,r*[.16,.55,.82,1,1.2,1.38][chapter],0,TAU);c.stroke();c.setLineDash([])
   let angle=elapsed*1.2,dist=r*[.12,.41,.73,.95,1.2,1.35][chapter]*(1+.07*sin(elapsed*7))
   glow(c,w*.5+cos(angle)*dist,h*.5+sin(angle)*dist,26,'#fff','#9cfdff')
  }
  if(mode==='tune'){
   let power=Math.exp(-((frequency-119)**2)/90);c.fillStyle='#000c';c.fillRect(0,h*.69,w,h*.22);c.beginPath()
   for(let j=0;j<w;j++){let p=Math.exp(-((sin(j/w*11.2+elapsed*2)*6)**2));c.lineTo(j,h*(.85-.13*p*power+.095*(Math.random()-.5)*(1-power)))}
   c.strokeStyle='#73f8ff';c.lineWidth=1.5;c.stroke()
  }
  if(mode==='clock'){
   if(probe){height=Math.max(1.01,height-dt*.85);$('vHeight').value=height;if(height<=1.01)probe=false}
   far+=dt;clock+=dt*Math.sqrt(1-1/height)
   if(Math.floor(far*6)!==Math.floor((far-dt)*6))$('clockText').textContent=height.toFixed(2)+' Rₛ · Far '+far.toFixed(1)+' s · Local '+clock.toFixed(1)+' s'
   glow(c,w*.5+unit*(.15+height*.027),h*.46,17,'#fff','#60e8ff')
  }
  if(flashes>elapsed){c.strokeStyle='rgba(131,242,255,'+(flashes-elapsed)/2+')';c.beginPath();c.arc(w/2,h/2,unit*Math.max(0,1.6-flashes+elapsed)*.48,0,TAU);c.stroke()}
  if(lens){glow(c,lens[0],lens[1],85,'white','#ef9851aa');c.fillStyle='#010104';c.beginPath();c.arc(lens[0],lens[1],23,0,TAU);c.fill()}
 }
 choose(Number.isInteger(+key)?+key:0);raf=requestAnimationFrame(frame)
 return ()=>{dead=true;running?.dispose?.();watch.disconnect();cancelAnimationFrame(raf);clearTimeout(timer);if(ac)ac.close();document.removeEventListener('keydown',keys,true);document.removeEventListener('keyup',keys,true)}
}
