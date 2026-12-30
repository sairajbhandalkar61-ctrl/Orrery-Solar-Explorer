import {project} from './project.js'
import {icon} from './icons.js'
import {urls} from './links.js'
import {obs} from './observations.js'
import {signal,pulseScene} from './skyLab.js?v=16'
import {encounter,encounterEvents,phaseName} from './encounter.js?v=17'
const pages=['milky-way','universe','expedition','pulsar','galaxy-collision','observations','research','discover','originals']
const titles=['Milky Way','Universe map','Expedition','Pulsar','Galaxy collision','Images','Research','Discover','Original sites']
const symbols=['orbit','compass','route','spin','orbit','image','book','compass','solar']
const words=['galaxy galaxy map stars planetary systems exoplanet planets exoplanets TRAPPIST-1 Proxima Centauri Kepler-90','galaxies redshifts universe map SDSS quasars','space odyssey expedition voyage flight','pulsars pulsor neutron star crab vela beams radio pulse','merger galaxy collision galaxycollision galaxies tidal tails','photos gallery ISRO Chandra telescope astronomy real spacecraft suit spacesuit astronauts','paper research data fermi gamma ray pulsars','updates news research papers resources mission ISRO NASA animations videos 3D','space odyssey 3D solar system map originals']
const $=id=>document.getElementById(id)
const picPath=o=>'assets/observations/'+o.file
const out=(url,label)=>'<a href="'+(urls[url]||url)+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>'
const go=(id,title)=>'<button class="scLink" data-sc="'+id+'">'+title+icon('right')+'</button>'
const mini=(id)=>{let o=obs.find(x=>x.key===id);return go('observations/'+id,'<img alt="" src="'+picPath(o)+'">'+o.name)}
const cmd=(id,title,sym)=>'<button class="icon" id="'+id+'" aria-label="'+title+'" title="'+title+'">'+icon(sym)+'</button>'
const range=(id,title,min,max,val,step=1)=>'<label class="scRange">'+title+'<input aria-label="'+title+'" id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><output id="'+id+'Val"></output></label>'
const clamp=(x,a,b)=>Math.min(Math.max(x,a),b)
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
export function labItems(q='',list=pages){
 const all=pages.map((p,j)=>[p,titles[j],words[j],symbols[j]])
 if(q)all.push(['research/pulsars','Pulsar research','Fermi pulse study','book'])
 if(q)obs.filter(o=>o.file).forEach(o=>all.push(['observations/'+o.key,o.name,o.category+' '+o.caption,'image']))
 return all.filter(([p,t,d])=>q?(t+' '+d).toLowerCase().replace(/[^a-z0-9]/g,'').includes(q):list.includes(p)).map(([p,t,_,s])=>'<button class="item short" data-sc="'+p+'">'+icon(s)+t+icon('right')+'</button>').join('')
}
export function scienceRoom(close,show,home){
 let box=$('science'),dispose=null,back='',returnTo
 function quit(){
  dispose?.();dispose=null;document.body.classList.remove("labOpen");box.hidden=true;box.replaceChildren()
  for(let el of document.querySelectorAll('[data-sc-inert]')){el.inert=false;el.removeAttribute('data-sc-inert')}
  history.replaceState(null,'',back||'#/home')
  returnTo?.focus({preventScroll:true})
 }
 function visit(path){
  let [id,key]=path.split('/')
  if(!pages.includes(id))return
  if(box.hidden){
   back=pages.includes(location.hash.split('/')[1])?'#/home':location.hash||'#/home'
   returnTo=document.activeElement;close(false)
   for(let el of document.body.children)if(el!==box&&el.tagName!=='SCRIPT'&&!el.inert){el.inert=true;el.dataset.scInert=''}
  }
  dispose?.();dispose=null
  document.body.classList.add("labOpen")
  history.replaceState(null,'','#/'+path)
  box.hidden=false;box.className=id
  box.innerHTML='<div class="scNav"><button id="scBack" title="Back to explorer" aria-label="Back to explorer">'+icon('prev')+'<img src="assets/mark.svg" alt=""><strong>ORRERY</strong></button><div class="scTabs">'+pages.map((p,i)=>'<button data-sc="'+p+'" class="'+(p===id?'selected':'')+'">'+icon(symbols[i])+titles[i]+'</button>').join('')+'</div>'+cmd('scExpand','Fullscreen','expand')+'</div><div id="scContent"></div>'
  $('scBack').onclick=quit
  $('scExpand').onclick=()=>$('screen').click()
  const body=$('scContent')
  if(id==='milky-way'){
   body.textContent='Opening the Milky Way…'
   import('./milky-way.js?v=17').then(m=>{
    if(body.isConnected)dispose=m.milkyWay(body,key,()=>{quit();home()})
   }).catch(()=>{if(body.isConnected)body.textContent='Could not open the Milky Way. Go back and retry.'})
  }
  if(['pulsar','galaxy-collision'].includes(id))dispose=scene(body,id==='pulsar',key)
  if(id==='observations')gallery(body,key,visit)
  if(id==='research'&&!key)dispose=project(body)
  const module=id==='research'&&key?'bench':id
  if(['universe','originals','expedition','bench'].includes(module)){
   const path=module==='originals'?'universe':module
   import('./'+path+'.js'+(path==='expedition'?'?v=14':'')).then(m=>{
    if(body.isConnected)dispose=m[module](body,key,visit)
   }).catch(()=>{if(body.isConnected)body.textContent='Could not load this view. Go back and retry.'})
  }
  if(id==='discover')discover(body)
  if(id==='universe'||id==='expedition'){
   const b=document.createElement('button')
   b.dataset.mode=id==='universe'?'history':'passport'
   b.textContent=id==='universe'?'Time machine':'Passport'
   box.querySelector('.scTabs .selected').after(b)
  }
  box.querySelector('.selected').scrollIntoView({block:'nearest',inline:'nearest'})
  $('scBack').focus({preventScroll:true})
 }
 box.onclick=e=>{
  let b=e.target.closest('button');if(!b)return
  if(b.dataset.mode)quit()
  if(b.dataset.sc)visit(b.dataset.sc)
  if(b.dataset.world){quit();show(+b.dataset.world)}
 }
 function keys(e){
  if(e.key==='Escape'){
   if(box.classList.contains('immersive'))($('mwExit')||$('scWide')).click()
   else if($('mwBack'))$('mwBack').click()
   else if($('scPhoto'))visit('observations')
   else quit()
  }else if(e.key===' '&&!e.target.matches('input,button:not(#scBack),select,a')&&$('scPlay')){e.preventDefault();$('scPlay').click()}
  else if($('scPhoto')&&['ArrowLeft','ArrowRight'].includes(e.key))$(e.key==='ArrowLeft'?'scEarlier':'scNext').click()
 }
 return {visit,keys}
}

