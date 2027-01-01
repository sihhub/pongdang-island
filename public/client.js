import {T,W,H,items} from './config.js';
import {cell,move,open} from './shared.js';
import {logo,landscape} from './island.js';
import {tileIcon} from './art.js';
import {render} from './draw.js';
import {wake,muted,toggle,play} from './sound.js';

const $=id=>document.getElementById(id), body=document.body;
const el=(tag,value)=>{const node=document.createElement(tag);if(value!=null)node.textContent=value;return node};
const store=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch{return null}};
const touch=matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints>0;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
body.toggleAttribute('data-touch',touch);
const cv=$('field');
let screen='home',room=null,me=0,ws,want,tries=0,rtt=32,seq=0;
let state=null,my=null,received=0,historyInput=[],pending=[],fx=[],shake=0,previous=0;
let input={dir:0,alt:0},stick=null;
const keys=new Set(), people=new Map(),smooth=new Map();
const portrait=k=>tileIcon(el('canvas'),k);
for(const canvas of document.querySelectorAll('[data-icon]'))tileIcon(canvas,canvas.dataset.icon);
function showMute(){
  tileIcon($('mute').querySelector('canvas'),muted?'silent':'sound');
  $('mute').querySelector('span').textContent=muted?'소리 꺼짐':'소리 켜짐';
  $('mute').setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');
}
$('mute').onclick=()=>{toggle();showMute()};
showMute();
function fit(){
  landscape($('sea'),screen==='play');
  if(screen!=='play')return;
  const landscapeTouch=touch && innerWidth>innerHeight && innerHeight<=540;
  const style=getComputedStyle($('play'));
  let roomHeight=innerHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  for(const node of $('play').children)if(node!==cv && getComputedStyle(node).position==='static')
    roomHeight-=node.offsetHeight+parseFloat(getComputedStyle(node).marginTop);
  const size=Math.min((innerWidth-(landscapeTouch?210:0))/(W+1),Math.max(110,roomHeight-2)/(H+1),72);
  const w=Math.floor(size*(W+1)),h=Math.floor(size*(H+1)),d=Math.min(2.5,devicePixelRatio);
  cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.round(w*d);cv.height=Math.round(h*d);
}
addEventListener('resize',fit);
function change(view) {
  for(const k of ['home','lobby','play','final'])$(k).hidden=k!==view;
  screen=body.dataset.screen=view;
  if(view!=='play')clearInput();
  fit();
}
const send=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))};
function disconnect(text='') {
  want=null;room=null;me=0;state=my=null;
  ws?.close();ws=null;
  history.replaceState(null,'','/');
  $('lost').hidden=true;
  $('err').textContent=text;
  $('fresh').hidden=false;$('enter').classList.remove('invited');
  change('home');
}
function connect(first) {
  want=first;
  const mine=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
  mine.onopen=()=>{if(ws===mine) send(want)};
  mine.onmessage=e=>{if(ws===mine)message(JSON.parse(e.data))};
  mine.onclose=()=>{
    if(ws!==mine || !want)return;
    if(++tries>5 && !room)return disconnect('서버에 닿지 않아요. 다시 눌러 주세요.');
    $('lost').hidden=false;
    setTimeout(()=>{if(ws===mine && want)connect(want)},1000);
  };
}
setInterval(()=>send({t:'p',c:performance.now()}),1000);
function message(m) {
  switch(m.t){
    case 'err':disconnect(m.text);break;
    case 'hi':
      tries=0;$('lost').hidden=true;
      store('tok:'+m.code,m.token);
      want={t:'join',code:m.code,token:m.token,name:want.name};
      history.replaceState(null,'','?r='+m.code);
      $('roomCode').textContent=m.code;$('link').textContent=m.link;
      $('local').hidden=!m.local;$('copy').textContent='링크 복사';
      $('qr').src='/qr.svg?r='+m.code;
      state=my=null;pending=[];smooth.clear();fx=[];historyInput=[];
      send({t:'p',c:performance.now()});
      break;
    case 'room':onRoom(m);break;
    case 'p':rtt=Math.min(450,rtt*.68+.32*(performance.now()-m.c));break;
    case 's':onSnap(m);break;
  }
}
function onRoom(m) {
  const newRound=room?.round!==m.round || room?.code!==m.code;
  room=m;me=m.you;people.clear();
  const host=m.host===me;
  for(const p of m.players)people.set(p.id,p);
  const row=p=>{
    const li=el('li'),name=el('div',p.name);
    li.classList.toggle('mine',p.id===me);
    if(m.phase==='lobby'){
      const tag=[!p.on?'끊김':'',p.bot?'봇':'',p.id===me?'나':'',p.id===m.host?'방장':''].filter(Boolean).join(' · ');
      if(tag)name.append(el('small',tag));
      li.append(portrait(p.skin),name);
    }else{
      const details=el('div');details.append(portrait(p.skin),name);
      li.append(details,el('span',p.caught),el('span',p.popped));
    }
    return li;
  };
  if(m.phase==='lobby'){
    $('people').replaceChildren(...m.players.map(row));
    const bots=m.players.filter(p=>p.bot).length;
    $('bots').textContent='봇 '+bots+'명';
    for(const b of document.querySelectorAll('[data-bot]')){
      b.hidden=!host;b.disabled=b.dataset.bot==='1'?m.players.length>=T.maxPlayers:!bots;
    }
    $('start').hidden=!host;$('start').disabled=m.players.length<2;
    $('waitHost').textContent=host?(m.players.length<2?'친구나 봇 한 명이 더 필요해요':''):'방장이 시작할 때까지 기다려요';
  } else if(m.phase==='play'){
    if(newRound){state=my=null;pending=[];historyInput=[];fx=[];shake=0;smooth.clear();clearInput()}
    $('live').replaceChildren(...m.players.map(p=>{
      const cv=portrait(p.skin);cv.dataset.id=p.id;cv.title=p.name;return cv;
    }));
    if(!state){
      $('hint').textContent=hintNormal;
      $('bag').replaceChildren(portrait('count'));
      $('timer').textContent=Math.floor(T.seconds/60)+':'+String(T.seconds%60).padStart(2,'0');
      bagKey='';
    }
    steer(true);
  } else {
    const champ=people.get(m.winner);
    $('champ').hidden=!champ;
    if(champ)tileIcon($('champ'),champ.skin);
    $('title').textContent=champ?(champ.id===me?'내가 이겼다!':champ.name+' 우승!'):'무승부!';
    $('ranks').replaceChildren(...[...m.players].sort((a,b)=>Number(b.id===m.winner)-Number(a.id===m.winner)||b.popped-a.popped||b.caught-a.caught).map(row));
    $('back').hidden=$('again').hidden=!host;$('waitNext').hidden=host;
  }
  if(m.phase==='final' && screen==='play' && state) {
    // 마지막 한 명이 터지는 장면도 끝까지 보여 준다.
    setTimeout(()=>{if(room===m)change('final')},540);
  } else change(m.phase);
}
function go(first){
  if(want)return;
  const name=$('name').value.trim();
  try{localStorage.setItem('isleName',name)}catch{}
  $('err').textContent='';wake();tries=0;document.activeElement?.blur();connect({...first,name});
}
function join(code){
  if(!/^[A-Z]{4}$/.test(code)){$('err').textContent='방 글자 네 자를 넣어 주세요';return}
  go({t:'join',code,token:store('tok:'+code)||undefined});
}
$('enter').onsubmit=e=>{e.preventDefault();join($('code').value.trim().toUpperCase())};
$('solo').onclick=()=>go({t:'create',solo:true});
$('make').onclick=()=>go({t:'create'});
$('start').onclick=$('again').onclick=()=>send({t:'start'});
$('back').onclick=()=>send({t:'lobby'});
for(const b of document.querySelectorAll('.leave'))b.onclick=()=>{send({t:'leave'});disconnect()};
for(const b of document.querySelectorAll('[data-bot]'))b.onclick=()=>send({t:'bot',d:Number(b.dataset.bot)});
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('link').textContent);$('copy').textContent='복사했어요'}
  catch{
    const r=document.createRange();r.selectNodeContents($('link'));const s=getSelection();s.removeAllRanges();s.addRange(r);
    $('copy').textContent='선택한 주소 복사하기';
  }
};

