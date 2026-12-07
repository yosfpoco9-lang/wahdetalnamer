const $=i=>document.getElementById(i);
const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));document.body.appendChild(R.domElement);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.1;
const S=new THREE.Scene();{const c=document.createElement('canvas');c.width=2;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#5d9fd6');g.addColorStop(.6,'#bcd8ea');g.addColorStop(1,'#f0e6d0');x.fillStyle=g;x.fillRect(0,0,2,256);S.background=new THREE.CanvasTexture(c)}S.fog=new THREE.Fog(0xe6e0d2,35,130);
const sky=new THREE.Mesh(new THREE.SphereGeometry(270,24,14),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,depthWrite:false}));S.add(sky);
{const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#3a78bd');g.addColorStop(.28,'#86b3da');g.addColorStop(.46,'#e6e0d2');g.addColorStop(1,'#e6e0d2');x.fillStyle=g;x.fillRect(0,0,1024,512);
let a=7;const r=()=>(a=a*16807%2147483647)/2147483647;
for(let i=0;i<26;i++){const cx=r()*1024,cy=60+r()*170,w=60+r()*110,h=w*.3,lit=cy>150?'255,236,205':'255,255,255';for(let k=0;k<7;k++){const px=cx+(r()-.5)*w,py=cy+(r()-.5)*h,rr=w*(.22+r()*.3);[-1024,0,1024].forEach(o=>{let q=x.createRadialGradient(px+o,py+rr*.25,0,px+o,py+rr*.25,rr);q.addColorStop(0,'rgba(110,118,130,.16)');q.addColorStop(1,'rgba(110,118,130,0)');x.fillStyle=q;x.fillRect(px+o-rr,py+rr*.25-rr,rr*2,rr*2);q=x.createRadialGradient(px+o,py,0,px+o,py,rr);q.addColorStop(0,'rgba('+lit+',.5)');q.addColorStop(1,'rgba('+lit+',0)');x.fillStyle=q;x.fillRect(px+o-rr,py-rr,rr*2,rr*2)})}}
sky.material.map=new THREE.CanvasTexture(c)}
const C=new THREE.PerspectiveCamera(75,1,.1,300);C.rotation.order='YXZ';S.add(C);
const hemi=new THREE.HemisphereLight(0xdfeaf7,0xb9a98a,.95);S.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1d0,.8);sun.position.set(30,50,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=sc.bottom=-40;sc.right=sc.top=40;sc.near=1;sc.far=140;S.add(sun,sun.target);sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;
const rim=new THREE.DirectionalLight(0x9fc4ff,.28);rim.position.set(-30,20,-25);S.add(rim);
// غبار عالق في الجو + توهج الشمس + اهتزاز عند الإصابة
let shk=0;const DSN=140,dsA=new Float32Array(DSN*3);for(let i=0;i<DSN;i++){dsA[i*3]=(Math.random()-.5)*28;dsA[i*3+1]=.3+Math.random()*8.7;dsA[i*3+2]=(Math.random()-.5)*28}
const dsG=new THREE.BufferGeometry();dsG.setAttribute('position',new THREE.BufferAttribute(dsA,3));
const dust=new THREE.Points(dsG,new THREE.PointsMaterial({color:0xfff0d8,size:.07,transparent:true,opacity:.35,depthWrite:false}));dust.frustumCulled=false;S.add(dust);
const glT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,248,220,1)');q.addColorStop(.18,'rgba(255,230,170,.55)');q.addColorStop(1,'rgba(255,220,150,0)');x.fillStyle=q;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:glT,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false,opacity:.9}));flare.scale.set(70,70,1);S.add(flare);
const SUNV=new THREE.Vector3(30,50,20),sunDir=SUNV.clone().normalize();

let STATIC=true;
const GRN=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,256,256);
for(let i=0;i<2600;i++){const v=Math.random()*255|0;x.fillStyle='rgba('+v+','+v+','+v+','+(.06+Math.random()*.14)+')';x.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*3,1+Math.random()*3)}
for(let i=0;i<70;i++){const r=14+Math.random()*34,px=Math.random()*256,py=Math.random()*256,v=Math.random()<.5?30:225;for(const ox of[-256,0,256])for(const oy of[-256,0,256]){const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,r);g.addColorStop(0,'rgba('+v+','+v+','+v+',.16)');g.addColorStop(1,'rgba('+v+','+v+','+v+',0)');x.fillStyle=g;x.fillRect(px+ox-r,py+oy-r,r*2,r*2)}}
const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t})();
// تفاصيل على الخامات بإحداثيات العالم: حُبيبات + تراب عند الأرض + خطوط مطر على الحيطان + غبار على الأسطح
const GRF=sh=>{sh.uniforms.tGrain={value:GRN};
sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;vWN=mat3(modelMatrix)*normal;');
sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform sampler2D tGrain;').replace('#include <color_fragment>','#include <color_fragment>\n{vec3 gn=normalize(vWN);float tp=smoothstep(.6,.95,gn.y);vec2 uh=abs(gn.x)>abs(gn.z)?vWP.zy:vWP.xy;vec2 gu=mix(uh,vWP.xz,tp);float g1=texture2D(tGrain,gu*.22).r;float g2=texture2D(tGrain,gu*1.7).r;float gg=g1*.55+g2*.45;diffuseColor.rgb*=.78+.44*gg;diffuseColor.rgb*=1.-(1.-smoothstep(0.,2.4,vWP.y))*(.08+.2*g1);diffuseColor.rgb*=1.-(1.-tp)*.16*texture2D(tGrain,vec2(uh.x*.5,vWP.y*.045)).r;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.12+vec3(.02,.018,.01),tp*.5);}')};
const patchS=m=>{if(STATIC)m.onBeforeCompile=GRF;return m};
const mat=c=>patchS(new THREE.MeshLambertMaterial({color:c}));
function concC(sz,base,line){const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,sz,sz);
for(let i=0;i<5000;i++){x.fillStyle='rgba('+(i%2?'255,255,255':'0,0,0')+','+Math.random()*.06+')';x.fillRect(Math.random()*sz,Math.random()*sz,1+Math.random()*4,1+Math.random()*4)}
for(let i=0;i<8;i++){const px=Math.random()*sz,py=Math.random()*sz,r=20+Math.random()*60,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(30,28,25,.24)');g.addColorStop(1,'rgba(30,28,25,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
x.strokeStyle='rgba(60,58,54,.55)';x.lineWidth=3;x.strokeRect(0,0,sz,sz);x.lineWidth=1.5;x.beginPath();x.moveTo(sz/2,0);x.lineTo(sz/2,sz);x.moveTo(0,sz/2);x.lineTo(sz,sz/2);x.stroke();
if(line){x.strokeStyle='#e8c33a';x.setLineDash([40,30]);x.lineWidth=6;x.beginPath();x.moveTo(sz/2+sz/4,0);x.lineTo(sz/2+sz/4,sz);x.stroke()}return c}
const gc=concC(512,'#b3b0a8',1);
const gt=new THREE.CanvasTexture(gc);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(24,24);gt.anisotropy=4;
const gr=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshPhongMaterial({map:gt,bumpMap:gt,bumpScale:.7,specular:0x1c1c1c,shininess:16}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;S.add(gr);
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
const CTX={};function ctn(c){return CTX[c]||(CTX[c]=patchS(new THREE.MeshLambertMaterial({map:cvt(64,64,x=>{x.fillStyle='#'+c.toString(16).padStart(6,'0');x.fillRect(0,0,64,64);x.fillStyle='rgba(0,0,0,.22)';for(let i=0;i<64;i+=8)x.fillRect(i,0,2,64);x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=4;x.strokeRect(0,0,64,64)})})))}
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
const lamp=(x,z)=>{const g=new THREE.Group(),m=mat(0x5a5f63);prt(g,new THREE.CylinderGeometry(.18,.26,16,8),m,0,8,0);prt(g,new THREE.BoxGeometry(3.4,.3,.6),m,0,16,0);[-1.4,1.4].forEach(o=>prt(g,new THREE.BoxGeometry(.6,.2,.5),new THREE.MeshBasicMaterial({color:0xfff4d0}),o,15.8,0));{const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:glT,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,color:0xfff0c0,opacity:.7}));gs.scale.set(7,7,1);gs.position.set(0,15.6,0);g.add(gs)}fin(g,x,z);OB.push({x,z,hx:.6,hz:.6})};
[[-45,30],[-20,5],[25,-12],[62,-22],[-62,-20],[70,25],[8,60],[-30,70]].forEach(c=>lamp(c[0],c[1]));
const wheels=(g,xs,zz,r)=>{xs.forEach(x=>[-zz,zz].forEach(z=>prt(g,new THREE.CylinderGeometry(r,r,.5,12),mat(0x151515),x,r,z,Math.PI/2)))};
{const g=new THREE.Group(),y=mat(0xd9b21c);prt(g,new THREE.BoxGeometry(7,2.2,2.6),y,0,1.7,0);prt(g,new THREE.BoxGeometry(2,2.4,2.6),y,4,1.9,0);prt(g,new THREE.BoxGeometry(.1,1,2.3),new THREE.MeshBasicMaterial({color:0x27384a}),5.05,2.4,0);prt(g,new THREE.BoxGeometry(7.02,.3,2.62),mat(0xb8281c),0,1.3,0);prt(g,new THREE.CylinderGeometry(.4,.4,3.2,10),mat(0x8a8f94),-.5,3.2,0,0,Math.PI/2);wheels(g,[-2.4,2.4,4],1.3,.6);fin(g,28,-6);OB.push({x:28,z:-6,hx:4.3,hz:1.6})}
{const g=new THREE.Group();prt(g,new THREE.BoxGeometry(4.4,.9,1.9),mat(0xf0f0ee),0,.8,0);prt(g,new THREE.BoxGeometry(4.42,.25,1.92),mat(0x2f8a4a),0,.75,0);prt(g,new THREE.BoxGeometry(2.2,.7,1.7),new THREE.MeshLambertMaterial({color:0x27384a}),-.2,1.55,0);prt(g,new THREE.BoxGeometry(1.4,.12,1.5),mat(0xf0f0ee),-.2,1.95,0);wheels(g,[-1.4,1.4],.9,.38);fin(g,22,34);OB.push({x:22,z:34,hx:2.5,hz:1.2})}
const airKids=S.children.slice(AI0),airOB=OB.splice(0),airOM=OM.splice(0);
// ===== خريطة حظيرة الطائرات (مغلقة) =====
const hgG=new THREE.Group();S.add(hgG);TG=hgG;
{const wt2=cvt(64,128,x=>{x.fillStyle='#656b6e';x.fillRect(0,0,64,128);for(let i=0;i<64;i+=8){x.fillStyle=i%16?'rgba(0,0,0,.2)':'rgba(255,255,255,.09)';x.fillRect(i,0,4,128)}x.fillStyle='#e8c33a';x.fillRect(0,104,64,5);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,109,64,3)});wt2.wrapS=wt2.wrapT=THREE.RepeatWrapping;wt2.repeat.set(20,1);const hm=new THREE.MeshLambertMaterial({map:wt2}),H=16;blk(82,H,1,0,-40,hm);blk(82,H,1,0,40,hm);blk(1,H,82,-40,0,hm);blk(1,H,82,40,0,hm);blk(82,.8,82,0,0,mat(0x4a4f52),{y:H,nc:1});
const ft=new THREE.CanvasTexture(concC(512,'#767b7a',0));ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(10,10);ft.anisotropy=4;const f=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshPhongMaterial({map:ft,bumpMap:ft,bumpScale:.7,specular:0x1c1c1c,shininess:16}));[-22,22].forEach(x=>{const l=new THREE.PointLight(0xfff0d0,.7,45);l.position.set(x,13,0);hgG.add(l)});f.rotation.x=-Math.PI/2;f.position.y=.03;f.receiveShadow=true;hgG.add(f);
for(let i=-3;i<=3;i++)blk(82,.6,.8,0,i*12,mat(0x2c3033),{y:H-.7,nc:1});
for(let i=-2;i<=2;i++){const l=new THREE.Mesh(new THREE.BoxGeometry(70,.1,.9),new THREE.MeshBasicMaterial({color:0xfff2cf}));l.position.set(0,H-.9,i*12+3);hgG.add(l)}
blk(.5,.04,76,-10,0,stripeM,{nc:1});blk(.5,.04,76,10,0,stripeM,{nc:1});
const jt=(px,pz)=>{const g=new THREE.Group(),m=mat(0x6e7378);prt(g,new THREE.CylinderGeometry(.9,.9,12,12),m,0,1.6,0,0,Math.PI/2);prt(g,new THREE.ConeGeometry(.9,3,12),m,7.5,1.6,0,0,-Math.PI/2);prt(g,new THREE.BoxGeometry(4,.2,11),mat(0x5d6368),-.5,1.5,0);prt(g,new THREE.BoxGeometry(2,2.2,.2),m,-5,3,.7);prt(g,new THREE.BoxGeometry(2,2.2,.2),m,-5,3,-.7);prt(g,new THREE.SphereGeometry(.6,10,8),mat(0x23384a),2.5,2.4,0);fin(g,px,pz);OB.push({x:px,z:pz,hx:7.2,hz:1.3},{x:px-.5,z:pz,hx:2.6,hz:5.8})};
jt(0,0);jt(-2,-24);
[[-26,-8,0],[-26,6,0],[26,8,0],[26,-6,0],[-12,18,1],[12,-18,1],[-30,-28,1],[30,28,1],[0,30,0],[0,-32,0],[-14,-12,1],[14,12,1]].forEach((c,i)=>{const w=c[2]?2.4:6,d=c[2]?6:2.4;blk(w,2.6,d,c[0],c[1],ctn(pal[i%5]));if(i%3==0)blk(w,2.6,d,c[0],c[1],ctn(pal[(i+2)%5]),{y:2.6,nc:1})});
[[-6,12],[8,-10],[-18,2],[18,-4],[-4,-14],[6,16]].forEach(c=>blk(1.4,1.4,1.4,c[0],c[1],mat(0x8a6a3a)))}
TG=null;const hgOB=OB.splice(0),hgOM=OM.splice(0);
// ===== خريطة الميناء (حاويات + ونشات + سفينة) =====
const pdG=new THREE.Group();S.add(pdG);TG=pdG;
const pdBg=cvt(2,256,x=>{const q=x.createLinearGradient(0,0,0,256);q.addColorStop(0,'#35527f');q.addColorStop(.55,'#e39a5c');q.addColorStop(1,'#f2cf9a');x.fillStyle=q;x.fillRect(0,0,2,256)});
{const wt=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshPhongMaterial({color:0x2d6b88,shininess:90,specular:0x88aabb}));wt.rotation.x=-Math.PI/2;wt.position.y=-.5;pdG.add(wt);
const gt2=new THREE.CanvasTexture(concC(512,'#6d706c',0));gt2.wrapS=gt2.wrapT=THREE.RepeatWrapping;gt2.repeat.set(12,12);gt2.anisotropy=4;
const pg=new THREE.Mesh(new THREE.PlaneGeometry(140,140),new THREE.MeshPhongMaterial({map:gt2,bumpMap:gt2,bumpScale:.7,specular:0x1c1c1c,shininess:16}));pg.rotation.x=-Math.PI/2;pg.receiveShadow=true;pdG.add(pg);
blk(140,.5,2,0,69,mat(0xb8b5ab),{nc:1});
// سفينة على الرصيف
blk(96,12,18,-5,80,mat(0x7a2a24),{y:-2,nc:1});blk(96,1,18.4,-5,80,mat(0x2a2d30),{y:9.6,nc:1});
blk(14,12,12,-34,80,mat(0xe8e8e4),{y:10,nc:1});blk(4,6,4,-34,80,mat(0xb23a2a),{y:22,nc:1});
for(let i=0;i<7;i++)blk(6,2.6,2.4,-4+i*6.4-12,80+(i%2?3:-3),ctn(pal[i%5]),{y:10,nc:1});
// حاويات السور (ثلاث جهات) والمياه من ناحية السفينة
for(let i=-10;i<=10;i++){const x=i*6.4;blk(6,2.6,2.4,x,-64,ctn(pal[(i+10)%5]),{nc:1});if(i%3==0)blk(6,2.6,2.4,x,-64,ctn(pal[(i+12)%5]),{y:2.6,nc:1})}
for(const sx of[-1,1])for(let i=-9;i<=9;i++){const z=i*6.4;blk(2.4,2.6,6,sx*64,z,ctn(pal[(i+11)%5]),{nc:1});if(i%2==0)blk(2.4,2.6,6,sx*64,z,ctn(pal[(i+13)%5]),{y:2.6,nc:1})}
// ونشات الحاويات (جسر)
const crane=(x,z)=>{const m=mat(0xd8a21c);blk(1.4,18,1.4,x-9,z,m);blk(1.4,18,1.4,x+9,z,m);blk(22,1.8,2.6,x,z,mat(0xb97d14),{y:18,nc:1});blk(1,.8,12,x,z,mat(0x3b3f43),{y:19.8,nc:1})};
crane(0,28);crane(0,-28);
// مستودع + خزانات
blk(40,9,14,10,-52,mat(0x8a8f8a));blk(40,.3,1.2,10,-44.4,stripeM,{nc:1});
const tank=(x,z,r)=>{const t=new THREE.Mesh(new THREE.CylinderGeometry(r,r,9,18),mat(0xcfd3d1));t.position.set(x,4.5,z);t.castShadow=t.receiveShadow=true;pdG.add(t);OM.push(t);OB.push({x,z,hx:r+.4,hz:r+.4})};
tank(-49,-40,4.5);tank(-49,-29,4.5);
// حاويات موزعة بشبكة (عشوائي ثابت)
const pdOk=(x,z)=>Math.hypot(x+46,z-46)>15&&Math.hypot(x-46,z+46)>15&&!(z<-42&&x>-12&&x<32)&&Math.hypot(x+49,z+35)>12&&!(Math.abs(Math.abs(x)-9)<2.5&&Math.abs(Math.abs(z)-28)<2.5);
let pn=0;for(let gx=-3;gx<=3;gx++)for(let gz=-3;gz<=3;gz++){const x=gx*16+(rnd()-.5)*4,z=gz*16+(rnd()-.5)*4;if(!pdOk(x,z)||rnd()<.3||(gx==0&&gz==0))continue;pn++;
const r=rnd()<.5,w=r?2.4:6,d=r?6:2.4;blk(w,2.6,d,x,z,ctn(pal[pn%5]));if(rnd()<.45)blk(w,2.6,d,x,z,ctn(pal[(pn+2)%5]),{y:2.6,nc:1});
if(rnd()<.5){const ox=r?2.8:0,oz=r?0:2.8;blk(w,2.6,d,x+ox,z+oz,ctn(pal[(pn+1)%5]))}}
// كتلة حماية وسط الخريطة
blk(2,1.4,8,0,0,mat(0x8a8f8a));blk(8,1.4,2,8,-6,mat(0x8a8f8a));blk(8,1.4,2,-8,6,mat(0x8a8f8a));
[[-26,10],[26,-10],[-10,-22],[10,22]].forEach(c=>lamp(c[0],c[1]));
[[-20,40],[-16,42],[-12,40],[40,-20],[44,-24]].forEach(c=>cone(c[0],c[1]));
}
TG=null;const pdOB=OB.splice(0),pdOM=OM.splice(0);
// ===== خريطة الصحراء: أكبر خريطة (مساحتها 5 أضعاف المطار) =====
const dnG=new THREE.Group();S.add(dnG);TG=dnG;const dsPalms=[];
const dsBg=cvt(2,256,x=>{const q=x.createLinearGradient(0,0,0,256);q.addColorStop(0,'#4f8fd0');q.addColorStop(.5,'#c9dde8');q.addColorStop(1,'#ead8ae');x.fillStyle=q;x.fillRect(0,0,2,256)});
{const sandT=cvt(512,512,x=>{x.fillStyle='#cdac72';x.fillRect(0,0,512,512);
for(let i=0;i<46;i++){const r=30+Math.random()*70,px=r+Math.random()*(512-2*r),py=r+Math.random()*(512-2*r),g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,i%2?'rgba(236,206,152,.38)':'rgba(150,114,68,.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
for(let i=0;i<7000;i++){x.fillStyle='rgba('+(i%2?'255,240,200':'90,65,35')+','+Math.random()*.12+')';x.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,1+Math.random()*2)}});
sandT.wrapS=sandT.wrapT=THREE.RepeatWrapping;sandT.repeat.set(36,36);
const sg=new THREE.Mesh(new THREE.PlaneGeometry(720,720),new THREE.MeshLambertMaterial({map:sandT}));sg.rotation.x=-Math.PI/2;sg.receiveShadow=true;dnG.add(sg);
const adT={},ad=c=>adT[c]||(adT[c]=patchS(new THREE.MeshLambertMaterial({map:cvt(64,64,x=>{x.fillStyle='#'+c.toString(16).padStart(6,'0');x.fillRect(0,0,64,64);for(let i=0;i<120;i++){x.fillStyle='rgba(0,0,0,'+Math.random()*.08+')';x.fillRect(Math.random()*64,Math.random()*64,4,3)}x.fillStyle='rgba(0,0,0,.12)';for(let r=0;r<64;r+=16)x.fillRect(0,r,64,2)})})));
const ZN=[[0,0,1],[-110,110,26],[110,-110,26],[60,60,9],[-60,-60,9],[70,-70,12],[-70,70,12],[-30,-135,12],[40,135,12],[-135,-40,12],[135,40,12]];
// مبنى طوب لبن بباب (door: 0 شمال 1 شرق 2 جنوب 3 غرب)
const bld=(x,z,w,d,h,door,col,roof)=>{const m=ad(col),T=1,G=4;ZN.push([x,z,Math.max(w,d)/2+5]);
const seg=(cx,cz,len,hz,gap)=>{if(!gap){hz?blk(len,h,T,cx,cz,m):blk(T,h,len,cx,cz,m);return}const s=(len-G)/2,o=(len+G)/4;
if(hz){blk(s,h,T,cx-o,cz,m);blk(s,h,T,cx+o,cz,m);blk(G,h-3,T,cx,cz,m,{y:3,nc:1})}else{blk(T,h,s,cx,cz-o,m);blk(T,h,s,cx,cz+o,m);blk(T,h-3,G,cx,cz,m,{y:3,nc:1})}};
seg(x,z-d/2,w,1,door==0);seg(x,z+d/2,w,1,door==2);seg(x-w/2,z,d,0,door==3);seg(x+w/2,z,d,0,door==1);
if(roof)blk(w+1,.6,d+1,x,z,mat(0x8a7452),{y:h,nc:1})};
const ok=(x,z,r)=>ZN.every(q=>Math.hypot(x-q[0],z-q[1])>q[2]+r);
// المدينة في النص
bld(-16,-12,14,10,6,2,0xb89a6a,1);bld(18,-14,12,12,7,3,0xa98a5c,1);bld(-20,16,10,14,5,1,0xc2a674,0);bld(16,20,16,10,6,0,0xb09064,1);
// قاعدتك (شمال غرب) وقاعدة العدو (جنوب شرق)
bld(-128,126,12,10,5,1,0xb89a6a,1);bld(-96,128,10,12,5,2,0xa98a5c,0);bld(128,-126,12,10,5,3,0xb89a6a,1);bld(96,-128,10,12,5,0,0xa98a5c,0);
// قريتين على الأطراف + مبنيين على المحاور
bld(110,100,12,10,5,3,0xc2a674,1);bld(128,118,10,10,5,0,0xb09064,0);bld(-110,-100,12,10,5,1,0xc2a674,1);bld(-128,-118,10,10,5,2,0xb09064,0);
bld(0,-130,16,10,6,2,0xb89a6a,1);bld(0,130,16,10,6,0,0xb89a6a,1);bld(-130,0,10,16,6,1,0xa98a5c,1);bld(130,0,10,16,6,3,0xa98a5c,1);
// سور الحدود
blk(388,3,2,0,-193,ad(0xb59a68),{nc:1});blk(388,3,2,0,193,ad(0xb59a68),{nc:1});blk(2,3,388,-193,0,ad(0xb59a68),{nc:1});blk(2,3,388,193,0,ad(0xb59a68),{nc:1});
// سواتر رمل حوالين القاعدتين
for(const b of[[-110,110],[110,-110]])for(let i=0;i<7;i++){const a=i*.9+(b[0]<0?.2:3.34),rr=19;blk(6,1.3,1.4,b[0]+Math.cos(a)*rr,b[1]+Math.sin(a)*rr,ad(0xb09a6c));}
// صخور
const rock=(x,z,r)=>{const m=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),mat([0x8a7a62,0x7d6f58,0x9a8a70][(rnd()*3)|0]));m.scale.y=.7;m.rotation.y=rnd()*6;m.position.set(x,r*.55,z);m.castShadow=m.receiveShadow=true;dnG.add(m);OM.push(m);OB.push({x,z,hx:r*.8+.3,hz:r*.8+.3})};
for(let i=0,n=0;n<44&&i<600;i++){const x=(rnd()-.5)*350,z=(rnd()-.5)*350;if(!ok(x,z,4))continue;n++;rock(x,z,1.2+rnd()*2.6)}
// صناديق وحاويات متفرقة
for(let i=0,n=0;n<34&&i<600;i++){const x=(rnd()-.5)*350,z=(rnd()-.5)*350;if(!ok(x,z,3))continue;n++;const r=rnd()<.5,w=r?2.4:5,d=r?5:2.4;blk(w,2.4,d,x,z,ctn(pal[n%5]));if(rnd()<.3)blk(w,2.4,d,x,z,ctn(pal[(n+2)%5]),{y:2.4,nc:1})}
// عربيات محروقة
for(let i=0,n=0;n<9&&i<600;i++){const x=(rnd()-.5)*340,z=(rnd()-.5)*340;if(!ok(x,z,4))continue;n++;const r=rnd()<.5;blk(r?2.3:5,1.2,r?5:2.3,x,z,mat(0x3a3a38));blk(r?2.1:2,1,r?2:2.1,x+(r?0:-.9),z+(r?-.9:0),mat(0x2e2e2c),{y:1.2,nc:1})}
// أبراج مياه / حفارات
for(const c of[[60,60],[-60,-60]]){for(const sx of[-1,1])for(const sz of[-1,1])blk(.7,14,.7,c[0]+sx*2.4,c[1]+sz*2.4,mat(0x6b6f72));blk(7.5,.6,7.5,c[0],c[1],mat(0x55595c),{y:14,nc:1});const tk=new THREE.Mesh(new THREE.CylinderGeometry(3,3,5,14),mat(0xc9ccc9));tk.position.set(c[0],17.1,c[1]);tk.castShadow=true;dnG.add(tk);OM.push(tk)}
// واحات (نخل)
for(const c of[[70,-70],[-70,70],[-30,-135],[40,135],[-135,-40],[135,40]]){for(let k=0;k<6;k++){const a=k*1.05+c[0],rr=3+(k%3)*3,x=c[0]+Math.cos(a)*rr,z=c[1]+Math.sin(a)*rr,h=6+rnd()*2.5,tr=new THREE.Mesh(new THREE.CylinderGeometry(.22,.34,h,7),mat(0x6e5435));tr.position.set(x,h/2,z);tr.castShadow=true;dnG.add(tr);OM.push(tr);OB.push({x,z,hx:.7,hz:.7});dsPalms.push([x,h,z])}}
}
TG=null;const dsOB=OB.splice(0),dsOM=OM.splice(0);STATIC=false;

