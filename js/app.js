import {frontPage} from './studio.js?v=17'
import {setup,modeItems,qualityMenu} from './core.js?v=16'
import {monitor} from './project.js'
import {calibration} from './orbits.js'
import {scienceRoom,labItems} from './science.js?v=17'
import {icon} from './icons.js'
import {craftIds,groups,worldIds,satellites,vehicles,flights,destinations as routes} from './catalog.js'
let replayAttempt=0
import {black,bootLab,lesson,compareWorlds} from './lab.js?v=16'
import {renderer,preview,solarDistance,texture} from './render.js?v=16'
import {bodies,articles} from './data.js'
import {urls,photos} from './links.js'
const $=s=>document.getElementById(s)
const state={globeWide:false,light:.79,group:false,follow:-1,syncSpin:false,perspective:false,date:Date.parse('2027-05-17T12:00:00Z'),playing:true,rate:3600,index:-1,zoom:1,flags:{orbits:true,labels:true,stars:true,asteroids:true,moon:true,aurora:true,clouds:true,lights:true},reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,auto:true}
let revision=0,anchorData=null,orbitAuto=false,metric=false
window.fastDisplay=true
state.auto=!state.reduced
if(state.reduced)state.playing=false
const view=renderer(state,i=>show(i))
const lab=bootLab(state,view,close,show,replay)
const panel=$('panel'),info=$('info'),back=$('veil')
let replayKey=''
let menu='',lastButton=null,tab=0,tour=-1,topview=false,live=false,timer,token=0,clockLast='',prev=performance.now(),prevRate=3600
let rates=[1,60,3600,21600,86400,604800,2592000,31557600]
let rateNames=['1 sec/sec','1 min/sec','1 hr/sec','6 hr/sec','1 day/sec','1 wk/sec','30 d/sec','1 yr/sec']
const start=Date.UTC(1800,0,1),end=Date.UTC(2050,11,31,23,59,59)
let zone='UTC'
try{zone=['IST','Local'].includes(localStorage.getItem('orreryZone'))?localStorage.getItem('orreryZone'):'UTC'}catch{}
const zoned=ms=>new Date(ms+(zone==='IST'?330:zone==='Local'?-new Date(ms).getTimezoneOffset():0)*60000)
const dateFormat=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
const tourStops=[0,1,2,3,9,4,5,6,7,8]
function notify(text){$('toast').textContent=text;$('toast').classList.add('on');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('on'),2900)}
function link(k,label){return '<a target="_blank" rel="noopener noreferrer" href="'+(urls[k]||k)+'">'+label+'</a>'}
const file=k=>'assets/photos/'+k+(k==='m51'?'.png':'.jpg')
function closeBtn(){return '<button class="icon" aria-label="Close" data-act="close">'+icon('close')+'</button>'}
function head(title){return '<div class="head"><h2>'+title+'</h2>'+closeBtn()+'</div>'}
function close(restore=true){
 if(!menu)return
 panel.hidden=back.hidden=true;menu='';panel.innerHTML=''
 document.querySelectorAll('button[aria-expanded=true]:not(#rail,#toggleObserve)').forEach(b=>b.setAttribute('aria-expanded','false'))
 if(restore&&lastButton?.isConnected)lastButton.focus({preventScroll:true})
}
function open(kind,html,clazz='',btn=kind){
 if(!menu)lastButton=document.activeElement
 menu=kind;panel.className='glass '+clazz;panel.innerHTML=html;panel.hidden=back.hidden=false
 panel.setAttribute('aria-label',panel.querySelector('h2')?.textContent||'Orrery menu')
 panel.scrollTop=0;if(btn!=='toggleObserve')$(btn)?.setAttribute('aria-expanded','true')
 ;(panel.querySelector('input[type=search]')||panel.querySelector('button'))?.focus({preventScroll:true})
}
back.onclick=()=>close()
function thumbnail(i){
 if(worldIds.includes(i)){texture(i);return '<img class="object" data-thumb="'+i+'" src="'+preview(i)+'" alt="">'}
 let src=i===13?file('m51'):i===14?'assets/horizon.svg':'assets/fleet/'+bodies[i][7]+'.png'
 return '<img class="object" src="'+src+'" alt="">'
}
function obj(i){let b=bodies[i]
 return '<button class="item" data-object="'+i+'">'+thumbnail(i)+'<span><strong>'+b[0]+'</strong><small>'+b[1]+'</small></span>'+icon('right')+'</button>'
}
function story(i){
 let [k,name,cat]=articles[i]
 return '<button class="item" data-article="'+i+'"><img src="'+file(k)+'" alt=""><span><strong>'+name+'</strong><small>'+cat+'</small></span>'+icon('right')+'</button>'
}
const normalize=q=>q.toLowerCase().replace(/[^a-z0-9]/g,'')
function search(){
 open('search',head('Search objects')+'<input id="query" type="search" placeholder="Planets, spacecraft, galaxies…" autocomplete="off" aria-label="Search the atlas"><div id="results"></div>','center')
 function results(){
  let q=normalize($('query').value).replace('spaceships','spacecraft').replace('spaceship','spacecraft').replace('galaxies','galaxy').replace('planets','planet')
  let hits=bodies.map((b,i)=>[i,b[0]+' '+b[1]+(i===14?' time dilation blackhole horizon relativity gravity':i===13?' galaxies':i>=27?' spacecraft '+(b[7]==='emu'||b[7]==='crewSuit'?'spacesuit astronaut suit':''):i===11?' ISS international space station spacecraft spaceship':i===10?' spacecraft satellite':i===0?' solar sun star':'')]).filter(b=>normalize(b[1]).includes(q)).map(b=>obj(b[0]))
  if(q&&['comet','halley','asteroid','bennu','trajectory','trajectories','flight','replay'].some(n=>n.includes(q)))hits.unshift('<button class="item" data-replay="'+(q.includes('benn')||q.startsWith('ast')?'bennu':q.startsWith('hal')||q.includes('com')?'halley':'voyager')+'">'+icon('route')+'Trajectory replays</button>')
  let obs=articles.map((b,i)=>[i,[b[1],b[2],b[3],b[4]].join(' ').toLowerCase()]).filter(b=>normalize(b[1]).includes(q)).map(b=>story(b[0]))
  let labs=modeItems(q)+labItems(q)
  $('results').innerHTML=(q?labs:'')+hits.join('')+obs.join('')+(!q?labs:'')||'<p>No matching objects. Try “Saturn”, “Moon” or “black hole”.</p>'
  panel.scrollTop=0
 }
 $('query').oninput=results
 $('query').onkeydown=e=>{if(e.key==='Enter')$('results').querySelector('button')?.click();if(e.key==='ArrowDown')$('results').querySelector('button')?.focus()}
 results()
}
function destinations(){
 open('systemTitle',head('Destinations')+'<button class="item" data-act="brand"><img class="object" src="'+preview(0)+'" alt=""><span><strong>Solar System</strong><small>Interactive orbit map</small></span>'+icon('right')+'</button>'+obj(14)+obj(13)+labItems()+'<button class="item short" data-act="compare">Compare worlds</button><button class="item short" data-act="nasa">NASA Eyes</button><h3>Explore the atlas</h3>'+['Sun, planets and Moon','Spaceflight','Deep space','Image gallery'].map((label,j)=>'<button class="item short" data-tab="'+j+'">'+label+icon('right')+'</button>').join(''),'browse')
}
function listing(n=0){
 tab=n
 let html=head('Explore')+'<div class="quick"><button class="soft" data-sc="milky-way">Milky Way</button><button class="soft" data-sc="universe">Universe map</button><button class="soft" data-sc="expedition">Expedition</button><button class="soft" data-sc="originals">Original sites</button></div>'+'<div class="tabs">'+['Solar system','Spaceflight','Deep space','Gallery'].map((k,i)=>'<button data-tab="'+i+'" class="'+(i===n?'active':'')+'">'+k+'</button>').join('')+'</div>'
 if(n===0)html+='<div class="quick phoneLinks"><button class="soft" data-act="tour">Guided tour</button><button class="soft" data-act="blackhole">Black hole</button><button class="soft" data-sc="pulsar">Pulsar</button><button class="soft" data-sc="galaxy-collision">Galaxy collision</button><button class="soft" data-act="flights">Trajectories</button><button class="soft" data-act="help">Help</button></div>'
 html+='<div class="quick">'+(n===2?'<button class="soft" data-sc="pulsar">'+icon('spin')+'Pulsar</button><button class="soft" data-sc="galaxy-collision">'+icon('orbit')+'Collision</button>':'<button class="soft" data-sc="observations">'+icon('image')+'Images</button><button class="soft" data-sc="discover">'+icon('compass')+'Discover</button>')+'<button class="soft" data-sc="research">'+icon('book')+'Research</button></div>'
 if(!n)html+='<div class="quick"><button class="soft" data-act="compare">'+icon('compare')+'Compare</button><button class="soft" data-act="nasa">'+icon('orbit')+'NASA Eyes</button></div>'+bodies.slice(0,10).map((_,i)=>obj(i)).join('')+'<h3>Dwarf planets</h3>'+obj(15)+obj(22)+'<h3>More moons</h3>'+worldIds.filter(i=>i>9&&satellites[i]).map(obj).join('')
 if(n===1)html+='<div class="quick"><button class="soft" data-act="flights">'+icon('route')+'Trajectories</button><button class="soft" data-act="nasa">NASA Eyes</button></div><div class="modelGrid">'+[...craftIds.slice(3).reverse(),10,11,12].map(i=>'<button data-object="'+i+'">'+thumbnail(i)+'<span>'+bodies[i][0]+'</span></button>').join('')+'</div>'+'<h3>Mission photography</h3>'+[7,8,9,10,11].map(story).join('')+'<h3>More missions</h3><div class="refList">'+link('spark','ISRO SPARK')+link('chand','Chandrayaan-3')+link('rover','Curiosity')+'</div>'
 if(n===2)html+=labItems('', ['universe','expedition','originals'])+obj(14)+obj(13)+'<h3>Telescope observations</h3>'+articles.slice(0,6).map((_,i)=>story(i)).join('')+'<h3>Explore beyond the Sun</h3><div class="refList">'+link('exo','NASA Exoplanets')+link('esa','ESASky')+link('stars100','100,000 Stars')+link('map','Map of the universe')+'</div>'
 if(n===3)html+='<div class="grid">'+articles.map(([k,name,cat],i)=>'<button class="tile" data-article="'+i+'"><img loading="lazy" src="'+file(k)+'" alt=""><b>'+name+'</b><small>'+cat+'</small></button>').join('')+'</div>'
 open('explore',html+'<h3>Experiments</h3>'+modeItems(),'browse')
}
function article(i){
 const [k,title,cat,l1,l2,links]=articles[i],p=photos.find(p=>p[0]===k)
 let photo='<a href="'+file(k)+'" target="_blank" rel="noopener"><img class="article" src="'+file(k)+'" alt="'+p[2]+'"></a>'
 open('article',head(title)+photo+'<span class="caption">'+cat+' · '+p[3]+(['sgr','pillars','deepsky'].includes(k)?' · '+link('ccb','CC BY 4.0'):k==='planck'?' · '+link('ccsa','CC BY-SA 3.0 IGO'):'')+'</span><p>'+l1+'</p><p>'+l2+'</p><div class="refList">'+link(k,'Original source')+links.map(([l,r])=>link(r,l)).join('')+'</div><div class="footer"><button class="soft" data-tab="'+tab+'">Explore</button>'+(i<2?'<button class="cta" data-object="'+(13+i)+'">View in 3D</button>':'')+'<div class="row"><button class="icon" data-article="'+((i+articles.length-1)%articles.length)+'" aria-label="Previous image">'+icon('prev')+'</button><button class="icon" data-article="'+((i+1)%articles.length)+'" aria-label="Next image">'+icon('right')+'</button></div></div>','center wide')
}
async function replay(k='voyager'){
 close(false)
 let anchor=location.hash.startsWith('#/flight/')?'#/home':location.hash||'#/home'
 const current=++replayAttempt
 replayKey=k
 let startReplay
 try{({startReplay}=await import('./replay.js?v=16'))}catch{if(current===replayAttempt){replayKey='';notify('Trajectory data could not load. Please retry.')}return}
 if(current!==replayAttempt)return
 startReplay(k,show,()=>{replayKey='';history.replaceState(null,'',anchor)})
}
function missions(){
 open('missions',head('NASA Eyes')+'<p>Choose a live NASA interactive or a historical view. These experiences need internet access and WebGL.</p>'+flights.map(([n,t],j)=>'<button class="item" data-flight="'+j+'">'+icon('orbit')+'<span><strong>'+n+'</strong><small>'+t+'</small></span></button>').join(''),'browse')
}
function rotation(v){
 orbitAuto=v;view.spinView(v);$('rotateMap').setAttribute('aria-pressed',String(v))
}
function spacing(v){
 metric=v;view.distances(v);$('scale').querySelector('span').textContent=v?'Linear distance · enlarged bodies':'Illustrative scale'
}
function syncSpeed(){
 window.dispatchEvent(new Event('resize'))
 for(const a of document.querySelectorAll('[data-act="fastDisplay"]'))a.setAttribute('aria-checked',window.fastDisplay)
 for(const a of document.querySelectorAll('[data-act="quality"]'))a.setAttribute('aria-checked',!!window.maxDetail)
}
async function adjust(choice=1){
 const request=++revision
 try{
  const {strengths}=await import('./blend.js')
  if(!anchorData&&choice)anchorData=(await import('./residuals.js')).anchors
  if(request!==revision)return
  state.refined=choice
  calibration(choice?anchorData:null,choice===2?strengths:null)
  if($('orbitMethod'))$('orbitMethod').value=choice
  notify(['Using uncorrected JPL elements','Full correction on for supported dates','Planet-specific correction on for supported dates'][choice])
 }catch{
  notify('Correction data unavailable. Your previous setting is unchanged.')
  if($('orbitMethod'))$('orbitMethod').value=state.refined||0
 }
}
function camera(){
 open('camera',head('Camera and scale')+'<div class="quick"><button class="soft" data-util="photo">Capture postcard</button><button class="soft" data-mode="art">Orbit Art</button></div>'+'<p>Drag in any direction to pass over either pole. Scroll or pinch to zoom. Hold Shift while dragging to pan.</p><div class="quick">'+[['North',90],['South',-90],['Edge-on',0],['Oblique',28]].map(([k,a])=>'<button class="soft" data-vantage="'+a+'">'+k+'</button>').join('')+'</div><button class="toggle" data-act="rolling" role="switch" aria-checked="'+orbitAuto+'">360° auto-orbit<span></span></button><button class="toggle" data-act="spacing" role="switch" aria-checked="'+metric+'">Linear orbit distances<span></span></button><p class="hint">Linear spacing uses the same distance scale for every planetary orbit. The inner planets cluster near the Sun. Zoom in to separate them. Planet markers stay enlarged.</p><button class="item short" data-act="saveMap">'+icon('image')+'Save map as PNG</button><button class="item short" data-act="shareMap">'+icon('route')+'Copy view link</button><button class="item short" data-act="resetCam">Reset camera</button>','center')
}
function rendering(){
 open('meter',head('Rendering')+resolution()+'<p>The browser schedules frames with the display. At 144 Hz each frame has about 6.94 ms. The counter shows measured animation callbacks. Background tabs, battery saving, graphics hardware and embedded sites can change actual playback.</p><button class="item short" data-sc="research">View project experiments</button>','center')
}
async function shareMap(){
 let v=view.pose(),parts=[v.yaw,v.elev,v.x,v.y,v.z].map(n=>n.toFixed(5))
 let url=location.href.split('#')[0]+'#/view/'+[...parts,Number(metric),Math.round(state.date),Number(state.refined||false)].join(',')
 try{await navigator.clipboard.writeText(url);notify('Camera and date link copied');close()}catch{open('link',head('Share this view')+'<input readonly id="query" aria-label="Camera link" value="'+url+'">','center');$('query').select()}
}
function resolution(){
 return qualityMenu()+'<button class="toggle" role="switch" aria-checked="'+!!window.fastDisplay+'" data-act="fastDisplay">High refresh · 144 Hz target<span></span></button><button class="toggle" role="switch" aria-checked="'+!!window.maxDetail+'" data-act="quality">Maximum detail<span></span></button><p class="hint">Sharper models and higher resolution. Frame rate depends on your device.</p>'
}
function viewOptions(){
 const i=state.index
 let html=head('View options')+resolution()
 if(i===3){
  for(const [key,name] of [['lights','NASA night lights · 2016'],['clouds','Drifting clouds · illustration']])html+='<button class="toggle" role="switch" data-flag="'+key+'" aria-checked="'+state.flags[key]+'">'+name+'<span></span></button>'
  html+='<p class="hint">Clouds are procedural and turn off in Battery Saver. Both effects require WebGL. '+link('https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/','NASA Black Marble')+'</p>'
 }
 if(worldIds.includes(i)||craftIds.includes(i))html+='<label class="slider">Lighting<input id="illum" type="range" min="0" max="100" value="'+Math.round(100*state.light)+'"></label>'
 if(worldIds.includes(i)){
  html+='<button class="toggle" role="switch" aria-checked="'+state.syncSpin+'" id="rateSpin">Spin with simulation time<span></span></button><p class="hint">Drag in any direction to turn the globe. Use 360° for automatic rotation or sync the spin to each world’s approximate day length. The starting longitude is illustrative.</p><button class="item short" data-act="compare">Compare worlds</button>'
 }
 if(i<9&&i>0)html+='<button class="item short" data-follow="'+i+'">Follow '+bodies[i][0]+' in orbit</button>'
 html+='<button class="item short" data-act="restoreView">Reset view</button>'
 open('settings',html,'center')
 if($('illum'))$('illum').oninput=e=>{state.light=+e.target.value/100}
 if($('rateSpin'))$('rateSpin').onclick=e=>{state.syncSpin=!state.syncSpin;e.currentTarget.setAttribute('aria-checked',state.syncSpin);if(state.syncSpin){state.auto=false;syncSpinButton()}}
}
function layers(){
 let html=head('Map layers')+'<button class="item short" data-util="observe">Observe · gravity, distances and Clipper</button>'+resolution()+'<label class="orbitMethod">JPL residual correction<select id="orbitMethod"><option value="0">Off</option><option value="1">Full</option><option value="2">Planet-specific</option></select></label><p class="hint">Experimental · January 2000 to 1 December 2049. Planet-specific mode leaves Mercury unchanged and applies 97.54% of the correction to Venus. Other dates use the base model.</p>'
 for(let [key,name] of Object.entries({labels:'Object labels',orbits:'Orbit paths',asteroids:'Asteroid belt',stars:'Star field',moon:'Moon and Galilean moons',aurora:'Earth polar glow · illustration'}))html+='<button class="toggle" role="switch" data-flag="'+key+'" aria-checked="'+state.flags[key]+'">'+name+'<span></span></button>'
 html+='<button class="toggle" role="switch" aria-checked="'+state.perspective+'" id="depth">Perspective camera<span></span></button><button class="item short" data-act="missions">Mission replays</button><div class="footer"><button class="link" data-act="restore">Restore defaults</button><button data-act="scale" class="soft">Map scale</button></div>'
 open('layers',html)
 $('orbitMethod').value=state.refined||0
 $('orbitMethod').onchange=e=>adjust(Number(e.target.value))
 $('depth').onclick=e=>{state.perspective=!state.perspective;e.currentTarget.setAttribute('aria-checked',state.perspective)}
}
function scale(){
 open('scale',head('Scale and accuracy')+'<p>Planets are enlarged and distances compressed so you can see the entire system at once. Orbit shapes and directions use approximate JPL elements for 1800–2050. Earth represents the Earth–Moon barycenter.</p><p>Distances on the object cards use astronomical units (AU). One AU is about 149.6 million kilometres. Moon orbits use approximate periods with illustrative starting angles, shapes and spacing. The asteroid belt, spin phase, lighting and star field are illustrative. Select Trajectories for JPL Horizons replays. These interpolate sampled positions and velocities, using a uniform distance scale with enlarged markers. Close encounters and sharp course changes can be less accurate between samples. NASA Eyes provides a separate interactive mission catalogue.</p><h3>Time travel</h3><p>The opening view starts on 17 May 2027 to separate the planets. Select Now for the current UTC time. You can set a different date or change the speed at any time. The clock controls the orbital map. The rotation button turns the models independently.</p><div class="refList">'+link('https://ssd.jpl.nasa.gov/planets/approx_pos.html','JPL orbital elements')+link('https://nssdc.gsfc.nasa.gov/planetary/factsheet/','Planetary fact sheet')+'</div>','center')
}
function help(){
 open('help',head('Using Orrery')+'<p>Drag the sky to change the viewing angle. Scroll or pinch to zoom. Select a planet or its label to fly closer. In a close-up, drag to turn the object.</p><div class="stats">'+[['Search','/'],['Pause or resume','Space'],['Rotate','Arrow keys'],['Zoom','+  −'],['Pan map','Shift + drag'],['Overhead view','V'],['Reset camera','R'],['Return or close','Esc']].map(([k,v])=>'<div class="stat"><span>'+k+'</span><kbd>'+v+'</kbd></div>').join('')+'</div><p>Use the double triangles to reverse or accelerate time. Repeated presses increase the speed. Select the calendar for a specific date. Use Follow on a planet to center its orbit view. Under View options, turn on Spin with simulation time to see how long its day lasts. Choose Trajectories to replay flights and small-body paths.</p><div class="row" style="gap:12px"><button class="soft" data-act="scale">Scale and accuracy</button><button class="soft" data-act="sources">Sources</button></div>','center')
}
function sources(){
 open('sources',head('Sources and credits')+'<p>Orrery is an independent educational project by Sairaj Bhandalkar. Models and scientific observations are credited to their creators. This project is not affiliated with NASA.</p><h3>Data and 3D models</h3><p>Planetary positions use NASA/JPL’s approximate elements. The star field uses the 2020 deep star map by NASA’s Scientific Visualization Studio, with an illustrative foreground. Surface textures were reprojected from NASA models.</p><div class="refList">'+link('https://ssd.jpl.nasa.gov/planets/approx_pos.html','JPL')+link('https://svs.gsfc.nasa.gov/4851/','Deep Star Maps')+link('models','NASA 3D Resources')+link('https://nssdc.gsfc.nasa.gov/planetary/factsheet/','Planetary fact sheet')+'</div><p>Models by NASA VTAD, NASA/JPL-Caltech, NASA Ames, NASA Goddard and DigitalSpace Corporation. Select a model for its source. Webb, Perseverance and two spacesuit models use simplified geometry for mobile playback. Some surfaces have areas with limited imagery. The black hole renderer and spiral galaxy are original educational visualizations.</p><div class="refList">'+link('https://ssd.jpl.nasa.gov/sats/elem/sep.html','Moon orbits')+link('https://ssd.jpl.nasa.gov/sats/phys_par/','Moon sizes')+link('https://science.nasa.gov/wp-content/uploads/2024/08/nasa-eyes-for-museums-relevant-links.pdf','NASA Eyes toolkit')+'</div><h3>Observations and missions</h3><div class="refList">'+link('webbg','Webb')+link('nasa','NASA Images')+link('eht','EHT & ESO')+link('isrogallery','ISRO')+link('nasaSocial','NASA channels')+link('esaSocial','ESA channels')+'</div><h3>Further study</h3><div class="refList">'+link('eyes','NASA Eyes')+link('gal','Galaxies')+link('spiral','Spiral arms')+link('big','The universe')+link('dark','Dark energy')+link('matter','Dark matter')+link('star','Stars')+link('orbits','Kepler’s laws')+link('dev','Spiral rendering')+'</div><p class="caption">Includes '+link('js/three-license.txt','Three.js')+', '+link('assets/roboto-license.txt','Roboto')+', '+link('assets/space-grotesk-license.txt','Space Grotesk')+' and '+link('assets/dm-mono-license.txt','DM Mono')+'.</p>','center')
}
function calendar(){
 let date=zoned(state.date).toISOString()
 open('calendar',head('Set simulation time')+'<form id="chooseTime"><label class="formrow">Display zone<select id="zoneSelect"><option>UTC</option><option>IST</option><option>Local</option></select></label><label class="formrow">Date<input name="day" type="date" value="'+date.slice(0,10)+'" min="1800-01-01" max="2050-12-31" required></label><label class="formrow">Time<input name="time" type="time" value="'+date.slice(11,16)+'" required></label><div class="footer"><button class="soft" type="button" data-act="now">Now</button><button class="cta">Set date</button></div></form>','bottom')
 $('zoneSelect').value=zone
 $('zoneSelect').onchange=e=>{
  zone=e.target.value;try{localStorage.setItem('orreryZone',zone)}catch{}
  clockLast='';tick()
  const stamp=zoned(state.date).toISOString()
  $('chooseTime').elements.day.value=stamp.slice(0,10);$('chooseTime').elements.time.value=stamp.slice(11,16)
 }
 $('chooseTime').onsubmit=e=>{e.preventDefault();let data=new FormData(e.currentTarget)
  let d=Date.parse(data.get('day')+'T'+data.get('time')+':00'+(zone==='IST'?'+05:30':zone==='UTC'?'Z':''))
  if(!isFinite(d)||d<start||d>end)return
  state.date=d;live=false;close();sync()
 }
}
function speed(){
 open('speed',head('Time speed')+rates.map((r,i)=>'<button data-rate="'+i+'" class="item short '+(r===Math.abs(state.rate)?'chosen':'')+'">'+rateNames[i]+(r===Math.abs(state.rate)?icon('check'):'')+'</button>').join('')+'<div class="footer"><button data-act="reverse" class="soft">'+(state.rate<0?'Play forward':'Play backward')+'</button></div>','bottom')
}
function setRate(r){state.rate=r;live=false;state.playing=true;sync()}
function step(dir){
 let cur=rates.indexOf(Math.abs(state.rate))
 let n=state.playing&&dir===Math.sign(state.rate)?Math.min(rates.length-1,cur+1):cur
 setRate(dir*rates[n])
}
function now(){close(false);state.date=Date.now();state.rate=1;state.playing=true;live=true;sync()}
function sync(){
 let playing=state.playing,dir=state.rate<0
 $('speed').querySelector('span').textContent=(dir?'−':'')+rateNames[rates.indexOf(Math.abs(state.rate))]
 $('play').innerHTML=icon(playing?'pause':'play')
 $('play').title=(playing?'Pause':'Play')+' (space)'
 $('play').setAttribute('aria-label',playing?'Pause':'Play')
 $('rev').classList.toggle('active',dir&&playing)
 $('now').classList.toggle('active',live)
 clockLast='';tick()
}
const clockCanvas=document.createElement('canvas')
clockCanvas.width=240;clockCanvas.height=34
clockCanvas.style.cssText='height:1.23em;width:8em;display:block'
clockCanvas.setAttribute('role','img')
$('utc').append(clockCanvas)
const clockInk=clockCanvas.getContext('2d',{desynchronized:true})
clockInk.font='24px Mono, monospace'
clockInk.fillStyle='#acbdd1'
function tick(){
 let date=zoned(state.date)
 const stamp=date.toISOString()
 if(clockLast===stamp.slice(0,19))return
 clockLast=stamp.slice(0,19)
 const day=dateFormat.format(date)
 if($('date').textContent!==day)$('date').textContent=day
 const utc=stamp.slice(11,19)+' '+(zone==='Local'?'LOC':zone)
 clockCanvas.setAttribute('aria-label',utc)
 clockInk.clearRect(0,0,240,34);clockInk.fillText(utc,0,25)
 if(state.index>0&&state.index<9&&$('distance')){
  const d=solarDistance(state.index,state.date).toFixed(3)+' AU'
  if($('distance').textContent!==d)$('distance').textContent=d
 }
}
function play(){state.playing=!state.playing;live=false;sync()}
function follow(i){
 backHome();view.reset();state.follow=i
 state.zoom=i>0?1.72:1
 $('tracking').hidden=i<1
 $('tracking').innerHTML=i>0?'Following '+bodies[i][0]+icon('close'):''
}
function syncSpinButton(){
 const spin=$('spin')
 spin.classList.toggle('active',state.auto)
 spin.setAttribute('aria-pressed',String(state.auto))
 spin.title=state.auto?'Pause 360° rotation':'Start 360° rotation'
}
function widePlanet(wide){
 state.globeWide=wide
 document.body.classList.toggle('globeWide',wide)
 $('globeHint').hidden=!wide
 const b=$('globeWide')
 b.innerHTML=icon(wide?'shrink':'expand')
 b.setAttribute('aria-pressed',String(wide))
 b.title=wide?'Show details':'Full planet view'
 b.setAttribute('aria-label',b.title)
 view.refresh()
}
function moonSystem(i){
 widePlanet(false)
 if(state.group){show(i);return}
 state.group=true;document.body.classList.add('moonSystem');state.zoom=1;view.angle(0)
 let ids=groups[i]
 $('moonLabels').innerHTML=ids.map(j=>{texture(j);return '<button class="tag" data-object="'+j+'">'+bodies[j][0]+'</button>'}).join('')
 info.innerHTML='<div class="head"><span class="kicker">Moon orbits</span>'+closeBtn()+'</div><h1>'+bodies[i][0]+'</h1><p>Watch these moons orbit with the simulation clock. Distances and initial positions are illustrative.</p>'+ids.map(j=>'<button class="item" data-object="'+j+'">'+thumbnail(j)+'<span><strong>'+bodies[j][0]+'</strong><small>'+Math.abs(satellites[j][1]).toFixed(2)+' days · '+satellites[j][2].toLocaleString('en-US')+' km</small></span></button>').join('')+'<div class="footer"><button class="soft" data-object="'+i+'">Close-up</button><button class="soft" data-act="faster">6 hr/sec</button></div>'
 info.scrollTop=0
}
function backHome(){
 widePlanet(false)
 lab.clear();state.follow=-1;$('tracking').hidden=true
 close(false);token++;tour=-1;state.showCraft?.dispose?.();state.showCraft=null;$('craft').replaceChildren()
 view.focus(-1);info.replaceChildren();info.hidden=$('focusnav').hidden=true;document.body.classList.remove('focus')
 $('systemTitle').querySelector('span').textContent='Solar System'
 $('overhead').hidden=false
 history.replaceState(null,'',location.pathname+location.search+'#/home')
}
function reset(){rotation(false);if(state.follow>0){state.follow=-1;$('tracking').hidden=true}topview=false;$('overhead').classList.remove('active');view.reset()}
function home(){backHome();reset()}
function toggleView(){
 if(state.index>=0)return
 topview=!topview;view.reset(topview);$('overhead').classList.toggle('active',topview)
}
function show(i,guide=false){
 widePlanet(false)
 $('globeWide').hidden=!worldIds.includes(i)
 modes2.visit(i)
 if(replayKey&&$('replay').hidden){replayAttempt++;replayKey=''}
 rotation(false)
 close(false);let req=++token
 lab.clear();state.follow=-1;$('tracking').hidden=true
 if(worldIds.includes(i))texture(i,true)
 if(!guide)tour=-1
 state.showCraft?.dispose?.();state.showCraft=null;$('craft').replaceChildren()
 view.focus(i)
 document.body.classList.add('focus')
 $('focusnav').hidden=info.hidden=false;$('overhead').hidden=true
 syncSpinButton()
 let [name,type,diam,rot,period,desc,im,key]=bodies[i]
 $('systemTitle').querySelector('span').textContent=name
 const stat=(k,v,id='')=>'<div class="stat"><span>'+k+'</span><b id="'+id+'">'+v+'</b></div>'
 const facts=i>=15&&i<=26?stat('Mean diameter',diam)+stat('Rotation period',rot)+stat(satellites[i]?'Orbit around '+bodies[satellites[i][0]][0]:'Orbit around Sun',period)+(satellites[i]?stat('Mean orbital radius',satellites[i][2].toLocaleString('en-US')+' km'):''):i===13?stat('Central bulge',diam)+stat('Spiral arms',rot)+stat('Invisible halo',period):i<10?stat(i>0&&i<9?'Equatorial diameter':'Diameter',diam)+stat('Rotation period',rot)+stat(i===0?'Galactic orbit':i===9?'Orbit around Earth':'Orbital period',period)+(i>0&&i<9?stat('Distance from Sun',solarDistance(i,state.date).toFixed(3)+' AU','distance'):''):stat(i===12?'Model by':'Program',diam)+stat(i===12?'System':i>=27?(key==='emu'?'Use':key==='crewSuit'||key==='apollo'?'Era':'Launch'):'Mission',rot)+stat(i===12?'Use':'Destination',period)
 const sciencePage=({13:'galaxy-collision',14:'pulsar',12:'observations/eva',11:'observations/shukla',27:'observations/voyager',29:'observations/hubble',30:'observations/webb',31:'observations/perseverance',35:'observations/suits',36:'observations/shuttle'})[i]
 const pic=sciencePage?'<button class="link" data-sc="'+sciencePage+'">'+icon(i===13||i===14?'orbit':'image')+(i===13?'Collision':i===14?'Pulsar':'Photo')+'</button>':im?'<button class="link" data-article="'+articles.findIndex(a=>a[0]===im)+'">'+icon('image')+'View image</button>':''
 const controls=tour<0?'<div class="row"><button class="icon" data-nav="-1" aria-label="Previous object">'+icon('prev')+'</button><button class="icon" data-nav="1" aria-label="Next object">'+icon('right')+'</button></div>':'<div class="row">'+(tour?'<button class="icon" data-nav="-1" aria-label="Previous stop">'+icon('prev')+'</button>':'')+'<button class="cta" data-nav="1">'+(tour===9?'Finish':'Next')+'</button></div>'
 info.innerHTML='<div class="head"><span class="kicker">'+(guide?'Tour '+(tour+1)+' / 10 · ':'')+type+'</span>'+closeBtn()+'</div><h1>'+name+'</h1><p>'+desc+'</p>'+(guide?'<div class="footer">'+link(key,'Model source')+controls+'</div>':'')+'<div class="stats">'+facts+'</div><div class="footer">'+pic+(!guide?link(key,'Source')+controls:'<button class="link" data-act="exit">End tour</button>')+'</div>'
 const extras=[]
 if(!guide&&i!==14){
  if(i===3||i===4)extras.push('<button class="soft" data-mode="mail">Send a signal to Mars</button>')
  if(groups[i])extras.push('<button class="soft" data-act="moons">Moon orbits</button>')
  if(satellites[i])extras.push('<button class="soft" data-object="'+satellites[i][0]+'">'+bodies[satellites[i][0]][0]+'</button>')
  if(worldIds.includes(i))extras.push('<button class="soft" data-act="compare">'+icon('compare')+'Compare</button>')
  if(i>0&&i<9)extras.push('<button class="soft" data-follow="'+i+'">Follow</button>')
  if(['voyager','juno','w3d','parker','perseverance','ingenuity','webb','ceres','pluto'].includes(key))extras.push('<button class="soft" data-replay="'+(key==='ingenuity'?'perseverance':key)+'">'+icon('route')+'Replay path</button>')
  if(craftIds.includes(i))extras.push('<button class="soft" data-act="fleet">All models</button><button class="soft" data-act="missions">Missions</button>')
  if(i===13)extras.push('<button class="soft" data-sc="milky-way/view">Milky Way 360°</button><button class="soft" data-object="14">Explore black hole</button>')
  if(extras.length)info.querySelector('.stats').insertAdjacentHTML('beforebegin','<div class="quick">'+extras.join('')+'</div>')
  if(i>=27)info.insertAdjacentHTML('beforeend','<div class="byline">Model · '+vehicles[i-27].credit+(['webb','perseverance','crewSuit','emu'].includes(key)?' · Simplified mesh':'')+'</div>')
 }
 info.scrollTop=0
 history.replaceState(null,'',location.pathname+location.search+'#/'+name.toLowerCase().replaceAll(' ','-'))
 if(i===14)lab.horizon()
 if(i===13||i===14||craftIds.includes(i)){
  $('craft').innerHTML='<span class="caption">Loading 3D model…</span>';
  (i===14?import('./horizon.js?v=16'):i===13?import('./galaxy.js?v=17'):import('./craft.js?v=16')).then(mod=>mod.model(i===14?black:key,state)).then(render=>{if(req===token)state.showCraft=render}).catch(()=>{
   if(req!==token)return
   $('craft').innerHTML='<img src="'+(im?file(im):'assets/fleet/'+key+'.png')+'" alt="Object preview">'
   notify('3D view unavailable. Showing a preview.')
  })
 }
}
function nav(d){
 if(tour>=0){tour+=d;if(tour>9||tour<0)home();else show(tourStops[tour],true)}
 else show((state.index+d+bodies.length)%bodies.length)
}
const room=scienceRoom(close,show,home)
const actions={globeWide:()=>widePlanet(!state.globeWide),adjust,shareMap,meter:rendering,saveMap:()=>{view.capture();close()},camera,resetCam:()=>{spacing(false);reset();close()},rotateMap:()=>rotation(!orbitAuto),rolling:()=>{rotation(!orbitAuto);close()},spacing:()=>{spacing(!metric);close()},toGalaxy:()=>room.visit('milky-way'),mapUniverse:()=>room.visit('universe'),voyage:()=>room.visit('expedition'),fastDisplay:()=>{window.fastDisplay=!window.fastDisplay;window.maxDetail=false;syncSpeed()},quality:()=>{window.maxDetail=!window.maxDetail;window.fastDisplay=false;syncSpeed()},pulsar:()=>room.visit('pulsar'),collision:()=>room.visit('galaxy-collision'),researchBtn:()=>room.visit('research'),search,flights:()=>replay(),blackhole:()=>show(14),fleet:()=>listing(1),nasa:()=>lab.nasa(),missions,compare:()=>compareWorlds(state,state.index,open,head),settings:viewOptions,restoreView:()=>{state.light=.79;reset();close()},tracking:()=>follow(-1),faster:()=>setRate(21600),moons:()=>moonSystem(state.index),toggleMarks:()=>$('annotate').click(),explore:()=>listing(),systemTitle:destinations,back:backHome,brand:home,layers,calendar,speed,scale,help,sources,play,now,reset,overhead:toggleView,rev:()=>step(-1),fwd:()=>step(1),reverse:()=>{setRate(-state.rate);close()},zoomin:()=>view.scaleBy(1.27),zoomout:()=>view.scaleBy(.79),spin:()=>{state.syncSpin=false;state.auto=!state.auto;syncSpinButton()},tour:()=>{tour=0;show(tourStops[0],true)},exit:home,close:()=>menu?close():backHome(),restore:()=>{window.fastDisplay=true;window.maxDetail=false;revision++;calibration(null);state.refined=0;spacing(false);window.dispatchEvent(new Event('resize'));state.perspective=false;Object.keys(state.flags).forEach(k=>state.flags[k]=true);layers()},screen:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Fullscreen is unavailable in this browser.')}}}
Object.entries(actions).forEach(([k,f])=>{if($(k)&&k!=='close')$(k).onclick=f})
document.addEventListener('fullscreenchange',()=>{$('screen').innerHTML=icon(document.fullscreenElement?'shrink':'expand')})
function delegate(e){
 let btn=e.target.closest('button');if(!btn)return
 let d=btn.dataset
 if(d.sc)room.visit(d.sc)
 if(d.vantage!==undefined){rotation(false);view.vantage(Number(d.vantage)*Math.PI/180);close()}
 if(d.act)actions[d.act]?.()
 if(d.object!==undefined)show(+d.object)
 if(d.nav)nav(+d.nav)
 if(d.tab!==undefined)listing(+d.tab)
 if(d.article!==undefined)article(+d.article)
 if(d.replay)replay(d.replay)
 if(d.page!==undefined)lesson(+d.page)
 if(d.follow)follow(+d.follow)
 if(d.flight!==undefined)lab.nasa(+d.flight)
 if(d.flag){state.flags[d.flag]=!state.flags[d.flag];btn.setAttribute('aria-checked',state.flags[d.flag])}
 if(d.rate!==undefined){setRate(rates[+d.rate]*Math.sign(state.rate));close()}
}
info.onclick=panel.onclick=$('moonLabels').onclick=delegate
document.addEventListener('keydown',e=>{
 if($('showcase').open)return
 if(e.ctrlKey||e.metaKey||e.altKey||e.key===' '&&e.target.matches('button'))return
 if(!$('science').hidden){room.keys(e);return}
 if(replayKey){if(e.key==='Escape'){if($('replay').hidden){replayAttempt++;replayKey=''}else $('leaveReplay').click()}else if(e.key===' '&&e.target.tagName!=='SELECT'){e.preventDefault();$('runPath').click()}return}
 if(!$('observatory').hidden){if(e.key==='Escape')lab.quit();return}
 if(e.key==='Escape'){if(!menu&&state.globeWide)widePlanet(false);else if(!menu&&black.cinema)$('cinema').click();else actions.close();return}
 if(e.target.matches('input[type=range],select'))return
 if(!menu&&state.index===14&&e.key===' '){e.preventDefault();$('running').click();return}
 if(menu){
  if(e.key==='Tab'){
   let f=[...panel.querySelectorAll('a,button,input,select')];if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus()}
  }
  return
 }
 const keys={'/':search,' ':play,r:reset,v:toggleView,'+':actions.zoomin,'=':actions.zoomin,'-':actions.zoomout,ArrowLeft:()=>view.turn(-.1,0),ArrowRight:()=>view.turn(.1,0),ArrowUp:()=>view.turn(0,.08),ArrowDown:()=>view.turn(0,-.08)}
 if(keys[e.key]){e.preventDefault();keys[e.key]()}
})
const meter=$('meter').querySelector('canvas'),pen=meter.getContext('2d',{desynchronized:true})
let frames=0,baseline=performance.now(),lastClock=0
function updateMeter(t){
 frames++
 if(t-baseline<950)return
 const fps=Math.round(frames*1000/(t-baseline))
 frames=0;baseline=t
 pen.clearRect(0,0,234,56);pen.fillStyle='#8be6dc';pen.beginPath();pen.arc(16,28,5,0,7);pen.fill()
 pen.fillStyle='#ccdae5';pen.font='25px Roboto,Arial';pen.fillText(fps+' FPS   '+(window.fastDisplay?'Fast':window.maxDetail?'Max':'Auto'),34,37)
 meter.setAttribute('aria-label',fps+' frames per second')
}
function loop(time){
 if($('showcase').open){frames=0;baseline=prev=time;requestAnimationFrame(loop);return}
 updateMeter(time)
 monitor(time,(!$('science').hidden?$('science').className:replayKey?'replay':state.index<0?'map':bodies[state.index][0]))
 const dt=Math.max(0,time-prev);prev=time
 if(document.hidden||!$('science').hidden){requestAnimationFrame(loop);return}
 if(modes2.update(dt)){view.frame(time);requestAnimationFrame(loop);return}
 if(state.playing&&(live||!replayKey&&$('observatory').hidden)){
  state.date=live?Date.now():state.date+dt*state.rate
  if(state.date<start||state.date>end){state.date=Math.min(end,Math.max(start,state.date));state.playing=false;notify('Simulation range is 1800–2050. Choose a date or reverse time.');sync()}
  if(time-lastClock>=65){lastClock=time;tick()}
 }
 if(!replayKey&&$('observatory').hidden)view.frame(time);requestAnimationFrame(loop)
}
document.addEventListener('visibilitychange',()=>prev=performance.now())
sync()
const modes2=setup({state,view,close,open,head,notify,show,actions,rotation,spin:()=>orbitAuto,sync,syncSpeed,backHome,spacing,go:(key,arg)=>{
 if(key==='replay')replay(arg)
 else if(key==='date'){state.date=arg;live=false;state.playing=false;sync()}
 else if(key==='compare'){actions.compare();$('sideB').value='4';$('sideB').onchange()}
 else if(key==='science')room.visit(arg)
 else actions[key]?.()
}})
const front=frontPage(destination=>{
 home()
 if(typeof destination==='number')show(destination)
 else if(destination!=='home')room.visit(destination)
})
$('brand').title='Open visual atlas'
$('brand').onclick=()=>{home();front.open()}
if(!location.hash||location.hash==='#/start')front.open()
const bodyFromHash=()=>bodies.findIndex(b=>location.hash==='#/'+b[0].toLowerCase().replaceAll(' ','-'))
// Pasting a second Orrery link in an existing tab only changes the hash.
window.addEventListener('hashchange',()=>{
 const i=bodyFromHash(),path=location.hash.slice(2)
 if(path==='start'||!path){
  if(!$('science').hidden)$('scBack').click()
  const resume=history.state?.atlasScroll||0
  home();front.open(resume);return
 }
 front.hide()
 if(i>=0||path==='home'||!path){
  if(!$('science').hidden)$('scBack').click()
  if(i>=0)show(i)
  else backHome()
 }else room.visit(path)
})
const deep=bodyFromHash()
if(deep>=0)show(deep)
if(location.hash.startsWith('#/flight/'))replay(location.hash.split('/')[2])
if(location.hash.startsWith('#/nasa-eyes/')){let k=+location.hash.split('/')[2];lab.nasa(flights[k]?k:0)}
requestAnimationFrame(loop)

room.visit(location.hash.slice(2))
if(location.hash.startsWith('#/view/')){
 let v=location.hash.slice(7).split(',').map(Number)
 if(v.length===8&&v.every(Number.isFinite)&&v.slice(0,4).every(x=>Math.abs(x)<5000)&&v[4]>=.42&&v[4]<=8&&v[6]>=start&&v[6]<=end){
  spacing(!!v[5]);view.setPose({yaw:v[0],elev:v[1],x:v[2],y:v[3],z:v[4],displayScale:metric})
  state.playing=false;state.date=v[6];if(v[7]===1||v[7]===2)adjust(v[7]);sync()
 }
}
