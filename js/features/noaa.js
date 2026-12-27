const root='https://services.swpc.noaa.gov/'
export const feeds={kp:root+'products/noaa-planetary-k-index.json',wind:root+'json/rtsw/rtsw_wind_1m.json',aurora:root+'json/ovation_aurora_latest.json'}
export const example={kp:{time:Date.parse('2026-12-20T00:00:00Z'),value:1.67},wind:{time:Date.parse('2026-12-27T21:19:00Z'),source:'SOLAR1',speed:394.3,density:1.38}}
function num(n){return typeof n==='number'||typeof n==='string'&&n.trim()?Number(n):NaN}
function utc(v){if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d[T ]/.test(v))return NaN;return Date.parse(v.replace(' ','T').replace(/Z?$/,'Z'))}
export function parse(key,data){
 if(key==='aurora'){
  const time=utc(data?.['Observation Time']),forecast=utc(data?.['Forecast Time'])
  if(!Number.isFinite(time)||!(forecast>=time)||!Array.isArray(data.coordinates)||data.coordinates.length<360)throw Error('Bad forecast')
  const grid=new Uint8Array(360*181);grid.fill(255)
  let n=0
  for(const row of data.coordinates){
   if(!Array.isArray(row))continue
   const [lon,lat,v]=row.map(num)
   if(Number.isInteger(lon)&&Number.isInteger(lat)&&lon>=0&&lon<360&&Math.abs(lat)<=90&&v>=0&&v<=100){grid[(90-lat)*360+lon]=Math.round(v);n++}
  }
  if(n<360)throw Error('No valid pixels')
  return {time,forecast,grid}
 }
 if(!Array.isArray(data)||!data.length)throw Error('No rows')
 const legacy=Array.isArray(data[0])
 let best
 for(const item of legacy?data.slice(1):data){
  if(!item)continue
  const row=legacy?Object.fromEntries(data[0].map((col,j)=>[col,item[j]])):item
  const time=utc(row.time_tag)
  if(!Number.isFinite(time)||time<=(best?.time??0))continue
  if(key==='kp'){
   const value=num(row.Kp??row.kp)
   if(value>=0&&value<=9&&row.station_count!==0)best={time,value}
  }else{
   if(!legacy&&row.active!==true)continue
   const speed=num(row.proton_speed??row.speed),density=num(row.proton_density??row.density)
   if(speed>0&&speed<5000&&density>=0&&density<10000)best={time,speed,density,source:String(row.source||'SWPC').slice(0,18)}
  }
 }
 if(!best)throw Error('No valid measurements')
 return best
}
const cache=new Map()
export const stale=(key,data,now)=>!data||now-data.time>(key==='kp'?4*3600000:key==='aurora'?7200000:900000)
export async function read(key,signal,now=Date.now(),fetcher=fetch){
 const old=cache.get(key)
 if(old&&old.until>now)return old
 const controller=new AbortController(),abort=()=>controller.abort()
 const timer=setTimeout(abort,9500);signal.addEventListener('abort',abort,{once:true})
 try{
  const res=await fetcher(feeds[key],{signal:controller.signal,cache:'no-store',referrerPolicy:'no-referrer'})
  if(!res.ok)throw Error('HTTP '+res.status)
  const value=parse(key,await res.json())
  if(value.time>now+600000)throw Error('Future observation')
  const entry={value,until:now+300000}
  if(!signal.aborted)cache.set(key,entry)
  return entry
 }catch{
  const failures=(old?.failures||0)+1
  const entry={value:old?.value||example[key],offline:!old?.value||old.offline,failures,until:now+Math.min(300000,15000*2**failures)}
  if(!signal.aborted)cache.set(key,entry)
  return entry
 }finally{clearTimeout(timer);signal.removeEventListener('abort',abort)}
}
export function gLevel(kp){return kp>=9?5:kp>=8?4:kp>=7?3:kp>=6?2:kp>=5?1:0}
