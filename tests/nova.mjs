import assert from 'node:assert/strict'
import handler from '../api/nova.js'
import {command} from '../js/features/nova.js'
assert.deepEqual(command('Take me to Saturn'),['visit','Visit Saturn',6])
assert.equal(command('Visit Mars and Saturn'),null)
assert.equal(command('Show 2051'),null)
assert.equal(command('Double gravity in the sandbox')[0],'sandbox')
const res={status(c){this.code=c;return this},json(body){this.data=body},setHeader(){}}
const test=(body,method='POST')=>handler({method,body},res)
delete process.env.NOVA_API_KEY
await test(null,'GET');assert.equal(res.data.enabled,false)
await test({topic:'mail'});assert.equal(res.code,503)
Object.assign(process.env,{NOVA_ENDPOINT:'https://example.invalid/completions',NOVA_MODEL:'test',NOVA_API_KEY:'test-only'})
let calls=0
globalThis.fetch=async(url,req)=>{
 calls++;assert.equal(url,process.env.NOVA_ENDPOINT)
 assert.match(req.body,/Mars/)
 return {ok:true,json:async()=>({choices:[{message:{content:'Example response'}}]})}
}
for(const req of [{topic:'__proto__'},{topic:'mail',text:'private'},null]){
 await test(req);assert.equal(res.code,400)
}
await test({topic:'mail'});await test({topic:'mail'})
assert.equal(calls,1);assert.equal(res.data.answer,'Example response')
