// Observation controls share the map's clock, camera, orbit model and SWPC cache.
import {read,stale,gLevel} from './noaa.js'
import {names} from './math.js'
import {solarDistance} from '../orbits.js'
import {$,date,save,load} from './ui.js'
import {icon} from '../icons.js'

export function setupObserve(api,controls){
 const {state:s,view,head,open,actions,spin}=api
 const tiny=matchMedia('(max-width: 1050px), (max-height: 665px)')
 const small=matchMedia('(max-width: 970px), (max-height: 590px)')
 const root=$('observe'),hud=$('readings')
 const stats=[['epoch','Simulation'],['rate','Time scale'],['camera','Camera'],['model','Orbit model']]
 const environment=[['kp','Kp index'],['wind','Solar wind'],['density','Protons']]
 const prefs={well:true,route:true,wire:false,distances:true,phoneAU:false}
 const stored=load('observe',{})
 for(const k of Object.keys(prefs))if(typeof stored?.[k]==='boolean')prefs[k]=stored[k]
 s.observe=prefs
 let expanded=load('telemetry',true),last=-Infinity,nextRead=0,request=null
 const data={}
 const rows=items=>'<dl>'+items.map(([id,label])=>'<div><dt>'+label+'</dt><dd data-stat="'+id+'">…</dd></div>').join('')+'</dl>'
 const weather='<button class="weatherLink" data-mode="weather">NOAA · <span data-stat="status">Checking</span>'+icon('right')+'</button>'+rows(environment)
 const fields=rows(stats)+weather
 const buttons='<button data-obs="well" title="Show the illustrative solar gravity well">Gravity well</button><button data-obs="wire" title="Planet latitude and longitude">Wireframe</button><button data-obs="route" title="Show the Earth to Jupiter mission sketch">Clipper</button><button data-mode="pulse">Light pulse</button><button data-util="audio" data-obs="audio">Audio</button><button data-obs="cam">Camera</button><button data-util="photo" title="Capture image" aria-label="Capture image">'+icon('image')+'</button>'
 hud.innerHTML=fields
 $('instruments').innerHTML=buttons
 const render=(el,vals)=>{
  for(const cell of el.querySelectorAll('[data-stat]')){
   const key=cell.dataset.stat,value=vals[key]
   if(value!==undefined&&value!==cell.textContent)cell.textContent=value
  }
 }
 function setActive(el,key,on){
  const b=el.querySelector('[data-obs="'+key+'"]')
  if(b&&b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',on)
 }
 function showHUD(){
  hud.hidden=tiny.matches||!expanded
  $('toggleObserve').setAttribute('aria-expanded',String(!hud.hidden))
  $('toggleObserve').setAttribute('aria-haspopup',tiny.matches?'dialog':'false')
  $('toggleObserve').title=tiny.matches?'Open observing tools and distances':expanded?'Collapse telemetry':'Expand telemetry'
  last=-Infinity;view.refresh()
 }
 showHUD()
 tiny.addEventListener('change',showHUD)
 function panel(){
  open('observing',head('Observe')+'<div id="observePanel"><div class="instrumentRow">'+buttons+
   '<button data-obs="distances">AU labels</button></div>'+fields+
   '<p class="hint" data-stat="times"></p><h3>Distance from the Sun</h3>'+rows(names.slice(1).map((name,i)=>['au'+i,name]))+
   '<p class="hint">Distances use the simulation date. One astronomical unit (AU) is about 149.6 million km. Use AU labels to show these distances on the map.</p>'+
   '<p class="hint">The grid illustrates the Sun’s gravity with exaggerated depth. Earth’s polar glow and the positions of moons are illustrative. The cyan curve connects Earth and Jupiter as a route sketch. The spacecraft marker is illustrative. The replay uses JPL encounter data.</p>'+
   '<button class="item short" data-mode="missions" data-encounter>Replay Clipper’s Earth flyby · JPL</button></div>','center','toggleObserve')
  last=-Infinity;update()
 }
 $('toggleObserve').onclick=()=>{
  if(tiny.matches)return panel()
  expanded=!expanded;save('telemetry',expanded);showHUD()
 }
 $('observeInfo').onclick=panel
 function click(e){
  const key=e.target.closest('button')?.dataset.obs
  if(key==='cam'){actions.camera();return}
  if(!Object.hasOwn(prefs,key))return
  const setting=key==='distances'&&small.matches?'phoneAU':key
  prefs[setting]=!prefs[setting]
  if(key==='well'&&prefs.well)controls.disablePlanetWells()
  save('observe',prefs);view.refresh();last=-Infinity;update()
 }
 root.addEventListener('click',click)
 $('panel').addEventListener('click',click)
 const stamp=m=>new Date(m.time).toISOString().slice(0,16).replace('T',' ')+' UTC'
 function status(key){
  const row=data[key]
  return !row?'Checking':row.offline||!row.value?'Offline':row.failures||stale(key,row.value,Date.now())?'Stale':'Observed'
 }
 function update(){
  const now=performance.now()
  if(now-last<240)return
  last=now
  const detail=$('observePanel')
  if(s.index>=0||!$('replay').hidden||!$('observatory').hidden)return
  for(const el of [root,detail])if(el){
   for(const key of ['well','wire','route','distances'])setActive(el,key,key==='distances'&&small.matches?prefs.phoneAU:prefs[key])
   setActive(el,'audio',controls.audible())
  }
  if(!detail&&(tiny.matches||hud.hidden))return
  if(now>=nextRead&&!request){
   nextRead=now+300000
   const controller=new AbortController()
   request=Promise.all(['kp','wind'].map(async key=>{
    data[key]=await read(key,controller.signal)
   })).finally(()=>{
    request=null;last=-Infinity
    if(data.kp?.failures||data.wind?.failures)nextRead=performance.now()+60000
   })
  }
  const a=status('kp'),b=status('wind'),k=data.kp?.value,wind=data.wind?.value
  const info=(key,text)=>status(key)==='Checking'?'…':status(key)==='Offline'?'Unavailable':text
  const values={
   epoch:date(s.date)+' UTC',
   rate:s.playing?$('speed').querySelector('span').textContent:'Paused',
   camera:(spin()?'Orbit':s.follow>0?names[s.follow]:'Free')+' · '+view.pose().z.toFixed(2)+'×',
   model:s.refined?'JPL + correction':'Keplerian',
   status:a===b?a:a==='Checking'||b==='Checking'?'Checking':a==='Stale'||b==='Stale'?'Stale':'Partial',
   kp:info('kp',k?.value+(k&&gLevel(k.value)?' · G'+gLevel(k.value):'')),
   wind:info('wind',wind?.speed+' km/s'),density:info('wind',wind?.density+' /cm³'),
   times:['kp','wind'].map((key,i)=>(i?'Wind':'Kp')+' · '+status(key)+(data[key]?.value&&!data[key].offline?' · '+stamp(data[key].value):'')).join('\n')
  }
  if(!tiny.matches&&!hud.hidden)render(hud,values)
  if(detail){
   for(let i=1;i<=8;i++)values['au'+(i-1)]=solarDistance(i,s.date).toFixed(3)+' AU'
   render(detail,values)
  }
 }
 return {update,panel,planetWells(){
  prefs.well=false;save('observe',prefs);last=-Infinity
 }}
}
