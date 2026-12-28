import {$,label,dot,ellipse} from './ui.js'
import {names} from './math.js'
export function command(text){
 const v=text.toLowerCase().replace(/[?.!]/g,'').trim()
 const targets=names.map((n,i)=>[n,i]).filter(([n])=>new RegExp('\\b'+n.toLowerCase()+'\\b').test(v))
 if(v.includes('compare')&&targets.length===2&&targets.every(([,i])=>[3,4].includes(i)))return ['compare','Compare Earth and Mars']
 if(targets.length>1)return null
 if(targets.length&&/^(take me to|show|visit|go to) /.test(v))return ['visit','Visit '+targets[0][0],targets[0][1]]
 if(/^show (18\d\d|19\d\d|20[0-4]\d|2050)$/.test(v))return ['date','Set 1 January '+v.slice(5)+' UTC',Date.UTC(+v.slice(5),0,1)]
 if(/^(double gravity|double gravity in the sandbox)$/.test(v))return ['sandbox','Start a fresh sandbox with double gravity']
 if(v==='reset my experiment')return ['home','Exit this experiment']
 if(v.includes('eclipse'))return ['eclipse','The Moon can cover the Sun when their apparent discs overlap. Open the eclipse replay']
 if(v.includes('signal'))return ['mail','Try the Earth–Mars light-time challenge']
 return null
}
export function enter({body,kind,clock:k,launch,show,go,signal}){
 kind('Local guide · offline rules')
 let recognition,action
 body.innerHTML='<p>Ask for a destination or experiment. Commands are matched locally.</p><form id="ask"><label>Command<input type="text" id="words" maxlength="100" autocomplete="off"></label><button class="primary">Preview</button></form><div class="readout" id="reply" role="status"></div><div class="group"><button hidden id="confirmAction">Continue</button><button hidden id="cancelAction">Cancel</button></div><div class="group" id="suggest"></div><div class="group"><button id="voice">Speak</button><button id="read">Read aloud</button><button id="silence">Stop</button></div><small id="voiceHint">Voice services depend on your browser and may use the network. Microphone access starts only with Speak.</small>'
 function preview(){
  action=command($('words').value)
  $('reply').textContent=action?action[1]+'?':'Choose a single target or try an example below.'
  $('confirmAction').hidden=$('cancelAction').hidden=!action
 }
 for(const str of ['Take me to Saturn','Compare Earth and Mars','Show 2050','Explain this eclipse','Double gravity in the sandbox','Reset my experiment']){
  const b=document.createElement('button');b.textContent=str;b.onclick=()=>{$('words').value=str;preview()};$('suggest').append(b)
 }
 $('ask').onsubmit=e=>{e.preventDefault();preview()}
 $('cancelAction').onclick=()=>{action=null;$('words').value=$('reply').textContent='';$('confirmAction').hidden=$('cancelAction').hidden=true}
 $('confirmAction').onclick=()=>{
  if(!action)return
  const [id,,value]=action
  if(id==='visit')show(value)
  else if(id==='compare'||id==='date')go(id,value)
  else launch(id,{scenario:id==='sandbox'?5:0})
 }
 if(location.hostname.endsWith(".vercel.app"))explanations(body,signal)
 const API=window.SpeechRecognition||window.webkitSpeechRecognition
 $('voice').hidden=!API;$('read').hidden=!window.speechSynthesis;$('silence').hidden=!API&&!window.speechSynthesis
 if(!API)$('voiceHint').textContent='Speech recognition unavailable. Type a command or select an example.'
 $('voice').onclick=()=>{
  try{
   recognition?.abort();recognition=new API();recognition.lang='en-IN'
   recognition.onresult=e=>{if(!signal.aborted){$('words').value=e.results[0][0].transcript;preview()}}
   recognition.onerror=()=>{if(!signal.aborted)$('voiceHint').textContent='Voice input stopped. You can type instead.'}
   recognition.start()
  }catch{$('voiceHint').textContent='Voice unavailable.'}
 }
 function stop(){recognition?.abort();window.speechSynthesis?.cancel()}
 $('silence').onclick=stop;$('read').onclick=()=>{stop();speechSynthesis.speak(new SpeechSynthesisUtterance($('reply').textContent||'Try saying take me to Saturn'))}
 return {exit:stop,draw(c,w,h,t){
  const r=Math.min(w,h)*.21
  for(let i=0;i<12;i++)ellipse(c,w/2,h/2,r,r*(.1+.85*Math.abs(Math.sin(i*.5+t*.3))),'#8be9fd66')
  dot(c,w/2,h/2,6,'#fff',22);label(c,'N O V A',w/2,h*.85,'#fff',18)
 }}
}

async function explanations(body,signal){
 try{
  const status=await fetch('/api/nova',{signal})
  if(!status.ok||!(await status.json()).enabled||signal.aborted)return
  const panel=document.createElement('details')
  panel.innerHTML='<summary>Optional AI explanations</summary><p>Choose a topic to send a fixed science question. Your typed commands and recordings are excluded. Check the answer against the sources in each experiment.</p><div class="group"></div><p role="status"></p>'
  body.append(panel)
  const result=panel.lastElementChild
  for(const [topic,title] of Object.entries({mail:'Mars signals',roche:'Tides',eclipse:'Totality',sandbox:'Gravity'})){
   const b=document.createElement('button');b.textContent=title;panel.querySelector('div').append(b)
   b.onclick=async()=>{
    const buttons=panel.querySelectorAll('button')
    buttons.forEach(x=>x.disabled=true);result.textContent='Requesting explanation…'
    try{
     const res=await fetch('/api/nova',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic}),signal})
     if(!res.ok)throw Error()
     result.textContent=(await res.json()).answer
    }catch{result.textContent='Explanation unavailable. The local guide is ready.'}
    finally{buttons.forEach(x=>x.disabled=false)}
   }
  }
 }catch{/* Static deployments and offline mode use local rules. */}
}
