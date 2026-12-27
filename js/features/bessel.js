// Fred Espenak, NASA GSFC. 2026 Aug 12 Besselian elements at 18 TT.
// Earth equatorial radii on the fundamental plane. East longitudes positive.
const rad=Math.PI/180, sin=Math.sin,cos=Math.cos,asin=Math.asin,acos=x=>Math.acos(Math.min(1,Math.max(-1,x)))
export const origin=Date.UTC(2026,7,12,18)
export const cities=[['Reykjavík',64.1466,-21.9426,'Atlantic/Reykjavik','iceland/reykjavik'],['Oviedo',43.3619,-5.8494,'Europe/Madrid','spain/oviedo'],['London',51.5074,-.1278,'Europe/London','uk/london']]
export function overlap(d,a,b){
 if(d>=a+b)return 0
 if(d<=Math.abs(a-b))return Math.min(1,(b/a)**2)
 const u=acos((d*d+a*a-b*b)/(2*d*a)),v=acos((d*d+b*b-a*a)/(2*d*b))
 return (a*a*u+b*b*v-d*a*sin(u))/(Math.PI*a*a)
}
export function elements(seconds){
 const t=(seconds+71.4)/3600
 return {x:.475593+t*(.5189288+t*(-.0000773-t*.0000088)),y:.771161+t*(-.2301664+t*(-.0001245+t*.0000037)),
 d:(14.79667-t*(.012065+t*.000003))*rad,mu:(88.74776+15.003093*t-71.4/240)*rad,
 l1:.537954+t*(.000094-t*.0000121),l2:-.008142+t*(.0000935-t*.0000121)}
}
export function local(sec,lat,lon,elev=0){
 const {x,y,d,mu,l1,l2}=elements(sec),f=.99664719,phi=lat*rad,H=mu+lon*rad,u=Math.atan(f*Math.tan(phi)),h=elev/6378137
 const a=cos(u)+h*cos(phi),b=f*sin(u)+h*sin(phi)
 const dx=x-a*sin(H),dy=y-b*cos(d)+a*cos(H)*sin(d),z=b*sin(d)+a*cos(H)*cos(d)
 const L=l1-z*.0046141,M=l2-z*.0045911,sep=Math.hypot(dx,dy)
 const sun=(L+M)*.5,moon=(L-M)*.5
 const angle=asin(sin(phi)*sin(d)+cos(phi)*cos(d)*cos(H)),az=(Math.atan2(-cos(d)*sin(H),cos(phi)*sin(d)-sin(phi)*cos(d)*cos(H))/rad+360)%360
 const q=Math.atan2(sin(H),Math.tan(phi)*cos(d)-sin(d)*cos(H))
 const type=angle/rad<-.83?'Below horizon':sep>L?'No eclipse':sep>Math.abs(M)?'Partial':M<0?'Total':'Annular'
 const factor=(.0046141+.0045911)/2/sun/rad
 return {dx,dy,q,sep,sun,moon,L,M,az,alt:angle/rad,type,cover:type==='Below horizon'?0:overlap(sep,sun,moon),sunDeg:sun*factor,moonDeg:moon*factor}
}
export function circumstances(...site){
 const at=t=>local(t,...site)
 let left=-10700,right=10700
 for(let j=0;j<52;j++){
  const a=(2*left+right)/3,b=(left+2*right)/3
  if(at(a).sep<at(b).sep)right=b;else left=a
 }
 const max=(left+right)/2
 function contact(dir,inner){
  const f=t=>{const p=at(t);return p.sep-(inner?Math.abs(p.M):p.L)}
  let a=max,b=dir*10800
  if(f(max)>0||f(b)<0)return null
  for(let j=0;j<40;j++){const t=(a+b)/2;if(f(t)<0)a=t;else b=t}
  return Math.round(b)
 }
 return [contact(-1,false),contact(-1,true),Math.round(max),contact(1,true),contact(1,false)]
}
// Intersection of shadow axis with the sun-facing side of a spherical globe.
export function shadow(sec){
 const {x,y,d,mu}=elements(sec),v=1-x*x-y*y
 if(v<0)return null
 const z=Math.sqrt(v)
 return [asin(y*cos(d)+z*sin(d))/rad,((Math.atan2(x,z*cos(d)-y*sin(d))-mu)/rad+540)%360-180]
}
