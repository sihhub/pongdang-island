import assert from 'node:assert/strict';
import {Game} from '../game.js';
import {Room} from '../room.js';
import {danger} from '../bots.js';
import {W,H,T,N} from '../public/config.js';
import {cell,board,starts,move,X,Y,next,dirs} from '../public/shared.js';

const begin=performance.now();
let seed=20270101;
function random() {
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/2**32;
}
const fixture=()=>{
  const g=new Game([{id:1},{id:2},{id:3}],random);
  g.tiles.fill(0);
  return [g,...g.players];
};
function step(g,t) { for(let n=0;n<Math.round(t*T.tick);n++) g.step(); }
const at=(p,i)=>Object.assign(p,{x:X(i),y:Y(i)});
const tests={
  '대칭과 출발점'() {
    const tiles=board();
    for(let i=0;i<N;i++){
      assert.equal(tiles[i],tiles[Y(i)*W+W-1-X(i)]);
      assert.equal(tiles[i],tiles[(H-1-Y(i))*W+X(i)]);
    }
    for (const i of starts) for(const d of dirs) if(next(i,d)>=0) assert.equal(tiles[i+d],0);
  },
  '십자 · 바위 · 상자 하나'() {
    const [g,p]=fixture();
    const i=97;
    g.tiles[i+1]=1;
    g.tiles[i-1]=g.tiles[i-2]=2;
    p.range=4;
    g.addBomb(p,i).at=0;
    step(g,.24);
    const wet=g.jets.map(j=>j.i);
    assert.deepEqual(wet.sort(),[i,i-1,...[1,2,3,4,-1,-2,-3,-4].map(n=>i+n*W)].sort());
    assert.equal(g.tiles[i-1],0);
    assert.equal(g.tiles[i-2],2);
  },
  '이어 터짐 · 봇 예측'() {
    const [g,p]=fixture();
    g.addBomb(p,96).at=.1;
    g.addBomb(p,97);
    g.addBomb(p,98);
    assert.ok(danger(g)[99]<.3);
    step(g,.12);
    assert.equal(g.bombs.length,2);
    step(g,.16);
    assert.equal(g.bombs.length,0);
    assert.ok(g.jets.some(j=>j.i===99));
  },
  '갇힘 · 닿아서 터짐'() {
    const [g,p,q,r]=fixture();
    at(q,98); g.addBomb(p,97).at=0; step(g,.17);
    assert.ok(q.trap && !q.dead && p.caught===1);
    step(g,.5); at(r,98); g.step();
    assert.ok(q.dead && r.popped===1 && p.popped===0);
  },
  '자기 풍선 · 5초 · 관전 던지기'() {
    const [g,p,q]=fixture();
    at(p,97); g.action(p); step(g,T.fuse+.1);
    assert.ok(p.trap && !p.caught);
    step(g,T.bubble);
    assert.ok(p.dead && !g.action(p,45));
    step(g,T.toss); at(q,80);
    assert.ok(!g.action(p,-1) && !g.action(p,N) && !g.action(p,4.4));
    assert.ok(g.action(p,80) && !g.action(p,81));
    step(g,T.flight+T.fuse+.1);
    assert.ok(q.trap && !q.dead && p.popped===0);
  },
  '바늘 · 스침'() {
    const [g,p,q]=fixture();
    at(p,97); at(q,98); q.x+=.48;
    g.addBomb(p,97).at=0; step(g,.1);
    assert.ok(p.trap && !q.trap && !g.action(p));
    p.pin=1; assert.ok(g.action(p)); step(g,.5);
    assert.ok(!p.trap && !p.pin && !p.dead);
  },
  '이어진 물줄기 사이 판정'() {
    const g=new Game([{id:1},{id:2}],()=>0);
    g.tiles.fill(0);
    const [p,q]=g.players;
    at(q,97);q.x+=.49;
    g.addBomb(p,97).at=0;step(g,.12);
    assert.ok(q.trap);
  },
  '겹쳐 놓고 벗어난 뒤 막힘'() {
    const [g,p,q]=fixture();
    at(p,97); at(q,97);
    assert.ok(g.action(p)); p.dir=1; q.dir=-1; step(g,.24);
    assert.equal(cell(p),98); assert.equal(cell(q),96);
    p.dir=-1; q.dir=1; step(g,.4);
    assert.equal(cell(p),98); assert.equal(cell(q),96);
  },
  '모퉁이 돌기'() {
    const [g,p]=fixture();
    for(const off of [-.55,-.27,.32,.55]) {
      at(p,97); p.x+=off; p.dir=-W;
      g.tiles[97+Math.sign(off)-W]=1;
      for(let n=0;n<18;n++) move(g,p,1/T.tick);
      assert.equal(p.x,X(97)); assert.ok(p.y<5.4);
    }
  },
  '찬 풍선'() {
    const [g,p,q]=fixture();
    at(p,96); const b=g.addBomb(q,97);
    g.tiles[101]=2; p.kick=1; p.dir=1; step(g,.5);
    assert.equal(b.i,100); assert.equal(b.dir,0); assert.equal(b.owner,q.id);
  },
  '두 명으로 끝내고 한 판 더 · 이전 입력 무시'() {
    const room=new Room('TEST');
    let result;
    const p=room.add({name:'하나',send:m=>{if(m.phase==='final')result=m}});
    const q=room.add({name:'둘',send:()=>{}});
    room.start();
    room.input(p,{t:'a',seq:1,round:1});
    for(let n=0;n<(T.fuse+T.bubble+1)*T.tick;n++) room.tick(1/T.tick);
    assert.equal(result.winner,q.id);
    room.start();
    room.input(p,{t:'a',seq:2,round:1});
    assert.equal(room.round,2);
    assert.ok(!room.game.player(p.id).dead && !room.game.bombs.length);
  },
  '상한 · 탈락 시 떨어뜨리기 · 밀물'() {
    const [g,p]=fixture(); at(p,97); p.count=T.max.count; g.items[97]='count';
    g.step(); assert.equal(p.count,T.max.count); g.eliminate(p);
    assert.ok(Object.keys(g.items).length>1);
    g.time=T.flood; g.step(); assert.equal(g.tiles[1],3); assert.equal(g.tiles[W+1],0);
  }
};
for(const [name,check] of Object.entries(tests)) {check();console.log('✓',name);}
const lengths=[],wins=starts.map(()=>0);
let early=0,draws=0,timeout=0,earlyTrap=0;
for(let n=0;n<40;n++) {
  const g=new Game(starts.map((_,id)=>({id:id+1,bot:true})),random);
  for(let i=0;i<=T.seconds*T.tick && !g.over;i++){
    g.step();
    if(g.time<=15) earlyTrap+=g.events.filter(e=>e.k==='trap' && e.arg===e.id).length;
    g.events.length=0;
  }
  assert.ok(g.over);
  lengths.push(g.time);
  if (g.winner) wins[starts.indexOf(g.player(g.winner).spawn)]++;
  else draws++;
  if (g.time>=T.seconds-.01) timeout++;
  early+=g.players.filter(p=>p.died<=15 && p.by===p.id).length;
}
lengths.sort((a,b)=>a-b);
console.log('종료',lengths.length,'판 / 무승부',draws,'/ 시간 만료',timeout);
console.log('최단 · 중앙값 · 최장(초)',[lengths[0],(lengths[19]+lengths[20])/2,lengths[39]].map(t=>t.toFixed(2)));
console.log('15초 내 자기 풍선 갇힘',earlyTrap,'/ 자멸',early,'/ 240', (early/2.4).toFixed(2)+'%');
console.log(starts.map((i,n)=>`(${X(i)+1},${Y(i)+1}) ${wins[n]}/40 ${wins[n]*2.5}%`).join(' · '));
console.log('실행 시간',((performance.now()-begin)/1000).toFixed(2),'초');
