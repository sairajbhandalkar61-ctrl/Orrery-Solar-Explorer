import {names,TAU,AU,DAY,xyz,random} from './math.js'
import {$,date,select,how,slider,label,dot,ellipse,load,save,badge} from './ui.js'
const periods=[0,87.969,224.701,365.256,686.98,4332.59,10759.22,30688.5,60182]
const eras=[
 ['First minutes','Light nuclei form as the expanding universe cools.'],
 ['First stars · hundreds of millions of years','Gravity pulls hydrogen and helium into stars. The first generation makes heavier elements.'],
 ['Early galaxies','Young stars gather in structures shaped by dark matter. Galaxies merge and grow.'],
 ['Solar System · 4.6 billion years ago','A cloud collapses. The Sun ignites and planets grow in a surrounding disc.'],
 ['Early Earth','The young planet cools. Water condenses and oceans form.'],
 ['Today','Light from distant galaxies shows us their past. Explore redshifts in the Universe map.'],
 ['Future Sun · about 5 billion years from now','After core hydrogen runs low, the Sun will expand into a red giant.'],
 ['Possible far future','If expansion continues and stars eventually exhaust their fuel, the sky could grow very dark. This is a scenario.'],
 ['Wormholes','Mathematical spacetime bridges do not establish that traversable tunnels exist.'],
 ['Parallel universes','Some cosmological models allow other regions or universes. There is no confirmed detection.'],
 ['Alternate constants','Changing the strengths of forces would change stellar physics. This illustration is a thought experiment.']
]
export function enter(ctx){
 if(ctx.id==='art')return art(ctx)
 if(ctx.id==='birthday')return birthday(ctx)
 if(ctx.id==='passport')return passport(ctx)
 const {body,kind,drawBody,go}=ctx
 body.innerHTML=slider('era','Cosmic history · nonlinear stops',0,10,5)+'<h3 id="eraTitle"></h3><p id="eraStory"></p><button id="openMap">Open Universe map</button>'+how('These stops are ordered by era. The final three stops are separate speculative ideas.','https://science.nasa.gov/universe/overview/','NASA cosmology')
 const rand=random(831),stars=Array.from({length:2600},()=>[rand(),rand(),rand()])
 let i
 function refresh(){i=+$('era').value;$('eraOut').textContent=i;$('eraTitle').textContent=eras[i][0];$('eraStory').textContent=eras[i][1];kind(i>=7?'Speculative':'Illustration')}
 $('openMap').onclick=()=>go('science','universe');$('era').oninput=refresh;refresh()
 return {draw(c,w,h,t){
  const r=Math.min(w,h)*.39
  for(let [a,b,v] of stars){
   const angle=a*5+(b<.5?Math.PI:0)+v*.6+t*.03
   c.fillStyle=i===0||i===6?'#ffad43':'#cde6ff';c.globalAlpha=i===7?.045:v
   c.fillRect(w*.5+r*a*Math.cos(angle),h*.5+r*a*Math.sin(angle)*.52+r*(v-.5)*.2,1.6,1.6)
  }
  c.globalAlpha=1
  if(i===3||i===6)drawBody(c,0,w/2,h/2,r*(i===3?.13:.42),0)
  if(i===4||i===5)drawBody(c,3,w/2,h/2,r*.45,t*.1)
  label(c,eras[i][0],w/2,h*.89,'#fff',Math.min(16,w/29))
 }}
}
function art({body,clock:k,capture,kind}){
 kind('Illustration · orbit art')
 body.innerHTML=select('a','Inner pen',names.slice(1))+select('b','Outer pen',names.slice(1))+slider('spacingDays','Interval · days',1,30,5)+slider('span','Duration · years',1,30,8)+'<label>Ink<input id="ink" type="color" value="#8be9fd"></label><div class="group"><button id="retrace">Replay</button><button id="wall">Save PNG</button></div>'+how('Each line joins two physical projected positions at the same date. The drawing uses the ecliptic plane with equal scales on both axes.')
 $('a').value=1;$('b').value=2
 const paper=document.createElement('canvas'),pen=paper.getContext('2d')
 let strokes,n,extent,ink,painted=0,dirty=true
 function build(){
  strokes=[];extent=1
  const step=+$('spacingDays').value,days=+$('span').value*365.25
  $('spacingDaysOut').textContent=step;$('spanOut').textContent=$('span').value;ink=$('ink').value
  const start=Math.min(k.epoch,Date.UTC(2050,11,30)-days*86400000)
  for(let d=0;d<days;d+=step){
   const points=['a','b'].map(key=>xyz(+$(key).value+1,start+d*86400000))
   strokes.push(points);extent=Math.max(extent,...points.map(p=>Math.hypot(p[0],p[1])))
  }
  n=strokes.length;dirty=true
 }
 body.onchange=build;build();$('retrace').onclick=()=>{n=0;dirty=true};$('wall').onclick=()=>capture()
 return {update(dt){n=Math.min(strokes.length,n+dt*strokes.length/8)},draw(c,w,h){
  // Replay appends new strokes once. Rebuild only after edits or a resize.
  const scale=Math.min(2,c.getTransform().a)
  const pw=Math.ceil(w*scale),ph=Math.ceil(h*scale)
  if(dirty||pw!==paper.width||ph!==paper.height){
   paper.width=pw;paper.height=ph;painted=0;dirty=false
   pen.scale(pw/w,ph/h);pen.strokeStyle=ink;pen.globalAlpha=Math.min(.72,120/strokes.length)
  }
  const q=.43*Math.min(w,h)/extent
  for(;painted<Math.floor(n);painted++){
   const [a,b]=strokes[painted]
   pen.beginPath();pen.moveTo(w*.5+a[0]*q,h*.5-a[1]*q);pen.lineTo(w*.5+b[0]*q,h*.5-b[1]*q);pen.stroke()
  }
  c.drawImage(paper,0,0,w,h);dot(c,w/2,h/2,4,'#ffb347')
 }}
}
function birthday({body,kind,capture,clock:k,s}){
 kind('Simulation · private')
 body.innerHTML='<p>Processed locally. Your date stays out of scene links.</p><label>Date<input type="date" id="born" min="1800-01-01" max="'+date(Date.now())+'" value="2000-01-01"></label><label>Time · noon if blank<input type="time" id="birthTime"></label>'+select('offset','Zone',['IST','UTC','Device local'])+
 '<button class="primary" id="calculate">Preview birth card</button><div id="ages" class="readout"></div><div class="group"><button id="today">Travel to today</button><button id="birthCard">Save preview</button></div>'+
 how('Planet years use mean periods. Earth distance assumes a circular 1 AU orbit. Phase is a mean 29.53059-day cycle since the 6 January 2000 new moon. The chart uses compressed orbital radii.')
 let born,now,progress=0,running=false,caption,moon
 function calculate(){
  const stamp=$('born').value+'T'+($('birthTime').value||'12:00')+['+05:30','Z',''][+$('offset').value]
  const ms=Date.parse(stamp);now=Date.now()
  if(!Number.isFinite(ms)||ms>now||!$('born').checkValidity()){$('ages').textContent='Choose a valid past date.';return}
  born=ms;progress=0;running=false
  const days=(now-born)/86400000,age=days/periods[4]
  caption=$('born').value+'  /  '+age.toFixed(2)+' Mars years'
  moon=((born-Date.UTC(2000,0,6,18,14))/86400000/29.53059%1+1)%1
  $('ages').textContent=names.slice(1).map((n,i)=>n+'  '+(days/periods[i+1]).toFixed(2)+' years').join('\n')+'\nNext Mars birthday · '+date(born+(Math.floor(age)+1)*periods[4]*86400000)+' UTC\nEarth travelled ≈ '+(days/365.256*TAU*AU/1e9).toFixed(2)+' billion km\nMoon '+Math.round((1-Math.cos(moon*TAU))*50)+'% lit · '+(moon<.5?'waxing':'waning')
 }
 $('calculate').onclick=calculate;$('today').onclick=()=>{progress=0;running=true}
 $('birthCard').onclick=()=>capture()
 calculate()
 return {update(dt){if(running)progress=s.reduced?1:Math.min(1,progress+dt/3)},draw(c,w,h){
  dot(c,w/2,h/2,9,'#ffb347',18)
  for(let i=1;i<=8;i++){
   const p=xyz(i,born+(now-born)*progress),a=Math.atan2(p[1],p[0]),r=Math.min(w,h)*.048*(i+.6)
   ellipse(c,w/2,h/2,r,r);dot(c,w/2+Math.cos(a)*r,h/2-Math.sin(a)*r,i===3?6:4,i===3?'#8be9fd':'#ffbd83')
  }
  label(c,progress?date(born+(now-born)*progress):caption,w/2,35,'#fff',17)
  label(c,'MERCURY   /   inner ring     ·     NEPTUNE   /   outer',w/2,h-22,'#ccc',11)
 }}
}
function passport({body,kind,launch,show}){
 kind('Local progress')
 const today=Math.floor(Date.now()/86400000)
 body.innerHTML='<label>Nickname · optional<input id="profile" maxlength="30"></label><div class="readout" id="logbook"></div><button id="daily" class="primary">Daily challenge</button><button id="erase">Reset progress</button><button data-mode="mail">Mars Mail</button>'
 function view(){
  const b=new Set(load('passport',[]))
  $('profile').value=load('profile','')
  $('logbook').textContent=names.slice(1).map((n,i)=>(b.has('visit-'+(i+1))?'✓  ':'○  ')+n).join('\n')+'\n'+Object.entries({mail:'Mars reply',planet:'Planet builder',stable:'One orbit within 5% of start radius',total:'Captured totality',moon:'Moon landing',mars:'Mars arrival'}).map(([k,v])=>(b.has(k)?'✓  ':'○  ')+v).join('\n')+'\nPhotos '+Math.min(5,[...b].filter(v=>v.startsWith('photo-')).length)+' / 5'
 }
 $('profile').onchange=e=>save('profile',e.target.value)
 $('daily').textContent='Daily challenge · predict a Mars reply'
 $('daily').onclick=()=>launch('mail',{date:Date.UTC(2001,0,1)+(today%8766)*86400000})
 $('erase').onclick=()=>{if(confirm('Clear your local passport and prediction record?')){save('passport',[]);save('profile','');save('best',null);view()}}
 view()
 return {draw(c,w,h){
  const r=Math.min(w,h)*.31
  ellipse(c,w/2,h/2,r,r,'#8be9fd',[3,7]);label(c,$('profile').value||'EXPLORER',w/2,h*.5,'#fff',20)
  label(c,'ORRERY   /   PASSPORT',w/2,h*.5+26,'#8be9fd')
 }}
}
