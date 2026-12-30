import {obs} from './observations.js'
import {icon} from './icons.js'
import {bodies} from './data.js'

const $=s=>document.getElementById(s)
const pad=n=>String(n).padStart(2,'0')
const arrow='<span class="lean" aria-hidden="true">↗</span>'
const chapters=[
 ['horizon','Black hole',14,'Light takes a curved path.',
 'A black hole bends the path of light from the hot disk around it. The bright arc above the shadow is a view of gas on the far side. Tilt the disk and look for the second arc below it.',
 ['Orbiting gas','Bending light','Time dilation'],'Disk tilt',0,75,9,'°'],
 ['pulsar','Pulsar','pulsar/view','A beam that sweeps the sky.',
 'A spinning neutron star can send narrow beams out along its magnetic poles. We see pulses when a beam crosses our line of sight. Change the viewing angle to see when that happens.',
 ['Magnetic poles','Slow motion','Pulse profile'],'Viewing angle',0,180,54,'°'],
 ['voyager','Spaceflight',27,'Look back from deep space.',
 'Voyager used the gravity of giant planets to change its path. Rotate the model to find the dish that sends its signal back to Earth. Switch models to inspect a telescope or a spacesuit.',
 ['Planetary flybys','Radio link','Flight hardware']],
 ['galaxy','Milky Way','milky-way/view','Find our place in the spiral.',
 'Turn our galaxy edge-on to see its thin disk and central bulge. In the atlas, search for a host star to inspect its known planets. The spiral is a model. The planet catalog comes from observations.',
 ['6,298 planets','4,716 hosts','July 2026 catalog'],'Inclination',0,90,40,'°'],
 ['pair','Galaxy collision','galaxy-collision/view','Two galaxies pull apart and return.',
 'As the cores pass each other, gravity draws long streams of stars from the disks. Drag through the encounter to follow the tidal tails. This simulated pair illustrates a possible merger.',
 ['24,000 tracers','Two cores','Tidal tails'],'Encounter',0,100,17,'%']
]
const links=[
 [['planets','Planets','Rotate all eight worlds'],['collection','Deep space','Try the interactive models'],['scene-voyager','Spaceflight','Spacecraft and spacesuits'],['archive','Observations','Telescope and mission images'],['paths','Expeditions','Choose a route'],['home','Solar System','Open the orbit simulator']],
 [['universe','Universe map','Browse galaxies and quasars'],['research','Project research','Methods, data and results'],['discover','Sources','Explore mission archives'],['observations','Image library','See observations and credits'],['research/pulsars','Pulsar study','Compare signal sampling'],['fieldGuide','Field guide','Controls and accuracy']]
]
const learn=[
 [
  ['expedition','Guided expedition','Follow a sequence of stops through the Solar System and deep space.','Start journey'],
  ['universe','Universe map','Select a galaxy or quasar in a survey slice. Compare its redshift and the travel time of its light.','Open survey'],
  ['milky-way','Other worlds','Find a planetary system in the catalog and compare its orbits with our own.','Search systems']
 ],[
  ['research','Project study','See how the explorer was built and compare model positions against held-out reference points.','Read study'],
  ['research/pulsars','Pulse sampling','Test how a limited number of frames changes the shape of a sharp pulse.','Run experiment'],
  ['galaxy-collision','Tidal tails','Reverse the spin of a disk and replay the encounter. Compare the shape of the resulting tails.','Change the spin']
 ]]
