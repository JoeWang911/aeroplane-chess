const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const A=require('./dist/rules.js');
const ctx={Aero:A};
vm.runInNewContext(fs.readFileSync('dist/board.js','utf8'),ctx);
const M=ctx.MapArt;
test('四色路径和 52 个环道格对齐，跳跃及跨线的两端都是本色',()=>{
 assert.equal(new Set(M.track.map(String)).size,52);
 for(let s=0;s<4;s++){
  const visited=new Set();
  for(let i=1;i<=50;i++){
   const j=A.index(s,i);visited.add(j);
   assert.equal(j%4===s,i%4===2);
   assert.equal(String(M.point(s,0,i)),String(M.track[j]))
  }
  assert.equal(visited.size,50);
  const a=M.point(s,0,18),b=M.point(s,0,30);
  assert.equal(Math.hypot(a[0]-b[0],a[1]-b[1]),356);
  assert.equal(A.index(s,50),13*s);
  assert.equal(M.point(s,0,56).length,2)
 }
});
test('掷骰起飞、连掷、快速模式和无机可走',()=>{
 let s=A.fresh();assert.equal(A.roll(s,5),'pass');assert.equal(s.turn,1);
 assert.equal(A.roll(s,6),'pick');assert.deepEqual(A.available(s),[0,1,2,3]);
 assert.throws(()=>A.roll(s,1));A.move(s,0);assert.equal(s.planes[1][0],0);assert.equal(s.turn,1);
 A.roll(s,1);A.move(s,0);assert.equal(s.planes[1][0],1);assert.equal(s.turn,2);
 s=A.fresh(3,5);A.roll(s,5);A.move(s,2);assert.equal(s.planes[3][2],0);assert.equal(s.turn,0)
});
test('偶数起飞可用且仅掷到 6 时连掷',()=>{
 for(let i=1;i<=6;i++){
  const s=A.fresh(0,2);const result=A.roll(s,i);
  assert.equal(result,i%2?'pass':'pick');if(i%2===0)A.move(s,0);
  assert.equal(s.turn,i===6?0:1)
 }
});
test('先跳后飞、先飞后跳、终点入口不跳，超出时折返',()=>{
 assert.deepEqual(A.route(13,1).map(x=>x.to),[14,18,30]);
 assert.deepEqual(A.route(17,1).map(x=>x.to),[18,30,34]);
 assert.deepEqual(A.route(45,1).map(x=>x.to),[46,50]);
 assert.equal(A.route(49,1).at(-1).to,50);
 assert.deepEqual(A.route(54,5).map(x=>x.to),[55,56,55,54,53]);
 assert.equal(A.route(50,6).at(-1).to,56)
});
test('三连六仅退回上架未完成的飞机',()=>{
 const s=A.fresh();A.roll(s,6);A.move(s,0);A.roll(s,6);A.move(s,1);
 assert.equal(A.roll(s,6),'triple');assert.deepEqual(s.planes[0],[0,-1,-1,-1]);assert.equal(s.turn,1);
 assert.equal(s.dice,0);assert.equal(s.streak,0)
});
test('叠机可分开，撞回落点全部敌机，路过不碰撞，存档不重复掷骰',()=>{
 const s=A.fresh();s.planes[0]=[15,15,-1,-1];s.planes[1]=[4,4,3,-1];
 A.roll(s,2);const copy=JSON.parse(JSON.stringify(s));assert.ok(A.valid(copy));
 const m=A.move(copy,1);assert.equal(m.hits.length,2);assert.deepEqual(copy.planes[1],[-1,-1,3,-1]);
 assert.equal(copy.planes[0][0],15);assert.equal(copy.captures[0],2);assert.equal(s.dice,2)
});
test('跳飞起点和两处落点均可撞机',()=>{
 const s=A.fresh();s.planes[0][0]=13;s.planes[1]=[1,5,17,-1];
 A.roll(s,1);const m=A.move(s,0);assert.equal(m.hits.length,3);assert.equal(m.to,30)
});
test('四架全部到达立即获胜，之后禁止掷骰',()=>{
 const s=A.fresh();s.planes[0]=[56,56,56,50];A.roll(s,6);A.move(s,3);
 assert.equal(s.winner,0);assert.throws(()=>A.roll(s,6))
});
test('400 局模拟，所有机队都能赢，飞行全程不越界、不与敌机共格',()=>{
 const winners=new Set();
 for(let n=1;n<=400;n++){
  let seed=n*71;const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const s=A.fresh(n%4,[6,5,2][n%3]);
  while(s.winner<0){
   assert.ok(s.rolls<2400);const result=A.roll(s,1+Math.floor(random()*6));
   if(result==='pick')A.move(s,A.ai(s,random));
   assert.ok(A.valid(s));const seen=new Map();
   s.planes.forEach((row,side)=>row.filter(A.onTrack).forEach(p=>{
    const k=A.index(side,p);assert.ok(!seen.has(k)||seen.get(k)===side);seen.set(k,side)
   }))
  }
  assert.equal(A.done(s.planes[s.winner]),4);winners.add(s.winner)
 }
 assert.equal(winners.size,4)
});
test('离线文件与源文件同步，无外部代码或图片依赖',()=>{
 const html=fs.readFileSync('index.html','utf8');assert.equal(html===require('./build.cjs')(),true);
 assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"|url\(\w+\.webp/);
 assert.ok(html.includes('data:image/webp;base64,'));
 const ids=Array.from(fs.readFileSync('dist/index.html','utf8').matchAll(/\bid="([^"]+)"/g),m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);
 for(const m of html.matchAll(/<script>([^]*?)<\/script>/g))new Function(m[1])
});
