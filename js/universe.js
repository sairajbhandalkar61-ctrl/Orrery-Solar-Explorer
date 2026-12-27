import {icon} from './icons.js'
const $=id=>document.getElementById(id)
const refs=[
 ['Map of the Universe','https://mapoftheuniverse.net/','A journey through a narrow slice of the observable universe by Brice Ménard and Nikita Shtarkman.'],
 ['Space Odyssey 3D','https://spaceodyssey3d.com/en/','Explore the original interactive story, spacecraft, discoveries and mission archive.'],
 ['3D Solar System','https://www.3dsolarsystem.net/','Visit the original solar simulator, expeditions and observing tools.']
]
export function originals(root,key){
 root.innerHTML='<div class="refView"><div class="refToolbar"><select aria-label="Choose reference site" id="refPick">'+refs.map(([t],j)=>'<option value="'+j+'">'+t+'</option>').join('')+'</select><a id="refOpen" target="_blank" rel="noopener noreferrer">Open original ↗</a></div><div id="refArea"></div></div>'
 const pick=$('refPick')
 function launch(j){
  const [title,url,desc]=refs[j]
  $('refOpen').href=url;pick.value=j
  const f=document.createElement('iframe')
  f.title=title;f.allow='fullscreen; autoplay; pointer-lock';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin'
  f.src=url
  $('refArea').innerHTML='<p>'+desc+' If your browser blocks the embedded view, choose Open original.</p>'
  $('refArea').append(f)
  history.replaceState(null,'','#/originals/'+j)
 }
 launch([0,1,2].includes(+key)?+key:0);pick.onchange=()=>launch(+pick.value)
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// Analytic age for a flat matter + cosmological constant model, excluding radiation.
const age=z=>2*977.79222/(3*67.4*Math.sqrt(.685))*Math.asinh(Math.sqrt(.685/.315)/(1+z)**1.5)
const lookback=z=>age(0)-age(z)
let catalog
export function universe(root){
 root.innerHTML='<div class="scModel"><div class="cosmos"><canvas id="cone" aria-label="Slice of the sky. Select a point to read its catalog position."></canvas><div class="mapHead"><span class="kicker">Sloan Digital Sky Survey</span><h1>Map of the Universe</h1><span id="number">Reading the survey…</span></div><div class="scZoom glass"><button class="icon" id="closer" aria-label="Zoom in">'+icon('plus')+'</button><button class="icon" id="farther" aria-label="Zoom out">'+icon('minus')+'</button><button class="icon" id="origin" aria-label="Reset map">'+icon('target')+'</button></div><div class="coneFoot"><button id="sweep" aria-label="Play lookback sweep">'+icon('play')+'</button><input id="cut" type="range" aria-label="Lookback time in billions of years" min="0.1" max="13.8" value="13.8" step=".01"><output id="years">13.80 Gyr</output></div></div>'+
 '<div class="scSide"><div class="kicker">Time and distance</div><h1>Light from the past</h1><p>Our viewpoint lies at the tip. Farther along each ray, the light left its source longer ago. Select a point to inspect a real survey entry.</p><div class="scFilters" id="populations">'+['All','Galaxies','Quasars'].map((s,i)=>'<button class="'+(i?'':'selected')+'" data-pop="'+i+'">'+s+'</button>').join('')+'</div><div id="objectCard">Drag to pan. Use the wheel, pinch or the zoom controls to resolve individual objects.</div><div class="scKeys"><i></i>DR8 galaxies<i></i>DR7 quasars</div><div class="quick"><button class="soft" id="nearSlice">Nearby web</button><button class="soft" id="farSlice">Distant quasars</button></div>'+
 '<details open><summary>What do the gaps mean?</summary><p>Gravity gathers galaxies into filaments, clusters and walls around emptier regions. Some gaps come from what the survey could detect or chose to measure. Fainter objects are easier to miss as distance increases. This slice cannot establish that any one dark patch is empty.</p></details>'+
 '<details><summary>Reading redshift</summary><p>Cosmic expansion stretches light. Redshift z measures the fractional increase in wavelength. At z = 1 a wavelength doubles. We convert z to approximate light travel time using a flat universe with matter fraction 0.315 and H₀ = 67.4 km/s/Mpc. The calculation omits radiation and local peculiar velocities.</p><p>The angle across this fan follows right ascension from 120° to 240°. We flatten declinations from +10° to +20°. Radius shows lookback time. Colors identify populations and vary with redshift. They are not measured visible colors.</p></details>'+
 '<details><summary>The oldest light</summary><p>The outside arc marks the approximate age of the universe. No survey points here reach that boundary. The cosmic microwave background comes from about 380,000 years after the Big Bang, when light could travel freely through newly transparent gas. The universe has no known physical wall at this distance. Another observer would put themselves at the center of their own observable region.</p></details>'+
 '<details><summary>Survey and sources</summary><p>The 2.5-meter Sloan telescope at Apache Point Observatory in New Mexico recorded spectra. This sample contains 100,068 DR8 galaxy records from astroML and 12,333 entries from the DR7 quasar catalog. A quasar is an active galactic nucleus powered by accretion. These are two catalog selections, with no cross-matching.</p>'+
 [['https://www.astroml.org/modules/generated/astroML.datasets.fetch_sdss_specgals.html','SDSS galaxies via astroML'],['https://classic.sdss.org/dr7/products/value_added/qsocat_dr7.php','SDSS DR7 quasar catalog'],['https://www.sdss.org/collaboration/credits/','SDSS credits'],['https://arxiv.org/abs/1807.06209','Planck cosmological parameters'],['https://science.nasa.gov/universe/overview/','NASA · Cosmic history'],['research/atlas/slice.json','Download plotted data']].map(([a,b])=>'<a target="_blank" rel="noopener" href="'+a+'">'+b+' ↗</a>').join('')+'</details><button class="scLink" data-sc="originals/0">Explore the original map ↗</button><button class="scLink" data-sc="expedition">Start the expedition →</button></div></div>'
 const cv=$('cone'),ctx=cv.getContext('2d',{desynchronized:true}),cut=$('cut'),layer=document.createElement('canvas'),ink=layer.getContext('2d')
 let W,H,ratio,zoom=1,dx=0,dy=0,pop=0,limit=13.8,star=null,start=0,paused=true,anim=0,dead=false,points=[],R,ox,oy
 let isDirty=false,marker=null,frame=0,pixels
 const hint=$('objectCard').innerHTML
 function schedule(){
  if(frame)return
  frame=requestAnimationFrame(()=>{frame=0;paint(true)})
 }
 let pointers=new Map(),drag=false
 function layout(){
  W=cv.clientWidth;H=cv.clientHeight;ratio=Math.min(2,window.devicePixelRatio||1)
  if(!W||!H)return
  cv.width=layer.width=Math.round(W*ratio);cv.height=layer.height=Math.round(H*ratio)
  ctx.setTransform(ratio,0,0,ratio,0,0);pixels=ink.createImageData(layer.width,layer.height)
  paint(true)
 }
 function arc(c,r){
  c.beginPath();c.moveTo(ox,oy);c.arc(ox,oy,r,-Math.PI*5/6,-Math.PI/6);c.closePath()
 }
 function paint(fresh=false){
  if(dead||!W||!points.length)return
  R=Math.min((W-86)*.57,H-201)*zoom;R=Math.max(40,R);ox=W/2+dx;oy=H-92+dy
  if(fresh){
   // Accumulate subpixel light directly, avoiding thousands of canvas state changes.
   const data=pixels.data,bw=layer.width,bh=layer.height
   data.fill(0)
   const size=Math.min(2.6,Math.pow(zoom,.36)),dens=Math.min(1,.68+.15*zoom)
   for(let j=0;j<points.length;j++){
    let p=points[j]
    if(pop&&pop!==p.k)continue
    const x=ox+p.x*R,y=oy-p.y*R
    if(x<0||x>W||y<0||y>H)continue
    let r=size*p.size*ratio*.5,x0=x*ratio-r,y0=y*ratio-r,x1=x*ratio+r,y1=y*ratio+r
    let a=p.alpha*dens
    for(let v=Math.max(0,Math.floor(y0));v<y1&&v<bh;v++){
     let m=a*(Math.min(y1,v+1)-Math.max(y0,v))
     for(let u=Math.max(0,Math.floor(x0));u<x1&&u<bw;u++){
      let b=m*(Math.min(x1,u+1)-Math.max(x0,u)),off=(v*bw+u)*4
      data[off]+=p.red*b;data[off+1]+=p.green*b;data[off+2]+=p.blue*b;data[off+3]=255
     }
    }
   }
   ink.putImageData(pixels,0,0)
  }
  ctx.clearRect(0,0,W,H)
  ctx.save();arc(ctx,R);ctx.fillStyle='#0713238a';ctx.fill()
  ctx.font='12px Roboto,Arial';ctx.textAlign='center'
  for(let n=0;n<=12;n++){
   let a=(n-6)*Math.PI/18
   ctx.strokeStyle=n%3?'#bcdcff12':'#c7def02d'
   ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+R*Math.sin(a),oy-R*Math.cos(a));ctx.stroke()
   if(n%3===0&&(W>540||n>0&&n<12)){ctx.fillStyle='#b0c6da';ctx.fillText((120+n*10)+'°',ox+(R+12)*Math.sin(a),oy-(R+12)*Math.cos(a)+3-(n===0?15:0))}
  }
  for(let n of (zoom>3?[.2,.5,1,1.5,2,3,4,5,6,7,9,11,13.8]:[2,4,6,8,10,12,13.8])){
   let radius=R*n/13.8
   ctx.beginPath();ctx.arc(ox,oy,radius,-Math.PI*5/6,-Math.PI/6)
   ctx.strokeStyle=n===13.8?'#bddfff82':'#c6eaff26';ctx.stroke()
   ctx.fillStyle='#bdd7ed';ctx.fillText(n+'',ox-radius*.866-14,oy-radius*.5+3)
  }
  ctx.save();arc(ctx,R*limit/13.8);ctx.clip()
  ctx.globalCompositeOperation='lighter';ctx.drawImage(layer,0,0,W,H);ctx.restore()
  ctx.beginPath();ctx.arc(ox,oy,3.5,0,Math.PI*2);ctx.fillStyle='white';ctx.fill()
  ctx.fillText('Milky Way',ox,oy+19)
  if(marker&&marker.t<=limit){let x=ox+R*marker.x,y=oy-R*marker.y;ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.stroke()}
  ctx.restore()
  let lo=0,hi=points.length
  while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].t<=limit)lo=mid+1;else hi=mid}
  let count=pop===0?lo:(pop===1?points[lo-1]?.g||0:lo-(points[lo-1]?.g||0))
  $('number').textContent=count.toLocaleString('en-US')+' records · lookback time in billions of years'
  $('years').textContent=limit.toFixed(2)+' Gyr'
 }
 function fit(f,x=W*.5,y=H-92){
  let next=clamp(zoom*f,1,28)
  dx=x-W/2+(dx+W/2-x)*next/zoom;dy=y-H+92+(dy+H-92-y)*next/zoom
  zoom=next;if(zoom===1)dx=dy=0;schedule()
 }
 function select(x,y){
  let best=19**2,pick=null
  for(let p of points){
   if(p.t>limit)break
   if(pop&&p.k!==pop)continue
   let d=(ox+p.x*R-x)**2+(oy-p.y*R-y)**2
   if(d<best){best=d;pick=p}
  }
  if(!pick)return
  marker=pick;const [ra,dec,z]=pick.row
  $('objectCard').innerHTML='<div class="kicker">'+(pick.k===1?'SDSS DR8 · Galaxy':'SDSS DR7 · Quasar')+'</div><h3>'+pick.t.toFixed(3)+' billion years ago</h3><p>Redshift '+z.toFixed(5)+'<br>RA '+ra.toFixed(4)+'° · Dec +'+dec.toFixed(4)+'°</p><a href="https://skyserver.sdss.org/dr18/VisualTools/navi?ra='+ra+'&dec='+dec+'&scale=0.5" target="_blank" rel="noopener">Inspect sky position ↗</a>'
  paint()
 }
 const where=e=>{let b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 cv.onwheel=e=>{e.preventDefault();fit(Math.exp(clamp(-e.deltaY*.0014,-.5,.5)),...where(e))}
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,where(e));drag=pointers.size>1}
 cv.onpointermove=e=>{
  let p=pointers.get(e.pointerId);if(!p)return
  let [x,y]=where(e)
  if(pointers.size>1){
   let b=[...pointers].find(([id])=>id!==e.pointerId)[1]
   fit(Math.hypot(x-b[0],y-b[1])/Math.max(1,Math.hypot(p[0]-b[0],p[1]-b[1])),x,y)
  }else if(drag||Math.hypot(x-p[0],y-p[1])>3){drag=true;dx+=x-p[0];dy+=y-p[1];schedule()}
  else return
  pointers.set(e.pointerId,[x,y])
 }
 cv.onpointerup=e=>{if(!drag)select(...where(e));pointers.delete(e.pointerId)}
 cv.onpointercancel=e=>pointers.delete(e.pointerId)
 $('closer').onclick=()=>fit(1.6);$('farther').onclick=()=>fit(.625)
 function filter(k){pop=k;marker=null;$('objectCard').innerHTML=hint;[...$('populations').children].forEach((b,i)=>b.classList.toggle('selected',i===k));schedule()}
 $('origin').onclick=()=>{zoom=1;dx=dy=0;limit=13.8;cut.value=limit;pause();filter(0)}
 $('nearSlice').onclick=()=>{$('origin').click();filter(1);fit(4.8)}
 $('farSlice').onclick=()=>{$('origin').click();filter(2)}
 $('populations').onclick=e=>{if(e.target.dataset.pop!==undefined)filter(+e.target.dataset.pop)}
 function pause(){isDirty=false;paused=true;cancelAnimationFrame(anim);$('sweep').innerHTML=icon('play');$('sweep').setAttribute('aria-label','Play lookback sweep')}
 cut.oninput=()=>{pause();limit=+cut.value;paint()}
 function sweep(t){
  if(dead||paused)return
  limit=clamp(.1+(t-start)*.00086,.1,13.8);cut.value=limit;paint()
  if(limit>=13.8)pause();else anim=requestAnimationFrame(sweep)
 }
 $('sweep').onclick=()=>{
  if(!paused){pause();return}
  isDirty=false;paused=false;start=performance.now()-(limit>=13.8?0:(limit-.1)/.00086)
  $('sweep').innerHTML=icon('pause');$('sweep').setAttribute('aria-label','Pause sweep');anim=requestAnimationFrame(sweep)
 }
 let ro=new ResizeObserver(layout);ro.observe(cv)
 async function load(){
  if(!catalog){
   const raw=await (await fetch('research/atlas/slice.json')).json()
   catalog=[]
   for(let [k,arr] of [[1,raw.galaxies],[2,raw.quasars]])for(let row of arr){
    let a=(row[0]-180)*Math.PI/180,t=lookback(row[2]),r=t/13.8
    const palette=k===1?['#9ce1ff','#7bd6ff','#538aff','#715be6','#a459ab']:['#fff4b2','#ffb95d','#fa8453','#f25c39','#f64433']
    const v=(row[0]*113)%1,rgb=parseInt(palette[clamp(Math.floor(t*(k===1?1.4:.32)),0,4)].slice(1),16)
    catalog.push({k,row,t,x:r*Math.sin(a),y:r*Math.cos(a),red:rgb>>16,green:rgb>>8&255,blue:rgb&255,alpha:(k===1?.18:.86)*(.5+v),size:(k===1?.65:.87)+.65*v})
   }
   catalog.sort((a,b)=>a.t-b.t);let g=0;for(let p of catalog)p.g=p.k===1?++g:g
  }
  if(dead)return
  points=catalog
  isDirty=paused&&limit===13.8&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  if(isDirty){limit=.1;cut.value=limit}
  layout()
  if(isDirty){
   let begin=null
   function enter(t){
    if(dead||!paused||!isDirty)return
    begin??=t;let f=clamp((t-begin)/1500,0,1);limit=.1+13.7*(1-(1-f)**2);cut.value=limit;paint()
    if(f<1)anim=requestAnimationFrame(enter);else isDirty=false
   }
   anim=requestAnimationFrame(enter)
  }
 }
 load().catch(()=>{if(!dead)$('number').textContent='Survey unavailable. Reopen the map to retry.'})
 return ()=>{dead=true;ro.disconnect();cancelAnimationFrame(anim);cancelAnimationFrame(frame)}
}
