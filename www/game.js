const $=i=>document.getElementById(i);
const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));document.body.appendChild(R.domElement);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.1;
const S=new THREE.Scene();{const c=document.createElement('canvas');c.width=2;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#5d9fd6');g.addColorStop(.6,'#bcd8ea');g.addColorStop(1,'#f0e6d0');x.fillStyle=g;x.fillRect(0,0,2,256);S.background=new THREE.CanvasTexture(c)}S.fog=new THREE.Fog(0xe6e0d2,35,130);
const sky=new THREE.Mesh(new THREE.SphereGeometry(270,24,14),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,depthWrite:false}));S.add(sky);
{const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#3a78bd');g.addColorStop(.28,'#86b3da');g.addColorStop(.46,'#e6e0d2');g.addColorStop(1,'#e6e0d2');x.fillStyle=g;x.fillRect(0,0,1024,512);
let a=7;const r=()=>(a=a*16807%2147483647)/2147483647;
for(let i=0;i<26;i++){const cx=r()*1024,cy=60+r()*170,w=60+r()*110,h=w*.3,lit=cy>150?'255,236,205':'255,255,255';for(let k=0;k<7;k++){const px=cx+(r()-.5)*w,py=cy+(r()-.5)*h,rr=w*(.22+r()*.3);[-1024,0,1024].forEach(o=>{let q=x.createRadialGradient(px+o,py+rr*.25,0,px+o,py+rr*.25,rr);q.addColorStop(0,'rgba(110,118,130,.16)');q.addColorStop(1,'rgba(110,118,130,0)');x.fillStyle=q;x.fillRect(px+o-rr,py+rr*.25-rr,rr*2,rr*2);q=x.createRadialGradient(px+o,py,0,px+o,py,rr);q.addColorStop(0,'rgba('+lit+',.5)');q.addColorStop(1,'rgba('+lit+',0)');x.fillStyle=q;x.fillRect(px+o-rr,py-rr,rr*2,rr*2)})}}
sky.material.map=new THREE.CanvasTexture(c)}
const C=new THREE.PerspectiveCamera(75,1,.1,300);C.rotation.order='YXZ';S.add(C);
const hemi=new THREE.HemisphereLight(0xffffff,0xb9a98a,.95);S.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1d0,.8);sun.position.set(30,50,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=sc.bottom=-40;sc.right=sc.top=40;sc.near=1;sc.far=140;S.add(sun,sun.target);
const mat=c=>new THREE.MeshLambertMaterial({color:c});
function concC(sz,base,line){const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,sz,sz);
for(let i=0;i<5000;i++){x.fillStyle='rgba('+(i%2?'255,255,255':'0,0,0')+','+Math.random()*.06+')';x.fillRect(Math.random()*sz,Math.random()*sz,1+Math.random()*4,1+Math.random()*4)}
for(let i=0;i<8;i++){const px=Math.random()*sz,py=Math.random()*sz,r=20+Math.random()*60,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(30,28,25,.24)');g.addColorStop(1,'rgba(30,28,25,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
x.strokeStyle='rgba(60,58,54,.55)';x.lineWidth=3;x.strokeRect(0,0,sz,sz);x.lineWidth=1.5;x.beginPath();x.moveTo(sz/2,0);x.lineTo(sz/2,sz);x.moveTo(0,sz/2);x.lineTo(sz,sz/2);x.stroke();
if(line){x.strokeStyle='#e8c33a';x.setLineDash([40,30]);x.lineWidth=6;x.beginPath();x.moveTo(sz/2+sz/4,0);x.lineTo(sz/2+sz/4,sz);x.stroke()}return c}
const gc=concC(512,'#b3b0a8',1);
const gt=new THREE.CanvasTexture(gc);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(24,24);gt.anisotropy=4;
const gr=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshLambertMaterial({map:gt}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;S.add(gr);
function rs(){R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()}
addEventListener('resize',rs);rs();
// cover
const cc=document.createElement('canvas');cc.width=cc.height=128;const cx2=cc.getContext('2d');cx2.fillStyle='#e6e1d6';cx2.fillRect(0,0,128,128);cx2.strokeStyle='#9a9384';cx2.lineWidth=6;cx2.strokeRect(3,3,122,122);cx2.lineWidth=3;cx2.beginPath();cx2.moveTo(8,8);cx2.lineTo(120,120);cx2.moveTo(120,8);cx2.lineTo(8,120);cx2.stroke();
for(let i=0;i<300;i++){cx2.fillStyle='rgba(0,0,0,'+Math.random()*.07+')';cx2.fillRect(Math.random()*128,Math.random()*128,3,3)}
const crT=new THREE.CanvasTexture(cc);crT.anisotropy=4;
// ===== خريطة المطار: حظيرة + ترمينال + طيارات + أتوبيسات =====
const OB=[],OM=[];let TG=null;const AI0=S.children.length;
const rnd=(()=>{let a=20261206;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();
const cvt=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t};
function blk(w,h,d,x,z,mt,o){o=o||{};const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt);m.position.set(x,(o.y||0)+h/2,z);m.castShadow=m.receiveShadow=true;(TG||S).add(m);OM.push(m);if(!o.nc)OB.push({x,z,hx:w/2+.4,hz:d/2+.4});return m}
function prt(g,geo,m,x,y,z,rx,rz){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(rx)o.rotation.x=rx;if(rz)o.rotation.z=rz;g.add(o);return o}
function fin(g,px,pz){g.position.set(px,0,pz);g.traverse(o=>{if(o.isMesh){o.castShadow=true;OM.push(o)}});(TG||S).add(g)}
const CTX={};function ctn(c){return CTX[c]||(CTX[c]=new THREE.MeshLambertMaterial({map:cvt(64,64,x=>{x.fillStyle='#'+c.toString(16).padStart(6,'0');x.fillRect(0,0,64,64);x.fillStyle='rgba(0,0,0,.22)';for(let i=0;i<64;i+=8)x.fillRect(i,0,2,64);x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=4;x.strokeRect(0,0,64,64)})}))}
const stripeM=new THREE.MeshLambertMaterial({map:cvt(64,64,x=>{x.fillStyle='#e8c33a';x.fillRect(0,0,64,64);x.fillStyle='#1b1b1b';for(let i=-64;i<64;i+=32){x.beginPath();x.moveTo(i,64);x.lineTo(i+16,64);x.lineTo(i+80,0);x.lineTo(i+64,0);x.fill()}})});
// الحظيرة (مفتوحة من ناحية +z)
const HX=-12,HZ=-30,HW=44,HD=28,HH=11,hw=mat(0x7d827f);
blk(HW,HH,1,HX,HZ-HD/2,hw);blk(1,HH,HD,HX-HW/2,HZ,hw);blk(1,HH,HD,HX+HW/2,HZ,hw);
blk(8,HH,1,HX-HW/2+4,HZ+HD/2,hw);blk(8,HH,1,HX+HW/2-4,HZ+HD/2,hw);
blk(HW+2,.8,HD+2,HX,HZ,mat(0x5d625f),{y:HH,nc:1});
{const f=new THREE.Mesh(new THREE.PlaneGeometry(HW-1,HD-1),mat(0x6c6e69));f.rotation.x=-Math.PI/2;f.position.set(HX,.03,HZ);f.receiveShadow=true;S.add(f)}
for(let i=0;i<5;i++)blk(HW-1,.5,.6,HX,HZ-12+i*6,mat(0x3a3d3b),{y:HH-.6,nc:1});
for(let i=-1;i<2;i++){const l=new THREE.Mesh(new THREE.BoxGeometry(HW-8,.12,.7),new THREE.MeshBasicMaterial({color:0xfff2cf}));l.position.set(HX,HH-.15,HZ+i*8);S.add(l)}
// طيارة مقاتلة داخل الحظيرة
{const g=new THREE.Group(),m=mat(0x6e7378),px=HX,pz=HZ-1;
prt(g,new THREE.CylinderGeometry(.9,.9,12,12),m,0,1.6,0,0,Math.PI/2);prt(g,new THREE.ConeGeometry(.9,3,12),m,7.5,1.6,0,0,-Math.PI/2);
prt(g,new THREE.BoxGeometry(4,.2,11),mat(0x5d6368),-.5,1.5,0);prt(g,new THREE.BoxGeometry(2,2.2,.2),m,-5,3,.7);prt(g,new THREE.BoxGeometry(2,2.2,.2),m,-5,3,-.7);
prt(g,new THREE.SphereGeometry(.6,10,8),mat(0x23384a),2.5,2.4,0);fin(g,px,pz);OB.push({x:px,z:pz,hx:7.2,hz:1.3},{x:px-.5,z:pz,hx:2.6,hz:5.8})}
blk(6,2.6,2.4,-29,-40,ctn(0x2f6fa8));blk(6,2.6,2.4,-29,-40,ctn(0xcf8a2a),{y:2.6,nc:1});blk(6,2.6,2.4,4,-40,ctn(0x3f7f4a));blk(2.4,2.6,6,5,-24,ctn(0xb2432a));
// طيارات الركاب
function plane(px,pz){const g=new THREE.Group(),wm=mat(0xf2f2f2),dm=mat(0x3b4046);
prt(g,new THREE.CylinderGeometry(2.2,2.2,26,16),wm,0,3.4,0,Math.PI/2);prt(g,new THREE.SphereGeometry(2.2,16,10),wm,0,3.4,13);
prt(g,new THREE.BoxGeometry(34,.5,7),mat(0xdfe3e6),0,2.6,1);prt(g,new THREE.BoxGeometry(.5,6,4),mat(0x2f5f8f),0,7.4,-11);prt(g,new THREE.BoxGeometry(10,.4,3.5),mat(0xdfe3e6),0,4.2,-11);
for(const s of[-1,1]){prt(g,new THREE.CylinderGeometry(1.1,1.1,3.2,12),dm,s*6,1.9,2.5,Math.PI/2);prt(g,new THREE.BoxGeometry(.3,1.3,.3),dm,s*3,.65,0)}
prt(g,new THREE.BoxGeometry(.3,1.3,.3),dm,0,.65,10);fin(g,px,pz);OB.push({x:px,z:pz,hx:2.6,hz:13.8});
const rp=blk(9,.3,2.2,px-7.2,pz+8,stripeM,{y:1.1,nc:1});rp.rotation.z=.25;OB.push({x:px-7.2,z:pz+8,hx:4.6,hz:1.5})}
plane(14,38);plane(50,38);
// الترمينال وأنابيب الصعود
const trT=cvt(256,128,x=>{x.fillStyle='#d9d6cc';x.fillRect(0,0,256,128);x.fillStyle='#4d7894';x.fillRect(0,30,256,50);x.fillStyle='#d9d6cc';for(let i=0;i<256;i+=32)x.fillRect(i,30,3,50)});
{const tm=new THREE.MeshLambertMaterial({map:trT}),pl=mat(0xcfccc2);blk(60,10,12,34,70,[pl,pl,pl,pl,tm,tm]);
for(const bx2 of[14,50]){blk(2.6,2.6,14,bx2,56,mat(0xc8c4b6),{y:2.6,nc:1});blk(.8,2.6,.8,bx2,49.5,mat(0x333333))}}
// أتوبيسات المطار
const busT=cvt(256,64,x=>{x.fillStyle='#f1f1ee';x.fillRect(0,0,256,64);x.fillStyle='#35566f';x.fillRect(6,12,244,22);x.fillStyle='#f1f1ee';for(let i=40;i<256;i+=42)x.fillRect(i,12,4,22);x.fillStyle='#c4c21c';x.fillRect(0,42,256,9)});
function bus(x,z,r){const sm=new THREE.MeshLambertMaterial({map:busT}),pl=mat(0xe9e9e6),L=7,t=r?[sm,sm,pl,pl,pl,pl]:[pl,pl,pl,pl,sm,sm];
for(const k of[-1,1]){const o=k*(L/2+.6);blk(r?2.5:L,2.8,r?L:2.5,x+(r?0:o),z+(r?o:0),t)}blk(r?2.2:1.2,2.4,r?1.2:2.2,x,z,mat(0x1c1c1c),{nc:1})}
bus(-30,14,0);bus(46,8,1);
// عربية مصفحة صدية
blk(5,1.1,2.3,18,-8,mat(0x6a4a30));blk(2,1,2.1,17.1,-8,mat(0x57402c),{y:1.1,nc:1});
for(const s of[-1,1])blk(2.6,.12,.12,19.4,-8+s*1.1,mat(0x222222),{y:2.2,nc:1});
// برج المراقبة
{const t=new THREE.Mesh(new THREE.CylinderGeometry(2.4,3,24,14),mat(0xbfc2c2));t.position.set(-72,12,-70);t.castShadow=true;S.add(t);OM.push(t);OB.push({x:-72,z:-70,hx:3.4,hz:3.4});blk(9,4,9,-72,-70,mat(0x4d7894),{y:24,nc:1})}
// حاويات وعربيات شنط موزعة (عشوائي ثابت)
const NG=[[-38,14,-48,-12],[-10,72,22,84],[-70,-36,40,76],[32,72,-72,-28],[-38,-22,11,17],[43,49,0,16],[14,22,-11,-5]];
const free=(x,z,r)=>Math.hypot(x,z)>11&&NG.every(n=>x<n[0]-r||x>n[1]+r||z<n[2]-r||z>n[3]+r);
const pal=[0x2f6fa8,0xb2432a,0x3f7f4a,0xcf8a2a,0x7a7f86];
for(let i=0,n=0;n<20&&i<300;i++){const x=(rnd()-.5)*150,z=(rnd()-.5)*150,r=rnd()<.5,w=r?2.4:6,d=r?6:2.4;if(!free(x,z,4))continue;n++;blk(w,2.6,d,x,z,ctn(pal[n%5]));if(rnd()<.35)blk(w,2.6,d,x,z,ctn(pal[(n+2)%5]),{y:2.6,nc:1})}
for(let i=0,n=0;n<10&&i<300;i++){const x=(rnd()-.5)*150,z=(rnd()-.5)*150;if(!free(x,z,2))continue;n++;blk(2,.5,1.1,x,z,mat(0x55595f),{y:.4});blk(.8,.7,.7,x-.4,z,mat(pal[n%5]),{y:.9,nc:1});blk(.7,.5,.7,x+.4,z,mat(pal[(n+1)%5]),{y:.9,nc:1})}
{const wc=document.createElement('canvas');wc.width=64;wc.height=64;const x=wc.getContext('2d');x.fillStyle='#d9d4c7';x.fillRect(0,0,64,64);x.fillStyle='#4d6a80';for(let i=0;i<2;i++)for(let j=0;j<2;j++)x.fillRect(6+i*30,8+j*30,20,16);
const wt=new THREE.CanvasTexture(wc);wt.wrapS=wt.wrapT=THREE.RepeatWrapping;
for(let k=0;k<32;k++){const side=k%4,t=((k/4|0)-3.5)*28,w=20+Math.random()*8,h=12+Math.random()*14,r=96+Math.random()*6,px=side<2?t:(side==2?r:-r),pz=side<2?(side?r:-r):t,tx=wt.clone();tx.needsUpdate=true;tx.repeat.set(w/8,h/8);
const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,14),new THREE.MeshLambertMaterial({map:tx,color:[0xffffff,0xf0e4d0,0xdde6ee][k%3]}));m.position.set(px,h/2,pz);if(side>1)m.rotation.y=Math.PI/2;m.castShadow=m.receiveShadow=true;S.add(m)}}
const cone=(x,z)=>{const g=new THREE.Group();prt(g,new THREE.ConeGeometry(.26,.7,10),mat(0xe8661a),0,.45,0);prt(g,new THREE.BoxGeometry(.6,.08,.6),mat(0x2a2a2a),0,.04,0);prt(g,new THREE.CylinderGeometry(.2,.22,.12,10),mat(0xf2f2f2),0,.38,0);fin(g,x,z)};
[[-4,20],[0,22],[4,20],[8,23],[12,20],[26,24],[30,22],[34,25],[-20,30],[-16,32],[44,-20],[48,-18]].forEach(c=>cone(c[0],c[1]));
const lamp=(x,z)=>{const g=new THREE.Group(),m=mat(0x5a5f63);prt(g,new THREE.CylinderGeometry(.18,.26,16,8),m,0,8,0);prt(g,new THREE.BoxGeometry(3.4,.3,.6),m,0,16,0);[-1.4,1.4].forEach(o=>prt(g,new THREE.BoxGeometry(.6,.2,.5),new THREE.MeshBasicMaterial({color:0xfff4d0}),o,15.8,0));fin(g,x,z);OB.push({x,z,hx:.6,hz:.6})};
[[-45,30],[-20,5],[25,-12],[62,-22],[-62,-20],[70,25],[8,60],[-30,70]].forEach(c=>lamp(c[0],c[1]));
const wheels=(g,xs,zz,r)=>{xs.forEach(x=>[-zz,zz].forEach(z=>prt(g,new THREE.CylinderGeometry(r,r,.5,12),mat(0x151515),x,r,z,Math.PI/2)))};
{const g=new THREE.Group(),y=mat(0xd9b21c);prt(g,new THREE.BoxGeometry(7,2.2,2.6),y,0,1.7,0);prt(g,new THREE.BoxGeometry(2,2.4,2.6),y,4,1.9,0);prt(g,new THREE.BoxGeometry(.1,1,2.3),new THREE.MeshBasicMaterial({color:0x27384a}),5.05,2.4,0);prt(g,new THREE.BoxGeometry(7.02,.3,2.62),mat(0xb8281c),0,1.3,0);prt(g,new THREE.CylinderGeometry(.4,.4,3.2,10),mat(0x8a8f94),-.5,3.2,0,0,Math.PI/2);wheels(g,[-2.4,2.4,4],1.3,.6);fin(g,28,-6);OB.push({x:28,z:-6,hx:4.3,hz:1.6})}
{const g=new THREE.Group();prt(g,new THREE.BoxGeometry(4.4,.9,1.9),mat(0xf0f0ee),0,.8,0);prt(g,new THREE.BoxGeometry(4.42,.25,1.92),mat(0x2f8a4a),0,.75,0);prt(g,new THREE.BoxGeometry(2.2,.7,1.7),new THREE.MeshLambertMaterial({color:0x27384a}),-.2,1.55,0);prt(g,new THREE.BoxGeometry(1.4,.12,1.5),mat(0xf0f0ee),-.2,1.95,0);wheels(g,[-1.4,1.4],.9,.38);fin(g,22,34);OB.push({x:22,z:34,hx:2.5,hz:1.2})}
const airKids=S.children.slice(AI0),airOB=OB.splice(0),airOM=OM.splice(0);
// ===== خريطة حظيرة الطائرات (مغلقة) =====
const hgG=new THREE.Group();S.add(hgG);TG=hgG;
{const wt2=cvt(64,128,x=>{x.fillStyle='#656b6e';x.fillRect(0,0,64,128);for(let i=0;i<64;i+=8){x.fillStyle=i%16?'rgba(0,0,0,.2)':'rgba(255,255,255,.09)';x.fillRect(i,0,4,128)}x.fillStyle='#e8c33a';x.fillRect(0,104,64,5);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,109,64,3)});wt2.wrapS=wt2.wrapT=THREE.RepeatWrapping;wt2.repeat.set(20,1);const hm=new THREE.MeshLambertMaterial({map:wt2}),H=16;blk(82,H,1,0,-40,hm);blk(82,H,1,0,40,hm);blk(1,H,82,-40,0,hm);blk(1,H,82,40,0,hm);blk(82,.8,82,0,0,mat(0x4a4f52),{y:H,nc:1});
const ft=new THREE.CanvasTexture(concC(512,'#767b7a',0));ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(10,10);ft.anisotropy=4;const f=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshLambertMaterial({map:ft}));[-22,22].forEach(x=>{const l=new THREE.PointLight(0xfff0d0,.7,45);l.position.set(x,13,0);hgG.add(l)});f.rotation.x=-Math.PI/2;f.position.y=.03;f.receiveShadow=true;hgG.add(f);
for(let i=-3;i<=3;i++)blk(82,.6,.8,0,i*12,mat(0x2c3033),{y:H-.7,nc:1});
for(let i=-2;i<=2;i++){const l=new THREE.Mesh(new THREE.BoxGeometry(70,.1,.9),new THREE.MeshBasicMaterial({color:0xfff2cf}));l.position.set(0,H-.9,i*12+3);hgG.add(l)}
blk(.5,.04,76,-10,0,stripeM,{nc:1});blk(.5,.04,76,10,0,stripeM,{nc:1});
const jt=(px,pz)=>{const g=new THREE.Group(),m=mat(0x6e7378);prt(g,new THREE.CylinderGeometry(.9,.9,12,12),m,0,1.6,0,0,Math.PI/2);prt(g,new THREE.ConeGeometry(.9,3,12),m,7.5,1.6,0,0,-Math.PI/2);prt(g,new THREE.BoxGeometry(4,.2,11),mat(0x5d6368),-.5,1.5,0);prt(g,new THREE.BoxGeometry(2,2.2,.2),m,-5,3,.7);prt(g,new THREE.BoxGeometry(2,2.2,.2),m,-5,3,-.7);prt(g,new THREE.SphereGeometry(.6,10,8),mat(0x23384a),2.5,2.4,0);fin(g,px,pz);OB.push({x:px,z:pz,hx:7.2,hz:1.3},{x:px-.5,z:pz,hx:2.6,hz:5.8})};
jt(0,0);jt(-2,-24);
[[-26,-8,0],[-26,6,0],[26,8,0],[26,-6,0],[-12,18,1],[12,-18,1],[-30,-28,1],[30,28,1],[0,30,0],[0,-32,0],[-14,-12,1],[14,12,1]].forEach((c,i)=>{const w=c[2]?2.4:6,d=c[2]?6:2.4;blk(w,2.6,d,c[0],c[1],ctn(pal[i%5]));if(i%3==0)blk(w,2.6,d,c[0],c[1],ctn(pal[(i+2)%5]),{y:2.6,nc:1})});
[[-6,12],[8,-10],[-18,2],[18,-4],[-4,-14],[6,16]].forEach(c=>blk(1.4,1.4,1.4,c[0],c[1],mat(0x8a6a3a)))}
TG=null;const hgOB=OB.splice(0),hgOM=OM.splice(0);
const MPS={airport:{n:'المطار',b:85,a:[-58,58],e:[50,-50],r:10,s:[0,0],y:-Math.PI/4,ob:airOB,om:airOM,bg:S.background,fog:S.fog,hi:.95,si:.8},
hangar:{n:'حظيرة الطائرات',b:37,a:[-28,28],e:[28,-28],r:5,s:[0,20],y:-Math.PI/4,ob:hgOB,om:hgOM,bg:new THREE.Color(0x1b2024),fog:new THREE.Fog(0x1b2024,25,80),hi:1.15,si:.12}};let MP=MPS.airport;const HL=hgG.children.filter(c=>c.isPointLight);
function loadMap(k){const m=MPS[k]||MPS.airport;MP=m;OB.length=0;OB.push(...m.ob);OM.length=0;OM.push(...m.om);airKids.forEach(o=>o.visible=m===MPS.airport);hgG.visible=m===MPS.hangar;gr.visible=m===MPS.airport;sky.visible=m===MPS.airport;S.background=m.bg;S.fog=m.fog;hemi.intensity=m.hi;sun.intensity=m.si;document.querySelectorAll('.mpn').forEach(e=>e.textContent=m.n)}
loadMap('airport');
function push(o,r){for(const b of OB){const dx=o.x-b.x,dz=o.z-b.z;if(Math.abs(dx)<b.hx+r&&Math.abs(dz)<b.hz+r){const px=b.hx+r-Math.abs(dx),pz=b.hz+r-Math.abs(dz);if(px<pz)o.x+=Math.sign(dx||1)*px;else o.z+=Math.sign(dz||1)*pz}}
o.x=Math.max(-MP.b,Math.min(MP.b,o.x));o.z=Math.max(-MP.b,Math.min(MP.b,o.z))}
// weapons
const W=[{n:'الرشاش',s:'رشاش',mag:30,dmg:1,rate:.09,rl:1.6,auto:1,fz:-.5},{n:'القناصة',s:'قناصة',mag:7,dmg:4,rate:1.1,rl:2.2,auto:0,fz:-.6},{n:'المسدس',s:'مسدس',mag:12,dmg:1.2,rate:.28,rl:1.1,auto:0,fz:-.2},{n:'الشوزن',s:'شوزن',mag:6,dmg:.7,pel:9,spr:.07,rate:.9,rl:2,auto:0,fz:-.5},{n:'الرشاش الخفيف',s:'خفيف',mag:40,dmg:.7,rate:.06,rl:1.5,auto:1,spr:.025,fz:-.35},{n:'القاذف الصاروخي',s:'صاروخ',mag:2,dmg:6,splash:7,rate:1.4,rl:3,auto:0,fz:-.6}];
const gun=new THREE.Group();C.add(gun);
const GM=[],bx=(g,w,h,d,x,y,z,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);g.add(m);return m};
const bp=(g,w,h,d,x,y,z,c,sh)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshPhongMaterial({color:c,shininess:sh||60,specular:0x444444}));m.position.set(x,y,z);g.add(m);return m};
const cyl=(g,r,l,x,y,z,c,sh)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,14),new THREE.MeshPhongMaterial({color:c,shininess:sh||60,specular:0x444444}));m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);return m};
for(let i=0;i<6;i++){const g=new THREE.Group(),k=0x1d2024,gl=0x101010;
if(i==0){bp(g,.08,.11,.5,0,0,-.05,k);bp(g,.07,.07,.28,0,0,-.38,0x15171a);cyl(g,.012,.3,0,.02,-.52,0x0c0c0c);bp(g,.05,.2,.08,0,-.17,-.04,0x15171a);bp(g,.05,.13,.06,0,-.12,.18,k);bp(g,.06,.1,.28,0,-.02,.4,0x2a2f33);bp(g,.06,.07,.14,0,.09,-.1,0x111111);bp(g,.02,.05,.02,0,.07,-.5,0x111111)}
if(i==1){bp(g,.07,.1,.9,0,0,0,k);cyl(g,.016,.2,0,.02,-.55,0x111111);bp(g,.06,.13,.35,0,-.02,.5,0x2a2f33);cyl(g,.05,.42,0,.12,-.05,0x6d7f2a,30);cyl(g,.065,.06,0,.12,-.28,0x566420,30);cyl(g,.042,.02,0,.12,-.31,0xb02a1a,120);bp(g,.04,.06,.04,0,.07,-.15,0x222222);bp(g,.04,.06,.04,0,.07,.1,0x222222);bp(g,.05,.12,.06,0,-.1,.2,k)}
if(i==2){bp(g,.05,.07,.3,0,0,-.05,0x2b2f33,90);bp(g,.045,.05,.26,0,-.05,-.03,0x1a1a1a);bp(g,.045,.14,.07,0,-.12,.06,0x1a1a1a)}
if(i==3){cyl(g,.02,.7,0,.02,-.3,0x222222);cyl(g,.017,.5,0,-.03,-.25,0x333333);bp(g,.07,.07,.2,0,-.03,-.2,0x5a4026,10);bp(g,.07,.1,.25,0,0,.1,k);bp(g,.06,.12,.35,0,-.03,.45,0x5a4026,15)}
if(i==4){bp(g,.12,.14,.14,0,-.15,0,0x2d3a22);bp(g,.08,.11,.5,0,0,0,k);cyl(g,.017,.3,0,.02,-.35,0x111111);bp(g,.07,.08,.2,0,0,-.22,0x15171a);bp(g,.06,.1,.28,0,-.02,.35,0x2a2f33)}
if(i==5){cyl(g,.07,.95,0,0,0,0x4f5d3a,20);cyl(g,.09,.12,0,0,.5,0x3a4530,20);const n=new THREE.Mesh(new THREE.ConeGeometry(.1,.25,12),mat(0xb8442a));n.rotation.x=-Math.PI/2;n.position.z=-.62;g.add(n);bp(g,.05,.16,.06,0,-.13,.1,k);bp(g,.03,.08,.05,0,.1,-.1,0x222222)}
bp(g,.1,.1,.4,-.03,-.14,.32,0x1f2326,20);bp(g,.075,.075,.11,-.02,-.1,.1,gl,20);
if(i!=2&&i!=5){bp(g,.08,.07,.14,-.03,-.09,-.22,gl,20);for(let f=0;f<3;f++)bp(g,.016,.03,.05,-.055+f*.02,-.06,-.27,gl,20)}
g.visible=false;gun.add(g);GM.push(g)}
gun.position.set(.24,-.24,-.55);const fLight=new THREE.PointLight(0xffb040,0,8);fLight.position.set(0,0,-.6);gun.add(fLight);
const fl=new THREE.Mesh(new THREE.SphereGeometry(.07,8,8),new THREE.MeshBasicMaterial({color:0xffc233}));fl.position.set(0,0,-.5);fl.visible=false;gun.add(fl);
const KM=new THREE.Group();bp(KM,.035,.05,.17,0,-.02,.06,0x2a1d12,20);bp(KM,.075,.022,.03,0,-.01,-.04,0x8a8f94,80);bp(KM,.014,.075,.3,0,.005,-.21,0xd5dade,140);KM.rotation.set(.15,.12,0);KM.position.set(-.05,-.02,-.1);KM.visible=false;gun.add(KM);let knT=0;
// state
let st='menu',hp,wave,kills,w,ammo,res,lastBy,cd,rl,zoom,E=[],spawnQ,banT,yaw,pitch,kick,fireHeld,fireEdge,hitT=0,pos={x:0,z:0},flT=0;
function mk(x,z,nm){const g=new THREE.Group(),o={g,nm:nm||NM[nmI++%NM.length],wp:WPN[Math.random()*WPN.length|0],hp:3,cd:1.5+Math.random()*2,parts:[],t:Math.random()*6,fl:0};g.rotation.order='YXZ';
const add=(geo,c,y,hd,px,pz)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(px||0,y,pz||0);m.castShadow=true;m.userData.en=o;if(hd)m.userData.head=1;g.add(m);o.parts.push(m)};
const uc=[0x23272b,0x2b2d27,0x2a2a2e,0x1e2428][Math.random()*4|0],B=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
add(B(.6,.8,.36),uc,1.25);add(B(.62,.14,.38),0x2a2a2a,.84);add(B(.22,.78,.28),0x30343a,.4,0,-.15);add(B(.22,.78,.28),0x30343a,.4,0,.15);add(B(.16,.7,.2),uc,1.2,0,-.4);add(B(.16,.7,.2),uc,1.2,0,.4);add(B(.3,.3,.3),0x1c1c1c,1.82,1);add(B(.38,.15,.38),0x3a4030,2.02,1);add(B(.08,.1,.7),0x222222,1.2,0,.3,.35);add(B(.66,.46,.42),0x1a1d20,1.36);add(B(.44,.5,.2),0x2b3029,1.3,0,0,-.3);add(B(.34,.07,.06),0x0b0b0b,1.86,1,0,.17);add(B(.12,.12,.08),0x353a30,1.02,0,-.22,.2);add(B(.12,.12,.08),0x353a30,1.02,0,.22,.2);add(B(.68,.07,.44),0xd23a2a,1.6);add(B(.06,.07,.5),0x111111,1.24,0,.3,.78);add(B(.34,.1,.34),0x15171a,2.1,1);
const piv=(i,py)=>{const m=o.parts[i],p=new THREE.Group();p.position.set(m.position.x,py,m.position.z);m.position.set(0,m.position.y-py,0);g.add(p);p.add(m);return p};o.lL=piv(2,.79);o.lR=piv(3,.79);o.aL=piv(4,1.55);o.aR=piv(5,1.55);o.mw=0;o.ph=Math.random()*6;o.ib=Math.random()*6;o.rk=0;o.hf=0;
g.position.set(x,0,z);S.add(g);E.push(o)}
function anim(o,dt,mv){o.mw+=((mv?1:0)-o.mw)*Math.min(1,dt*8);o.ph+=dt*7*o.mw;o.ib+=dt;o.rk=Math.max(0,o.rk-dt*7);o.hf=Math.max(0,o.hf-dt*6);const sw=Math.sin(o.ph)*.65*o.mw,g=o.g;o.lL.rotation.x=sw;o.lR.rotation.x=-sw;o.aL.rotation.x=-1.15+sw*.12+o.rk*.18;o.aR.rotation.x=-1.15-sw*.12+o.rk*.18;o.parts[8].position.z=.35-o.rk*.07;o.parts[15].position.z=.78-o.rk*.07;g.position.y=Math.abs(Math.sin(o.ph))*.06*o.mw;g.rotation.x=.1*o.mw-o.rk*.05-o.hf*.22;g.scale.y=1+Math.sin(o.ib*2)*.012*(1-o.mw)}
function deathAnim(o){const f=Math.min(1,o.dt/.5),e=1-Math.pow(1-f,3),g=o.g;g.rotation.x=-1.5*e;g.scale.y=1;g.position.y=Math.sin(f*Math.PI)*.12;if(o.lL){o.lL.rotation.x=.5*e;o.lR.rotation.x=-.3*e;o.aL.rotation.x=-1.15+1.55*e;o.aR.rotation.x=-1.15+1.9*e}if(o.dt>1.15){const a=Math.max(0,1-(o.dt-1.15)/.5);o.parts.forEach(p=>{p.material.transparent=true;p.material.opacity=a})}}
function banner(t){const b=$('bn');b.textContent=t;b.style.opacity=1;setTimeout(()=>b.style.opacity=0,1800)}
function nextWave(){wave++;spawnQ=3+wave*2;banT=0;banner('الموجة '+wave);if(wave>1){hp=Math.min(100,hp+20);ammo=W.map(x=>x.mag);res=W.map(x=>x.mag*5)}}
function start(){if(selectedWeapons.length<2)return;LD.length=0;selectedWeapons.forEach(k=>LD.push(WK.indexOf(k)));CT=selectedMode=='ctf'?1:0;TD=selectedMode!='waves';ctfClear();loadMap(selectedMap);try{const d=document.documentElement;d.requestFullscreen&&d.requestFullscreen().catch(()=>{});screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}for(const e of E.concat(DD))S.remove(e.g);E=[];DD.length=0;for(const a of AL)S.remove(a.g);AL.length=0;at.length=0;mv=null;lk=null;jx=jy=0;jmpY=jmpV=0;setCrh(0);pXp=0;knT=0;KM.visible=false;$('js').style.display='none';hp=100;wave=0;kills=0;w=0;ammo=W.map(x=>x.mag);res=W.map(x=>x.mag*5);cd=0;rl=0;zoom=0;yaw=0;pitch=0;kick=0;fireHeld=0;fireEdge=0;pos={x:MP.s[0],z:MP.s[1]};st='play';
$('main-menu').classList.add('hidden');$('over').classList.add('hide');buildWs();setW(LD[0]);['tb','tw','mm','bt'].forEach(i=>{const e=$(i);if(e)e.style.display=TD?(i=='tb'||i=='bt'?'flex':'block'):'none'});$('top').style.display=TD?'none':'';$('over').querySelector('h1').textContent='انتهت المعركة';if(TD)tdmStart();else nextWave()}
function setW(i){if(CT&&CF[1].c==='me'&&i!=2)return;w=i;zoom=0;rl=0;swT=.28;GM.forEach((g,k)=>g.visible=k==i);fl.position.z=W[i].fz;document.querySelectorAll('.wb').forEach(b=>b.classList.toggle('on',+b.dataset.i==i));$('bz').style.display=i==1?'flex':'none';$('sc').style.display='none';gun.visible=true}
function reload(){if(rl>0||ammo[w]==W[w].mag||res[w]<=0)return;rl=W[w].rl;zoom=0;$('sc').style.display='none';gun.visible=true}
const rc=new THREE.Raycaster();
const PT=[];
function spark(p,c,n,s){for(let i=0;i<(n||4);i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,.06),new THREE.MeshBasicMaterial({color:c||0xffd27a}));m.position.copy(p);m.v=new THREE.Vector3((Math.random()-.5)*(s||3),Math.random()*(s||3),(Math.random()-.5)*(s||3));m.l=.4;S.add(m);PT.push(m)}}
const DD=[];function tracer(a,b,c){const l=a.distanceTo(b);const m=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,1),new THREE.MeshBasicMaterial({color:c||0xffe08a,transparent:true,opacity:.8}));m.position.copy(a).lerp(b,.5);m.scale.z=l;m.lookAt(b);m.l=.07;S.add(m);PT.push(m)}
function dmgE(o,d,by,hs,wp){o.hp-=d;o.fl=.1;o.hf=1;o.parts.forEach(p=>p.material.emissive.setHex(0x992211));if(o.hp<=0&&E.includes(o)){E.splice(E.indexOf(o),1);kills++;stat(o.nm,1).d++;if(by){stat(by.nm,0).k++;kill(by.nm,by.wp||'رشاش',o.nm,0)}else{pk++;kill('أنت',wp||W[w].s,o.nm,0);const kn=wp=='سكين',pt=kn?30:hs?15:10;pXp+=pt;xp(kn?'+30 سكين':hs?'+15 رأس':'+10');res[w]=Math.min(res[w]+Math.ceil(W[w].mag/2),W[w].mag*8)}if(CT)ctfLose(o);o.dt=0;DD.push(o);spark(o.g.position.clone().setY(1.3),0xb02020,10,4)}}
function boom(p,X){spark(p,0xff8a2a,24,9);const f=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),new THREE.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.7}));f.position.copy(p);f.l=.35;f.big=1;S.add(f);PT.push(f);
for(const e of E.slice()){const d=e.g.position.distanceTo(p);if(d<X.splash){dmgE(e,X.dmg*(1-d/X.splash)*1.5+1,0,0,X.nm);hitT=.15;$('hm').style.opacity=1}}
const dp=Math.hypot(pos.x-p.x,pos.z-p.z);if(dp<4)hurt(20*(1-dp/4))}
function stab(){if(st!='play'||dead||cd>0)return;if(zoom){zoom=0;$('sc').style.display='none';gun.visible=true}cd=.55;knT=.34;kick=-1.5;GM.forEach(g=>g.visible=false);KM.visible=true;let b=null,bd=1e9;const fx=-Math.sin(yaw),fz=-Math.cos(yaw);for(const e of E){const dx=e.g.position.x-pos.x,dz=e.g.position.z-pos.z,d=Math.hypot(dx,dz);if(d>2.6||d>=bd||(dx*fx+dz*fz)/(d||1)<.55)continue;rc.set(new THREE.Vector3(pos.x,1.2,pos.z),new THREE.Vector3(dx,0,dz).normalize());const h=rc.intersectObjects(OM)[0];if(h&&h.distance<d)continue;b=e;bd=d}if(b){dmgE(b,9,0,0,'سكين');hitT=.15;$('hm').style.opacity=1}}
function shoot(){if(ammo[w]<=0){reload();return}
const X=W[w];ammo[w]--;cd=X.rate;kick=(w==1||w==3||w==5)?.4:.12;flT=.05;fl.visible=true;fl.scale.setScalar(.8+Math.random()*1.2);fLight.intensity=2.5;
const tg=OM.concat(...E.map(e=>e.parts)),sp0=w==1?0:(X.spr||.01);let hit=false;
for(let p=0;p<(X.pel||1);p++){rc.setFromCamera({x:(Math.random()-.5)*2*sp0,y:(Math.random()-.5)*2*sp0},C);const h=rc.intersectObjects(tg)[0];
if(h){spark(h.point);tracer(gun.localToWorld(new THREE.Vector3(0,0,X.fz)),h.point);const o=h.object.userData.en;if(X.splash)boom(h.point,X);else if(o){dmgE(o,X.dmg*(h.object.userData.head?2.5:1),0,h.object.userData.head);hit=true}}}
if(hit){hitT=.15;$('hm').style.opacity=1}
if(ammo[w]<=0)reload()}
function hurt(d,s){if(iv>0)return;if(s)lastBy=s;hp-=d;dArc(s);$('dm').style.opacity=.45;setTimeout(()=>$('dm').style.opacity=0,200);try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}}
// input
let mv=null,lk=null,jx=0,jy=0;const keys={};
const onBtn=t=>t.closest&&t.closest('.b,.nt');
document.addEventListener('touchstart',e=>{if(st!='play')return;for(const t of e.changedTouches){if(onBtn(t.target))continue;
if(t.clientX<innerWidth/2&&!mv){mv={id:t.identifier,ox:t.clientX,oy:t.clientY};const j=$('js');j.style.display='block';j.style.left=t.clientX+'px';j.style.top=t.clientY+'px'}
else if(!lk)lk={id:t.identifier,x:t.clientX,y:t.clientY}}},{passive:true});
document.addEventListener('touchmove',e=>{if(st!='play')return;e.preventDefault();for(const t of e.changedTouches){
if(mv&&t.identifier==mv.id){let dx=t.clientX-mv.ox,dy=t.clientY-mv.oy;const m=Math.hypot(dx,dy),r=55;if(m>r){dx*=r/m;dy*=r/m}jx=dx/r;jy=dy/r;$('jk').style.transform='translate('+dx+'px,'+dy+'px)'}
if(lk&&t.identifier==lk.id){const s=zoom?.0022:.005;yaw-=(t.clientX-lk.x)*s;pitch=Math.max(-1.3,Math.min(1.3,pitch-(t.clientY-lk.y)*s));lk.x=t.clientX;lk.y=t.clientY}}},{passive:false});
const te=e=>{for(const t of e.changedTouches){if(mv&&t.identifier==mv.id){mv=null;jx=jy=0;$('js').style.display='none';$('jk').style.transform=''}if(lk&&t.identifier==lk.id)lk=null}};
document.addEventListener('touchend',te);document.addEventListener('touchcancel',te);
function btn(id,dn,up){const b=$(id);if(!b)return;b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();dn()},{passive:false});b.addEventListener('touchend',e=>{e.preventDefault();up&&up()},{passive:false});b.addEventListener('touchcancel',()=>up&&up());b.addEventListener('mousedown',dn);b.addEventListener('mouseup',()=>up&&up())}
btn('bf',()=>{fireHeld=1;fireEdge=1},()=>fireHeld=0);
const LD=[];
function buildWs(){$('ws').innerHTML='';LD.forEach(i=>{const b=document.createElement('div');b.className='b wb';b.dataset.i=i;b.textContent=W[i].s;$('ws').appendChild(b);b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();if(st=='play')setW(i)},{passive:false});b.addEventListener('mousedown',()=>{if(st=='play')setW(i)})})}
const WK=['rifle','sniper','pistol','shotgun','lmg','rpg'];
btn('br',()=>{if(st=='play')reload()});
btn('bz',()=>{if(w==1&&!rl){zoom=1-zoom;$('sc').style.display=zoom?'block':'none';gun.visible=!zoom}});
let jmpY=0,jmpV=0,crh=0,pXp=0,crhV=0,swT=0;
function setCrh(v){crh=v?1:0;const b=$('bc');if(b)b.classList.toggle('on',!!crh)}
function doJump(){if(st=='play'&&!dead&&jmpY<=0&&jmpV<=0){setCrh(0);jmpV=5.5}}
function doCrouch(){if(st=='play'&&!dead)setCrh(!crh)}
btn('bj',doJump);btn('bc',doCrouch);btn('bk',stab);
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if(e.key=='v')doJump();if(e.key=='c')doCrouch();if(e.key=='f')stab();if(e.key==' '){fireHeld=1;fireEdge=1}if(e.key=='r')reload()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0;if(e.key==' ')fireHeld=0});
$('start-game-btn').onclick=start;$('again').onclick=()=>{$('over').classList.add('hide');$('main-menu').classList.remove('hidden')};
// loop
let last=0;
function update(dt){
let ix=jx+(keys.d?1:0)-(keys.a?1:0),iy=jy+(keys.s?1:0)-(keys.w?1:0);const m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m}
const sp=dead?0:5.5*(zoom?.5:1)*(crh?.55:1);
pos.x+=(-Math.sin(yaw)*-iy+Math.cos(yaw)*ix)*sp*dt;pos.z+=(-Math.cos(yaw)*-iy-Math.sin(yaw)*ix)*sp*dt;push(pos,.5);
if(jmpY>0||jmpV>0){jmpV-=16*dt;jmpY+=jmpV*dt;if(jmpY<=0){jmpY=0;jmpV=0}}crhV+=((crh?1:0)-crhV)*Math.min(1,dt*10);const bob=jmpY>0?0:Math.sin(performance.now()*.011)*.022*Math.min(m,1)*(1-crhV*.5);C.position.set(pos.x,dead?.5:1.6-.55*crhV+jmpY+bob,pos.z);sky.position.copy(C.position);C.rotation.y=yaw;sun.position.set(pos.x+30,50,pos.z+20);sun.target.position.set(pos.x,0,pos.z);
gun.position.x=.24+Math.sin(performance.now()*.008)*.012*Math.min(m,1);gun.position.y=-.24+Math.abs(Math.sin(performance.now()*.008))*.012*Math.min(m,1);if(swT>0)swT-=dt;{const rd=rl>0?Math.sin(Math.max(0,Math.min(1,1-rl/W[w].rl))*Math.PI):0,sd=Math.max(0,swT)/.28;gun.position.y-=rd*.3+sd*sd*.35;gun.rotation.x=rd*.5+sd*.4;gun.rotation.z=-rd*.3}
for(let i=DD.length-1;i>=0;i--){const o=DD[i];o.dt+=dt;deathAnim(o);if(o.dt>1.7){S.remove(o.g);DD.splice(i,1)}}
for(let i=PT.length-1;i>=0;i--){const m=PT[i];m.l-=dt;if(m.big){m.scale.setScalar(1+(.35-m.l)*14);m.material.opacity=Math.max(0,m.l*2)}else if(m.v){m.v.y-=9*dt;m.position.addScaledVector(m.v,dt)}if(m.l<=0){S.remove(m);PT.splice(i,1)}}C.rotation.x=pitch+kick*.15;sky.rotation.y+=dt*.004;if(MP===MPS.hangar){const tt=performance.now()*.001;HL.forEach((l,i)=>l.intensity=.7+Math.sin(tt*2.3+i*2)*.03)}
C.fov+=((zoom?22:75)-C.fov)*Math.min(1,dt*12);C.updateProjectionMatrix();marks();$('cx').style.visibility=zoom?'hidden':'visible';
kick*=Math.pow(.001,dt);gun.position.z=-.55+kick*.3;
if(knT>0){knT-=dt;if(knT<=0){KM.visible=false;GM.forEach((g,k)=>g.visible=k==w)}}if(flT>0){flT-=dt;if(flT<=0){fl.visible=false;fLight.intensity=0}}
if(hitT>0){hitT-=dt;if(hitT<=0)$('hm').style.opacity=0}
cd-=dt;if(rl>0){rl-=dt;if(rl<=0){const n=Math.min(W[w].mag-ammo[w],res[w]);ammo[w]+=n;res[w]-=n}}
if(!dead&&rl<=0&&cd<=0&&((W[w].auto&&fireHeld)||fireEdge))shoot();
fireEdge=0;
if(spawnQ>0){banT-=dt;if(banT<=0){const a=Math.random()*6.28,d=(35+Math.random()*25)*MP.b/85;mk(Math.max(-MP.b,Math.min(MP.b,pos.x+Math.cos(a)*d)),Math.max(-MP.b,Math.min(MP.b,pos.z+Math.sin(a)*d)));spawnQ--;banT=Math.max(.5,1.6-wave*.08)}}
for(const e of E){const T=TD?nearT(e.g.position):pos,dx=T.x-e.g.position.x,dz=T.z-e.g.position.z,d=Math.hypot(dx,dz);
let gx=dx,gz=dz,gd=d,sy=12;if(CT){const G=ctfGoal(e,1,T,d);gx=G.x-e.g.position.x;gz=G.z-e.g.position.z;gd=Math.hypot(gx,gz);sy=G.s}
{const fx=CT&&d>=35?gx:dx,fz=CT&&d>=35?gz:dz;if(fx||fz)e.g.rotation.y=Math.atan2(fx,fz)}
const mvg=gd>sy;if(mvg){e.g.position.x+=gx/gd*2.8*dt;e.g.position.z+=gz/gd*2.8*dt;push(e.g.position,.5)}
anim(e,dt,mvg);if(e.fl>0){e.fl-=dt;if(e.fl<=0)e.parts.forEach(p=>p.material.emissive.setHex(0))}
e.cd-=dt;if(e.cd<=0&&d<50){e.cd=1.3+Math.random()*1.5;e.rk=1;tracer(e.g.position.clone().setY(1.3),new THREE.Vector3(T.x+(Math.random()-.5)*1.2,1.5,T.z+(Math.random()-.5)*1.2),0xff6a4a);if(Math.random()<Math.max(.12,.5-d/120))foe(T,6+Math.min(wave,6),e)}}
if(TD)tdmUpdate(dt);if(!TD&&!spawnQ&&!E.length&&st=='play')nextWave();
if(hp<=0&&!TD){st='over';zoom=0;$('sc').style.display='none';$('res').textContent='وصلت إلى الموجة '+wave+' وأسقطت '+kills+' من الأعداء.';$('over').classList.remove('hide')}
$('top').textContent='الموجة '+wave+' · الإصابات '+kills;
$('hpf').style.width=Math.max(0,hp)+'%';$('hpn').textContent=Math.max(0,Math.round(hp))+'%';$('hp').classList.toggle('low',hp<40);
$('wn').textContent=rl>0?'جارٍ التعمير…':W[w].n;$('amc').textContent=ammo[w];$('ams').textContent='/'+res[w];$('gc').textContent='💣 '+gn;const gb=$('bg');if(gb)gb.dataset.n=gn}
function loop(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;if(st=='play')update(dt);else if(st=='over'&&eT>0){eT-=dt;$('ecd').textContent='00:'+String(Math.max(0,Math.ceil(eT))).padStart(2,'0');if(eT<=0){$('eor').classList.add('hide');start()}}R.render(S,C);requestAnimationFrame(loop)}
C.position.set(0,1.6,0);requestAnimationFrame(loop);

