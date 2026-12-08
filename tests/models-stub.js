// نسخة مبسّطة من THREE بتحسب أبعاد (bounding boxes) المجسمات بس — لاختبار التصادم من غير متصفح
const fs=require('fs'),vm=require('vm');
// --- minimal THREE stub: only bounding boxes ---
const PI=Math.PI;
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}clone(){return new V3(this.x,this.y,this.z)}sub(o){this.x-=o.x;this.y-=o.y;this.z-=o.z;return this}length(){return Math.hypot(this.x,this.y,this.z)}normalize(){const l=this.length()||1;this.x/=l;this.y/=l;this.z/=l;return this}copy(o){this.x=o.x;this.y=o.y;this.z=o.z;return this}addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;return this}}
class V2{constructor(x,y){this.x=x;this.y=y}}
const bb=(x0,x1,y0,y1,z0,z1)=>({b:[x0,x1,y0,y1,z0,z1]});
class Geo{constructor(b){this.b=b}translate(x,y,z){const b=this.b;this.b=[b[0]+x,b[1]+x,b[2]+y,b[3]+y,b[4]+z,b[5]+z];return this}rotateX(a){return this.rot(a,0)}rotateY(a){return this.rot(a,1)}rotateZ(a){return this.rot(a,2)}scale(x,y,z){const b=this.b;this.b=[b[0]*x,b[1]*x,b[2]*y,b[3]*y,b[4]*z,b[5]*z].map((v,i,a)=>v);return this.fix()}fix(){const b=this.b;for(let i=0;i<6;i+=2)if(b[i]>b[i+1])[b[i],b[i+1]]=[b[i+1],b[i]];return this}
 rot(a,ax){const b=this.b,pts=[];for(const x of[b[0],b[1]])for(const y of[b[2],b[3]])for(const z of[b[4],b[5]])pts.push(rotP([x,y,z],a,ax));this.b=ext(pts);return this}computeVertexNormals(){}}
