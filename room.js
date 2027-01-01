import {T,names} from './public/config.js';
import {dirs,valid} from './public/shared.js';
import {Game} from './game.js';

// 연결과 자리는 여러 판 동안 보존하고 판마다 판정 상태만 교체한다.
export class Room {
  constructor(code) {
    Object.assign(this,{code,players:new Map(),nextId:1,host:0,phase:'lobby',round:0,clock:0});
  }
  get humans() { return [...this.players.values()].filter(p=>!p.bot); }
  get empty() { return !this.humans.length; }
  add({name,token,send,bot=false}) {
    if (this.phase!=='lobby') return null;
    if (!bot && this.players.size===T.maxPlayers) this.removeBot();
    if (this.players.size>=T.maxPlayers) return null;
    const used=new Set([...this.players.values()].map(p=>p.skin));
    let skin=0; while (used.has(skin)) skin++;
    const p={name:name||names[skin],token,send,bot,skin,id:this.nextId++,on:true,goneT:0};
    this.players.set(p.id,p);
    if (!bot && !this.host) this.host=p.id;
    return p;
  }
  addBot() { return this.add({bot:true}); }
  removeBot() {
    const b=[...this.players.values()].reverse().find(p=>p.bot);
    if (b) this.players.delete(b.id);
    return !!b;
  }
  passHost() { this.host=this.humans.find(p=>p.on)?.id||0; }
  remove(p) {
    this.players.delete(p.id);
    if (this.host===p.id) this.passHost();
    const avatar=this.game?.player(p.id);
    if (this.phase==='play' && avatar && !avatar.dead) this.game.eliminate(avatar);
    this.sync();
  }
  sync() {
    const players=[...this.players.values()].map(({id,name,skin,bot,on})=>{
      const q=this.game?.player(id);
      return {id,name,skin,bot,on,caught:q?.caught,popped:q?.popped};
    });
    for (const p of this.humans) if (p.on)
      p.send({t:'room',code:this.code,phase:this.phase,host:this.host,players,you:p.id,round:this.round,winner:this.game?.winner});
  }
  start() {
    if (this.phase==='play' || this.players.size<2) return;
    this.game=new Game([...this.players.values()]);
    this.round++;
    this.phase='play';
    this.frames=0;
    this.sync();
    this.snap();
  }
  lobby() {
    if (this.phase!=='final') return;
    this.phase='lobby';
    this.game=null;
    this.sync();
  }
  input(p,m) {
    if (this.phase!=='play' || m.round!==this.round) return;
    const q=this.game.player(p.id);
    if (m.t==='i' && (dirs.includes(m.d) || m.d===0)) {
      q.dir=m.d; q.alt=dirs.includes(m.alt)?m.alt:0;
    }
    if (m.t==='a' && Number.isSafeInteger(m.seq) && m.seq>0 && (m.i===undefined || valid(m.i))) {
      q.ack=m.seq;
      this.game.action(q,m.i);
    }
  }
  snap() {
    const m=this.game.snapshot();
    for (const p of this.humans) if (p.on) p.send(m);
  }
  tick(dt) {
    for (const p of this.humans) if (!p.on && (p.goneT+=dt)>T.dropAfter) this.remove(p);
    if (this.phase!=='play') return;
    this.clock+=dt;
    while (this.clock>=1/T.tick && !this.game.over) {
      this.game.step();
      this.clock-=1/T.tick;
      if (++this.frames%Math.round(T.tick/T.snapshot)===0 || this.game.over) this.snap();
    }
    if (this.game.over) {
      this.phase='final';
      this.sync();
    }
  }
}
