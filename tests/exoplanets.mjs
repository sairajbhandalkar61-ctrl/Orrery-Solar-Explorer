import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {fromTAP,galactic,indexCatalog,findSystems,locationOnOrbit} from '../js/exoplanets.js'
import {projection} from '../js/stellar-disk.js'
const data=JSON.parse(await fs.readFile(new URL('../js/data/exoplanets.json',import.meta.url),'utf8'))
const c=indexCatalog(data)
assert.equal(c.planets.size,data.rows.length)
assert.ok(c.systems.length>4000)
if(data.date==='2026-07-12'){
 assert.equal(c.planets.size,6298)
 assert.equal(c.systems.length,4716)
 assert.equal(c.placed.length,4689)
 assert.equal(c.missing,27)
}
const t=c.hosts.get('TRAPPIST-1')
assert.ok(t.worlds.length>=7)
assert.equal(findSystems(c,'TRAPPIST-1 e','multi')[0],t)
assert.equal(findSystems(c,'Proxima Centauri b','near')[0].name,'Proxima Cen')
assert.ok(findSystems(c,'Kepler 90 b','multi').length>0)
assert.equal(findSystems(c,'','unknown').length,c.systems.length-c.placed.length)
assert.ok(findSystems(c,'','near').every(s=>s.dist>0&&s.dist<=100))
const axis=galactic(266.4051,-28.936175,1)
assert.ok(Math.abs(axis[0]-1)<1e-7)
assert.ok(galactic(192.85948,27.12825,1)[2]>.999999)
assert.equal(galactic(null,null,34),null)
assert.equal(galactic(0,0,null),null)
for(const s of c.placed){
 assert.ok(Math.abs(Math.hypot(...s.pos)-s.dist)<1e-5)
 for(const angle of [[-.4,.65,-.23],[0,0,0],[Math.PI,-Math.PI/2,.25]]){
  const p=projection(...angle).project(...s.pos)
  assert.ok(Math.abs(Math.hypot(...p)-s.dist)<1e-5)
 }
}
for(const p of c.planets.values()){
 assert.ok(c.hosts.get(p.host).worlds.includes(p))
 const [u,v]=locationOnOrbit(p,0,.79)
 const [x,y]=locationOnOrbit(p,p.period||200,.79)
 assert.ok(Math.hypot(x-u,y-v)<1e-6)
 const [a,b]=locationOnOrbit(p,(p.period||1)*.5,.79)
 assert.ok(Number.isFinite(a+b))
 if(p.period>0)assert.ok(Math.hypot(a-u,b-v)>.01)
 else assert.deepEqual([a,b],[u,v])
}
const row={pl_name:'Test b',hostname:'Test',ra:80,dec:-12,sy_dist:10,discoverymethod:'Transit',pl_orbeccen:0}
const live=indexCatalog(fromTAP([row]))
assert.equal(live.placed[0].dist,32.62)
assert.equal(live.planets.get('Test b').radius,null)
assert.equal(live.planets.get('Test b').ecc,0)
assert.throws(()=>indexCatalog(fromTAP([row,row])))
assert.equal(indexCatalog(fromTAP([{...row,sy_dist:null}])).missing,1)
console.log('PASS',c.planets.size,'planets,',c.systems.length,'hosts,',c.placed.length,'mapped. Checked positions, periods, search and TAP conversion.')