const DC=[],dcM=new THREE.MeshBasicMaterial({color:0x14110e,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}),dcG=new THREE.CircleGeometry(.07,8),smG=new THREE.SphereGeometry(.7,8,6);
function decal(h){if(!h.face)return;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld),m=new THREE.Mesh(dcG,dcM);m.position.copy(h.point).addScaledVector(n,.015);m.lookAt(h.point.clone().add(n));m.scale.setScalar(.7+Math.random()*.8);S.add(m);DC.push(m);if(DC.length>45)S.remove(DC.shift())}
const csG=new THREE.BoxGeometry(.025,.025,.07),csM=new THREE.MeshBasicMaterial({color:0xd9aa3a});
function casing(){const m=new THREE.Mesh(csG,csM);m.position.copy(gun.localToWorld(new THREE.Vector3(.06,0,-.1)));const e=C.matrixWorld.elements,a=1.6+Math.random(),b=1.5+Math.random();m.v=new THREE.Vector3(e[0]*a+e[4]*b,e[1]*a+e[5]*b,e[2]*a+e[6]*b);m.l=.7;m.rotation.set(Math.random()*3,Math.random()*3,0);S.add(m);PT.push(m)}
// ===== باليستيات: كل سلاح له سرعة طلقة ومدى تصفير وجاذبية (9.8) =====
// v = سرعة الطلقة م/ث (مقياس اللعبة) ، z = مدى التصفير: المسافة اللي الطلقة بتعدّي فيها خط التصويب
// منظار: تقريب القناصة 8x والرشاش 3x والـ RPG 2x (FOV بعد التقريب + حساسية اللمس)
const ZF={0:28.7,1:11,5:42},SS={0:.0018,1:.0011,5:.0027},ZR={};
const BAL=[{v:380,z:45},{v:600,z:100},{v:240,z:20},{v:200,z:15},{v:340,z:45},{v:90,z:0}];
const rb=new THREE.Raycaster();
function los(ax,ay,az,bx,by,bz){const a=new THREE.Vector3(ax,ay,az),d=new THREE.Vector3(bx-ax,by-ay,bz-az),L=d.length();if(L<.01)return null;d.divideScalar(L);rb.set(a,d);rb.near=0;rb.far=L;return rb.intersectObjects(OM)[0]||null}
function trace(tg,wi,sx,sy){rc.setFromCamera({x:sx,y:sy},C);const o=rc.ray.origin.clone(),d=rc.ray.direction.clone(),B=BAL[wi],tz=B.z/B.v,dd=new THREE.Vector3();let a=o.clone();
for(let s=10;s<=170;s+=10){const t=s/B.v,b=o.clone().addScaledVector(d,s);b.y+=4.9*t*(tz-t);dd.subVectors(b,a);const L=dd.length();dd.divideScalar(L);rb.set(a,dd);rb.near=0;rb.far=L;const h=rb.intersectObjects(tg)[0];if(h)return h;
if(b.y<0&&a.y>=0){const f=a.y/(a.y-b.y);return{point:a.clone().lerp(b,f),object:{userData:{}}}}a=b}return null}
// ===== صناديق الذخيرة: واحد قريب من قاعدتك وواحد في نص الخريطة =====
const CRC={airport:[[[-48,50],[-44,44],[-52,40],[-40,56],[-36,48],[-56,44]],[[8,-4],[12,6],[-6,10],[4,16],[-10,-6],[16,-8]]],
hangar:[[[-22,20],[-18,24],[-24,14],[-14,26],[-20,10]],[[0,9],[5,7],[-6,8],[8,-8],[-8,-8],[10,12]]],
port:[[[-38,40],[-34,44],[-40,34],[-44,36],[-30,38]],[[4,6],[6,10],[-6,-8],[8,-2],[-10,10]]],
desert:[[[-104,104],[-100,98],[-108,98],[-98,106],[-112,110],[-96,112]],[[30,0],[-30,2],[0,34],[0,-36],[40,40],[-40,-40]]]};
const AMC=[0,1].map(()=>{const g=new THREE.Group(),ct=cvt(128,64,x=>{x.fillStyle='#4f5d3a';x.fillRect(0,0,128,64);x.strokeStyle='#2b3320';x.lineWidth=4;x.strokeRect(2,2,124,60);x.fillStyle='#e8c33a';x.fillRect(0,26,128,3);x.fillStyle='#f2f2e6';x.font='bold 18px sans-serif';x.textAlign='center';x.fillText('AMMO',64,22);for(let i=0;i<5;i++){x.fillStyle='#d9aa3a';x.fillRect(20+i*20,36,8,18);x.fillStyle='#b8442a';x.fillRect(20+i*20,32,8,5)}});
const body=new THREE.Mesh(new THREE.BoxGeometry(1.6,1,1),new THREE.MeshLambertMaterial({map:ct}));body.position.y=.5;body.castShadow=body.receiveShadow=true;g.add(body);
const lid=new THREE.Mesh(new THREE.BoxGeometry(1.68,.12,1.08),mat(0x3a4530));lid.position.y=1.05;g.add(lid);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,7,6),new THREE.MeshBasicMaterial({color:0x4ade80,transparent:true,opacity:.3,fog:false,depthWrite:false}));beam.position.y=3.5;g.add(beam);
const ring=new THREE.Mesh(new THREE.RingGeometry(1.5,1.75,28),new THREE.MeshBasicMaterial({color:0x4ade80,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;g.add(ring);
g.visible=false;S.add(g);return{g,body,beam,ring,x:0,z:0,cd:0}});
function placeCrates(m){const key=Object.keys(MPS).find(n=>MPS[n]===m),L=CRC[key];AMC.forEach((c,i)=>{c.cd=0;c.beam.visible=c.ring.visible=true;const cand=L&&L[i]&&L[i].find(p=>Math.abs(p[0])<m.b&&Math.abs(p[1])<m.b&&!OB.some(b=>Math.abs(p[0]-b.x)<b.hx+1.6&&Math.abs(p[1]-b.z)<b.hz+1.6));
if(!cand){c.g.visible=false;return}c.x=cand[0];c.z=cand[1];c.g.position.set(c.x,0,c.z);c.g.rotation.y=Math.atan2(-c.x,-c.z);c.g.visible=true;OB.push({x:c.x,z:c.z,hx:1.2,hz:1.2});OM.push(c.body)})}
const AMK=[0,1].map(()=>{const d=document.createElement('div');d.className='fmk';d.style.color='#7dffb0';document.body.appendChild(d);return d});
function ammoMarks(){AMC.forEach((c,i)=>{const d=AMK[i];if(st!='play'||dead||zoom||!c.g.visible||c.cd>0){d.style.display='none';return}_v.set(c.x,2.4,c.z).project(C);const on=_v.z<1&&Math.abs(_v.x)<1&&Math.abs(_v.y)<1;d.style.display=on?'block':'none';if(on){d.style.left=(_v.x*.5+.5)*innerWidth+'px';d.style.top=(-_v.y*.5+.5)*innerHeight+'px';d.textContent='📦 '+Math.round(Math.hypot(pos.x-c.x,pos.z-c.z))+'م'}})}
function ammoUpdate(dt){for(const c of AMC){if(!c.g.visible)continue;if(c.cd>0){c.cd-=dt;if(c.cd<=0)c.beam.visible=c.ring.visible=true;continue}
if(dead||st!='play')continue;if(Math.hypot(pos.x-c.x,pos.z-c.z)<2.6&&(LD.some(i=>res[i]<W[i].mag*3||ammo[i]<=0)||gn<2)){ammo=W.map(x=>x.mag);res=W.map(x=>x.mag*5);gn=2;c.cd=25;c.beam.visible=c.ring.visible=false;feed('📦 تم تعبئة الذخيرة');xp('+ذخيرة');try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}}}}
// ===== العربيات (شبه الشاص): قيادة + رشاش خلفي لا ينتهي + تدمير بصاروخ أو قنبلتين =====
const VMAX=11;/* سرعة العربية القصوى = ضعف سرعة اللاعب (5.5×2) وبتزيد تدريجي */let vm=0,vNear=null;const VEH=[],_tw=new THREE.Vector3(),_mz=new THREE.Vector3(),TZ=1.25;BAL[6]={v:520,z:70};
const TRC={airport:[[-22,28],[28,-24]],hangar:[[-22,14],[22,-14]],port:[[-30,-10],[30,12]],desert:[[-90,95],[90,-95],[-40,-30],[40,30]]};
const TRM={},tmt=(c,sh)=>TRM[c+'_'+sh]||(TRM[c+'_'+sh]=new THREE.MeshPhongMaterial({color:c,shininess:sh==null?30:sh,specular:0x333333}));
const charM=new THREE.MeshLambertMaterial({color:0x1b1a18}),glsM=new THREE.MeshPhongMaterial({color:0x1d2b33,shininess:120,specular:0x99aabb}),lampM=new THREE.MeshBasicMaterial({color:0xf5efd6});
const BV=$('bv');
function mkTruck(){const g=new THREE.Group(),b=new THREE.Group(),ms=[],wh=[];b.position.z=-.25;g.add(b);
const BG=0xc7b389,RD=0x8f2a1e,DK=0x2a2c2b,CH=0xb8bdc1;
const X=(w,h,d,x,y,z,c,sh,keep,par)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c=='object'?c:tmt(c,sh));m.position.set(x,y,z);m.castShadow=true;(par||b).add(m);if(keep)ms.push(m);return m};
const CZ=(par,r1,r2,l,x,y,z,c,sh)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,l,12),tmt(c,sh));m.rotation.x=Math.PI/2;m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
// الشاسيه والمحرك
X(1.9,.4,5.4,0,.72,.1,0x2b2d2c,20,1);X(2.0,.62,1.7,0,1.2,-1.75,BG,60,1);X(1.1,.1,1.3,0,1.55,-1.65,BG,60);
for(const s of[-1,1]){X(.22,.3,1.3,s*1.05,1.05,-1.55,BG,60);X(.22,.3,1.2,s*1.05,1.05,1.5,BG,60)}
// الكابينة
X(2.0,.7,1.55,0,1.2,-.35,BG,60,1);X(1.88,.66,1.42,0,1.88,-.35,glsM,null,1);X(2.0,.1,1.7,0,2.25,-.3,BG,60,1);
for(const s of[-1,1])for(const z of[-1.06,.36])X(.1,.66,.12,s*.97,1.88,z,BG,60);
X(1.4,.5,.4,0,1.55,.1,0x2a2a28,10);
// الصندوق الخلفي
X(2.0,.1,2.5,0,1.0,1.85,0x2b2d2c,20,1);X(2.0,.7,.1,0,1.35,.6,BG,60,1);X(2.0,.55,.1,0,1.3,3.05,BG,60,1);
for(const s of[-1,1]){X(.1,.55,2.5,s*.95,1.3,1.85,BG,60,1);X(.4,.28,.8,s*.78,1.2,1.5,0x3a3d3b,20)}
// المصدات والأنوار والمرايا
X(2.1,.28,.3,0,.72,-2.65,CH,90,1);X(1.1,.42,.08,0,1.2,-2.62,0x101010,40);X(2.0,.2,.25,0,.72,3.12,DK,30,1);
for(const s of[-1,1]){X(.34,.24,.1,s*.78,1.22,-2.62,lampM);X(.2,.1,.1,s*.9,.98,-2.62,0xd98a1a,40);X(.12,.08,1.8,s*1.08,.72,-.35,CH,80);X(.06,.06,.18,s*1.05,1.9,-1.1,DK);X(.06,.28,.2,s*1.14,1.95,-1.1,DK);
X(.02,.1,1.7,s*1.01,1.2,-.35,RD,40);X(.02,.05,1.7,s*1.01,1.05,-.35,0x1a1a1a,20);X(.02,.1,2.2,s*1.005,1.35,1.85,RD,40)}
// العجلات
for(const p of[[-1.03,-1.55],[1.03,-1.55],[-1.03,1.5],[1.03,1.5]]){const w=new THREE.Group();w.position.set(p[0],.52,p[1]);
const t=new THREE.Mesh(new THREE.CylinderGeometry(.52,.52,.4,16),tmt(0x151515,10));t.rotation.z=Math.PI/2;t.castShadow=true;w.add(t);
const h=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.43,10),tmt(0xaeb4b8,80));h.rotation.z=Math.PI/2;w.add(h);
const k=new THREE.Mesh(new THREE.BoxGeometry(.44,.08,.08),tmt(0x555a5e,40));w.add(k);b.add(w);wh.push(w)}
// الرشاش الخلفي على قاعدة دوّارة
CZ(b,.12,.12,.8,0,1.45,1.5,0x2c2f2c,40).rotation.x=0;
const tur=new THREE.Group();tur.position.set(0,1.85,1.5);tur.rotation.order='YXZ';b.add(tur);
X(.22,.24,.75,0,0,.05,0x2c2f2c,40,0,tur);CZ(tur,.06,.06,.5,0,.02,-.6,0x23262a,60);CZ(tur,.035,.035,1.0,0,.02,-.85,0x15171a,90);CZ(tur,.05,.05,.12,0,.02,-1.38,0x0e0e0e,80);
X(.28,.24,.34,.26,-.02,.15,0x4f5d3a,20,0,tur);for(let i=0;i<5;i++)X(.03,.03,.05,.14,.0-.0,.0-.12+i*.07,0xcaa24a,100,0,tur);
X(.3,.05,.05,0,.1,.5,0x15171a,20,0,tur);X(.04,.14,.04,-.14,.03,.5,0x15171a,20,0,tur);X(.04,.14,.04,.14,.03,.5,0x15171a,20,0,tur);X(.03,.1,.03,0,.17,-.2,0x15171a,20,0,tur);
const tFl=new THREE.Sprite(new THREE.SpriteMaterial({map:glT,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));tFl.scale.set(.9,.9,1);tFl.position.set(0,.02,-1.45);tFl.visible=false;tur.add(tFl);
return{g,b,ms,wh,tur,tFl,obs:[0,1,2].map(()=>({x:0,z:0,hx:1.15,hz:1.15})),x:0,z:0,th:0,sp:0,hp:1,occ:0,dead:0,ft:0,sk:0,tc:0}}
function updObs(v){const fx=-Math.sin(v.th),fz=-Math.cos(v.th);[1.7,0,-1.7].forEach((o,i)=>{v.obs[i].x=v.x+fx*o;v.obs[i].z=v.z+fz*o})}
function spotFree(x,z,th){const fx=-Math.sin(th),fz=-Math.cos(th);for(const o of[-2.2,-1.1,0,1.1,2.2]){const px=x+fx*o,pz=z+fz*o;for(const b of OB)if(Math.abs(px-b.x)<b.hx+1.4&&Math.abs(pz-b.z)<b.hz+1.4)return false}return true}
function placeTrucks(m){VEH.forEach(v=>S.remove(v.g));VEH.length=0;const key=Object.keys(MPS).find(n=>MPS[n]===m),L=TRC[key]||[[0,0],[10,10]],av=[m.a,m.e,m.s];
for(let k=0;k<L.length;k++){const c=L[k]||[0,0];let sp=null;
for(let r=0;r<=44&&!sp;r+=4)for(let q=0;q<(r?12:1)&&!sp;q++){const a=q*Math.PI/6+k,x=c[0]+Math.cos(a)*r,z=c[1]+Math.sin(a)*r,th=Math.atan2(x,z);
if(Math.abs(x)>m.b-5||Math.abs(z)>m.b-5||av.some(p=>Math.hypot(x-p[0],z-p[1])<9))continue;if(spotFree(x,z,th))sp={x,z,th}}
if(!sp)continue;const v=mkTruck();v.x=sp.x;v.z=sp.z;v.th=sp.th;v.g.position.set(v.x,0,v.z);v.g.rotation.y=v.th;S.add(v.g);OM.push(...v.ms);updObs(v);OB.push(...v.obs);VEH.push(v)}}
function smokeAt(x,y,z){const s=new THREE.Mesh(smG,new THREE.MeshBasicMaterial({color:0x2a2825,transparent:true,opacity:.5,depthWrite:false}));s.position.set(x+(Math.random()-.5),y,z+(Math.random()-.5));s.v=new THREE.Vector3((Math.random()-.5)*.5,1.6,(Math.random()-.5)*.5);s.sm=1;s.l=s.L=1.6+Math.random();s.s0=.5;s.scale.setScalar(.5);S.add(s);PT.push(s)}
function vehHit(p,X){if(X.nm=='عربية')return;const rk=X.nm!='قنبلة';for(const v of VEH){if(v.dead)continue;if(Math.hypot(v.x-p.x,v.z-p.z)<4.8&&p.y<4.5){v.hp-=rk?1:.5;if(v.hp<=.001)vehKill(v,X.nm);else feed('🚙 العربية اتضررت')}}}
const VBUL=1000;let hT=0;function vehDmg(v,a){if(v.dead)return;v.hp-=a;if(v.hp<=.001)vehKill(v)}
function vehKill(v,wp){if(v.dead)return;v.dead=1;if(vm&&vm.v===v)dismount(1);const bb=v.bot;if(bb){vehBotOut(v);if(E.includes(bb))dmgE(bb,999,0,0,wp||'انفجار');else if(AL.includes(bb))dmgAl(bb,999,0)}v.g.traverse(o=>{if(o.isMesh)o.material=charM});v.g.rotation.z=.07;v.tFl.visible=false;boom(new THREE.Vector3(v.x,1.2,v.z),{splash:7,dmg:6,nm:'عربية'});feed('💥 العربية اتدمرت')}
function vehAct(){if(st!='play'||dead)return;if(vm){dismount(0);return}if(vNear)mount(vNear.v,vNear.mode)}
function mount(v,mode){if(v.occ||v.dead)return;vm={v,mode};v.occ=1;v.obs.forEach(b=>{const i=OB.indexOf(b);if(i>=0)OB.splice(i,1)});v.ms.forEach(m=>{const i=OM.indexOf(m);if(i>=0)OM.splice(i,1)});
zoom=0;rl=0;$('sc').style.display='none';gun.visible=false;setCrh(0);jmpY=jmpV=0;fireHeld=0;fireEdge=0;
if(mode=='gun'){pos.x=v.x+Math.sin(v.th)*TZ;pos.z=v.z+Math.cos(v.th)*TZ;pitch=0;yaw=v.th;feed('🔫 ركبت على رشاش العربية')}else{pos.x=v.x;pos.z=v.z;v.sp=0;feed('🚙 ركبت العربية')}}
function dismount(f){const v=vm.v,m=vm.mode;vm=0;v.occ=0;v.sp=0;v.tFl.visible=false;const c=Math.cos(v.th),s=Math.sin(v.th),lx=m=='gun'?0:-2.4,lz=m=='gun'?3.5:-.2;
pos.x=v.x+lx*c+lz*s;pos.z=v.z-lx*s+lz*c;v.obs.forEach(b=>OB.push(b));v.ms.forEach(q=>OM.push(q));updObs(v);push(pos,.5);gun.visible=true;pitch=0}
function vehMove(dt,ix,iy){const v=vm.v;if(vm.mode=='gun'){pos.x=v.x+Math.sin(v.th)*TZ;pos.z=v.z+Math.cos(v.th)*TZ;return}
const thr=dead?0:-iy;
if(thr>.12)v.sp+=(v.sp<0?18:3.3*(1-.6*v.sp/VMAX))*thr*dt;else if(thr<-.12)v.sp-=(v.sp>0?18:3)*(-thr)*dt;else v.sp-=Math.sign(v.sp)*Math.min(Math.abs(v.sp),4*dt);
v.sp=Math.max(-5.5,Math.min(VMAX,v.sp));
v.th-=ix*1.5*dt*Math.min(1,Math.abs(v.sp)/4)*(v.sp>=0?1:-1);
const fx=-Math.sin(v.th),fz=-Math.cos(v.th);v.x+=fx*v.sp*dt;v.z+=fz*v.sp*dt;
let hit=0;for(const o of[1.7,0,-1.7]){const q={x:v.x+fx*o,z:v.z+fz*o},ox=q.x,oz=q.z;push(q,1.15);const dx=q.x-ox,dz=q.z-oz;if(dx||dz){v.x+=dx;v.z+=dz;hit=1}}
if(hit)v.sp*=Math.max(0,1-4*dt);
v.g.position.set(v.x,0,v.z);v.g.rotation.y=v.th;v.wh.forEach(w=>w.rotation.x-=v.sp*dt/.52);
if(Math.abs(v.sp)>2.5&&!dead){const c=Math.cos(v.th),s=Math.sin(v.th);for(const e of E.slice()){const dx=e.g.position.x-v.x,dz=e.g.position.z-v.z,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<1.6&&lz>-3.3&&lz<3.4){dmgE(e,999,0,0,'دهس');hitT=.15;$('hm').style.opacity=1}}}
pos.x=v.x;pos.z=v.z;let d=v.th-yaw;d=Math.atan2(Math.sin(d),Math.cos(d));yaw+=d*Math.min(1,dt*5)}
function vehCam(){const v=vm.v;if(vm.mode=='drive'){const b=MP.b+.5;C.position.set(Math.max(-b,Math.min(b,v.x+Math.sin(yaw)*7.5)),3.7,Math.max(-b,Math.min(b,v.z+Math.cos(yaw)*7.5)))}
else{v.tur.getWorldPosition(_tw);C.position.set(_tw.x+Math.sin(yaw)*.85,_tw.y+.6,_tw.z+Math.cos(yaw)*.85)}}
function mgShoot(){const v=vm.v;cd=.055;v.ft=.05;v.tFl.visible=true;v.tFl.scale.setScalar(.6+Math.random()*.6);kick=.1;shk=Math.min(1,shk+.025);
v.tur.rotation.y=yaw-v.th;v.tur.rotation.x=pitch;v.tFl.updateWorldMatrix(true,false);v.tFl.getWorldPosition(_mz);
const tg=OM.concat(...E.map(e=>e.parts)),h=trace(tg,6,(Math.random()-.5)*.035,(Math.random()-.5)*.035);v.tc++;
if(h){const o=h.object.userData.en;spark(h.point,o?0xb02418:0xcfc8b8,o?4:3,o?3:2.2);if(!o)decal(h);if(v.tc%2)tracer(_mz.clone(),h.point,0xffd36a);
if(o){dmgE(o,.85*(h.object.userData.head?2.5:1),0,h.object.userData.head,'رشاش ثقيل');hitT=.15;$('hm').style.opacity=1}}
else if(v.tc%2){rc.setFromCamera({x:0,y:0},C);tracer(_mz.clone(),rc.ray.origin.clone().addScaledVector(rc.ray.direction,120),0xffd36a)}}
// ===== البوتات تركب العربية وتسوقها وتدهس الأعداء =====
function vehBotIn(v,b,t){v.bot=b;v.bt=t;v.occ=1;v.btm=22+Math.random()*10;v.stk=0;v.sp=0;b.veh=v;b.g.visible=false;v.obs.forEach(o=>{const i=OB.indexOf(o);if(i>=0)OB.splice(i,1)})}
function vehBotOut(v){const b=v.bot;if(!b)return;v.bot=null;v.occ=0;v.sp=0;v.bcd=14;b.veh=null;b.g.visible=true;const c=Math.cos(v.th),s=Math.sin(v.th);b.g.position.x=v.x-2.4*c-.2*s;b.g.position.z=v.z+2.4*s-.2*c;push(b.g.position,.5);updObs(v);v.obs.forEach(o=>{if(OB.indexOf(o)<0)OB.push(o)})}
function vehBots(dt){if(st!='play'||!TD)return;
for(const v of VEH){if(v.dead)continue;
if(v.bot){const b=v.bot;if(!(E.includes(b)||AL.includes(b))){vehBotOut(v);continue}
v.btm-=dt;let T=null,bd=1e9;const cand=v.bt?(dead||vm?[]:[{x:pos.x,z:pos.z,pl:1}]).concat(AL.filter(a=>!a.veh).map(a=>({x:a.g.position.x,z:a.g.position.z,al:a}))):E.filter(e=>!e.veh).map(e=>({x:e.g.position.x,z:e.g.position.z,en:e}));
for(const c of cand){const q=Math.hypot(c.x-v.x,c.z-v.z);if(q<bd){bd=q;T=c}}
if(!T||v.btm<=0){vehBotOut(v);continue}
let d=Math.atan2(-(T.x-v.x),-(T.z-v.z))-v.th;d=Math.atan2(Math.sin(d),Math.cos(d));v.th+=Math.max(-1,Math.min(1,d*2))*1.4*dt*Math.min(1,Math.abs(v.sp)/3+.35);
v.sp+=((bd>9?10:4)-v.sp)*Math.min(1,dt*1.5);
const fx=-Math.sin(v.th),fz=-Math.cos(v.th);v.x+=fx*v.sp*dt;v.z+=fz*v.sp*dt;
let hit=0;for(const o of[1.7,0,-1.7]){const q={x:v.x+fx*o,z:v.z+fz*o},ox=q.x,oz=q.z;push(q,1.15);const dx=q.x-ox,dz=q.z-oz;if(dx||dz){v.x+=dx;v.z+=dz;hit=1}}
if(hit){v.sp*=Math.max(0,1-4*dt);v.stk+=dt}else v.stk=Math.max(0,v.stk-dt);
if(v.stk>2.5){vehBotOut(v);continue}
v.g.position.set(v.x,0,v.z);v.g.rotation.y=v.th;v.wh.forEach(w=>w.rotation.x-=v.sp*dt/.52);b.g.position.x=v.x;b.g.position.z=v.z;
if(v.sp>2.5){const c=Math.cos(v.th),s=Math.sin(v.th);for(const q of cand){const dx=q.x-v.x,dz=q.z-v.z,lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<1.6&&lz>-3.3&&lz<3.4){if(q.en)dmgE(q.en,999,b,0);else if(q.al)dmgAl(q.al,999,b);else if(q.pl)hurt(999,b)}}}
}else if(!v.occ){v.bcd=(v.bcd||0)-dt;v.bck=(v.bck||0)-dt;
if(v.bcd<=0&&v.bck<=0){v.bck=1;let nb=null,nd=14,nt=0;
for(const a of AL){if(a.veh)continue;if(CT&&CF.some(f=>f.c===a))continue;const q=Math.hypot(a.g.position.x-v.x,a.g.position.z-v.z);if(q<nd){nd=q;nb=a;nt=0}}
for(const e of E){if(e.veh)continue;if(CT&&CF.some(f=>f.c===e))continue;const q=Math.hypot(e.g.position.x-v.x,e.g.position.z-v.z);if(q<nd){nd=q;nb=e;nt=1}}
if(nb&&Math.random()<.6)vehBotIn(v,nb,nt)}}}}
function vehUpdate(dt){if(hp<=0&&vm)dismount(1);vehBots(dt);
for(const v of VEH){if(v.ft>0){v.ft-=dt;if(v.ft<=0)v.tFl.visible=false}
if(v.dead||v.hp<.6){v.sk-=dt;if(v.sk<=0){v.sk=v.dead?.22:.4;smokeAt(v.x-Math.sin(v.th)*1.6,1.9,v.z-Math.cos(v.th)*1.6);if(v.dead)spark(new THREE.Vector3(v.x,1.6,v.z),0xff8a2a,2,2)}}}
if(vm&&vm.mode=='gun'){vm.v.tur.rotation.y=yaw-vm.v.th;vm.v.tur.rotation.x=pitch}
vNear=null;
if(!vm&&!dead&&st=='play'&&!(CT&&CF[1].c==='me')){let bd=1e9;for(const v of VEH){if(v.dead||v.occ)continue;const dx=pos.x-v.x,dz=pos.z-v.z,c=Math.cos(v.th),s=Math.sin(v.th),lx=dx*c-dz*s,lz=dx*s+dz*c;let mode=null;
if(lz>2.2&&lz<5.4&&Math.abs(lx)<2.5)mode='gun';else if(Math.abs(lx)<3.1&&lz>-4.4&&lz<=2.2)mode='drive';
if(mode){const d=Math.hypot(lx,lz);if(d<bd){bd=d;vNear={v,mode}}}}}
const on=(!!vm||!!vNear)&&!dead,tx=vm?'نزول':'ركوب';if(BV.classList.contains('on')!=on)BV.classList.toggle('on',on);if(BV.textContent!=tx)BV.textContent=tx}
const VK=[0,1,2,3].map(()=>{const d=document.createElement('div');d.className='fmk';d.style.color='#ffd24a';document.body.appendChild(d);return d});
function vehMarks(){VEH.forEach((v,i)=>{const d=VK[i];if(!d)return;if(st!='play'||dead||vm||zoom||v.dead){d.style.display='none';return}_v.set(v.x,3.4,v.z).project(C);const dist=Math.hypot(pos.x-v.x,pos.z-v.z),on=dist<45&&_v.z<1&&Math.abs(_v.x)<1&&Math.abs(_v.y)<1;d.style.display=on?'block':'none';if(on){d.style.left=(_v.x*.5+.5)*innerWidth+'px';d.style.top=(-_v.y*.5+.5)*innerHeight+'px';d.textContent='🚙 '+Math.round(dist)+'م'}});for(let i=VEH.length;i<VK.length;i++)VK[i].style.display='none'}
function vehMM(){for(const v of VEH){const c=Math.cos(v.th),s=Math.sin(v.th);mx.fillStyle=v.dead?'#555':'#ffd24a';mx.beginPath();[[-1.6,-4],[1.6,-4],[1.6,4],[-1.6,4]].forEach((p,i)=>{const x=v.x+p[0]*c+p[1]*s,z=v.z-p[0]*s+p[1]*c;i?mx.lineTo(x,z):mx.moveTo(x,z)});mx.closePath();mx.fill()}}
const MPS={airport:{n:'المطار',b:85,a:[-58,58],e:[50,-50],r:10,s:[0,0],y:-Math.PI/4,ob:airOB,om:airOM,bg:S.background,fog:S.fog,hi:.95,si:.8},
hangar:{n:'حظيرة الطائرات',b:37,a:[-28,28],e:[28,-28],r:5,s:[0,20],y:-Math.PI/4,ob:hgOB,om:hgOM,bg:new THREE.Color(0x1b2024),fog:new THREE.Fog(0x1b2024,25,80),hi:1.15,si:.12},
port:{n:'الميناء',b:60,a:[-46,46],e:[46,-46],r:7,s:[0,0],y:-Math.PI/4,ob:pdOB,om:pdOM,bg:pdBg,fog:new THREE.Fog(0xd9a77a,30,115),hi:.85,si:.7},
desert:{n:'الصحراء',b:190,sc:1.5,a:[-110,110],e:[110,-110],r:12,s:[0,0],y:-Math.PI/4,ob:dsOB,om:dsOM,bg:dsBg,fog:new THREE.Fog(0xead8ae,70,255),hi:1,si:.95}};Object.assign(MPS.airport.L={},{sun:0xfff1d0,hc:0xdfeaf7,hg:0xb9a98a,ex:1.1,sv:[30,50,20],du:0xfff0d8});
Object.assign(MPS.hangar.L={},{sun:0xfff1d0,hc:0xcfd6dc,hg:0x3a3d40,ex:1.2,sv:[30,50,20],du:0xfff0d8});
Object.assign(MPS.port.L={},{sun:0xffb870,hc:0xffd9b8,hg:0x6b5a4a,ex:1.05,sv:[46,24,-18],du:0xffe2c0});
Object.assign(MPS.desert.L={},{sun:0xffe2b0,hc:0xfff0d8,hg:0xc9a36a,ex:1.02,sv:[40,38,24],du:0xe8d0a0});
let MP=MPS.airport;const HL=hgG.children.filter(c=>c.isPointLight);

