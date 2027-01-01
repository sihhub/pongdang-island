import {W,H,N,T} from './config.js';
export const dirs = [1,W,-1,-W];
export const X = i => i % W, Y = i => Math.floor(i/W);
export const cell = p => Math.round(p.y)*W + Math.round(p.x);
export const valid = i => Number.isInteger(i) && i >= 0 && i < N;
export function next(i,d) {
  const n = i+d;
  return valid(n) && Math.abs(X(i)-X(n)) <= 1 ? n : -1;
}
export const distance = (i,j) => Math.abs(X(i)-X(j))+Math.abs(Y(i)-Y(j));
export const edge = i => Math.min(X(i), W-1-X(i), Y(i), H-1-Y(i));
export const starts = [0,N-1,W-1,N-W,6*W,7*W-1];
export const speed = p => p.dead ? T.cursor : p.trap ? T.drift : T.speed+(p.speed-1)*T.boost;

// 0 모래, 1 산호 바위, 2 과일 상자, 3 밀물. 두 축으로 반사한다.
const quarter = [
 '00020202',
 '01012121',
 '02020022',
 '21010101',
 '00202200',
 '01012121',
 '00020202',
];
export function board() {
  return Array.from({length:N},(_,i)=>+quarter[Math.min(Y(i),H-1-Y(i))][Math.min(X(i),W-1-X(i))]);
}
export const bombAt = (g,i) => g.bombs.find(b=>b.i===i && !b.air);
export function open(g,i) { return g.tiles[i]===0 && !bombAt(g,i); }

// 좌표는 칸 중심이 정수. 직선 위에서 다음 교차점까지 남은 거리만큼 먼저 미끄러진다.
// 풍선이 있는 칸의 안쪽에서는 양쪽으로 나갈 수 있고 경계를 넘으면 역진입할 수 없다.
export function move(g,p,dt,kick) {
  if (!p.dir) return;
  let amount = speed(p)*dt;
  if (p.dead) {
    p.x=Math.max(0,Math.min(W-1,p.x+(Math.abs(p.dir)===1?p.dir*amount:0)));
    p.y=Math.max(0,Math.min(H-1,p.y+(Math.abs(p.dir)===W?Math.sign(p.dir)*amount:0)));
    return;
  }
  function walk(d) {
    const horiz = Math.abs(d)===1, a=horiz?'x':'y', b=horiz?'y':'x', s=Math.sign(d);
    const i=cell(p), offset=p[b]-Math.round(p[b]);
    if (Math.abs(offset)>1e-7) {
      const side=(horiz?W:1)*Math.sign(offset);
      let delta=-offset;
      if (!open(g,next(i,d)) && !(p.kick && bombAt(g,next(i,d)))) {
        const alt=next(i,side);
        if (1-Math.abs(offset)>T.corner || !open(g,alt) || !open(g,next(alt,d))) return false;
        delta+=Math.sign(offset);
      }
      const cost=Math.min(Math.abs(delta),amount);
      p[b]+=Math.sign(delta)*cost;
      amount-=cost;
      if (amount<1e-7) return true;
      p[b]=Math.round(p[b]);
    }
    const center=Math.round(p[a]), target=next(cell(p),d);
    let room=amount;
    if (!open(g,target)) {
      const bomb=bombAt(g,target);
      if (bomb && p.kick && !p.trap && Math.abs(center-p[a])<T.kickReach) kick?.(bomb,d);
      room=Math.min(amount,Math.max(0,(center-p[a])*s));
    }
    p[a]+=s*room;
    return room>0 || room<amount && p.kick && bombAt(g,target);
  }
  if (!walk(p.dir) && p.alt) walk(p.alt);
}
