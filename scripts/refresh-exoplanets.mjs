// Run from the repository root. Only replace the bundled snapshot after validation.
import {readFile,writeFile,rename} from 'node:fs/promises'
import {indexCatalog,tapURL,fromTAP} from '../js/exoplanets.js'
const path='js/data/exoplanets.json'
const previous=indexCatalog(JSON.parse(await readFile(path,'utf8')))
const response=await fetch(tapURL,{signal:AbortSignal.timeout(90000)})
if(!response.ok)throw Error('NASA TAP returned HTTP '+response.status)
const snapshot=fromTAP(await response.json())
const next=indexCatalog(snapshot)
if(next.planets.size<previous.planets.size||next.placed.length<previous.placed.length*.98)throw Error('Possibly incomplete download. Review the archive before replacing data.')
await writeFile(path+'.tmp',JSON.stringify(snapshot))
await rename(path+'.tmp',path)
console.log(next.date,next.planets.size,'planets,',next.hosts.size,'hosts,',next.missing,'unplaced planets')
