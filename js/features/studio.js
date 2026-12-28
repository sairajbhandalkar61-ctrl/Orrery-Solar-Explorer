import {masses,radii,G,AU,TAU,random} from './math.js'
import {$,label,dot,ellipse,slider,how,download,save,load} from './ui.js'
const fields=[['radius','Radius · Earths',.2,4,1,.1],['mass','Mass · Earths',.1,10,1,.1],['orbit','Orbit · AU',.3,3,1.3,.01],['rotation','Rotation · h',3,96,24,1],['ocean','Ocean · %',0,100,55,1],['mountain','Relief',0,10,5,1],['moons','Moons',0,5,1,1],['seed','Terrain seed',1,9999,3214,1]]
export function valid(p){
 return p?.version===1&&typeof p.name==='string'&&/^[\p{L}\p{N} _-]{1,24}$/u.test(p.name)&&/^#[a-f0-9]{6}$/i.test(p.color)&&fields.every(([key,,a,b,,,])=>Number.isFinite(p[key])&&p[key]>=a&&p[key]<=b)&&['rings','atmosphere','unstable'].every(k=>typeof p[k]==='boolean')&&Number.isInteger(p.seed)&&Number.isInteger(p.moons)
}
export function enter({body,launch,s}){
 let p,points,spin=0
 body.innerHTML='<label>Name<input id="pname" maxlength="24" value="Aster"></label><div id="physical" class="readout"></div><button id="launchWorld" class="primary">Launch in sandbox</button>'+fields.map(row=>slider(...row)).join('')+
 '<label>Land colour<input id="color" type="color" value="#9cbb82"></label>'+['rings','atmosphere','unstable'].map((key,i)=>'<label><input type="checkbox" id="'+key+'" '+(i===1?'checked':'')+'> '+['Rings','Atmosphere','Instability challenge · 1.5× speed'][i]+'</label>').join('')+
 '<div class="group"><button id="retain">Save locally</button><button id="reload">Restore</button><button id="export">Export JSON</button></div><label>Import planet<input id="planetFile" type="file" accept=".json"></label><div id="notice" role="status"></div>'+
 how('The planet starts in the ecliptic on a circular orbit around a Sun-mass star unless the speed challenge is selected. T ≈ 255 K / √(orbit in AU), with Earth-like albedo and no greenhouse heating. Water, air and a moderate equilibrium temperature are a checklist only. Rings and moons are cosmetic.')
 function build(){
  p={version:1,name:$('pname').value.trim(),color:$('color').value}
  for(const key of ['rings','atmosphere','unstable'])p[key]=$(key).checked
  for(const [key] of fields)$(key+'Out').textContent=p[key]=+$(key).value
  const r=p.radius*radii[3],mu=p.mass*masses[3]*G,T=255/Math.sqrt(p.orbit)
  $('physical').textContent=(mu*1000/r**2).toFixed(2)+' m/s² · escape '+Math.sqrt(2*mu/r).toFixed(2)+' km/s\n'+(365.256*p.orbit**1.5).toFixed(1)+' d circular period · '+Math.round(T)+' K\n'+(p.ocean?'Water ✓':'No ocean')+' · '+(p.atmosphere?'Air ✓':'No air')+' · '+(T>240&&T<330?'Moderate ✓':'Extreme temperature')
  const rand=random(p.seed);points=[]
  for(let i=0;i<5200;i++){
   let a=rand()*TAU,b=Math.asin(2*rand()-1),n=.5+.21*Math.sin(5*a+Math.sin(b*6)+p.seed)+.2*Math.cos(b*9+a*3)+rand()*.18-.09
   points.push([a,b,n,n>p.ocean/100?1+p.mountain*.003*rand():1])
  }
 }
 function apply(q){
  if(!valid(q)){$('notice').textContent='Invalid planet file.';return}
  $('pname').value=q.name;$('color').value=q.color
  for(const [key] of fields)$(key).value=q[key]
  for(const key of ['rings','atmosphere','unstable'])$(key).checked=q[key]
  build();$('notice').textContent='Planet restored.'
 }
 function checked(fn){return ()=>{if(valid(p))fn();else $('notice').textContent='Use letters, digits or spaces for the planet name.'}}
 body.oninput=build
 $('retain').onclick=checked(()=>{save('planet',p);$('notice').textContent='Saved on this device.'})
 $('reload').onclick=()=>apply(load('planet',null))
 $('export').onclick=checked(()=>download('Planet.json',new Blob([JSON.stringify(p)],{type:'application/json'})))
 $('planetFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{if(f.size>4096)throw Error();const data=JSON.parse(await f.text());if(body.isConnected)apply(data)}catch{if(body.isConnected)$('notice').textContent='Invalid file or more than 4 KB.'}}
 $('launchWorld').onclick=checked(()=>launch('sandbox',{planet:p}))
 build()
 return {update(dt){if(!s.reduced)spin+=dt*5/p.rotation},draw(c,w,h){
  const x=w/2,y=h/2,r=Math.min(w,h)*(.15+.06*Math.sqrt(p.radius))
  if(p.rings)ellipse(c,x,y,r*1.8,r*.37,'#ffd188')
  dot(c,x,y,r,p.ocean===0?p.color:'#175c91',p.atmosphere?32:0)
  for(const [a,b,n,rise] of points){
   const z=Math.cos(a+spin)*Math.cos(b)
   if(z<0||n<p.ocean/100)continue
   c.fillStyle=n>.83?'#eee':p.color
   c.fillRect(x+r*rise*Math.sin(a+spin)*Math.cos(b),y+r*Math.sin(b),r*.048*z+1,r*.048+1)
  }
  const g=c.createRadialGradient(x-.35*r,y-.36*r,r*.1,x,y,r*1.08);g.addColorStop(0,'#ffffff44');g.addColorStop(.53,'#0000');g.addColorStop(1,'#000f');dot(c,x,y,r*1.04,g)
  if(p.rings){c.strokeStyle='#ffdca589';c.lineWidth=r*.13;c.beginPath();c.ellipse(x,y,r*1.8,r*.37,0,0,Math.PI);c.stroke()}
  for(let j=0;j<p.moons;j++){const a=j*TAU/p.moons+spin;dot(c,x+Math.cos(a)*r*1.6,y+Math.sin(a)*r*1.26,5,'#aaa')}
  label(c,p.name,x,h*.91,'#fff',19)
 }}
}
