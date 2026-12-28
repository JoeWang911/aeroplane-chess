(()=>{
'use strict';
const $=s=>document.querySelector(s),A=Aero,M=MapArt;
const load=(key,d)=>{try{return JSON.parse(localStorage.getItem('fly.v1.'+key))??d}catch{return d}};
const save=(key,value)=>{try{localStorage.setItem('fly.v1.'+key,JSON.stringify(value))}catch{}};
const old=load('match',null);
let state=A.valid(old?.state)?old.state:A.fresh(0,2),logs=state===old?.state&&Array.isArray(old.logs)?old.logs:[];
let audio,sound=load('audio',true),speed=Number(load('speed',2)),auto=false,phase='idle',version=0,modal='',timer;
if(![1,2,4].includes(speed))speed=1;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const actors=Array.from({length:4},()=>[]);
const team=s=>A.teams[s]+'队',who=s=>s===state.human?'你':team(s);
const need=()=>({2:'2、4、6',5:'5、6',6:'6'})[state.min];
const takeoff=()=>need()+' 点起飞';
const manual=()=>state.turn===state.human&&!auto;
const text=(s,v)=>$(s).textContent=v;
const store=()=>save('match',{state,logs});
function wake(){
 if(!sound||document.hidden)return;
 try{
  if(!audio||audio.state==='closed')audio=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state!=='running')audio.resume().catch(()=>{})
 }catch{}
}
function click(hz=560,len=.065,vol=.055){
 if(!sound||audio?.state!=='running')return;
 const src=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
 src.type='triangle';src.frequency.value=hz;src.frequency.exponentialRampToValueAtTime(hz*.48,t+len);
 v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);
 src.connect(v).connect(audio.destination);src.start(t);src.stop(t+len)
}
document.addEventListener('pointerdown',wake,{passive:true});
document.addEventListener('keydown',wake);
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio?.suspend().catch(()=>{});else if(audio)wake()});
window.addEventListener('pageshow',()=>{if(audio)wake()});
function syncTools(){
 $('#auto').setAttribute('aria-pressed',String(auto));text('#auto span',auto?'取消托管':'托管');
 $('#speed').classList.toggle('fast',speed!==1);text('#speed span',speed+'× 速度');
 $('#audio').innerHTML='<svg><use href="#'+(sound?'sound':'mute')+'"/></svg>';
 $('#audio').title=sound?'关闭音效':'开启音效';$('#audio').setAttribute('aria-label',$('#audio').title)
}
function announce(msg){
 clearTimeout(timer);text('#announce',msg);timer=setTimeout(()=>text('#announce',''),Math.max(430,1050/speed))
}
function remember(msg){logs.unshift({no:state.rolls,msg});logs.length=Math.min(logs.length,80)}
function die(n){
 const points=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
 $('#dice').classList.toggle('red',n===1||n===4);
 $('#dice').innerHTML=points[n].map(i=>'<i style="grid-area:'+Math.ceil(i/3)+'/'+((i-1)%3+1)+'"></i>').join('');
 $('#dice').setAttribute('aria-label',n+' 点')
}
// Keep the same die on the board until the acting team's result has been read.
function showThrow(s){
 clearTimeout(timer);text('#announce','');
 const box=$('#throw');
 box.classList.remove('above');
 box.style.setProperty('--team',M.paint[s][2]);
 text('#throwTeam',team(s));text('#throwResult','掷骰中');
 box.insertBefore($('#dice'),$('#throwResult'));box.hidden=false
}
function hideThrow(){
 $('#throw').hidden=true;
 $('#roll').insertBefore($('#dice'),$('#label'));
 $('#roll').classList.remove('pending')
}
function recentRolls(){
 return [1,2,3].map(k=>(state.human+k)%4).filter(s=>state.was[s])
  .map(s=>A.teams[s]+' '+state.was[s]+'点').join('　')
}
function position(el,pt){
 el.style.left=pt[0]*100/M.size+'%';el.style.top=pt[1]*100/M.size+'%'
}
function drawPieces(){
 $('#marks').replaceChildren();
 const available=phase==='pick'&&manual()?A.available(state):[];
 for(let s=0;s<4;s++){
  const row=state.planes[s];
  row.forEach((p,i)=>{
   const el=actors[s][i],stack=p>=0&&p<56?row.filter(x=>x===p).length:1;
   el.hidden=stack>1&&row.indexOf(p)!==i;
   el.className='piece'+(p<0?' parked':p===56?' finished':'');
   el.disabled=el.hidden||s!==state.turn||!available.includes(i);
   position(el,M.point(s,i,p));el.style.setProperty('--angle',M.heading(s,p)+'deg');
   const badge=el.querySelector('sup');badge.hidden=stack<2;badge.textContent=stack;
   let desc=team(s)+(i+1)+'号机，'+(p<0?'机场':p===0?'起飞点':p===56?'已到达':'第 '+p+' 格');
   if(!el.disabled){
    const m=A.plan(state,i),target=M.point(s,i,m.to);
    desc+='，'+(m.to===0?'起飞':m.to===56?'到达终点':'前往第 '+m.to+' 格');
    if(m.hits.length)desc+='，撞回 '+m.hits.length+' 架';
    if(!$('#dest'+m.to)){
     const mark=document.createElement('span');mark.id='dest'+m.to;mark.className='mark';position(mark,target);
     mark.textContent=m.hits.length?'×':m.to===56?'★':'●';
     $('#marks').append(mark)
    }
   }
   el.title=desc;el.setAttribute('aria-label',desc)
  })
 }
}
function score(acting=state.turn){
 text('#rule',takeoff());
 $('#players').innerHTML=state.planes.map((row,s)=>{
  const count=A.done(row),me=s===state.human,active=s===acting;
  return '<div class="pilot'+(active?' active':'')+'" style="--plane:'+M.paint[s][2]+'">'+M.plane(s)+
   '<strong>'+ (me?'你':team(s))+'</strong><small>'+(me?team(s):'人机')+'</small>'+
   '<span class="progress">'+[0,1,2,3].map(i=>'<i class="'+(i<count?'arrived':'')+'"></i>').join('')+'</span>'+
   '<b>'+count+'/4</b><span class="was">'+(state.was[s]||'–')+'</span></div>'
 }).join('');
}
function status(title,msg,label,enabled=false){
 text('#turn',title);text('#status',msg);text('#label',label);
 $('#roll').disabled=!enabled;$('#roll').classList.toggle('pick',phase==='pick'&&manual())
}
function waiting(){
 phase='idle';score();drawPieces();
 $('#roll').classList.toggle('pending',!manual());
 if(manual()){
  const next=state.streak?'掷到 6，再掷一次':!state.rolls?'轮到你了':'轮到你掷骰';
  const grounded=state.planes[state.turn].every(p=>p===-1||p===56);
  const tip=grounded?'起飞点数：'+need():'先让 4 架飞机抵达终点';
  const recap=state.streak?'':recentRolls();
  die(state.was[state.human]||6);
  status(next,recap||tip,'掷骰子',true);
  if(recap&&grounded){
   const hint=document.createElement('span');hint.className='launchTip';hint.textContent=tip;$('#status').append(hint)
  }
 }else status(who(state.turn)+(state.streak?' 再掷一次':' 准备掷骰'),state.streak?'上次掷出 6 点':takeoff(),team(state.turn)+'回合')
}
function showPick(){
 phase='pick';score();drawPieces();die(state.dice);
 status('掷出了 '+state.dice+' 点','点选黄圈飞机，白点是落点','请选择')
}
function availableKinds(){
 return [...new Set(A.available(state).map(i=>state.planes[state.turn][i]))]
}
// A new match invalidates all pending callbacks. Menus and background tabs
// suspend the same clock, including in the middle of a jump.
const stopped=Symbol('stopped');
async function wait(ms,v,frame,rate){
 let elapsed=0;
 await new Promise(resolve=>{
  let last=performance.now();
  const tick=now=>{
   if(v!==version){resolve();return}
   if(!modal&&!document.hidden){
    elapsed+=Math.min(80,Math.max(0,now-last))*(rate??speed);
    if(frame)frame(Math.min(1,elapsed/ms))
   }
   last=now;
   if(elapsed>=ms)resolve();else requestAnimationFrame(tick)
  };
  requestAnimationFrame(tick)
 });
 if(v!==version)throw stopped
}
function run(job){job.catch(e=>{if(e!==stopped){console.error(e);announce('请刷新恢复本局')}})}
async function next(v){
 if(v!==version)return;
 if(state.winner!==-1){finish();return}
 waiting();
 if(manual())return;
 await wait(510,v);
 if(!manual()&&phase==='idle')await roll(v)
}
async function roll(v){
 if(v!==version||phase!=='idle'||modal)return;
 phase='rolling';const s=state.turn,bot=s!==state.human;
 if(bot)showThrow(s);else $('#roll').classList.remove('pending');
 status(who(s)+'正在掷骰',takeoff(),bot?team(s)+'回合':'掷骰中');
 $('#dice').classList.add('rolling');let prev=-1;
 await wait(reduced?100:bot?620:450,v,t=>{
  const i=reduced?0:Math.floor(t*6);if(prev!==i){prev=i;die(i%6+1);click(470+40*i,.045)}
 },bot?Math.sqrt(speed):undefined);
 $('#dice').classList.remove('rolling');
 const n=Math.floor(Math.random()*6)+1,result=A.roll(state,n);
 die(n);store();click(720);phase='result';
 score(s);
 const choice=bot&&result==='pick'?A.ai(state):null;
 if(bot){
  const action=result==='triple'?'三连六':result==='pass'?'未起飞':state.planes[s][choice]<0?'起飞':'移动';
  $('#throwResult').innerHTML='<b>'+n+' 点</b> · '+action;
  if(choice!==null){
   const row=state.planes[s],p=row[choice];
   // Leave the horizontal home lanes visible when the selected plane is there.
   if(p>50&&s%2===1)$('#throw').classList.add('above');
   actors[s][p<0?choice:row.indexOf(p)].classList.add('chosen')
  }
 }
 if(result==='pick'){
  const move=bot?(choice+1)+' 号机'+(state.planes[s][choice]<0?'准备起飞':'准备移动'):'准备移动';
  status(who(s)+'掷出 '+n+' 点',n===6?'走完后可再掷一次':move,bot?team(s)+'回合':n+' 点');
  if(bot){
   await wait(1340,v,null,Math.sqrt(speed));hideThrow();await walk(choice,v)
  }else{await wait(310,v);await decide(v)}
  return
 }
 const msg=who(s)+(result==='triple'?'连续三次 6 点，停飞':'掷出 '+n+' 点，未能起飞');
 remember(msg);store();drawPieces();
 status(who(s)+'掷出 '+n+' 点',result==='triple'?'三连六，结束回合':'未能起飞 · '+takeoff(),bot?team(s)+'回合':n+' 点');
 if(!bot&&result==='triple')announce('连续三次 6 点');
 if(bot){await wait(1340,v,null,Math.sqrt(speed));hideThrow()}
 else await wait(640,v);
 await next(v)
}
async function decide(v){
 if(manual()&&availableKinds().length>1){showPick();return}
 phase='moving';drawPieces();
 const choice=manual()?A.available(state)[0]:A.ai(state);
 await walk(choice,v)
}
async function walk(i,v){
 if(v!==version)return;
 phase='moving';drawPieces();
 const m=A.plan(state,i),s=m.side,el=actors[s][i];
 status(who(s)+'掷出 '+m.die+' 点',m.start<0?'离开机场，前往起飞点':(i+1)+' 号机正在移动',s===state.human?'移动中':m.die+' 点');
 let current=M.point(s,i,m.start);
 const rest=state.planes[s].findIndex((p,j)=>p===m.start&&i!==j);
 if(m.start>=0&&rest>=0){
  const other=actors[s][rest];other.hidden=false;
  const count=state.planes[s].filter(p=>p===m.start).length-1;
  other.querySelector('sup').hidden=count<2;other.querySelector('sup').textContent=count
 }
 el.hidden=false;el.querySelector('sup').hidden=true;el.className='piece flying'+(s===state.human?'':' chosen');
 for(const [k,leg] of m.path.entries()){
  const dst=M.point(s,i,leg.to),long=['launch','jump','fly'].includes(leg.kind);
  el.style.setProperty('--angle',(Math.atan2(dst[1]-current[1],dst[0]-current[0])*180/Math.PI+90)+'deg');
  if(long)announce(({launch:'起飞！',jump:'同色跳跃 +4',fly:'飞越航线 +12'})[leg.kind]);
  if(leg.kind==='back'&&m.path[k-1]?.kind!=='back')announce('终点折返');
  click(long?980:540,.09);
  await wait(reduced?42:leg.kind==='fly'?660:long?390:130,v,t=>{
   const f=t*t*(3-2*t),arc=reduced?0:Math.sin(t*Math.PI);
   position(el,[current[0]+(dst[0]-current[0])*f,current[1]+(dst[1]-current[1])*f-arc*(long?20:5)]);
   el.style.scale=String(1+arc*(long?.29:.09))
  });
  current=dst;
  const hits=m.hits.filter(h=>h.at===k);
  if(hits.length){
   click(207,.23,.14);announce('撞回 '+hits.length+' 架！');
   await wait(340,v,t=>hits.forEach(h=>{
    const victim=actors[h.side][h.i],hangar=M.dock(h.side,h.i);victim.hidden=false;
    position(victim,[dst[0]+(hangar[0]-dst[0])*t,dst[1]+(hangar[1]-dst[1])*t])
   }))
  }
 }
 el.style.scale='';A.move(state,i);
 const summary=m.to===56?'抵达终点':m.start<0?'起飞':m.path.some(x=>x.kind==='fly')?'穿越航线':m.path.some(x=>x.kind==='jump')?'同色跳跃':m.path.some(x=>x.kind==='back')?'终点折返':'前进 '+m.die+' 格';
 const msg=who(s)+'掷出 '+m.die+' 点，'+(i+1)+' 号机'+summary+(m.hits.length?'，撞回 '+m.hits.length+' 架':'');
 remember(msg);store();drawPieces();score(s);
 if(m.to===56){announce(team(s)+'抵达终点！');click(1250,.24,.1)}
 status(team(s)+' · '+summary,msg,m.die+' 点');
 await wait(m.to===56?750:300,v);await next(v)
}
function open(kind,title,body,options){
 modal=kind;$('main').inert=true;$('#shade').hidden=false;
 text('#title',title);$('#body').innerHTML=body;$('#body').scrollTop=0;
 const buttons=$('#options');buttons.replaceChildren();
 for(const [txt,fn] of options){
  const b=document.createElement('button');b.textContent=txt;b.onclick=fn;buttons.append(b)
 }
 $('#close').hidden=kind==='finish';buttons.firstChild.focus({preventScroll:true})
}
function close(){modal='';$('#shade').hidden=true;$('main').inert=false}
function reset(s,min){
 version++;close();clearTimeout(timer);text('#announce','');auto=false;state=A.fresh(s,min);logs=[];
 hideThrow();
 for(const el of actors.flat())el.style.scale='';
 $('#dice').classList.remove('rolling');die(6);syncTools();store();run(next(version))
}
function settings(){
 let s=state.human,min=state.min;
 open('settings','新对局','<b>选择你的机队</b><div class="options" id="colors">'+A.teams.map((name,i)=>'<button data-team="'+i+'">'+M.plane(i)+name+'</button>').join('')+'</div>'+
  '<b>起飞点数</b><div class="options" id="launchRule"><button data-min="6">6</button><button data-min="5">5、6</button><button data-min="2">2、4、6</button></div>'+
  '<p>你先掷骰，另外三队由电脑操作。'+(state.rolls&&state.winner<0?'开始新对局会替换当前进度。':'')+'</p>',[['取消',back],['开始新对局',()=>reset(s,min)]]);
 const update=()=>document.querySelectorAll('.options button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.team===s||+b.dataset.min===min)));
 $('#colors').onclick=e=>{const b=e.target.closest('button');if(b){s=+b.dataset.team;update()}};
 $('#launchRule').onclick=e=>{const b=e.target.closest('button');if(b){min=+b.dataset.min;update()}};update()
}
function finish(){
 phase='finished';auto=false;syncTools();drawPieces();score();clearTimeout(timer);text('#announce','');
 const order=[0,1,2,3].sort((a,b)=>A.done(state.planes[b])-A.done(state.planes[a])||state.captures[b]-state.captures[a]);
 open('finish',state.winner===state.human?'你赢了！':team(state.winner)+'获胜',
  '<p>共掷骰 '+state.rolls+' 次，'+team(state.winner)+'率先将 4 架飞机全部送达。</p><div class="scoreline"><b>机队</b><b>到达</b><b>撞回</b></div>'+
  order.map(s=>'<div class="scoreline"><span>'+team(s)+(s===state.human?'（你）':'')+'</span><span>'+A.done(state.planes[s])+'/4</span><span>'+state.captures[s]+'</span></div>').join(''),
  [['换机队',settings],['再来一局',()=>reset(state.human,state.min)]])
}
$('#roll').onclick=()=>{if(manual()&&phase==='idle')run(roll(version))};
$('#help').onclick=()=>open('help','飞行手册',
 '<p><b>目标</b>　你和三名人机各有 4 架飞机。沿棋盘顺时针前进，最先全部抵达中央同色三角区的一方获胜。</p>'+
 '<p><b>起飞</b>　当前为'+takeoff()+'。起飞只移到箭头，下一次掷骰再进环道。掷到 6 可以再掷；连续三次 6 则结束回合，上一架移动的飞机若尚未到达，就返回机场。</p>'+
 '<p><b>选机</b>　有多种走法时，点击黄圈飞机，白点是落点，× 表示能撞回敌机。只有一种走法时自动走棋。同格的己方飞机显示数量，每次移动一架。</p>'+
 '<p><b>跳跃与飞行</b>　停在同色环道格可向前跳 4 格，到达同色捷径入口可沿双箭头直飞 12 格。每次最多各触发一次。终点入口直接转入航道。</p>'+
 '<p><b>撞机</b>　停在对手所在的环道格，会把该格全部敌机撞回机场。普通路过不撞机，跳跃和飞行的起落点均可撞机。</p>'+
 '<p><b>降落</b>　沿弯箭头进入专属航道。点数刚好抵达中央三角区才算完成，多出的步数向后折返。</p>'+
 '<p><b>操作</b>　空格键掷骰，数字 1 到 4 选机。可切换速度或开启托管。进度保存在当前浏览器。</p>',[['知道了',close]]);
$('#history').onclick=()=>{
 open('history','对局记录','',[['返回棋盘',close]]);
 for(const item of logs){
  const row=document.createElement('div');row.className='logrow';row.textContent='#'+item.no+'　'+item.msg;$('#body').append(row)
 }
 if(!logs.length)text('#body','掷骰后，最近 80 次行动会显示在这里。')
};
$('#restart').onclick=$('#settings').onclick=settings;
$('#audio').onclick=()=>{sound=!sound;save('audio',sound);syncTools();wake();click()};
$('#speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;save('speed',speed);syncTools();click()};
$('#auto').onclick=()=>{
 auto=!auto;syncTools();click();
 if(state.turn===state.human){
  if(phase==='idle'){version++;run(next(version))}
  else if(phase==='pick'&&auto)run(decide(version))
 }
};
function back(){if(modal==='finish')return;close();if(state.winner>=0)finish()}
$('#close').onclick=back;$('#shade').onclick=e=>{if(e.target===$('#shade'))back()};
document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 if(modal){if(e.key==='Escape')back();return}
 if(e.code==='Space'){e.preventDefault();$('#roll').click()}
 if(phase==='pick'&&/^[1-4]$/.test(e.key)){
  const i=+e.key-1;const row=state.planes[state.turn];actors[state.turn][row.indexOf(row[i])].click()
 }
});
$('#map').innerHTML=M.board();
for(let s=0;s<4;s++)for(let i=0;i<4;i++){
 const el=document.createElement('button');el.className='piece';el.innerHTML=M.plane(s)+'<sup hidden></sup>';
 el.onclick=()=>{if(!modal&&manual()&&phase==='pick'&&state.turn===s&&!el.disabled)run(walk(i,version))};
 $('#pieces').append(el);actors[s].push(el)
}
syncTools();die(state.dice||state.was[(state.turn+3)%4]||6);score();
if(state.dice)run(decide(version));else run(next(version))
})();
