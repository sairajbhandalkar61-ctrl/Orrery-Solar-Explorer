const $=id=>document.getElementById(id)
const pct=(x,d=2)=>(x*100).toFixed(d)+'%'
const methods=['uniform','adaptive','guarded','checked']
const names=['Equal frames','By width','Check cuts','Check both']
const colors=['#ffb271','#d5abff','#9fbcff','#64f4ec']
const ref='https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/'
function sample(y,n,s){
 let points=[]
 for(let j=0;j<n;j++){
  const x=(j+s)/n,v=x*y.length-.5,i=Math.floor(v),a=v-i
  points.push([x,y[(i+y.length)%y.length]*(1-a)+a*y[(i+1)%y.length]])
 }
 return points
}
function chart(y,n,s,m){
 const el=$('scChart'),W=Math.max(210,el.clientWidth),H=el.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2.5)
 el.width=W*dpr;el.height=H*dpr
 const c=el.getContext('2d')
 c.scale(dpr,dpr)
 let x=v=>34+v*(W-48),b=v=>H-27-v*(H-44)
 c.font='11px Mono,monospace';c.lineWidth=1;c.textAlign='center'
 for(let i=0;i<5;i++){
  let f=i*.25
  c.strokeStyle='#324055';c.beginPath();c.moveTo(x(0),b(f));c.lineTo(x(1),b(f));c.moveTo(x(f),b(0));c.lineTo(x(f),b(1));c.stroke()
  c.fillStyle='#93a6bc';c.fillText(f,12,b(f)+3);c.fillText(f,x(f),H-7)
 }
 c.lineWidth=2;c.strokeStyle='#effaff';c.beginPath()
 y.forEach((v,i)=>c.lineTo(x((i+.5)/y.length),b(v)))
 c.stroke();c.lineTo(x(1),b(0));c.lineTo(x(0),b(0));c.closePath();c.fillStyle='#8aaed61a';c.fill()
 const results=n.map((count,j)=>{
  let pts=sample(y,count,s)
  if(j===0||j===m){
   c.fillStyle=colors[j]
   pts.forEach(([u,v])=>{
    c.beginPath();c.arc(x(u),b(v),Math.max(1.65,Math.min(j?3.8:4.8,W/count*.31)),0,Math.PI*2)
    c.fill()
   })
  }
  return pct(1-Math.max(...pts.map(v=>v[1])))
 })
 $('scLegend').innerHTML=[0,m].map(k=>'<span><i style="background:'+colors[k]+'"></i>'+names[k]+' · '+n[k]+' frames · '+results[k]+' lost</span>').join('')
}
export function bench(root,key){
 let removed=false,resizer
 root.innerHTML='<div class="scPaper"><button data-sc="research" class="soft">← Project research</button><div class="kicker" style="margin-top:20px">Research lab · NASA Fermi LAT</div><h1>Can more frames hide a pulse?</h1><p>Explore 236 fitted gamma-ray profiles. Each curve shows a pulsar over one rotation. An animation samples only a few points on that curve. A narrow peak can fall between frames.</p><div class="scLinks"><a href="research/Orrery-study.zip" download>Download study and code ↓</a><a href="research/results.csv" download>Results CSV ↓</a><a href="research/paper.html" target="_blank">Read paper draft ↗</a></div><div id="scData">Loading the catalog…</div></div>'
 Promise.all(['summary','profiles'].map(name=>fetch('research/'+name+'.json').then(r=>{if(!r.ok)throw Error();return r.json()}))).then(([values,profiles])=>{
  if(removed)return
  const ids=Object.keys(profiles)
  $('scData').innerHTML='<div class="scBench"><div class="scBenchTop"><label>Pulsar<select id="scPSR">'+ids.map(k=>'<option>'+k+'</option>').join('')+'</select></label><label>Mean frames<select id="scBudget">'+values.map(v=>'<option>'+v.budget+'</option>').join('')+'</select></label><label>Compare with<select id="scMethod">'+names.slice(1).map((v,i)=>'<option value="'+(i+1)+'">'+v+'</option>').join('')+'</select></label></div><div class="scFilters"><button id="scCounter">15 vs 16 frames</button><button id="scCrab">Crab</button><button id="scVela">Vela</button><button id="scLoss">Large loss</button></div><div class="scKeyTitle"><b>Normalized intensity</b> · White line shows the fitted curve</div><canvas id="scChart" aria-label="Relative intensity by rotational phase. Colored dots show sampled values."></canvas><center>Rotational phase</center><div id="scLegend"></div><label class="scRange">Start offset<input id="scOffset" type="range" min="0" max="63" value="29"><output id="scOffsetTxt"></output></label><p class="scNote" id="scExample"></p><a target="_blank" rel="noopener" id="scOriginal">Open this pulsar at NASA ↗</a></div><h2>Catalog results</h2><div id="scMetrics"></div><details open><summary>How to read the experiment</summary><p>Peak loss is one minus the brightest sampled value. The chart shows one offset. The table averages 64 offsets for each profile, then weights every pulsar equally. A miss means that over 20% of the peak was lost. “Worse by &gt;0.5 pp” counts profiles where mean loss increased by more than half a percentage point compared with equal frames.</p><p>Equal frames gives each profile the same number of samples. By width allocates more samples to curves with narrow peaks. Check cuts screens reductions for harm on a separate set of offsets. Check both also tests increases and gives rejected frames back to the profiles with the fewest samples.</p><p>The rule is a heuristic. Some profiles still worsen. All four strategies spend the same total frames. This tests numerical fidelity in an atlas with a shared budget. It cannot tell us what viewers actually notice or how fast their devices run.</p></details><details><summary>What should the paper test next?</summary><p>Compare a phase-locked baseline with random starting phase, account for both peaks and replay measured phone frame times. Freeze the method before testing another catalog. Ask participants to count peaks under randomized conditions. See the draft for a full protocol and limitations.</p></details><div class="scLinks"><a href="'+ref+'" target="_blank" rel="noopener">Catalog and release notes ↗</a><a href="https://arxiv.org/abs/2307.11132" target="_blank" rel="noopener">Catalog paper ↗</a><button class="scLink" data-sc="pulsar">Open 3D pulsar</button></div>'
  const psr=$('scPSR'),budget=$('scBudget'),met=$('scMethod'),offset=$('scOffset')
  const set=(id,b,m)=>{psr.value=id;budget.value=b;met.value=m;update()}
  function graph(){
   let s=values[budget.selectedIndex],i=psr.selectedIndex,m=+met.value,y=profiles[psr.value],f=(+offset.value+.5)/64
   $('scOffsetTxt').textContent=(+offset.value+1)+'/64'
   $('scOriginal').href=ref+'3PC_HTML/'+psr.value+'.html'
   chart(y,[s.budget,s.allocation[i],s.guardFrames[i],s.checkFrames[i]],f,m)
   $('scExample').textContent=psr.value==='J0908-4913'&&s.budget===15&&m===2?'These peaks are half a turn apart. With 16 frames, both can fall between samples together. Across 8,192 offsets, mean loss rises from 40.27% at 15 frames to 54.70% at 16. Move the slider to see individual cases.':'Move the slider to change the starting phase within one sample interval. A single alignment can favor either strategy. The fitted profile contains '+y.length+' bins.'
  }
  function update(){
   graph()
   let s=values[budget.selectedIndex],m=+met.value,r=s[methods[m]+'Effect']
   $('scMetrics').innerHTML='<p>'+s.frames.toLocaleString('en-US')+' total frames per strategy · '+s.budget+' per profile on average</p><div class="scTable"><table><thead><tr><th>Strategy</th><th>Peak loss</th><th>Miss rate</th><th>Worse by &gt;0.5 pp</th><th>With drops¹</th></tr></thead><tbody>'+methods.map((k,i)=>'<tr class="'+(i===m?'chosen':'')+'"><td>'+names[i]+'</td><td>'+pct(s[k][0])+'</td><td>'+pct(s[k][1])+'</td><td>'+(i?s[k+'Effect'].above:'—')+'</td><td>'+pct(s[k][3])+'</td></tr>').join('')+'</tbody></table></div><p class="scNote">¹ Average peak loss when every tenth sample is removed. Lower values are better. Swipe the table for all columns.</p><h3>'+names[m]+' compared with equal frames</h3><p>Average peak loss fell by '+(100*r.gain).toFixed(2)+' percentage points. The 95% paired bootstrap interval is '+r.ci.map(v=>(100*v).toFixed(2)).join(' to ')+'. Results improved for '+r.better+' pulsars, worsened for '+r.worse+' and stayed the same for '+r.unchanged+'. The worst increase was '+(100*r.worst).toFixed(2)+' points.</p>'
  }
  psr.onchange=budget.onchange=met.onchange=update;offset.oninput=graph
  $('scCounter').onclick=()=>set('J0908-4913',15,2)
  $('scCrab').onclick=()=>set('J0534+2200',30,3)
  $('scVela').onclick=()=>set('J0835-4510',30,3)
  $('scLoss').onclick=()=>set('J1650-4601',30,1)
  set(ids.includes(key)?key:'J0534+2200',30,3)
  resizer=new ResizeObserver(graph);resizer.observe($('scChart'))
 }).catch(e=>{if(!removed){$('scData').textContent='Unable to display profiles. Reopen Research to retry or use the downloads above.';console.error(e)}})
 return ()=>{removed=true;resizer?.disconnect()}
}
