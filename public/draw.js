import {W,H,N,T,items} from './config.js';
import {X,Y,edge,cell,open} from './shared.js';
import {setup,at,oval,box,path,star,word,arc,grad,mascot,balloon,bubble,icon,ink,white,tau} from './art.js';
const {sin,cos}=Math;
const shadow='#78482343';
function rock(c,i) {
  const border='#17615b';
  box(c,-45,-34,96,86,19,shadow);
  box(c,-46,-39,92,83,15,'#528176',border,4);
  box(c,-45,-43,90,77,15,'#91ad87',border,3);
  box(c,-46,-52,92,73,15,'#34a976',border,4);
  box(c,-44,-50,88,62,14,grad(c,-45,70,'#9ae567','#5dca64'));
  path(c,[-35,-26,-35,-33,-30,-40,-12,-40],null,'#cefb8b',6);
  path(c,[25,26,13,35,17,43],null,'#306c62',3);
  for(let k=0;k<3;k++)oval(c,21+k*5,-9+k%2*5,3,5,'#389f59',null,0,(k-1)*.8);
  if(i%5===1){
    for(let j=0;j<5;j++)oval(c,-17+cos(j*tau/5)*8,-8+sin(j*tau/5)*8,5,5,white);
    oval(c,-17,-8,6,6,'#ffbd1a');
  }
}
function crate(c) {
  const edge='#93471f';
  box(c,-42,-27,94,79,10,shadow);
  box(c,-43,-39,86,83,7,'#bf642b',edge,4);
  box(c,-43,-47,86,76,7,'#ffb53f',edge,4);
  box(c,-33,-36,66,55,2,'#d9792d',edge,3);
  for(const x of [-16,0,16])path(c,[x,-36,x,19],null,'#b65d22',3);
  path(c,[-36,7,26,-39,36,-26,-27,21],'#ffc358',edge,2);
  path(c,[-29,-40,29,-40],null,'#ffe88e',5);
  for(const x of [-35,35]) for(const y of [-39,21])oval(c,x,y,2.5,2.5,edge);
  oval(c,0,-6,15,14,'#ff9a1b','#fff1ac',3);
  oval(c,5,-20,9,5,'#319c55',null,0,-.45);
  oval(c,-6,-10,4,3,'#ffe991');
}
let cache,key='';
function board(c,g) {
  const state=g.tiles.join('');
  if(key!==state){
    key=state;
    cache??=document.createElement('canvas');
    cache.width=(W+1)*90;cache.height=(H+1)*90;
    const b=setup(cache,(W+1)*100,(H+1)*100);
    b.translate(100,100);
    box(b,-71,-55,100*W+42,100*H+44,32,'#087da0');
    box(b,-69,-68,100*W+38,100*H+38,32,'#fff6c9',ink,6);
    box(b,-56,-56,100*W+12,100*H+12,12,'#ce8c48');
    for(let i=0;i<N;i++) {
      at(b,X(i)*100,Y(i)*100);
      box(b,-50,-50,101,101,0,g.tiles[i]===3?'#199fc2':i%2?'#ffe5a1':'#ffedb8');
      if(g.tiles[i]!==3){
        const x=i*29%60-30,y=i*43%64-32;
        oval(b,x,y,4.5,3,'#e9b66d88');oval(b,x+9,y-6,3,2,'#e9b66d88');
        if(i%13===1) {
          for(let j=-1;j<=1;j++)oval(b,-7+j*7,14,4,8,'#efc37d',null,0,j*.6);
        }
      }
      b.restore();
    }
    for(let i=0;i<N;i++) {
      at(b,X(i)*100,Y(i)*100);
      if(g.tiles[i]===1)rock(b,i);
      if(g.tiles[i]===2)crate(b);
      b.restore();
    }
    for(const x of [-55,100*W-45])for(const y of [-55,100*H-45]){
      oval(b,x,y,20,21,'#dc7c36',ink,4);oval(b,x,y-7,20,17,'#ffce71',ink,4);
      arc(b,x,y-7,10,1,5,'#d7943d',3);
    }
  }
  c.drawImage(cache,-100,-100,(W+1)*100,(H+1)*100);
}
function splash(c,j,t) {
  const a=(t-j.start)/T.wet, pulse=Math.sin(Math.PI*Math.min(1,Math.max(0,a)))**.45;
  at(c,100*X(j.i),100*Y(j.i),1,Math.abs(j.d)===W?Math.PI/2:0);
  c.globalAlpha=Math.min(1,(1-a)*5+.15);
  const h=14+23*pulse;
  box(c,-55,-h,110,2*h,23,'#0395f9','#cffeff',5);
  box(c,-52,-h*.77,104,h*1.44,18,'#45e5ff');
  oval(c,0,0,46,13*pulse+3,'#d9ffff');
  for(let i=-1;i<=1;i+=2){
    const x=23*sin(t*38+j.i+i);
    oval(c,x,i*h,17,8,white);oval(c,-x+7,i*(h+10),6,5,'#baffff');
  }
  c.restore();
}
function bomb(c,b,t) {
  const left=b.at-t, urgent=left<T.swell, wave=sin(t*(urgent?39:7));
  let x=X(b.i),y=Y(b.i);
  if (b.dir) {x+=b.roll*(Math.abs(b.dir)===1?b.dir:0);y+=b.roll*(Math.abs(b.dir)===W?Math.sign(b.dir):0)}
  if(b.air) {
    const f=b.air/T.flight;
    oval(c,x*100,y*100,37,23,'#234b6d77',white,4);
    const e=edge(b.i);
    if (x===e) x-=f*(x+.7);
    else if (y===e) y-=f*(y+.7);
    else if (W-1-x===e) x+=f*(e+.7);
    else y+=f*(e+.7);
    y-=Math.sin(Math.PI*f)*2.3;
  }
  const grow=Math.min(1,Math.max(0,(T.fuse-left)/.19));
  at(c,x*100,y*100,.76+.24*grow+.19*sin(Math.PI*grow));
  oval(c,0,30,41,15,'#04476c54');
  const squeeze=1+wave*(urgent?.09:.036);
  at(c,0,-5,(urgent?1.1+.16*(1-left/T.swell):.94),b.dir?b.roll*tau:0);
  c.scale(squeeze,2-squeeze);
  balloon(c,urgent && wave>-.2);
  c.restore();c.restore();
}
const labels={trap:'갇혔다!',pop:'펑!',escape:'탈출!',kick:'툭!'};
function effect(c,e,t) {
  const age=t-e.born, f=age/e.life;
  if(f<0 || f>=1)return;
  at(c,e.x*100,e.y*100);
  c.globalAlpha=Math.min(1,(1-f)*3);
  if(e.k==='boom'){
    const h=128*Math.sin(Math.PI*Math.sqrt(f));
    oval(c,0,-h/2,40*(1-f)+12,h*.72,'#2ecfff',white,5);
    oval(c,-6,-h/2,16,h*.64,'#bffeff');
    oval(c,0,0,70*f,38*f,null,white,7);
  }
  if(e.k==='pop')star(c,0,-20,100*Math.sin(f*Math.PI),'#ffb528',10,white);
  if(e.k==='escape'){
    oval(c,0,0,110*f,110*f,null,white,9);
    at(c,42*f,-35-74*f,.8);icon(c,'pin');c.restore();
  }
  for(let n=0;n<e.bits;n++) {
    const a=n*2.4, size=(1-f)*9+2;
    const x=cos(a)*f*(94+17*(n%4)), y=sin(a)*f*72-170*f+210*f*f;
    if(e.k==='break'){
      at(c,x,y,size/10,a+f*5);box(c,-12,-6,24,12,3,'#ffb943','#af581d',3);c.restore();
    } else if(e.k==='get'||e.k==='escape')star(c,x,y-60*f,size*1.5,'#ffdb36',4,white);
    else oval(c,x,y,size*.8,size*1.1,n%2?'#47e4ff':'#fff',white,2,a);
  }
  const text=e.k==='get'?items[e.arg]+(T.max[e.arg]>1?' +1':'!'):labels[e.k];
  if(text)word(c,text,Math.max(-90,Math.min(90,(7-e.x)*16)),e.y<.8?115-f*48:-70-f*76,42,e.k==='get'?'#ffed6f':white,ink,10);
  c.restore();
}
function person(c,p,t,me,bombs) {
  const mine=p.id===me;
  at(c,p.x*100,p.y*100);
  oval(c,0,28,39,15,shadow);
  if(mine) {
    oval(c,0,25,47,22,null,ink,12);
    oval(c,0,25,47,22,null,'#fff746',7);
  }
  if(p.safe>t)c.globalAlpha=.64+.3*sin(t*35);
  //  발밑의 풍선이 가려지지 않게 놓는 순간 가볍게 뛴다.
  const b=bombs.find(b=>!b.air && b.i===cell(p));
  const bounce=b?Math.sin(Math.PI*Math.max(0,Math.min(1,(T.fuse-b.at+t)/.32))):0;
  const lift=b?17+17*bounce:0;
  at(c,0,-10+(p.trap?sin(t*6)*5:-lift),p.trap?.78:b?.88:.99);
  mascot(c,p.skin,t,p.walk,Math.abs(p.dir)===1?p.dir:0,!!p.trap);
  c.restore();
  if(p.trap) {
    at(c,0,-8,1.1);bubble(c);
    arc(c,0,0,49,-Math.PI/2,-Math.PI/2+tau*Math.max(0,p.trap-t)/T.bubble,'#ff603c',6);
    word(c,Math.max(1,Math.ceil(p.trap-t)),0,35,38,white,ink,9);c.restore();
  }
  c.restore();
}
function tag(c,p,t,me) {
  const mine=p.id===me;
  const y=p.y<.4, s=y?-1:1;
  at(c,100*p.x+Math.max(0,.36-p.x)*80-Math.max(0,p.x-W+1.36)*80,100*p.y-s*(mine?102+sin(t*6)*5:84),1);
  if(mine) {
    path(c,[-16,s*14,0,s*35,16,s*14],'#fff548',ink,6);
    box(c,-34,-24,68,49,18,'#fff548',ink,6);
    word(c,'나',0,3,39,ink);
  } else {
    const label=[...p.name].slice(0,5).join('');
    c.globalAlpha=.94;
    word(c,label,0,0,29,white,ink,8);
  }
  c.restore();
}
export function render(cv,g,me,t,fx,shake) {
  const c=setup(cv,(W+1)*100,(H+1)*100);
  c.translate(100+(Math.random()-.5)*shake,100+(Math.random()-.5)*shake);
  board(c,g);
  const warning=T.flood+T.ring*g.ring-t;
  if(g.ring || warning<T.warning) for(let i=0;i<N;i++){
    if(g.tiles[i]===3){
      const x=X(i)*100,y=Y(i)*100;
      oval(c,x,y+sin(t*6+i)*9,32,6,'#7cfbff');
      oval(c,x-20,y+22,12,4,'#d5fffc');
    }else if(edge(i)===g.ring && warning<T.warning){
      box(c,X(i)*100-50,Y(i)*100-50,100,100,0,'rgba(0,145,255,'+(.31+.19*sin(t*9))+')');
    }
  }
  for(const [i,k] of Object.entries(g.items)){
    at(c,X(i)*100,Y(i)*100);
    oval(c,0,28,31,12,shadow);
    at(c,0,-5+sin(t*4+i*.23)*5,.78);
    box(c,-43,-43,86,86,23,'#fffdee','#b76e2c',4);
    at(c,0,0,.85);icon(c,k);c.restore();c.restore();c.restore();
  }
  for(const b of g.bombs)bomb(c,b,t);
  for(const j of g.jets)if(t<j.end)splash(c,j,t);
  const people=g.players.filter(p=>!p.dead).sort((a,b)=>a.id===me?1:b.id===me?-1:a.y-b.y);
  for(const p of people)person(c,p,t,me,g.bombs);
  for(const e of fx)effect(c,e,t);
  for(const p of people)tag(c,p,t,me);
  const spectator=g.players.find(p=>p.id===me && p.dead);
  if(spectator) {
    const i=cell(spectator),valid=open(g,i);
    at(c,X(i)*100,Y(i)*100,1,t*2);
    for(let n=0;n<4;n++){
      arc(c,0,0,43,n*1.57,n*1.57+1,ink,15);
      arc(c,0,0,43,n*1.57,n*1.57+1,valid?'#ffed43':'#ff704a',8);
    }
    oval(c,0,0,8,8,white,ink,4);
    c.restore();
  }
}
