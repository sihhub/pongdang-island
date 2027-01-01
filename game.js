import {W,N,T} from './public/config.js';
import {dirs,cell,X,Y,next,edge,starts,open,bombAt,move,board,distance,valid} from './public/shared.js';
import {think} from './bots.js';

export class Game {
  constructor(seats,random=Math.random) {
    this.random=random;
    this.time=0;
    this.tiles=board();
    this.bombs=[];
    this.jets=[];
    this.items={};
    this.events=[];
    this.ring=0;
    this.serial=0;
    this.over=false;
    const order=starts.slice(0,seats.length);
    this.players=seats.map(({id,bot})=>{
      const spawn=order.splice(Math.floor(random()*order.length),1)[0];
      return {id,bot,spawn,x:X(spawn),y:Y(spawn),dir:0,alt:0,...T.base,
        dead:false,trap:0,safe:0,ready:0,caught:0,popped:0,
        ai:{at:random()*T.bot.start,plant:T.bot.start+random()*T.bot.openingJitter}};
    });
  }
  event(k,p,arg) { this.events.push({k,x:p.x,y:p.y,id:p.id,arg}); }
  player(id) { return this.players.find(p=>p.id===id); }
  action(p,target) {
    if (this.over || !p || this.time<p.ready) return false;
    if (p.dead) {
      const i=target??cell(p);
      if (!valid(i) || !open(this,i) || this.bombs.some(b=>b.i===i)) return false;
      p.ready=this.time+T.toss;
      this.addBomb(p,i,T.flight);
    } else if (p.trap) {
      if (!p.pin) return false;
      p.pin=0;
      p.trap=0;
      p.safe=this.time+T.safe;
      p.ready=this.time+T.gap;
      this.event('escape',p);
    } else {
      const i=cell(p);
      if (!open(this,i) || this.bombs.filter(b=>b.owner===p.id).length>=p.count) return false;
      this.addBomb(p,i);
      p.ready=this.time+T.gap;
    }
    return true;
  }
  addBomb(p,i,air=0) {
    const b={id:++this.serial,i,owner:p.id,range:air?T.tossRange:p.range,at:this.time+T.fuse+air,air,dir:0,roll:0};
    this.bombs.push(b);
    this.event(air?'toss':'place',{id:p.id,x:X(i),y:Y(i)});
    return b;
  }
  roll(b,d) {
    const to=next(b.i,d);
    if (!open(this,to) || this.players.some(p=>!p.dead && cell(p)===to)) return false;
    b.dir=d;
    return true;
  }
  advanceBombs(dt) {
    for (const b of this.bombs) {
      if (b.air) {
        b.air=Math.max(0,b.air-dt);
        if (!b.air && (this.tiles[b.i] || this.bombs.some(o=>o!==b && !o.air && o.i===b.i))) b.cancel=true;
      }
      if (!b.dir) continue;
      b.roll+=dt*T.kickSpeed;
      if (!this.roll(b,b.dir)) { b.dir=b.roll=0; continue; }
      if (b.roll>=1) {
        b.i=next(b.i,b.dir);
        b.roll--;
        if (!this.roll(b,b.dir)) b.dir=b.roll=0;
      }
    }
    this.bombs=this.bombs.filter(b=>!b.cancel);
    for (const b of this.bombs) if (!b.air && this.jets.some(j=>j.i===b.i && j.start<=this.time && j.end>this.time)) b.at=this.time;
    for (const b of [...this.bombs]) if (b.at<=this.time+1e-7) this.explode(b);
  }
  explode(b) {
    if (!this.bombs.includes(b)) return;
    this.bombs.splice(this.bombs.indexOf(b),1);
    this.event('boom',{x:X(b.i),y:Y(b.i),id:b.owner},b.range);
    this.jet(b.i,b.owner,0,0,this.time);
    for (const d of dirs) this.jet(next(b.i,d),b.owner,d,b.range,this.time+T.jetStep);
  }
  jet(i,owner,d,left,start) {
    if (!valid(i) || [1,3].includes(this.tiles[i])) return;
    this.jets.push({i,owner,d,left,start,end:start+T.wet});
  }
  advanceWater() {
    // 순회 중 추가된 연쇄 폭발의 중심도 같은 틱에 판정한다.
    const broken=new Set();
    for (const j of this.jets) {
      if (j.start>this.time+1e-7 || j.active) continue;
      j.active=true;
      if (this.tiles[j.i]===3) { j.end=0; continue; }
      if (this.tiles[j.i]===2) broken.add(j.i);
      else if (j.left>1) this.jet(next(j.i,j.d),j.owner,j.d,j.left-1,j.start+T.jetStep);
      const other=bombAt(this,j.i);
      if (other) this.explode(other);
    }
    for (const i of broken) {
      this.tiles[i]=0;
      let r=this.random();
      for (const [k,chance] of Object.entries(T.chance)) {
        if ((r-=chance)<0) { this.items[i]=k; break; }
      }
      this.event('break',{x:X(i),y:Y(i)});
    }
    this.jets=this.jets.filter(j=>j.end>this.time);
  }
  trap(p,by) {
    if (p.dead || p.trap || p.safe>this.time) return;
    p.trap=this.time+T.bubble;
    p.by=by;
    p.ready=this.time;
    const owner=this.player(by);
    if (owner && owner!==p) owner.caught++;
    this.event('trap',p,by);
  }
  eliminate(p,killer) {
    if (killer) killer.popped++;
    p.dead=true;
    p.died=this.time;
    p.trap=0;
    p.ready=this.time+T.toss;
    this.event('pop',p,killer?.id);
    const loot=[];
    for (const k in T.max) for (let n=T.base[k];n<p[k];n++) loot.push(k);
    if (loot.length) {
      const cells=this.tiles.map((_,i)=>i).filter(i=>open(this,i) && !this.items[i]);
      cells.sort((a,b)=>distance(cell(p),a)-distance(cell(p),b));
      const count=Math.min(cells.length,Math.ceil(loot.length*T.drop));
      for (let n=0;n<count;n++) this.items[cells[n]]=loot.splice(Math.floor(this.random()*loot.length),1)[0];
    }
    // 조준점은 가운데에서 가장 가까운 빈 길에서 시작한다.
    const center=Math.floor(N/2);
    let target=center;
    for (let i=0;i<N;i++) if (open(this,i) && (!open(this,target) ||
      distance(i,center)<distance(target,center))) target=i;
    p.x=X(target); p.y=Y(target); p.dir=p.alt=0;
  }
  flood() {
    if (this.time+1e-7<T.flood+T.ring*this.ring) return;
    for (let i=0;i<N;i++) if (edge(i)===this.ring) {
      this.tiles[i]=3;
      delete this.items[i];
    }
    this.bombs=this.bombs.filter(b=>this.tiles[b.i]!==3);
    this.ring++;
    this.events.push({k:'tide'});
  }
  step(dt=1/T.tick) {
    if (this.over) return;
    this.time=Math.min(T.seconds,this.time+dt);
    this.flood();
    for (const p of this.players) {
      if (p.bot) think(this,p);
      move(this,p,dt,(b,d)=>{
        if (!b.dir && this.roll(b,d)) this.event('kick',p);
      });
      if (p.dead) continue;
      const i=cell(p), k=this.items[i];
      if (!p.trap && k && p[k]<T.max[k]) {
        p[k]++;
        delete this.items[i];
        this.event('get',p,k);
      }
    }
    this.advanceBombs(dt);
    this.advanceWater();
    for (const p of this.players) {
      if (p.dead || p.trap) continue;
      const i=cell(p);
      if (this.tiles[i]===3) this.trap(p,0);
      const jet=this.jets.find(j=>j.active && j.i===i);
      if (!jet) continue;
      // 물줄기 끝을 살짝 스치면 빗나간다. 물이 이어지는 두 칸 사이에는 틈이 없다.
      const dx=p.x-X(i),dy=p.y-Y(i);
      const across=Math.abs(dx)>T.hit?Math.sign(dx):Math.abs(dy)>T.hit?W*Math.sign(dy):0;
      if (!across || this.jets.some(j=>j.active && j.i===next(i,across))) this.trap(p,jet.owner);
    }
    for (const p of this.players) if (p.trap) {
      const killer=this.players.find(q=>!q.dead && !q.trap && Math.hypot(q.x-p.x,q.y-p.y)<T.touch);
      if (killer || p.trap<=this.time) this.eliminate(p,killer);
    }
    const alive=this.players.filter(p=>!p.dead);
    if (alive.length<=1 || this.time>=T.seconds-1e-7) {
      this.over=true;
      this.winner=alive.length===1?alive[0].id:0;
    }
  }
  snapshot() {
    const players=this.players.map(({ai,spawn,by,died,...p})=>p);
    return {t:'s',time:this.time,tiles:this.tiles.join(''),players,items:this.items,bombs:this.bombs,
      jets:this.jets.filter(j=>j.active),ring:this.ring,events:this.events.splice(0)};
  }
}