// ===== تحسين بيئة الخرايط: بقع وعلامات على الأرض + أشجار وتلال بعيدة + رصيف بعيد + موج الميناء + بقع نور الحظيرة =====
const mgv=items=>{const P=[],N=[],C=[];for(const it of items){const ge=it[0].clone();ge.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(it[2]||0,it[3]||0,it[4]||0),new THREE.Quaternion().setFromEuler(new THREE.Euler(it[5]||0,it[6]||0,it[7]||0)),new THREE.Vector3(it[8]||1,it[9]||1,it[10]||1)));const ng=ge.index?ge.toNonIndexed():ge,pa=ng.attributes.position.array,na=ng.attributes.normal.array,cl=new THREE.Color(it[1]);for(let i=0;i<pa.length;i++){P.push(pa[i]);N.push(na[i])}for(let i=0;i<pa.length/3;i++)C.push(cl.r,cl.g,cl.b)}const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(P,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));r.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return r};
const dr=(()=>{let a=777;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();
function decalTex(sz,dark){const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d');
for(let i=0;i<46;i++){const px=dr()*sz,py=dr()*sz,r=sz*(.02+dr()*.08),g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba('+dark+','+(.1+dr()*.14)+')');g.addColorStop(1,'rgba('+dark+',0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
x.lineCap='round';for(let i=0;i<16;i++){x.strokeStyle='rgba(12,12,12,'+(.1+dr()*.14)+')';x.lineWidth=sz*(.003+dr()*.004);const ax=dr()*sz,ay=dr()*sz;x.beginPath();x.moveTo(ax,ay);x.quadraticCurveTo(ax+(dr()-.5)*sz*.6,ay+(dr()-.5)*sz*.6,ax+(dr()-.5)*sz*.8,ay+(dr()-.5)*sz*.8);x.stroke()}
for(let i=0;i<26;i++){x.strokeStyle='rgba(0,0,0,'+(.18+dr()*.2)+')';x.lineWidth=1;let px=dr()*sz,py=dr()*sz;x.beginPath();x.moveTo(px,py);for(let k=0;k<7;k++){px+=(dr()-.5)*sz*.04;py+=(dr()-.5)*sz*.04;x.lineTo(px,py)}x.stroke()}
const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
function decalPlane(w,y,rep,dark){const t=decalTex(1024,dark);t.repeat.set(rep,rep);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w),new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;m.renderOrder=1;return m}
const dcA=new THREE.Group(),dcP=new THREE.Group(),dcH=new THREE.Group();S.add(dcA,dcP,dcH);
// المطار: بقع وزيوت وشروخ + غابة وتلال بعيدة برّه حدود اللعب
dcA.add(decalPlane(180,.012,2,'30,26,20'));
{const it=[],cols=[0x3f6b3a,0x4d7a3f,0x35592f,0x56803f],c1=new THREE.ConeGeometry(1.8,5,7),c2=new THREE.ConeGeometry(1.3,4,7),tk=new THREE.CylinderGeometry(.25,.35,2,5),bs=new THREE.SphereGeometry(.9,6,5),hl=new THREE.SphereGeometry(1,10,6);
for(let n=0;n<420;n++){const x=(dr()-.5)*290,z=(dr()-.5)*290,m=Math.max(Math.abs(x),Math.abs(z));if(m<94)continue;const s=1.1+dr()*1.1,c=cols[dr()*4|0];it.push([tk,0x5a4632,x,s,z,0,0,0,s,s,s],[c1,c,x,4.2*s,z,0,0,0,s,s,s],[c2,c,x,6.4*s,z,0,0,0,s,s,s])}
for(let n=0;n<160;n++){const x=(dr()-.5)*230,z=(dr()-.5)*230,m=Math.max(Math.abs(x),Math.abs(z));if(m<88||m>108)continue;const s=.8+dr()*1.2;it.push([bs,cols[dr()*4|0],x,.45*s,z,0,0,0,1.5*s,.8*s,1.5*s])}
for(let n=0;n<16;n++){const a=dr()*6.283,r=126+dr()*16;it.push([hl,0x6b8266,Math.cos(a)*r,-1,Math.sin(a)*r,0,0,0,30+dr()*34,7+dr()*10,30+dr()*34])}
dcA.add(new THREE.Mesh(mgv(it),new THREE.MeshLambertMaterial({vertexColors:true})))}
// الميناء: بقع على الرصيف + رصيف وونشات بعيدة + موج متحرك
dcP.add(decalPlane(128,.012,2,'34,28,22'));
{const it=[],pal2=[0x2f6fa8,0xcf8a2a,0x3f7f4a,0xb2432a,0x7a7f84],bx=new THREE.BoxGeometry(1,1,1);
const dock=(ax)=>{const L=ax?[1,0]:[0,1],D=ax?-105:105;
const P=(a,b)=>ax?[a,b]:[b,a];
let q=P(0,D);it.push([bx,0x6b6a66,q[0],.5,q[1],0,0,0,ax?140:18,1.6,ax?18:140]);
for(let i=0;i<15;i++){const a=-66+i*9.4,h=1+(dr()*3|0),b=D+(dr()-.5)*8;for(let k=0;k<h;k++){q=P(a,b);it.push([bx,pal2[dr()*5|0],q[0],2.3+k*2.6,q[1],0,0,0,ax?8:2.4,2.6,ax?2.4:8])}}
for(const a of[-40,0,38]){const b=D+(ax?-5:5);for(const dx of[-4,4])for(const dz of[-3,3]){q=P(a+dx,b+dz);it.push([bx,0xc9a227,q[0],10,q[1],0,0,0,1,20,1])}q=P(a,b);it.push([bx,0xc9a227,q[0],20.6,q[1],0,0,0,ax?11:1.4,1.3,ax?1.4:11]);q=P(a+(ax?0:0),b+(ax?-18:0));q=ax?[a,b-14]:[b-14,a];it.push([bx,0xb08a1e,q[0],21,q[1],0,0,0,ax?1.4:30,1,ax?30:1.4])}};
dock(1);dock(0);
dcP.add(new THREE.Mesh(mgv(it),new THREE.MeshLambertMaterial({vertexColors:true})))}
const rpT=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.lineCap='round';for(let i=0;i<170;i++){const px=dr()*256,py=dr()*256,l=6+dr()*16;x.strokeStyle='rgba(255,240,210,'+(.12+dr()*.2)+')';x.lineWidth=1+dr()*1.4;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+l/2,py-2,px+l,py);x.stroke()}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(60,60);t.anisotropy=4;return t})();
{const rip=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshBasicMaterial({map:rpT,transparent:true,depthWrite:false,opacity:.55}));rip.rotation.x=-Math.PI/2;rip.position.y=-.46;dcP.add(rip)}
// الحظيرة: بقع زيت على الأرض + بقع إضاءة تحت اللمبات
dcH.add(decalPlane(80,.045,1.5,'22,20,16'));
{const t=cvt(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,238,200,.38)');g.addColorStop(.5,'rgba(255,230,185,.12)');g.addColorStop(1,'rgba(255,225,170,0)');x.fillStyle=g;x.fillRect(0,0,128,128)});
for(const lx of[-22,22]){const m=new THREE.Mesh(new THREE.PlaneGeometry(36,36),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));m.rotation.x=-Math.PI/2;m.position.set(lx,.06,0);dcH.add(m)}}

