import {setupObserve} from './features/observe.js'
import {$,load,save,badge,download} from './features/ui.js'
import {drawBody,texture} from './render.js'
import {icon} from './icons.js'
const modes={home:'Orrery',sandbox:'N-Body Sandbox',weather:'Space Weather',roche:'Roche Lab',missions:'Missions',eclipse:'Surface Eclipse',mail:'Send a signal to Mars',pulse:'Photon pulse',studio:'Planet Studio',birthday:'Cosmic birthday',flight:'Pilot mode',history:'Universe time machine',art:'Orbit Art',passport:'Explorer Passport',nova:'NOVA guide'}
const bundles={mail:'signals',pulse:'signals',sandbox:'sandbox',roche:'roche',studio:'studio',weather:'weather',missions:'missions',eclipse:'eclipse',flight:'flight',birthday:'creative',art:'creative',passport:'creative',history:'creative',nova:'nova'}
const glyph=['solar','orbit','spin','tilt','route','target']
const primary=Object.keys(modes).slice(0,6)
const dock=primary.map((id,i)=>'<button data-mode="'+id+'">'+icon(glyph[i])+'<span>'+modes[id]+'</span></button>').join('')
export const modeItems=(q='')=>Object.entries(modes).filter(([id,v])=>id!=='home'&&(!q||((id+v+(id==='mail'?'marsmail':'')).toLowerCase().replace(/[^a-z]/g,'').includes(q)))).map(([id,title])=>'<button class="item short" data-mode="'+id+'">'+icon('orbit')+title+'</button>').join('')
const low=Date.UTC(1800,0,1),high=Date.UTC(2051,0,1)-1
export function decode(hash){
 if(!hash.startsWith('#/v2/')||hash.length>2400)return null
 try{
  const p=JSON.parse(decodeURIComponent(hash.slice(5)))
  if(!Object.hasOwn(modes,p.id)||!Number.isSafeInteger(p.date)||p.date<low||p.date>high||!Number.isInteger(p.seed)||p.seed<0||p.seed>4294967295)return null
  if(!Array.isArray(p.pose)||p.pose.length!==6||!p.pose.every(x=>Number.isFinite(x)&&Math.abs(x)<5000)||p.pose[4]<.42||p.pose[4]>8||![0,1].includes(p.pose[5]))return null
  if(!Number.isInteger(p.scenario)||p.scenario<0||p.scenario>12||!Number.isInteger(p.fx)||p.fx<0||p.fx>3)return null
  if(typeof p.id!=='string'||Object.keys(p).some(k=>!['id','date','pose','seed','scenario','fx','settings','roche'].includes(k)))return null
  if(p.roche){
   const a=p.roche
   if(p.id!=='roche'||!Array.isArray(a)||a.length!==4||!a.every(Number.isFinite)||a[0]<.2||a[0]>10||a[1]<10||a[1]>3000||a[2]<1||a[2]>6||![0,1,2].includes(a[3]))return null
  }
  if(p.settings){
   const a=p.settings
   if(p.id!=='sandbox'||typeof a!=='object'||Object.keys(a).sort().join()!=='body,gravity,mass,remove,velocity'||
    ![a.mass,a.velocity,a.gravity].every(Number.isFinite)||a.mass<.1||a.mass>3||a.velocity<0||a.velocity>2||a.gravity<.1||a.gravity>3||
    !Number.isInteger(a.body)||a.body<1||a.body>8||typeof a.remove!=='boolean')return null
  }
  return p
 }catch{return null}
}
const choices=['Auto','Battery Saver','Balanced','High']
export function qualityMenu(){
 return '<label class="orbitMethod">Rendering quality<select aria-label="Rendering quality" id="qualityPreset">'+choices.map((n,i)=>'<option value="'+i+'" '+(i===quality?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
}
let quality=0
export function setup(api){
 const {state:s,view,open,close,head,notify,show,actions}=api
 const sheet=$('experiment'),body=$('controls'),stage=$('stage'),more=$('more')
 let active='',saved=null,instance,owner,gen=0,clock,shareState,elapsed=0,slow=0,fast=0,audio=null,fx=0,paintOverlay,drag

 function setQuality(i){
  quality=choices[i]?i:0;save('quality',quality)
  document.body.classList.toggle('glassEffects',quality===3);window.lowPower=quality===1;window.maxDetail=quality===3;window.fastDisplay=quality<2
  window.dispatchEvent(new Event('resize'));slow=fast=0
 }
 setQuality(load('quality',0))
 document.addEventListener('change',e=>{if(e.target.id==='qualityPreset'){setQuality(+e.target.value);api.syncSpeed()}})
 $('modes').innerHTML=dock
 $('currentMode').onclick=e=>{e.stopPropagation();menu()}
 const observe=setupObserve(api,{audible:()=>!!audio,disablePlanetWells:()=>{if(fx&1){fx&=~1;overlays()}}})
 document.body.classList.add('railOff')
 $('rail').innerHTML=icon('layers')+' Shortcuts'
 $('rail').onclick=()=>{const v=document.body.classList.toggle('railOff');$('rail').setAttribute('aria-expanded',!v)}
 $('dismiss').onclick=()=>{save('dismiss',true);$('invite').hidden=true}
 $('invite').hidden=!!load('dismiss',false)
 const button=(id,title)=>'<button class="item short" data-util="'+id+'">'+title+'</button>'
 function menu(){
  open('more',head('Explore Orrery')+'<div class="modeGrid">'+dock+'</div><div class="quick">'+['mail','pulse','nova','passport','art','birthday','history','studio','flight'].map(k=>'<button class="soft" data-mode="'+k+'">'+modes[k]+'</button>').join('')+'</div>'+
   '<h3>View and time</h3><div class="quick">'+['layers','camera','speed','now','tour','scale','screen'].map((k,i)=>'<button class="soft" data-act="'+k+'">'+['Layers','Camera','Speed','Now','Tour','Scale','Fullscreen'][i]+'</button>').join('')+'</div>'+qualityMenu()+
   button('observe','Observe · map controls and telemetry')+button('grid',(fx&1?'✓ ':'')+'Planetary gravity grid')+button('vector',(fx&2?'✓ ':'')+'Earth velocity & axes')+
   '<p class="hint">The grid shows softened potential with exaggerated wells. The arrow shows Earth’s direction of travel, enlarged for visibility.</p>'+
   button('audio',audio?'Mute orbital tones':'Enable orbital sonification')+
   (audio?'<label class="orbitMethod">Volume<input id="toneVolume" type="range" min="0" max="100" value="'+audio.volume+'"></label>':'')+
   button('share','Copy deep link')+button('photo','Capture postcard')+button('hide','Hide UI')+
   '<div class="quick"><button class="soft" data-act="flights">Trajectories</button><button class="soft" data-act="compare">Compare</button><button class="soft" data-act="help">Help</button></div>','center')
  if($('toneVolume'))$('toneVolume').oninput=e=>audio.volume=+e.target.value
 }
 more.onclick=menu;$('tools2').onclick=menu
 function tools(id){
  if(id==='observe')return observe.panel()
  if(id==='share')return share()
  if(id==='grid'||id==='vector'){
   fx^=id==='grid'?1:2;overlays();close();return
  }
  if(id==='hide'){document.body.classList.add('clean');$('unhide').hidden=false}
  if(id==='audio'){
   if(audio){audio.stop();audio=null}
   else if(window.AudioContext)import('./features/overlays.js').then(m=>{if(!active&&!audio)audio=m.tones(s,view)}).catch(()=>notify('Audio unavailable'))
   else notify('Audio unavailable')
  }
  if(id==='photo'){
   open('photo',head('Capture postcard')+'<label class="orbitMethod">Exposure<input id="exposure" type="range" min="50" max="180" value="100"></label><label class="orbitMethod">Bloom<input id="bloom" type="range" min="0" max="60" value="8"></label><label class="orbitMethod">Label<input id="stamp" type="checkbox" checked></label><button class="item" data-util="png">Save scene PNG</button><button class="item" data-util="portrait">Save 9∶16 wallpaper</button><button class="item" data-mode="art">Orbit Art</button>','center');return
  }
  if(['png','portrait'].includes(id))capture(id==='portrait',$('stamp').checked,+$('exposure').value,+$('bloom').value)
  close()
 }
 function overlays(){
  if(fx&1)observe.planetWells()
  if(!fx){s.overlay=null;view.refresh();return}
  import('./features/overlays.js').then(m=>{paintOverlay=m.overlays;s.overlay=fx?(...args)=>paintOverlay(fx,...args):null;view.refresh()})
 }
 function capture(portrait=false,stamp=true,exposure=100,bloom=0){
  const out=document.createElement('canvas'),c=out.getContext('2d')
  const factor=Math.min(window.maxDetail?3840:window.lowPower?1440:2400,Math.max(1920,Math.max(innerWidth,innerHeight)*devicePixelRatio))/Math.max(innerWidth,innerHeight)
  const w=out.width=portrait?1080:Math.round(innerWidth*factor),h=out.height=portrait?1920:Math.round(innerHeight*factor)
  c.fillStyle='#000';c.fillRect(0,0,w,h)
  const k=Math.min(w/innerWidth,h/innerHeight),dx=(w-innerWidth*k)/2,dy=(h-innerHeight*k)/2
  if(exposure!==100)c.filter='brightness('+exposure+'%)'
  if(!$('planetGPU').hidden){view.refresh();view.frame(performance.now())}
  for(const layer of document.querySelectorAll('#space>canvas:not([hidden])')){
   if(layer.id==='planetGPU'){
    const r=layer.getBoundingClientRect()
    c.drawImage(layer,dx+r.x*k,dy+r.y*k,r.width*k,r.height*k);continue
   }
   c.drawImage(layer,dx,dy,innerWidth*k,innerHeight*k)
  }
  if(bloom){c.filter='blur(10px)';c.globalCompositeOperation='screen';c.globalAlpha=bloom/100;c.drawImage(out,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
  c.filter='none'
  if(stamp){c.fillStyle='#fff';c.font='500 '+Math.round(w*.02)+'px Roboto';c.fillText('ORRERY    /    '+(modes[active]||'Solar System')+(active==='birthday'?'':'    /    '+new Date(clock?.epoch??s.date).toISOString().slice(0,10)),w*.04,h-w*.04)}
  const id=active||'home'
  out.toBlob(blob=>{if(blob){download('Orrery.png',blob);badge('photo-'+id)}else notify('Unable to save this image. Try Battery Saver.')})
 }
 $('unhide').onclick=()=>{document.body.classList.remove('clean');$('unhide').hidden=true}
 function share(){
  const o=view.pose(),p={id:active||'home',date:Math.round(clock?.epoch??s.date),pose:[o.yaw,o.elev,o.x,o.y,o.z,+o.displayScale],seed:shareState?.seed??2077,scenario:shareState?.scenario||0,fx}
  if(active==='birthday')return
  if(shareState?.settings)p.settings=shareState.settings
  if(shareState?.roche)p.roche=shareState.roche
  const url=location.href.split('#')[0]+'#/v2/'+encodeURIComponent(JSON.stringify(p))
  $('shareURL').value=url;$('linkInfo').textContent=modes[p.id]+' · '+new Date(p.date).toISOString()+' · starting view only'
  $('shareBox').showModal();$('shareURL').select()
 }
 $('copyScene').onclick=async()=>{try{await navigator.clipboard.writeText($('shareURL').value);$('shareBox').close();notify('Link copied')}catch{$('shareURL').select();$('linkInfo').textContent='Select the link and copy it manually.'}}
 function release(){
  gen++;owner?.abort();instance?.exit?.();instance=null;owner=null;drag=null;stage.onpointerdown=stage.onpointermove=stage.onpointerup=stage.onwheel=null;body.replaceChildren()
  s.experiment=null;view.refresh()
 }
 function leave(fromHistory=false){
  release();if(!saved)return
  const snap=saved;active='';saved=null;clock=null;shareState=null
  sheet.hidden=stage.hidden=true;document.body.classList.remove('testing');$('space').inert=false
  Object.assign(s,snap.props);view.setPose(snap.camera);api.rotation(snap.spin);api.sync()
  if(snap.selected>=0){show(snap.selected);view.restore(snap.previous);s.zoom=snap.previous.zoom}
  else if(!fromHistory)history.replaceState(null,'',snap.url)
  for(const el of document.querySelectorAll('[data-mode]'))el.classList.toggle('chosen',el.dataset.mode==='home')
  snap.trigger?.focus?.({preventScroll:true})
 }
 function launch(id,opt={}){
  if(id==='home'){leave();close();return}
  if(!Object.hasOwn(bundles,id))return
  close(false)
  const selected=s.index,previous=view.snapshot()
  if(selected>=0)api.backHome()
  if(!saved){
   saved={selected,previous,trigger:document.activeElement,url:location.hash.startsWith('#/v2/')?'#/home':location.hash||'#/home',spin:api.spin(),camera:view.pose(),props:{playing:s.playing,date:s.date,rate:s.rate,follow:s.follow,auto:s.auto,group:s.group,flags:{...s.flags}}}
   if(!opt.shared)history.pushState({mode:id},'',location.hash||'#/home')
  }
  release();active=id
  const version=gen;owner=new AbortController()
  audio?.stop();audio=null;api.rotation(false);s.playing=false;s.follow=-1
  clock={epoch:opt.date??saved.props.date,seconds:0,playing:false,rate:1}
  shareState={seed:opt.seed??2077,scenario:opt.scenario??0}
  elapsed=0
  document.body.classList.add('testing');$('space').inert=true
  sheet.hidden=stage.hidden=false;sheet.classList.remove('tall')
  $('modeTitle').textContent=modes[id];$('shareExperiment').hidden=!['mail','pulse','sandbox','roche','eclipse','missions'].includes(id)
  $('modeType').textContent='Simulation';$('exitMode').focus({preventScroll:true})
  for(const el of document.querySelectorAll('[data-mode]'))el.classList.toggle('chosen',el.dataset.mode===id)
  body.textContent='Loading '+modes[id]+'…'
  s.experiment=()=>{}
  const wrap=document.createElement('div');wrap.className='labBody'
  import('./features/'+bundles[id]+'.js').then(m=>{
   if(gen!==version)return
   body.replaceChildren(wrap);body.scrollTop=0
   const context={id,s,body:wrap,stage,signal:owner.signal,clock,params:shareState,opts:opt,notify,launch,leave,capture,show:i=>{leave();show(i)},go:(key,arg)=>{leave();api.go(key,arg)},drawBody,texture,kind:t=>$('modeType').textContent=t}
   instance=m.enter(context)
   function fit(){
    const b=stage.getBoundingClientRect()
    drag={x:b.x,y:b.y,w:b.width,h:b.height}
   }
   fit();const ro=new ResizeObserver(fit);ro.observe(stage);owner.signal.addEventListener('abort',()=>ro.disconnect())
   s.experiment=c=>{if(!drag||!instance)return
    c.translate(drag.x,drag.y);instance.draw(c,drag.w,drag.h,elapsed)
   }
  }).catch(e=>{if(version===gen){console.error(e);body.textContent='This view could not load. Close and retry.'}})
 }
 $('exitMode').onclick=()=>leave()
 $('shareExperiment').onclick=share
 $('snapMode').onclick=()=>sheet.classList.toggle('tall')
 $('modeShot').onclick=()=>capture()
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.mode)launch(b.dataset.mode,{encounter:b.hasAttribute('data-encounter')})
  if(b.dataset.util)tools(b.dataset.util)
 })
 window.addEventListener('popstate',()=>{if(saved)leave(true);else if(!$('panel').hidden)close()})
 new MutationObserver(()=>{if(audio&&!$('science').hidden){audio.stop();audio=null}}).observe($('science'),{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){audio?.stop();audio=null}slow=fast=0})
 document.addEventListener('keydown',e=>{
  if($('shareBox').open){e.stopImmediatePropagation();return}
  if(e.key==='Escape'&&!$('unhide').hidden){$('unhide').click();e.stopImmediatePropagation();return}
  if(!active)return
  if(e.key==='Tab'){
   const targets=[...sheet.querySelectorAll('button,input,select,summary,a')].filter(n=>n.offsetWidth&&!n.disabled)
   if(e.shiftKey&&document.activeElement===targets[0]){e.preventDefault();targets.at(-1)?.focus()}
   if(!e.shiftKey&&document.activeElement===targets.at(-1)){e.preventDefault();targets[0]?.focus()}
  }
  e.stopImmediatePropagation()
  if(e.key==='Escape')leave()
  else if(!e.target.matches('input,select,button,textarea'))instance?.key?.(e)
 },true)
 function update(dt){
  if(document.hidden)return false
  if(quality===0&&dt>0&&dt<200){
   slow=dt>26?slow+dt:Math.max(0,slow-dt*.4)
   fast=dt<19?fast+dt:0
   if(!window.lowPower&&slow>2200||window.lowPower&&fast>8500){window.lowPower=!window.lowPower;slow=fast=0;window.dispatchEvent(new Event('resize'))}
  }
  if((s.index>=0||!$('replay').hidden||!$('observatory').hidden)&&audio){audio.stop();audio=null}
  audio?.update()
  if(!active){observe.update();return false}
  const d=Math.min(.12,dt*.001)
  elapsed+=d
  if(instance)instance.update?.(d,elapsed)
  return true
 }
 if(location.hash.startsWith('#/v2/')){
  const p=decode(location.hash)
  if(p){
   const [yaw,elev,x,y,z,m]=p.pose;api.spacing(!!m);view.setPose({yaw,elev,x,y,z,displayScale:!!m});s.date=p.date;s.playing=false;fx=p.fx;overlays();api.sync()
   if(p.id!=='home')launch(p.id,{...p,shared:true})
  }else{history.replaceState(null,'','#/home');notify('Invalid experiment link. Returned to Orrery.')}
 }
 return {update,launch,visit:i=>{if(i>0&&i<9)badge('visit-'+i)}}
}