// 마지막으로 누른 방향을 우선한다. 길이 막혀 있을 때는 이전 방향으로 교차점까지 전진.
const DIR={KeyW:-W,ArrowUp:-W,KeyS:W,ArrowDown:W,KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1};
function steer(force=false) {
  const held=[...keys].reverse().map(k=>DIR[k]),dir=stick?.dir??held[0]??0;
  const alt=stick?0:held.find(d=>Math.abs(d)!==Math.abs(dir))||0;
  if(!force && input.dir===dir && input.alt===alt)return;
  input={dir,alt};historyInput.push({...input,at:performance.now()});
  if(room?.phase==='play')send({t:'i',round:room.round,d:dir,alt});
}
function clearInput(){keys.clear();stick=null;$('stick').hidden=true;steer()}
function action(i){
  if(room?.phase!=='play'||!my||!state)return;
  wake();
  const now=performance.now(), t=state.time+(now-received)/1000;
  if(t<my.ready || now-(pending.at(-1)?.time??-Infinity)<T.gap*1000)return;
  const index=i??cell(my);
  if(my.trap && !my.pin)return;
  if(!my.dead && !my.trap){
    if(!open(state,index)||pending.some(b=>b.i===index)||
       state.bombs.filter(b=>b.owner===me).length+pending.length>=my.count)return;
    play('place');
    pending.push({seq:seq+1,i:index,time:now,owner:me,at:t+T.fuse});
  }
  send({t:'a',seq:++seq,round:room.round,i:my.dead?index:undefined});
}
addEventListener('keydown',e=>{
  if(screen!=='play' || !Object.hasOwn(DIR,e.code) && e.code!=='Space')return;
  e.preventDefault();if(e.repeat)return;
  if(e.code==='Space')action();else{wake();keys.add(e.code);steer()}
});
addEventListener('keyup',e=>{if(keys.delete(e.code))steer()});
addEventListener('blur',clearInput);
addEventListener('pointerdown',wake);
$('act').onpointerdown=e=>{e.preventDefault();action()};
function targetAt(e){
  const rect=cv.getBoundingClientRect();
  const x=Math.round((e.clientX-rect.left)/rect.width*(W+1)-1), y=Math.round((e.clientY-rect.top)/rect.height*(H+1)-1);
  if(x>=0 && x<W && y>=0 && y<H)action(y*W+x);
}
$('play').onpointerdown=e=>{
  if(e.target.closest('button'))return;
  if(my?.dead && e.target===cv){targetAt(e);return}
  if(stick || e.clientX>innerWidth/2 || !touch)return;
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,dir:0};
  const ring=$('stick');ring.hidden=false;ring.style.left=stick.x-50+'px';ring.style.top=stick.y-50+'px';
  ring.firstElementChild.style.transform='';
  $('play').setPointerCapture(e.pointerId);
};
$('play').onpointermove=e=>{
  if(stick?.id!==e.pointerId)return;
  const x=e.clientX-stick.x,y=e.clientY-stick.y;
  const a=Math.abs(x),b=Math.abs(y), d=stick.dir;
  const horizontal=a>b+(Math.abs(d)===1?-3:d?3:0);
  stick.dir=Math.max(a,b)<7?0:horizontal?Math.sign(x):W*Math.sign(y);
  const k=stick.dir;
  $('stick').firstElementChild.style.transform='translate('+(Math.abs(k)===1?k*29:0)+'px,'+(Math.abs(k)===W?Math.sign(k)*29:0)+'px)';
  steer();
};
for(const type of ['pointerup','pointercancel','lostpointercapture']) $('play').addEventListener(type,e=>{
  if(stick?.id===e.pointerId){stick=null;$('stick').hidden=true;steer()}
});

