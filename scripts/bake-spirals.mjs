// Optional offline cache for faster first paint. Both maps can also be
// generated in a worker from the same field if the asset fails to load.
// From the repository root, run node scripts/bake-spirals.mjs with ImageMagick.
import {spawnSync} from 'node:child_process'
import {spiralLight} from '../js/spiral-light.js'
for(const [second,size,name] of [[false,1440,'primary'],[true,960,'companion']]){
 const pixelData=spiralLight(size,second)
 const args=['-size',size+'x'+size,'-depth','8','rgba:-','-background','black','-alpha','remove','-alpha','off','-quality','90','assets/spiral-'+name+'.webp']
 const result=spawnSync('convert',args,{input:pixelData})
 if(result.error||result.status)throw result.error??Error(result.stderr.toString())
}