// ===== وضع مواجهة الفرق =====
let TD=true,CT=0,cA=0,cB=0,wPrev=0,iv=0,rt=0,gn=2,sB=0,dead=0,dT=0,pk=0,dP=0,mt=600,ST={},eT=0,daT;const AL=[],at=[],WIN=30,CW=3;

const WPN=['AK-47','M4A1','Vector SMG','MP5'],ALN=['Falcon','Viper','Shadow','Hunter','Cobra'],ENN=['Raven','Wolf','Phantom','Storm','Blaze','Nomad'];
const NM=['Ghost','Falcon','Viper','Shadow','Hunter','Cobra','Raven','Wolf','Phantom','Storm','Blaze','Nomad','Eagle','Tiger','Dragon','Scorpion'];let nmI=0;
function kill(k,wp,v,t){const f=$('kf'),d=document.createElement('div'),a=document.createElement('b'),s=document.createElement('i'),c=document.createElement('b');a.textContent=k;a.className=t?'r':'bl';s.textContent=' '+wp+' ';c.textContent=v;c.className=t?'bl':'r';d.append(a,s,c);f.appendChild(d);setTimeout(()=>d.remove(),4500);while(f.children.length>3)f.firstChild.remove()}
function xp(t){const e=$('xp');e.textContent=t;e.style.transition='none';e.style.opacity=1;e.style.transform='translate(-50%,0)';void e.offsetWidth;e.style.transition='opacity .9s,transform .9s';e.style.opacity=0;e.style.transform='translate(-50%,-28px)'}
function feed(t){const k=$('kf'),d=document.createElement('div');d.textContent=t;k.appendChild(d);setTimeout(()=>d.remove(),4000);while(k.children.length>3)k.firstChild.remove()}
const foe=(T,dm,s)=>T.al?dmgAl(T.al,dm,s):hurt(dm,s);
function nearT(p){let r=pos,bd=Math.hypot(pos.x-p.x,pos.z-p.z);for(const a of AL){const q=Math.hypot(a.g.position.x-p.x,a.g.position.z-p.z);if(q<bd){bd=q;r={x:a.g.position.x,z:a.g.position.z,al:a}}}return r}
function mkAl(x,z){mk(x,z,pickNm(ALN,AL));const o=E.pop();AL.push(o);o.hp=8;o.cd=1;o.parts.forEach((p,i)=>{if(i==0||i==4||i==5)p.material.color.setHex(0x2f5f8f);if(i==7)p.material.color.setHex(0x1f3b57);if(i==14)p.material.color.setHex(0x3fa0ff)})}
function dmgAl(a,d,s){a.hp-=d;a.fl=.1;a.hf=1;a.parts.forEach(p=>p.material.emissive.setHex(0x992211));if(a.hp<=0&&AL.includes(a)){AL.splice(AL.indexOf(a),1);sB++;stat(a.nm,0).d++;if(s)stat(s.nm,1).k++;kill(s?s.nm:'العدو',s&&s.wp||'رشاش',a.nm,1);if(CT)ctfLose(a);a.dt=0;DD.push(a);at.push(3)}}
function tdmStart(){dead=0;pk=0;dP=0;mt=600;eT=0;ST={};stat('أنت',0);ALN.forEach(n=>stat(n,0));ENN.forEach(n=>stat(n,1));['dth','eor','sbd'].forEach(i=>$(i).classList.add('hide'));sB=0;kills=0;iv=0;rt=0;gn=2;spawnQ=0;pos.x=MP.a[0];pos.z=MP.a[1];yaw=MP.y;for(let i=0;i<5;i++)mkAl(MP.a[0]-4+i*3.5,MP.a[1]-8+(i%2)*5);for(let i=0;i<6;i++){const a=i*1.05;mk(MP.e[0]+Math.cos(a)*MP.r,MP.e[1]+Math.sin(a)*MP.r,pickNm(ENN,E))}rt=2.5;if(CT)ctfInit();feed(CT?'وضع العلم: أول فريق يحقق '+CW+' استيلاء':'بدأت المعركة: أول فريق يصل إلى '+WIN)}
function tdmUpdate(dt){iv-=dt;rt-=dt;mt-=dt;
if(E.length<6&&rt<=0){const a=Math.random()*6.28;mk(Math.max(-MP.b,Math.min(MP.b,MP.e[0]+Math.cos(a)*(MP.r+2))),Math.max(-MP.b,Math.min(MP.b,MP.e[1]+Math.sin(a)*(MP.r+2))),pickNm(ENN,E));rt=2.5}
for(let i=at.length-1;i>=0;i--){at[i]-=dt;if(at[i]<=0){at.splice(i,1);mkAl(MP.a[0]+3+Math.random()*10,MP.a[1]-6+Math.random()*10)}}
for(const a of AL){let b=null,bd=1e9;for(const e of E){const q=Math.hypot(e.g.position.x-a.g.position.x,e.g.position.z-a.g.position.z);if(q<bd){bd=q;b=e}}
let mvg=false;
if(CT){const ap=a.g.position,G=ctfGoal(a,0,b?b.g.position:null,bd),gx=G.x-ap.x,gz=G.z-ap.z,gd=Math.hypot(gx,gz);
if(b&&bd<35)a.g.rotation.y=Math.atan2(b.g.position.x-ap.x,b.g.position.z-ap.z);else if(gd>.1)a.g.rotation.y=Math.atan2(gx,gz);
if(gd>G.s){ap.x+=gx/gd*3*dt;ap.z+=gz/gd*3*dt;push(ap,.5);mvg=true}}
if(b){const dx=b.g.position.x-a.g.position.x,dz=b.g.position.z-a.g.position.z;if(!CT)a.g.rotation.y=Math.atan2(dx,dz);
if(!CT&&bd>14){a.g.position.x+=dx/bd*3*dt;a.g.position.z+=dz/bd*3*dt;push(a.g.position,.5);mvg=true}
a.cd-=dt;if(a.cd<=0&&bd<55){a.cd=.9+Math.random()*1.2;a.rk=1;tracer(a.g.position.clone().setY(1.3),b.g.position.clone().setY(1.3),0x6ab0ff);if(Math.random()<Math.max(.15,.55-bd/120))dmgE(b,1.5,a)}}
anim(a,dt,mvg);
if(a.fl>0){a.fl-=dt;if(a.fl<=0)a.parts.forEach(p=>p.material.emissive.setHex(0))}}
if(hp<=0&&!dead){dead=1;if(CT)ctfMeDied();dT=5;iv=999;dP++;sB++;stat('أنت',0).d=dP;if(lastBy)stat(lastBy.nm,1).k++;kill(lastBy?lastBy.nm:'العدو',lastBy&&lastBy.wp||'رشاش','أنت',1);zoom=0;$('sc').style.display='none';gun.visible=false;$('dkn').textContent=lastBy?lastBy.nm:'العدو';$('dkw').textContent=lastBy&&lastBy.wp||'';$('dth').classList.remove('hide')}
if(dead){dT-=dt;$('dcd').textContent=Math.max(0,Math.ceil(dT));$('drs').classList.toggle('on',dT<=0);if(dT<=-4)respawn()}
if(CT){ctfUpdate(dt);ctfHud()}else{$('tsa').textContent=kills;$('tsb').textContent=sB;$('tba').style.width=Math.min(100,kills/WIN*100)+'%';$('tbb').style.width=Math.min(100,sB/WIN*100)+'%';
$('tw').textContent=(kills>sB?'متقدم':kills<sB?'متأخر':'تعادل')+' · '+fmt(mt)}drawMM();
if(CT?(cA>=CW||cB>=CW||mt<=0):(kills>=WIN||sB>=WIN||mt<=0))endRound()}
const mx=$('mm').getContext('2d');
function drawMM(){mx.clearRect(0,0,120,120);mx.save();mx.translate(60,60);mx.rotate(yaw);mx.scale(.8,.8);mx.translate(-pos.x,-pos.z);
mx.fillStyle='#ffffff66';for(const b of OB)mx.fillRect(b.x-b.hx,b.z-b.hz,b.hx*2,b.hz*2);
mx.fillStyle='#ff4a3a';for(const e of E){mx.beginPath();mx.arc(e.g.position.x,e.g.position.z,3.5,0,6.28);mx.fill()}
mx.fillStyle='#4aa8ff';for(const a of AL){mx.beginPath();mx.arc(a.g.position.x,a.g.position.z,3.5,0,6.28);mx.fill()}
mx.restore();if(CT)ctfMM();mx.fillStyle='#fff';mx.beginPath();mx.moveTo(60,50);mx.lineTo(55,66);mx.lineTo(65,66);mx.closePath();mx.fill()}
btn('bg',()=>{if(st!='play'||gn<=0)return;gn--;rc.setFromCamera({x:0,y:0},C);const h=rc.intersectObjects(OM.concat(...E.map(e=>e.parts)))[0];
const p=h?h.point.clone():C.getWorldDirection(new THREE.Vector3()).multiplyScalar(25).add(C.position).setY(.3);
tracer(C.position.clone().add(new THREE.Vector3(0,-.3,0)),p,0x44aa44);setTimeout(()=>{if(st=='play')boom(p,{splash:6,dmg:5,nm:'قنبلة'})},900)});