// ===== تحسينات إضافية: عشب حوالين المطار + سور شبك + سحب متحركة + هالات نور + رغوة موج الميناء =====
{const sz=1024,c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d'),u=v=>(v+100)/200*sz;
x.fillStyle='#5f7d43';x.beginPath();x.rect(0,0,sz,sz);
const I=u(82),J=u(-82),pts=[];for(let t=J;t<=I;t+=12)pts.push([t,J+(dr()-.5)*14]);for(let t=J;t<=I;t+=12)pts.push([I+(dr()-.5)*14,t]);for(let t=I;t>=J;t-=12)pts.push([t,I+(dr()-.5)*14]);for(let t=I;t>=J;t-=12)pts.push([J+(dr()-.5)*14,t]);
pts.sort((a,b)=>Math.atan2(a[1]-sz/2,a[0]-sz/2)-Math.atan2(b[1]-sz/2,b[0]-sz/2));x.moveTo(pts[0][0],pts[0][1]);for(const q of pts)x.lineTo(q[0],q[1]);x.closePath();x.fill('evenodd');
const gc2=['rgba(92,118,62,.5)','rgba(58,80,40,.45)','rgba(124,128,72,.35)','rgba(100,88,56,.35)'];
for(let i=0;i<900;i++){const px=dr()*sz,py=dr()*sz,m=Math.max(Math.abs(px-sz/2),Math.abs(py-sz/2));if(m<u(76)-sz/2)continue;const r=8+dr()*32,g=x.createRadialGradient(px,py,0,px,py,r),k=gc2[dr()*4|0];g.addColorStop(0,k);g.addColorStop(1,k.replace(/[\d.]+\)$/,'0)'));x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
for(let i=0;i<14000;i++){const px=dr()*sz,py=dr()*sz,m=Math.max(Math.abs(px-sz/2),Math.abs(py-sz/2));if(m<u(83)-sz/2)continue;x.fillStyle='rgba('+(dr()<.5?'40,66,28':'150,150,80')+','+(.15+dr()*.3)+')';x.fillRect(px,py,1+dr()*2,1+dr()*3)}
const t=new THREE.CanvasTexture(c);t.anisotropy=4;const gm=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));gm.rotation.x=-Math.PI/2;gm.position.y=.016;gm.receiveShadow=true;gm.renderOrder=2;dcA.add(gm);
const sh=new THREE.Shape();sh.moveTo(-220,-220);sh.lineTo(220,-220);sh.lineTo(220,220);sh.lineTo(-220,220);sh.closePath();const ho=new THREE.Path();ho.moveTo(-99,-99);ho.lineTo(-99,99);ho.lineTo(99,99);ho.lineTo(99,-99);ho.closePath();sh.holes.push(ho);
const rg=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshLambertMaterial({color:0x607e44,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));rg.rotation.x=-Math.PI/2;rg.position.y=.015;rg.receiveShadow=true;dcA.add(rg)}
// سور شبك حوالين المطار
{const it=[],bx=new THREE.BoxGeometry(1,1,1),E2=87;
for(let i=-15;i<=15;i++){const a=i*5.8;for(const q of[[a,-E2],[a,E2],[-E2,a],[E2,a]])it.push([bx,0x6e7378,q[0],1.4,q[1],0,0,0,.18,2.8,.18])}
for(const y of[.3,2.7]){it.push([bx,0x6e7378,0,y,-E2,0,0,0,176,.1,.1],[bx,0x6e7378,0,y,E2,0,0,0,176,.1,.1],[bx,0x6e7378,-E2,y,0,0,0,0,.1,.1,176],[bx,0x6e7378,E2,y,0,0,0,0,.1,.1,176])}
dcA.add(new THREE.Mesh(mgv(it),new THREE.MeshLambertMaterial({vertexColors:true})));
const ct=cvt(64,64,x=>{x.strokeStyle='rgba(190,195,200,.95)';x.lineWidth=2;for(let i=-64;i<128;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i+64,64);x.moveTo(i+64,0);x.lineTo(i,64);x.stroke()}});ct.wrapS=ct.wrapT=THREE.RepeatWrapping;ct.repeat.set(176/2.8,1);
const cm=new THREE.MeshLambertMaterial({map:ct,transparent:true,alphaTest:.35,side:THREE.DoubleSide});
for(const q of[[0,-E2,0],[0,E2,0],[-E2,0,1],[E2,0,1]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(176,2.8),cm);m.position.set(q[0],1.4,q[1]);if(q[2])m.rotation.y=Math.PI/2;dcA.add(m)}}
// سحب متحركة
const CLD=[];function cloudTex(tint){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');for(let i=0;i<26;i++){const px=40+dr()*176,py=50+dr()*30,r=18+dr()*30,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba('+tint+',.55)');g.addColorStop(1,'rgba('+tint+',0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}return new THREE.CanvasTexture(c)}
function mkClouds(grp,tint,n){const t=cloudTex(tint);for(let i=0;i<n;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false,opacity:.55+dr()*.35}));const a=dr()*6.283,r=140+dr()*90,w=90+dr()*90;sp.position.set(Math.cos(a)*r,45+dr()*55,Math.sin(a)*r);sp.scale.set(w,w*.45,1);sp.userData.v=.6+dr()*1.2;grp.add(sp);CLD.push(sp)}}
mkClouds(dcA,'255,255,255',12);mkClouds(dcP,'255,226,196',10);
// الصحراء: بقع على الرمل + جريد النخل + جبال بعيدة
const dcD=new THREE.Group();S.add(dcD);dcD.add(decalPlane(380,.012,4,'70,52,30'));
{const it=[],bx=new THREE.BoxGeometry(1,1,1),cn=new THREE.ConeGeometry(1,1,6),hl=new THREE.SphereGeometry(1,10,6);
for(const q of dsPalms){for(let k=0;k<6;k++){const a=k*1.047+q[0];it.push([bx,0x3f6b2a,q[0]+Math.cos(a)*1.9,q[1]-.2,q[2]+Math.sin(a)*1.9,0,-a,-.45,4.2,.08,.45])}}
for(let n=0;n<26;n++){const a=n*.2415+dr()*.1,r=206+dr()*34,s=34+dr()*40,h=12+dr()*22;it.push([cn,[0xb59a68,0xa88c5c,0xc2a674][n%3],Math.cos(a)*r,h/2-1,Math.sin(a)*r,0,dr()*3,0,s,h,s*(.7+dr()*.5)]);}
for(let n=0;n<14;n++){const a=dr()*6.283,r=200+dr()*30;it.push([hl,0xd0b27a,Math.cos(a)*r,-1,Math.sin(a)*r,0,0,0,40+dr()*40,8+dr()*8,40+dr()*40])}
for(let n=0;n<70;n++){const x=(dr()-.5)*360,z=(dr()-.5)*360;if(Math.hypot(x+110,z-110)<30||Math.hypot(x-110,z+110)<30||Math.hypot(x,z)<14)continue;const w=7+dr()*14;it.push([hl,[0xd3b57c,0xc7a56c,0xdcc08a][n%3],x,0,z,0,dr()*3,0,w,.35+dr()*.55,w*(.6+dr()*.6)])}
for(let n=0;n<160;n++){const x=(dr()-.5)*370,z=(dr()-.5)*370;if(Math.hypot(x+110,z-110)<24||Math.hypot(x-110,z+110)<24)continue;const s=.3+dr()*.5;it.push([cn,[0x8a7a45,0x6f6a3a,0x9a8650][n%3],x,s*.5,z,0,dr()*3,0,s,s,s])}
dcD.add(new THREE.Mesh(mgv(it),new THREE.MeshLambertMaterial({vertexColors:true})))}
mkClouds(dcD,'255,250,238',9);
// هالات نور تحت لمبات حظيرة المطار
for(let i=-1;i<2;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glT,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.7}));sp.scale.set(9,9,1);sp.position.set(-12,10.4,-30+i*8);dcA.add(sp)}
// رغوة الموج على حافة رصيف الميناء
{const t=cvt(256,64,x=>{const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,64);for(let i=0;i<500;i++){x.fillStyle='rgba(255,255,255,'+dr()*.5+')';x.fillRect(dr()*256,dr()*64,2+dr()*5,1+dr()*2)}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(24,1);
const fm=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:.7});
for(const q of[[0,73,0],[0,-73,0],[73,0,1],[-73,0,1]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(146,6),fm);m.rotation.x=-Math.PI/2;if(q[2])m.rotation.z=Math.PI/2;m.position.set(q[0],-.42,q[1]);dcP.add(m)}}

// ===== ظلال تلامس ناعمة تحت المجسمات (بتثبّتها على الأرض وتدّي واقعية) =====
const csT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=26;x.shadowOffsetX=400;x.fillStyle='#000';x.fillRect(32-400,32,64,64);return new THREE.CanvasTexture(c)})();
function contactShadows(list,y,grp){const P=[],U=[],I=[];let n=0;for(const b of list){if(b.hx<.6||b.hz<.6)continue;const w=(b.hx-.4)*2*1.9+2.5,d=(b.hz-.4)*2*1.9+2.5,x0=b.x-w/2,x1=b.x+w/2,z0=b.z-d/2,z1=b.z+d/2;P.push(x0,y,z0,x1,y,z0,x1,y,z1,x0,y,z1);U.push(0,1,1,1,1,0,0,0);I.push(n,n+2,n+1,n,n+3,n+2);n+=4}
if(!n)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:csT,transparent:true,depthWrite:false,opacity:.85,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));m.renderOrder=3;m.frustumCulled=false;grp.add(m)}
contactShadows(airOB,.02,dcA);contactShadows(hgOB,.052,dcH);contactShadows(pdOB,.02,dcP);contactShadows(dsOB,.02,dcD);
function loadMap(k){const m=MPS[k]||MPS.airport;MP=m;OB.length=0;OB.push(...m.ob);OM.length=0;OM.push(...m.om);airKids.forEach(o=>o.visible=m===MPS.airport);hgG.visible=m===MPS.hangar;pdG.visible=m===MPS.port;dnG.visible=dcD.visible=m===MPS.desert;dcA.visible=m===MPS.airport;dcP.visible=m===MPS.port;dcH.visible=m===MPS.hangar;gr.visible=m===MPS.airport;sky.visible=m===MPS.airport;S.background=m.bg;S.fog=m.fog;hemi.intensity=m.hi;sun.intensity=m.si;rim.intensity=m.si*.35;DC.forEach(d=>S.remove(d));DC.length=0;dust.material.opacity=m===MPS.hangar?.55:.32;flare.visible=m!==MPS.hangar;flare.material.opacity=m===MPS.port?.7:.9;document.querySelectorAll('.mpn').forEach(e=>e.textContent=m.n);placeCrates(m);placeTrucks(m);
{const l=m.L;if(l){sun.color.setHex(l.sun);hemi.color.setHex(l.hc);hemi.groundColor.setHex(l.hg);R.toneMappingExposure=l.ex;SUNV.set(l.sv[0],l.sv[1],l.sv[2]);sunDir.copy(SUNV).normalize();dust.material.color.setHex(l.du)}}}
// أنيسوتروبي أعلى لكل الخامات (أرض أوضح من بعيد)
{const ma=Math.min(8,R.capabilities.getMaxAnisotropy());S.traverse(o=>{const mt=o.material;if(mt)(Array.isArray(mt)?mt:[mt]).forEach(q=>{if(q.map)q.map.anisotropy=ma;if(q.bumpMap)q.bumpMap.anisotropy=ma})})}
loadMap('airport');
function push(o,r){for(const b of OB){const dx=o.x-b.x,dz=o.z-b.z;if(Math.abs(dx)<b.hx+r&&Math.abs(dz)<b.hz+r){const px=b.hx+r-Math.abs(dx),pz=b.hz+r-Math.abs(dz);if(px<pz)o.x+=Math.sign(dx||1)*px;else o.z+=Math.sign(dz||1)*pz}}
o.x=Math.max(-MP.b,Math.min(MP.b,o.x));o.z=Math.max(-MP.b,Math.min(MP.b,o.z))}
// weapons
const W=[{n:'الرشاش',s:'رشاش',mag:30,dmg:1,rate:.09,rl:1.6,auto:1,fz:-.5},{n:'القناصة',s:'قناصة',mag:7,dmg:4,rate:1.1,rl:2.2,auto:0,fz:-.6},{n:'المسدس',s:'مسدس',mag:12,dmg:1.2,rate:.28,rl:1.1,auto:0,fz:-.2},{n:'الشوزن',s:'شوزن',mag:6,dmg:.7,pel:9,spr:.07,rate:.9,rl:2,auto:0,fz:-.5},{n:'الرشاش الخفيف',s:'خفيف',mag:40,dmg:.7,rate:.06,rl:1.5,auto:1,spr:.025,fz:-.5},{n:'القاذف الصاروخي',s:'صاروخ',mag:2,dmg:6,splash:7,rate:1.4,rl:3,auto:0,fz:-.6}];
const gun=new THREE.Group();C.add(gun);
const GM=[],bx=(g,w,h,d,x,y,z,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);g.add(m);return m};
const bp=(g,w,h,d,x,y,z,c,sh)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshPhongMaterial({color:c,shininess:sh||60,specular:0x444444}));m.position.set(x,y,z);g.add(m);return m};
const cyl=(g,r,l,x,y,z,c,sh)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,14),new THREE.MeshPhongMaterial({color:c,shininess:sh||60,specular:0x444444}));m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);return m};
{
// ===== موديلات الأسلحة المفصّلة =====
const gnT=cvt(64,64,x=>{x.fillStyle='#ececec';x.fillRect(0,0,64,64);for(let i=0;i<500;i++){x.fillStyle=i%2?'rgba(0,0,0,.09)':'rgba(255,255,255,.14)';x.fillRect(Math.random()*64,Math.random()*64,1+Math.random()*2,1+Math.random()*2)}});
const MC={};
const pm=(c,sh,sp)=>{const k=c+'_'+sh+'_'+sp;return MC[k]||(MC[k]=new THREE.MeshPhongMaterial({color:c,shininess:sh==null?50:sh,specular:sp==null?0x555555:sp,map:gnT}))};
const mt=(c,sh)=>typeof c=='object'?c:pm(c,sh);
const glassM=(c,o,e)=>new THREE.MeshPhongMaterial({color:c,transparent:true,opacity:o,shininess:220,specular:0xffffff,emissive:e||0,depthWrite:false});
const B=(g,w,h,d,x,y,z,c,sh,rx,ry,rz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt(c,sh));m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(ry)m.rotation.y=ry;if(rz)m.rotation.z=rz;g.add(m);return m};
// أسطوانة على محور z (r1 = الطرف الخلفي، r2 = الأمامي)
const Z=(g,r1,r2,l,x,y,z,c,sh,seg)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,l,seg||16),mt(c,sh));m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);return m};
const XC=(g,r,l,x,y,z,c,sh)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,12),mt(c,sh));m.rotation.z=Math.PI/2;m.position.set(x,y,z);g.add(m);return m};
const YC=(g,r,l,x,y,z,c,sh)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,12),mt(c,sh));m.position.set(x,y,z);g.add(m);return m};
const SP=(g,r,x,y,z,c,sh)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),mt(c,sh));m.position.set(x,y,z);g.add(m);return m};
const LB=(g,a,b,w,h,c,sh)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz),m=new THREE.Mesh(new THREE.BoxGeometry(w,h,len),mt(c,sh));m.rotation.order='YXZ';m.rotation.y=Math.atan2(dx,dz);m.rotation.x=-Math.asin(dy/len);m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);g.add(m);return m};
const GL=0x15171a,SL=0x2d3427;
const hand=(g,x,y,z)=>{B(g,.078,.062,.1,x,y,z,GL,30);for(let f=0;f<4;f++)B(g,.074,.016,.021,x,y+.032,z-.039+f*.026,GL,30);B(g,.02,.022,.06,x+.042,y+.012,z-.03,GL,30,0,.3)};
const arms=(g,r,l,re,le)=>{hand(g,r[0],r[1],r[2]);hand(g,l[0],l[1],l[2]);LB(g,[r[0],r[1]-.02,r[2]+.05],re,.078,.078,SL,10);LB(g,[l[0],l[1]-.02,l[2]+.05],le,.078,.078,SL,10)};
const teeth=(g,n,z0,dz,y,c)=>{for(let i=0;i<n;i++)B(g,.036,.006,.012,0,y,z0+i*dz,c,40)};
const guard=(g,y,z,len,c)=>{B(g,.012,.012,len,0,y,z,c,40);B(g,.012,.032,.012,0,y+.016,z-len/2,c,40);B(g,.008,.026,.01,0,y+.02,z-.005,0x0a0a0a,60)};

