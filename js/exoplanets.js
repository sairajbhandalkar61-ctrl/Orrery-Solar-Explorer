// The compact file and a TAP response use the same field order. Distances in our
// index are in light-years. Missing parameters must survive conversion as null.
const tapFields='pl_name hostname ra dec sy_dist pl_rade pl_bmasse pl_orbper pl_orbsmax pl_orbeccen disc_year discoverymethod st_teff pl_eqt'.split(' ')
export const fields='name host ra dec dist_ly radius mass period smax ecc year method st_teff teq'.split(' ')
export const tapURL='https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+'+tapFields.join(',')+'+from+pscomppars&format=json'
export const normal=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const num=x=>x!=null && x!=='' && Number.isFinite(+x)?+x:null
export function fromTAP(result){
 const rows=result.map(p=>tapFields.map((f,i)=>{
  if(i===0||i===1||i===11)return p[f]
  const n=num(p[f])
  return i===4&&n!=null?Math.round(n*326.156)/100:n
 }))
 return {date:new Date().toISOString().slice(0,10),source:'NASA Exoplanet Archive PSCompPars',fields,rows}
}
// ICRS to Galactic Cartesian coordinates (see the SOFA ICRS-to-Galactic rotation).
// The Sun is the origin. +X points toward the Galactic centre, +Z to Galactic north.
export function galactic(ra,dec,distance){
 if(!(distance>0)||!Number.isFinite(ra)||!Number.isFinite(dec)||Math.abs(dec)>90||ra<0||ra>360)return null
 const a=ra*Math.PI/180,d=dec*Math.PI/180
 const x=distance*Math.cos(a)*Math.cos(d),y=distance*Math.sin(a)*Math.cos(d),z=distance*Math.sin(d)
 return [-.0548755604*x-.8734370902*y-.4838350155*z,
          .4941094279*x-.4448296300*y+.7469822445*z,
         -.8676661490*x-.1980763734*y+.4559837762*z]
}
export function indexCatalog(data){
 if(data.fields?.join()!==fields.join()||!Array.isArray(data.rows))throw Error('Unknown schema')
 const hosts=new Map(),planets=new Map()
 for(const row of data.rows){
  const [name,host,ra,dec,dist,radius,mass,period,axis,ecc,year,method,temp,teq]=row
  if(typeof name!=='string'||!name||typeof host!=='string'||!host||planets.has(name)||row.length!==fields.length)throw Error('Invalid catalogue row')
  let star=hosts.get(host)
  if(!star){
   star={name:host,worlds:[],pos:null,temp,dist:null,terms:normal(host)}
   hosts.set(host,star)
  }
  if(!star.pos){
   star.pos=galactic(ra,dec,dist)
   if(star.pos)star.dist=dist
  }
  star.temp??=temp
  const p={name,host,radius,mass,period,axis,ecc,year,method,teq,term:normal(name)}
  if(host==='KOI-351')p.alias=p.term.replace('koi351','kepler90')
  if(host==='Proxima Cen')p.alias=p.term.replace('proximacen','proximacentauri')
  star.worlds.push(p)
  planets.set(name,p)
 }
 const systems=[...hosts.values()].sort((a,b)=>(a.dist??Infinity)-(b.dist??Infinity)||a.name.localeCompare(b.name))
 for(const s of systems){
  s.worlds.sort((a,b)=>a.period>0&&b.period>0?a.period-b.period:a.axis>0&&b.axis>0?a.axis-b.axis:(b.period>0)-(a.period>0)||a.name.localeCompare(b.name))
  if(s.name==='Proxima Cen')s.terms+=' proximacentauri'
  if(s.name==='KOI-351')s.terms+=' kepler90'
 }
 const placed=systems.filter(s=>s.pos)
 return {hosts,systems,planets,placed,date:data.date,missing:systems.filter(s=>!s.pos).reduce((tot,s)=>tot+s.worlds.length,0)}
}
export function findSystems(catalog,query,filter){
 const term=normal(query)
 return catalog.systems.filter(s=>{
  if(filter==='near'&&(!s.pos||s.dist>100))return false
  if(filter==='multi'&&s.worlds.length<2)return false
  if(filter==='unknown'&&s.pos)return false
  return !term||s.terms.includes(term)||s.worlds.some(p=>p.term.includes(term)||p.alias?.includes(term))
 })
}
export function locationOnOrbit(world,days,initialAngle){
 // Model phases and a common reference plane. No epoch or viewing geometry inferred.
 const e=world.ecc>=0&&world.ecc<1?world.ecc:0
 const mean=initialAngle+(world.period>0?days%world.period/world.period*2*Math.PI:0)
 let E=mean
 for(let i=0;i<16;i++){
  const step=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E))
  E-=Math.max(-1,Math.min(1,step))
  if(Math.abs(step)<1e-8)break
 }
 return [Math.cos(E)-e,Math.sqrt(1-e*e)*Math.sin(E)]
}
