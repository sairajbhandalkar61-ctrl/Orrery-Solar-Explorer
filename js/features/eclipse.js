import {origin,cities,local,circumstances,shadow} from './bessel.js'
import {$,select,how,label,ellipse,time,slider,dot,badge} from './ui.js'
import {clamp,TAU,random} from './math.js'
export function enter({body,stage,clock:k,params,s,kind,capture}){
 kind('Replay · 12 Aug 2026')
 let site,events,sec,target,planet=false,hit,center,visible,elapsed,custom=false
 const rand=random(716),rays=Array.from({length:230},()=>[rand()*TAU,rand()*.82])
 body.innerHTML=select('city','Observer',cities.map(x=>x[0]))+
 '<div id="reading" class="readout"></div><div class="group" id="pins"></div><div class="group"><button id="less">−1 s</button><button id="ePlay" class="primary">Play</button><button id="plus">+1 s</button></div>'+
 '<label>Minutes around maximum<input id="minutes" type="range" min="-120" max="120" value="0"></label>'+
 '<div class="group"><button id="chase">Shadow Chase</button><button id="totalPhoto">Capture sky</button></div>'+
 slider('magnify','Zoom ×',.5,2,1,.1)+'<label><input id="trackSun" type="checkbox" checked> Track Sun</label>'+
 '<details><summary>Set a local observer</summary><label>Latitude · °N<input id="lat" type="number" min="-89.99" max="89.99" step="any"></label><label>Longitude · °E<input id="lon" type="number" min="-180" max="180" step="any"></label><label>Elevation · m<input id="elevation" type="number" min="-400" max="9000" value="0"></label><button id="applySite">Use this location</button></details><a id="circumstances" target="_blank" rel="noopener">Local eclipse reference</a>'+
 how('NASA Besselian shadow elements include lunar parallax. We project the rotating observer onto the fundamental plane and intersect the discs there. Times are model estimates with smooth lunar limbs and ΔT = 71.4 s. Altitude uses the shadow axis and an approximate sunset cutoff. Near the horizon refraction and terrain matter. The map uses a spherical Earth.','https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2026Aug12Tbeselm.html','NASA GSFC')
 function refresh(){
  target=local(sec,...site)
  const t=origin+1000*Math.round(sec)
  const zone=custom?'UTC':cities[params.scenario][3]
  $('reading').textContent=target.type+' · '+(target.cover*100).toFixed(2)+'% covered\n'+time(t)+(zone==='UTC'?'':' · '+new Date(t).toLocaleTimeString('en-GB',{timeZone:zone,timeZoneName:'short'}))+'\nAlt '+target.alt.toFixed(1)+'° · Az '+target.az.toFixed(1)+'°'
  $('minutes').value=(sec-center)/60
 }
 function stop(){k.playing=false;$('ePlay').textContent='Play'}
 function loadSite(customSite=null,keep=false){
  custom=!!customSite;stop()
  const i=+$('city').value
  params.scenario=i;site=customSite||[cities[i][1],cities[i][2],0]
  ;['lat','lon','elevation'].forEach((key,j)=>$(key).value=site[j])
  $('circumstances').href='https://www.timeanddate.com/eclipse/in/'+cities[i][4]+'?iso=20260812';$('circumstances').hidden=custom
  $('city').style.opacity=custom?.5:1
  $('shareExperiment').hidden=custom
  events=circumstances(...site);center=events[2]
  if(!keep)sec=center
  k.epoch=origin+center*1000
  $('pins').replaceChildren()
  events.forEach((n,j)=>{
   if(n==null)return
   const btn=document.createElement('button');btn.textContent=['C1','C2','Max','C3','C4'][j];btn.title=time(origin+n*1000)
   btn.onclick=()=>{stop();sec=n;refresh()};$('pins').append(btn)
  })
  refresh()
 }
 $('city').value=params.scenario%3;$('city').onchange=()=>loadSite()
 $('applySite').onclick=()=>{const fields=['lat','lon','elevation'].map($);if(fields.every(e=>e.value&&e.reportValidity()))loadSite(fields.map(e=>+e.value))}
 $('minutes').oninput=e=>{stop();sec=center+60*+e.target.value;refresh()}
 $('magnify').oninput=e=>$('magnifyOut').textContent=e.target.value
 $('less').onclick=()=>{stop();sec=Math.max(center-7200,sec-1);refresh()}
 $('plus').onclick=()=>{stop();sec=Math.min(center+7200,sec+1);refresh()}
 $('ePlay').onclick=()=>{k.playing=!k.playing;$('ePlay').textContent=k.playing?'Pause':'Play'}
 $('chase').onclick=()=>{planet=!planet;$('chase').textContent=planet?'Return to sky':'Shadow Chase'}
 $('totalPhoto').onclick=()=>{capture();if(target.type==='Total'&&!planet)badge('total')}
 stage.onpointerdown=e=>{if(hit&&Math.hypot(e.offsetX-hit.x,e.offsetY-hit.y)<32){loadSite([...hit.coords,0],true);if(planet)$('chase').click()}}
 loadSite()
 function globe(c,x,y,r){
  dot(c,x,y,r,'#112834')
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip()
  const point=(lat,lon)=>{
   const a=lat*Math.PI/180,l=(lon+17)*Math.PI/180,b=.99
   return [x+r*Math.cos(a)*Math.sin(l),y-r*(Math.sin(a)*Math.cos(b)-Math.cos(a)*Math.cos(l)*Math.sin(b))]
  }
  c.strokeStyle='#76c7f050'
  for(let j=-90;j<=90;j+=15)for(let d=0;d<2;d++){
   c.beginPath()
   for(let i=-90;i<=90;i+=3)c.lineTo(...(d?point(j,i-17):point(i,j-17)))
   c.stroke()
  }
  c.strokeStyle='#ffb347aa';c.beginPath()
  for(let t=-3600;t<3600;t+=15){const p=shadow(t);if(p)c.lineTo(...point(...p))}c.stroke()
  const coords=shadow(sec)
  if(coords){const [a,b]=point(...coords);dot(c,a,b,10,'#000',10);ellipse(c,a,b,12,12,'#ffb347');hit={x:a,y:b,coords}}
  dot(c,...point(...site),4,'#8be9fd')
  c.restore();label(c,coords?'Tap the amber shadow':'Shadow off Earth',x,y+r+20,'#ffb347')
 }
 return {update(dt){if(k.playing){sec+=dt*(Math.abs(sec-center)<100?6:150);if(sec>=center+7200){stop();sec=center+7200}refresh()}},draw(c,w,h){
  hit=null;const inset=w>730&&!planet
  if(planet){globe(c,w/2,h*.47,Math.min(w,h)*.35);return}
  const p=target,t=clamp((1-p.cover)*5,0,1),night=p.alt<-.83
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,night?'#020203':'rgb('+[4+18*t,7+78*t,13+151*t]+')')
  g.addColorStop(1,night?'#151416':'rgb('+[55+181*t,46+146*t,48+146*t]+')')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  const track=$('trackSun').checked,x=track?w*(inset?.38:.5):w*p.az/360,y=track?h*.45:h*.82-p.alt*h/120
  const r=(track?.125:.032)*Math.min(w,h)*+$('magnify').value,mr=r*p.moon/p.sun
  if(!night){
   c.save();c.translate(x,y)
   if(p.type==='Total'){
    c.globalCompositeOperation='lighter'
    for(const [a,b] of rays){
     c.strokeStyle='rgba(235,245,255,'+(.05+.12*b)+')';c.lineWidth=r*.035;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r*(1+b),Math.sin(a)*r*(1+b));c.stroke()
    }
    c.globalCompositeOperation='source-over'
   }
   dot(c,0,0,r,'#fffbe2',p.type==='Total'?r*.5:r*.32)
   c.rotate(p.q);const dx=-p.dx*r/p.sun,dy=-p.dy*r/p.sun
   dot(c,dx,dy,mr,p.type==='Total'?'#020203':'#10131a')
   if(!s.reduced&&Math.abs(p.sep-Math.abs(p.M))<.00012)dot(c,-dx*r/Math.hypot(dx,dy),-dy*r/Math.hypot(dx,dy),3,'white',20)
   c.restore()
  }
  c.fillStyle='#100f13';c.fillRect(0,h*.83,w,h*.17)
  if(inset)globe(c,w*.82,h*.47,w*.105)
  label(c,night?'Sun below horizon':track?'Apparent discs · equal magnification':'Azimuth panorama',w/2,30)
  label(c,'N     ·     E     ·     S     ·     W     ·     N',w/2,h*.9)
  label(c,'Sun Ø '+(p.sunDeg*2).toFixed(3)+'°     Moon Ø '+(p.moonDeg*2).toFixed(3)+'°',w/2,h*.96,'#bbb',12)
 }}
}
