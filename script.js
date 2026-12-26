const $=s=>document.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cv=$('#cv'),mobile=innerWidth<600,N=mobile?700:1600,AM=mobile?18:30;
let W=innerWidth,H=innerHeight,on=false,fwOn=false,OR={},side=0;
let R=null,scene,cam,mesh,amb,twk,fwPts,fpos,fcol,GOLD,FC;
const PAL=['#9CCBFF','#7FB2F0','#B7C9FF','#FFA8D0','#FF8FBF','#FFC4DE','#C9B6FF'];
const rnd=(a,b)=>a+Math.random()*(b-a),ang=a=>a-6.283185*Math.round(a/6.283185);
const FWMAX=2500,fw=[],rk=[];let curFs=100;

// Dữ liệu từng cánh hoa (toạ độ: pixel, gốc ở tâm màn hình, y hướng lên)
const P=Array.from({length:N},(_,i)=>({i,x:0,y:0,z:0,tx:0,ty:0,vx:0,vy:0,vz:0,
  rx:rnd(0,6.28),ry:rnd(0,6.28),rz:rnd(0,6.28),wx:rnd(-.06,.06),wy:rnd(-.06,.06),wz:rnd(-.05,.05),
  sc:rnd(13,22),ts:10,s:0,m:'',a:0,sp:0,k:1,ph:rnd(0,6.28)}));
const AMB=Array.from({length:AM},()=>({x:rnd(-W/2,W/2),y:rnd(-H/2,H/2),z:rnd(-250,150),vy:rnd(.4,1),ph:rnd(0,6.28),
  rx:rnd(0,6.28),ry:rnd(0,6.28),rz:rnd(0,6.28),wx:rnd(-.03,.03),wy:rnd(-.03,.03),wz:rnd(-.02,.02),sc:rnd(8,13)}));

