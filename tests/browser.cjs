const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.ORRERY_URL||'http://127.0.0.1:8000/'
const sizes=[[320,568],[360,800],[390,844],[430,932],[844,390],[768,1024],[1366,768],[1920,1080]]
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,acceptDownloads:true})
 p.setDefaultTimeout(20000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)})
 p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))errors.push(r.status()+' '+r.url())})
 await p.route('https://services.swpc.noaa.gov/**',r=>r.abort())
 const wait=ms=>p.waitForTimeout(ms)
 const click=sel=>p.locator(sel).first().click()
 const shot=name=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+name+'.png'}):null
 const mode=async id=>{await p.evaluate(id=>document.querySelector('[data-mode="'+id+'"]').click(),id);await p.waitForSelector('#controls .labBody>*');await wait(60)}
 const leave=()=>click('#exitMode')
 const set=async(sel,v)=>p.locator(sel).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v)
 await p.goto(url)
 await p.waitForSelector('#showcase[open]')
 assert.equal(await p.textContent('#featureName'),'Saturn')
 await click('[data-jump="planets"]');await click('#nextGlobe')
 assert.equal(await p.textContent('#featureName'),'Earth')
 await click('#miniNav')
 await click('#frontLinks [data-open="home"]')
 await p.waitForSelector('#showcase',{state:'hidden'})
 await wait(600)
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});await wait(350)
  const stats=await p.evaluate(()=>{
   const rect=e=>e.getBoundingClientRect(),q=s=>[...document.querySelectorAll(s)].filter(e=>e.offsetWidth)
   const tags=q('#labels .tag').map(rect),overlaps=tags.some((a,i)=>tags.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2))
   const overflow=q('#timeline button,#maptools button,#modes button,header button,#invite button').filter(e=>rect(e).left<-.5||rect(e).right>innerWidth+.5||rect(e).bottom>innerHeight+.5).map(e=>e.id||e.textContent)
   return {width:document.documentElement.scrollWidth,labels:tags.length,overlaps,overflow}
  })
  console.log(width,height,stats)
  if(stats.width>width||stats.overflow.length||stats.labels<9||stats.overlaps)errors.push('Layout '+width)
  await shot('map-'+width)
 }
 await p.setViewportSize({width:390,height:844});await wait(240)
 await click('#invite [data-mode]');await p.fill('#guess','20');await p.fill('#message','private-test')
 await click('#send');await wait(400);await shot('mars-mail')
 await click('#skip');assert.match(await p.textContent('#result'),/error/)
 const result=await p.textContent('#result')
 await click('#shareExperiment');const link=await p.inputValue('#shareURL')
 assert.ok(!link.includes('private-test'));await p.keyboard.press('Escape');await leave()
 const other=await browser.newPage({viewport:{width:390,height:844}})
 await other.goto(link);await other.waitForSelector('#guess',{timeout:5000});assert.equal(await other.inputValue('#guess'),'');assert.equal(await other.inputValue('#message'),'')
 await other.fill('#guess','20');await other.click('#send');await other.click('#skip')
 assert.equal(await other.textContent('#result'),result);await other.close();console.log('Fresh challenge passed')
 await click('#more');await click('#panel [data-mode=sandbox]');await click('#run');await wait(390);await click('#run')
 await set('#preset',5);assert.equal(await p.inputValue('#gravity'),'2');await click('#undo');assert.equal(await p.inputValue('#gravity'),'1')
 await click('#step');await click('#clear');await leave()
 await mode('weather');await wait(280)
 const old=await p.textContent('#weatherData');assert.match(old,/Offline example/);await click('#storm');assert.match(await p.textContent('#weatherData'),/G5/);await click('#storm');assert.equal(await p.textContent('#weatherData'),old);await leave()
 await mode('roche');await click('#inward');await set('#rocheSpeed',2);await wait(1100);await shot('roche');assert.match(await p.textContent('#fate'),/mantle/);await click('#again');await leave()
 await mode('eclipse');assert.match(await p.textContent('#reading'),/Total/);await shot('totality')
 await set('#city',2);assert.match(await p.textContent('#reading'),/Partial/);await leave()
 await mode('missions')
 for(const key of [0,1,2]){
  await set('#mission',key);await click('#dataView');await p.waitForFunction(()=>document.querySelector('#milestone').textContent.includes('TDB'))
  await set('#seek',570);if(key===2)await click('#rotateFrame')
  await wait(120);console.log(await p.innerText('#milestone'))
 }
 await shot('artemis');await leave()
 await click("#more");await click("#panel [data-mode=studio]");await p.fill('#pname','Aurora');const out=p.waitForEvent('download');await click('#export')
 const file=await out;await p.fill('#pname','B');await p.setInputFiles('#planetFile',await file.path());await p.waitForFunction(()=>document.getElementById('pname').value==='Aurora')
 await click('#launchWorld');await p.waitForSelector('#preset');await leave()
 for(const key of ['flight','pulse','art','history','passport','birthday','nova']){
  console.log("Checking",key);await click("#more");await click("#panel [data-mode="+key+"]");await p.waitForSelector("#controls .labBody>*")
  if(key==='flight'){await click('#autoFlight');await wait(4800);await click('#surfaceView');await shot('surface');await click('#orbit')}
  if(key==='art'){
   const photo=p.waitForEvent('download',{timeout:30000});await click('#wall');const d=await photo
   const png=require('node:fs').readFileSync(await d.path());assert.equal(png.subarray(1,4).toString(),'PNG');assert.ok(png.length>5000)
  }
  if(key==='nova'){await p.fill('#words','Show 2050');await p.press('#words','Enter');assert.match(await p.textContent('#reply'),/2050/)}
  await leave()
 }
 await p.setViewportSize({width:1366,height:768});await wait(300)
 let canvasCount
 for(let i=0;i<10;i++){
  for(const key of ['sandbox','weather','roche','missions','eclipse'])await mode(key)
  await leave()
  const count=await p.locator('canvas').count()
  if(i===0)assert.ok(count>0)
  else assert.equal(count,canvasCount)
  canvasCount=count
  console.log('Mode cycle',i+1,'canvas elements',count)
 }
 await p.keyboard.press('/');await p.fill('#query','Earth');await p.keyboard.press('Escape')
 await click('#labels [aria-label="Visit Earth"]');await wait(1200);console.log('GPU globe',await p.getAttribute('#system','data-renderer'));await click('#back');await wait(1000)
 for(const page of ['universe','expedition','pulsar','galaxy-collision','research']){
  console.log('Checking',page)
  await p.goto('about:blank');await p.goto(url+'#/'+page);await p.waitForSelector('#scBack');await wait(340)
  if(page==='universe'||page==='expedition'){
   await click('#science .scTabs [data-mode]');await p.waitForSelector(page==='universe'?'#era':'#logbook');await leave()
  }else await click('#scBack')
 }
 for(const page of ['black-hole','flight/voyager','view/0,0,0,0,1,0,1750000000000,0','v2/invalid']){
  console.log('Checking',page);await p.goto('about:blank');await p.goto(url+'#/'+page);await wait(450)
  if(page==='black-hole'){
   await click('button[data-page="1"]');await set('#approach',100)
   assert.ok(+await p.getAttribute('#stretch','rx')>50)
   await click('button[data-page="2"]');await set('#radius',0);assert.match(await p.innerText('#farTime'),/31h/)
  }
 }
 await browser.close();assert.deepEqual(errors,[])
 console.log('PASS')
})().catch(e=>{console.error(e);process.exit(1)})