const BLD=[
// ---------- 0: الرشاش (كاربين بمنظار هولوغرافي) ----------
g=>{const M=0x1b1d20,P=0x25282b,T=0x30343a;
B(g,.072,.09,.36,0,0,0,M,70);B(g,.068,.082,.24,0,-.075,.06,P,40);
Z(g,.046,.046,.3,0,-.002,-.32,P,35);for(let i=0;i<5;i++)Z(g,.049,.049,.01,0,-.002,-.2-i*.055,M,60);
for(let i=0;i<4;i++){B(g,.006,.02,.03,.046,0,-.23-i*.06,0x080808,10);B(g,.006,.02,.03,-.046,0,-.23-i*.06,0x080808,10)}
Z(g,.011,.011,.08,0,0,-.47,0x0e0e0e,90);Z(g,.02,.02,.06,0,0,-.48,M,80);for(let i=0;i<3;i++)B(g,.044,.006,.012,0,0,-.465-i*.017,0x050505,10);
B(g,.034,.04,.04,0,.05,-.44,M,60);B(g,.006,.042,.006,0,.09,-.44,0x0a0a0a,60);B(g,.004,.04,.012,.014,.085,-.44,M,60);B(g,.004,.04,.012,-.014,.085,-.44,M,60);
B(g,.032,.014,.5,0,.052,-.17,M,50);teeth(g,16,-.4,.03,.06,T);
// منظار هولوغرافي
B(g,.05,.014,.1,0,.066,-.02,T,50);B(g,.007,.056,.085,.029,.1,-.02,M,70);B(g,.007,.056,.085,-.029,.1,-.02,M,70);B(g,.066,.012,.085,0,.13,-.02,M,70);B(g,.05,.01,.085,0,.076,-.02,P,60);
B(g,.052,.044,.003,0,.101,-.045,glassM(0x88b8c8,.35,0x0a1a20));B(g,.005,.005,.002,0,.101,-.047,new THREE.MeshBasicMaterial({color:0xff2a2a}));
B(g,.034,.012,.05,0,.05,.14,M,60);B(g,.05,.014,.014,0,.052,.15,P,40);B(g,.004,.03,.07,.038,.012,0,0x050505,10);
B(g,.05,.04,.08,0,-.125,0,P,40);B(g,.048,.14,.07,0,-.2,-.01,M,30,.12);B(g,.05,.004,.072,0,-.17,-.006,P,30,.12);B(g,.05,.004,.072,0,-.2,-.012,P,30,.12);B(g,.052,.012,.078,0,-.272,-.019,P,30,.12);
B(g,.044,.11,.058,0,-.16,.12,P,20,-.32);guard(g,-.115,.062,.09,M);
Z(g,.024,.022,.22,0,0,.3,M,40);B(g,.056,.1,.15,0,-.025,.33,P,30);B(g,.05,.03,.14,0,.03,.33,P,30);B(g,.058,.11,.012,0,-.025,.41,0x0c0c0c,10);
arms(g,[.0,-.15,.125],[-.015,-.075,-.3],[.04,-.3,.72],[-.3,-.42,.55])},

// ---------- 1: القناصة (منظار زيتوني بعدسة حمرا) ----------
g=>{const M=0x17191c,P=0x232629,OL=0x5d6e28;
B(g,.065,.09,.34,0,0,0,M,70);B(g,.03,.012,.3,0,.052,0,M,50);teeth(g,10,-.13,.028,.06,P);
Z(g,.016,.013,.35,0,0,-.345,0x101112,90);Z(g,.027,.027,.22,0,0,-.28,P,40);for(let i=0;i<4;i++){B(g,.006,.016,.03,.028,0,-.2-i*.045,0x050505,10);B(g,.006,.016,.03,-.028,0,-.2-i*.045,0x050505,10)}
Z(g,.022,.022,.1,0,0,-.55,M,80);for(let i=0;i<3;i++)B(g,.03,.008,.012,0,.02,-.52-i*.025,0x050505,10);
// المنظار
Z(g,.034,.034,.34,0,.122,-.02,OL,25);Z(g,.034,.058,.08,0,.122,-.23,0x1c1f1a,40);Z(g,.062,.062,.02,0,.122,-.275,0x0d0e0d,60);
Z(g,.05,.05,.006,0,.122,-.286,glassM(0xc0321e,.92,0x5a1208));B(g,.014,.006,.002,-.018,.14,-.2905,new THREE.MeshBasicMaterial({color:0xffd9b0,transparent:true,opacity:.7}));
Z(g,.046,.036,.07,0,.122,.17,0x1c1f1a,40);Z(g,.036,.036,.004,0,.122,.207,glassM(0x1a3a48,.9,0x040c10));
YC(g,.014,.03,0,.158,-.02,OL,30);XC(g,.014,.03,.05,.122,-.02,OL,30);
B(g,.05,.04,.035,0,.085,-.12,M,60);B(g,.05,.04,.035,0,.085,.06,M,60);B(g,.07,.012,.04,0,.103,-.12,P,40);B(g,.07,.012,.04,0,.103,.06,P,40);
// الترباس
XC(g,.007,.08,.075,.0,.07,M,80);SP(g,.018,.12,.0,.07,0x0e0e0e,60);B(g,.004,.028,.08,.034,.012,.04,0x050505,10);
B(g,.05,.09,.1,0,-.115,.04,M,40);B(g,.052,.01,.104,0,-.162,.04,P,30);
B(g,.044,.11,.058,0,-.12,.17,P,20,-.3);guard(g,-.09,.1,.1,M);
B(g,.058,.12,.26,0,-.045,.28,P,30);B(g,.052,.035,.14,0,.03,.33,P,30);B(g,.06,.13,.014,0,-.045,.41,0x0c0c0c,10);
B(g,.05,.02,.02,0,-.03,-.22,M,60);B(g,.008,.008,.16,.022,-.035,-.3,M,60);B(g,.008,.008,.16,-.022,-.035,-.3,M,60);
arms(g,[.0,-.115,.17],[-.01,-.045,-.22],[.04,-.28,.72],[-.3,-.4,.5])},

// ---------- 2: المسدس ----------
g=>{const M=0x23272b,P=0x15171a;
B(g,.044,.052,.28,0,.012,-.04,M,90);for(let i=0;i<5;i++)B(g,.048,.044,.006,0,.012,.03+i*.014,P,40);for(let i=0;i<3;i++)B(g,.048,.044,.006,0,.012,-.14+i*.012,P,40);
B(g,.003,.025,.05,.023,.015,-.02,0x050505,10);Z(g,.012,.012,.03,0,.012,-.19,0x0e0e0e,90);
B(g,.008,.014,.01,0,.043,-.16,0x0a0a0a,60);B(g,.01,.014,.01,.014,.043,.09,0x0a0a0a,60);B(g,.01,.014,.01,-.014,.043,.09,0x0a0a0a,60);B(g,.01,.02,.012,0,.038,.105,M,60);
B(g,.038,.036,.2,0,-.026,-.02,P,40);B(g,.04,.02,.08,0,-.04,-.1,P,40);
B(g,.042,.115,.07,0,-.095,.065,P,20,-.18);B(g,.003,.09,.05,.022,-.095,.066,0x0a0a0a,10,-.18);B(g,.003,.09,.05,-.022,-.095,.066,0x0a0a0a,10,-.18);B(g,.046,.012,.074,0,-.155,.076,M,60,-.18);
guard(g,-.058,.0,.09,M);
arms(g,[.0,-.1,.08],[-.05,-.12,.04],[.04,-.28,.6],[-.3,-.4,.5])},

// ---------- 3: الشوزن (بامب) ----------
g=>{const M=0x1d2024,WD=0x5a4026;
B(g,.062,.085,.26,0,0,.1,M,60);Z(g,.02,.02,.56,0,.025,-.22,0x15171a,90);Z(g,.017,.017,.46,0,-.028,-.26,0x2a2d30,70);Z(g,.022,.022,.02,0,-.028,-.49,M,60);
B(g,.014,.008,.4,0,.047,-.22,M,70);SP(g,.007,0,.056,-.495,0xd9aa3a,100);
B(g,.07,.05,.18,0,-.035,-.24,WD,15);for(let i=0;i<5;i++)B(g,.072,.052,.006,0,-.035,-.3+i*.02,0x2a1d10,10);
B(g,.004,.03,.09,.032,.0,.08,0x050505,10);
for(let i=0;i<3;i++){XC(g,.011,.04,.062,.03-i*.026,.1,0xb8281c,40);XC(g,.012,.012,.086,.03-i*.026,.1,0xd9aa3a,100)}
guard(g,-.085,.1,.08,M);B(g,.056,.1,.2,0,-.02,.33,WD,15);B(g,.058,.1,.014,0,-.02,.43,0x0c0c0c,10);
arms(g,[.0,-.06,.22],[.0,-.07,-.24],[.04,-.28,.72],[-.3,-.4,.5])},

// ---------- 4: الرشاش الخفيف ----------
g=>{const M=0x1d2124,P=0x2a2f33,OD=0x3a4530;
B(g,.08,.1,.4,0,0,0,M,60);B(g,.074,.03,.3,0,.062,0,P,40);B(g,.028,.012,.32,0,.082,0,M,50);teeth(g,10,-.14,.03,.09,P);
B(g,.012,.05,.012,0,.1,-.1,M,60);B(g,.012,.05,.012,0,.1,.02,M,60);B(g,.016,.014,.16,0,.126,-.04,M,60);
Z(g,.04,.04,.26,0,0,-.3,P,35);for(let i=0;i<4;i++){B(g,.006,.024,.04,.042,0,-.2-i*.055,0x050505,10);B(g,.006,.024,.04,-.042,0,-.2-i*.055,0x050505,10)}
Z(g,.014,.014,.18,0,0,-.43,0x101112,90);Z(g,.021,.021,.06,0,0,-.48,M,80);Z(g,.01,.01,.3,0,.04,-.3,0x2a2d30,60);
B(g,.03,.03,.03,0,.03,-.45,M,60);B(g,.008,.04,.008,0,.06,-.45,0x0a0a0a,60);
B(g,.07,.02,.02,0,-.045,-.37,M,60);B(g,.01,.01,.2,.026,-.06,-.28,M,60);B(g,.01,.01,.2,-.026,-.06,-.28,M,60);
B(g,.1,.14,.16,-.065,-.12,.02,OD,20);B(g,.102,.01,.162,-.065,-.05,.02,0x2c3524,20);B(g,.02,.03,.02,-.115,-.1,.02,0x9aa0a6,80);
for(let i=0;i<6;i++){const p=i/5;B(g,.012,.014,.04,-.07+.05*p,-.05+.07*p,.02,0xcaa24a,100,0,0,.75)}
B(g,.05,.04,.1,0,-.07,.04,M,50);B(g,.046,.12,.06,0,-.13,.15,P,20,-.3);guard(g,-.105,.09,.09,M);
B(g,.058,.11,.18,0,-.03,.32,P,30);B(g,.06,.11,.014,0,-.03,.42,0x0c0c0c,10);
arms(g,[.0,-.13,.15],[.0,-.08,-.28],[.04,-.3,.72],[-.3,-.42,.55])},

// ---------- 5: القاذف الصاروخي ----------
g=>{const OD=0x4f5d3a,M=0x1d2024,WD=0x6b4a26;
Z(g,.048,.048,.7,0,0,.02,OD,30);Z(g,.054,.054,.25,0,0,-.1,WD,15);Z(g,.057,.057,.012,0,0,-.22,M,60);Z(g,.057,.057,.012,0,0,.02,M,60);
Z(g,.078,.05,.07,0,0,.4,0x3a4530,30);
Z(g,.058,.058,.14,0,0,-.4,0x3a4530,30);Z(g,.06,.06,.012,0,0,-.47,0xb8442a,40);Z(g,.06,.004,.15,0,0,-.545,0x2b2f2a,40);
B(g,.02,.03,.05,-.055,.05,0,M,60);Z(g,.018,.018,.14,-.055,.075,-.02,M,60);Z(g,.016,.016,.004,-.055,.075,-.091,glassM(0x4a90c8,.8,0x08202e));
B(g,.006,.04,.006,0,.06,-.12,M,60);B(g,.014,.03,.01,0,.058,.1,M,60);
B(g,.042,.12,.055,0,-.1,.14,M,20,-.25);guard(g,-.065,.1,.08,M);B(g,.04,.1,.05,0,-.09,-.12,M,20);
arms(g,[.0,-.11,.14],[.0,-.1,-.12],[.04,-.28,.72],[-.3,-.4,.5])}
];
for(let i=0;i<6;i++){const g=new THREE.Group();BLD[i](g);g.visible=false;gun.add(g);GM.push(g)}
}

