export const $=id=>document.getElementById(id)
export const date=ms=>new Date(ms).toISOString().slice(0,10)
export const time=ms=>new Date(ms).toISOString().slice(11,19)+' UTC'
export const duration=t=>Math.floor(t/60)+'m '+String(Math.floor(t%60)).padStart(2,'0')+'s'
export const select=(id,label,values)=>'<label>'+label+'<select id="'+id+'">'+values.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select></label>'
export const slider=(id,title,min,max,n,step=1)=>'<label>'+title+'<output id="'+id+'Out">'+n+'</output><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+n+'"></label>'
export const how=(text,url,title='Source')=>'<details><summary>How it works</summary><p>'+text+'</p>'+(url?'<a href="'+url+'" rel="noopener noreferrer" target="_blank">'+title+'</a>':'')+'</details>'
export const label=(c,str,x,y,color='#fff',size=13)=>{
 c.save();c.fillStyle=color;c.font='500 '+size+'px Roboto, sans-serif';c.textAlign='center';c.shadowColor='#000';c.shadowBlur=6;c.fillText(str,x,y);c.restore()
}
export function dot(c,x,y,r,col,halo=0){
 c.save();c.fillStyle=col;c.shadowColor=col;c.shadowBlur=halo;c.beginPath();c.arc(x,y,Math.max(.01,r),0,2*Math.PI);c.fill();c.restore()
}
export function ellipse(c,x,y,r,h,col='#ffffff47',dash=[]){
 c.save();c.strokeStyle=col;c.setLineDash(dash);c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.stroke();c.restore()
}
export function download(name,blob){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
export function save(key,data){try{localStorage.setItem('orrery2.'+key,JSON.stringify(data))}catch{}}
export function load(key,def){try{return JSON.parse(localStorage.getItem('orrery2.'+key))??def}catch{return def}}
export function badge(name){const b=new Set(load('passport',[]));if(!b.has(name)){b.add(name);save('passport',[...b])}}
