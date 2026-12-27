// Fixed, reviewed local data only. Both bounds are Julian dates in TDB.
import {readFile} from 'node:fs/promises'
const keys=['clipper','artemis','voyager','earth','moon','clipperEarth','voyagerEarth','jupiter']
export default async function handler(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'GET required'})
 const {mission,from,to}=req.query
 if(!keys.includes(mission)||![from,to].every(n=>typeof n==='string'&&/^\d{7}(\.\d{1,10})?$/.test(n))||+from>+to||+to-Number(from)>10)return res.status(400).json({error:'Specify mission, from and to in JD TDB, up to ten days.'})
 try{
  const file=await readFile(process.cwd()+'/js/data/missions/'+mission+'.json','utf8')
  const data=JSON.parse(file)
  const rows=data.rows.filter(([jd])=>jd>=Number(from)&&jd<=Number(to))
  if(!rows.length)return res.status(404).json({error:'Outside coverage',coverage:data.coverage})
  res.setHeader('Cache-Control','public, s-maxage=86400')
  return res.status(200).json({...data,rows})
 }catch{return res.status(503).json({error:'Source data unavailable'})}
}