// ===== واجهة وسير المباراة على طريقة الفيديو =====
const fmt=v=>{v=Math.max(0,Math.ceil(v));return (v/60|0)+':'+String(v%60).padStart(2,'0')};
function stat(nm,t){return ST[nm]||(ST[nm]={nm,t,k:0,d:0})}
function pickNm(l,a){return l.find(n=>!a.some(o=>o.nm==n))||l[0]}
function tbl(){const P=stat('أنت',0);P.k=pk;P.d=dP;const h=t=>'<div class="tm"><div class="tt '+(t?'r':'bl')+'">'+(CT?(t?cB:cA):(t?sB:kills))+'</div><table><tr><th>لاعب</th><th>XP</th><th>قتل</th><th>موت</th></tr>'+Object.values(ST).filter(o=>o.t==t).sort((a,b)=>b.k-a.k).map(o=>'<tr'+(o.nm=='أنت'?' class="me"':'')+'><td>'+o.nm+'</td><td>'+(o.nm=='أنت'?pXp:o.k*10)+'</td><td>'+o.k+'</td><td>'+o.d+'</td></tr>').join('')+'</table></div>';return h(0)+h(1)}
function showSb(on){if(on&&(st!='play'||!TD))return;if(on){$('sbt').textContent='الوقت المتبقي '+fmt(mt);$('sbb').innerHTML=tbl()}$('sbd').classList.toggle('hide',!on)}
function respawn(){dead=0;hp=100;jmpY=jmpV=0;setCrh(0);iv=2.5;ammo=W.map(x=>x.mag);res=W.map(x=>x.mag*5);gn=2;rl=0;pos.x=MP.a[0]+Math.random()*8;pos.z=MP.a[1]-4+Math.random()*8;yaw=MP.y;pitch=0;setW(w);$('dth').classList.add('hide');banner('عدت إلى المعركة')}
function endRound(){st='over';zoom=0;$('sc').style.display='none';MK.forEach(d=>d.style.display='none');if(CT)ctfEnd();$('sbd').classList.add('hide');const A=CT?cA:kills,B=CT?cB:sB,win=A>B?1:A<B?-1:0,e=$('eth');e.textContent=win>0?'فزت':win<0?'أخسر':'تعادل';e.className=win>0?'w':win<0?'l':'';$('etb').innerHTML=tbl();$('ecd').textContent='00:15';eT=15;$('eor').classList.remove('hide')}
function dArc(s){if(!s||!s.g)return;const rel=Math.atan2(s.g.position.x-pos.x,s.g.position.z-pos.z)-Math.atan2(-Math.sin(yaw),-Math.cos(yaw)),a=$('da');a.style.transform='rotate('+(-rel)+'rad)';a.style.opacity=1;clearTimeout(daT);daT=setTimeout(()=>a.style.opacity=0,700)}
const MK=[];for(let i=0;i<6;i++){const d=document.createElement('div');d.className='mk';document.body.appendChild(d);MK.push(d)}
const _v=new THREE.Vector3();
function marks(){C.updateMatrixWorld();AL.forEach((a,i)=>{const d=MK[i];if(!d)return;_v.set(a.g.position.x,2.5,a.g.position.z).project(C);const on=TD&&!dead&&!zoom&&_v.z<1&&Math.abs(_v.x)<1&&Math.abs(_v.y)<1;d.style.display=on?'block':'none';if(on){d.style.left=(_v.x*.5+.5)*innerWidth+'px';d.style.top=(-_v.y*.5+.5)*innerHeight+'px'}});for(let i=AL.length;i<MK.length;i++)MK[i].style.display='none';ctfMarks()}
$('drs').onclick=()=>{if(dead&&dT<=0)respawn()};
$('eml').onclick=()=>{eT=0;$('eor').classList.add('hide');$('main-menu').classList.remove('hidden')};
btn('bt',()=>showSb(1),()=>showSb(0));
addEventListener('keydown',e=>{if(e.key=='Tab'){e.preventDefault();showSb(1)}if(e.key=='Enter'&&dead&&dT<=0)respawn()});
addEventListener('keyup',e=>{if(e.key=='Tab')showSb(0)});

