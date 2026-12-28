(function(root){
'use strict';
// All geometry, including the two separate halves of each inside corner,
// is expressed in the same coordinate system as the board viewBox.
const size=884;
const paint=[
 ['#eb5646','#ba3329','#ff8776'],['#ffda45','#bc7905','#ffe887'],
 ['#4eb3eb','#1966ad','#88d3ff'],['#53c78c','#14805a','#89e3b7']
];
const rot=([x,y],n)=>{for(let k=0;k<n;k++)[x,y]=[size-y,x];return [x,y]};
const quarter=[[442,42],[504,42],[566,42],[622,56],[637,114],[637,175],
 [620,231],[653,264],[709,247],[770,247],[828,262],[842,318],[842,380]];
const track=Array.from({length:52},(_,i)=>rot(quarter[i%13],Math.floor(i/13)+2));
const branch=(s,p)=>rot([442,112+(p-51)*56],s+2);
const runway=s=>rot([672,32],s+2);
const dock=(s,i)=>rot([754+(i%2)*68,59+Math.floor(i/2)*68],s+2);
function point(s,i,p){
 if(p<0)return dock(s,i);
 if(!p)return runway(s);
 if(p<=50)return track[Aero.index(s,p)];
 if(p===56)return rot([[407,381],[442,381],[477,381],[442,413]][i],s+2);
 return branch(s,p)
}
function heading(s,p){
 if(p<0)return (s+2)*90;
 const a=point(s,0,p),b=p>=55?[442,442]:point(s,0,p+1);
 return Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*2/Math.PI)*90+90
}
const at=([x,y],body,deg=0)=>'<g transform="translate('+x+' '+y+') rotate('+deg+')">'+body+'</g>';
const box=(x,y,w,h,c,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const poly=(points,c)=>'<polygon points="'+points+'" fill="'+c+'" stroke="'+c+'" stroke-width="2" stroke-linejoin="round"/>';
const circle=(r,c)=>'<circle r="'+r+'" fill="'+c+'"/>';
const doubleArrow='<path d="M-13-10L-3 0L-13 10M2-10L12 0L2 10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
const arrow='<path d="M-12-18H0Q5-18 5-13V0H14L0 18L-14 0H-5V-8H-12Z" stroke="#173e5f" stroke-width="2.8" stroke-linejoin="round" fill="white"/>';
function board(){
 let art=box(0,0,size,size,'#133753',16);
 for(let s=0;s<4;s++){
  const c=paint[s][0],tile=n=>paint[(s+n)%4][0],flight=paint[(s+2)%4][0];
  // Each wing has 13 public cells. A shortcut belongs to the opposite side.
  let a=box(412,3,60,79,c)+at([442,42],arrow);
  a+=box(474,3,60,79,tile(1))+box(536,3,59,79,tile(2));
  a+=poly('598,5 675,81 598,81',tile(3));
  a+=box(598,85,78,58,c)+box(598,146,78,58,tile(1));
  a+=poly('598,208 675,208 598,285',tile(2))+poly('676,211 676,287 600,287',tile(3));
  a+=box(680,208,58,79,c)+box(741,208,58,79,tile(1));
  a+=poly('803,209 879,286 803,286',tile(2));
  a+=box(802,290,79,58,tile(3))+box(802,351,79,59,c);
  // Broad, uninterrupted colour bands replace thin dashed routes.
  a+=box(289,204,306,40,flight,3);
  a+=at([350,224],doubleArrow)+at([534,224],doubleArrow);
  for(let k=0;k<5;k++)a+=box(412,85+56*k,60,54,c,5);
  a+=at([442,224],circle(20,'#183954')+circle(17,'#fff'));
  a+=poly('364,365 520,365 442,441',c);
  // The four launch pads sit next to the first (triangular) track cell.
  a+=poly('620,5 701,5 701,65 681,65',paint[s][1]);
  a+=at([677,34],doubleArrow,90);
  a+=box(710,14,157,158,c,17);
  for(let i=0;i<4;i++)a+=at(dock(2,i),circle(30,paint[s][1])+circle(27,'#ffffffa6'));
  art+='<g transform="rotate('+((s+2)*90)+' 442 442)">'+a+'</g>'
 }
 art+=at([442,442],circle(13,'#133753')+circle(8,'#fff'));
 return art
}
function plane(s){
 const [c,d]=paint[s];
 return '<svg aria-hidden="true" viewBox="-32 -32 64 64">'+circle(30,d)+circle(27.5,'#fff')+circle(24,'#f7fbff')+
  '<path d="M0-23Q4-23 4-16L5-8L21-1V5L5 2L3 14L10 18V22L0 20L-10 22V18L-3 14L-5 2L-21 5V-1L-5-8L-4-16Q-4-23 0-23Z" fill="'+c+'" stroke="'+d+'" stroke-width="1.5" stroke-linejoin="round"/>'+
  '<path d="M-9-18H9" fill="none" stroke="'+d+'" stroke-width="3" stroke-linecap="round"/></svg>'
}
root.MapArt={size,paint,track,branch,dock,runway,point,heading,plane,board}
})(globalThis);
