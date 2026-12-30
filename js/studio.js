import {approach} from './descent.js?v=16'
import {guide,describeCraft} from './guide.js?v=16'
import {bodies} from './data.js'
import {icon} from './icons.js'
import {drawBody,texture} from './render.js?v=16'
import {pulseScene} from './skyLab.js?v=16'

const items=[
 [6,'Saturn','Gas giant','#f9cf98',-.055],
 [3,'Earth','Rocky planet','#6bdcff',-.18],
 [5,'Jupiter','Gas giant','#f7b883',.04],
 [4,'Mars','Rocky planet','#fc8260',-.08],
 [8,'Neptune','Ice giant','#649bff',.05],
 [2,'Venus','Rocky planet','#ffc573',-.12],
 [7,'Uranus','Ice giant','#87ecfc',.06],
 [1,'Mercury','Rocky planet','#ccc3b8',.11]
]
const scenes=['horizon','pulsar','voyager','galaxy','pair']
const $=s=>document.getElementById(s),clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const pad=n=>String(n).padStart(2,'0')

const easing='cubic-bezier(.19,1,.22,1)'
function animate(el,steps,duration){
 if(el.animate)el.animate(steps,{duration,easing})
}
export function frontPage(launch){
 const page=$('showcase'),cv=$('featureGlobe'),c=cv.getContext('2d')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const {menu,bar,close:closeMenu}=guide(page,items)
 const flight=approach($('eventSky'))
 let paused=reduce,at=0,previous=0,frameId=0,sceneId=0,drag=null
 let spin=0,latitude=0,dx=0,dy=0,scroll=0,tx=0,ty=0,speed=0,clock=0,paint=true,lastHero=0
 let boundsDirty=true,fold=0,track=0,coverY=0,coverBottom=0,progress=0,lastRev=-1
 let jumpMotion=null
 let introDirty=true,lastIntro=-100,hx=0,hy=0,mx=0,my=0
 const sky=$('eventSky'),threshold=$('threshold'),intro=$('prologue'),scale=$('ruler'),marker=$('marker')
 sky.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5})
 sky.onpointerleave=()=>{mx=my=0}
 const previews=[]
 let selected=null,seed=21403
 const rnd=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
 const points=Array.from({length:290},()=>[rnd(),rnd(),rnd()**3])
 const dots=$('indexDots')
 dots.innerHTML=items.map(([,name],i)=>'<button aria-label="Preview '+name+'" data-slide="'+i+'">'+name+'</button>').join('')
 for(const [i,box] of [...page.querySelectorAll('.stage')].entries()){
  const input=box.parentElement.querySelector('input'),display=box.parentElement.querySelector('output')
  const r={key:scenes[i],box,holder:box.firstElementChild,visible:false,last:-1000,t:0,tilt:0,goal:0,dirty:true,yaw:0,lat:0,craft:'voyager',value:+input?.value||0}
  const btn=box.parentElement
  let held
  box.onpointerdown=e=>{
   if(held||e.target.closest('button'))return
   held={id:e.pointerId,x:e.clientX,y:e.clientY}
   box.setPointerCapture(e.pointerId);selected=r;r.held=true
  }
  box.onpointermove=e=>{
   if(held&&held.id===e.pointerId){
    r.yaw+=(e.clientX-held.x)*.012;r.lat=clamp(r.lat+(e.clientY-held.y)*.008,-1.2,1.2)
    held.x=e.clientX;held.y=e.clientY;r.dirty=true
   }else if(!paused&&!reduce){const b=box.getBoundingClientRect();r.goal=((e.clientX-b.left)/b.width-.5)*1.15}
  }
  box.onpointerup=box.onpointercancel=box.onlostpointercapture=e=>{
   if(e.pointerId===held?.id){held=null;r.held=false}
  }
  btn.onpointerenter=btn.onfocusin=()=>{selected=r}
  btn.onpointerleave=btn.onfocusout=()=>{r.goal=0;if(selected===r)selected=null}
  if(input)input.oninput=()=>{
   r.value=+input.value;r.dirty=true;r.manual=true;r.lat=0
   display.textContent=r.value+(r.key==='pair'?'%':'°')

  }
  if(r.key==='voyager')for(const b of btn.querySelectorAll('[data-craft]'))b.onclick=()=>{
   if(r.craft===b.dataset.craft)return
   r.craft=b.dataset.craft;r.yaw=0;r.lat=0;r.t=0
   for(const n of btn.querySelectorAll('[data-craft]'))n.setAttribute('aria-pressed',n===b)
   r.holder.replaceChildren();r.draw=null;r.box.classList.remove('rendered','poster');r.box.dataset.model=r.craft
   describeCraft(r,r.craft);load(r)
  }
  previews.push(r)
 }
 const watcher=new IntersectionObserver(entries=>{
  for(const e of entries){
   const r=previews.find(v=>v.box===e.target)
   r.visible=e.isIntersecting
   if(r.visible&&page.open){
    r.box.closest('article').classList.add('inView')
    if(!r.ready)load(r)
    r.dirty=true
   }
  }
 },{root:page,rootMargin:'100px'})
 async function load(r){
  const id=sceneId,holder=r.holder,key=r.key
  r.ready=true
  const craft=r.craft,live=()=>page.open&&sceneId===id&&r.craft===craft
  try{
   if(key==='voyager'){
    const m=await import('./craft.js?v=16')
    if(!live())return
    const model=await m.model(craft,{light:craft==='emu'?.36:.84},holder)
    if(!live())return
    r.draw=(now,w,h)=>model(now,1,r.t*.24+r.tilt+r.yaw,r.lat,craft==='voyager'?1.36:craft==='emu'?1.06:1.15,false)
   }else if(key==='galaxy'){
    const {makeDisk,projection}=await import('./stellar-disk.js?v=17')
    if(!live())return
    const disk=makeDisk(holder,()=>{r.dirty=true})
    r.draw=(now,w,h)=>disk.draw(projection(-.6+r.t*.055+r.tilt+r.yaw,(90-r.value)*Math.PI/180+r.lat,-.36),Math.min(w*.486,h*.542),w,h,Math.min(1.75,devicePixelRatio),r.t)
    r.dispose=()=>disk.dispose()
   }else if(key==='horizon'){
    const m=await import('./horizon.js?v=16')
    if(!live())return
    const model=m.model({target:holder,cinema:true,lens:true,running:true,flow:.55})
    r.draw=()=>model(r.t*1000,1,r.tilt+r.yaw,r.value*Math.PI/180-.151+r.lat,1.19,false)
    r.dispose=()=>model.dispose()
   }else{
    const layer=document.createElement('canvas'),ctx=layer.getContext('2d')
    holder.append(layer)
    const fit=(w,h)=>{
     const d=Math.min(devicePixelRatio,1.55,Math.sqrt(800000/(w*h)))
     if(layer.width!==Math.round(w*d)||layer.height!==Math.round(h*d)){
      layer.width=Math.round(w*d);layer.height=Math.round(h*d)
     }
     ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
    }
    if(key==='pulsar'){
     r.draw=(now,w,h)=>{
      fit(w,h)
      pulseScene(ctx,w,h,{view:clamp(r.value+r.lat*55,0,180),tilt:45,zoom:1.14,fields:true,phase:(.19+r.t*.11)%1,yaw:r.tilt+r.yaw,wide:true})
     }
    }else{
     const {encounter}=await import('./encounter.js?v=17')
     if(!live())return
     const worker=new Worker(new URL('./tides.js',import.meta.url),{type:'module'})
     const draw=encounter(holder,()=>{r.dirty=true})
     r.dispose=()=>{worker.terminate();draw.dispose()}
     worker.onmessage=({data})=>{
      worker.terminate()
      if(!live())return
      r.draw=(now,w,h)=>{
       if(!r.manual){
        const n=Math.round(14+11*Math.sin(r.t*.21))
        if(n!==r.value){
         r.value=n;const row=r.box.parentElement
         row.querySelector('input').value=n;row.querySelector('output').textContent=n+'%'
        }
       }
       draw(ctx,w,h,{preview:true,scale:Math.min(devicePixelRatio,1.55,Math.sqrt(800000/(w*h))),yaw:r.tilt+.035+r.t*.045+r.yaw,view:15+r.lat*57,phase:r.manual?r.value/100:.14+.11*Math.sin(r.t*.21),zoom:1.07},data)
      }
      r.dirty=true
     }
     worker.onerror=()=>{if(live())r.box.classList.add('poster')}
     worker.postMessage('capture')
    }
   }
   if(live())r.dirty=true
  }catch{if(live())r.box.classList.add('poster')}
 }
 function select(i,transition=true){
  at=(i+items.length)%items.length
  const [id,name,tag,color,lat]=items[at]
  spin=0;latitude=lat;speed=0;paint=true
  if(page.open&&scroll+innerHeight>coverY-230)texture(id,true)
  $('worldNote').textContent=bodies[id][5]
  $('slideNumber').textContent=pad(at+1)+' / 08'
  $('measurements').innerHTML=['Equatorial diameter','Rotation period','Orbital period'].map((label,k)=>'<div><dt>'+label+'</dt><dd>'+bodies[id][k+2]+'</dd></div>').join('')
  $('featureClass').textContent=tag;$('featureName').textContent=name
  $('enterGlobe').setAttribute('aria-label','Explore '+name+' in 3D')
  $('cover').style.setProperty('--tint',color)
  for(const b of dots.children)b.setAttribute('aria-pressed',+b.dataset.slide===at)
  if(!reduce&&!paused&&transition){
   animate(cv,[{opacity:0,transform:'scale(1.09)'},{opacity:1,transform:'scale(1)'}],850)
   animate($('featureName'),[{opacity:0,transform:'translateY(24%)'},{opacity:1,transform:'none'}],620)
  }
 }
 function setMotion(v){
  paused=v;page.classList.toggle("quiet",v);introDirty=paint=true
  const btn=$('frontMotion')
  btn.innerHTML=icon(v?'play':'pause')
  btn.title=v?'Play motion':'Pause motion'
  btn.setAttribute('aria-label',btn.title)
 }
 function drawCover(now){
  const w=cv.clientWidth,h=cv.clientHeight
  if(!(w&&h))return
  const scale=Math.min(2,Math.max(1,devicePixelRatio),Math.sqrt(3200000/(w*h)))
  if(cv.width!==Math.round(w*scale)||cv.height!==Math.round(h*scale)){
   cv.width=Math.round(w*scale);cv.height=Math.round(h*scale)
  }
  const id=items[at][0],ring=id===6,vertical=innerWidth<=840
  const x=w*(vertical?.5:ring?.728:.70)+dx*w*.025,y=h*(vertical?.259:.49)+dy*h*.033
  const r=vertical?Math.min(w*(ring?.219:.348),h*(ring?.16:.196)):Math.min(w*(ring?.15:.223),h*(ring?.35:.403))
  const pan=reduce||paused?0:clamp(scroll-coverY+innerHeight*.22,-h,h)
  c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h)
  c.save()
  c.fillStyle='#e8edf9'
  for(const [sx,sy,depth] of points){
   c.globalAlpha=.15+depth*.46
   const size=.52+depth*.96
   const drift=reduce||paused?0:clock*(.5+depth*2.8)
   const u=(sx*w+dx*depth*12+drift+w)%w,v=sy*h+dy*depth*12+pan*.035
   const streak=reduce||paused?0:Math.min(8,Math.abs(speed)*depth*2)
   c.fillRect(u,v,size+streak,size)
  }
  c.globalAlpha=1
  c.translate(x,y+pan*.038)
  const f=1+Math.min(.14,pan/h*.035)
  c.scale(f,f)
  if(ring)c.rotate(-.035+dy*.085+Math.sin(clock*.18)*.032)
  drawBody(c,id,0,0,r,spin,latitude+(ring?.055*Math.sin(clock*.38):0),true)
  c.restore()
  lastHero=now
 }
 function scrollScene(){
  if(boundsDirty){
   fold=sky.clientHeight;track=$('descent').offsetHeight-fold
   coverY=$('cover').getBoundingClientRect().top+scroll
   coverBottom=coverY+cv.clientHeight
   boundsDirty=false
  }
  if(scroll+innerHeight>coverY-230&&scroll<coverBottom)texture(items[at][0],true)
  const next=clamp(scroll/Math.max(1,track),0,1)
  if(next===1&&progress===1&&!boundsDirty)return
  progress=next
  const a=clamp(progress/.205,0,1),b=clamp((progress-.68)/.21,0,1)
  intro.style.opacity=1-a
  intro.inert=a>.82
  threshold.style.opacity=b;threshold.inert=b<.6
  if(!reduce){
   intro.style.transform='translateY('+(a*-24)+'px)'
   threshold.style.transform='translateY('+((1-b)*45)+'px)'
  }
  marker.style.top=(progress*100)+'%'
  $('radiusNow').textContent=(20**(1-progress)).toFixed(2)
  scale.style.opacity=1-clamp((progress-.69)*5,0,1)
 }
 function loop(now){
  frameId=requestAnimationFrame(loop)
  const dt=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now
  if(document.hidden)return
  // A native smooth scroll can be cancelled as focus leaves the fading
  // prologue. Keep the destination until the easing completes or input resumes.
  if(jumpMotion){
   const {from,to,start}=jumpMotion
   const u=clamp((now-start)/810,0,1)
   page.scrollTop=from+(to-from)*u*u*(3-2*u)
   if(u===1)jumpMotion=null
  }
  if(boundsDirty||introDirty)scrollScene()
  const moving=!paused&&!drag&&menu.hidden
  if(moving){
   clock+=dt
   spin+=dt*(speed+.087);speed*=Math.exp(-dt*3.7)
   const mix=1-Math.exp(-dt*5)
   dx+=(tx-dx)*mix;dy+=(ty-dy)*mix;hx+=(mx-hx)*mix;hy+=(my-hy)*mix
  }
  if(scroll<track+fold&&(progress<.97||introDirty)&&(introDirty||lastRev!==flight.revision||moving&&now-lastIntro>(window.lowPower?32:15))){
   flight.draw(clock,progress,hx,hy,reduce)
   lastRev=flight.revision;lastIntro=now
  }
  introDirty=false
  if(scroll<coverBottom&&scroll+innerHeight>coverY&&(paint||moving&&now-lastHero>15)){
   drawCover(now);paint=false
  }
  for(const r of previews){
   if(!r.visible||!r.draw)continue
   if(!r.dirty){
    if(paused)continue
    // Prioritize the hovered model. Distant cards retain their last frame.
    const bounds=r.box.getBoundingClientRect()
    if(bounds.bottom<0||bounds.top>innerHeight)continue
    if(now-r.last<(r===selected?24:selected?220:72))continue
   }
   const w=r.holder.clientWidth,h=r.holder.clientHeight
   if(!w||!h)continue
   const step=Math.min(.1,(now-r.last)/1000)
   if(!paused&&!r.held){r.t+=step;r.tilt+=(r.goal-r.tilt)*(1-Math.exp(-step*5))}
   r.last=now;r.dirty=false
   try{r.draw(now,w,h);r.box.classList.add('rendered')}catch{r.draw=null;r.box.classList.add('poster')}
  }
 }
 function jump(target){
  closeMenu()
  const y=target==='top'?0:target==='horizon'?track:$(target).getBoundingClientRect().top+page.scrollTop-bar.offsetHeight
  jumpMotion=null
  if(reduce||paused)page.scrollTop=y
  else jumpMotion={from:page.scrollTop,to:y,start:performance.now()}
 }
 $('frontMotion').onclick=()=>setMotion(!paused)
 $('prevGlobe').onclick=()=>select(at-1)
 $('nextGlobe').onclick=()=>select(at+1)
 $('enterGlobe').onclick=()=>enter(items[at][0])
 $('scrollNext').onclick=()=>jump('horizon')
 for(const event of ['wheel','pointerdown','touchstart','keydown']){
  page.addEventListener(event,()=>{jumpMotion=null},{passive:true})
 }
 page.onscroll=()=>{
  const next=page.scrollTop
  if(menu.hidden&&Math.abs(next-scroll)>1)bar.classList.toggle('recede',next>scroll&&next>98)
  scroll=next;paint=introDirty=true
 }
 page.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.open){enter(/^\d+$/.test(d.open)?+d.open:d.open);return}
  if(d.slide!=null)select(+d.slide)
  if(d.planet){select(items.findIndex(([id])=>id===+d.planet));jump('planets')}
  if(d.jump)jump(d.jump)
  if(b.hasAttribute('data-top'))jump('top')
 }
 page.onkeydown=e=>{
  if(!menu.hidden||e.target.matches('input,summary,select'))return
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&scroll<coverBottom+160&&scroll+innerHeight>coverY){
   e.preventDefault();select(at+(e.key==='ArrowLeft'?-1:1))
  }else if(e.key===' '&&e.target===cv){e.preventDefault();setMotion(!paused)}
 }
 page.oncancel=e=>{e.preventDefault();if(!menu.hidden)closeMenu(true);else enter('home')}
 cv.onpointerdown=e=>{
  if(drag)return
  cv.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId};speed=0
 }
 cv.onpointermove=e=>{
  const b=cv.getBoundingClientRect()
  tx=(e.clientX-b.left)/b.width-.5;ty=(e.clientY-b.top)/b.height-.5
  if(!drag||e.pointerId!==drag.id)return
  const turn=(e.clientX-drag.x)*.008
  spin-=turn;latitude=clamp(latitude-(e.clientY-drag.y)*.006,-1.53,1.53)
  speed=clamp(-turn*1000/Math.max(12,e.timeStamp-drag.t),-4,4)
  drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;paint=true
 }
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null}
 cv.onpointerleave=()=>{tx=ty=0}
 const resize=new ResizeObserver(()=>{paint=boundsDirty=introDirty=true;for(const r of previews)r.dirty=true})
 resize.observe(page);resize.observe(cv);resize.observe(sky)
 window.addEventListener('orrerytexture',()=>{paint=true})
 function hide(){
  if(!page.open)return
  jumpMotion=null;closeMenu();selected=null;page.close();cancelAnimationFrame(frameId);watcher.disconnect();sceneId++
  for(const r of previews){
   r.dispose?.();r.holder.replaceChildren();r.ready=r.visible=false;r.dispose=r.draw=null
   r.box.classList.remove('rendered','poster')
  }
  flight.release();cv.width=cv.height=1
 }
 function enter(id){
  // Keep one history entry for the atlas, including the section the visitor left.
  history.replaceState({atlasScroll:page.scrollTop},'','#/start')
  history.pushState(null,'','#/home')
  hide()
  launch(id)
  if(!reduce&&!paused){
   const view=$(typeof id==='string'&&id!=='home'?'science':'space')
   animate(view,[{opacity:.3,transform:'scale(1.045)'},{opacity:1,transform:'none'}],730)
  }
 }
 function open(resume=0){
  if(page.open)return
  page.showModal()
  page.querySelector('h1').focus({preventScroll:true})
  document.documentElement.classList.remove('arriving')
  page.scrollTop=scroll=resume;drag=null;bar.classList.remove("recede");boundsDirty=introDirty=true;scrollScene()
  if(location.hash)history.replaceState(null,'','#/start')
  setMotion(paused);select(at,false)
  for(const r of previews)watcher.observe(r.box)
  previous=performance.now();loop(previous)
 }
 return {open,hide}
}
