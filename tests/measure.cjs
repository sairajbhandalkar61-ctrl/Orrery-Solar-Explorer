const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader']})
 for(const [width,height] of [[390,844],[1366,768]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<700})
  await p.goto((process.env.ORRERY_URL||'http://127.0.0.1:8000/')+'#/home');await p.waitForTimeout(1400)
  console.log(width,await p.evaluate(async()=>{
   const samples=[]
   let last=0
   await new Promise(resolve=>requestAnimationFrame(function frame(t){
    if(last)samples.push(t-last)
    last=t
    if(samples.length===90)resolve()
    else requestAnimationFrame(frame)
   }))
   const res=performance.getEntriesByType('resource')
   return {requests:res.length,bytes:[...res,...performance.getEntriesByType('navigation')].reduce((s,x)=>s+x.decodedBodySize,0),
    mean:samples.reduce((s,x)=>s+x,0)/samples.length,p95:samples.sort((a,b)=>a-b)[85]}
  }))
  await p.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