function scene(root,pulse,key){
 const o={phase:pulse?.18:0,tilt:48,view:pulse?61:15,zoom:1,yaw:pulse?0:.035,speed:1,fields:true,origin:false}
 let active=!reduced,max=!!window.maxDetail,data=null,worker=null,raf=0,dirty=true,scale=1,detail=1,viewWide=false
 let orbit=!pulse&&!reduced,events
 function setOrbit(value){
  orbit=value;$('scOrbit').setAttribute('aria-pressed',value);dirty=true
 }
 const direct=key==='view'
 const legend=pulse?'Rotating neutron star':'Gravity simulation'
 const overview=pulse?'A spinning neutron star sweeps beams across the sky. When a beam points toward us, we receive a pulse.':'Gravity pulls more strongly on the near side of each galaxy. This difference stretches the disks into tails of stars.'
 root.innerHTML='<div class="scModel"><div id="scStage"><canvas id="scView" tabindex="0" aria-label="'+legend+'. Drag to rotate, pinch or scroll to zoom."></canvas>'+
 '<div class="scHeads"><span class="kicker">'+(pulse?'Slow motion':'24,000 tracers')+'</span><strong id="scStatus"></strong></div>'+
 '<div class="pairTop">'+(pulse?'<button data-world="14">'+icon('orbit')+'Black hole</button><span class="pulseTitle">Pulsar</span>':'<button data-sc="milky-way/view">'+icon('orbit')+'Milky Way</button><button id="scMirror" title="Toggle a reflective floor under the galaxies" aria-pressed="false">Mirror</button>')+'<button id="scLeave">'+icon('shrink')+'Controls</button></div>'+
 '<div class="scQuality"><span id="scFPS"></span><button id="scRes" title="Switch between adaptive and maximum resolution">Auto</button></div>'+
 '<div class="scZoom glass"><button id="scOrbit" aria-pressed="false" title="Orbit camera" aria-label="Orbit camera">360°</button>'+cmd('scPlus','Zoom in','plus')+cmd('scMinus','Zoom out','minus')+cmd('scReset','Reset view','target')+cmd('scWide','Toggle immersive view','expand')+'</div>'+
 '<div id="scLoader" '+(pulse?'hidden':'')+'>Computing stellar paths…</div>'+
 '<div class="scBar glass">'+cmd('scPlay','Pause','pause')+(pulse?'':cmd('scAgain','Replay encounter','again'))+'<input id="scProgress" type="range" min="0" max="1000" step="1" value="0" aria-label="'+(pulse?'Rotation phase':'Encounter time')+'"><select id="scSpeed" aria-label="Playback speed">'+[.25,.5,1,2,4].map(v=>'<option value="'+v+'" '+(v===1?'selected':'')+'>'+v+'×</option>').join('')+'</select></div></div>'+
 '<div class="scSide"><div class="kicker">'+legend+'</div><h1>'+(pulse?'Pulsar':'Galaxy collision')+'</h1><p>'+overview+'</p>'+
 (pulse?'<div class="scGraph"><div>Simulated signal <b id="scLevel"></b></div><canvas id="scSignal" width="690" height="130"></canvas><small>One rotation · relative intensity</small></div>'+range('scTilt','Magnetic tilt',0,90,o.tilt):
 '<label class="scChoice">Encounter<select aria-label="Encounter" id="scMode"><option value="capture">Bound pair</option><option value="flyby">Fast flyby</option><option value="retro">Reversed spin</option></select></label><div id="scSeparation"></div><div class="pairMoments"><button id="scPass" disabled>First pass</button><button id="scTails" disabled>Tidal tails</button><button id="scLast" disabled>Second pass</button></div>')+
 range('scAngle','Viewing angle',0,pulse?180:360,o.view)+
 (pulse?'<div class="pairAngles"><button id="scBeam">Beam on</button><button id="scEdge">Side view</button><button id="scCinema">'+icon('expand')+'Immersive</button></div><label class="scField"><input id="scLines" type="checkbox" checked>Magnetic field lines</label>':'<div class="pairAngles"><button id="scFace">Face-on</button><button id="scEdge">Edge-on</button><button id="scCinema">'+icon('expand')+'Immersive</button></div><label class="scField"><input type="checkbox" id="scOrigin">Colour by original disk</label><label class="scField"><input type="checkbox" id="scReflect">Reflective floor</label><div class="scKeys" id="scKey" hidden><i></i>Disk A<i></i>Disk B</div>')+
 '<p class="scNote">Drag to rotate · Scroll or pinch to zoom'+(pulse?'. Tap 360° to orbit the star. Tap Beam on to pause with a magnetic pole facing you.':'. Pause and tap 360° to orbit a frozen moment.')+'</p>'+
 (pulse?go('research/J0534+2200','Explore Fermi pulse data'):'<h3>Compare a Hubble image</h3>'+mini('antennae'))+
 '<details><summary>How it works</summary>'+ (pulse?
 '<h3>From a star to a pulsar</h3><p>When the core of a massive star collapses, protons and electrons can combine into neutrons. A supernova can leave a city-sized remnant with more mass than the Sun. As the core shrinks, conservation of angular momentum speeds up its rotation.</p><h3>Where does the energy come from?</h3><p>The rotating magnetic field accelerates charged particles. Radiation and outflow carry energy away, gradually slowing many pulsars. Some old neutron stars spin faster as they collect matter from a companion.</p><h3>Try looking along the spin axis</h3><p>Set the viewing angle to 0°. The signal stays constant. Set both angles to 90° to see a pulse from each magnetic pole. The dashed line marks the spin axis. Beam widths, surface colours and particle paths are illustrative. Each rotation takes six seconds at 1× here. The Crab takes about 33 milliseconds and Vela about 89 milliseconds.</p><h3>Inside the model</h3><p>For tilt α, viewing angle ζ and phase φ in radians, the beam direction obeys cos θ = cos α cos ζ + sin α sin ζ cos φ. We draw a smooth two-pole signal exp[(|cos θ| − 1) / 0.055]. The field is an ideal dipole. Real gamma rays can come from much farther out, so this diagram cannot predict a Fermi profile.</p>':
 '<h3>What actually collides?</h3><p>Stars are small compared with the gaps between them. Most pass one another. Gas clouds can compress, cool and form stars. The changing gravitational field can pull stars out in long streams. In the flyby, the two cores separate again.</p><h3>Run a controlled comparison</h3><p>Turn on Colour by original disk. Reversed spin changes the direction of the gold disk while keeping the core trajectory fixed. Select Tidal tails to pause at the first rebound and compare it with the bound pair. Drag up to see how projection changes their shape.</p><h3>What the simulation calculates</h3><p>Two softened masses, 1 and 0.72, attract 24,000 massless tracers. Each contributes acceleration GM r / (|r|² + ε²)³ᐟ² toward its center, with G = 1 and ε² = 0.048. A leapfrog integrator advances in steps of 0.013. The cores use ε² = 0.12 and a simple drag on bound orbits to mimic energy loss. The camera adjusts its distance as the cores separate. Face-on and edge-on refer to the orbital plane.</p><p>The glowing tails follow the density of the tracers. The dust patterns and bursts of light illustrate the encounter. Choose Colour by original disk to isolate the simulated stars. Mirror adds a virtual reflective floor for presentation.</p><p>Time and distance use model units. The stars do not attract one another. Gas, feedback and live dark matter halos are omitted. The result illustrates tidal forces and cannot predict the fate of the Milky Way and Andromeda.</p>')+'</details>'+
 '<details><summary>'+(pulse?'Timing and space navigation':'Evidence and simulations')+'</summary>'+
 (pulse?'<p>Navigation can use the difference between predicted and measured X-ray pulse arrival times to estimate spacecraft position. NASA demonstrated this with SEXTANT on the ISS. A timing error of one microsecond corresponds to about 300 m of light travel along a sightline. Navigating in 3D requires more directions and a clock model.</p>'+out('https://www.nasa.gov/missions/tech-demonstration/nasa-navigation-tech-shows-timing-really-is-everything/','NASA · X-ray navigation')+out('https://science.nasa.gov/mission/hubble/science/science-behind-the-discoveries/hubble-pulsars/','Hubble · Pulsar physics')+out('https://science.nasa.gov/svs/gamma-rays-in-pulsars/','NASA · Gamma-ray animation')+out('https://arxiv.org/abs/0812.3931','Watters et al. · Pulse geometry'):
 '<p>A single telescope image is a projection. Different orbits and viewing angles can produce similar tails. Velocity measurements add a second way to test a proposed encounter.</p>'+out('https://arxiv.org/abs/1101.5671','Barnes · Identikit 2')+out('https://arxiv.org/abs/1510.03653','Galaxy structure and tidal tails')+out('merger','Hubble · Galaxy collision animation')+out('https://science.nasa.gov/missions/hubble/apocalypse-when-hubble-casts-doubt-on-certainty-of-galactic-collision/','NASA · Andromeda uncertainty'))+'</details>'+
 '<h3>Observations</h3>'+(pulse?mini('crab')+mini('vela')+mini('polix'):mini('mice')+mini('arp142'))+'<button class="scLink" data-world="'+(pulse?14:13)+'">'+(pulse?'Black hole and time dilation':'Spiral galaxy')+icon('right')+'</button></div></div>'
 const cv=$('scView'),c=cv.getContext('2d',{desynchronized:true}),stage=$('scStage'),bar=$('scProgress'),fps=$('scFPS'),status=$('scStatus'),angle=$('scAngle')
 // Paint rapidly changing readings without relaying out the panel for each sample.
 function readout(el,width,size,color,right=false){
  const canvas=document.createElement('canvas'),dpr=Math.min(2.5,Math.max(1.5,devicePixelRatio))
  el.append(canvas);canvas.style.width=width+'px';canvas.style.height=(size+5)+'px'
  canvas.width=Math.round(width*dpr);canvas.height=Math.round((size+5)*dpr)
  const brush=canvas.getContext('2d',{desynchronized:true})
  brush.scale(dpr,dpr);brush.font=size+'px Mono, monospace';brush.textAlign=right?'right':'left'
  brush.fillStyle=color
  canvas.setAttribute('role','img')
  return value=>{
   brush.clearRect(0,0,width,size+5)
   brush.fillText(value,right?width-1:1,size,width-2)
   canvas.setAttribute('aria-label',value)
  }
 }
 const plot=pulse?pulseScene:encounter(stage,()=>{dirty=true})
 const narrow=innerWidth<760
 const phaseOut=readout(status,174,narrow?12:15,'white')
 const fpsOut=readout(fps,64,12,'#d9ecff',true)
 const measureOut=pulse?readout($('scLevel'),68,14,'#79ebf3',true):readout($('scSeparation'),275,13,'#79ebf3')
 const track=document.createElement('canvas')
 track.width=800;track.height=60;track.setAttribute('aria-hidden','true')
 const lane=document.createElement('span');lane.className='scLane';bar.replaceWith(lane);lane.append(track,bar)
 const rail=track.getContext('2d',{desynchronized:true})
 function progress(){
   let length=lane.clientWidth
   if(!length)return
   let x=7+(length-14)*o.phase
   rail.setTransform(800/length,0,0,2,0,0);rail.clearRect(0,0,length,30)
   rail.lineWidth=5;rail.lineCap='round'
   for(let [pos,color] of [[length-6,'#909faf'],[x,'#77ebf6']]){
    rail.beginPath();rail.moveTo(6,15);rail.lineTo(pos,15);rail.strokeStyle=color;rail.stroke()
   }
   rail.beginPath();rail.arc(x,15,7,0,Math.PI*2);rail.fillStyle='#77ebf6';rail.fill()
   bar.setAttribute('aria-valuetext',Math.round(o.phase*100)+'%');if(!active||document.activeElement===bar)bar.value=Math.round(o.phase*1000)
 }
 bar.onfocus=()=>bar.value=Math.round(o.phase*1000)
 const graph=pulse?$('scSignal').getContext('2d',{desynchronized:true}):null
 // The light curve depends on geometry, not the passing time.
 const curve=pulse?document.createElement('canvas'):null
 let curveKey=''
 if(curve){curve.width=690;curve.height=130}
 function pulseGraph(y){
  const key=[o.view,o.tilt,o.yaw].join()
  if(curveKey!==key){
   curveKey=key
   const g=curve.getContext('2d')
   g.clearRect(0,0,690,130);g.lineWidth=1;g.strokeStyle='#7297b647';g.beginPath()
   for(let j=0;j<=8;j++){g.moveTo(j*86.25,4);g.lineTo(j*86.25,125)}
   g.stroke();g.beginPath()
   for(let j=0;j<=345;j++)g.lineTo(j*2,118-signal(j/345,o)*107)
   g.strokeStyle='#79f6ff';g.lineWidth=3;g.stroke();g.lineTo(690,124);g.lineTo(0,124);g.fillStyle='#53c9ff20';g.fill()
  }
  const x=2+o.phase*686
  graph.clearRect(0,0,690,130);graph.drawImage(curve,0,0)
  graph.fillStyle='#fff';graph.fillRect(x-1,0,2,130);graph.beginPath();graph.arc(x,118-y*107,7,0,Math.PI*2);graph.fill()
 }
 const pointers=new Map()
 function play(v){
  if(!v)setOrbit(false)
  active=v;dirty=true
  $('scPlay').innerHTML=icon(v?'pause':'play');$('scPlay').title=v?'Pause':'Play';$('scPlay').setAttribute('aria-label',v?'Pause':'Play')
 }
 if(max)$('scRes').textContent='Max'
 play(active)
 function run(){
  worker?.terminate();data=null;dirty=true;o.phase=0;phaseOut('Preparing');measureOut('Computing paths…')
  $('scLoader').hidden=false
  $('scLoader').textContent='Computing stellar paths…'
  for(const id of ['scPass','scTails','scLast'])$(id).disabled=true
  $('scTails').textContent=$('scMode').value==='flyby'?'Outbound':'Tidal tails'
  $('scLast').textContent=$('scMode').value==='flyby'?'End':'Second pass'
  worker=new Worker(new URL('./tides.js',import.meta.url),{type:'module'})
  const job=worker
  worker.onmessage=e=>{
   if(job!==worker)return
   data=e.data;events=encounterEvents(data.centers)
   $('scLoader').hidden=true;dirty=true;worker.terminate()
   for(const id of ['scPass','scTails','scLast'])$(id).disabled=false
  }
  worker.onerror=()=>{if(job!==worker)return;$('scLoader').textContent='Paths unavailable. Reopen this view to retry.'}
  worker.postMessage($('scMode').value)
 }
 if(!pulse){$('scMode').onchange=()=>{run();play(!reduced)};run()}
 function setView(v){
  o.view=pulse?clamp(Math.round(v),0,180):v===360?360:(v%360+360)%360
  angle.value=Math.round(o.view);$('scAngleVal').textContent=Math.round(o.view)+'°';dirty=true
 }
 setView(o.view)
 angle.oninput=()=>setView(+angle.value)
 if(pulse){
  $('scTilt').oninput=()=>{o.tilt=+$('scTilt').value;$('scTiltVal').textContent=o.tilt+'°';dirty=true}
  $('scTilt').oninput()
  $('scLines').onchange=e=>{o.fields=e.target.checked;dirty=true}
 }
 function zoom(f){o.zoom=clamp(o.zoom*f,.38,3.4);dirty=true}
 $('scPlus').onclick=()=>zoom(1.2);$('scMinus').onclick=()=>zoom(1/1.2)
 function resetCamera(){o.zoom=1;o.yaw=pulse?0:.035;if(pulse)setOrbit(false);setView(pulse?61:15)}
 $('scReset').onclick=()=>{resetCamera();if(pulse)o.phase=.18}
 $('scWide').onclick=()=>{
  viewWide=!viewWide;root.classList.toggle('scWide',viewWide)
  $('scWide').innerHTML=icon(viewWide?'shrink':'expand')
  o.wide=viewWide
  root.closest('#science').classList.toggle('immersive',viewWide)
  history.replaceState(null,'','#/'+(pulse?'pulsar':'galaxy-collision')+(viewWide?'/view':''))
  cv.focus({preventScroll:true})
  dirty=true
 }
 if(!pulse){
  const jump=t=>{if(data){o.phase=t;play(false)}}
  $('scPass').onclick=()=>jump(events.first)
  $('scTails').onclick=()=>jump(events.apart??.59)
  $('scLast').onclick=()=>jump(events.second??1)
  $('scAgain').onclick=()=>{o.phase=0;resetCamera();setOrbit(!reduced);play(true)}
  function reflect(value){
   o.deck=value;dirty=true
   $('scReflect').checked=value
   $('scMirror').setAttribute('aria-pressed',value)
  }
  $('scReflect').onchange=e=>reflect(e.target.checked)
  $('scMirror').onclick=()=>reflect(!o.deck)
  $('scOrigin').onchange=e=>{o.origin=e.target.checked;$('scKey').hidden=!o.origin;dirty=true}
  $('scFace').onclick=()=>{setOrbit(false);setView(0)}
 }else{
  $('scBeam').onclick=()=>{play(false);o.phase=0;o.yaw=0;setView(o.tilt)}
 }
 $('scOrbit').onclick=()=>setOrbit(!orbit)
 $('scEdge').onclick=()=>{setOrbit(false);setView(90)}
 $('scLeave').onclick=$('scCinema').onclick=()=>$('scWide').click()
 cv.onkeydown=e=>{
  const key=e.key
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','0','+','=','-'].includes(key))return
  e.preventDefault()
  if(key==='0')resetCamera()
  else if(key.length===1)zoom(key==='-'?.82:1.22)
  else{
   setOrbit(false)
   o.yaw+=.14*((key==='ArrowRight')-(key==='ArrowLeft'))
   setView(o.view+8*((key==='ArrowUp')-(key==='ArrowDown')))
  }
 }
 setOrbit(orbit)
 if(direct)$('scWide').click()
 $('scRes').onclick=e=>{max=!max;e.currentTarget.textContent=max?'Max':'Auto';detail=1;dirty=true}
 $('scPlay').onclick=()=>{if(!active&&o.phase===1)o.phase=0;play(!active)}
 $('scSpeed').onchange=e=>o.speed=+e.target.value
 bar.oninput=()=>{play(false);o.phase=+bar.value/1000;dirty=true}
 cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001)) }
 cv.onpointerdown=e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)}
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>pointers.delete(e.pointerId)
 cv.onpointermove=e=>{
  let a=pointers.get(e.pointerId);if(!a)return
  let x=e.clientX,y=e.clientY
  if(pointers.size>1){
    let [,b]=[...pointers].find(([id])=>id!==e.pointerId)
    zoom(Math.hypot(x-b[0],y-b[1])/Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])))
  }else{
    if(orbit)setOrbit(false)
    o.yaw+=(x-a[0])*(pulse?.012:.008)
    setView(o.view+(a[1]-y)*.55)
  }
  pointers.set(e.pointerId,[x,y])
 }
 let prev=performance.now(),start=prev,frames=0,aw=0,ah=0
 function frame(now){
  raf=requestAnimationFrame(frame)
  let dt=Math.max(0,Math.min(.25,(now-prev)/1000));prev=now
  let playing=active&&!pointers.size&&!document.hidden&&(pulse||data)
  const circling=orbit&&!pointers.size&&!document.hidden&&(pulse||data)
  if(!playing&&!circling){frames=0;start=now}
  if(circling)o.yaw+=dt*(pulse?Math.PI/10:viewWide?2*Math.PI/35:.083)
  if(playing){
   o.phase+=o.speed*dt/(pulse?6:38)
   if(o.phase>=1){if(pulse)o.phase%=1;else{o.phase=1;play(false)}}
  }
  let w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h)return
  if(!playing&&!circling&&!dirty&&w===aw&&h===ah)return
  dirty=false;aw=w;ah=h
  scale=Math.min(2.5,Math.max(max?1.45:1,devicePixelRatio),Math.sqrt(7200000/(w*h)))*(max||(!playing&&!circling)?1:detail)
  if(pulse){
   if(cv.width!==Math.round(w*scale)||cv.height!==Math.round(h*scale)){cv.width=Math.round(w*scale);cv.height=Math.round(h*scale)}
   c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h)
  }
  // Collision layers own their drawing buffers. The top canvas handles input.
  o.scale=scale
  let sep=plot(c,w,h,o,data)
  progress()
  if(pulse){
   const y=signal(o.phase,o)
   phaseOut(viewWide?'Signal '+(y*100).toFixed(1)+'%':'Phase '+o.phase.toFixed(2))
   if(!viewWide){
    measureOut((y*100).toFixed(1)+'%')
    pulseGraph(y)
   }
  }else if(data){
   let t=o.phase
   if(!viewWide)phaseOut(phaseName(events,t)+' · '+Math.round(t*100)+'%')
   if(!viewWide)measureOut('Separation · '+sep.toFixed(2)+' model units')
  }
  frames++
  if(!active&&!circling)fpsOut('Paused')
  else if(now-start>1150){
   let rate=1000*frames/(now-start);fpsOut(Math.round(rate)+' FPS')
   if(!max&&rate<42)detail=Math.max(.65,detail-(rate<20?.2:.1))
   else if(rate>57)detail=Math.min(1,detail+.05)
   frames=0;start=now
  }
 }
 frame(prev)
 return ()=>{cancelAnimationFrame(raf);worker?.terminate();worker=null;data=null;plot.dispose?.();root.classList.remove('scWide');root.closest('#science')?.classList.remove('immersive')}
}
const pictures=obs.filter(s=>s.file)
let filter='All'
function gallery(root,key,visit){
 const p=pictures.find(s=>s.key===key)
 if(p){
  if(filter!=='All'&&filter!==p.category)filter='All'
  let list=pictures.filter(s=>filter==='All'||filter===s.category),i=list.indexOf(p)
  const world={eva:12,suits:35,shuttle:36,hubble:29,webb:30,voyager:27,perseverance:31,shukla:11,adityasuit:0,velc:0,vikram:9}[key]
  root.innerHTML='<div id="scPhoto"><div class="scViewer"><div id="scStill"><img src="'+picPath(p)+'" alt="'+p.name+'"></div><div class="scPhotoBtns glass">'+cmd('scEarlier','Previous image','prev')+'<span>'+(i+1)+' / '+list.length+'</span>'+cmd('scNext','Next image','right')+cmd('scIn','Enlarge image','plus')+cmd('scOut','Reduce image','minus')+'</div></div><div class="scSide">'+go('observations','All images')+'<div class="kicker">'+p.category+'</div><h1>'+p.name+'</h1><p>'+p.caption+'</p><p class="scNote">'+p.credit.replace('CC BY 4.0',out('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0'))+'</p>'+out(p.url,'Original source')+
  (world!==undefined?'<button class="scLink" data-world="'+world+'">Related 3D model'+icon('cube')+'</button>':'')+
  (p.category==='Galaxies'?go('galaxy-collision','Simulate an encounter'):p.category==='Pulsars'||key==='polix'?go('pulsar','Study the pulsar')+go('research/'+(key==='vela'?'J0835-4510':'J0534+2200'),'Inspect the gamma-ray profile'):go('discover','Explore related sources'))+'</div></div>'
  $('scEarlier').onclick=()=>visit('observations/'+list[(i-1+list.length)%list.length].key)
  $('scNext').onclick=()=>visit('observations/'+list[(i+1)%list.length].key)
  let z=1,wrap=$('scStill'),img=wrap.firstElementChild
  function scale(f){
   const px=(wrap.scrollLeft+wrap.clientWidth*.5)/z,py=(wrap.scrollTop+wrap.clientHeight*.5)/z
   z=clamp(z*f,1,5);img.style.height=img.style.width=z*100+'%'
   wrap.scrollTo(px*z-wrap.clientWidth*.5,py*z-wrap.clientHeight*.5)
  }
  $('scIn').onclick=()=>scale(1.42)
  $('scOut').onclick=()=>scale(1/1.42)
  img.ondblclick=()=>scale(z===1?2:1/z)
  return
 }
 root.innerHTML='<div class="scPaper"><div class="kicker">NASA · ESA · CSA · ISRO</div><h1>Observation gallery</h1><p>Explore mission photographs, telescope composites and instrument plots. Open an image to see its wavelength, context and credit.</p><div class="scFilters"></div><div class="scGallery"></div><h3>More image archives</h3><div class="scLinks">'+out('evag','NASA spacewalkers')+out('isrogallery','Chandrayaan-3')+out('webbg','Webb')+out('nasa','NASA images')+out('real','How Webb colors are made')+'</div></div>'
 function draw(){
  root.querySelector('.scFilters').innerHTML=['All',...new Set(pictures.map(p=>p.category))].map(c=>'<button data-filter="'+c+'" class="'+(filter===c?'selected':'')+'">'+c+'</button>').join('')
  root.querySelector('.scGallery').innerHTML=pictures.filter(p=>filter==='All'||p.category===filter).map(p=>'<button data-sc="observations/'+p.key+'"><img loading="lazy" src="'+picPath(p)+'" alt=""><span>'+p.name+'<small>'+p.category+'</small></span></button>').join('')
 }
 root.querySelector('.scFilters').onclick=e=>{if(e.target.dataset.filter){filter=e.target.dataset.filter;draw()}}
 draw()
}
function discover(root){
 let agenda=[['velc','10.3847/2041-8213/aea295'],['chaste','10.3847/1538-4357/ae5228'],['solexs','10.1007/s11207-026-02685-3'],['proba3','10.1051/0004-6361/202661733'],['spadexreturn'],['gaganyaan']]
 let collection=[
 ['3D missions',[['solar','NASA Eyes · Solar System'],['exo','Exoplanets'],['rover','Curiosity'],['landing','Mars landing'],['earthapp','Earth'],['asteroid','Asteroids'],['spark','ISRO SPARK']]],
 ['Telescopes and sky maps',[['esa','ESASky'],['wwt','WorldWide Telescope'],['desi','DESI 3D map'],['view','ViewSpace'],['map','Map of the Universe'],['stars100','100,000 Stars'],['galaxyzoo','Galaxy Zoo']]],
 ['Motion and flight tours',[['https://science.nasa.gov/svs/chandra-tour-of-the-crab-nebula/','Crab Nebula'],['https://science.nasa.gov/svs/fermi-gamma-ray-pulsar-catalog-worldwide-telescope-interactive/','Fermi pulsar sky'],['fly','Pillars of Creation'],['galvid','Galaxy formation'],['merger','Galactic collision'],['astrovideo','ISS in 360°'],['bhvideo','Black hole orbit'],['galaxybuilder','Galaxy builder']]],
 ['Photographs and models',[['webbg','Webb images'],['evag','Spacewalkers'],['models','NASA 3D resources'],['isrogallery','ISRO lunar gallery'],['eht','Event Horizon Telescope']]],
 ['Cosmology',[['big','The early universe'],['matter','Dark matter'],['dark','Dark energy'],['https://science.nasa.gov/mission/webb/faqs-full/','Webb and cosmic history'],['multi','Cosmology and its limits'],['bubble','Multiverse hypotheses']]]
 ]
 root.innerHTML='<div class="scPaper"><div class="kicker">Reading room · December 2026</div><h1>Discover deep space</h1><p>Follow a mission into the data, compare a simulation with observations or explore the sky in a different wavelength.</p><div class="scRec">'+mini('jades')+mini('arp142')+mini('polix')+'</div><h2>Missions and discoveries</h2><p>Selected reports through December 2026. Follow the source links for subsequent developments.</p><div class="scReports"><article><small>NASA · 22 December 2026</small><h3>Seeing past starlight</h3><p>Roman’s coronagraph suppressed starlight by more than a factor of ten million in a technology demonstration. Blocking a bright star makes faint nearby objects easier to distinguish.</p>'+out('https://science.nasa.gov/blogs/roman/2026/12/22/nasas-roman-coronagraph-achieves-key-goal/','Roman mission')+'</article><article><small>NASA · Pulsar timing</small><h3>Finding a position from X-rays</h3><p>The SEXTANT experiment showed that a spacecraft can use the pulses of distant neutron stars as navigation references. Try adjusting the viewing angle in the pulsar scene to see why a stable signal matters.</p>'+out('https://www.nasa.gov/missions/tech-demonstration/nasa-navigation-tech-shows-timing-really-is-everything/','NASA demonstration')+'</article>'+
 agenda.map(([key,doi])=>{let o=obs.find(x=>x.key===key);return '<article><small>'+o.credit+'</small><h3>'+o.name+'</h3><p>'+o.caption+'</p>'+out(o.url,'ISRO')+(doi?out('https://doi.org/'+doi,'Research paper'):'')+(o.file?go('observations/'+key,'See figure'):'')+'</article>'}).join('')+'</div><h2>Interactive atlas and films</h2><p>These resources open on their original sites. Multiverse proposals remain speculative. The telescope images here show objects in our observable universe.</p>'+collection.map(([title,links])=>'<h3>'+title+'</h3><div class="scLinks">'+links.map(a=>out(...a)).join('')+'</div>').join('')+'</div>'
}
