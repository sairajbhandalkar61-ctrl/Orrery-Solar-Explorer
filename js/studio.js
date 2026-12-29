import {icon} from './icons.js'
import {drawBody,texture} from './render.js?v=13'
import {pulseScene} from './skyLab.js?v=13'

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
const scenes=[
 ['horizon','Black hole','Gravity and light',14],
 ['voyager','Voyager','Spacecraft',27],
 ['pulsar','Pulsar','Neutron star','pulsar/view'],
 ['galaxy','Milky Way','Stellar atlas','milky-way/view'],
 ['pair','Galaxy collision','Gravity simulation','galaxy-collision/view']
]
const destinations=[['home','Solar System'],['milky-way/view','Milky Way'],['universe','Universe map'],['expedition','Expedition'],['observations','Telescope images'],['research','Research']]
const $=s=>document.getElementById(s),clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const pad=n=>String(n).padStart(2,'0')
const arrow='<span class="lean" aria-hidden="true">↗</span>'
const easing='cubic-bezier(.19,1,.22,1)'
function animate(el,steps,duration){
 if(el.animate)el.animate(steps,{duration,easing})
}
export function frontPage(launch){
 const page=$('showcase'),menu=$('frontMenu'),cv=$('featureGlobe'),c=cv.getContext('2d')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let paused=reduce,at=0,previous=0,frameId=0,sceneId=0,drag=null
 let spin=0,latitude=0,dx=0,dy=0,scroll=0,tx=0,ty=0,speed=0,clock=0,paint=true,lastHero=0
 const previews=[]
 let selected=null,seed=21403
 const rnd=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
 const points=Array.from({length:290},()=>[rnd(),rnd(),rnd()**3])
 const dots=$('indexDots')
 dots.innerHTML=items.map(([,name],i)=>'<button aria-label="Preview '+name+'" data-slide="'+i+'"><span>'+pad(i+1)+'</span></button>').join('')
 $('frontLinks').innerHTML=destinations.map(([id,name],i)=>'<button data-open="'+id+'"><small>'+pad(i+1)+'</small>'+name+arrow+'</button>').join('')
 $('features').innerHTML=scenes.map(([key,name,tag,id])=>
  '<button class="sceneLink" data-open="'+id+'"><span class="stage '+key+'" aria-hidden="true"><span class="art"></span><span class="openScene">'+arrow+'</span></span><span class="cardMeta"><span>'+name+'</span><small>'+tag+'</small></span></button>').join('')
 for(const [i,box] of [...page.querySelectorAll('.stage')].entries()){
  const r={key:scenes[i][0],box,holder:box.firstElementChild,visible:false,last:-1000,t:0,tilt:0,goal:0,dirty:true}
  const btn=box.parentElement
  btn.onpointermove=e=>{if(!paused&&!reduce){const b=btn.getBoundingClientRect();r.goal=((e.clientX-b.left)/b.width-.5)*1.6}}
  btn.onpointerenter=btn.onfocus=()=>{selected=r}
  btn.onpointerleave=btn.onblur=()=>{r.goal=0;if(selected===r)selected=null}
  previews.push(r)
 }
 const watcher=new IntersectionObserver(entries=>{
  for(const e of entries){
   const r=previews.find(v=>v.box===e.target)
   r.visible=e.isIntersecting
   if(r.visible&&page.open){
    r.box.parentElement.classList.add('arrived')
    if(!r.ready)load(r)
    r.dirty=true
   }
  }
 },{root:page,rootMargin:'100px'})
 async function load(r){
  const id=sceneId,holder=r.holder,key=r.key
  r.ready=true
  const live=()=>page.open&&sceneId===id
  try{
   if(key==='voyager'){
    const m=await import('./craft.js')
    if(!live())return
    const model=await m.model('voyager',{light:.9},holder)
    if(!live())return
    r.draw=(now,w,h)=>model(now,1,r.t*.23+r.tilt,.01,1.18,false)
   }else if(key==='galaxy'){
    const {makeDisk,projection}=await import('./stellar-disk.js')
    if(!live())return
    const disk=makeDisk(holder,()=>{r.dirty=true})
    r.draw=(now,w,h)=>disk.draw(projection(-.6+r.t*.055+r.tilt,.77+.13*Math.sin(r.t*.2),-.36),Math.min(w*.49,h*.65),w,h,Math.min(1.75,devicePixelRatio),r.t)
    r.dispose=()=>disk.dispose()
   }else if(key==='horizon'){
    const m=await import('./horizon.js')
    if(!live())return
    const model=m.model({target:holder,cinema:true,lens:true,running:true,flow:.55})
    r.draw=()=>model(r.t*1000,1,r.tilt,0,1.22,false)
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
      pulseScene(ctx,w,h,{view:65,tilt:45,zoom:1.16,fields:true,phase:(.19+r.t*.11)%1,yaw:r.tilt,wide:true})
     }
    }else{
     const {encounter}=await import('./encounter.js')
     if(!live())return
     const worker=new Worker(new URL('./tides.js',import.meta.url),{type:'module'})
     const draw=encounter(holder,()=>{r.dirty=true})
     r.dispose=()=>{worker.terminate();draw.dispose()}
     worker.onmessage=({data})=>{
      worker.terminate()
      if(!live())return
      r.draw=(now,w,h)=>{
       fit(w,h)
       draw(ctx,w,h,{yaw:r.tilt-.26+r.t*.045,view:21,phase:.17+.09*Math.sin(r.t*.21),zoom:1.42},data)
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
  texture(id,true)
  $('featureClass').textContent=tag;$('featureName').textContent=name
  $('enterGlobe').setAttribute('aria-label','Explore '+name+' in 3D')
  $('cover').style.setProperty('--tint',color)
  for(const b of dots.children)b.setAttribute('aria-pressed',+b.dataset.slide===at)
  if(!reduce&&transition){
   animate(cv,[{opacity:0,transform:'scale(1.09)'},{opacity:1,transform:'scale(1)'}],850)
   animate($('featureName'),[{opacity:0,transform:'translateY(24%)'},{opacity:1,transform:'none'}],620)
  }
 }
 function setMotion(v){
  paused=v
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
  const id=items[at][0],ring=id===6,vertical=w<h*1.18
  const x=w*(vertical?.502:ring?.702:.673)+dx*w*.025,y=h*(vertical?.368:.474)+dy*h*.033
  const r=vertical?Math.min(w*(ring?.222:.405),h*(ring?.202:.30)):Math.min(w*(ring?.165:.263),h*(ring?.37:.442))
  c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h)
  c.save()
  c.fillStyle='#e8edf9'
  for(const [sx,sy,depth] of points){
   c.globalAlpha=.15+depth*.46
   const size=.52+depth*.96
   c.fillRect(sx*w+dx*depth*12,sy*h+dy*depth*12+scroll*.04,size,size)
  }
  c.globalAlpha=1
  c.translate(x,y+scroll*.12)
  const f=1+Math.min(.14,scroll/h*.18)
  c.scale(f,f)
  if(ring)c.rotate(-.035+dy*.085+Math.sin(clock*.18)*.032)
  drawBody(c,id,0,0,r,spin,latitude+(ring?.055*Math.sin(clock*.38):0),true)
  c.restore()
  lastHero=now
 }
 function loop(now){
  frameId=requestAnimationFrame(loop)
  const dt=Math.min(.1,(now-previous)/1000);previous=now
  if(document.hidden||menu.open)return
  const moving=!paused&&!drag
  if(moving){
   clock+=dt
   spin+=dt*(speed+.087);speed*=Math.exp(-dt*3.7)
   dx+=(tx-dx)*(1-Math.exp(-dt*5));dy+=(ty-dy)*(1-Math.exp(-dt*5))
  }
  if(scroll<innerHeight&&(paint||moving&&now-lastHero>15)){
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
   if(!paused){r.t+=step;r.tilt+=(r.goal-r.tilt)*(1-Math.exp(-step*5))}
   r.last=now;r.dirty=false
   try{r.draw(now,w,h);r.box.classList.add('rendered')}catch{r.draw=null;r.box.classList.add('poster')}
  }
 }
 function closeMenu(){
  if(menu.open)menu.close()
  $('directory').setAttribute('aria-expanded','false')
 }
 $('directory').onclick=()=>{
  menu.showModal();$('directory').setAttribute('aria-expanded','true')
 }
 menu.oncancel=e=>{e.preventDefault();closeMenu()}
 menu.onclick=e=>{if(e.target===menu)closeMenu()}
 $('menuClose').onclick=closeMenu
 $('frontMotion').onclick=()=>setMotion(!paused)
 $('prevGlobe').onclick=()=>select(at-1)
 $('nextGlobe').onclick=()=>select(at+1)
 $('enterGlobe').onclick=()=>enter(items[at][0])
 $('scrollNext').onclick=()=>page.scrollTo({top:$('collection').offsetTop,behavior:reduce?'instant':'smooth'})
 page.onscroll=()=>{scroll=page.scrollTop;paint=true}
 page.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.open)enter(/^\d+$/.test(b.dataset.open)?+b.dataset.open:b.dataset.open)
  if(b.dataset.slide!=null)select(+b.dataset.slide)
  if(b.hasAttribute('data-top'))page.scrollTo({top:0,behavior:reduce?'instant':'smooth'})
 }
 page.onkeydown=e=>{
  if(menu.open)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();select(at+(e.key==='ArrowLeft'?-1:1))
  }else if(e.key===' '&&e.target===cv){e.preventDefault();setMotion(!paused)}
 }
 page.oncancel=e=>{e.preventDefault();enter('home')}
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
 const resize=new ResizeObserver(()=>{paint=true;for(const r of previews)r.dirty=true})
 resize.observe(page)
 window.addEventListener('orrerytexture',()=>{paint=true})
 function hide(){
  if(!page.open)return
  closeMenu();selected=null;page.close();cancelAnimationFrame(frameId);watcher.disconnect();sceneId++
  for(const r of previews){
   r.dispose?.();r.holder.replaceChildren();r.ready=r.visible=false;r.dispose=r.draw=null
   r.box.classList.remove('rendered','poster')
  }
  cv.width=cv.height=1
 }
 function enter(id){
  hide()
  launch(id)
  if(!reduce){
   const view=$(typeof id==='string'&&id!=='home'?'science':'space')
   animate(view,[{opacity:.3,transform:'scale(1.045)'},{opacity:1,transform:'none'}],730)
  }
 }
 function open(){
  if(page.open)return
  page.showModal()
  page.querySelector('h1').focus({preventScroll:true})
  document.documentElement.classList.remove('arriving')
  page.scrollTop=scroll=0;drag=null
  if(location.hash)history.replaceState(null,'','#/start')
  setMotion(paused);select(at,false)
  for(const r of previews)watcher.observe(r.box)
  previous=performance.now();loop(previous)
 }
 return {open,hide}
}
