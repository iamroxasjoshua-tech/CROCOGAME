const CAT_GIF='victory.gif';

const cv=document.getElementById('c'),ctx=cv.getContext('2d'),gif=document.getElementById('gif');
const W=800,H=448,T=32,R=14,C=112,FLAG=106*T,FONT='"Trebuchet MS",system-ui,sans-serif';
let map,coins,enemies,boss,p,cam=0,score=0,coinCt=0,lives=3,state='title',t=0,deadT=0,bumps=[],pops=[],orb=null,beams=[],msg=null,talked=false,di=0,talkT0=0,kills=0;
const keys={};
let ac;
function beep(f,d=.1,type='square',v=.05){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(ac.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.stop(ac.currentTime+d)}catch(e){}}

function build(){
  map=[...Array(R)].map(()=>Array(C).fill(' '));
  const gaps=[[26,27],[50,52],[78,79]];
  for(let x=0;x<C;x++){if(gaps.some(g=>x>=g[0]&&x<=g[1]))continue;map[12][x]='G';map[13][x]='G'}
  const put=(x,y,s)=>[...s].forEach((ch,i)=>map[y][x+i]=ch);
  const pipe=(x,h)=>{for(let r=12-h;r<12;r++){map[r][x]='P';map[r][x+1]='P'}};
  put(10,8,'B?B?B');put(14,5,'?');
  pipe(20,2);pipe(32,3);pipe(40,2);
  put(34,8,'?B?');put(36,5,'BBB');put(47,9,'BBBB');
  put(58,8,'B?B');put(60,5,'?');
  pipe(64,3);pipe(70,2);
  put(72,8,'BBBBB');put(74,5,'?B?');put(76,9,'?');put(82,8,'?');
  for(let i=0;i<6;i++)for(let h=0;h<=i;h++)map[11-h][88+i]='S';
  const cs=[[10,7],[11,7],[12,7],[13,7],[14,7],[22,9],[23,9],[26,9],[27,9],[43,9],[44,9],[45,9],[50,8],[51,7],[52,8],[60,9],[61,9],[75,7],[76,7],[78,9],[79,9]];
  coins=cs.map(c=>({x:c[0]*T+16,y:c[1]*T+16,got:false}));
  enemies=[16,24,37,45,56,62,67,75,84,86].map(c=>({x:c*T,y:12*T-26,w:32,h:26,vx:-.7,vy:0,dead:false,t:0}));
  boss={x:98*T,y:12*T-52,w:64,h:52,vx:-1.2,vy:0,dead:false,t:0,boss:true,hp:3,inv:0,lim:[96*T,104*T]};
  enemies.push(boss);
  bumps=[];pops=[];beams=[];msg=null;orb=null;kills=0;
}
function reset(full){
  build();
  p={x:2*T,y:10*T,w:24,h:30,vx:0,vy:0,dir:1,ground:false,jumpHeld:false,bump:null,power:false,glow:false};
  cam=0;gif.style.display='none';
  if(full){score=0;coinCt=0;lives=3;talked=false}
}
function solid(c,r){if(c<0||c>=C)return true;if(r<0||r>=R)return false;return map[r][c]!==' '}
function moveX(b){
  b.x+=b.vx;b.wall=false;
  for(let r=Math.floor(b.y/T);r<=Math.floor((b.y+b.h-1)/T);r++)
    for(let c=Math.floor(b.x/T);c<=Math.floor((b.x+b.w-1)/T);c++)
      if(solid(c,r)){b.x=b.vx>0?c*T-b.w:(c+1)*T;b.wall=true;return}
}
function moveY(b){
  b.y+=b.vy;b.ground=false;b.bump=null;
  const cx=(b.x+b.w/2)/T,cols=[];
  for(let c=Math.floor(b.x/T);c<=Math.floor((b.x+b.w-1)/T);c++)cols.push(c);
  cols.sort((a,z)=>Math.abs(a+.5-cx)-Math.abs(z+.5-cx));
  for(const c of cols)
    for(let r=Math.floor(b.y/T);r<=Math.floor((b.y+b.h-1)/T);r++)
      if(solid(c,r)){
        if(b.vy>0){b.y=r*T-b.h;b.ground=true}else{b.y=(r+1)*T;b.bump=[c,r]}
        b.vy=0;return
      }
}
function die(){if(state!=='play')return;state='dead';deadT=0;p.vy=-9;lives--;beep(220,.5,'sawtooth')}
function start(){if(state==='title'||state==='over'||state==='win'){reset(true);state='play'}}

