import {elements} from './elements.js'
const PI=Math.PI, TAU=PI*2, RAD=PI/180,cos=Math.cos,sin=Math.sin
export function planetPath(i,day){
 const o=elementsAt(i,day)
 return {size:o.a,at:a=>pos(o,a,o.a),current:refine(i,day,pos(o,o.E,o.a))}
}
export function spanAU(i,j,date){
 const get=k=>{if(!k)return [0,0,0];let o=elementsAt(k,(date-946728000000)/86400000);return refine(k,(date-946728000000)/86400000,pos(o,o.E,o.a))}
 let a=get(i),b=get(j)
 return Math.hypot(...a.map((v,k)=>v-b[k]))
}
export function elementsAt(i,day){
 let t=day/36525,b=elements[i-1]
 let [a,e,I,L,w,N]=b.slice(0,6).map((v,j)=>(v+b[j+6]*t)*(j>1?RAD:1))
 let M=(L-w)%TAU,E=M
 for(let j=0;j<6;j++) E-=(E-e*sin(E)-M)/(1-e*cos(E))
 let p=w-N,sq=Math.sqrt(1-e*e)
 return {E,e,a,ax:cos(p)*cos(N)-sin(p)*sin(N)*cos(I),ay:cos(p)*sin(N)+sin(p)*cos(N)*cos(I),az:sin(p)*sin(I),bx:sq*(-sin(p)*cos(N)-cos(p)*sin(N)*cos(I)),by:sq*(-sin(p)*sin(N)+cos(p)*cos(N)*cos(I)),bz:sq*cos(p)*sin(I)}
}
export function pos(o,a,R){let u=(cos(a)-o.e)*R,v=sin(a)*R;return [u*o.ax+v*o.bx,u*o.ay+v*o.by,u*o.az+v*o.bz]}
export function solarDistance(i,date){let o=elementsAt(i,(date-946728000000)/86400000);return Math.hypot(...refine(i,(date-946728000000)/86400000,pos(o,o.E,o.a)))}

// The optional correction interpolates residuals, never heliocentric positions.
let table=null,weights=null
export function calibration(rows,strengths=null){table=rows;weights=strengths}
export function refine(i,day,xyz){
 const list=table?.[i-1]
 if(!list||day<list[0][0]||day>list.at(-1)[0])return xyz
 let lo=0,hi=list.length-1
 while(hi-lo>1){let m=(lo+hi)>>1;if(day<list[m][0])hi=m;else lo=m}
 const a=list[lo],b=list[hi],u=(day-a[0])/(b[0]-a[0])
 const w=weights?.[i-1]??1
 return xyz.map((v,k)=>v+w*(a[k+1]*(1-u)+b[k+1]*u))
}
