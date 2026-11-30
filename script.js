const $=s=>document.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cv=$('#cv'),c=cv.getContext('2d'),N=innerWidth<600?700:1600,COL=['#9CCBFF','#FFA8D0'];
let curT,textA=0,tgtA=0,W,H,D,on=false,fwOn=false,fw=[],side=0,OR={};
function fit(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;c.setTransform(D,0,0,D,0,0)}
fit();addEventListener('resize',fit);

// Cánh hoa: vẽ sẵn sprite có quầng sáng để nhẹ và lung linh
function floret(x,col){
  x.translate(24,24);
  for(let k=0;k<4;k++){
    x.save();x.rotate(k*Math.PI/2+.35);
    const g=x.createRadialGradient(0,-4,1,0,-9,11);
    g.addColorStop(0,'#fff');g.addColorStop(.4,col);g.addColorStop(1,col);
    x.fillStyle=g;x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=1.2;
    x.beginPath();x.ellipse(0,-9,8,10,0,0,6.283);x.fill();x.stroke();
    x.restore();
  }
  x.fillStyle='#F6F2B8';x.beginPath();x.arc(0,0,2.4,0,6.283);x.fill();
  x.setTransform(1,0,0,1,0,0);
}
const mk=(col,glow)=>{const o=document.createElement('canvas');o.width=o.height=48;const x=o.getContext('2d');
  if(glow){const g=x.createRadialGradient(24,24,2,24,24,24);g.addColorStop(0,col+'88');g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(0,0,48,48)}
  floret(x,col);return o};
const SP=COL.map(k=>mk(k,1)),SPC=COL.map(k=>mk(k,0));
const AMB=Array.from({length:30},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,vy:.3+Math.random()*.6,ph:Math.random()*6.283,r:Math.random()*6.283,vr:(Math.random()-.5)*.03,sc:.5+Math.random()*.6,i:Math.random()*2|0}));
for(let i=0;i<16;i++){const b=document.createElement('i'),s=10+Math.random()*50;b.className='bk';
  b.style.cssText=`left:${Math.random()*100}%;width:${s}px;height:${s}px;background:${['rgba(169,200,232,.6)','rgba(243,184,208,.6)','rgba(255,255,255,.5)'][i%3]};animation-duration:${10+Math.random()*12}s;animation-delay:-${Math.random()*20}s`;$('#bg').append(b)}
const ST=Array.from({length:50},()=>({x:Math.random(),y:Math.random(),ph:Math.random()*6.283}));
const P=Array.from({length:N},(_,i)=>({i,x:0,y:0,tx:0,ty:0,vx:0,vy:0,r:0,vr:0,s:6+Math.random()*4,col:COL[i%2],m:'',a:0,sp:0,k:1,al:1,z:1}));
function pts(t){
  const o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d'),L=t.split('\n');
  const fs=Math.min(H*.55/L.length,W*.9/(Math.max(...L.map(s=>s.length))*.8));
  x.font=`900 ${fs}px "Arial Black",Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';
  L.forEach((s,i)=>x.fillText(s,W/2,H/2+(i-(L.length-1)/2)*fs*1.15));
  curT={L,fs};
  const d=x.getImageData(0,0,W,H).data,st=Math.max(3,Math.round(fs/22)),q=[];
  for(let y=0;y<H;y+=st)for(let X=0;X<W;X+=st)if(d[(y*W+X)*4+3]>128)q.push([X,y]);
  return q.sort(()=>Math.random()-.5).slice(0,N);
}
function form(t){const q=pts(t);P.forEach((p,i)=>{const[x,y]=q[i%q.length];p.tx=x+(Math.random()-.5)*2;p.ty=y+(Math.random()-.5)*2;p.m='f'})}
function scatter(){P.forEach(p=>{const a=Math.random()*6.283,v=2+Math.random()*6;p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v;p.vr=(Math.random()-.5)*.3;p.m='s'})}
function orbit(){P.forEach(p=>{p.m='o';p.a=Math.random()*6.283;p.sp=(.004+Math.random()*.006)*(p.i%2?1:-1);p.k=1+Math.random()*.25})}

(function loop(t){
  c.setTransform(D,0,0,D,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);
  for(const a of AMB){a.y+=a.vy;a.r+=a.vr;if(a.y>H+30){a.y=-30;a.x=Math.random()*W}
    const cs=Math.cos(a.r)*a.sc*D,sn=Math.sin(a.r)*a.sc*D;c.globalAlpha=.6;c.setTransform(cs,sn,-sn,cs,(a.x+Math.sin(t*.001+a.ph)*30)*D,a.y*D);c.drawImage(SP[a.i],-24,-24)}
  c.setTransform(D,0,0,D,0,0);
  c.globalCompositeOperation='lighter';
  if(on){
    c.fillStyle='#fff';
    for(const s of ST){c.globalAlpha=.25+.55*Math.abs(Math.sin(t*.002+s.ph));c.beginPath();c.arc(s.x*W,s.y*H,1.6,0,6.283);c.fill()}
    textA+=(tgtA-textA)*.08;
    if(textA>.01&&curT){c.globalCompositeOperation='source-over';c.globalAlpha=textA;c.fillStyle='#fff';c.font=`900 ${curT.fs}px "Arial Black",Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';
      curT.L.forEach((s,i)=>c.fillText(s,W/2,H/2+(i-(curT.L.length-1)/2)*curT.fs*1.15));c.globalCompositeOperation='lighter'}
    for(const p of P){
      if(p.m=='f'){p.x+=(p.tx-p.x)*.07;p.y+=(p.ty-p.y)*.07;p.r*=.95}
      else if(p.m=='s'){p.x+=p.vx;p.y+=p.vy;p.vx*=.97;p.vy*=.97;p.r+=p.vr}
      else if(p.m=='o'){p.a+=p.sp;p.r+=.02;p.x+=(OR.x+Math.cos(p.a)*OR.rx*p.k-p.x)*.04;p.y+=(OR.y+Math.sin(p.a)*OR.ry*p.k-p.y)*.04}
      p.al+=((p.m=='o'&&p.i>=140?0:1)-p.al)*.03;
      const w=p.m=='o'?0:Math.sin(t*.004+p.i)*(p.m=='f'?.4:1.5),sc=p.s/9*(p.z+=((p.m=='f'?.65:1)-p.z)*.1),op='source-over';
      if(c.globalCompositeOperation!=op)c.globalCompositeOperation=op;
      const cs=Math.cos(p.r)*sc*D,sn=Math.sin(p.r)*sc*D;
      c.globalAlpha=p.al;c.setTransform(cs,sn,-sn,cs,(p.x+w)*D,(p.y+w)*D);c.drawImage((p.m=='f'?SPC:SP)[p.i%2],-24,-24);
    }
    c.setTransform(D,0,0,D,0,0);
  }
  c.globalCompositeOperation='lighter';
  fw=fw.filter(f=>f.l>0);
  for(const f of fw){f.x+=f.vx;f.y+=f.vy;f.vy+=.03;f.l-=.014;c.globalAlpha=Math.max(f.l,0);c.strokeStyle=c.fillStyle=f.col;c.lineWidth=2;
    c.beginPath();c.moveTo(f.x-f.vx*3,f.y-f.vy*3);c.lineTo(f.x,f.y);c.stroke();c.beginPath();c.arc(f.x,f.y,1.5+2*f.l,0,6.283);c.fill()}
  requestAnimationFrame(loop);
})(0);

