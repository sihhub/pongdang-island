// 모든 그림은 같은 100 단위 붓을 쓴다.
export const ink='#103952', white='#fffefa', tau=Math.PI*2;
const {sin,cos}=Math;
export function setup(canvas,w,h) {
  const c=canvas.getContext('2d');
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  c.clearRect(0,0,w,h);
  c.lineJoin=c.lineCap='round';
  c.textAlign='center'; c.textBaseline='middle';
  return c;
}
export function at(c,x,y,s=1,a=0) { c.save(); c.translate(x,y); c.rotate(a); c.scale(s,s); }
export function paint(c,col,line,width=4) {
  if(col){c.fillStyle=col;c.fill();}
  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke();}
}
export function oval(c,x,y,w,h,col,line,l,a=0) {
  c.beginPath(); c.ellipse(x,y,w,h,a,0,tau); paint(c,col,line,l);
}
export function box(c,x,y,w,h,r,col,line,l) {
  c.beginPath(); c.roundRect(x,y,w,h,r); paint(c,col,line,l);
}
export function path(c,points,col,line,l) {
  c.beginPath(); c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  if(col)c.closePath();
  paint(c,col,line,l);
}
export function arc(c,x,y,r,a,b,col,w) {
  c.beginPath(); c.arc(x,y,r,a,b); paint(c,null,col,w);
}
export function grad(c,y,h,...cols) {
  const g=c.createLinearGradient(0,y,0,y+h);
  cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g;
}
export function word(c,str,x,y,size,col,line,w=5,font='Jua') {
  c.font='400 '+size+'px "'+font+'",sans-serif';
  if(line){c.lineWidth=w;c.strokeStyle=line;c.strokeText(str,x,y)}
  c.fillStyle=col;c.fillText(str,x,y);
}
export function star(c,x,y,r,col,n=4,line) {
  const p=[];
  for(let i=0;i<n*2;i++) {
    const a=i*Math.PI/n, d=r*(i%2?.44:1);
    p.push(x+sin(a)*d,y-cos(a)*d);
  }
  path(c,p,col,line,r*.12);
}
export function balloon(c,hot=false) {
  const edge=hot?'#9b3d21':'#085080';
  path(c,[-6,-28,-13,-47,12,-46,5,-28],hot?'#ff8846':'#49baff',edge,4);
  oval(c,0,5,40,38,grad(c,-35,77,...(hot?['#fff392','#ff9440','#f13c38']:['#92faff','#19baff','#1462e2'])),edge,5);
  arc(c,0,4,33,.25,2.22,hot?'#ffb243':'#54eaff',4);
  oval(c,-15,-14,12,7,white,null,0,-.64);
  oval(c,0,-21,4,3,white);
  oval(c,17,17,6,4,'#ffffffae',null,0,-.7);
  box(c,-10,-37,20,6,3,'#ffde63',edge,2.5);
}
export function bubble(c) {
  oval(c,0,0,46,46,grad(c,-45,90,'#bcffff80','#61ceff25','#05a9ffc4'),'#0779be',4);
  oval(c,0,-1,43,43,null,'#acfcff',3);
  arc(c,0,-1,36,3.6,4.38,white,7);
  arc(c,0,0,38,.45,1.35,'#fff',4);
  oval(c,23,-24,5,5,'#fff');
}
const suits=['#fffaf0','#ffe04c','#ff6749','#74dc84','#30567e','#ffab3e'];
const darks=['#e3cbbe','#f8a927','#da3641','#28b477','#162d58','#f27032'];
export function mascot(c,k,t=0,walk=0,face=0,trapped=false) {
  const color=suits[k],dark=darks[k],pink='#ff9082',light='#fff6d9';
  const frog=k===3,crab=k===2,bird=k===1||k===4;
  const swing=sin(walk),bob=walk?Math.abs(swing)*5:1.3*sin(t*3+k*3);
  at(c,0,4-bob,1,trapped?.14*sin(t*7):swing*.06);
  for(const s of [-1,1]){
    const foot=bird?'#ffa02a':dark;
    oval(c,s*16,32+s*swing*6,12,8,foot,ink,4,-s*.23);
    if(k===0){
      oval(c,s*16,-38,11,24,color,ink,4,s*.23+swing*.13);
      oval(c,s*17,-42,5,14,'#ffa8a6',null,0,s*.23+swing*.13);
    }
    if(k===5) {
      path(c,[s*34,-8,s*32,-43,s*7,-28],color,ink,5);
      path(c,[s*29,-18,s*28,-35,s*17,-26],pink);
    }
    if(k===1) oval(c,s*5,-32,5,12,'#ffb12c',ink,3,s*.5);
    if(crab){
      path(c,[s*25,12,s*42,-4,s*44,-15],null,ink,10);
      path(c,[s*25,12,s*42,-4,s*44,-15],null,color,4);
      at(c,s*43,-14,1,s*(.36+sin(4*t)*.13));
      c.beginPath();c.moveTo(0,-2);c.arc(0,0,13,-1.08,4.13);c.closePath();paint(c,color,ink,4);c.restore();
    } else {
      oval(c,s*33,16+s*swing*4,9,12,dark,ink,4,-s*.8+swing*.42);
    }
  }
  oval(c,0,16,29,21,dark,ink,4);
  oval(c,0,19,19,15,light);
  if(!crab) {
    box(c,-28,15,56,9,4,k===0?'#ff4b41':'#32cdd1',ink,3);
    path(c,[0,18,14,19,5,32,-7,19],k===0?'#ff4b41':'#32cdd1',ink,2.5);
  }
  const top=crab?-19:frog?-22:k===4?-40:-33;
  box(c,-36,top,72,21-top,crab?19:26,grad(c,top,21-top,color,color,dark),ink,4.7);
  if(k===5) {
    for(const i of [-1,0,1]) path(c,[i*11-4,-30,i*11,-20+(i===0?4:0),i*11+4,-30],'#c54c28');
  }
  if(k===4){
    for(const s of [-1,1]) oval(c,s*12,-2,17,19,white);
    oval(c,0,5,23,13,white);
    path(c,[-8,-38,5,-49,4,-40,16,-43,11,-35],color,ink,3);
  }
  if(crab) for(const s of [-1,1]) oval(c,s*15,-20,10,13,white,ink,4);
  if(frog) for(const s of [-1,1]) {
    oval(c,s*18,-21,16,17,color,ink,4);
    oval(c,s*18,-19,11,12,light);
    oval(c,0,1,30,17,color);
  }
  at(c,face*4,0);
  if(k===5 || k===0) oval(c,0,7,17,11,'#fffef4');
  for(const s of [-1,1]) {
    const x=s*(frog?18:15),y=crab||frog?-19:-6;
    if(trapped) path(c,[x+s*4,y-5,x-s*3,y,x+s*4,y+5],null,ink,3.8);
    else if ((t+k*.77)%4.5>4.35) arc(c,x,y+2,5,3.45,6,ink,3);
    else {
      oval(c,x,y,4.6,6.6,'#112d46');
      oval(c,x-1.2,y-2.7,1.6,1.9,'white');
    }
    oval(c,s*23,crab?-1:4,6,3.5,pink);
  }
  if(bird) oval(c,0,3,10,6,'#ff9326',ink,3);
  else if(trapped) oval(c,0,6,4,5,ink);
  else if(frog||crab) arc(c,0,-2,11,.35,2.79,ink,3);
  else {
    path(c,[-3,1,3,1,0,4],ink,ink,2);
    for(const s of [-1,1])arc(c,s*4,5,4,.06,3.08,ink,2.8);
  }
  c.restore();c.restore();
}
export function icon(c,k) {
  switch(k) {
    case 'count':balloon(c);break;
    case 'trap':at(c,0,3,.71);mascot(c,1,0,0,0,true);c.restore();bubble(c);break;
    case 'pop':star(c,0,0,45,'#ffbc25',8,white);star(c,0,0,24,white,6);break;
    case 'range':
      c.beginPath();c.moveTo(0,-43);c.bezierCurveTo(-83,48,83,48,0,-43);paint(c,'#31ccff',ink,5);
      arc(c,0,3,19,2.4,3.5,white,5);
      path(c,[-42,30,42,30,-0,30,0,-6],null,ink,7);
      for(const s of [-1,1])path(c,[s*29,22,s*42,30,s*29,39],null,ink,6);
      break;
    case 'speed':
      path(c,[-9,-42,33,-42,7,-9,34,-9,-21,43,-10,8,-36,8],'#ffcc23',ink,5);break;
    case 'kick':
      path(c,[-31,-31,6,-31,8,-1,33,4,41,15,40,29,-35,29],'#ff6b47',ink,6);
      path(c,[-30,18,36,18],null,white,8);
      path(c,[-10,-17,6,-17,-9,-7,7,-7],null,white,5);break;
    case 'pin':
      at(c,0,0,1,.7);path(c,[0,49,-10,-22,10,-22],'white',ink,5);oval(c,0,-25,15,15,'#ff4753',ink,5);c.restore();break;
    case 'play':path(c,[-25,-34,33,0,-25,34],ink,ink,8);break;
    case 'user':case 'group':
      for(const x of k==='user'?[0]:[20,-18]){
        at(c,x,x===20?-6:1,k==='user'?1:.78);
        const fill=k==='user'?ink:white;
        box(c,-34,5,68,34,[24,24,7,7],fill,k==='group'?'#0b9aae':null,6);
        oval(c,0,-17,20,20,fill,k==='group'?'#0b9aae':null,6);c.restore();
      }break;
    case 'pad':
      for(let j=0;j<4;j++){path(c,[-8,-27,0,-37,8,-27],white);c.rotate(Math.PI/2)}
      oval(c,0,0,16,16,'#ffffffcc');break;
    case 'sound':case 'silent':
      path(c,[-40,-14,-23,-14,-1,-33,-1,33,-23,14,-40,14],ink,ink,5);
      if(k==='sound') for(const r of [22,37])arc(c,1,0,r,-.8,.8,ink,8);
      else for(const s of [-1,1]) path(c,[14,13*s,39,-13*s],null,ink,8);
  }
}
export function tileIcon(cv,k) {
  cv.width=cv.height=160;
  const c=setup(cv,100,100);at(c,50,50);
  if(typeof k==='number') {at(c,0,9,.94);mascot(c,k);c.restore();}
  else icon(c,k);
  c.restore();return cv;
}
