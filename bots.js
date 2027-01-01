import {T,N} from './public/config.js';
import {dirs,cell,next,edge,open,X,Y,distance,speed} from './public/shared.js';

const B=T.bot;
// 칸별 첫 위험 시각. 풍선끼리 이어지는 경우 가장 이른 도착 시각으로 다시 전파한다.
export function danger(g,add) {
  const risk=new Float64Array(N).fill(Infinity);
  const queue=[];
  const bombs=new Map();
  for (const b of g.bombs) bombs.set(b.i,b);
  if (add) bombs.set(add.i,add);
  function mark(i,t) {
    if (risk[i]<=t) return;
    risk[i]=t;
    if (bombs.has(i)) queue.push(i);
  }
  function ray(i,d,left,t) {
    while (left-->0) {
      i=next(i,d);
      if (g.tiles[i]!==0) break;
      mark(i,t+=T.jetStep);
    }
  }
  for (const b of bombs.values()) mark(b.i,b.at);
  for (const j of g.jets) {
    mark(j.i,j.start);
    if (!j.active && !g.tiles[j.i]) ray(j.i,j.d,j.left-1,j.start);
  }
  for (const i of queue) for (const d of dirs) ray(i,d,bombs.get(i).range,risk[i]);
  if (g.time>T.flood-B.avoidFlood) for (let i=0;i<N;i++) risk[i]=Math.min(risk[i],T.flood+T.ring*edge(i)-B.tideMargin);
  return risk;
}

function route(g,p,risk,escape) {
  const src=cell(p), todo=[src], seen=new Uint8Array(N), first=new Int16Array(N);
  seen[src]=1;
  const start=Math.floor(g.random()*4), pace=1/speed(p);
  const enemies=g.players.filter(q=>q!==p && !q.dead);
  let best=-Infinity, dir=0;
  for (const i of todo) {
    const steps=seen[i]-1, clear=risk[i]===Infinity || risk[i]>g.time+Math.max(T.fuse+B.escapeMargin,steps*pace+1);
    let boxes=0;
    for (let n=0;n<4;n++) {
      const d=dirs[(start+n)%4], j=next(i,d);
      if (g.tiles[j]===2) boxes++;
      if (j<0 || seen[j] || !open(g,j) || risk[j]<=g.time+(steps+1)*pace+B.margin) continue;
      if (!escape && risk[j]<g.time+T.fuse+B.lookAhead) continue;
      seen[j]=steps+2;
      first[j]=steps?first[i]:d;
      todo.push(j);
    }
    if (!clear) continue;
    if (escape) { if (steps) return first[i]; continue; }
    const k=g.items[i];
    let value=k && p[k]<T.max[k]?B.lootScore:0;
    if (boxes) value=Math.max(value,B.boxScore+boxes*B.extraBox);
    for (const q of enemies) {
      const gap=distance(i,cell(q));
      value=Math.max(value,(q.trap?B.trapScore:B.opponentScore)-gap*B.distanceCost);
    }
    if (g.time>T.flood-B.avoidFlood) value+=edge(i)*B.tideScore;
    value+=g.random()*B.noise-steps*B.stepCost;
    if (value>best) { best=value; dir=first[i]; }
  }
  return dir;
}

export function think(g,p) {
  const a=p.ai, i=cell(p), t=g.time, r=g.random;
  if (p.dead) {
    p.dir=0;
    if (t>=p.ready && t>=a.at) {
      a.at=t+B.tossRetry;
      const live=g.players.filter(q=>!q.dead && !q.trap);
      if (live.length) g.action(p,cell(live[Math.floor(r()*live.length)]));
    }
    return;
  }
  if (p.trap) {
    if (p.pin && p.trap-t<T.bubble-B.pinDelay) g.action(p);
    else if (a.at<=t) {
      a.at=t+B.driftDelay;
      const nearest=g.players.filter(q=>q!==p && !q.dead).sort((b,c)=>distance(i,cell(b))-distance(i,cell(c)))[0];
      if (!nearest) { p.dir=0; return; }
      const choices=dirs.filter(d=>open(g,next(i,d)));
      p.dir=choices.sort((b,c)=>distance(i+c,cell(nearest))-distance(i+b,cell(nearest)))[0]||0;
    }
    return;
  }
  // 한 칸을 걷는 중에는 목표를 바꾸지 않는다. 중심을 지나친 한 틱만 보정한다.
  if (a.to!=null) {
    if (Math.hypot(p.x-X(a.to),p.y-Y(a.to))<speed(p)/T.tick*.65) {
      p.x=X(a.to); p.y=Y(a.to);
    } else if (t<a.until && (open(g,a.to) || i===a.to)) return;
    a.to=null;
    p.dir=0;
  }
  if (a.at>t) return;
  a.at=t+B.delay+r()*B.jitter;
  if (t>B.grace && r()<B.mistake) { a.at+=B.hesitate; return; }
  const risk=danger(g);
  // 교전 중 먼 미래의 물줄기는 무릅쓰고 추격한다. 자기 풍선만큼은 끝까지 피한다.
  if (t>B.grace) {
    const own=g.bombs.filter(b=>b.owner===p.id && !b.air);
    for(let j=0;j<N;j++) if (risk[j]>t+B.chase && risk[j]<Infinity &&
        risk[j]<T.flood+T.ring*edge(j)-B.tideMargin &&
        !own.some(b=>(X(j)===X(b.i)||Y(j)===Y(b.i)) && distance(j,b.i)<=b.range)) risk[j]=Infinity;
  }
  let dir=0;
  if (risk[i]<=t+T.fuse+B.lookAhead) dir=route(g,p,risk,true);
  else {
    const enemies=g.players.filter(q=>q!==p && !q.dead);
    const near=enemies.some(q=>!q.trap && distance(i,cell(q))<=p.range+1);
    const prey=enemies.some(q=>q.trap && distance(i,cell(q))<B.pursuit);
    const boxes=dirs.some(d=>g.tiles[next(i,d)]===2);
    if (a.plant<=t && !prey && (boxes || (near && r()<B.aim)) && open(g,i) &&
        g.bombs.filter(b=>b.owner===p.id).length<(t<B.grace?1:p.count)) {
      const prediction=danger(g,{i,at:t+T.fuse,range:p.range});
      const exit=route(g,p,prediction,true);
      if (exit && g.action(p)) { dir=exit; a.plant=t+B.gap+r()*B.gapJitter; }
    }
    if (!dir) dir=route(g,p,risk,false);
  }
  p.dir=dir;
  if (dir) {
    a.to=i+dir;
    a.until=t+B.pathTimeout/speed(p);
  }
}
