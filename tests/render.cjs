const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.ORRERY_URL||'http://127.0.0.1:8000/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader']})
 for(const fallback of [false,true]){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  p.setDefaultTimeout(20000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(disable=>{
   window.links=[];window.draws=0
   if(disable){
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
     if(type==='webgl2')return null
     return get.call(this,type,...args)
    }
   }else{
    const proto=WebGL2RenderingContext.prototype
    const link=proto.linkProgram,draw=proto.drawElements
    proto.linkProgram=function(prog){
     link.call(this,prog)
     window.links.push(this.getProgramParameter(prog,this.LINK_STATUS)||this.getProgramInfoLog(prog))
    }
    proto.drawElements=function(...a){window.draws++;return draw.apply(this,a)}
   }
  },fallback)
  await p.goto(url+'#/home')
  await p.click('#more');await p.click('#panel [data-util=grid]')
  await p.waitForTimeout(500)
  if(!fallback)await p.waitForFunction(()=>window.draws>0)
  await p.click('#more');await p.click('#panel [data-util=vector]')
  await p.click('#more');await p.click('#panel [data-util=hide]')
  await p.click('#unhide')
  await p.click('#labels [aria-label="Visit Earth"]')
  if(!fallback){
   await p.waitForSelector('#system[data-renderer=webgl]')
   await p.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/textures/night.webp')))
   assert.deepEqual(await p.evaluate(()=>window.links),[true,true])
  }else{
   await p.waitForTimeout(1500)
   await p.waitForSelector('#system[data-renderer=canvas]')
   assert.ok(await p.evaluate(()=>{
    const c=document.querySelector('#system')
    return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0)
   }))
  }
  await p.click('#back');await p.waitForTimeout(1000)
  await p.click('#more');await p.selectOption('#qualityPreset','1')
  assert.equal(await p.evaluate(()=>window.lowPower),true)
  await p.click('#panel [data-mode=nova]');await p.fill('#words','Take me to Saturn')
  await p.press('#words','Enter');await p.click('#confirmAction')
  await p.waitForSelector('#back')
  assert.deepEqual(errors,[])
  console.log(fallback?'PASS Canvas fallback':'PASS WebGL grid, Earth and night texture')
  await p.close()
 }
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