gun.position.set(.24,-.24,-.55);const fLight=new THREE.PointLight(0xffb040,0,8);fLight.position.set(0,0,-.6);gun.add(fLight);
const fl=new THREE.Mesh(new THREE.SphereGeometry(.07,8,8),new THREE.MeshBasicMaterial({color:0xffc233}));fl.position.set(0,0,-.5);fl.visible=false;gun.add(fl);
const mzS=new THREE.Sprite(new THREE.SpriteMaterial({map:glT,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));mzS.scale.set(.5,.5,1);mzS.visible=false;gun.add(mzS);
const KM=new THREE.Group();bp(KM,.035,.05,.17,0,-.02,.06,0x2a1d12,20);bp(KM,.075,.022,.03,0,-.01,-.04,0x8a8f94,80);bp(KM,.014,.075,.3,0,.005,-.21,0xd5dade,140);KM.rotation.set(.15,.12,0);KM.position.set(-.05,-.02,-.1);KM.visible=false;gun.add(KM);let knT=0;
// state
let st='menu',hp,wave,kills,w,ammo,res,lastBy,cd,rl,zoom,E=[],spawnQ,banT,yaw,pitch,kick,fireHeld,fireEdge,hitT=0,pos={x:0,z:0},flT=0;
function camo(a,b,c){const z=256,cv=document.createElement('canvas');cv.width=cv.height=z;const x=cv.getContext('2d');x.fillStyle=a;x.fillRect(0,0,z,z);const cols=[b,c,a,b];for(let i=0;i<70;i++){x.fillStyle=cols[i%4];const px=Math.random()*z,py=Math.random()*z,rx=14+Math.random()*34,ry=9+Math.random()*22,rot=Math.random()*3.14;for(const ox of[-z,0,z])for(const oy of[-z,0,z]){x.beginPath();x.ellipse(px+ox,py+oy,rx,ry,rot,0,6.283);x.fill()}}for(let i=0;i<z;i+=3){x.fillStyle='rgba(0,0,0,.09)';x.fillRect(i,0,1,z);x.fillRect(0,i,z,1)}for(let i=1;i<z;i+=3){x.fillStyle='rgba(255,255,255,.035)';x.fillRect(i,0,1,z);x.fillRect(0,i,z,1)}for(let i=0;i<1800;i++){x.fillStyle='rgba(0,0,0,'+Math.random()*.14+')';x.fillRect(Math.random()*z,Math.random()*z,1,1)}const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
const ECAMO=[camo('#3f4631','#262b1e','#58583a'),camo('#6e6246','#4f4530','#85774f'),camo('#3e4246','#26292c','#585c60')],ALCAMO=camo('#35618f','#234367','#5b86b3');
const MGC={},GG={};
// ===================== شخصيات بجرافيكس أقرب للواقعية =====================
// ترتيب الأجزاء ثابت (الباقي من اللعبة معتمد عليه): 0 جذع · 1 حزام · 2،3 رجلين · 4،5 دراعين · 6 راس · 7 غطاء الراس · 8 السلاح
// 9 الصدرية · 10 الشنطة · 11 إكسسوار الوش · 12،13 جيوب · 14 شريط الفريق · 15 ماسورة · 16 قمة الخوذة · بعدها جوانتي/بوت/ركبة/عدة
const N_MASK='المقنّع',N_BEAR='الدب',N_LAYLA='ليلى',N_AZ='عزّام',N_HAM='حمدان',N_SINAN='سنان';
const SKN=[0xe0b394,0xc99572,0xa8714e,0x7d4c32,0x5a3826],HRC=[0x14100c,0x2a1c12,0x3e2a18,0x6b5a45,0x8a8a8a];
// الشخصيات الخمسة المؤلَّفة + المقنّع (hp = صحة مخصصة لو محتاجة، sx/sy/sz = البنية الجسمانية)
const CHR={};
CHR[N_MASK]={id:'mask',hp:6,sk:0x9c6a4c,mask:1,hg:'helmet',hgc:0x17191c,uni:0x1b1d20,vc:0x2a2d31,gl:0x0c0d0f,acc:'skull',nvg:1,sx:1.04,sy:1.03,sz:1.04};
CHR[N_BEAR]={id:'bear',hp:7,sk:0xb27a58,bald:1,beard:0x17120e,hair:0x17120e,hg:'none',uni:0x434d33,vc:0x33372c,gl:0x1d1b19,acc:'headset',belt:1,lmg:1,sx:1.2,sy:1.07,sz:1.2};
CHR[N_LAYLA]={id:'layla',sk:0xcb956f,hair:0x1a110c,pony:1,hg:'cap',hgc:0x2d3945,uni:0x2e3944,vc:0x23292f,gl:0x1b1b1b,acc:'none',nopack:1,sx:.88,sy:.97,sz:.9};
CHR[N_AZ]={id:'azzam',sk:0xb98563,hair:0x8a8a8a,beard:0x8a8a8a,hg:'boonie',hgc:0x5a6140,uni:0x5d6340,vc:0x484c39,gl:0x66563a,acc:'none',sx:1,sy:1.03,sz:1};
CHR[N_HAM]={id:'hamdan',sk:0x8a5a3c,hair:0x120d0a,mus:1,hg:'shemagh',hgc:0xcdb98f,uni:0x9d8860,vc:0x6d5d42,gl:0x4a3d2b,acc:'aviator',nopack:1,sx:1,sy:1,sz:1};
CHR[N_SINAN]={id:'sinan',sk:0xe3b999,hair:0x2a1a10,hg:'beret',hgc:0x6e1f24,uni:0x4a4f43,vc:0x5a5f52,gl:0x2a2a2a,acc:'glasses',med:1,sx:.95,sy:1,sz:.95};
const Bx=(a,b,c)=>new THREE.BoxGeometry(a,b,c),Cy=(r1,r2,h,n)=>new THREE.CylinderGeometry(r1,r2,h,n||10),Sp=(r,sx,sy,sz,w,h)=>{const g=new THREE.SphereGeometry(r,w||10,h||8);g.scale(sx||1,sy||1,sz||1);return g};
const shd=(h,k)=>{const c=new THREE.Color(h);c.multiplyScalar(k);return c.getHex()};
// دمج مجسمات بألوان رؤوس (vertex colors) + تظليل ثابت خفيف من اتجاه السطح (أعمق تحت وأفتح فوق) — أخف على الموبايل
function mgx(key,mkItems){return MGC[key]||(MGC[key]=(()=>{const items=mkItems(),P=[],N=[],C=[];for(const it of items){const ge=it[0].clone();ge.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(it[2]||0,it[3]||0,it[4]||0),new THREE.Quaternion().setFromEuler(new THREE.Euler(it[5]||0,it[6]||0,it[7]||0)),new THREE.Vector3(1,1,1)));const ng=ge.index?ge.toNonIndexed():ge,pa=ng.attributes.position.array,na=ng.attributes.normal.array,cl=new THREE.Color(it[1]);for(let i=0;i<pa.length;i++){P.push(pa[i]);N.push(na[i])}for(let i=0;i<pa.length/3;i++){const k=.82+.18*(na[i*3+1]*.5+.5);C.push(cl.r*k,cl.g*k,cl.b*k)}it[0].dispose();ge.dispose()}const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(P,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));r.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return r})())}
// نسيج قماش مشترك (تشابك خيوط خفيف) للأزياء الملوّنة والقبعات
const FAB=(()=>{const z=64,cv=document.createElement('canvas');cv.width=cv.height=z;const x=cv.getContext('2d');x.fillStyle='#dcdcdc';x.fillRect(0,0,z,z);for(let i=0;i<z;i+=2){x.fillStyle='rgba(0,0,0,.10)';x.fillRect(i,0,1,z);x.fillRect(0,i,z,1)}for(let i=0;i<500;i++){x.fillStyle='rgba('+(i%2?'255,255,255':'0,0,0')+','+Math.random()*.08+')';x.fillRect(Math.random()*z,Math.random()*z,1,1)}const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t})();
// نسيج قناع الجمجمة للمقنّع
const SKT=(()=>{const w=128,h=96,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d'),bk='#0d0d0e',bn='#e6e2d6';x.fillStyle=bk;x.fillRect(0,0,w,h);
x.fillStyle=bn;x.beginPath();x.ellipse(w/2,26,42,22,0,0,6.283);x.fill();
x.fillStyle=bk;x.beginPath();x.moveTo(w/2,14);x.lineTo(w/2-9,40);x.lineTo(w/2-3,36);x.lineTo(w/2,42);x.lineTo(w/2+3,36);x.lineTo(w/2+9,40);x.closePath();x.fill();
x.fillStyle=bn;x.fillRect(w/2-31,48,62,26);x.fillStyle=bk;for(let i=0;i<=8;i++)x.fillRect(w/2-31+i*7.75-1,48,2,26);x.fillRect(w/2-31,60,62,2.5);
x.fillStyle=bk;x.fillRect(w/2-38,44,8,34);x.fillRect(w/2+30,44,8,34);
for(let i=0;i<700;i++){x.fillStyle='rgba(0,0,0,'+Math.random()*.25+')';x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1)}
const t=new THREE.CanvasTexture(cv);t.anisotropy=4;return t})();
// ---- موديلات الأسلحة (حسب نوع السلاح اللي مع العدو) ----
function gunItems(wp){const k=0x1a1a1a,d=0x111111,m=0x2a2a2a;
if(wp=='AK-47'){const wd=0x6b4326;return[[Bx(.07,.1,.4),k,0,0,-.08],[Bx(.062,.075,.3),wd,0,-.012,.27],[Bx(.056,.1,.24),wd,0,-.025,-.43,.06,0,0],[Bx(.04,.14,.07),d,0,-.13,.04,.28,0,0],[Bx(.04,.12,.07),d,0,-.25,.1,.62,0,0],[Cy(.017,.017,.3,6),m,0,.06,.27,1.5708,0,0],[Bx(.012,.055,.012),d,0,.085,.42],[Bx(.03,.035,.02),d,0,.065,-.1],[Bx(.04,.1,.05),wd,0,-.1,-.2,-.25,0,0]]}
if(wp=='M4A1'){return[[Bx(.07,.11,.4),k,0,0,-.08],[Bx(.062,.075,.28),0x232323,0,-.005,.26],[Bx(.04,.016,.42),d,0,.063,.04],[Bx(.04,.2,.075),d,0,-.15,-.02,.08,0,0],[Bx(.05,.1,.26),0x222222,0,-.015,-.46],[Cy(.024,.024,.26,8),m,0,.005,-.38,1.5708,0,0],[Bx(.04,.12,.05),d,0,-.11,-.2,-.3,0,0],[Bx(.012,.07,.012),d,0,.06,.4],[Bx(.03,.04,.022),d,0,.085,-.14],[Bx(.05,.04,.1),m,0,.045,.03]]}
if(wp=='Vector SMG'){return[[Bx(.08,.13,.3),0x2a2a2a,0,0,-.04],[Bx(.07,.09,.13),d,0,-.005,.2],[Bx(.055,.22,.075),k,0,-.17,-.03,.05,0,0],[Bx(.035,.1,.04),d,0,-.1,.2,.25,0,0],[Bx(.04,.07,.2),k,0,.0,-.31],[Bx(.04,.015,.3),d,0,.073,-.03],[Bx(.03,.02,.03),d,0,.09,.1]]}
return[[Bx(.065,.1,.36),0x161616,0,0,-.1],[Bx(.075,.09,.24),0x1f1f1f,0,-.005,.22],[Bx(.035,.18,.06),k,0,-.14,-.03,.26,0,0],[Bx(.04,.09,.22),k,0,-.01,-.38],[Bx(.025,.04,.025),d,0,.07,.34],[Bx(.035,.035,.035),d,0,.065,-.2],[Bx(.045,.1,.05),d,0,-.09,-.15,-.15,0,0]]}
// ---- الوش والرأس ----
function headItems(c){const ms=c.mask,K=c.sk,S=ms?0x141516:K,hr=c.hair==null?0x1a1410:c.hair,it=[];
it.push([Sp(.165,.94,1.08,1.02,12,10),S,0,0,0],[Sp(.12,.96,.85,.98,10,8),S,0,-.1,.025],[Cy(.068,.082,.17,8),K,0,-.215,-.01],[Sp(.03,.55,1,.8,6,5),K,-.158,-.005,0],[Sp(.03,.55,1,.8,6,5),K,.158,-.005,0]);
if(!ms){it.push([Bx(.03,.062,.045),K,0,-.012,.158],[Bx(.04,.02,.03),K,0,-.045,.162],[Bx(.062,.011,.012),0x6e2f2a,0,-.088,.152]);
for(const s of[-1,1])it.push([Bx(.044,.02,.012),0xf1ece4,s*.058,.03,.152],[Bx(.02,.02,.014),0x2a1b10,s*.058,.03,.158],[Bx(.06,.013,.016),hr,s*.058,.062,.156,0,0,s*.14]);
if(c.mus)it.push([Bx(.1,.022,.026),hr,0,-.063,.158]);
if(c.beard!=null)it.push([Sp(.128,1,.78,.92,10,8),c.beard,0,-.105,.035],[Bx(.1,.02,.026),c.beard,0,-.065,.158])}
else it.push([Bx(.15,.05,.03),K,0,.03,.15],[Bx(.04,.02,.01),0xf1ece4,-.04,.03,.168],[Bx(.04,.02,.01),0xf1ece4,.04,.03,.168],[Bx(.016,.016,.012),0x120c08,-.04,.03,.174],[Bx(.016,.016,.012),0x120c08,.04,.03,.174]);
if(!c.bald&&!ms&&c.hair!=null){const hg=new THREE.SphereGeometry(.172,12,6,0,6.283,0,1.15);hg.scale(.95,1.05,1.05);it.push([hg,hr,0,.02,-.005])}
if(c.pony)it.push([Sp(.05,1,1.2,1,8,6),hr,0,.02,-.19],[Cy(.026,.012,.22,6),hr,0,-.1,-.215,.25,0,0]);
return it}
// غطاء الراس (الجزء 7)
function headgear(c,hc){const col=c.hgc;
if(c.hg=='none')return{geo:Bx(.001,.001,.001),y:1.8,mt:new THREE.MeshLambertMaterial({color:0})};
if(c.hg=='beret')return{geo:GG['bret']||(GG['bret']=(()=>{const g=new THREE.SphereGeometry(.2,14,8,0,6.283,0,1.5708);g.scale(1.1,.5,1.14);return g})()),y:1.9,rz:.12,px:-.025,mt:new THREE.MeshLambertMaterial({color:col,map:FAB})};
if(c.hg=='cap')return{geo:mgx('cap'+col,()=>{const g=new THREE.SphereGeometry(.188,14,8,0,6.283,0,1.5708);g.scale(1,.9,1.08);return[[g,col,0,0,0],[Bx(.3,.014,.16),shd(col,.9),0,-.005,.2,.12,0,0],[Cy(.19,.19,.03,14),shd(col,.8),0,-.01,0]]}),y:1.9,mt:new THREE.MeshLambertMaterial({vertexColors:true})};
if(c.hg=='boonie')return{geo:mgx('boon'+col,()=>{const g=new THREE.SphereGeometry(.185,14,8,0,6.283,0,1.5708);g.scale(1,.8,1.05);return[[g,col,0,0,0],[Cy(.31,.31,.014,20),shd(col,.92),0,-.006,0],[Cy(.19,.19,.04,16),shd(col,.7),0,.005,0]]}),y:1.9,mt:new THREE.MeshLambertMaterial({vertexColors:true})};
if(c.hg=='shemagh')return{geo:mgx('shem'+col,()=>{const g=new THREE.SphereGeometry(.188,14,10,1.5708+.95,6.283-1.9,0,2.0);g.scale(1,1.05,1.08);const t=new THREE.TorusGeometry(.176,.014,6,18);t.rotateX(1.5708);return[[g,col,0,0,0],[t,0x16130f,0,.06,.0],[Cy(.14,.165,.2,12),shd(col,.92),0,-.26,-.01],[Bx(.34,.03,.03),shd(col,.8),0,-.2,.14]]}),y:1.9,mt:new THREE.MeshLambertMaterial({vertexColors:true})};
return{geo:GG.helm||(GG.helm=(()=>{const ge=new THREE.SphereGeometry(.215,16,8,0,Math.PI*2,0,Math.PI/2);ge.scale(1,.95,1.12);return ge})()),y:1.86,mt:new THREE.MeshPhongMaterial({color:col,shininess:45,specular:0x3a3a3a}),helm:1}}
// إكسسوار الوش (الجزء 11)
function accessory(c){const a=c.acc;
if(a=='skull'){const g=new THREE.CylinderGeometry(.168,.168,.12,14,1,true,-.95,1.9);g.scale(.96,1,1.01);return{geo:g,y:1.76,mt:new THREE.MeshLambertMaterial({map:SKT})}}
if(a=='headset')return{geo:mgx('hset',()=>{const t=new THREE.TorusGeometry(.19,.014,6,16,3.1416);return[[Cy(.05,.05,.05,10),0x1a1a1a,-.19,-.04,0,0,0,1.5708],[Cy(.05,.05,.05,10),0x1a1a1a,.19,-.04,0,0,0,1.5708],[t,0x222222,0,-.02,0,0,0,0],[Cy(.007,.007,.2,5),0x111111,.18,-.1,.1,1.5708,.9,0],[Sp(.02,1,1,1,6,5),0x111111,.07,-.13,.19]]}),y:1.84,mt:new THREE.MeshLambertMaterial({vertexColors:true})};
if(a=='glasses')return{geo:mgx('gls',()=>[[Bx(.07,.05,.008),0x2c4757,-.058,0,0],[Bx(.07,.05,.008),0x2c4757,.058,0,0],[Bx(.08,.006,.01),0x0f0f10,-.058,.028,0],[Bx(.08,.006,.01),0x0f0f10,.058,.028,0],[Bx(.08,.006,.01),0x0f0f10,-.058,-.028,0],[Bx(.08,.006,.01),0x0f0f10,.058,-.028,0],[Bx(.016,.012,.01),0x0f0f10,0,.01,0],[Bx(.006,.012,.15),0x0f0f10,-.115,.012,-.075],[Bx(.006,.012,.15),0x0f0f10,.115,.012,-.075]]),y:1.85,pz:.165,mt:new THREE.MeshPhongMaterial({vertexColors:true,shininess:120,specular:0xbbddee})};
if(a=='aviator')return{geo:mgx('avi',()=>[[Bx(.085,.065,.008),0x26190d,-.058,-.005,0],[Bx(.085,.065,.008),0x26190d,.058,-.005,0],[Bx(.09,.007,.01),0xb89a4a,-.058,.03,0],[Bx(.09,.007,.01),0xb89a4a,.058,.03,0],[Bx(.02,.008,.01),0xb89a4a,0,.018,0],[Bx(.006,.012,.15),0xb89a4a,-.12,.015,-.075],[Bx(.006,.012,.15),0xb89a4a,.12,.015,-.075]]),y:1.85,pz:.165,mt:new THREE.MeshPhongMaterial({vertexColors:true,shininess:140,specular:0xffeecc})};
if(a=='gog')return{geo:GG.gog||(GG.gog=Bx(.3,.075,.05)),y:1.86,pz:.17,mt:new THREE.MeshPhongMaterial({color:0x0e2e38,shininess:120,specular:0x99ddee})};
return{geo:Bx(.001,.001,.001),y:1.8,mt:new THREE.MeshLambertMaterial({color:0})}}
// ---- عدّة إضافية مدمجة في مجسم واحد: كتافيات، مسدس، سكينة، تجهيزات الخوذة، شارة، شريط ذخيرة ----
function gearItems(c){const U=c.uni!=null?c.uni:0x353a2c,it=[];
for(const s of[-1,1])it.push([Sp(.1,1,.72,1.05,8,6),U,s*.38,1.6,0]);
it.push([Bx(.05,.22,.1),0x15171a,.31,.9,0],[Bx(.045,.07,.07),0x242424,.31,1.03,.02],[Bx(.025,.16,.02),0x2a2a2a,-.28,1.3,.27,0,0,.1]);
if(c.hg=='helmet')it.push([Bx(.11,.05,.05),0x15171a,0,2.0,.19],[Cy(.027,.03,.07,8),0x0b0c0d,-.03,1.99,.24,1.5708,0,0],[Cy(.027,.03,.07,8),0x0b0c0d,.03,1.99,.24,1.5708,0,0],[Bx(.02,.05,.15),0x1d1f22,-.205,1.88,0],[Bx(.02,.05,.15),0x1d1f22,.205,1.88,0],[Bx(.12,.05,.05),0x15171a,0,1.84,-.24]);
if(c.med)it.push([Bx(.11,.11,.01),0xeeeeee,0,1.46,.278],[Bx(.075,.02,.012),0xc0211f,0,1.46,.279],[Bx(.02,.075,.012),0xc0211f,0,1.46,.279]);
if(c.lmg)for(let i=0;i<9;i++)it.push([Bx(.035,.055,.035),0xb08a3a,-.2+i*.05,1.62-i*.058,.285,0,0,.75],[Bx(.036,.03,.036),0x2a2a2a,-.2+i*.05,1.585-i*.058,.285,0,0,.75]);
return it}
const boots=()=>mgx('boot',()=>[[Bx(.16,.12,.3),0x1a1511,0,.01,0],[Sp(.07,1.1,.7,1.2,8,6),0x14110f,0,-.01,.15],[Bx(.18,.035,.34),0x090807,0,-.075,.01],[Cy(.095,.1,.1,10),0x1a1511,0,.11,-.07],[Bx(.08,.02,.1),0x3a322a,0,.065,.07]]);
// صدرية بلوحات ومولّي وجيوب ذخيرة
const vestI=c=>[[Bx(.66,.46,.42),c.vc,0,0,0],[Bx(.42,.34,.07),shd(c.vc,.78),0,.03,.235],[Bx(.4,.3,.05),shd(c.vc,.78),0,.03,-.23],[Bx(.7,.08,.46),shd(c.vc,.7),0,-.2,0],[Bx(.1,.14,.07),shd(c.vc,1.12),-.15,-.12,.285],[Bx(.1,.14,.07),shd(c.vc,1.12),0,-.12,.285],[Bx(.1,.14,.07),shd(c.vc,1.12),.15,-.12,.285],[Bx(.1,.05,.46),0x111315,-.2,.25,0],[Bx(.1,.05,.46),0x111315,.2,.25,0],[Bx(.38,.012,.01),0x0d0e0f,0,.13,.275],[Bx(.38,.012,.01),0x0d0e0f,0,.18,.275],[Bx(.05,.13,.05),0x15171a,-.24,.2,.16],[Cy(.007,.005,.2,5),0x111111,-.24,.37,.16],[Bx(.3,.06,.1),shd(c.vc,.7),0,.26,-.02]];

