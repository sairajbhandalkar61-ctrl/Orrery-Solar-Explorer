import {AU,C,TAU,xyz,leg,distance,names,clamp} from './math.js'
import {$,duration,date,time,how,ellipse,label,dot,badge,select,load,save} from './ui.js'
export function enter({id,body,clock:k,drawBody}){
 const mail=id==='mail'
 let outbound,total,km,arrivals,prediction,finished=false
 body.innerHTML=(mail?'<p>How many minutes until a reply from Mars reaches Earth?</p><label>Your prediction · minutes<input type="number" min="0" max="120" step="any" id="guess" placeholder="Enter a number"></label><label>Private note · optional<input id="message" maxlength="140" autocomplete="off" placeholder="Stays on this device"></label>':'<p>Follow a flash from the Sun. Which planet sees the light first?</p>')+
 '<div class="group"><button class="primary" id="send">'+(mail?'Send signal':'Fire pulse')+'</button><button id="skip">Skip to arrival</button></div><div id="result" role="status"></div><div id="timing" class="readout"></div>'+
 select('rate','Playback',['Real time','60×','300×','1,000×'])+
 '<label>Departure · UTC<input id="departure" type="date" min="1800-01-01" max="2050-12-30" value="'+date(k.epoch)+'"></label><label>Shift departure by days<input id="shift" type="range" min="-365" max="365" value="0"></label><button id="retry">Try again</button>'+
 how('Light travels at 299,792.458 km/s. At 1 AU it needs 499.005 seconds. We iterate distance to the moving receiver divided by light speed for each leg using approximate JPL elements. No processing delay, relativity or plasma delay. The drawing compresses distances.','https://ssd.jpl.nasa.gov/planets/approx_pos.html','JPL orbital elements')
 let original=k.epoch
 function reset(){
  k.seconds=0;k.playing=false;finished=false;prediction=null
  $('result').textContent='';$('skip').disabled=true;$('send').textContent=mail?'Send signal':'Fire pulse'
  $('departure').value=date(k.epoch)
  km=distance(xyz(3,k.epoch),xyz(4,k.epoch))
  outbound=leg(3,4,k.epoch);arrivals=names.map((_,i)=>leg(0,i,k.epoch))
  total=mail?outbound+leg(4,3,k.epoch+outbound*1000):arrivals[8]
  if(mail){$('message').parentElement.hidden=false;$('guess').parentElement.hidden=false;$('guess').disabled=false;$('guess').value=''}
  refresh()
 }
 function refresh(){
  $('timing').textContent=date(k.epoch)+' · '+time(k.epoch)+'\n'+(mail?(km/1e6).toFixed(2)+' million km apart\n':'')+'Elapsed '+duration(k.seconds)+(prediction!==null?' · Left '+duration(Math.ceil(total-k.seconds)):'')
 }
 $('rate').value=mail?'2':'3'
 $('send').onclick=()=>{
  if(finished){reset();return}
  if(prediction===null){
   if(mail&&(!$('guess').value||!$('guess').checkValidity())){$('result').textContent='Enter a prediction between 0 and 120 minutes.';return}
   prediction=mail?+$('guess').value*60:0
   if(mail)$('guess').disabled=true
  }
  if(mail){$('message').parentElement.hidden=true;$('guess').parentElement.hidden=true}
  k.playing=!k.playing;$('skip').disabled=false;$('send').textContent=k.playing?'Pause':'Resume';$('result').textContent=''
 }
 $('skip').onclick=()=>{k.seconds=total;finish()}
 $('retry').onclick=reset
 $('departure').onchange=e=>{if(Number.isFinite(e.target.valueAsNumber)&&e.target.checkValidity()){original=k.epoch=e.target.valueAsNumber+43200000;$('shift').value=0;reset()}else reset()}
 $('shift').oninput=e=>{k.epoch=clamp(original+e.target.value*86400000,Date.UTC(1800,0,1),Date.UTC(2050,11,30));reset()}
 function finish(){
  if(finished)return
  finished=true;k.playing=false;$('send').textContent='Reset';$('skip').disabled=true
  const error=Math.abs(total-prediction)
  if(mail){badge('mail');save('best',Math.min(load('best',Infinity),error))}
  $('result').textContent=mail?'Mars replied “Received”. Round trip '+duration(total)+'. Your error was '+error.toFixed(1)+' s. Best '+load('best',error).toFixed(1)+' s. The delay changes because Earth and Mars orbit at different speeds.':'All eight planets have received the flash.'
  refresh()
 }
 reset()
 return {update(dt){
  if(!k.playing)return
  k.seconds=Math.min(total,k.seconds+dt*[1,60,300,1000][+$('rate').value])
  if(k.seconds===total)finish()
  else refresh()
 },draw(c,w,h){
  const z=Math.min(w,h),x=w/2,y=h/2
  if(!mail){
   let radius=t=>Math.log1p(t/150)/Math.log1p(total/150)*z*.41
   for(let i=8;i>0;i--){
    let r=radius(arrivals[i]),a=i*2.4
    ellipse(c,x,y,r,r,k.seconds>=arrivals[i]?'#8be9fd88':'#ffffff2b')
    dot(c,x+Math.cos(a)*r,y+Math.sin(a)*r,4,k.seconds>=arrivals[i]?'#8be9fd':'#fff')
    label(c,names[i]+' '+duration(arrivals[i]),clamp(x+Math.cos(a)*r,56,w-56),y+Math.sin(a)*r-10,'#fff',11)
   }
   drawBody(c,0,x,y,z*.033,0);ellipse(c,x,y,radius(k.seconds),radius(k.seconds),'#ffb347')
   label(c,'Sunlight  /  logarithmic distance',x,h-18);return
  }
  const X=w*.28,Y=Math.min(h*.18,w*.19),r=z*.095
  const back=k.seconds>=outbound,f=back?1-(k.seconds-outbound)/(total-outbound):k.seconds/outbound,col=back?'#8be9fd':'#ffb347'
  c.strokeStyle='#ffffff59';c.setLineDash([4,7]);c.beginPath();c.moveTo(x-X,y+Y);c.lineTo(x+X,y-Y);c.stroke();c.setLineDash([])
  c.strokeStyle=col;c.lineWidth=1.6;c.beginPath();c.moveTo(back?x+X:x-X,back?y-Y:y+Y)
  const px=x+(2*f-1)*X,py=y+(1-2*f)*Y;c.lineTo(px,py);c.stroke()
  drawBody(c,3,x-X,y+Y,r*1.18,k.seconds*.00008);drawBody(c,4,x+X,y-Y,r*.72,k.seconds*.00007)
  if(k.seconds>0&&!finished)dot(c,px,py,5,col,20)
  label(c,'Earth',x-X,y+Y+1.18*r+24);label(c,'Mars',x+X,y-Y+r+20)
  label(c,finished?'REPLY RECEIVED':prediction===null?'EARTH   /   MARS':back?'AUTOMATIC REPLY':'OUTBOUND SIGNAL',x,Math.max(24,h*.1),col)
  label(c,duration(k.seconds),x,h*.88,'#fff',Math.floor(z*.065))
 }}
}