// Pháo sáng so le ở hai rìa
setInterval(()=>{
  if(!fwOn)return;side^=1;
  const x=side?W*(.02+Math.random()*.1):W*(.88+Math.random()*.1),y=H*(.12+Math.random()*.63);
  for(let i=0;i<40;i++){const a=i/40*6.283,v=(i%2?1.2:2.6)+Math.random()*.8;fw.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,col:['#9CCBFF','#FFA8D0','#fff','#C9B6FF'][i%4]})}
},400);

const show=id=>document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id==id));

$('#go').onclick=()=>{
  if($('#dob').value!=='2007-12-28'){$('#msg').textContent='Ngày sinh chưa đúng rồi, bạn thử lại nhé 🌸';return}
  $('#msg').textContent='';show('s2');
};

$('#box').onclick=async()=>{
  const b=$('#box');if(b.dataset.d)return;b.dataset.d=1;
  b.classList.add('shake');await sleep(900);b.classList.remove('shake');b.classList.add('open');
  const r=b.getBoundingClientRect();
  P.forEach(p=>{p.x=r.left+r.width/2;p.y=r.top+r.height/2;p.al=1});
  on=true;scatter();P.forEach(p=>p.vy-=3);
  $('#bg').classList.add('on');$('#s2').classList.remove('on');await sleep(1200);
  // Thứ tự bắt buộc: HAPPY BIRTHDAY → LÊ VÂN ANH → 19+ → thiệp
  for(const t of ['HAPPY\nBIRTHDAY',innerWidth<600?'LÊ VÂN\nANH':'LÊ VÂN ANH','19+']){
    form(t);await sleep(1100);tgtA=.18;await sleep(2400);tgtA=0;scatter();await sleep(1000);
  }
  show('s3');$('#card').classList.add('show');await sleep(1100);
  const k=$('#card'),r2=k.getBoundingClientRect();
  OR={x:r2.left+r2.width/2,y:r2.top+r2.height/2,rx:Math.min(k.offsetWidth/2+45,W/2-8),ry:k.offsetHeight/2+45};
  orbit();fwOn=true;await sleep(1500);$('#end').classList.add('show');
};

$('#flip').onclick=()=>$('#card').classList.toggle('flip');
$('#again').onclick=()=>{
  fwOn=on=false;fw=[];
  $('#bg').classList.remove('on');$('#card').classList.remove('show','flip');$('#end').classList.remove('show');
  const b=$('#box');b.classList.remove('open');delete b.dataset.d;show('s2');
};