function mk(x,z,nm){const g=new THREE.Group(),nm2=nm||((typeof TD!='undefined'&&!TD&&Math.random()<.14)?[N_MASK,N_BEAR,N_LAYLA][Math.random()*3|0]:NM[nmI++%NM.length]),o={g,nm:nm2,wp:WPN[Math.random()*WPN.length|0],hp:4,cd:1.5+Math.random()*2,parts:[],t:Math.random()*6,fl:0};g.rotation.order='YXZ';
const add=(geo,c,y,hd,px,pz,mt)=>{const m=new THREE.Mesh(geo,mt||mat(c));m.position.set(px||0,y,pz||0);m.castShadow=true;m.userData.en=o;if(hd)m.userData.head=1;g.add(m);o.parts.push(m)};
const R=CHR[nm2],vcs=[0x1a1d20,0x2b2f26,0x3a3a34],hcs=[0x3a4030,0x2f3430,0x4a4a3c,0x23272b],hr=HRC[Math.random()*5|0],bd=Math.random()<.35,
c=R||{id:'g',sk:SKN[Math.random()*5|0],hair:hr,beard:bd?hr:null,hg:'helmet',hgc:hcs[Math.random()*4|0],uni:null,vc:vcs[Math.random()*3|0],gl:0x15171a,acc:['gog','gog','gog','glasses','aviator'][Math.random()*5|0]},
cm=ECAMO[Math.random()*3|0],cmat=()=>c.uni!=null?new THREE.MeshLambertMaterial({color:c.uni,map:FAB}):new THREE.MeshLambertMaterial({map:cm}),
vp_=()=>new THREE.MeshPhongMaterial({vertexColors:true,shininess:60,specular:0x444444}),vm_=()=>new THREE.MeshLambertMaterial({vertexColors:true}),
sc=(ge,x,y,z)=>{ge.scale(x,y,z);return ge},tiny=()=>Bx(.001,.001,.001);
// 0 الجذع · 1 الحزام · 2،3 الرجلين · 4،5 الدراعين
add(GG.torso||(GG.torso=sc(Cy(.34,.27,.8,16),1,1,.6)),0,1.25,0,0,0,cmat());
add(GG.belt||(GG.belt=sc(Cy(.3,.3,.14,16),1,1,.66)),0x2a2a2a,.84);
add(GG.leg||(GG.leg=Cy(.13,.098,.78,12)),0,.4,0,-.15,0,cmat());add(GG.leg,0,.4,0,.15,0,cmat());
add(GG.arm||(GG.arm=Cy(.095,.072,.7,10)),0,1.2,0,-.4,0,cmat());add(GG.arm,0,1.2,0,.4,0,cmat());
// 6 الراس بملامح (عيون، حواجب، أنف، ودان، لحية/شنب، شعر) · 7 غطاء الراس · 8 السلاح
const hk='hd'+[c.id,c.sk,c.hair,c.beard,c.mus,c.bald,c.mask,c.pony].join('_');
add(mgx(hk,()=>headItems(c)),0,1.82,1,0,0,new THREE.MeshPhongMaterial({vertexColors:true,shininess:18,specular:0x2a1a12}));
const H=headgear(c);add(H.geo,0,H.y,1,H.px||0,0,H.mt);if(H.rz)o.parts[7].rotation.z=H.rz;
add(mgx('g_'+o.wp,()=>gunItems(o.wp)),0,1.2,0,.3,.35,vp_());
// 9 الصدرية · 10 الشنطة · 11 إكسسوار الوش
add(mgx('vest_'+c.vc,()=>vestI(c)),0,1.36,0,0,0,vm_());
if(c.nopack)add(tiny(),0,1.3,0,0,-.3,vm_());else add(mgx('pack_'+c.vc,()=>[[Bx(.44,.5,.2),shd(c.vc,.9),0,0,0],[Cy(.1,.1,.4,10),shd(c.vc,1.1),0,.3,0,0,0,1.5708],[Bx(.34,.18,.05),shd(c.vc,.7),0,-.08,-.12]]),0,1.3,0,0,-.3,vm_());
const A=accessory(c);add(A.geo,0,A.y,1,0,A.pz||0,A.mt);
// 12،13 جيوب الفخذ · 14 شريط الفريق · 15 ماسورة · 16 تثبيت النظارة الليلية
add(Bx(.12,.12,.08),shd(c.vc,.95),1.02,0,-.22,.2);add(Bx(.12,.12,.08),shd(c.vc,.95),1.02,0,.22,.2);
add(Bx(.68,.06,.44),0xd23a2a,1.6);
add(GG.brl||(GG.brl=(()=>{const ge=Cy(.022,.026,.5,8);ge.rotateX(Math.PI/2);return ge})()),0x111111,1.24,0,.3,.78);
if(H.helm)add(GG.nvm||(GG.nvm=Bx(.08,.05,.05)),0x15171a,2.02,1,0,.18);else add(tiny(),0,2,1,0,0,vm_());
const piv=(i,py)=>{const m=o.parts[i],p=new THREE.Group();p.position.set(m.position.x,py,m.position.z);m.position.set(0,m.position.y-py,0);g.add(p);p.add(m);return p};o.lL=piv(2,.79);o.lR=piv(3,.79);o.aL=piv(4,1.55);o.aR=piv(5,1.55);
const xt=(P,ge,col,x,y,z,mt)=>{const m=new THREE.Mesh(ge,mt||mat(col));m.position.set(x,y,z);m.castShadow=true;m.userData.en=o;P.add(m);o.parts.push(m)};
const glv=mgx('glv'+c.gl,()=>[[Bx(.1,.11,.075),c.gl,0,0,0],[Sp(.052,1.1,.8,1,8,6),shd(c.gl,1.2),0,-.07,0],[Bx(.03,.055,.05),c.gl,.055,.01,.04,0,0,-.3],[Bx(.105,.025,.08),shd(c.gl,.75),0,.06,0]]);
xt(o.aL,glv,0,0,-.77,0,vm_());xt(o.aR,glv,0,0,-.77,0,vm_());
xt(o.lL,boots(),0,0,-.73,.05,vm_());xt(o.lR,boots(),0,0,-.73,.05,vm_());
xt(o.lL,GG.kp||(GG.kp=Bx(.2,.15,.12)),0x1d2024,0,-.4,.11);xt(o.lR,GG.kp,0x1d2024,0,-.4,.11);
add(mgx('gear'+[c.id,c.uni,c.hg,c.med,c.lmg].join('_'),()=>gearItems(c)),0,0,0,0,0,vm_());
// البنية الجسمانية (عريض/نحيف/طويل) تتطبق على كل الأجزاء مرة واحدة
if(c.sx||c.sy||c.sz){const v=new THREE.Vector3(c.sx||1,c.sy||1,c.sz||1);g.children.forEach(ch=>{ch.position.multiply(v);ch.scale.multiply(v)})}
if(R&&R.hp)o.hp=R.hp;
o.mw=0;o.ph=Math.random()*6;o.ib=Math.random()*6;o.rk=0;o.hf=0;
g.position.set(x,0,z);S.add(g);E.push(o)}
function anim(o,dt,mv){o.mw+=((mv?1:0)-o.mw)*Math.min(1,dt*8);o.ph+=dt*7*o.mw;o.ib+=dt;o.rk=Math.max(0,o.rk-dt*7);o.hf=Math.max(0,o.hf-dt*6);const sw=Math.sin(o.ph)*.65*o.mw,g=o.g;o.lL.rotation.x=sw;o.lR.rotation.x=-sw;o.aL.rotation.x=-1.15+sw*.12+o.rk*.18;o.aR.rotation.x=-1.15-sw*.12+o.rk*.18;o.parts[8].position.z=.35-o.rk*.07;o.parts[15].position.z=.78-o.rk*.07;g.position.y=Math.abs(Math.sin(o.ph))*.06*o.mw;g.rotation.x=.1*o.mw-o.rk*.05-o.hf*.22;g.scale.y=1+Math.sin(o.ib*2)*.012*(1-o.mw)}
function deathAnim(o){const f=Math.min(1,o.dt/.5),e=1-Math.pow(1-f,3),g=o.g;g.rotation.x=-1.5*e;g.scale.y=1;g.position.y=Math.sin(f*Math.PI)*.12;if(o.lL){o.lL.rotation.x=.5*e;o.lR.rotation.x=-.3*e;o.aL.rotation.x=-1.15+1.55*e;o.aR.rotation.x=-1.15+1.9*e}if(o.dt>1.15){const a=Math.max(0,1-(o.dt-1.15)/.5);o.parts.forEach(p=>{p.material.transparent=true;p.material.opacity=a})}}
function banner(t){const b=$('bn');b.textContent=t;b.style.opacity=1;setTimeout(()=>b.style.opacity=0,1800)}
function nextWave(){wave++;spawnQ=4+wave*2;banT=0;banner('الموجة '+wave);if(wave>1){hp=Math.min(100,hp+20);ammo=W.map(x=>x.mag);res=W.map(x=>x.mag*5)}}
function start(){if(selectedWeapons.length<2)return;typeof applyAtt=='function'&&applyAtt();LD.length=0;selectedWeapons.forEach(k=>LD.push(WK.indexOf(k)));CT=selectedMode=='ctf'?1:0;TD=selectedMode!='waves';ctfClear();vm=0;loadMap(selectedMap);try{const d=document.documentElement;d.requestFullscreen&&d.requestFullscreen().catch(()=>{});screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}for(const e of E.concat(DD))S.remove(e.g);E=[];DD.length=0;for(const a of AL)S.remove(a.g);AL.length=0;at.length=0;mv=null;lk=null;jx=jy=0;jmpY=jmpV=0;setCrh(0);pXp=0;knT=0;KM.visible=false;$('js').style.display='none';hp=100;wave=0;kills=0;w=0;ammo=W.map(x=>x.mag);res=W.map(x=>x.mag*5);cd=0;rl=0;zoom=0;yaw=0;pitch=0;kick=0;fireHeld=0;fireEdge=0;pos={x:MP.s[0],z:MP.s[1]};st='play';
$('main-menu').classList.add('hidden');$('over').classList.add('hide');buildWs();setW(LD[0]);['tb','tw','mm','bt'].forEach(i=>{const e=$(i);if(e)e.style.display=TD?(i=='tb'||i=='bt'?'flex':'block'):'none'});$('top').style.display=TD?'none':'';$('over').querySelector('h1').textContent='انتهت المعركة';if(TD)tdmStart();else nextWave()}
function setW(i){if(vm)return;if(CT&&CF[1].c==='me'&&i!=2)return;w=i;zoom=0;rl=0;swT=.28;GM.forEach((g,k)=>g.visible=k==i);fl.position.z=W[i].fz;document.querySelectorAll('.wb').forEach(b=>b.classList.toggle('on',+b.dataset.i==i));$('bz').style.display=ZF[i]?'flex':'none';$('sc').style.display='none';gun.visible=true}
function reload(){if(vm||rl>0||ammo[w]==W[w].mag||res[w]<=0)return;rl=W[w].rl;zoom=0;$('sc').style.display='none';gun.visible=true}
const rc=new THREE.Raycaster();
const PT=[];
function spark(p,c,n,s){for(let i=0;i<(n||4);i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,.06),new THREE.MeshBasicMaterial({color:c||0xffd27a}));m.position.copy(p);m.v=new THREE.Vector3((Math.random()-.5)*(s||3),Math.random()*(s||3),(Math.random()-.5)*(s||3));m.l=.4;S.add(m);PT.push(m)}}
const DD=[];function tracer(a,b,c){const l=a.distanceTo(b);const m=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,1),new THREE.MeshBasicMaterial({color:c||0xffe08a,transparent:true,opacity:.8}));m.position.copy(a).lerp(b,.5);m.scale.z=l;m.lookAt(b);m.l=.07;S.add(m);PT.push(m)}
function dmgE(o,d,by,hs,wp){if(o.veh)return;o.hp-=d;o.fl=.1;o.hf=1;o.parts.forEach(p=>p.material.emissive.setHex(0x992211));if(o.hp<=0&&E.includes(o)){E.splice(E.indexOf(o),1);kills++;stat(o.nm,1).d++;if(by){stat(by.nm,0).k++;kill(by.nm,by.wp||'رشاش',o.nm,0)}else{pk++;kill('أنت',wp||W[w].s,o.nm,0);const kn=wp=='سكين',pt=kn?30:hs?15:10;pXp+=pt;xp(kn?'+30 سكين':hs?'+15 رأس':'+10');res[w]=Math.min(res[w]+Math.ceil(W[w].mag/2),W[w].mag*8)}if(CT)ctfLose(o);o.dt=0;DD.push(o);spark(o.g.position.clone().setY(1.3),0xb02020,10,4)}}
function boom(p,X){spark(p,0xff8a2a,24,9);const f=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),new THREE.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.7}));f.position.copy(p);f.l=.35;f.big=1;S.add(f);PT.push(f);
for(let i=0;i<7;i++){const s=new THREE.Mesh(smG,new THREE.MeshBasicMaterial({color:0x4a4640,transparent:true,opacity:.45,depthWrite:false}));s.position.set(p.x+(Math.random()-.5)*2.2,p.y+Math.random()*.8,p.z+(Math.random()-.5)*2.2);s.v=new THREE.Vector3((Math.random()-.5)*.8,1.2+Math.random()*1.4,(Math.random()-.5)*.8);s.sm=1;s.l=s.L=1.1+Math.random()*.7;s.s0=.8+Math.random()*.7;s.scale.setScalar(s.s0);S.add(s);PT.push(s)}
for(const e of E.slice()){const d=e.g.position.distanceTo(p);if(d<X.splash){dmgE(e,X.dmg*(1-d/X.splash)*1.5+1,0,0,X.nm);hitT=.15;$('hm').style.opacity=1}}
const dp=Math.hypot(pos.x-p.x,pos.z-p.z);if(dp<4)hurt(20*(1-dp/4));vehHit(p,X)}
function stab(){if(st!='play'||dead||vm||cd>0)return;if(zoom){zoom=0;$('sc').style.display='none';gun.visible=true}cd=.55;knT=.34;kick=-1.5;GM.forEach(g=>g.visible=false);KM.visible=true;let b=null,bd=1e9;const fx=-Math.sin(yaw),fz=-Math.cos(yaw);for(const e of E){const dx=e.g.position.x-pos.x,dz=e.g.position.z-pos.z,d=Math.hypot(dx,dz);if(d>2.6||d>=bd||(dx*fx+dz*fz)/(d||1)<.55)continue;rc.set(new THREE.Vector3(pos.x,1.2,pos.z),new THREE.Vector3(dx,0,dz).normalize());const h=rc.intersectObjects(OM)[0];if(h&&h.distance<d)continue;b=e;bd=d}if(b){dmgE(b,9,0,0,'سكين');hitT=.15;$('hm').style.opacity=1}}
function shoot(){if(ammo[w]<=0){reload();return}
const X=W[w];ammo[w]--;cd=X.rate;if(w!=5)casing();kick=((w==1||w==3||w==5)?.4:.12)*(X.kk||1);flT=.05;fl.visible=true;mzS.visible=true;mzS.position.copy(fl.position);mzS.scale.setScalar((.35+Math.random()*.35)*(X.fl||1));fl.scale.setScalar((.8+Math.random()*1.2)*(X.fl||1));fLight.intensity=2.5*(X.fl||1);
const tg=OM.concat(...E.map(e=>e.parts)),sp0=(w==1||zoom)?0:(X.spr||.01);let hit=false;
for(let p=0;p<(X.pel||1);p++){const h=trace(tg,w,(Math.random()-.5)*2*sp0,(Math.random()-.5)*2*sp0);
if(h){const o0=h.object.userData.en;if(!X.splash)spark(h.point,o0?0xb02418:0xcfc8b8,o0?5:6,o0?3:2.2);if(!o0&&!X.splash)decal(h);tracer(gun.localToWorld(new THREE.Vector3(0,0,X.fz)),h.point);const o=h.object.userData.en;if(X.splash){const pp=h.point.clone(),dl=C.position.distanceTo(pp)/BAL[w].v*1000;setTimeout(()=>{if(st=='play')boom(pp,X)},dl)}else if(o){dmgE(o,X.dmg*(h.object.userData.head?(X.hs||2.5):1),0,h.object.userData.head);hit=true}}}
if(hit){hitT=.15;$('hm').style.opacity=1}
if(ammo[w]<=0)reload()}
function hurt(d,s){if(vm){if(s)vehDmg(vm.v,1/VBUL);return}if(iv>0)return;if(s)lastBy=s;hp-=d;hT=0;shk=Math.min(1,shk+d/20+.3);dArc(s);$('dm').style.opacity=.45;setTimeout(()=>$('dm').style.opacity=0,200);try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}}
// input
let mv=null,lk=null,jx=0,jy=0;const keys={};
const onBtn=t=>t.closest&&t.closest('.b,.nt');
document.addEventListener('touchstart',e=>{if(st!='play')return;for(const t of e.changedTouches){if(onBtn(t.target))continue;
if(t.clientX<innerWidth/2&&!mv){mv={id:t.identifier,ox:t.clientX,oy:t.clientY};const j=$('js');j.style.display='block';j.style.left=t.clientX+'px';j.style.top=t.clientY+'px'}
else if(!lk)lk={id:t.identifier,x:t.clientX,y:t.clientY}}},{passive:true});
document.addEventListener('touchmove',e=>{if(st!='play')return;e.preventDefault();for(const t of e.changedTouches){
if(mv&&t.identifier==mv.id){let dx=t.clientX-mv.ox,dy=t.clientY-mv.oy;const m=Math.hypot(dx,dy),r=55;if(m>r){dx*=r/m;dy*=r/m}jx=dx/r;jy=dy/r;$('jk').style.transform='translate('+dx+'px,'+dy+'px)'}
if(lk&&t.identifier==lk.id){const s=zoom?(SS[w]||.0011):.005;if(!(vm&&vm.mode=='drive'))yaw-=(t.clientX-lk.x)*s;pitch=Math.max(-1.3,Math.min(1.3,pitch-(t.clientY-lk.y)*s));lk.x=t.clientX;lk.y=t.clientY}}},{passive:false});
const te=e=>{for(const t of e.changedTouches){if(mv&&t.identifier==mv.id){mv=null;jx=jy=0;$('js').style.display='none';$('jk').style.transform=''}if(lk&&t.identifier==lk.id)lk=null}};
document.addEventListener('touchend',te);document.addEventListener('touchcancel',te);
function btn(id,dn,up){const b=$(id);if(!b)return;b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();dn()},{passive:false});b.addEventListener('touchend',e=>{e.preventDefault();up&&up()},{passive:false});b.addEventListener('touchcancel',()=>up&&up());b.addEventListener('mousedown',dn);b.addEventListener('mouseup',()=>up&&up())}
btn('bf',()=>{fireHeld=1;fireEdge=1},()=>fireHeld=0);
const LD=[];
function buildWs(){$('ws').innerHTML='';LD.forEach(i=>{const b=document.createElement('div');b.className='b wb';b.dataset.i=i;b.textContent=W[i].s;$('ws').appendChild(b);b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();if(st=='play')setW(i)},{passive:false});b.addEventListener('mousedown',()=>{if(st=='play')setW(i)})})}
const WK=['rifle','sniper','pistol','shotgun','lmg','rpg'];
btn('br',()=>{if(st=='play')reload()});
btn('bz',()=>{if(!vm&&ZF[w]&&rl<=0){zoom=1-zoom;$('sc').className='s'+w+(ZR[w]?' rd':'');$('sc').style.display=zoom?'block':'none';gun.visible=!zoom}});
let jmpY=0,jmpV=0,crh=0,pXp=0,crhV=0,swT=0;
function setCrh(v){crh=v?1:0;const b=$('bc');if(b)b.classList.toggle('on',!!crh)}
function doJump(){if(st=='play'&&!dead&&!vm&&jmpY<=0&&jmpV<=0){setCrh(0);jmpV=5.5}}
function doCrouch(){if(st=='play'&&!dead&&!vm)setCrh(!crh)}
btn('bj',doJump);btn('bc',doCrouch);btn('bk',stab);btn('bv',vehAct);
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if(e.key=='v')doJump();if(e.key=='c')doCrouch();if(e.key=='f')stab();if(e.key==' '){fireHeld=1;fireEdge=1}if(e.key=='r')reload();if(e.key=='e')vehAct()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0;if(e.key==' ')fireHeld=0});
$('start-game-btn').onclick=start;$('again').onclick=()=>{$('over').classList.add('hide');$('main-menu').classList.remove('hidden')};
// ===== ذكاء البوتات: بيتصرفوا زي لاعبين حقيقيين =====
// رؤية بخط نظر + زمن رد فعل + دفعات طلقات + تعمير + جري جانبي + تغطية + تفادي العوائق + تباعد + وقفات
const bwrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function botNew(o){const sk=.55+Math.random()*.45;return{sk,rx:.18+(1-sk)*.5+Math.random()*.25,sd:Math.random()<.5?1:-1,st:0,stT:.4+Math.random(),pr:16+Math.random()*16,vT:Math.random()*.2,vis:false,rT:0,burst:0,bi:0,bt:0,gap:.6+Math.random(),mag:24+(Math.random()*10|0),rl:0,hold:0,cv:null,cvT:0,cvC:0,px:o.g.position.x,pz:o.g.position.z,ckT:.4,dvT:0,dvS:1,pau:3+Math.random()*4,pauT:0,hp0:o.hp,hpL:o.hp,hurt:0}}
function botCover(p,T){let best=null,bd=22;for(const b of OB){if(b.hx>8||b.hz>8)continue;const q=Math.hypot(b.x-p.x,b.z-p.z);if(q>=bd||q<2)continue;const ex=b.x-T.x,ez=b.z-T.z,el=Math.hypot(ex,ez)||1,r=Math.max(b.hx,b.hz)+1.6,cx=b.x+ex/el*r,cz=b.z+ez/el*r;
if(OB.some(o=>Math.abs(cx-o.x)<o.hx+.6&&Math.abs(cz-o.z)<o.hz+.6))continue;bd=q;best={x:cx,z:cz}}return best}
function botFire(o,T,d,team,tg,B,mv){const p=o.g.position;o.rk=1;const col=team?0xff6a4a:0x6ab0ff,wh=los(p.x,1.3,p.z,T.x,1.3,T.z),near=Math.hypot(p.x-pos.x,p.z-pos.z)<100,from=new THREE.Vector3(p.x,1.3,p.z);
if(wh){if(near){tracer(from,wh.point,col);spark(wh.point,0xcfc8b8,3,2)}return}
const hit=Math.random()<Math.max(.06,B.sk*.55*(1-d/115)*(mv?.7:1)*(1-.1*B.bi)),tp=new THREE.Vector3(T.x,1.3,T.z);
if(!hit){tp.x+=(Math.random()-.5)*4;tp.z+=(Math.random()-.5)*4;tp.y=.4+Math.random()*1.6}
if(near||hit)tracer(from,tp,col);
if(hit){if(team)foe(T,T.al?2.6:3.2+Math.min(wave,6)*.3,o);else if(tg)dmgE(tg,.7,o)}}
function botSep(o,L,v){const p=o.g.position;for(const q of L){if(q===o||q.veh)continue;const sx=p.x-q.g.position.x,sz=p.z-q.g.position.z,s2=sx*sx+sz*sz;if(s2<5&&s2>.0001){const k=.9/Math.sqrt(s2);v.x+=sx*k;v.z+=sz*k;v.s=1}}}
const _bv={x:0,z:0,s:0};
// team: 1 عدو، 0 حليف | G: هدف مخصص (وضع العلم) أو null | tg: كائن العدو (للحلفاء)
function botStep(o,dt,T,d,team,G,tg){const B=o.B||(o.B=botNew(o)),p=o.g.position;
if(o.hp<B.hpL)B.hurt=3;B.hpL=o.hp;B.hurt=Math.max(0,B.hurt-dt);B.cvC-=dt;
B.vT-=dt;if(B.vT<=0){B.vT=.2+Math.random()*.1;const v=d<80&&!los(p.x,1.5,p.z,T.x,1.4,T.z);if(v&&!B.vis)B.rT=B.rx;B.vis=v}
if(B.rT>0)B.rT-=dt;
const nx=d>.01?(T.x-p.x)/d:0,nz=d>.01?(T.z-p.z)/d:1,engaged=B.vis&&d<60;let mx=0,mz=0,spd=0;
if(G){const gx=G.x-p.x,gz=G.z-p.z,gd=Math.hypot(gx,gz);if(gd>G.s){mx=gx/gd;mz=gz/gd;spd=engaged&&d<30?2.6:(team?3.7:3.4)}}
else if(B.hold>0){B.hold-=dt}
else if(B.cv){B.cvT-=dt;const cx=B.cv.x-p.x,cz=B.cv.z-p.z,cd=Math.hypot(cx,cz);if(cd>1.1&&B.cvT>0){mx=cx/cd;mz=cz/cd;spd=4.4}else{B.hold=1.2+Math.random()*1.6;B.cv=null}}
else if(engaged){
B.stT-=dt;if(B.stT<=0){B.stT=.5+Math.random()*1.1;const r=Math.random();B.st=r<.2?0:(r<.6?B.sd:-B.sd);if(B.st)B.sd=B.st}
const f=d>B.pr+5?.8:(d<B.pr-7?-.9:0),vx=-nz*B.st*2.2+nx*f*2.6,vz=nx*B.st*2.2+nz*f*2.6;spd=Math.hypot(vx,vz);if(spd>.05){mx=vx/spd;mz=vz/spd}
if(B.cvC<=0&&(B.rl>0||(B.hurt>0&&o.hp<=B.hp0*.55))&&Math.random()<dt*2){const c=botCover(p,T);if(c){B.cv=c;B.cvT=5}B.cvC=4}}
else{if(B.pauT>0)B.pauT-=dt;else{B.pau-=dt;if(B.pau<=0){B.pau=3+Math.random()*5;if(d>25&&Math.random()<.5)B.pauT=.4+Math.random()*.8}mx=nx;mz=nz;spd=d>35?4:3.2}}
// تباعد عن باقي البوتات
_bv.x=mx;_bv.z=mz;_bv.s=0;botSep(o,E,_bv);botSep(o,AL,_bv);mx=_bv.x;mz=_bv.z;if(_bv.s&&spd<1.5)spd=1.5;
// لو اتعطل قدام عائق يلف حواليه
B.ckT-=dt;if(B.ckT<=0){const mv=Math.hypot(p.x-B.px,p.z-B.pz);if(spd>1&&mv<spd*.12&&B.hold<=0){B.dvT=1.1;B.dvS=Math.random()<.5?-1:1}B.px=p.x;B.pz=p.z;B.ckT=.4}
if(B.dvT>0){B.dvT-=dt;const m0=Math.hypot(mx,mz)||1,ux=mx/m0,uz=mz/m0;mx=-uz*B.dvS+ux*.25;mz=ux*B.dvS+uz*.25;if(spd<2.5)spd=2.5}
const m=Math.hypot(mx,mz);if(m>1){mx/=m;mz/=m}
const moved=spd>.3&&m>.05;if(moved){p.x+=mx*spd*dt;p.z+=mz*spd*dt;push(p,.5)}
// اتجاه النظر: ناحية العدو لو شايفه، وإلا ناحية الحركة (والبوت بيلف بسرعة محدودة)
let ty=o.g.rotation.y;if(B.vis&&d<(G?45:80))ty=Math.atan2(nx,nz);else if(B.pauT>0)ty=Math.atan2(nx,nz)+Math.sin(performance.now()*.003+o.t)*.8;else if(moved)ty=Math.atan2(mx,mz);
const da=bwrap(ty-o.g.rotation.y),rt=(B.vis?9:6)*dt;o.g.rotation.y+=Math.max(-rt,Math.min(rt,da));
// إطلاق نار: دفعات قصيرة، وبعدها تعمير
if(B.rl>0){B.rl-=dt;if(B.rl<=0)B.mag=24+(Math.random()*10|0)}
else if(B.vis&&B.rT<=0&&d<(team?62:58)&&Math.abs(bwrap(Math.atan2(nx,nz)-o.g.rotation.y))<.35){
if(B.burst>0){B.bt-=dt;if(B.bt<=0){B.bt=.09+Math.random()*.04;B.burst--;B.bi++;B.mag--;botFire(o,T,d,team,tg,B,moved);if(B.mag<=0){B.rl=1.9+Math.random()*.7;B.burst=0}}}
else{B.gap-=dt;if(B.gap<=0){B.burst=2+(Math.random()*4|0);B.bi=0;B.gap=.35+Math.random()*1+(1-B.sk)*.9;B.bt=0}}}
return moved}
// loop
let last=0;
function update(dt){
rpT.offset.x+=dt*.012;rpT.offset.y+=dt*.005;for(const c of CLD){c.position.x+=c.userData.v*dt;if(c.position.x>260)c.position.x-=520}
let ix=jx+(keys.d?1:0)-(keys.a?1:0),iy=jy+(keys.s?1:0)-(keys.w?1:0);const m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m}
const sp=dead?0:5.5*(W[w].spd||1)*(zoom?.5:1)*(crh?.55:1);
if(vm)vehMove(dt,ix,iy);else{pos.x+=(-Math.sin(yaw)*-iy+Math.cos(yaw)*ix)*sp*dt;pos.z+=(-Math.cos(yaw)*-iy-Math.sin(yaw)*ix)*sp*dt;push(pos,.5)}
if(jmpY>0||jmpV>0){jmpV-=16*dt;jmpY+=jmpV*dt;if(jmpY<=0){jmpY=0;jmpV=0}}crhV+=((crh?1:0)-crhV)*Math.min(1,dt*10);const bob=jmpY>0?0:Math.sin(performance.now()*.011)*.022*Math.min(m,1)*(1-crhV*.5);if(vm)vehCam();else C.position.set(pos.x,dead?.5:1.6-.55*crhV+jmpY+bob,pos.z);sky.position.copy(C.position);C.rotation.y=yaw+(Math.random()-.5)*shk*.05;shk*=Math.pow(.02,dt);flare.position.copy(C.position).addScaledVector(sunDir,220);sun.position.set(pos.x+SUNV.x,SUNV.y,pos.z+SUNV.z);sun.target.position.set(pos.x,0,pos.z);
gun.position.x=.24+Math.sin(performance.now()*.008)*.012*Math.min(m,1);gun.position.y=-.24+Math.abs(Math.sin(performance.now()*.008))*.012*Math.min(m,1);if(swT>0)swT-=dt;{const rd=rl>0?Math.sin(Math.max(0,Math.min(1,1-rl/W[w].rl))*Math.PI):0,sd=Math.max(0,swT)/.28;gun.position.y-=rd*.3+sd*sd*.35;gun.rotation.x=rd*.5+sd*.4;gun.rotation.z=-rd*.3}
for(let i=DD.length-1;i>=0;i--){const o=DD[i];o.dt+=dt;deathAnim(o);if(o.dt>1.7){S.remove(o.g);DD.splice(i,1)}}
for(let i=PT.length-1;i>=0;i--){const m=PT[i];m.l-=dt;if(m.big){m.scale.setScalar(1+(.35-m.l)*14);m.material.opacity=Math.max(0,m.l*2)}else if(m.sm){m.position.addScaledVector(m.v,dt);m.scale.setScalar(m.s0*(1+(1-m.l/m.L)*2.2));m.material.opacity=.45*Math.max(0,m.l/m.L)}else if(m.v){m.v.y-=9*dt;m.position.addScaledVector(m.v,dt)}if(m.l<=0){S.remove(m);PT.splice(i,1)}}C.rotation.x=pitch+(vm&&vm.mode=='drive'?-.2:0)+kick*.15+(Math.random()-.5)*shk*.05;sky.rotation.y+=dt*.004;{const a=dsA,cx=C.position.x,cz=C.position.z,t=performance.now()*.0004;for(let i=0;i<DSN;i++){const k=i*3;a[k]+=Math.sin(t+i)*.12*dt;a[k+1]+=.04*dt;a[k+2]+=Math.cos(t*.8+i)*.12*dt;if(a[k]-cx>14)a[k]-=28;else if(a[k]-cx<-14)a[k]+=28;if(a[k+2]-cz>14)a[k+2]-=28;else if(a[k+2]-cz<-14)a[k+2]+=28;if(a[k+1]>9)a[k+1]=.3}dsG.attributes.position.needsUpdate=true}if(MP===MPS.hangar){const tt=performance.now()*.001;HL.forEach((l,i)=>l.intensity=.7+Math.sin(tt*2.3+i*2)*.03)}
C.fov+=((zoom?(ZF[w]||11):75)-C.fov)*Math.min(1,dt*12);C.updateProjectionMatrix();marks();$('cx').style.visibility=(zoom||(vm&&vm.mode=='drive'))?'hidden':'visible';
kick*=Math.pow(.001,dt);gun.position.z=-.55+kick*.3;
if(knT>0){knT-=dt;if(knT<=0){KM.visible=false;GM.forEach((g,k)=>g.visible=k==w)}}if(flT>0){flT-=dt;if(flT<=0){fl.visible=false;mzS.visible=false;fLight.intensity=0}}
if(hitT>0){hitT-=dt;if(hitT<=0)$('hm').style.opacity=0}
cd-=dt;hT+=dt;if(!dead&&hp>0&&hp<100&&hT>=3)hp=Math.min(100,hp+20*dt);if(rl>0){rl-=dt;if(rl<=0){rl=0;const n=Math.min(W[w].mag-ammo[w],res[w]);ammo[w]+=n;res[w]-=n}}
if(vm){if(vm.mode=='gun'&&!dead&&cd<=0&&fireHeld)mgShoot()}else if(!dead&&rl<=0&&cd<=0&&((W[w].auto&&fireHeld)||fireEdge))shoot();
fireEdge=0;
if(spawnQ>0){banT-=dt;if(banT<=0){const a=Math.random()*6.28,d=(35+Math.random()*25)*(MP.sc||MP.b/85);mk(Math.max(-MP.b,Math.min(MP.b,pos.x+Math.cos(a)*d)),Math.max(-MP.b,Math.min(MP.b,pos.z+Math.sin(a)*d)));spawnQ--;banT=Math.max(.5,1.6-wave*.08)}}
for(const e of E){if(e.veh)continue;const T=TD?nearT(e.g.position):pos,dx=T.x-e.g.position.x,dz=T.z-e.g.position.z,d=Math.hypot(dx,dz);
const mvg=botStep(e,dt,T,d,1,CT?ctfGoal(e,1,T,d):null,null);
anim(e,dt,mvg);if(e.fl>0){e.fl-=dt;if(e.fl<=0)e.parts.forEach(p=>p.material.emissive.setHex(0))}}
ammoUpdate(dt);vehUpdate(dt);if(TD)tdmUpdate(dt);if(!TD&&!spawnQ&&!E.length&&st=='play')nextWave();
if(hp<=0&&!TD){st='over';zoom=0;$('sc').style.display='none';$('res').textContent='وصلت إلى الموجة '+wave+' وأسقطت '+kills+' من الأعداء.';$('over').classList.remove('hide')}
$('top').textContent='الموجة '+wave+' · الإصابات '+kills;
$('hpf').style.width=Math.max(0,hp)+'%';$('hpn').textContent=Math.max(0,Math.round(hp))+'%';$('hp').classList.toggle('low',hp<40);document.body.classList.toggle('lowhp',hp<35&&hp>0&&st=='play');
$('wn').textContent=vm?(vm.mode=='gun'?'رشاش العربية':'قيادة العربية'):(rl>0?'جارٍ التعمير…':W[w].n);$('amc').textContent=vm?(vm.mode=='gun'?'∞':'🚙'):ammo[w];$('ams').textContent=vm?'':'/'+res[w];$('gc').textContent='💣 '+gn;const gb=$('bg');if(gb)gb.dataset.n=gn}
function loop(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;if(st=='play')update(dt);else if(st=='over'&&eT>0){eT-=dt;$('ecd').textContent='00:'+String(Math.max(0,Math.ceil(eT))).padStart(2,'0');if(eT<=0){$('eor').classList.add('hide');start()}}R.render(S,C);requestAnimationFrame(loop)}
C.position.set(0,1.6,0);requestAnimationFrame(loop);

