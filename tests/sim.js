// اختبار منطق المباراة: 3 لاعبين (عالم vm لكل واحد) بشبكة وهمية، والدوال الحقيقية من game.js
const vm=require('vm'),fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||require('path').resolve(__dirname,'..');
const gameSrc=fs.readFileSync(path.join(ROOT,'www/game.js'),'utf8');
const netSrc=fs.readFileSync(path.join(ROOT,'www/net.js'),'utf8');
function fn(name){const i=gameSrc.indexOf('function '+name+'(');if(i<0)throw new Error('no '+name);let j=gameSrc.indexOf('{',i),d=0,k=j,q=null;
 for(;k<gameSrc.length;k++){const c=gameSrc[k];if(q){if(c=='\\')k++;else if(c==q)q=null;continue}if(c=="'"||c=='"'||c=='`'){q=c;continue}if(c=='{')d++;else if(c=='}'){d--;if(!d)break}}
 return gameSrc.slice(i,k+1)}
const REAL=['dmgE','dmgAl','tdmStart','tdmUpdate','respawn','stat','hurt','ctfInit','ctfPlace','ctfPick','ctfDrop','ctfReturn','ctfCap'].map(fn).join('\n');
let queue=[];const worlds={};
function mkWorld(id,name,team,opts){
 const SRV=opts&&opts.srv; // أونلاين على السيرفر: كل اللاعبين عملاء ورسائلهم رايحة للسيرفر
 const log=[];
 const ctx=vm.createContext({console,Math,JSON,Date,setTimeout,clearTimeout,Map,Set,Array,Object,Number,String,navigator:{vibrate(){}},__log:log});
 ctx.window=ctx;
 const run=s=>vm.runInContext(s,ctx);
 run(`
 const V=(x=0,y=0,z=0)=>({x,y,z,set(a,b,c){this.x=a;this.y=b;this.z=c;return this},clone(){return V(this.x,this.y,this.z)},setY(v){this.y=v;return this},distanceTo(o){return Math.hypot(this.x-o.x,this.y-o.y,this.z-o.z)}});
 const THREE={Vector3:function(x,y,z){return V(x,y,z)}};
 const el=()=>({classList:{add(){},remove(){},toggle(){},contains(){return false}},style:{},textContent:'',querySelector(){return el()}});
 const $=()=>el();
 let selectedMode='tdm',selectedMap='airport',selectedWeapons=['rifle','sniper'];function refreshWeaponUI(){}
 let vm=0,VBUL=1000,st='menu',hp=100,E=[],kills=0,sB=0,pk=0,dP=0,pXp=0,dead=0,dT=0,iv=0,rt=0,mt=0,eT=0,gn=2,zoom=0,fireHeld=0,lastBy=null,yaw=0,pitch=0,w=0,rl=0,crh=0,gy=0,jmpY=0,jmpV=0,shk=0,hT=0,ST={},wave=0,spawnQ=0,CT=0,cA=0,cB=0,pos={x:0,z:0},ammo=[30,7],res=[150,35];let WIN=100;
 let wPrev=0;const AL=[],at=[],DD=[],CW=3,ALN=['A'],ENN=['B'];
 const fname=f=>f.t?'علم العدو':'علمنا';
 const CF=[0,1].map(t=>({t,g:{position:V(),rotation:{set(){}},scale:{setScalar(){}},visible:true,add(){}},b:{position:V(),visible:true},cl:{rotation:{}},c:null,atHome:true,home:{x:0,z:0},pos:{x:0,z:0},rt:0}));
 const W=[{s:'رشاش',mag:30},{s:'قناصة',mag:7}];
 const MP={a:[-58,58],e:[50,-50],y:-Math.PI/4,b:85,r:10};
 function push(){} function setCrh(){} function banner(){} function feed(t){__log.push('feed:'+t)} function xp(){} function mkAl_(){}
 function kill(k,wp,v,t){__log.push('kill:'+k+'>'+v+':'+t)} function spark(){} function anim(o,dt,mv){o.animMv=mv} function deathAnim(){} function ctfMeDied(){} function ctfInit(){} function ctfUpdate(){} function ctfHud(){}
 function drawMM(){} function los(){return null} function fmt(v){return v} function pickNm(l,a){return l[0]} function setW(){} function dArc(){}
 function botSP(t,i=0){return t?[38-i,-38]:[-46+i,46]} function botSpNew(){} const BOT={step(){return 0}}; function ctfLose(){} function ctfGoal(){return null} function gold(){return ""} let at_=0;
 function endRound(){st='over';__log.push('endRound')} function showSb(){}
 const gun={visible:true};const S={remove(){},add(){}};
 // العربيات (مبسّطة): نفس أسماء game.js اللي net.js بيستخدمها
 const VEH=[0,1].map(()=>({hp:1,dead:0,dr:0,gn:0,x:0,z:0,th:0,sp:0,g:{position:V(),rotation:{}},wh:[],tur:{rotation:{x:0,y:0}}}));let vkRx=0;
 function vOcc(v){v.occ=v.dr||v.gn?1:0;return v.occ} function vObs(){} function mountDo(v,mode){if(vm||v.dead)return;vm={v,mode};if(mode=='gun')v.gn='me';else v.dr='me'}
 function vehKill(v){if(v.dead)return;v.dead=1;v.dr=v.gn=0;__log.push('vkill'+(vkRx?'-rx':''))}
 function mk(x,z,nm){const g={position:V(x,0,z),rotation:{x:0,y:0,z:0},scale:{y:1},add(){}};const o={g,nm,hp:5,parts:[{material:{emissive:{setHex(){}}}}],fl:0,hf:0};E.push(o)}
 function mkAl(x,z){mk(x,z,'al');const o=E.pop();AL.push(o);o.hp=8}
 function tracer(a,b,c){__log.push('tracer')} function boom(p,X){__log.push('boom'+(X.nl?'-nl':''))}
 function start(){CT=selectedMode=='ctf'?1:0;E=[];AL.length=0;DD.length=0;st='play';hp=100;dead=0;kills=0;sB=0;pk=0;dP=0;eT=0;tdmStart()}
 `);
 run(REAL);
 run(netSrc);
 const L={isHost:SRV?false:id===0,myId:id,players:null,
  sendHost(o){if(SRV)queue.push({to:'srv',srv:SRV,from:id,raw:JSON.stringify(o)});else queue.push({to:0,from:id,m:JSON.parse(JSON.stringify(o))})},
  sendTo(t,o){if(id!==0||t===0)return;queue.push({to:t,from:0,m:JSON.parse(JSON.stringify(o))})},
  sendAll(o,ex){if(id!==0)return;for(const p of L.players)if(p.id!==0&&p.id!==ex)queue.push({to:p.id,from:0,m:JSON.parse(JSON.stringify(o))})},
  setBusy(){},leave(){log.push('leave')}};
 ctx.window.LanNet=L; ctx.__L=L;
 worlds[id]={ctx,run,log,L,name,team,get:e=>run(e)};
 return worlds[id];
}
function pump(){let n=0;while(queue.length&&n++<10000){const q=queue.shift();if(q.to==='srv'){q.srv.onMsg(q.from,q.raw);continue}const W_=worlds[q.to];if(!W_)continue;W_.ctx.__m=q.m;W_.ctx.__f=q.to===0?q.from:-1;W_.run('NT.onMsg(__m,__f)')}}
module.exports={mkWorld,pump,worlds,queue:()=>queue,push:(x)=>queue.push(x),reset(){queue=[];for(const k in worlds)delete worlds[k]}};
