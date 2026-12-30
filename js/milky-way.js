import {icon} from './icons.js'
import {normal,indexCatalog,findSystems,fromTAP,tapURL} from './exoplanets.js'
import {galacticView} from './galactic-view.js?v=17'
import {starColor,planetColors} from './planet-art.js?v=16'

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pretty=(n,d=2)=>n.toLocaleString('en-US',{maximumFractionDigits:d})
const dateOf=c=>new Date(c.date+'T00:00Z').toLocaleDateString('en-GB',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
const ly=star=>star.dist?pretty(star.dist)+' ly':'Distance unknown'
const worlds=star=>star.worlds.length+(star.worlds.length===1?' planet':' planets')
const tool=(id,text,symbol)=>'<button id="mw'+id+'" title="'+text+'" aria-label="'+text+'">'+icon(symbol)+'</button>'
const source='https://exoplanetarchive.ipac.caltech.edu/'
const link=(url,txt)=>'<a href="'+esc(url)+'" rel="noreferrer noopener" target="_blank">'+txt+' ↗</a>'
const dot=s=>'<i class="mwStar" style="--tone:'+starColor(s.temp)+'"></i>'
const number=(n,unit='',d=3)=>Number.isFinite(n)?(n!==0&&Math.abs(n)<.001?n.toPrecision(3):pretty(n,d))+unit:'Unknown'
let cached
export function milkyWay(root,key,solar){
 const controller=new AbortController()
 let catalog,view,star,world,query='',filter='all',results=[],limit=40,previousTop=0,mode='disk',original=true,fetching=false
 let immersive=false
 let target=''
 try{target=decodeURIComponent(key||'')}catch{}
 const el=id=>root.querySelector('#mw'+id)
 root.innerHTML='<div class="mwLoading">Reading the exoplanet catalogue…</div>'
 async function start(){
  try{
   if(!cached){
    const response=await fetch(new URL('data/exoplanets.json',import.meta.url),{signal:controller.signal})
    if(!response.ok)throw Error('Catalogue unavailable')
    cached=indexCatalog(await response.json())
   }
   if(controller.signal.aborted)return
   catalog=cached
   root.innerHTML=`<div class="mwStage" id="mwStage">
    <div id="mwDisk"></div>
    <canvas id="mwCanvas" tabindex="0" aria-label="3D view. Drag or use arrow keys to rotate. Pinch, scroll or press plus and minus to zoom."></canvas>
    <div id="mwTop"><div class="mwSwitch"><button id="mwGalaxy">Galaxy</button><button id="mwNear">Near Sun</button><button id="mwSolar">${icon('solar')}Solar System</button></div><div class="mwCamera"><button id="mwCinema" aria-pressed="false" title="Immersive galaxy view">${icon('expand')}360°</button>${tool('About','Map information and data sources','info')}</div></div>
    <div id="mwCineTop" hidden><button id="mwExit">${icon('shrink')}Atlas</button><button id="mwDeck" aria-pressed="false" title="Toggle a reflective floor under the galaxy">Mirror</button><button id="mwCollision" data-sc="galaxy-collision/view">${icon('orbit')}Collision</button></div>
    <div id="mwTip" hidden></div>
    <div class="mwHud"><div id="mwLegend"></div><div id="mwScale"></div></div>
    <div id="mwTools">${tool('Play','Pause rotation','pause')}<select id="mwRate" aria-label="Simulated days per second" hidden>${[.01,.1,1,10,100,1000].map(t=>'<option value="'+t+'">'+t+' d/s</option>').join('')}</select><button id="mwFace" hidden>Face-on</button><button id="mwEdge" hidden>Edge-on</button>${tool('Minus','Zoom out','minus')}${tool('Plus','Zoom in','plus')}${tool('Reset','Reset view','target')}</div>
   </div><section class="mwPanel" id="mwPanel" aria-label="Exoplanet catalogue"></section>
   <dialog id="mwInfo" aria-label="About the Milky Way map"></dialog>`
   view=galacticView(el('Stage'),pick)
   el('Cinema').onclick=()=>cinema(true)
   el('Exit').onclick=()=>cinema(false)
   el('Deck').onclick=e=>{
    const b=e.currentTarget,active=b.getAttribute('aria-pressed')!=='true'
    b.setAttribute('aria-pressed',active);view.reflect(active)
   }
   el('Face').onclick=()=>view.face(false)
   el('Edge').onclick=()=>view.face(true)
   el('Galaxy').onclick=()=>overview('disk')
   el('Near').onclick=()=>overview('near')
   el('Solar').onclick=solar
   el('Plus').onclick=()=>view.zoomBy(1.32)
   el('Minus').onclick=()=>view.zoomBy(1/1.32)
   el('Reset').onclick=()=>{
    if(immersive&&!view.playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches){view.toggle();playIcon()}
    view.reset()
   }
   el('Play').onclick=()=>{view.toggle();playIcon()}
   el('Rate').onchange=e=>view.speed(+e.target.value)
   el('About').onclick=about
   el('Info').onkeydown=e=>e.stopPropagation()
   const selected=catalog.planets.get(target)
   const host=catalog.hosts.get(selected?.host||target)
   if(host)open(host,selected)
   else{
    overview(target==='near'?'near':'disk')
    if(target==='view')cinema(true)
    else if(target&&target!=='near'){
     el('Query').value=target;search()
    }
   }
  }catch(error){
   if(controller.signal.aborted)return
   console.warn(error)
   view?.dispose()
   root.innerHTML='<div class="mwLoading">Unable to open the catalogue. <button data-sc="milky-way">Try again</button></div>'
  }
 }
 function route(value=''){
  history.replaceState(null,'','#/milky-way'+(value?'/'+encodeURIComponent(value):''))
 }
 function cinema(value){
  immersive=value
  root.closest('#science').classList.toggle('immersive',value)
  el('CineTop').hidden=!value
  el('Cinema').setAttribute('aria-pressed',value)
  el('Face').hidden=el('Edge').hidden=!value
  const label=value?'Replay camera move':'Reset view'
  el('Reset').title=label
  el('Reset').setAttribute('aria-label',label)
  el('Reset').innerHTML=icon(value?'again':'target')
  view.immersive(value)
  route(value?'view':'')
  el('Canvas').focus({preventScroll:true})
 }
 function playIcon(){
  const b=el('Play'),label=(view.playing?'Pause ':'Play ')+(star?'orbits':'rotation')
  b.innerHTML=icon(view.playing?'pause':'play')
  b.title=label;b.setAttribute('aria-label',label)
 }
 function sync(){
  el('Galaxy').setAttribute('aria-pressed',!star&&mode==='disk')
  el('Near').setAttribute('aria-pressed',!star&&mode==='near')
  el('Rate').hidden=!star
  el('Cinema').hidden=!!star||mode==='near'
  el('Legend').innerHTML=star?'Model orbits':mode==='near'?'<i></i>Host stars':'<i></i>Host stars · illustrated disk'
  el('Stage').classList.toggle('isSystem',!!star)
  playIcon()
 }
 function pick(item){
  if(item==='solar')solar()
  else if(item==='near')overview('near')
  else if(star)select(item)
  else open(item)
 }
 function overview(next){
  const returning=!!star
  star=null;world=null;mode=next;route(next==='near'?'near':'')
  const panel=el('Panel')
  panel.classList.remove('isSystem')
  panel.innerHTML=`<div class="mwHead">
   <div class="mwEyebrow">EXOPLANET ATLAS <span> / </span> <time>${dateOf(catalog)}</time></div>
   <h1>Milky Way</h1>
   <div class="mwTotals"><b>${pretty(catalog.planets.size)}</b> confirmed planets <span>·</span> <b>${pretty(catalog.systems.length)}</b> hosts</div>
   <div class="mwSearch">${icon('search')}<input id="mwQuery" type="search" placeholder="Find a star or planet" aria-label="Find a star or planet" autocomplete="off" spellcheck="false"></div>
   <div class="mwSuggestions">${['TRAPPIST-1','Proxima Cen','Kepler-90'].map(name=>'<button data-find="'+name+'">'+name+'</button>').join('')}</div>
   <div class="mwResults"><span id="mwCount" aria-live="polite"></span><select id="mwFilter" aria-label="Filter star systems"><option value="all">All hosts</option><option value="multi">2+ planets</option><option value="near">Within 100 ly</option><option value="unknown">No distance</option></select></div>
   </div><div class="mwList" id="mwList"></div>`
  el('Query').value=query;el('Filter').value=filter
  el('Query').oninput=search;el('Filter').onchange=search
  el('Query').onkeydown=e=>{
   if(e.key==='Enter'&&results.length){e.preventDefault();choose(0)}
   if(e.key==='Escape'&&e.target.value){e.stopPropagation();e.target.value='';search()}
  }
  panel.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.find){
    const s=catalog.hosts.get(b.dataset.find==='Kepler-90'?'KOI-351':b.dataset.find)
    if(s)open(s)
    else{el('Query').value=b.dataset.find;search()}
   }else if(b.dataset.index!=null)choose(+b.dataset.index)
   else if(b.id==='mwMore'){const start=limit;limit+=60;list(start)}
   else if(b.id==='mwClear'){el('Query').value='';el('Filter').value='all';search()}
  }
  results=findSystems(catalog,query,filter)
  list()
  if(returning)el('List').scrollTop=previousTop
  view.scene(mode,results)
  sync()
 }
 function choose(i){
  const s=results[i],q=normal(query)
  open(s,q&&s.worlds.find(p=>p.term===q||p.alias===q))
 }
 function list(start=0){
  const q=normal(query)
  el('Count').textContent=pretty(results.length)+(results.length===1?' host':' hosts')
  let html=''
  for(let i=start;i<Math.min(limit,results.length);i++){
   const s=results[i]
   const match=q&&s.worlds.find(p=>p.term===q||p.alias===q)
   html+='<button class="mwRow" data-index="'+i+'">'+dot(s)+'<span><strong>'+esc(s.name)+'</strong><small>'+esc(match?match.name:worlds(s))+'</small></span><span class="mwDistance">'+ly(s)+'</span>'+icon('right')+'</button>'
  }
  if(!results.length)html='<div class="mwEmpty">No matching hosts. <button id="mwClear">Clear filters</button></div>'
  if(limit<results.length)html+='<button id="mwMore">Show more '+icon('down')+'</button>'
  if(start){el('More').remove();el('List').insertAdjacentHTML('beforeend',html)}
  else{el('List').innerHTML=html;el('List').scrollTop=0}
 }
 function search(){
  query=el('Query').value;filter=el('Filter').value;limit=40
  results=findSystems(catalog,query,filter)
  list();view.filter(results)
 }
 function open(host,selected){
  previousTop=el('List')?.scrollTop||0
  star=host;world=selected||host.worlds[0]
  const panel=el('Panel')
  panel.classList.add('isSystem')
  panel.onclick=null
  panel.innerHTML=`<div class="mwHead"><button id="mwBack">${icon('prev')}Back to atlas</button>
   <h1>${esc(host.name)}${host.name==='KOI-351'?'<small>Kepler-90</small>':''}</h1>
   <div class="mwTotals">${dot(host)}${ly(host)} <span>·</span> ${worlds(host)}${host.temp?' <span>·</span> '+pretty(host.temp)+' K':''}</div>
   <div id="mwWorlds">${host.worlds.map((p,i)=>'<button data-planet="'+i+'" aria-label="'+esc(p.name)+'" title="'+esc(p.name)+'"><i style="--tone:'+planetColors(p)[1]+'"></i>'+esc(p.name.split(' ').pop())+'</button>').join('')}</div></div>
   <div class="mwList" id="mwDetails"></div>`
  el('Back').onclick=()=>overview(mode)
  el('Worlds').onclick=e=>{
   const b=e.target.closest('button')
   if(b)select(host.worlds[+b.dataset.planet])
  }
  const fastest=Math.min(...host.worlds.map(p=>p.period>0?p.period:Infinity))
  const rate=fastest<.5?.01:fastest<5?.1:fastest>5000&&isFinite(fastest)?100:fastest>100&&isFinite(fastest)?10:1
  el('Rate').value=rate;view.speed(rate)
  view.scene('system',results,host,world)
  sync();select(world)
 }
 function select(p){
  world=p
  route(p.name)
  view.select(p)
  el('Worlds').querySelectorAll('button').forEach((b,i)=>{
   const active=star.worlds[i]===p
   b.setAttribute('aria-pressed',active)
   if(active)b.scrollIntoView({block:'nearest',inline:'nearest'})
  })
  const pairs=[
   ['Orbital period',number(p.period,' d',5)],['Semi-major axis',number(p.axis,' AU',5)],['Eccentricity',number(p.ecc,'',4)],
   ['Radius',number(p.radius,' R⊕')],['Mass',number(p.mass,' M⊕')],['Equilibrium temp.',number(p.teq,' K',0)]
  ]
  el('Details').innerHTML=`<h2>${esc(p.name)}</h2><div class="mwMethod">${esc(p.method||'Unknown method')} · ${esc(p.year||'Year unknown')}</div>
   <dl>${pairs.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')}</dl>
   <div class="mwNote">${p.period>0?'Animation follows the catalogue period.':'Period unknown. This planet stays still.'} Colours, orbital orientation and phase are illustrative. Sizes and spacing are compressed.</div>
   ${link(source+'overview/'+encodeURIComponent(p.name),'NASA archive record')}<button class="mwExplain" id="mwUnits">Units and data limits ${icon('info')}</button>`
  el('Units').onclick=about
  el('Details').scrollTop=0
 }
 function about(){
  const box=el('Info')
  box.innerHTML=`<div class="mwInfoHead"><h2>Reading the atlas</h2>${tool('Close','Close information','close')}</div>
  <p>Drag to rotate. Pinch or scroll to zoom. Choose a cyan point or a search result to open a planetary system. Use Near Sun to separate stars that overlap on the full map.</p>
  <h3>What is mapped?</h3>
  <p>Our illustrated Milky Way places the Sun about 26,000 light-years from the centre. Cyan markers use the host star’s sky position and distance. The visible clusters reflect where we have searched and what our instruments can detect.</p>
  <p>${pretty(catalog.placed.length)} hosts have positions. ${pretty(catalog.missing)} planets lack a 3D location. Find them under “No distance”. A search filters the markers. Near Sun shows only hosts within the displayed radius.</p>
  <h3>Star motion</h3>
  <p>In Galaxy, select 360° to hide the labels and orbit the disk. The camera circles a model of the ${link('https://science.nasa.gov/resource/the-milky-way-galaxy/','Milky Way’s bar and arms')}. A separate disk of stars orbits faster near the centre. Star brightness, spiral structure and motion are illustrative. Time here is independent of planetary playback.</p>
  <h3>Reading the orbits</h3>
  <p>Each system uses a common orbital plane, model starting angles and compressed spacing. Periods set relative orbital speeds. Missing eccentricities default to circular tracks. A dashed orbit means the period is unknown. Stars are shown singly, including hosts in multiple-star systems.</p>
  <p>Distances use light-years (ly) and astronomical units (AU). One AU is about the Earth–Sun distance. R⊕ and M⊕ compare radius and mass with Earth. Values can include estimates or minimum masses. Equilibrium temperature in kelvin (K) does not give the surface temperature. Playback speed is in simulated days per second (d/s).</p>
  <h3>Catalogue · ${dateOf(catalog)}</h3>
  <p>${link(source+'docs/API_PS_columns.html','NASA Exoplanet Archive')} · Planetary Systems Composite Parameters. ${original?'Bundled data via '+link('https://github.com/hamza-ali-shahjahan/thousandworlds-explorer/tree/main/public','Thousand Worlds')+'.':'Downloaded from NASA for this session.'}</p>
  <p>${link('https://science.nasa.gov/svs/milky-way-center-in-multiple-wavelengths/','Milky Way centre')} · ${link(source,'Latest archive')}</p>
  <button id="mwFetch">Check NASA for updates</button><div id="mwStatus" role="status"></div>`
  el('Close').onclick=()=>box.close()
  el('Fetch').onclick=refresh;el('Fetch').disabled=fetching
  if(!box.open)box.showModal()
 }
 async function refresh(){
  fetching=true;el('Fetch').disabled=true;el('Status').textContent='Requesting a full snapshot from NASA…'
  const cancel=new AbortController(),timeout=setTimeout(()=>cancel.abort(),30000)
  controller.signal.addEventListener('abort',()=>cancel.abort(),{once:true})
  try{
   const response=await fetch(tapURL,{signal:cancel.signal})
   if(!response.ok)throw Error()
   const next=indexCatalog(fromTAP(await response.json()))
   if(next.planets.size<catalog.planets.size||next.placed.length<catalog.placed.length*.98)throw Error()
   if(controller.signal.aborted)return
   catalog=next;original=false
   const keep=world&&catalog.planets.get(world.name)
   if(keep)open(catalog.hosts.get(keep.host),keep)
   else overview(mode)
   if(el('Info').open)about()
   el('Status').textContent='Updated for this visit. '+pretty(next.planets.size)+' confirmed planets.'
  }catch{
   if(!controller.signal.aborted)el('Status').textContent='No complete update was available. Keeping the '+dateOf(catalog)+' catalogue.'
  }finally{
   clearTimeout(timeout);fetching=false
   if(el('Fetch'))el('Fetch').disabled=false
  }
 }
 start()
 return ()=>{controller.abort();view?.dispose();root.closest('#science')?.classList.remove('immersive')}
}