// ===== وضع مواجهة الفرق =====
let TD=true,CT=0,cA=0,cB=0,wPrev=0,iv=0,rt=0,gn=2,sB=0,dead=0,dT=0,pk=0,dP=0,mt=600,ST={},eT=0,daT;const AL=[],at=[],WIN=100,CW=3;

const WPN=['AK-47','M4A1','Vector SMG','MP5'],ALN=['Falcon','Viper',N_AZ,N_HAM,N_SINAN],ENN=[N_MASK,N_BEAR,N_LAYLA,'Raven','Wolf','Phantom'];
const NM=['Ghost','Falcon','Viper','Shadow','Hunter','Cobra','Raven','Wolf','Phantom','Storm','Blaze','Nomad','Eagle','Tiger','Dragon','Scorpion'];let nmI=0;
function kill(k,wp,v,t){const f=$('kf'),d=document.createElement('div'),a=document.createElement('b'),s=document.createElement('i'),c=document.createElement('b');a.textContent=k;a.className=t?'r':'bl';s.textContent=' '+wp+' ';c.textContent=v;c.className=t?'bl':'r';d.append(a,s,c);f.appendChild(d);setTimeout(()=>d.remove(),4500);while(f.children.length>3)f.firstChild.remove()}
function xp(t){const e=$('xp');e.textContent=t;e.style.transition='none';e.style.opacity=1;e.style.transform='translate(-50%,0)';void e.offsetWidth;e.style.transition='opacity .9s,transform .9s';e.style.opacity=0;e.style.transform='translate(-50%,-28px)'}
function feed(t){const k=$('kf'),d=document.createElement('div');d.textContent=t;k.appendChild(d);setTimeout(()=>d.remove(),4000);while(k.children.length>3)k.firstChild.remove()}
const foe=(T,dm,s)=>T.al?dmgAl(T.al,dm,s):hurt(dm,s);
function nearT(p){let r=pos,bd=Math.hypot(pos.x-p.x,pos.z-p.z);for(const a of AL){const q=Math.hypot(a.g.position.x-p.x,a.g.position.z-p.z);if(q<bd){bd=q;r={x:a.g.position.x,z:a.g.position.z,al:a}}}return r}
function mkAl(x,z){const nm=pickNm(ALN,AL);mk(x,z,nm);const o=E.pop();AL.push(o);o.hp=8;o.cd=1;const R=CHR[nm];o.parts.forEach((p,i)=>{if(!R&&(i==0||i==2||i==3||i==4||i==5)){p.material.map=ALCAMO;p.material.color.setHex(0xffffff);p.material.needsUpdate=true}if(!R&&i==7)p.material.color.setHex(0x1f3b57);if(i==14)p.material.color.setHex(0x3fa0ff)})}
function dmgAl(a,d,s){if(a.veh)return;a.hp-=d;a.fl=.1;a.hf=1;a.parts.forEach(p=>p.material.emissive.setHex(0x992211));if(a.hp<=0&&AL.includes(a)){AL.splice(AL.indexOf(a),1);sB++;stat(a.nm,0).d++;if(s)stat(s.nm,1).k++;kill(s?s.nm:'العدو',s&&s.wp||'رشاش',a.nm,1);if(CT)ctfLose(a);a.dt=0;DD.push(a);at.push(3)}}
function tdmStart(){dead=0;pk=0;dP=0;mt=1200;eT=0;ST={};stat('أنت',0);ALN.forEach(n=>stat(n,0));ENN.forEach(n=>stat(n,1));['dth','eor','sbd'].forEach(i=>$(i).classList.add('hide'));sB=0;kills=0;iv=0;rt=0;gn=2;spawnQ=0;pos.x=MP.a[0];pos.z=MP.a[1];yaw=MP.y;for(let i=0;i<5;i++)mkAl(MP.a[0]-4+i*3.5,MP.a[1]-8+(i%2)*5);for(let i=0;i<6;i++){const a=i*1.05;mk(MP.e[0]+Math.cos(a)*MP.r,MP.e[1]+Math.sin(a)*MP.r,pickNm(ENN,E))}rt=2.5;if(CT)ctfInit();feed(CT?'وضع العلم: أول فريق يحقق '+CW+' استيلاء':'بدأت المعركة: أول فريق يصل إلى '+WIN)}
function tdmUpdate(dt){iv-=dt;rt-=dt;mt-=dt;
if(E.length<6&&rt<=0){const a=Math.random()*6.28;mk(Math.max(-MP.b,Math.min(MP.b,MP.e[0]+Math.cos(a)*(MP.r+2))),Math.max(-MP.b,Math.min(MP.b,MP.e[1]+Math.sin(a)*(MP.r+2))),pickNm(ENN,E));rt=2}
for(let i=at.length-1;i>=0;i--){at[i]-=dt;if(at[i]<=0){at.splice(i,1);mkAl(MP.a[0]+3+Math.random()*10,MP.a[1]-6+Math.random()*10)}}
for(const a of AL){if(a.veh)continue;let b=null,bd=1e9;for(const e of E){const q=Math.hypot(e.g.position.x-a.g.position.x,e.g.position.z-a.g.position.z);if(q<bd){bd=q;b=e}}
let mvg=false;
if(b||CT){const ap=a.g.position;mvg=botStep(a,dt,b?b.g.position:{x:ap.x+1,z:ap.z},b?bd:999,0,CT?ctfGoal(a,0,b?b.g.position:null,bd):null,b)}
anim(a,dt,mvg);
if(a.fl>0){a.fl-=dt;if(a.fl<=0)a.parts.forEach(p=>p.material.emissive.setHex(0))}}
if(hp<=0&&!dead){dead=1;if(CT)ctfMeDied();dT=5;iv=999;dP++;sB++;stat('أنت',0).d=dP;if(lastBy)stat(lastBy.nm,1).k++;kill(lastBy?lastBy.nm:'العدو',lastBy&&lastBy.wp||'رشاش','أنت',1);zoom=0;$('sc').style.display='none';gun.visible=false;$('dkn').textContent=lastBy?lastBy.nm:'العدو';$('dkw').textContent=lastBy&&lastBy.wp||'';$('dth').classList.remove('hide')}
if(dead){dT-=dt;$('dcd').textContent=Math.max(0,Math.ceil(dT));$('drs').classList.toggle('on',dT<=0);if(dT<=-4)respawn()}
if(CT){ctfUpdate(dt);ctfHud()}else{$('tsa').textContent=kills;$('tsb').textContent=sB;$('tba').style.width=Math.min(100,kills/WIN*100)+'%';$('tbb').style.width=Math.min(100,sB/WIN*100)+'%';
$('tw').textContent=(kills>sB?'متقدم':kills<sB?'متأخر':'تعادل')+' · '+fmt(mt)}drawMM();
if(CT?(cA>=CW||cB>=CW||mt<=0):(kills>=WIN||sB>=WIN||mt<=0))endRound()}
const mx=$('mm').getContext('2d');
function drawMM(){mx.clearRect(0,0,120,120);mx.save();mx.translate(60,60);mx.rotate(yaw);mx.scale(.8,.8);mx.translate(-pos.x,-pos.z);
mx.fillStyle='#ffffff66';for(const b of OB)mx.fillRect(b.x-b.hx,b.z-b.hz,b.hx*2,b.hz*2);mx.fillStyle='#4ade80';AMC.forEach(c=>{if(c.g.visible&&c.cd<=0)mx.fillRect(c.x-2.5,c.z-2.5,5,5)});
mx.fillStyle='#ff4a3a';for(const e of E){mx.beginPath();mx.arc(e.g.position.x,e.g.position.z,3.5,0,6.28);mx.fill()}
mx.fillStyle='#4aa8ff';for(const a of AL){mx.beginPath();mx.arc(a.g.position.x,a.g.position.z,3.5,0,6.28);mx.fill()}
vehMM();mx.restore();if(CT)ctfMM();mx.fillStyle='#fff';mx.beginPath();mx.moveTo(60,50);mx.lineTo(55,66);mx.lineTo(65,66);mx.closePath();mx.fill()}
btn('bg',()=>{if(st!='play'||vm||gn<=0)return;gn--;rc.setFromCamera({x:0,y:0},C);const h=rc.intersectObjects(OM.concat(...E.map(e=>e.parts)))[0];
const p=h?h.point.clone():C.getWorldDirection(new THREE.Vector3()).multiplyScalar(25).add(C.position).setY(.3);
tracer(C.position.clone().add(new THREE.Vector3(0,-.3,0)),p,0x44aa44);setTimeout(()=>{if(st=='play')boom(p,{splash:6,dmg:5,nm:'قنبلة'})},900)});

// ===== واجهة وسير المباراة على طريقة الفيديو =====
const fmt=v=>{v=Math.max(0,Math.ceil(v));return (v/60|0)+':'+String(v%60).padStart(2,'0')};
function stat(nm,t){return ST[nm]||(ST[nm]={nm,t,k:0,d:0})}
function pickNm(l,a){return l.find(n=>!a.some(o=>o.nm==n))||l[0]}
function tbl(){const P=stat('أنت',0);P.k=pk;P.d=dP;const h=t=>'<div class="tm"><div class="tt '+(t?'r':'bl')+'">'+(CT?(t?cB:cA):(t?sB:kills))+'</div><table><tr><th>لاعب</th><th>XP</th><th>قتل</th><th>موت</th></tr>'+Object.values(ST).filter(o=>o.t==t).sort((a,b)=>b.k-a.k).map(o=>'<tr'+(o.nm=='أنت'?' class="me"':'')+'><td>'+o.nm+'</td><td>'+(o.nm=='أنت'?pXp:o.k*10)+'</td><td>'+o.k+'</td><td>'+o.d+'</td></tr>').join('')+'</table></div>';return h(0)+h(1)}
function showSb(on){if(on&&(st!='play'||!TD))return;if(on){$('sbt').textContent='الوقت المتبقي '+fmt(mt);$('sbb').innerHTML=tbl()}$('sbd').classList.toggle('hide',!on)}
function respawn(){dead=0;hp=100;jmpY=jmpV=0;setCrh(0);iv=2.5;ammo=W.map(x=>x.mag);res=W.map(x=>x.mag*5);gn=2;rl=0;pos.x=MP.a[0]+Math.random()*8;pos.z=MP.a[1]-4+Math.random()*8;yaw=MP.y;pitch=0;setW(w);$('dth').classList.add('hide');banner('عدت إلى المعركة')}
function endRound(){st='over';zoom=0;$('sc').style.display='none';MK.forEach(d=>d.style.display='none');if(CT)ctfEnd();$('sbd').classList.add('hide');const A=CT?cA:kills,B=CT?cB:sB,win=A>B?1:A<B?-1:0,e=$('eth');e.textContent=win>0?'فزت':win<0?'أخسر':'تعادل';e.className=win>0?'w':win<0?'l':'';$('etb').innerHTML=tbl();$('ecd').textContent='00:10';eT=10;$('eor').classList.remove('hide')}
function dArc(s){if(!s||!s.g)return;const rel=Math.atan2(s.g.position.x-pos.x,s.g.position.z-pos.z)-Math.atan2(-Math.sin(yaw),-Math.cos(yaw)),a=$('da');a.style.transform='rotate('+(-rel)+'rad)';a.style.opacity=1;clearTimeout(daT);daT=setTimeout(()=>a.style.opacity=0,700)}
const MK=[];for(let i=0;i<6;i++){const d=document.createElement('div');d.className='mk';document.body.appendChild(d);MK.push(d)}
const _v=new THREE.Vector3();
function marks(){C.updateMatrixWorld();AL.forEach((a,i)=>{const d=MK[i];if(!d)return;_v.set(a.g.position.x,2.5,a.g.position.z).project(C);const on=TD&&!dead&&!zoom&&_v.z<1&&Math.abs(_v.x)<1&&Math.abs(_v.y)<1;d.style.display=on?'block':'none';if(on){d.style.left=(_v.x*.5+.5)*innerWidth+'px';d.style.top=(-_v.y*.5+.5)*innerHeight+'px'}});for(let i=AL.length;i<MK.length;i++)MK[i].style.display='none';ctfMarks();ammoMarks();vehMarks()}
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
btn('bh',()=>{if(!CT||st!='play'||dead||vm)return;const g=CF[1];if(!g.c&&Math.hypot(pos.x-g.pos.x,pos.z-g.pos.z)<3.6)ctfPick(g,'me')});