function update(){
  t++;
  if(state==='dead'){p.vy+=.5;p.y+=p.vy;if(++deadT>110){if(lives>0){reset(false);state='play'}else state='over'}return}
  if(state!=='play')return;
  const L=keys.l,Rt=keys.r,max=keys.run?4.4:2.8;
  if(L)p.vx-=.35;if(Rt)p.vx+=.35;
  if(!L&&!Rt){p.vx*=p.ground?.82:.97;if(Math.abs(p.vx)<.05)p.vx=0}
  p.vx=Math.max(-max,Math.min(max,p.vx));
  if(L&&!Rt)p.dir=-1;if(Rt&&!L)p.dir=1;
  if(keys.jump&&p.ground&&!p.jumpHeld){p.vy=-10.6;p.jumpHeld=true;beep(560,.12,'triangle',.08)}
  if(!keys.jump){p.jumpHeld=false;if(p.vy<-4)p.vy=-4}
  p.vy=Math.min(p.vy+.5,12);
  moveX(p);moveY(p);
  if(!boss.dead&&p.x+p.w>FLAG){p.x=FLAG-p.w;p.vx=0}
  if(!talked&&!boss.dead&&p.x+p.w>96*T-20){talked=true;state='talk';di=0;talkT0=t;p.vx=0;beep(180,.3,'sawtooth',.07)}
  if(p.bump){
    const [c,r]=p.bump,ch=map[r][c];
    if(ch==='?'){map[r][c]='U';bumps.push({c,r,t:10});if(c===82&&r===8){orb={x:c*T+6,y:r*T-22,w:20,h:20,vx:-1.4,vy:-6,got:false};beep(700,.2,'triangle',.08)}else{coinCt++;score+=200;pops.push({x:c*T+16,y:r*T-4,t:40,s:'+200'});beep(880,.15,'triangle',.08)}}
    else if(ch==='B'){map[r][c]=' ';score+=50;beep(150,.1,'sawtooth')}
    else if(ch!==' ')bumps.push({c,r,t:6});
  }
  if(p.y>H+40)die();
  for(const k of coins)if(!k.got&&Math.abs(p.x+p.w/2-k.x)<22&&Math.abs(p.y+p.h/2-k.y)<24){k.got=true;coinCt++;score+=100;beep(1040,.08,'triangle',.07)}
  if(orb&&!orb.got){orb.vy=Math.min(orb.vy+.5,10);moveX(orb);moveY(orb);if(orb.wall||(orb.ground&&orb.y+orb.h>=12*T-1))orb.vx=0;if(orb.y>H+40)orb.got=true}
  if(orb&&!orb.got&&p.x<orb.x+orb.w&&p.x+p.w>orb.x&&p.y<orb.y+orb.h&&p.y+p.h>orb.y){orb.got=true;p.power=true;p.glow=true;score+=500;[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.15,'triangle',.08),i*90))}
  if(keys.fire&&p.power){p.power=false;p.glow=false;beams.push({x:p.x+p.w/2,y:p.y+15,dir:p.dir,t:0});beep(120,.6,'sawtooth',.1);msg={s:'TRANSPARENCY BEAM',b:'Audit complete. Every ghost project, exposed!',t:120}}
  for(const bm of beams){bm.t++;const len=640,x0=bm.dir>0?bm.x:bm.x-len;for(const e of enemies){if(e.dead)continue;if(e.x<x0+len&&e.x+e.w>x0&&e.y<bm.y+16&&e.y+e.h>bm.y-16){e.hp=0;e.dead=true;e.t=25;if(!e.boss)kills++;score+=e.boss?1500:200;pops.push({x:e.x+e.w/2,y:e.y-8,t:40,s:e.boss?'EXPOSED!':'+200'});if(e.boss){msg={s:'PRESIDENTE MARKY',b:'NOOOOO! THE AUDIT! MY GHOST PROJECTS!',t:120};e.t=120}}}}
  beams=beams.filter(b=>b.t<65);
  if(msg&&--msg.t<=0)msg=null;
  for(const e of enemies){
    if(e.dead){if(e.t>0)e.t--;continue}
    if(Math.abs(e.x-p.x)>700)continue;
    if(e.inv>0)e.inv--;
    e.vy=Math.min(e.vy+.5,10);moveX(e);if(e.wall)e.vx*=-1;
    if(e.lim){
      if(e.x<e.lim[0]){e.x=e.lim[0];e.vx=Math.abs(e.vx)}
      if(e.x+e.w>e.lim[1]){e.x=e.lim[1]-e.w;e.vx=-Math.abs(e.vx)}
      if(e.ground&&t%140===0)e.vy=-8;
    }
    moveY(e);
    if(e.y>H+40){e.dead=true;e.t=0;continue}
    if(p.x<e.x+e.w&&p.x+p.w>e.x&&p.y<e.y+e.h&&p.y+p.h>e.y){
      if(p.vy>0&&p.y+p.h-e.y<18){
        if(e.boss){
          if(e.inv<=0){e.hp--;e.inv=60;p.vy=-9;score+=300;beep(200,.2,'sawtooth');pops.push({x:e.x+e.w/2,y:e.y-30,t:40,s:'OUCH!'});if(e.hp<=0){e.dead=true;e.t=120;score+=1000;msg={s:'PRESIDENTE MARKY',b:'NOOOOO! THE PEOPLE HAVE SEEN EVERYTHING!',t:120}}}
          else p.vy=-6;
        }else{e.dead=true;e.t=25;p.vy=-7;score+=100;kills++;pops.push({x:e.x+16,y:e.y,t:40,s:'SENATOR! +100'});beep(330,.1,'triangle',.08)}
      }else if(!(e.boss&&e.inv>0))die();
    }
  }
  for(const b of bumps)b.t--;bumps=bumps.filter(b=>b.t>0);
  for(const q of pops){q.t--;q.y-=.8}pops=pops.filter(q=>q.t>0);
  if(boss.dead&&p.x+p.w>=FLAG-2){
    state='win';score+=1000;beep(660,.4,'triangle',.08);setTimeout(()=>beep(880,.5,'triangle',.08),250);
    if(CAT_GIF){gif.src=CAT_GIF;gif.style.display='block'}
  }
  cam=Math.max(0,Math.min(C*T-W,p.x-W*.4));
}