const questions=[
 ['How do I explore in 360°?','Drag across a model to turn it. In its full view, use two fingers or a mouse wheel to zoom. Use the 360° control for automatic rotation where available. Select the target icon to return to the original view.'],
 ['What does the moving scale mean?','The opening uses simulated light paths around a nonrotating black hole. The dark center is its shadow. The brighter side shows gas moving toward you. One Schwarzschild radius (rₛ) marks the horizon of a nonrotating black hole. The scale illustrates the approach as you scroll. It does not measure a real journey or elapsed time.'],
 ['Are planet sizes and distances accurate?','The overview enlarges planets and compresses the spaces between them. Choose the scale control on the map to compare distances. Each planet’s details give its measured diameter and orbital period.'],
 ['Which pictures are observations?','The image library gives the instrument, subject, source and credit for each observation. Some images assign visible colors to infrared or X-ray wavelengths. The rotating galaxies, pulsar and black hole are illustrations.'],
 ['Where are the exoplanets from?','The atlas includes 6,298 entries for 4,716 host names in a July 2026 snapshot of the NASA Exoplanet Archive. A catalog is a record of detections. It cannot show every planet in the Milky Way.'],
 ['How can I get smoother motion?','Use the pause button to stop automatic preview motion. In the Solar System, open rendering options and select High refresh. Maximum detail uses more pixels. The available frame rate depends on your display, browser and graphics hardware.']
]
export function guide(page,items){
 const menu=$('frontMenu'),bar=page.querySelector('.flightHead')
 let active=null
 function close(restore=false){
  if(!active)return
  menu.hidden=true;active.setAttribute('aria-expanded','false')
  if(restore)active.focus({preventScroll:true})
  active=null
 }
 for(const [i,button] of [$('directory'),$('resources'),$('miniNav')].entries()){
  button.onclick=()=>{
   const old=active;close()
   if(old===button)return
   active=button;menu.hidden=false;button.setAttribute('aria-expanded','true')
   $('menuHeading').textContent=['Explore Orrery','Resources','Menu'][i]
   $('frontLinks').innerHTML=(i===2?links.flat():links[i]).map(([key,title,sub])=>
    '<button data-'+(['planets','collection','scene-voyager','archive','paths','fieldGuide'].includes(key)?'jump':'open')+'="'+key+'"><span>'+title+'<small>'+sub+'</small></span>'+arrow+'</button>').join('')
   if(button.matches(':focus-visible'))$('frontLinks').firstElementChild.focus()
  }
 }
 $('menuClose').onclick=()=>close(true)
 page.addEventListener('pointerdown',e=>{if(!bar.contains(e.target))close()})
 page.addEventListener('focusin',e=>{if(!bar.contains(e.target))close()})
 const band=[...items].sort((a,b)=>a[0]-b[0]).map(([id,name,,color])=>
  '<button data-planet="'+id+'"><i style="--tone:'+color+'"></i>'+name+'</button>').join('')
 $('ticker').innerHTML='<div>'+band+band.replaceAll('<button','<button tabindex="-1" aria-hidden="true"')+'</div>'
 $('features').innerHTML=chapters.map(([key,tag,id,title,copy,details,label,min,max,val,unit],i)=>
  '<article class="featureRow reveal" id="scene-'+key+'"><div class="panelText"><span class="eyeline">'+tag+'</span><h3>'+title+'</h3><p>'+copy+'</p><div class="notes">'+details.map((d,n)=>'<div>'+icon([['orbit','layers','clock'],['spin','play','sliders'],['orbit','target','cube'],['solar','target','book'],['layers','compare','orbit']][i][n])+'<span>'+d+'</span></div>').join('')+'</div>'+
  '<button class="lineLink" data-open="'+id+'">'+['Explore black hole','Open pulsar','Explore Voyager','Open Milky Way','Run collision'][i]+arrow+'</button></div>'+
  '<div class="demo"><div class="stage '+key+'"><div class="art" aria-hidden="true"></div><span class="micro tagStage">'+pad(i+1)+' / 05</span><button class="openScene" data-open="'+id+'" aria-label="Open '+tag+' in 3D">'+icon('expand')+'</button></div>'+
  (label?'<label class="tune">'+label+'<input aria-label="'+tag+' '+label.toLowerCase()+'" type="range" min="'+min+'" max="'+max+'" value="'+val+'"><output class="micro">'+val+unit+'</output></label>':
  '<div id="fleetChoice"><button aria-pressed="true" data-craft="voyager">Voyager</button><button aria-pressed="false" data-craft="webb">Webb</button><button aria-pressed="false" data-craft="emu">Spacesuit</button></div>')+'</div></article>').join('')
 const library=['carina','crab','arp142','eva','xposat','vela'].map(key=>obs.find(o=>o.key===key))
 let photo=0
 function record(i){
  photo=(i+library.length)%library.length
  const o=library[photo],im=$('recordImage')
  im.src='assets/observations/'+o.file;im.alt=o.name
  $('recordName').textContent=o.name;$('recordCopy').textContent=o.caption
  $('recordCredit').textContent=o.credit
  $('recordNumber').textContent=pad(photo+1)+' / '+pad(library.length)
  $('photoView').dataset.open=$('openRecord').dataset.open='observations/'+o.key
  if(!page.classList.contains('quiet')&&page.open)im.animate([{opacity:.4,scale:1.04},{opacity:1,scale:1}],{duration:560})
 }
 $('pastRecord').onclick=()=>record(photo-1);$('nextRecord').onclick=()=>record(photo+1);record(0)
 const stats=[[8,'Solar System planets','home'],[6298,'Cataloged exoplanets','milky-way'],[112401,'Survey objects','universe'],[236,'Pulsar profiles','research/pulsars']]
 $('countGrid').innerHTML=stats.map(([n,k,id],i)=>'<button data-open="'+id+'"><small class="micro">'+pad(i+1)+'</small><b data-value="'+n+'">'+n.toLocaleString('en-US')+'</b>'+k+'</button>').join('')
 $('questions').innerHTML=questions.map(([q,a])=>'<details name="faq"><summary>'+q+'</summary><p>'+a+'</p></details>').join('')
 function plans(tab){
  $('watchPaths').setAttribute('aria-pressed',!tab);$('learnPaths').setAttribute('aria-pressed',!!tab)
  $('pathGrid').innerHTML=learn[tab].map(([id,name,copy,action],i)=>'<button data-open="'+id+'"><span class="micro">0'+(i+1)+'</span><strong>'+name+'</strong><p>'+copy+'</p><span class="goText">'+action+arrow+'</span></button>').join('')
 }
 $('watchPaths').onclick=()=>plans(0);$('learnPaths').onclick=()=>plans(1);plans(0)
 const reveal=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   reveal.unobserve(e.target);e.target.classList.add('inView')
   if(e.target===$('countGrid')&&!page.classList.contains('quiet')){
    const cells=e.target.querySelectorAll('b'),start=performance.now()
    function count(t){
     const u=page.open&&!page.classList.contains('quiet')?Math.min(1,Math.max(0,(t-start)/1150)):1
     for(const b of cells)b.textContent=Math.round((1-(1-u)**4)*Number(b.dataset.value)).toLocaleString('en-US')
     if(u<1)requestAnimationFrame(count)
    }
    requestAnimationFrame(count)
   }
  }
 },{root:page,threshold:.07})
 page.querySelectorAll('.reveal,#countGrid').forEach(el=>{
  const h=el.querySelector('h3,h2')
  if(h&&h.id!=='recordName')for(const n of [...h.childNodes])if(n.nodeType===3){
   const f=document.createDocumentFragment()
   for(const [i,word] of n.textContent.trim().split(' ').entries()){
    const span=document.createElement('span');span.className='word';span.style.setProperty('--i',i);span.textContent=word
    f.append(span,' ')
   }
   n.replaceWith(f)
  }
  reveal.observe(el)
 })
 return {close,menu,bar}
}
export const fleet={voyager:[27,'Voyager'],webb:[30,'Webb'],emu:[35,'Spacesuit']}
export function describeCraft(r,key){
 const row=r.box.closest('article'),[id,name]=fleet[key],text=row.querySelector('.panelText')
 text.querySelector('h3').textContent={voyager:'Look back from deep space.',webb:'See in infrared.',emu:'A spacecraft for one person.'}[key]
 text.querySelector('p').textContent=bodies[id][5]
 const labels={voyager:['Planetary flybys','Radio link','Flight hardware'],webb:['Infrared light','Sunshield','18 segments'],emu:['Oxygen','Cooling','Pressure']}[key]
 text.querySelectorAll('.notes span').forEach((s,i)=>s.textContent=labels[i])
 const link=text.querySelector('button')
 link.innerHTML='Explore '+name+arrow;link.dataset.open=id
 r.box.querySelector('button').dataset.open=id
 r.box.querySelector('button').setAttribute('aria-label','Open '+name+' in 3D')
}