// 서버가 보낸 위치에 왕복 시간 동안의 입력을 재생하고, 작은 오차만 화면에서 감쇠한다.
function replay(p,start,end,g){
  let from=start,d=p.dir,a=p.alt;
  function run(until){
    Object.assign(p,{dir:d,alt:a});
    for(let left=(until-from)/1000;left>0;left-=1/T.tick)move(g,p,Math.min(left,1/T.tick));
    from=until;
  }
  for(const h of historyInput){
    if(h.at>from)run(h.at);
    d=h.dir;a=h.alt;
  }
  run(end);
}
function onSnap(m){
  const now=performance.now();received=now;
  m.tiles=[...m.tiles].map(Number);
  state=m;
  const p=m.players.find(q=>q.id===me);if(!p)return;
  pending=pending.filter(b=>b.seq>(p.ack||0)&&now-b.time<800);
  if(p.dead && my && !my.dead)clearInput();
  const next={...p,ox:0,oy:0};
  while(historyInput.length>1&&historyInput[1].at<now-600)historyInput.shift();
  replay(next,now-rtt,now,m);
  if(my && my.dead===p.dead && Math.hypot(my.x-next.x,my.y-next.y)<.95) {
    next.ox=my.x+my.ox-next.x;next.oy=my.y+my.oy-next.y;
  }
  my=next;
  for(const e of m.events) {
    if(e.k!=='place'||e.id!==me)play(e.k);
    if(e.k==='boom'||e.k==='pop')shake=calm?0:e.k==='pop'?24:12;
    if(['place','toss','tide'].includes(e.k))continue;
    fx.push({...e,born:m.time,life:e.k==='boom'?.39:e.k==='break'?.36:.68,
      bits:e.k==='boom'||e.k==='pop'?18:e.k==='break'?7:9});
  }
  hud(m,p);
}
const hintNormal=touch?'왼쪽을 밀어 이동 · 오른쪽은 풍선':'방향키 / WASD 이동　·　스페이스 풍선';
let bagKey='';
function hud(g,p){
  const left=Math.ceil(T.seconds-g.time),wait=Math.max(0,Math.ceil(p.ready-g.time));
  $('timer').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  $('timer').classList.toggle('warn',g.time>T.flood-T.warning);
  for(const c of $('live').children)c.classList.toggle('out',!!g.players.find(q=>q.id===+c.dataset.id)?.dead);
  const hint=p.dead?'구경 중 · 빈 길을 찍거나 조준해 던져요':p.trap?(p.pin?(touch?'바늘 단추로 탈출!':'스페이스로 바늘 쓰기!'):'갇혔어요! 다른 사람을 피해요'):
    T.flood+g.ring*T.ring-g.time<T.warning?'물이 차올라요! 안쪽으로!':p.kick?'풍선 쪽으로 걸으면 발차기!':hintNormal;
  if($('hint').textContent!==hint)$('hint').textContent=hint;
  const used=g.bombs.filter(b=>b.owner===me).length;
  const key=[...Object.keys(items).map(k=>p[k]),p.dead,!!p.trap,used,p.dead?wait:0].join();
  if(bagKey===key)return;
  bagKey=key;
  const label=p.dead?(wait?wait+'초':'던지기'):p.trap?(p.pin?'바늘':'갇힘'):'풍선';
  $('act').lastElementChild.textContent=label;
  tileIcon($('act').firstElementChild,p.trap && p.pin?'pin':'count');
  $('act').classList.toggle('wait',p.dead?!!wait:p.trap?!p.pin:used>=p.count);
  if(p.dead)$('bag').textContent=wait?'던지기까지 '+wait+'초':'풍선 던지기 준비!';
  else $('bag').replaceChildren(...Object.keys(items).filter(k=>p[k]).map(k=>{
    const node=el('span');node.title=items[k];node.append(portrait(k),k==='count'?(p.count-used)+'/'+p.count:T.max[k]===1?items[k]:String(p[k]));return node;
  }));
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt=Math.min(.08,(now-previous)/1000);previous=now;
  if(screen==='home') {if(!calm || !$('logo').dataset.ready)logo($('logo'),now*.001);return}
  if(screen!=='play'||!state||!my)return;
  const t=state.time+Math.max(0,Math.min(room.phase==='final'?.65:.09,(now-received)/1000));
  const g={...state,bombs:[...state.bombs,...pending].map(b=>{
    const age=t-state.time;
    if(b.air)return {...b,air:Math.max(0,b.air-age)};
    if(b.dir)return {...b,roll:Math.min(1,b.roll+age*T.kickSpeed)};
    return b;
  })};
  if(room.phase==='play')Object.assign(my,input);else my.dir=0;
  const elapsed=Math.max(0,Math.min(dt,(now-received)/1000));
  for(let i=elapsed;i>0;i-=1/T.tick)move(g,my,Math.min(i,1/T.tick));
  my.ox*=Math.exp(-20*dt);my.oy*=Math.exp(-20*dt);
  g.players=state.players.map(p=>{
    const self=p.id===me,old=smooth.get(p.id)||p;
    const k=old.dead===p.dead?1-Math.exp(-dt*23):1;
    const x=self?my.x+my.ox:old.x+(p.x-old.x)*k,y=self?my.y+my.oy:old.y+(p.y-old.y)*k;
    const dist=Math.hypot(x-old.x,y-old.y);
    const q={...p,x,y,dir:self?input.dir:p.dir,skin:people.get(p.id)?.skin??0,name:people.get(p.id)?.name??'',
      walk:dist>.002?(old.walk||0)+dist*4.8:0};
    smooth.set(p.id,q);return q;
  });
  fx=fx.filter(e=>t<e.born+e.life);
  shake*=Math.exp(-dt*17);
  render(cv,g,me,t,fx,shake);
}
const invited=new URLSearchParams(location.search).get('r')?.toUpperCase();
try{$('name').value=localStorage.getItem('isleName')||''}catch{}
if(invited && /^[A-Z]{4}$/.test(invited)){
  $('code').value=invited;$('fresh').hidden=true;$('enter').classList.add('invited');
  if(store('tok:'+invited))join(invited);
}
fit();requestAnimationFrame(frame);
document.fonts.load('64px "Black Han Sans"','퐁당섬').then(()=>{logo($('logo'),0);fit()});