// ===== وضع العلم (Capture the Flag) =====
// فريقك (أزرق) علمه في قاعدتك MP.a — العدو (أحمر) علمه في MP.e. أول فريق يحقق CW استيلاءات يفوز.
const CF=[0,1].map(t=>{const col=t?0xd8372a:0x2f7fd8,g=new THREE.Group();
const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,3.4,8),mat(0x9aa0a6));pole.position.y=1.7;g.add(pole);
const cl=new THREE.Mesh(new THREE.BoxGeometry(1.3,.8,.05),new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide,emissive:col,emissiveIntensity:.25}));cl.position.set(.7,3,0);g.add(cl);
const bm=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,40,6),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.32,fog:false,depthWrite:false}));bm.position.y=20;g.add(bm);
const b=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,.08,24),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.35,depthWrite:false}));S.add(b);S.add(g);
g.visible=b.visible=false;
return{t,g,b,cl,c:null,atHome:true,home:{x:0,z:0},pos:{x:0,z:0},rt:0}});
const FM=[0,1].map(i=>{const d=document.createElement('div');d.className='fmk '+(i?'b':'a');document.body.appendChild(d);return d});
const cpos=c=>c==='me'?pos:c.g.position;
function ctfPlace(f){S.add(f.g);f.g.position.set(f.pos.x,0,f.pos.z);f.g.rotation.set(0,0,0);f.g.scale.setScalar(1);f.g.visible=true}
function ctfClear(){CF.forEach(f=>{f.c=null;f.g.visible=f.b.visible=!!CT});$('ws').classList.remove('lock');$('fc').style.display='none';$('bh').classList.remove('on')}
function ctfInit(){cA=cB=0;const P=[MP.a,MP.e];CF.forEach((f,i)=>{f.home={x:P[i][0],z:P[i][1]};f.c=null;f.atHome=true;f.pos={x:f.home.x,z:f.home.z};ctfPlace(f);f.b.position.set(f.home.x,.05,f.home.z)})}
function ctfEnd(){FM.forEach(d=>d.style.display='none');$('bh').classList.remove('on')}
const fname=f=>f.t?'علم العدو':'علمنا';
function ctfDrop(f,p){f.c=null;f.atHome=false;f.pos={x:p.x,z:p.z};f.rt=15;ctfPlace(f);feed(fname(f)+' وقع')}
function ctfReturn(f,q){f.c=null;f.atHome=true;f.pos={x:f.home.x,z:f.home.z};ctfPlace(f);if(!q)feed(fname(f)+' رجع القاعدة')}
function ctfLose(o){CF.forEach(f=>{if(f.c===o)ctfDrop(f,o.g.position)})}
function ctfMeDied(){const f=CF[1];if(f.c!=='me')return;ctfDrop(f,pos);w=wPrev;$('ws').classList.remove('lock');$('fc').style.display='none'}
function ctfPick(f,m){f.c=m;f.atHome=false;
if(m==='me'){wPrev=w;f.g.visible=false;setW(2);$('ws').classList.add('lock');$('fc').style.display='block';banner('معاك علم العدو!');feed('أنت أخذت علم العدو')}
else{m.g.add(f.g);f.g.position.set(0,.3,-.45);f.g.rotation.set(0,0,0);f.g.scale.setScalar(.55);f.g.visible=true;feed(m.nm+' أخذ '+fname(f))}}
function ctfCap(t,m){const g=CF[1-t],me=m==='me';if(t)cB++;else cA++;ctfReturn(g,1);
if(me){$('ws').classList.remove('lock');$('fc').style.display='none';setW(wPrev);pXp+=100;xp('+100 علم')}
banner(t?'العدو سجّل نقطة':'نقطة لفريقك! 🚩');feed((me?'أنت':m.nm)+' استولى على العلم')}
function ctfGoal(b,t,T,d){const my=CF[t],ot=CF[1-t],h=my.home;
if(ot.c===b)return{x:h.x,z:h.z,s:1.2};
if(b.role=='a'){if(!ot.c)return{x:ot.pos.x,z:ot.pos.z,s:1};const c=cpos(ot.c);return{x:c.x,z:c.z,s:5}}
if(my.c){const c=cpos(my.c);return{x:c.x,z:c.z,s:6}}
if(!my.atHome)return{x:my.pos.x,z:my.pos.z,s:1};
if(T&&d<26)return{x:T.x,z:T.z,s:12};
const k=b.pi||(b.pi=Math.random()*6.28);return{x:h.x+Math.cos(k)*7,z:h.z+Math.sin(k)*7,s:1.5}}
let hintT=0;
function ctfUpdate(dt){const tt=performance.now()*.004;hintT-=dt;
for(const f of CF){if(f.c==='me'){f.pos.x=pos.x;f.pos.z=pos.z}else if(f.c){f.pos.x=f.c.g.position.x;f.pos.z=f.c.g.position.z}else if(!f.atHome){f.rt-=dt;if(f.rt<=0)ctfReturn(f)}f.cl.rotation.y=Math.sin(tt+f.t*2)*.3}
[[AL,2],[E,3]].forEach(([L,n])=>{let a=L.filter(b=>b.role=='a').length;L.forEach(b=>{if(!b.role){b.role=a<n?'a':'d';if(b.role=='a')a++}})});
for(const [L,t] of [[dead?AL:AL.concat(['me']),0],[E,1]]){const my=CF[t],ot=CF[1-t];
for(const m of L){const p=cpos(m);
if(my.atHome===false&&!my.c&&Math.hypot(p.x-my.pos.x,p.z-my.pos.z)<2.2)ctfReturn(my);
if(!ot.c&&m!=='me'&&Math.hypot(p.x-ot.pos.x,p.z-ot.pos.z)<2.2)ctfPick(ot,m);
if(ot.c===m&&Math.hypot(p.x-my.home.x,p.z-my.home.z)<2.6){if(my.atHome){ctfCap(t,m);break}else if(m==='me'&&hintT<=0){hintT=3;banner('علمك مش في مكانه! رجّعه الأول')}}}}
const g=CF[1];$('bh').classList.toggle('on',!dead&&!g.c&&Math.hypot(pos.x-g.pos.x,pos.z-g.pos.z)<3.4)}
function ctfHud(){$('tsa').textContent=cA;$('tsb').textContent=cB;$('tba').style.width=Math.min(100,cA/CW*100)+'%';$('tbb').style.width=Math.min(100,cB/CW*100)+'%';
const fs=f=>f.c?'محمول':f.atHome?'بالقاعدة':'واقع';$('tw').textContent='🚩 علمنا: '+fs(CF[0])+' · علمهم: '+fs(CF[1])+' · '+fmt(mt)}
function ctfMM(){const c=Math.cos(yaw),s=Math.sin(yaw);CF.forEach((f,i)=>{const dx=f.pos.x-pos.x,dz=f.pos.z-pos.z;let sx=.8*(dx*c-dz*s),sy=.8*(dx*s+dz*c);const l=Math.hypot(sx,sy);if(l>50){sx*=50/l;sy*=50/l}
mx.fillStyle=i?'#ff4a3a':'#4aa8ff';mx.fillRect(60+sx-5,60+sy-5,10,10);mx.strokeStyle='#fff';mx.lineWidth=1.5;mx.strokeRect(60+sx-5,60+sy-5,10,10)})}
function ctfMarks(){FM.forEach((d,i)=>{const f=CF[i];if(!CT||st!='play'||dead||zoom||f.c==='me'){d.style.display='none';return}
_v.set(f.pos.x,4.2,f.pos.z).project(C);const on=_v.z<1&&Math.abs(_v.x)<1&&Math.abs(_v.y)<1;d.style.display=on?'block':'none';
if(on){d.style.left=(_v.x*.5+.5)*innerWidth+'px';d.style.top=(-_v.y*.5+.5)*innerHeight+'px';d.textContent='🚩 '+Math.round(Math.hypot(pos.x-f.pos.x,pos.z-f.pos.z))+'م'}})}
btn('bh',()=>{if(!CT||st!='play'||dead)return;const g=CF[1];if(!g.c&&Math.hypot(pos.x-g.pos.x,pos.z-g.pos.z)<3.6)ctfPick(g,'me')});
