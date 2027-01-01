import {setup,ink,white,at,oval,box,paint,path,star,grad,word,mascot,balloon,tau} from './art.js';

function palm(c,x,y,s) {
  at(c,x,y,s);
  c.beginPath(); c.moveTo(-14,0); c.quadraticCurveTo(19,-65,-19,-145);
  c.lineTo(0,-145);c.quadraticCurveTo(36,-78,10,0);paint(c,'#ad693d','#774832',3);
  for(let j=0;j<6;j++)oval(c,4-j*j*.32,-9-j*19,9,4,'#e8a65e');
  at(c,-11,-135);
  for(const side of [-1,1])for(let j=0;j<3;j++){
    at(c,0,0,1,side*(j*.65-.77)+(side<0?.24:0));
    c.scale(side,1);
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(62,-67,120,22);
    c.lineTo(84,8);c.lineTo(80,-3);c.lineTo(79,7);c.lineTo(53,3);c.lineTo(47,-7);
    c.lineTo(47,3);c.closePath();paint(c,['#9adc4e','#4ecb65','#13a86d'][j],'#087e65',3);
    c.beginPath();c.moveTo(2,-1);c.quadraticCurveTo(51,-23,104,10);paint(c,null,'#dcfc74aa',3);
    c.restore();
  }
  for(let j=-1;j<2;j++)oval(c,j*13,6-Math.abs(j)*8,11,12,'#ae623a','#704832',3);
  c.restore();c.restore();
}

function cloud(c,x,y,s) {
  at(c,x,y,s);
  for (let i=0;i<2;i++){
    const col=i?white:'#d8faff';
    box(c,-115,-22,230,30,15,col);
    for(const [dx,r] of [[-65,29],[-20,50],[28,38],[72,21]])oval(c,dx,-18,r,r,col);
    c.translate(-4,-7);
  }
  c.restore();
}
function island(c,x,y,s,beacon) {
  at(c,x,y,s);
  oval(c,0,12,175,19,'#caffef');
  oval(c,0,4,155,21,'#e6a651');
  oval(c,0,-2,153,19,'#ffe795');
  if(beacon) {
    path(c,[-22,-5,-12,-111,12,-111,22,-5],white,'#37718c',3);
    for(const n of [0,1])box(c,-18+n*3,-41-n*41,36-n*6,20,1,'#ff7150');
    box(c,-22,-115,44,10,2,ink);box(c,-15,-138,30,24,3,'#ffd44b',ink,4);
    path(c,[-22,-139,0,-158,22,-139],'#ff6142',ink,4);
    box(c,-6,-26,12,23,5,ink);
    palm(c,67,-6,.47);
  }else {palm(c,-45,-11,1);palm(c,42,-9,.68)}
  for(let i=-4;i<=4;i++) if(!beacon || Math.abs(i)>0)
    oval(c,i*26,-12,25,16+14*Math.abs(Math.sin(i*4)),i%2?'#33ac73':'#7fd655');
  c.restore();
}

