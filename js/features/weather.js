import {feeds,read,gLevel,stale} from './noaa.js'
import {$,label,dot,how} from './ui.js'
import {random,TAU} from './math.js'
export function enter({body,signal,drawBody,kind,s}){
 const cache={},rand=random(23),wind=Array.from({length:260},()=>[rand(),rand(),rand()])
 let storm=false,near=false,last=-60,loading=false,displayKp=0
 kind('NOAA · Space Weather')
 body.innerHTML='<button class="primary" id="night">Focus Earth nightside</button><button aria-pressed="false" id="storm">Simulate G5 storm</button><div id="weatherData" class="readout" aria-live="polite">Checking independent NOAA feeds…</div><p id="weatherNote"></p><button id="refreshData">Refresh data</button>'+
 how('Kp is a three-hour geomagnetic index. G1 to G5 are estimated from Kp 5 to 9. The northern display samples the forecast grid every 2° in longitude. Missing pixels are omitted. The oval fallback is an estimate. Wind dots and the bow shock illustrate flow. A high Kp does not establish a CME launch.','https://www.spaceweather.gov/noaa-scales-explanation','NOAA scales')+
 '<div class="group">'+Object.entries(feeds).map(([key,url])=>'<a href="'+url+'" target="_blank" rel="noopener">'+key+' feed</a>').join('')+'</div>'+
 '<details><summary>Observatory</summary>'+[['ISS tracker','https://spotthestation.nasa.gov/'],['Close approaches','https://cneos.jpl.nasa.gov/ca/'],['Meteor calendar','https://www.imo.net/'],['Launch schedule','https://www.nasa.gov/events/'],['Astronomy picture','https://apod.nasa.gov/']].map(([t,u])=>'<p><a target="_blank" rel="noopener" href="'+u+'">'+t+'</a></p>').join('')+'<button data-mode="eclipse">Eclipse replay</button></details>'
 function refresh(){
  displayKp=storm?9:cache.kp?.value?.value??0
  kind(storm?'Simulation · G5':'NOAA · Space weather')
  $('storm').textContent=storm?'Restore NOAA readings':'Simulate G5 storm';$('storm').setAttribute('aria-pressed',storm)
  $('weatherData').textContent=storm?'Synthetic Kp 9 · G5\nIllustrative shock front. No live readings shown.':Object.keys(feeds).map(key=>{
   let row=cache[key],m=row?.value
   if(!row)return key+' · Checking…'
   if(!m)return key+' · Unavailable'
   const mode=row.offline?'Offline example':row.failures||stale(key,m,Date.now())?'Stale':key==='aurora'?'Forecast':'Observed'
   const status=mode+' · '+new Date(m.time).toISOString().slice(0,16).replace('T',' ')+' UTC'
   if(key==='kp')return status+'\nKp '+m.value+' · '+(gLevel(m.value)?'G'+gLevel(m.value):'Below G1')
   if(key==='wind')return status+'\n'+m.source+' · '+m.speed+' km/s\n'+m.density+' protons/cm³'
   return status+'\nOVATION for '+new Date(m.forecast).toISOString().slice(0,16).replace('T',' ')+' UTC'
  }).join('\n\n')
  $('weatherNote').textContent=!storm&&cache.aurora?.value?'OVATION forecast · northern polar view, 0° at top, east clockwise.':'Illustration · estimated auroral oval. Offline examples are from different times.'
 }
 async function update(){
  if(loading)return
  loading=true
  await Promise.all(Object.keys(feeds).map(async key=>{
   const entry=await read(key,signal)
   if(signal.aborted)return
   cache[key]=entry;refresh()
  }))
  loading=false
 }
 $('refreshData').onclick=update
 $('night').onclick=()=>{near=!near;$('night').textContent=near?'Show solar wind':'Focus Earth nightside'}
 $('storm').onclick=()=>{storm=!storm;refresh()}
 return {update(dt,t){if(t-last>=30){last=t;update()}},draw(c,w,h,t){
  if(s.reduced)t=1
  const x=w*(near?.5:.59),y=h*.49,r=Math.min(w,h)*(near?.36:.244)
  if(!near){
   c.fillStyle='#ffce8088'
   for(const [u,v,q] of wind){const xx=(u+t*.16)%1*w,dy=(v-.5)*h;if(xx<x-r*1.5+dy*dy/r*.48)c.fillRect(xx,y+dy,3+3*q,1.4)}
   c.strokeStyle='#8be9fd66';c.beginPath();c.moveTo(x+r*1.1,y-r*2.2);c.quadraticCurveTo(x-r*4.1,y,x+r*1.1,y+r*2.2);c.stroke()
   if(storm){c.strokeStyle='#ffb347';c.lineWidth=4;c.beginPath();c.arc(-w,y,w+(t*.32%1)*w,-.9,.9);c.stroke()}
  }
  drawBody(c,3,x,y,r,Math.PI,-Math.PI/2)
  dot(c,x,y,r,near?'#010610bb':'#0005')
  const grid=!storm&&cache.aurora?.value?.grid
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
  for(let lon=0;lon<360;lon+=window.lowPower?4:2){
   const a=lon*Math.PI/180
   for(let lat=35;lat<=89;lat++){
    const v=grid?grid[(90-lat)*360+lon]:75*Math.exp(-(((lat-76+displayKp*2+Math.sin(a*3+t)*2)/3)**2))
    if(v===255||v<2)continue
    const d=Math.cos(lat*Math.PI/180)*r*1.018
    c.globalAlpha=Math.min(.9,.02+v/100)*(.8+.18*Math.sin(t*2+a*12))
    c.fillStyle=v>78?'#ff2a6d':'#22ff66'
    c.fillRect(Math.sin(a)*d,-Math.cos(a)*d,Math.max(2,r*.018),Math.max(2,r*.016))
   }
  }
  c.restore()
  label(c,storm?'G5  /  SIMULATION':grid?'OVATION  /  FORECAST':'AURORA  /  ESTIMATE',w/2,32,storm?'#ffb347':'#8be9fd')
  label(c,'North pole  ·  schematic Earth',w/2,h-25)
 }}
}
