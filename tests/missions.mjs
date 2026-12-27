import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {interpolate,sample} from '../js/features/vectors.js'
import {distance} from '../js/features/math.js'
import handler from '../api/horizons.js'
for(const key of ['artemis','voyager','clipper','moon','earth','jupiter','voyagerEarth','clipperEarth']){
 const {rows,coverage}=JSON.parse(readFileSync('js/data/missions/'+key+'.json'))
 let worst=0
 for(let i=1;i<rows.length-1;i+=2){
  const estimate=interpolate(rows[i-1],rows[i+1],(rows[i][0]-rows[i-1][0])/(rows[i+1][0]-rows[i-1][0]))
  worst=Math.max(worst,distance(estimate,rows[i].slice(1)))
 }
 assert.ok(distance(sample(rows,rows[0][0]),rows[0].slice(1))<.001)
 assert.ok(Math.abs(Date.parse(coverage[0].replace(' ','T')+'Z')/86400000+2440587.5-rows[0][0])<1e-6)
 console.log(key,rows.length,'max withheld midpoint error (km)',worst.toFixed(3))
 assert.ok(worst<(key==='artemis'?20:1))
}
const res={status(v){this.code=v;return this},json(d){this.data=d},setHeader(){}}
for(const [mission,from,to,code] of [['voyager','2443936.5','2443937.5',200],['../env','2443936','2443937',400],['earth','2443936','2443947',400],['earth','2443936','2443937',404]]){
 await handler({method:'GET',query:{mission,from,to}},res);assert.equal(res.code,code)
}
