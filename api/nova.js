// Optional server-only explanation cards. The local guide works without a provider.
const topics={
 mail:'Why does the round-trip light time between Earth and Mars change?',
 sandbox:'What changes if gravity doubles while the initial velocities stay the same?',
 eclipse:'Why is the path of totality much narrower than the area of partial eclipse?',
 roche:'How do tidal forces compete with the gravity of a fluid satellite?'
}
let start=0,requests=0
const cache=new Map()
export default async function handler(req,res){
 const {NOVA_ENDPOINT:url,NOVA_MODEL:model,NOVA_API_KEY:key}=process.env
 const enabled=!!(key&&model&&url?.startsWith('https://'))
 res.setHeader('Cache-Control','no-store')
 if(req.method==='GET')return res.status(200).json({enabled})
 if(req.method!=='POST')return res.status(405).json({error:'Use POST'})
 if(!enabled)return res.status(503).json({error:'Local guide only'})
 const topic=req.body?.topic
 if(typeof topic!=='string'||!Object.hasOwn(topics,topic)||Object.keys(req.body).length!==1)return res.status(400).json({error:'Unknown topic'})
 const now=Date.now(),cached=cache.get(topic)
 if(cached&&now<cached.until)return res.status(200).json({answer:cached.answer})
 if(now-start>=60000){start=now;requests=0}
 if(++requests>12)return res.status(429).json({error:'Please try later'})
 try{
  const result=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),
   headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify({model,max_tokens:180,messages:[{role:'user',content:'Explain in plain text in under 90 words. Use one familiar example and one limitation of a simple model. '+topics[topic]}]})})
  if(!result.ok)throw Error('Unavailable')
  const answer=(await result.json())?.choices?.[0]?.message?.content
  if(typeof answer!=='string'||!answer.trim()||answer.length>1800)throw Error('Invalid answer')
  cache.set(topic,{answer,until:now+86400000})
  return res.status(200).json({answer})
 }catch{return res.status(502).json({error:'Explanation unavailable'})}
}