// ---------- Dựng cảnh 3D thật bằng Three.js ----------
function floretGeo(){ // bông hoa cẩm tú cầu: 4 cánh cong lòng chảo, ghép thành 1 mô hình
  const parts=[];
  for(let k=0;k<4;k++){
    const g=new THREE.PlaneGeometry(1,1,6,8),ps=g.attributes.position;
    for(let i=0;i<ps.count;i++){
      const u=ps.getX(i),v=ps.getY(i)+.5;
      let w=Math.pow(Math.sin(Math.PI*(.03+.94*Math.pow(v,.85))),.6);
      w*=.4+.6*Math.min(1,v*3);
      const x=u*w;
      ps.setXYZ(i,x,v+.12,.55*x*x+.3*v*v+k*.015);
    }
    g.rotateZ(k*Math.PI/2+.4);parts.push(g);
  }
  let n=0;parts.forEach(g=>n+=g.attributes.position.count);
  const pos=new Float32Array(n*3),uv=new Float32Array(n*2),idx=[];let o=0;
  parts.forEach(g=>{pos.set(g.attributes.position.array,o*3);uv.set(g.attributes.uv.array,o*2);
    g.index.array.forEach(i=>idx.push(i+o));o+=g.attributes.position.count});
  const m=new THREE.BufferGeometry();
  m.setAttribute('position',new THREE.BufferAttribute(pos,3));m.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  m.setIndex(idx);m.computeVertexNormals();return m;
}
function petalTex(){ // vân cánh hoa + gốc cánh ngả vàng + mép hơi sẫm
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,128,0,0);g.addColorStop(0,'#f3edb8');g.addColorStop(.22,'#ffffff');g.addColorStop(.85,'#ffffff');g.addColorStop(1,'#e4e4f2');
  x.fillStyle=g;x.fillRect(0,0,128,128);
  x.strokeStyle='rgba(110,110,160,.2)';x.lineWidth=1;
  for(let k=-5;k<=5;k++){x.beginPath();x.moveTo(64+k*2,128);x.quadraticCurveTo(64+k*9,70,64+k*20,12);x.stroke()}
  const r=x.createRadialGradient(64,70,30,64,70,80);r.addColorStop(0,'rgba(100,100,150,0)');r.addColorStop(1,'rgba(100,100,150,.22)');
  x.fillStyle=r;x.fillRect(0,0,128,128);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;
}
function glowTex(){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);
}
function fit(){
  W=innerWidth;H=innerHeight;if(!R)return;
  R.setSize(W,H,false);cam.aspect=W/H;
  cam.position.z=(H/2)/Math.tan(cam.fov*Math.PI/360); // mặt phẳng z=0 khớp 1:1 với pixel
  cam.updateProjectionMatrix();
}
try{
  R=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
  R.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.5:2));R.outputEncoding=THREE.sRGBEncoding;
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(50,1,10,5000);fit();
  scene.add(new THREE.AmbientLight(0xffffff,.45),new THREE.HemisphereLight(0xdfe9ff,0x8a7bb0,.55));
  const d1=new THREE.DirectionalLight(0xfff4f8,.95);d1.position.set(-300,500,600);
  const d2=new THREE.DirectionalLight(0x9cc0ff,.45);d2.position.set(400,-200,300);scene.add(d1,d2);
  const geo=floretGeo(),mat=new THREE.MeshStandardMaterial({map:petalTex(),side:THREE.DoubleSide,roughness:.6,metalness:0,emissive:0x6a7aa8,emissiveIntensity:.22});
  const mk=n=>{const m=new THREE.InstancedMesh(geo,mat,n),c=new THREE.Color();
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;
    for(let i=0;i<n;i++){c.set(PAL[Math.random()*PAL.length|0]).offsetHSL(0,0,rnd(-.04,.04)).convertSRGBToLinear();m.setColorAt(i,c)}
    scene.add(m);return m};
  mesh=mk(N);mesh.visible=false;amb=mk(AM);
  const gt=glowTex();
  const stars=n=>{const g=new THREE.BufferGeometry(),a=new Float32Array(n*3);
    for(let i=0;i<n;i++){a[i*3]=rnd(-W/2,W/2);a[i*3+1]=rnd(-H/2,H/2);a[i*3+2]=rnd(-200,100)}
    g.setAttribute('position',new THREE.BufferAttribute(a,3));
    const p=new THREE.Points(g,new THREE.PointsMaterial({map:gt,size:30,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
    p.visible=false;p.frustumCulled=false;scene.add(p);return p};
  twk=[stars(30),stars(30)];
  const fg=new THREE.BufferGeometry();fpos=new Float32Array(FWMAX*3);fcol=new Float32Array(FWMAX*3);
  fg.setAttribute('position',new THREE.BufferAttribute(fpos,3).setUsage(THREE.DynamicDrawUsage));
  fg.setAttribute('color',new THREE.BufferAttribute(fcol,3).setUsage(THREE.DynamicDrawUsage));
  fwPts=new THREE.Points(fg,new THREE.PointsMaterial({map:gt,size:26,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  fwPts.frustumCulled=false;scene.add(fwPts);
  GOLD=new THREE.Color('#FFD98A');FC=['#9CCBFF','#FFA8D0','#FFFFFF','#C9B6FF','#FFE9A8'].map(h=>new THREE.Color(h));
}catch(e){R=null;console.warn('Không dùng được WebGL:',e)}
addEventListener('resize',fit);

// ---------- Ghép chữ, bung, quay quanh thiệp ----------
const fontReady=(document.fonts?document.fonts.load('900 100px Nunito','ÊÂHAPYBIRTHDLVN19+').catch(()=>0):Promise.resolve());
function poisson(ok,x0,y0,x1,y1,r,tries){ // rải điểm đều kiểu "blue noise": không theo lưới vuông, không có lỗ hổng
  const cs=r/Math.SQRT2,gw=Math.ceil(W/cs)+1,gh=Math.ceil(H/cs)+1,g=new Int32Array(gw*gh).fill(-1),out=[];
  for(let k=0;k<tries;k++){
    const x=rnd(x0,x1),y=rnd(y0,y1);
    if(!ok(x,y))continue;
    const gx=x/cs|0,gy=y/cs|0;let bad=false;
    for(let j=Math.max(0,gy-2);j<=Math.min(gh-1,gy+2)&&!bad;j++)for(let i=Math.max(0,gx-2);i<=Math.min(gw-1,gx+2);i++){
      const q=g[j*gw+i];if(q>=0&&(out[q][0]-x)**2+(out[q][1]-y)**2<r*r){bad=true;break}
    }
    if(!bad){g[gy*gw+gx]=out.length;out.push([x,y])}
  }
  return out;
}
function pts(t){
  const o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d'),L=t.split('\n');
  const fs=Math.min(H*.55/L.length,W*.92/(Math.max(...L.map(s=>s.length))*.72));
  x.font=`900 ${fs}px Nunito,"Arial Rounded MT Bold",Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';
  x.lineJoin='round';x.lineWidth=fs*.04; // chữ tròn trịa, mềm mại
  L.forEach((s,i)=>{const y=H/2+(i-(L.length-1)/2)*fs*1.15;x.fillText(s,W/2,y);x.strokeText(s,W/2,y)});
  const d=x.getImageData(0,0,W,H).data,A8=(X,Y)=>X>=0&&Y>=0&&X<W&&Y<H&&d[((Y|0)*W+(X|0))*4+3]>128;
  let A=0,x0=W,y0=H,x1=0,y1=0;
  for(let Y=0;Y<H;Y+=2)for(let X=0;X<W;X+=2)if(A8(X,Y)){A+=4;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)}
  let r=Math.max(mobile?4:6.5,Math.sqrt(.62*A/N)),q=[];
  for(let k=0;k<3;k++){ // chọn khoảng cách sao cho vừa đủ số cánh hoa, phủ kín nét chữ
    const e=r*.5,ok=(X,Y)=>A8(X,Y)&&A8(X-e,Y)&&A8(X+e,Y)&&A8(X,Y-e)&&A8(X,Y+e);
    q=poisson(ok,x0,y0,x1,y1,r,Math.max(30000,N*60));
    if(q.length<=N)break;
    r*=Math.sqrt(q.length/N)*1.03;
  }
  return{q:q.slice(0,N),r};
}
function form(t){
  const{q,r}=pts(t);
  P.forEach((p,i)=>{
    const[x,y]=q[i<q.length?i:Math.random()*q.length|0];
    p.tx=x-W/2;p.ty=H/2-y;p.m='f';
    p.ts=i<q.length?r*(.85+.3*(p.sc-13)/9):0; // cánh thừa thì thu nhỏ biến mất
  });
}
function scatter(){P.forEach(p=>{const a=rnd(0,6.283),v=rnd(2,7);p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v;p.vz=rnd(-5,5);p.m='s'})}
function orbit(){P.forEach(p=>{p.m='o';p.a=rnd(0,6.283);p.sp=rnd(.004,.01)*(p.i%2?1:-1);p.k=1+Math.random()*.25})}

// ---------- Pháo hoa: tên lửa bay lên, nổ cầu 3D, tia lấp lánh rơi dần ----------
function burst(x,y,z,n,cols){
  if(!R)return;const c=cols||FC;
  for(let i=0;i<n;i++){
    const th=rnd(0,6.283),ph=Math.acos(rnd(-1,1)),v=rnd(1.5,6.5)*(i%3?1:.55);
    fw.push({x,y,z,vx:Math.sin(ph)*Math.cos(th)*v,vy:Math.sin(ph)*Math.sin(th)*v,vz:Math.cos(ph)*v*.6,c:c[i%c.length],l:1,d:rnd(.008,.016),g:.05,tw:i%4==0});
  }
}
setInterval(()=>{
  if(!fwOn||!R)return;side^=1;
  rk.push({x:side?rnd(-W/2+W*.03,-W/2+W*.13):rnd(W/2-W*.13,W/2-W*.03),y:-H/2-10,ty:rnd(-H*.1,H*.38),vy:rnd(9,12)});
},450);

// ---------- Vòng lặp vẽ ----------
const D=typeof THREE!='undefined'?new THREE.Object3D():null;
function put(m,i,x,y,z,rx,ry,rz,s){D.position.set(x,y,z);D.rotation.set(rx,ry,rz);D.scale.setScalar(s);D.updateMatrix();m.setMatrixAt(i,D.matrix)}
function loop(t){
  requestAnimationFrame(loop);
  if(!R)return;
  for(let i=0;i<AM;i++){ // cánh hoa rơi nền: lắc lư, lật theo gió
    const a=AMB[i];a.y-=a.vy;a.rx+=a.wx;a.ry+=a.wy;a.rz+=a.wz;
    if(a.y<-H/2-40){a.y=H/2+40;a.x=rnd(-W/2,W/2)}
    put(amb,i,a.x+Math.sin(t*.001+a.ph)*40,a.y,a.z,a.rx,a.ry,a.rz,a.sc);
  }
  amb.instanceMatrix.needsUpdate=true;
  mesh.visible=on;twk[0].visible=twk[1].visible=on;
  if(on){
    twk[0].material.opacity=.25+.75*Math.abs(Math.sin(t*.002));twk[1].material.opacity=.25+.75*Math.abs(Math.cos(t*.0017));
    for(const p of P){
      const m=p.m;
      if(m=='f'){ // quay mặt về phía camera và dồn vào nét chữ
        p.x+=(p.tx-p.x)*.07;p.y+=(p.ty-p.y)*.07;p.z+=((p.i%12)*.5-p.z)*.07;
        p.rx-=ang(p.rx)*.1;p.ry-=ang(p.ry)*.1;p.rz+=.004;
      }else if(m=='s'){ // bay tung toé, rơi nhẹ, lật và bị gió thổi
        p.x+=p.vx;p.y+=p.vy;p.z+=p.vz;p.vx*=.97;p.vy*=.97;p.vz*=.97;p.vy-=.04;p.vx+=Math.sin(t*.003+p.ph)*.03;
        p.rx+=p.wx*1.5;p.ry+=p.wy*1.5;p.rz+=p.wz*1.5;
      }else if(m=='o'){ // quay quanh thiệp theo quỹ đạo có chiều sâu
        p.a+=p.sp;
        p.x+=(OR.x-W/2+Math.cos(p.a)*OR.rx*p.k-p.x)*.04;
        p.y+=(H/2-OR.y+Math.sin(p.a)*OR.ry*p.k-p.y)*.04;
        p.z+=(Math.sin(p.a)*90*p.k-p.z)*.04;
        p.rx+=p.wx;p.ry+=p.wy;p.rz+=p.wz;
      }
      p.s+=((m=='f'?p.ts:(m=='o'&&p.i>=140?0:p.sc))-p.s)*.08;
      put(mesh,p.i,p.x,p.y,p.z,p.rx,p.ry,p.rz,p.s);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  for(let i=rk.length-1;i>=0;i--){
    const r=rk[i];r.y+=r.vy;
    fw.push({x:r.x+rnd(-1,1),y:r.y,z:0,vx:rnd(-.3,.3),vy:rnd(-1.5,-.5),vz:0,c:GOLD,l:.8,d:.05,g:.02});
    if(r.y>=r.ty){burst(r.x,r.y,0,70);rk.splice(i,1)}
  }
  let n=0;
  const live=[];
  for(const f of fw){
    f.x+=f.vx;f.y+=f.vy;f.z+=f.vz;f.vx*=.985;f.vy=f.vy*.985-f.g;f.vz*=.985;f.l-=f.d;
    if(f.l>0)live.push(f);
  }
  fw.length=0;
  for(const f of live.slice(-FWMAX)){
    fw.push(f);const b=f.l*(f.tw?.4+.6*Math.random():1);
    fpos[n*3]=f.x;fpos[n*3+1]=f.y;fpos[n*3+2]=f.z;
    fcol[n*3]=f.c.r*b;fcol[n*3+1]=f.c.g*b;fcol[n*3+2]=f.c.b*b;n++;
  }
  fwPts.geometry.setDrawRange(0,n);
  fwPts.geometry.attributes.position.needsUpdate=true;fwPts.geometry.attributes.color.needsUpdate=true;
  R.render(scene,cam);
}
requestAnimationFrame(loop);

// ---------- Luồng trang (giữ nguyên) ----------
const show=id=>document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id==id));

const dd=$('#dd'),mm=$('#mm'),yy=$('#yy');
[dd,mm,yy].forEach((el,i,arr)=>{
  el.oninput=()=>{if(el.value.length>=el.maxLength&&arr[i+1])setTimeout(()=>arr[i+1].focus(),0)};
  el.onkeydown=e=>{
    if(e.key=='Enter')$('#go').click();
    else if(e.key.length==1&&!/\d/.test(e.key)&&!e.ctrlKey&&!e.metaKey)e.preventDefault();
  };
});
const num=el=>+el.value.replace(/\D/g,'');
$('#go').onclick=()=>{
  if(num(dd)!==28||num(mm)!==12||num(yy)!==2007){$('#msg').textContent='Ngày sinh chưa đúng rồi, bạn thử lại nhé 🌸';return}
  $('#msg').textContent='';show('s2');
};

$('#box').onclick=async()=>{
  const b=$('#box');if(b.dataset.d)return;b.dataset.d=1;
  b.classList.add('shake');await sleep(900);b.classList.remove('shake');b.classList.add('open');
  const r=b.getBoundingClientRect(),bx=r.left+r.width/2-W/2,by=H/2-(r.top+r.height/2);
  P.forEach(p=>{p.x=bx;p.y=by;p.z=0;p.s=0});
  on=true;scatter();P.forEach(p=>p.vy+=3);
  burst(bx,by,0,160,[GOLD,...(FC||[])]); // chùm tia vàng lấp lánh khi mở hộp
  $('#bg').classList.add('on');$('#s2').classList.remove('on');await sleep(1200);
  // Thứ tự bắt buộc: HAPPY BIRTHDAY → LÊ VÂN ANH → 19+ → thiệp
  for(const t of ['HAPPY\nBIRTHDAY','LÊ VÂN\nANH','19+']){
    await fontReady;form(t);await sleep(3500);scatter();await sleep(1000);
  }
  show('s3');$('#card').classList.add('show');await sleep(1100);
  const k=$('#card'),r2=k.getBoundingClientRect();
  OR={x:r2.left+r2.width/2,y:r2.top+r2.height/2,rx:Math.min(k.offsetWidth/2+45,W/2-8),ry:k.offsetHeight/2+45};
  orbit();fwOn=true;await sleep(1500);$('#end').classList.add('show');
};

$('#flip').onclick=()=>$('#card').classList.toggle('flip');
$('#again').onclick=()=>{
  fwOn=on=false;fw.length=0;rk.length=0;P.forEach(p=>p.s=0);
  $('#bg').classList.remove('on');$('#card').classList.remove('show','flip');$('#end').classList.remove('show');
  const b=$('#box');b.classList.remove('open');delete b.dataset.d;show('s2');
};

// Nghiêng 3D theo chuột: thiệp, hộp quà và nền lệch nhẹ tạo chiều sâu
addEventListener('pointermove',e=>{
  const x=e.clientX/W-.5,y=e.clientY/H-.5;
  for(const el of [$('#card'),$('#box')]){el.style.setProperty('--ry',x*14+'deg');el.style.setProperty('--rx',-y*10+'deg')}
  $('#bg').style.transform=`translate(${-x*24}px,${-y*24}px) scale(1.06)`;
});