function rotP(p,a,ax){const c=Math.cos(a),s=Math.sin(a),[x,y,z]=p;if(ax==0)return[x,y*c-z*s,y*s+z*c];if(ax==1)return[x*c+z*s,y,-x*s+z*c];return[x*c-y*s,x*s+y*c,z]}
function ext(pts){const b=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(const p of pts)for(let i=0;i<3;i++){b[i*2]=Math.min(b[i*2],p[i]);b[i*2+1]=Math.max(b[i*2+1],p[i])}return b}
const T={Vector3:V3,Vector2:V2,DoubleSide:2,FrontSide:0,RepeatWrapping:1,
 BoxGeometry:class extends Geo{constructor(w,h,d){super([-w/2,w/2,-h/2,h/2,-d/2,d/2])}},
 CylinderGeometry:class extends Geo{constructor(a,b,h){const r=Math.max(a,b);super([-r,r,-h/2,h/2,-r,r])}},
 ConeGeometry:class extends Geo{constructor(r,h){super([-r,r,-h/2,h/2,-r,r])}},
 SphereGeometry:class extends Geo{constructor(r,a,b,ps,pl,ts,tl){super([-r,r,(tl!==undefined&&tl<3)?0:-r,r,-r,r])}},
 TorusGeometry:class extends Geo{constructor(R,t){super([-R-t,R+t,-R-t,R+t,-t,t])}},
 CircleGeometry:class extends Geo{constructor(r){super([-r,r,-r,r,0,0])}},
 RingGeometry:class extends Geo{constructor(a,b){super([-b,b,-b,b,0,0])}},
 PlaneGeometry:class extends Geo{constructor(w,h){super([-w/2,w/2,-h/2,h/2,0,0])}},
 IcosahedronGeometry:class extends Geo{constructor(r){super([-r,r,-r,r,-r,r])}},
 DodecahedronGeometry:class extends Geo{constructor(r){super([-r,r,-r,r,-r,r])}},
 LatheGeometry:class extends Geo{constructor(p){const r=Math.max(...p.map(q=>q.x));super([-r,r,Math.min(...p.map(q=>q.y)),Math.max(...p.map(q=>q.y)),-r,r])}},
 ExtrudeGeometry:class extends Geo{constructor(){super([-48,48,0,0,-9,9])}},
 BufferGeometry:class extends Geo{constructor(){super([0,0,0,0,0,0])}setAttribute(n,a){if(n=='position'){const p=[];for(let i=0;i<a.a.length;i+=3)p.push([a.a[i],a.a[i+1],a.a[i+2]]);this.b=ext(p)}}},
 Float32BufferAttribute:class{constructor(a){this.a=a}},
 Shape:class{constructor(){this.holes=[]}moveTo(){}lineTo(){}quadraticCurveTo(){}bezierCurveTo(){}},Path:class{moveTo(){}lineTo(){}quadraticCurveTo(){}bezierCurveTo(){}},
};
for(const m of['MeshPhongMaterial','MeshLambertMaterial','MeshBasicMaterial','CanvasTexture','Color']){T[m]=class{constructor(){this.repeat={set(){}}}}}
class Obj{constructor(){this.position=new V3();this.rotation={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z}};this.scale=new V3(1,1,1);this.scale.set=function(x,y,z){this.x=x;this.y=y;this.z=z;return this};this.children=[];this.quaternion={setFromUnitVectors:(a,b)=>{this.q=b}}}add(o){this.children.push(o);return o}traverse(f){f(this);this.children.forEach(c=>c.traverse(f))}}
T.Group=class extends Obj{};T.Mesh=class extends Obj{constructor(g,m){super();this.geometry=g;this.isMesh=true}};T.Object3D=Obj;
// strut: orientation approximated by quaternion target dir (cylinder up -> dir)
function worldBoxes(o,M,out){ // M: function p->p
 const f=p=>{ // apply scale, rotation XYZ, translation
  let [x,y,z]=p; x*=o.scale.x;y*=o.scale.y;z*=o.scale.z;
  if(o.q){ // rotate y-axis to dir q : minimal rotation
    const d=o.q,u=[0,1,0],ax=[u[1]*d.z-u[2]*d.y,u[2]*d.x-u[0]*d.z,u[0]*d.y-u[1]*d.x],s=Math.hypot(...ax),c=d.y;
    if(s>1e-6){const k=ax.map(v=>v/s),vx=[x,y,z],dot=k[0]*vx[0]+k[1]*vx[1]+k[2]*vx[2],cr=[k[1]*vx[2]-k[2]*vx[1],k[2]*vx[0]-k[0]*vx[2],k[0]*vx[1]-k[1]*vx[0]];[x,y,z]=vx.map((v,i)=>v*c+cr[i]*s+k[i]*dot*(1-c))}else if(c<0){y=-y}
  }else{ // Euler XYZ: v' = Rx*Ry*Rz*v
   [x,y,z]=rotP(rotP(rotP([x,y,z],o.rotation.z,2),o.rotation.y,1),o.rotation.x,0)}
  return M([x+o.position.x,y+o.position.y,z+o.position.z])};
 if(o.isMesh){const b=o.geometry.b,pts=[];for(const x of[b[0],b[1]])for(const y of[b[2],b[3]])for(const z of[b[4],b[5]])pts.push(f([x,y,z]));out.push(ext(pts))}
 o.children.forEach(c=>worldBoxes(c,f,out));
}
global.window=global;global.THREE=T;global.document={createElement:()=>({getContext:()=>new Proxy(function(){},{get:(t,k)=>k=='createLinearGradient'||k=='createRadialGradient'?()=>({addColorStop(){}}):()=>{},apply(){}}),width:0,height:0})};
global.CFG={qp:{sf:1}};
vm.runInThisContext(fs.readFileSync(require('path').join(__dirname,'../www/models.js'),'utf8'));
module.exports={MD:global.MD,worldBoxes,T};
