import assert from 'node:assert/strict'
globalThis.self=globalThis
let prior,mode
globalThis.postMessage=({centers,frames})=>{
 assert(frames.every(f=>f.length===72000))
 const sep=centers.map(([a,b,c,d])=>Math.hypot(a-c,b-d))
 assert(sep.every(Number.isFinite))
 if(mode==='capture')prior=centers
 if(mode==='retro')assert.deepEqual(prior,centers)
 console.log(mode,centers.length,sep[0],Math.min(...sep),sep.at(-1))
}
await import('../../js/tides.js')
for(mode of ['capture','retro','flyby'])self.onmessage({data:mode})
