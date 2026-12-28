// The four routes share one clockwise track. Progress -1 is in the hangar,
// 0 is on the runway, 1..50 are public, and 51..56 belong to one team.
(function(root){
'use strict';
const END=56;
const teams=['红','黄','蓝','绿'];
const canLaunch=(min,n)=>min===2?n%2===0:n>=min;
const index=(side,pos)=>(side*13+pos+2)%52;
const onTrack=p=>p>0&&p<=50;
const done=row=>row.filter(p=>p===END).length;
const fresh=(human=0,min=6)=>({
 human,min,turn:human,dice:0,streak:0,last:-1,rolls:0,winner:-1,
 planes:Array.from({length:4},()=>[-1,-1,-1,-1]),captures:[0,0,0,0],was:[0,0,0,0]
});
function valid(s){
 const between=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
 const four=a=>Array.isArray(a)&&a.length===4;
 return s&&between(s.human,0,3)&&between(s.turn,0,3)&&[2,5,6].includes(s.min)&&between(s.dice,0,6)&&
 between(s.streak,0,2)&&between(s.last,-1,3)&&between(s.rolls,0,1e7)&&between(s.winner,-1,3)&&
 four(s.planes)&&s.planes.every(row=>four(row)&&row.every(p=>between(p,-1,END)))&&
 four(s.captures)&&s.captures.every(x=>between(x,0,1e7))&&four(s.was)&&s.was.every(x=>between(x,0,6))
}
function available(s){
 const out=[];
 if(s.dice&&s.winner<0)s.planes[s.turn].forEach((p,i)=>{
  if(p<END&&(p!==-1||canLaunch(s.min,s.dice)))out.push(i)
 });
 return out
}
function advance(s){
 if(s.dice!==6){s.turn=(s.turn+1)%4;s.streak=0;s.last=-1}
 s.dice=0
}
function roll(s,n){
 if(s.winner!==-1||s.dice||!Number.isInteger(n)||n<1||n>6)throw Error('不能掷骰');
 const side=s.turn;
 s.rolls++;s.dice=n;s.was[side]=n;
 if(n===6&&++s.streak===3){
  const i=s.last;
  if(i>=0&&s.planes[side][i]!==END)s.planes[side][i]=-1;
  s.dice=0;advance(s);return 'triple'
 }
 if(!available(s).length){advance(s);return 'pass'}
 return 'pick'
}
function route(start,die){
 if(start===-1)return [{to:0,kind:'launch'}];
 let p=start,sign=1;
 const path=[];
 function add(to,kind){path.push({to,kind});p=to}
 for(let k=0;k<die;k++){
  if(p===END)sign=-1;
  add(p+sign,sign<0?'back':'step')
 }
 // A shortcut may be combined with exactly one colour jump in either order.
 if(p===18){add(30,'fly');add(34,'jump')}
 else if(p<=46&&p%4===2){add(p+4,'jump');if(p===18)add(30,'fly')}
 return path
}
function plan(s,i){
 if(!available(s).includes(i))throw Error('该飞机不能移动');
 const side=s.turn,start=s.planes[side][i],path=route(start,s.dice),hits=[];
 for(let k=0;k<path.length;k++){
  const p=path[k].to;
  if(!onTrack(p)||(k+1<path.length&&!['fly','jump'].includes(path[k+1].kind)))continue;
  s.planes.forEach((row,other)=>{
   if(other===side)return;
   row.forEach((pos,j)=>{
    if(onTrack(pos)&&index(other,pos)===index(side,p))hits.push({side:other,i:j,at:k})
   })
  })
 }
 return {side,i,start,path,to:path.at(-1).to,hits,die:s.dice}
}
function move(s,i){
 const m=plan(s,i),row=s.planes[m.side];
 row[i]=m.to;
 for(const hit of m.hits)s.planes[hit.side][hit.i]=-1;
 s.captures[m.side]+=m.hits.length;
 s.last=i;
 if(done(row)===4){s.winner=m.side;s.dice=0}
 else advance(s);
 return m
}
function ai(s,rng=Math.random){
 const id=s.turn,row=s.planes[id];
 let best=-Infinity,choice=-1;
 for(const i of available(s)){
  const m=plan(s,i),p=m.to;
  let value=(p-m.start)*1.6+18*m.hits.length+rng()*2;
  if(p===END)value+=60;
  if(p>50&&m.start<=50)value+=11;
  if(m.start===-1)value+=row.filter(x=>x>=0&&x<END).length<2?13:6;
  for(const hit of m.hits)value+=s.planes[hit.side][hit.i]*.42;
  if(onTrack(p))for(let j=0;j<4;j++){
   if(j===id)continue;
   for(const other of s.planes[j]){
    if(!onTrack(other))continue;
    const gap=(index(id,p)-index(j,other)+52)%52;
    if(gap>0&&gap<=6&&other+gap<=50)value-=3+p*.07
   }
  }
  if(value>best){best=value;choice=i}
 }
 return choice
}
const api={END,teams,index,onTrack,done,fresh,valid,available,roll,route,plan,move,ai};
if(typeof module!=='undefined')module.exports=api;else root.Aero=api
})(globalThis);
