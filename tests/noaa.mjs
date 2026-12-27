import {read,parse,gLevel,stale} from '../js/features/noaa.js'
import assert from 'node:assert/strict'
const now=Date.UTC(2026,11,27),time_tag='2026-12-27T00:00:00'
const bad={active:true,proton_density:null,proton_speed:600,time_tag}
assert.throws(()=>parse('wind',[bad]))
assert.throws(()=>parse('kp',[{Kp:'',time_tag}]))
assert.throws(()=>parse('aurora',{}))
assert.equal(parse('wind',[{...bad,proton_density:5},{...bad,active:false,proton_density:8}]).density,5)
assert.equal(parse('kp',[['time_tag','Kp'],[time_tag,'6']]).value,6)
let s=new AbortController().signal,calls=0
let mock=async()=>{calls++;return {ok:true,json:async()=>[{Kp:7,time_tag}]}}
const row=await read('kp',s,now,mock)
await read('kp',s,now+120000,mock);assert.equal(calls,1)
const offline=async()=>{throw Error('offline')}
const old=await read('kp',s,now+18000000,offline)
assert.equal(old.value.value,7);assert.ok(stale('kp',old.value,now+18000000))
assert.equal((await read('wind',s,now,offline)).offline,true)
assert.equal(gLevel(9),5)
