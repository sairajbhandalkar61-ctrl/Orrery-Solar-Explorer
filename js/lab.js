import {bodies} from './data.js'
import {flights,worldIds,sizes} from './catalog.js'
import {texture,drawBody,spanAU} from './render.js?v=16'
import {icon} from './icons.js'
const $=id=>document.getElementById(id)
const link=(url,label)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+'</a>'
export const black={orbit:false,reset:0,flow:1,lens:true,running:true,cinema:false,onFrame:(x,y,r,a)=>{
 if($('callouts').hidden)return
 let marks=[[.4,.24],[1.42,-3.68],[-4.65,Math.sin(a)*3+1.2]]
 Array.from($('callouts').children).forEach((el,i)=>{
  el.style.left=x+r*marks[i][0]+'px';el.style.top=y+r*marks[i][1]+'px'
 })
}}
export function bootLab(state,view,close,show,replay){
 const obs=$('observatory'),select=$('experiences')
 let anchor
 select.innerHTML=flights.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')
 let canEmbed
 function loadNasa(){
  let [name,topic,suffix]=flights[+select.value]
  let url='https://eyes.nasa.gov/apps/'+suffix
  $('external').href=url
  if(canEmbed===undefined){
   const test=document.createElement('canvas').getContext('webgl2')
   canEmbed=!!test
   test?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  if(!canEmbed){
   const idx=+select.value
   const pick=['voyager','voyager','juno','webb','parker','perseverance','bennu','bennu','halley','voyagerout','webb'][idx]
   const choice={voyager:'Voyager 1',parker:'Parker',perseverance:'Mars 2020',halley:'Halley',bennu:'Bennu',webb:'Webb',juno:'Juno',voyagerout:'Voyager 1'}[pick]
   $('nasaFrame').innerHTML='<div class="compat"><img src="assets/fleet/'+(pick==='voyagerout'||pick==='bennu'||pick==='halley'?'voyager':pick)+'.png" alt=""><div class="kicker">NASA Eyes</div><h2>'+name+'</h2><p>This browser has WebGL 2 disabled. To run the official NASA viewer, open this page in a browser with hardware acceleration enabled.</p><p>Orrery’s 3D objects and JPL trajectory replays work here.</p><div class="quick"><button class="cta" id="altFlight">Replay '+choice+'</button><button class="soft" id="altHome">Back to Orrery</button></div></div>'
   $('altHome').onclick=quit
   $('altFlight').onclick=()=>{quit();replay(pick)}
   return
  }
  const f=document.createElement('iframe')
  f.title='NASA Eyes · '+name;f.src=url;f.allow='accelerometer; fullscreen';f.allowFullscreen=true
  $('nasaFrame').replaceChildren(f)
 }
 function nasa(i=0){
  close(false)
  anchor=location.hash||'#/home'
  obs.hidden=false;select.value=String(i);loadNasa();select.focus()
  history.replaceState(null,'','#/nasa-eyes/'+i)
 }
 function quit(){
  obs.hidden=true;$('nasaFrame').replaceChildren()
  history.replaceState(null,'',anchor.startsWith('#/nasa-eyes')?'#/home':anchor)
 }
 select.onchange=()=>{loadNasa();history.replaceState(null,'','#/nasa-eyes/'+select.value)}
 $('returnOrrery').onclick=$('leaveNasa').onclick=quit
 const b=black
 b.running=!state.reduced
 function sync(){
  $('running').innerHTML=icon(b.running?'pause':'play')
  $('running').setAttribute('aria-label',b.running?'Pause disk':'Animate disk')
  $('flow').textContent=b.flow+'×'
  $('flow').setAttribute('aria-label','Change disk speed, currently '+b.flow+'×')
  $('orbitHole').setAttribute('aria-pressed',b.orbit)
  $('orbitHole').title=b.orbit?'Hold camera here':'Orbit the black hole'
  $('orbitHole').setAttribute('aria-label',$('orbitHole').title)
  b.labels=!$('callouts').hidden
  $('annotate').setAttribute('aria-pressed',b.labels)
  $('cinema').setAttribute('aria-pressed',b.cinema)
  $('lens').classList.toggle('active',b.lens)
  $('lens').setAttribute('aria-pressed',String(b.lens))
  $('annotate').classList.toggle('active',!$('callouts').hidden)
  $('cinema').classList.toggle('active',b.cinema)
  $('cinema').querySelector('span').textContent=b.cinema?'Show info':'Immersive'
  document.body.classList.toggle('cinema',b.cinema)
 }
 $('running').onclick=()=>{b.running=!b.running;sync()}
 $('orbitHole').onclick=()=>{b.orbit=!b.orbit;if(b.orbit)b.running=true;sync()}
 $('flow').onclick=()=>{const speeds=[.25,.5,1,2,4];b.flow=speeds[(speeds.indexOf(b.flow)+1)%speeds.length];b.running=true;sync()}
 $('lens').onclick=()=>{b.lens=!b.lens;if(!b.lens)$('callouts').hidden=true;sync()}
 $('annotate').onclick=()=>{b.lens=true;$('callouts').hidden=!$('callouts').hidden;sync()}
 $('cinema').onclick=()=>{b.cinema=!b.cinema;sync()}
 $('restoreAngle').onclick=()=>{view.reset();b.reset++;b.orbit=false;b.lens=true;b.flow=1;b.approach=0;if($('approach')){$('approach').value=0;$('approach').oninput()}sync()}
 function clear(){
  document.body.classList.remove('hole','cinema','moonSystem')
  $('diskbar').hidden=$('callouts').hidden=true
  b.orbit=false;b.approach=0;b.cinema=false;state.group=false;state.syncSpin=false
  $('moonLabels').replaceChildren()
 }
 function horizon(){document.body.classList.add('hole');$('diskbar').hidden=false;sync();lesson(0)}
 return {nasa,quit,clear,horizon}
}
let hr=2
export function lesson(page){
 const pane=$('info')
 let tabs=['Overview','Anatomy','Time dilation']
 let html='<div class="head"><span class="kicker">Gravity and light</span><button class="icon" data-act="close" aria-label="Close">'+icon('close')+'</button></div><h1>Black Hole</h1><div class="tabs">'+tabs.map((name,i)=>'<button data-page="'+i+'" class="'+(page===i?'active':'')+'">'+name+'</button>').join('')+'</div>'
 if(page===0)html+='<p>A black hole forms when enough mass collapses into a small enough space. Inside its event horizon, even light cannot escape.</p><p>When a massive star runs out of fuel, pressure can fail to support its core against gravity. If the remaining core is massive enough, it collapses into a black hole.</p><p class="hint">Watch bright knots of gas sweep around the shadow. The inner gas moves faster. Drag to change the view or tap 360° to orbit the disk.</p>'
 if(page===1)html+='<p><b>Shadow</b> · The dark patch is larger than the horizon. Some light rays passing outside the horizon also fall in.</p><p><b>Accretion disk</b> · Gas orbits, heats up and glows. The approaching side appears brighter. Light from the far side bends around the hole, forming arcs above and below.</p><p><b>Photon ring</b> · Some rays loop near the black hole before reaching your eyes.</p><button class="soft" data-act="toggleMarks">Toggle labels</button>'
 if(page===2)html+='<p>Compare two clocks. One hovers outside a non-spinning black hole. The other is far away.</p><div class="clockbox"><div class="stat">Nearby clock <b>1 hour</b></div><div class="stat">Distant clock <b id="farTime"></b></div><label for="radius">Distance from center <output id="radii"></output></label><input id="radius" type="range" min="0" max="400" step="1" value="'+Math.round((Math.log10(hr-1)+3)*100)+'"><div class="endcaps"><span>Near horizon</span><span>Farther away</span></div></div><p>Time feels normal locally. Far away, signals from a falling clock arrive increasingly late, red and faint. A falling person can cross the horizon in finite personal time.</p><p>Inside, no clock can hover or send a signal back out. This calculation ends outside the horizon.</p>'+link('https://www.pas.rochester.edu/~kdouglass/Classes/Astr142/lectures/09_lecture.pdf','Clock equation')
 html+='<div class="footer"><button class="link" data-article="1">'+icon('image')+'Real image</button>'+link('https://science.nasa.gov/universe/black-holes/anatomy/','NASA science')+'</div><details><summary>About the model</summary><p>The model follows light from a thin disk around a non-spinning black hole. The disk begins at three horizon radii, where the innermost stable circular orbit lies. The gas orbits faster closer in. Its motion and gravity change how bright it looks to a distant observer. The 360° control moves the camera. Gas texture, color, brightness and playback speed are illustrative. The real image shows Sagittarius A* in radio light.</p><p>For a hovering clock at radius r, distant time equals local time divided by √(1 − Rₛ/r). Rₛ is the horizon radius.</p></details>'
 if(page===0)html+='<button class="scLink" data-sc="pulsar">Explore a pulsar'+icon('right')+'</button>'
 if(page===1)html+='<div class="clockbox"><label>Approach the black hole<input type="range" id="approach" min="0" max="100" value="'+(black.approach||0)*100+'"></label><svg viewBox="0 0 280 68" width="100%" role="img" aria-label="A body elongates toward a black hole"><circle cx="36" cy="34" r="25" fill="black" stroke="#ffbc67" stroke-width="3"/><ellipse id="stretch" cy="34" fill="#8be9fd"/></svg><p>Gravity pulls harder on the near side. This difference stretches a falling object along the line to the black hole. The zoom and stretching are illustrative.</p></div>'
 pane.innerHTML=html;pane.scrollTop=0
 if(page===1){
  const slider=$('approach'),shape=$('stretch')
  slider.oninput=()=>{
   const f=black.approach=slider.value/100,a=1+2.45*f**3
   shape.setAttribute('cx',250-f*110);shape.setAttribute('rx',16*a);shape.setAttribute('ry',16/Math.sqrt(a))
  }
  slider.oninput()
 }
 if(page===2){
  let r=$('radius')
  function update(){
   hr=1+10**(+r.value/100-3)
   let sec=Math.round(3600/Math.sqrt(1-1/hr))
   $('farTime').textContent=Math.floor(sec/3600)+'h '+Math.floor((sec%3600)/60)+'m '+sec%60+'s'
   $('radii').textContent=hr.toFixed(hr<1.01?5:3)+' Rₛ'
   r.setAttribute('aria-valuetext',hr.toFixed(hr<1.01?5:3)+' horizon radii')
  }
  r.oninput=update;update()
 }
}
export function compareWorlds(state,start,open,head){
 let a=worldIds.includes(start)?start:3,b=a===5?3:5
 const options=(id)=>worldIds.map(i=>'<option value="'+i+'" '+(id===i?'selected':'')+'>'+bodies[i][0]+'</option>').join('')
 const selector=(n,id)=>'<div><select id="side'+n+'" aria-label="Object '+n+'">'+options(id)+'</select><div id="size'+n+'"></div></div>'
 open('compare',head('Compare worlds')+'<button class="soft" data-mode="mail">Send a signal to Mars</button>'+'<div class="selectpair">'+selector('A',a)+selector('B',b)+'</div><canvas id="pair" width="1320" height="520" aria-label="Relative sizes of the two worlds"></canvas><div class="footer"><label class="measure"><input type="checkbox" id="equal"> Match display sizes</label><button class="soft" id="swap">Swap</button></div><div class="stats" id="values"></div><p class="hint" id="comparisonNote"></p><div class="footer"><button class="soft" id="visitA"></button><button class="soft" id="visitB"></button></div>','center wide')
 let pair=$('pair'),ctx=pair.getContext('2d'),last=0,stamp=0
 function choose(){
  a=+$('sideA').value;b=+$('sideB').value;stamp=0
  for(let [id,i] of [['A',a],['B',b]]){
   texture(i)
   $('size'+id).textContent=sizes[i].toLocaleString('en-US')+' km across'
   $('visit'+id).dataset.object=i;$('visit'+id).textContent='Visit '+bodies[i][0]
  }
  $('comparisonNote').textContent=(a<9&&b<9?'Distance uses the displayed time and approximate orbital positions. Light time is one way. ':'')+'The diagram compares diameters. Very small worlds can shrink to a dot.'
 }
 $('sideA').onchange=$('sideB').onchange=choose
 $('swap').onclick=()=>{$('sideA').value=b;$('sideB').value=a;choose()}
 choose()
 function tick(t){
  if(!pair.isConnected)return
  requestAnimationFrame(tick)
  if(t-last<78)return
  last=t
  if(t-stamp>300||!stamp){
   stamp=t;let big=sizes[a]>=sizes[b]?a:b,small=big===a?b:a
   let stats=[['Diameter ratio',bodies[big][0]+' · '+(sizes[big]/sizes[small]).toLocaleString('en-US',{maximumFractionDigits:2})+'×']]
   if(a<9&&b<9&&a!==b){
    let d=spanAU(a,b,state.date),s=Math.round(d*499.004784)
    stats.push(['Separation',(d*149.59787).toFixed(2)+' million km'],['Light travel time',Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m '+s%60+'s'])
   }
   $('values').innerHTML=stats.map(([k,v])=>'<div class="stat">'+k+'<b>'+v+'</b></div>').join('')
  }
  ctx.clearRect(0,0,1320,520)
  let max=Math.max(sizes[a],sizes[b]),cap=a===6||b===6?146:227
  for(let [i,x] of [[a,329],[b,991]])drawBody(ctx,i,x,260,Math.max(1,cap*($('equal').checked?1:sizes[i]/max)),state.reduced?0:t*.00011)
 }
 requestAnimationFrame(tick)
}
