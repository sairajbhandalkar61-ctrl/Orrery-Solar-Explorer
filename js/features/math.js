import {elementsAt,pos} from '../orbits.js'
export const AU=149597870.7,C=299792.458,G=6.67430e-20,DAY=86400,J2000=946728000000,TAU=2*Math.PI
export const names=['Sun','Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune']
export const masses=[1.98847e30,3.3011e23,4.8675e24,5.97237e24,6.4171e23,1.8982e27,5.6834e26,8.681e25,1.02413e26]
export const radii=[695700,2439.7,6051.8,6371,3389.5,69911,58232,25362,24622]
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
// Same uncorrected J2000 ecliptic elements for every shared experiment. UTC approximates TDB.
export function xyz(i,ms){
 if(!i)return [0,0,0]
 const o=elementsAt(i,(ms-J2000)/86400000)
 return pos(o,o.E,o.a*AU)
}
export function velocity(i,ms){
 const left=xyz(i,ms-60000)
 return xyz(i,ms+60000).map((n,j)=>(n-left[j])/120)
}
export function leg(from,to,ms){
 const source=xyz(from,ms)
 let t=0
 for(let n=0;n<5;n++)t=distance(source,xyz(to,ms+t*1000))/C
 return t
}
export function random(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
export function roche(r,density,moon){return 2.44*r*Math.cbrt(density/moon)}
