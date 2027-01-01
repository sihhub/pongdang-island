let ctx,noise,master;
export let muted=false;
try { muted=localStorage.getItem('isleMute')==='1'; } catch {}
export function wake() {
  if(muted)return;
  try {
    if (!ctx) {
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      master=ctx.createGain();master.gain.value=.54;master.connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate*.46,ctx.sampleRate);
      const a=noise.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
    }
    if (ctx.state==='suspended') ctx.resume();
  } catch {}
}
export function toggle() {
  muted=!muted;
  try {localStorage.setItem('isleMute',muted?'1':'0')} catch {}
  if(master)master.gain.value=muted?0:.54;
  wake();play('place');
}
function tone(from,to,len,volume,delay=0,type='sine') {
  const now=ctx.currentTime+delay, gain=ctx.createGain(), o=ctx.createOscillator();
  o.type=type;o.frequency.setValueAtTime(from,now);o.frequency.exponentialRampToValueAtTime(to,now+len);
  gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(volume,now+.008);
  gain.gain.exponentialRampToValueAtTime(.001,now+len);
  o.connect(gain).connect(master);o.start(now);o.stop(now+len+.01);
}
function rush(from,to,len,level) {
  const s=ctx.createBufferSource(), filter=ctx.createBiquadFilter(),g=ctx.createGain(),now=ctx.currentTime;
  s.buffer=noise;filter.type='bandpass';filter.frequency.setValueAtTime(from,now);filter.frequency.exponentialRampToValueAtTime(to,now+len);
  g.gain.setValueAtTime(level,now);g.gain.exponentialRampToValueAtTime(.001,now+len);
  s.connect(filter).connect(g).connect(master);s.start(now);s.stop(now+len);
}
export function play(k) {
  if(!ctx||muted||!master)return;
  switch(k){
    case 'place':tone(215,590,.13,.24);break;
    case 'boom':
      tone(235,46,.26,.42);rush(3600,450,.41,.74);
      for(let n=0;n<5;n++)tone(420+Math.random()*440,1210,.095,.095,.028*n);
      break;
    case 'trap':for(let n=0;n<4;n++)tone(390-n*55,600-n*102,.22,.28,n*.081);break;
    case 'pop':tone(1270,80,.16,.48);rush(1050,5800,.16,.62);tone(245,44,.32,.28,.06,'triangle');break;
    case 'escape':rush(800,6500,.18,.45);tone(470,1690,.31,.28);tone(1720,2200,.21,.18,.09);break;
    case 'get':tone(680,870,.1,.21);tone(1120,1290,.18,.24,.068);break;
    case 'kick':case 'toss':tone(156,410,.17,.32,0,'triangle');rush(480,1400,.17,.3);break;
    case 'tide':rush(510,2300,.45,.6);break;
  }
}