function rect(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function poly(col,...q){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)ctx.lineTo(q[i],q[i+1]);ctx.fill()}
function circ(c,x,y,r){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}

function drawTile(ch,x,y,c,r){
  if(ch==='G'){
    rect('#d8c4f5',x,y,T,T);circ('#c3a8ee',x+8,y+16,3);circ('#c3a8ee',x+24,y+24,3);circ('#c3a8ee',x+22,y+14,2);
    if(r===12){rect('#fff',x,y,T,8);circ('#fff',x+8,y+8,4);circ('#fff',x+24,y+8,4)}
  }else if(ch==='B'){
    rect('#ff9ec7',x,y,T,T);rect('#ffc9df',x+3,y+3,T-6,T-6);rect('#ff9ec7',x,y+15,T,2);rect('#ff9ec7',x+15,y,2,T);
  }else if(ch==='?'){
    rect('#ffe27a',x,y,T,T);rect('#f5c542',x,y,T,2);rect('#f5c542',x,y+T-2,T,2);rect('#f5c542',x,y,2,T);rect('#f5c542',x+T-2,y,2,T);
    ctx.fillStyle='#c97a3a';ctx.beginPath();ctx.ellipse(x+16,y+21,7,5.5,0,0,7);ctx.fill();
    for(const q of [[8,13],[13,8],[19,8],[24,13]]){ctx.beginPath();ctx.arc(x+q[0],y+q[1],3.2,0,7);ctx.fill()}
  }else if(ch==='U'){
    rect('#e3d9cb',x,y,T,T);rect('#bfb3a2',x,y,T,2);rect('#bfb3a2',x,y+T-2,T,2);rect('#bfb3a2',x,y,2,T);rect('#bfb3a2',x+T-2,y,2,T);
  }else if(ch==='S'){
    rect('#f4f9ff',x,y,T,T);rect('#bcd6f5',x,y+T-4,T,4);rect('#bcd6f5',x+T-4,y,4,T);circ('#e6f1ff',x+10,y+10,5);
  }else if(ch==='P'){
    const left=map[r][c-1]!=='P',top=map[r-1]&&map[r-1][c]!=='P';
    rect('#7fe0c0',x,y,T,T);rect('#c4f7e6',x+(left?6:2),y,6,T);rect('#3fb893',x+(left?0:T-3),y,3,T);
    if(top){rect('#5fd2ae',x-(left?2:0),y,T+2,14);rect('#3fb893',x-(left?2:0),y+12,T+2,2);rect('#d8fbef',x+(left?4:0),y+2,6,9)}
  }
}
function drawEnemy(e){
  if(e.dead&&e.t<=0)return;
  const b=e.boss,x=e.x-cam,sc=e.w/32,f=Math.floor(t/10)%2;
  const body=b?'#2e9c9a':'#52c766',dark=b?'#1d6f6e':'#2f9a45',belly=b?'#bff3ee':'#d4f5b0';
  ctx.save();
  ctx.translate(Math.round(x+e.w/2),Math.round(e.y));ctx.scale(sc*(e.vx<0?-1:1),sc);
  if(e.dead){ctx.translate(0,26);ctx.scale(1,.3);ctx.translate(0,-26)}
  if(e.inv>0&&Math.floor(e.inv/4)%2)ctx.globalAlpha=.4;
  poly(body,-12,14,-22,20+f*2,-12,22);
  rect(dark,-10+f*2,22,7,4);rect(dark,3-f*2,22,7,4);
  rect(body,-14,8,26,15);rect(belly,-12,18,22,5);rect(body,8,12,10,8);
  rect('#fff',10,19,2,3);rect('#fff',15,19,2,3);
  for(const sx of [-10,-3,4])poly(dark,sx,8,sx+3,3,sx+6,8);
  if(b)poly('#ffd54a',-6,8,-6,1,-2,5,2,0,6,5,10,1,10,8);
  rect('#fff',3,5,7,7);rect('#000',6,7,3,4);
  ctx.fillStyle='#ff9ab8';ctx.beginPath();ctx.ellipse(5,15,2.5,1.5,0,0,7);ctx.fill();
  if(b){rect('#2b2d42',-13,7,14,13);for(let i=0;i<4;i++)rect((Math.floor(t/12)+i)%3?'#7df9ff':'#ff6fa8',-11+(i%2)*6,9+Math.floor(i/2)*5,4,2)}
  else{rect('#111',2,6,9,3);circ('#d4a84b',-7,14,6);rect('#8a6a20',-8,7,3,3);ctx.fillStyle='#5a3d0a';ctx.font='bold 8px '+FONT;ctx.textAlign='center';ctx.fillText('₱',-7,17);poly('#e03a3a',1,17,4,17,3,22)}
  ctx.restore();
  if(b&&!e.dead){
    ctx.textAlign='center';ctx.font='bold 14px '+FONT;
    ctx.fillStyle='#fff';ctx.fillText('PRESIDENTE Marky',x+e.w/2,e.y-16);
    ctx.fillStyle='#ff4f81';ctx.fillText('♥'.repeat(e.hp),x+e.w/2,e.y-3);
  }
}
function drawPlayer(){
  if(p.glow){const gx=p.x-cam+p.w/2,gy=p.y+p.h/2,pu=1+Math.sin(t/8)*.08;ctx.save();for(const [dx,dy,r,c] of [[0,-12,28,'0,56,168'],[0,12,28,'206,17,38'],[-8,0,20,'255,255,255'],[-10,0,9,'252,209,22']]){const g=ctx.createRadialGradient(gx+dx,gy+dy,2,gx+dx,gy+dy,r*pu);g.addColorStop(0,`rgba(${c},.75)`);g.addColorStop(1,`rgba(${c},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(gx+dx,gy+dy,r*pu,0,7);ctx.fill()}ctx.restore()}
  ctx.save();ctx.translate(Math.round(p.x-cam+p.w/2),Math.round(p.y));ctx.scale(p.dir,1);
  if(p.glow){ctx.shadowColor='#fcd116';ctx.shadowBlur=14}
  const off=p.ground&&Math.abs(p.vx)>.3?(Math.floor(t/5)%2)*3:0,air=!p.ground,hr='#5a3420',a=air?-2:off,b=air?2:-off;
  rect(hr,-13,9,4,11);
  poly(hr,-10,7,-8,0,-2,5);poly(hr,10,7,8,0,2,5);
  poly('#ff8fb8',-8,5,-7,2,-4,4);poly('#ff8fb8',8,5,7,2,4,4);
  ctx.fillStyle=hr;ctx.beginPath();ctx.ellipse(0,9,11,7,0,0,7);ctx.fill();
  rect('#ffe0c4',-8,9,16,9);rect(hr,-9,7,18,4);
  rect('#2b1a14',1,12,2,3);rect('#2b1a14',5,12,2,3);rect('#ff9ab8',7,15,3,2);rect('#ff5f9e',-13,7,4,4);
  poly('#ff7eb6',-8,18,8,18,11,26,-11,26);rect('#fff',-4,18,8,2);rect('#ffe0c4',9,19,3,4);
  rect('#ffe0c4',-6+a,26,4,2);rect('#ffe0c4',2+b,26,4,2);
  rect('#ff4f81',-7+a,28,6,2);rect('#ff4f81',1+b,28,6,2);
  ctx.restore();
}
const TALK=[
['PRESIDENTE MARKY','My fellow Filipinos! Welcome to the Philippines! Do you have an appointment? Please present 2 valid IDs.'],
['PRESIDENTE MARKY','Only 1 valid ID? Photocopy it, notarize it, and come back next week. With an envelope.'],
['PRESIDENTE MARKY','Pax Silica will bring half a million jobs! Give or take a few zeroes.'],
['PRESIDENTE MARKY','Ancestral land? Those are just very old real estate. The elders will be fully consulted. Consultation means a letter. In English. After the bulldozers.'],
['PRESIDENTE MARKY','The sacred mountains? The rivers? The graves of your ancestors? Do not worry, we will relocate them. To a PowerPoint.'],
['PRESIDENTE MARKY','The study says the ancestral lands will be fine. We wrote the study. We also wrote the independent review.'],
['PRESIDENTE MARKY','Flood control? Fully paid, 100 percent complete! You cannot see it because it is a ghost project. Very exclusive.'],
['PRESIDENTE MARKY','Cars for the barangay captains? Community outreach! Very black. Very tinted. Very outreach.'],
['PRESIDENTE MARKY','Everything has a little commission, kaibigan. Ayuda for you, ayuda for me, ayuda for my cousin.'],
['PRESIDENTE MARKY','You cannot touch me! I have the senators, the contractors, and a very good lawyer!']
];
function drawNote(m){
  ctx.fillStyle='rgba(30,15,50,.88)';ctx.fillRect(24,H-110,W-48,88);
  ctx.strokeStyle='#7df9ff';ctx.lineWidth=3;ctx.strokeRect(24,H-110,W-48,88);
  ctx.textAlign='left';ctx.font='bold 18px '+FONT;ctx.fillStyle='#7df9ff';ctx.fillText(m.s,42,H-82);
  ctx.font='bold 20px '+FONT;ctx.fillStyle='#fff';ctx.fillText(m.b,42,H-50);
}
function advance(){
  const full=TALK[di][1];
  if(Math.floor((t-talkT0)*.8)<full.length){talkT0=t-full.length/.8-1;return}
  di++;talkT0=t;
  if(di>=TALK.length){state='play';beep(200,.3,'sawtooth',.08)}else beep(440,.05,'square',.04);
}
function wrapText(s,maxW){const out=[];let line='';for(const w of s.split(' ')){const test=line?line+' '+w:w;if(ctx.measureText(test).width>maxW&&line){out.push(line);line=w}else line=test}out.push(line);return out}
function drawTalk(){
  const who=TALK[di][0],full=TALK[di][1],n=Math.floor((t-talkT0)*.8),isB=who!=='CITIZEN';
  ctx.fillStyle='rgba(30,15,50,.88)';ctx.fillRect(24,H-150,W-48,130);
  ctx.strokeStyle=isB?'#7df9ff':'#ff6fa8';ctx.lineWidth=3;ctx.strokeRect(24,H-150,W-48,130);
  ctx.textAlign='left';ctx.font='bold 18px '+FONT;ctx.fillStyle=isB?'#7df9ff':'#ff8fb8';ctx.fillText(who,42,H-122);
  ctx.font='bold 20px '+FONT;ctx.fillStyle='#fff';
  let left=Math.max(0,n);
  wrapText(full,W-100).forEach((l,i)=>{ctx.fillText(l.slice(0,left),42,H-92+i*28);left-=l.length+1});
  if(n>=full.length&&Math.floor(t/20)%2){ctx.textAlign='right';ctx.font='bold 16px '+FONT;ctx.fillStyle='#ffd54a';ctx.fillText('Enter / tap ▼',W-40,H-32)}
}
function drawBeam(bm){
  const len=640,fade=bm.t>88?(110-bm.t)/22:1,th=30+Math.sin(bm.t/3)*4,x0=(bm.dir>0?bm.x:bm.x-len)-cam;
  ctx.save();ctx.globalAlpha=Math.max(fade,0)*.7;
  ['#0038a8','#0038a8','#ffffff','#ce1126','#ce1126','#fcd116'].forEach((c,i)=>rect(c,x0,bm.y-th/2+i*th/6,len,Math.ceil(th/6)+1));
  rect('#fff',x0,bm.y-3,len,6);circ('#fff',bm.dir>0?x0+len:x0,bm.y,th*.6);
  ctx.restore();
}
function rainbowText(s,x,y,size){
  ctx.font='bold '+size+'px '+FONT;ctx.textAlign='left';ctx.lineWidth=6;ctx.strokeStyle='#3a1f55';ctx.lineJoin='round';
  let cx=x-ctx.measureText(s).width/2;
  [...s].forEach((ch,i)=>{ctx.strokeText(ch,cx,y);ctx.fillStyle=['#fcd116','#ffffff','#ff5a6e','#5a9bff'][(i+Math.floor(t/6))%4];ctx.fillText(ch,cx,y);cx+=ctx.measureText(ch).width});
}
function drawCat(cx,cy,s){
  const b=Math.sin(t/6),j=Math.abs(b)*8,col='#ffb066',ink='#4a2a10';
  ctx.save();ctx.translate(cx,cy-j*s);ctx.scale(s,s);ctx.lineCap='round';
  ctx.strokeStyle=col;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(10,28);ctx.quadraticCurveTo(32,22+b*8,26,2+b*6);ctx.stroke();
  ctx.fillStyle=col;ctx.fillRect(-10,34,7,9+b*3);ctx.fillRect(3,34,7,9-b*3);
  ctx.beginPath();ctx.ellipse(0,24,14,14,0,0,7);ctx.fill();
  ctx.fillStyle='#fff3e0';ctx.beginPath();ctx.ellipse(0,27,8,9,0,0,7);ctx.fill();
  ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(-12,20);ctx.lineTo(-24,8-b*10);ctx.moveTo(12,20);ctx.lineTo(24,8+b*10);ctx.stroke();
  ctx.save();ctx.rotate(b*.12);
  poly(col,-14,-6,-12,-21,-3,-13);poly(col,14,-6,12,-21,3,-13);
  poly('#ff9ab8',-11,-8,-11,-16,-6,-12);poly('#ff9ab8',11,-8,11,-16,6,-12);
  circ(col,0,0,15);
  ctx.strokeStyle=ink;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(-6,-1,3,Math.PI,0);ctx.stroke();ctx.beginPath();ctx.arc(6,-1,3,Math.PI,0);ctx.stroke();
  poly('#ff7a9c',-2,3,2,3,0,5.5);
  ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(-2,6,2.5,0,Math.PI);ctx.stroke();ctx.beginPath();ctx.arc(2,6,2.5,0,Math.PI);ctx.stroke();
  ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-9,3);ctx.lineTo(-19,1);ctx.moveTo(-9,6);ctx.lineTo(-19,8);ctx.moveTo(9,3);ctx.lineTo(19,1);ctx.moveTo(9,6);ctx.lineTo(19,8);ctx.stroke();
  ctx.globalAlpha=.5;circ('#ff7a9c',-10,5,3);circ('#ff7a9c',10,5,3);
  ctx.restore();ctx.restore();
}
function cloud(x,y,face){
  ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(x,y,34,16,0,0,7);ctx.ellipse(x+28,y-8,26,16,0,0,7);ctx.ellipse(x-24,y-4,22,13,0,0,7);ctx.fill();
  if(face){circ('#4a2a3c',x-6,y-2,2);circ('#4a2a3c',x+8,y-2,2);ctx.strokeStyle='#4a2a3c';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x+1,y+1,4,.1,Math.PI-.1);ctx.stroke();ctx.globalAlpha=.6;circ('#ff9ab8',x-12,y+3,3);circ('#ff9ab8',x+14,y+3,3);ctx.globalAlpha=1}
}
function drawBg(){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#a8dcff');g.addColorStop(1,'#ffe6f2');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#bdf2cc';
  for(let i=-1;i<8;i++){const x=i*300-(cam*.5)%300;ctx.beginPath();ctx.ellipse(x+120,12*T,110,70,0,Math.PI,0);ctx.fill()}
  for(let i=-1;i<6;i++){const x=i*260-(cam*.25)%260,y=50+((i%3+3)%3)*35;cloud(x+60,y,i%2===0)}
}
function drawHud(){
  ctx.textAlign='left';ctx.font='bold 16px '+FONT;
  const s=`SCORE ${String(score).padStart(6,'0')}   PESOS x${String(coinCt).padStart(2,'0')}   LIVES ${'♥'.repeat(Math.max(lives,0))}`;
  ctx.fillStyle='#b0507a';ctx.fillText(s,17,27);ctx.fillStyle='#fff';ctx.fillText(s,16,26);
  const s2=`SENATORS CAUGHT ${kills}/10   PRESIDENTE MARKY: ${boss.dead?'1/1':'0/1'}`;ctx.fillStyle='#b0507a';ctx.fillText(s2,17,49);ctx.fillStyle='#fff';ctx.fillText(s2,16,48);
}
function overlay(a,b){
  ctx.fillStyle='rgba(90,40,80,.45)';ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold 42px '+FONT;ctx.fillText(a,W/2,H/2-10);
  ctx.font='bold 18px '+FONT;ctx.fillText(b,W/2,H/2+30);
}
function drawWin(){
  ctx.fillStyle='rgba(255,182,213,.55)';ctx.fillRect(0,0,W,H);
  const cols=['#ff6fa8','#ffd54a','#7df9ff','#b79bff'];
  ctx.font='bold 22px '+FONT;ctx.textAlign='center';
  for(let i=0;i<34;i++){ctx.fillStyle=cols[i%4];ctx.fillText(i%2?'♥':'★',(i*97+Math.sin(t/20+i)*20)%W,(i*53+t*(1.5+i%3))%H)}
  ctx.lineWidth=6;ctx.strokeStyle='#d94c88';ctx.fillStyle='#fff';ctx.font='bold 64px '+FONT;
  ctx.strokeText('VICTORY!',W/2,80);ctx.fillText('VICTORY!',W/2,80);
  if(!CAT_GIF)drawCat(W/2,205,2.4);
  ctx.font='bold 20px '+FONT;ctx.fillStyle='#7a2a58';ctx.fillText('Senators caught: '+kills+'/10   Presidente Marky: caught',W/2,H-54);
  ctx.font='bold 18px '+FONT;ctx.fillStyle='#7a2a58';ctx.fillText('Score '+score+'  -  Pesos recovered: '+coinCt+'  -  Enter or tap to play again',W/2,H-24);
}
function draw(){
  drawBg();
  const c0=Math.floor(cam/T),c1=c0+Math.ceil(W/T)+1;
  for(let r=0;r<R;r++)for(let c=c0;c<=c1&&c<C;c++){
    const ch=map[r][c];if(ch===' ')continue;
    let by=0;const bp=bumps.find(q=>q.c===c&&q.r===r);if(bp)by=-Math.sin(bp.t/10*Math.PI)*8;
    drawTile(ch,Math.round(c*T-cam),Math.round(r*T+by),c,r);
  }
  const px=FLAG-cam;
  rect('#fff',px+14,3*T,4,9*T);circ('#ffd54a',px+16,3*T-4,6);
  const w=Math.sin(t/8)*3;poly('#ff6fa8',px+14,3*T+6,px-18,3*T+20+w,px+14,3*T+34);
  for(const k of coins){
    if(k.got)continue;const y=k.y+Math.sin(t/15+k.x)*3,x=k.x-cam;
    const sw=Math.abs(Math.cos(t/14+k.x))*8+2;
    ctx.fillStyle='#f5c542';ctx.beginPath();ctx.ellipse(x,y,sw,10,0,0,7);ctx.fill();
    if(sw>6){ctx.fillStyle='#a8741a';ctx.font='bold 12px '+FONT;ctx.textAlign='center';ctx.fillText('₱',x,y+4)}
  }
  if(orb&&!orb.got){const ox=orb.x+orb.w/2-cam,oy=orb.y+orb.h/2+Math.sin(t/12)*3;ctx.globalAlpha=.35;circ('#fff',ox,oy,20+Math.sin(t/6)*3);ctx.globalAlpha=1;for(let i=0;i<6;i++)circ(['#0038a8','#ce1126','#fcd116'][i%3],ox+Math.cos(t/10+i*1.05)*9,oy+Math.sin(t/10+i*1.05)*9,5);circ('#fff',ox,oy,5)}
  enemies.forEach(drawEnemy);
  drawPlayer();
  for(const bm of beams)drawBeam(bm);
  ctx.textAlign='center';ctx.font='bold 14px '+FONT;
  for(const q of pops){ctx.fillStyle='#fff';ctx.fillText(q.s,q.x-cam,q.y)}
  drawHud();
  if(msg){ctx.globalAlpha=Math.min(1,msg.t/30);drawNote(msg);if(p.power){ctx.font='bold 16px '+FONT;ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('Power of the People! Press F or K, or tap KAME, to fire one beam',W/2,185)}ctx.globalAlpha=1}
  // Keep the Transparency Beam visible above the HUD and dialogue panel.
  for(const bm of beams)drawBeam(bm);
  if(state==='play'&&!boss.dead&&p.x>84*T){ctx.textAlign='center';ctx.font='bold 16px '+FONT;ctx.fillStyle='#d94c88';ctx.fillText('Defeat PRESIDENTE MARKY to reach the flag!',W/2+1,61);ctx.fillStyle='#fff';ctx.fillText('Defeat PRESIDENTE MARKY to reach the flag!',W/2,60)}
  if(state==='title')overlay('CROCOCDILE SLAYER','Stop the Marky, take back the pesos - Enter or tap to start');
  if(state==='over')overlay('GAME OVER','Press Enter or tap to try again');
  if(state==='talk')drawTalk();
  if(state==='win')drawWin();
}

const fireBtn=document.getElementById('fireBtn');
let last=0,acc=0;
function loop(ts){
  fireBtn.style.display=(p&&p.power)?'':'none';
  acc+=Math.min(ts-last,100);last=ts;
  const step=1000/60;
   while(acc>=step){update();acc-=step}
  draw();requestAnimationFrame(loop);
}
const keymap={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r',ArrowUp:'jump',w:'jump',W:'jump',' ':'jump',z:'jump',Shift:'run',x:'run',f:'fire',F:'fire',k:'fire',K:'fire'};
addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){start();if(state==='talk'&&!e.repeat)advance()}
  const k=keymap[e.key];if(k){keys[k]=true;e.preventDefault()}
});
addEventListener('keyup',e=>{const k=keymap[e.key];if(k)keys[k]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
document.querySelectorAll('#pad button').forEach(b=>{
  const k=b.dataset.k;
  const on=e=>{e.preventDefault();keys[k]=true;b.classList.add('on');start();if(state==='talk')advance()};
  const off=e=>{e.preventDefault();keys[k]=false;b.classList.remove('on')};
  b.addEventListener('pointerdown',on);
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,off));
  b.addEventListener('contextmenu',e=>e.preventDefault());
});
cv.addEventListener('pointerdown',()=>{start();if(state==='talk')advance()});
reset(true);
requestAnimationFrame(loop);