// 먼 배경은 크기가 바뀔 때만 다시 그린다.
export function landscape(canvas,playing) {
  const w=innerWidth,h=innerHeight,d=Math.min(2,devicePixelRatio);
  canvas.width=w*d; canvas.height=h*d;
  const c=setup(canvas,w,h),s=Math.min(w/950,h/740),y=playing?-20:h*.435;
  box(c,0,0,w,h,0,grad(c,0,h*.46,'#49c8fa','#8decff','#e2ffff'));
  if(!playing) {
    const sun=w*.77;
    for(let j=3;j>=0;j--) oval(c,sun,y*.43,(68+j*19)*s,(68+j*19)*s,j?'#fffeae39':'#fff7ad');
    cloud(c,.1*w,y*.53,s*1.15);cloud(c,.88*w,y*.62,s*1.4);cloud(c,w*.26,y*.73,s*.55);
    for(let i=0;i<10;i++) cloud(c,i*w/9,y+3*s,s*(.8+Math.sin(i*4)*.36));
    for(const [x,dy,a] of [[.19,.37,1],[.22,.28,.65],[.805,.75,.77]]) {
      at(c,w*x,y*dy,s*a,.12);c.beginPath();c.moveTo(-18,-6);c.quadraticCurveTo(-6,-8,0,3);c.quadraticCurveTo(7,-7,18,-6);paint(c,null,'#2887a6',4);c.restore();
    }
    for(let i=0;i<13;i++)oval(c,i*w/12,y+14*s,w*.095,s*(30+28*Math.cos(i*2)),'#6ed8da');
  }
  box(c,0,y,w,h-y,0,grad(c,y,h-y,'#14b9d8','#1cd5cf','#74ecce'));
  for(let i=0;i<150;i++){
    const u=(i*.75487)%1,v=(i*.56984)%1;
    box(c,w*u,y+(h-y)*v,(6+v*43)*(.65+.4*Math.sin(i)),1.5+v*4,5,i%4?'#ffffff43':'#088cbe22');
    if(i%8===1)star(c,w*u,y+(h-y)*v,3+5*v,'#fff');
  }
  if(!playing) {
    island(c,w*.088,y+33*s,s*.91,false);
    island(c,w*.91,y+10*s,s*.75,true);
    at(c,w*.19,y+117*s,s*.78,-.08);
    oval(c,0,12,62,7,'#affff4');
    path(c,[-45,-6,50,-6,30,12,-28,12],'#ff7451','#14647c',3);
    path(c,[0,-10,0,-92],null,'#815134',4);
    path(c,[-6,-86,-8,-14,-47,-14],white);path(c,[6,-70,37,-14,6,-14],'#ffd64d');
    path(c,[0,-92,28,-83,0,-76],'#ef553a');
    c.restore();
    for (const side of [-1,1]){
      at(c,side<0?0:w,h,s);c.scale(-side,1);
      oval(c,0,42,360,183,'#d7fff3');
      oval(c,0,54,354,180,'#f9c778');
      oval(c,0,72,360,180,'#ffebaa');
      for(let j=0;j<40;j++)oval(c,(j*89)%238,-7-(j*43)%74,1+j%4,2,'#ebb670');
      at(c,160,-51,1,.32);star(c,0,0,29,'#ff8053',5,'#ec6035');
      for(let j=0;j<5;j++){oval(c,0,-12,2,2,'#ffe490');c.rotate(tau/5)}c.restore();
      palm(c,36,-54,1.48);c.restore();
    }
    for(const side of [-1,1]) {
      at(c,side===1?0:w,0,s);c.scale(side,1);
      c.beginPath();c.moveTo(-5,65);c.quadraticCurveTo(145,61,295,-20);paint(c,null,'#1e7d92',4);
      for(let i=0;i<7;i++){
        at(c,14+38*i,65-2*i-i*i*1.31,1,-.07*i);
        path(c,[-16,0,16,0,0,36],['#ff744a','#fffceb','#ffc72c','#11acb1'][i%4]);
        c.restore();
      }
      c.restore();
    }
  }
}

export function logo(canvas,t) {
  if(!canvas.dataset.ready){canvas.width=1350;canvas.height=810;canvas.dataset.ready='1'}
  const c=setup(canvas,540,324);
  at(c,270,134,1,-.04);
  for(const side of [-1,1]) {
    at(c,side*180,4,1);c.scale(side,1);
    for(let j=0;j<3;j++){
      at(c,20+j*9,-38+35*j+4*Math.sin(t*3+j),1,-.49-j*.52);
      oval(c,0,0,11-j,20-j*2,'#32d6ff',white,5); oval(c,-3,-6,3,6,white);c.restore();
    }
    star(c,14,-88,10+3*Math.sin(t*4),white);
    star(c,53,53,13,'#ffcc24',4,white);
    c.restore();
  }
  for(const [y,fill,stroke,l] of [[14,ink,white,27],[14,ink,ink,17],[8,'#0787bc',ink,15],[0,white,ink,13],[0,white,null,0]]) {
    for(let i=0;i<3;i++) {
      at(c,(i-1)*116,y+7*Math.abs(i-1)+Math.sin(t*2+i)*2,1,(i-1)*.075);
      const col=i===2?'#ffda37':white;
      word(c,'퐁당섬'[i],0,9,128,l?fill:col,stroke,l,'Black Han Sans');
      c.restore();
    }
  }
  at(c,0,-100,1,.04);
  box(c,-91,-22,182,45,24,'#ffca32',ink,5);
  box(c,-83,-17,166,4,2,'#fff39d');
  word(c,'물 풍 선  대 전',0,3,24,ink);
  for(const x of [-75,75])star(c,x,0,6,white);
  c.restore();c.restore();
  // 여섯 친구와 파도
  for(let j=0;j<11;j++)oval(c,70+j*40,288+Math.sin(j*1.3+t)*6,39,30,'#bbfaff',white,6);
  for(const [k,x,y,s,a] of [[2,62,282,.89,-.22],[3,473,276,.97,.18],[4,144,267,1.12,-.13],[5,394,271,1.1,.16],[0,219,264,1.23,-.11],[1,308,268,1.21,.12]]) {
    at(c,x,y+5*Math.sin(t*3+k*4),s,a);
    mascot(c,k,t,0,Math.sign(270-x));c.restore();
  }
  at(c,266,293,.6,.22);balloon(c);c.restore();
  for(let i=0;i<17;i++)oval(c,37+i*29,322,18+Math.sin(i*3)*3,13+4*Math.sin(i*3+t*2),white);
}
