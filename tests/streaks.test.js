// اختبار Killstreaks: streaks.js الحقيقي + الدوال الحقيقية dmgE/hurt من game.js داخل عالم vm بسيط
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(__dirname, '..');
const gameSrc = fs.readFileSync(path.join(ROOT, 'www/game.js'), 'utf8');
const ksSrc = fs.readFileSync(path.join(ROOT, 'www/streaks.js'), 'utf8');
function fn(name) {
  const i = gameSrc.indexOf('function ' + name + '('); if (i < 0) throw new Error('no ' + name);
  let j = gameSrc.indexOf('{', i), d = 0, k = j, q = null;
  for (; k < gameSrc.length; k++) { const c = gameSrc[k]; if (q) { if (c == '\\') k++; else if (c == q) q = null; continue } if (c == "'" || c == '"' || c == '`') { q = c; continue } if (c == '{') d++; else if (c == '}') { d--; if (!d) break } }
  return gameSrc.slice(i, k + 1);
}
const log = [];
const ctx = vm.createContext({ console, Math, setTimeout, setInterval() {}, navigator: { vibrate() {} }, __log: log, addEventListener() {} });
ctx.window = ctx;
const run = (s) => vm.runInContext(s, ctx);
run(`
 const V=(x=0,y=0,z=0)=>({x,y,z,set(a,b,c){this.x=a;this.y=b;this.z=c;return this},clone(){return V(this.x,this.y,this.z)},setY(v){this.y=v;return this},distanceTo(o){return Math.hypot(this.x-o.x,this.y-o.y,this.z-o.z)},normalize(){return this},lengthSq(){return this.x*this.x+this.z*this.z}});
 const THREE={Vector3:function(x,y,z){return V(x,y,z)},RingGeometry:function(){},Mesh:function(g,m){return {material:m,rotation:{},position:V(),scale:{set(){}}}},MeshBasicMaterial:function(o){return {...o,dispose(){__log.push('dispose')}}},DoubleSide:2};
 const mkEl=()=>{const e={classList:{add(){},remove(){},toggle(){},contains(){return false}},style:{},textContent:'',offsetWidth:0,querySelector(){return mkEl()},addEventListener(){}};return e};
 const document={createElement(){const e=mkEl();e.firstChild=null;e.querySelector=()=>mkEl();return e},body:{appendChild(){}}};
 const $=()=>mkEl();
 let st='play',hp=100,dead=0,iv=0,vm=0,pk=0,kills=0,hitT=0,shk=0,hT=0,lastBy=null,zoom=0,rl=3,gn=0,ammo=[1,1],res=[1,1],yaw=0,pos={x:0,z:0},E=[],pXp=0,w=0,CT=0,MP={b:85};
 const W=[{s:'رشاش',mag:30},{s:'قناصة',mag:7}];
 const OM=[],S={add(o){__log.push('S.add')},remove(o){__log.push('S.remove')}};
 const C={getWorldDirection(v){return V(0,0,-1)},position:V(0,1.6,0)};
 const rc={setFromCamera(){},intersectObjects(){return []}};
 function btn(){} function banner(t){__log.push('banner:'+t)} function feed(t){__log.push('feed:'+t)} function xp(){} function dArc(){} function stat(){return {k:0,d:0}} function kill(){} function spark(){} function ctfLose(){}
 const DD=[],PT=[];
 function boom(p,X){__log.push('boom:'+X.nm+(X.np?':np':''));if(!X.np&&Math.hypot(pos.x-p.x,pos.z-p.z)<4)hurt(20)}
 const NT={on:false,hit(){}};
 window.SFX={kill(){},hurt(){},streak(t){__log.push('sfx:streak:'+t)},power(o){__log.push('sfx:power:'+o)},jet(){__log.push('sfx:jet')},pickup(){}};
`);
run(fn('dmgE')); run(fn('hurt'));
run(ksSrc);

const T = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };
const enemy = () => run("({g:{position:V(5,0,5)},nm:'x',hp:1,fl:0,hf:0,parts:[{material:{emissive:{setHex(){}}}}]})");
const killOne = (wp) => { run('E.length=0;E.push(__e=' + `({g:{position:V(5,0,5)},nm:'x',hp:1,fl:0,hf:0,parts:[{material:{emissive:{setHex(){}}}}]}))`); run(`dmgE(__e,9,0,0,${wp ? "'" + wp + "'" : 'undefined'})`) };
const KS = () => run('KS._s');
const q = (k) => run('KS._s.q.' + k);
const tick = (dt) => run(`KS.tick(${dt})`);

T('القتلى بتزوّد السلسلة', () => { killOne(); killOne(); assert.strictEqual(KS().n, 2); assert.strictEqual(q('shield'), 0) });
T('3 قتلى → درع جاهز', () => { killOne(); assert.strictEqual(KS().n, 3); assert.strictEqual(q('shield'), 1); assert.ok(log.includes('sfx:streak:shield')) });
T('5 قتلى → ضربة جوية جاهزة', () => { killOne(); killOne(); assert.strictEqual(q('strike'), 1); assert.ok(log.includes('sfx:streak:strike')) });
T('8 قتلى → دعم جاهز', () => { killOne(); killOne(); killOne(); assert.strictEqual(KS().n, 8); assert.strictEqual(q('support'), 1) });
T('الدور بيتكرر: 11 درع تاني', () => { killOne(); killOne(); killOne(); assert.strictEqual(KS().n, 11); assert.strictEqual(q('shield'), 2) });

T('الدرع بيقلّل الضرر 65%', () => {
  run('hp=100;iv=0;KS.use("shield")'); assert.strictEqual(q('shield'), 1); assert.ok(KS().shT > 11);
  run('hurt(20)'); assert.ok(Math.abs(run('hp') - 93) < 1e-9, 'hp=' + run('hp'));
});
T('الدرع بيخلص بعد 12 ثانية', () => { for (let i = 0; i < 250; i++) tick(.05); assert.strictEqual(KS().shT, 0); run('hp=100;hurt(20)'); assert.strictEqual(run('hp'), 80); assert.ok(log.includes('sfx:power:0')) });

T('الضربة الجوية: 8 قنابل بالتتابع من غير ما تضرّ اللاعب', () => {
  log.length = 0; run('KS.use("strike")'); assert.strictEqual(KS().bombs.length, 8); assert.ok(log.includes('sfx:jet'));
  assert.strictEqual(log.filter((l) => l.startsWith('boom')).length, 0, 'مفيش انفجار قبل التأخير');
  run('hp=100'); for (let i = 0; i < 75; i++) tick(.05);
  assert.strictEqual(log.filter((l) => l == 'boom:ضربة جوية:np').length, 8); assert.strictEqual(KS().bombs.length, 0); assert.strictEqual(run('hp'), 100);
  assert.strictEqual(KS().mk, null, 'العلامة اتشالت');
});
T('القتل بالضربة الجوية ما بيزوّدش السلسلة', () => { const n = KS().n; killOne('ضربة جوية'); assert.strictEqual(KS().n, n) });
T('الاستخدام من غير رصيد بيتجاهل', () => { run('KS._s.q.strike=0'); log.length = 0; run('KS.use("strike")'); assert.strictEqual(KS().bombs.length, 0) });
T('الدعم: صحة وذخيرة كاملة ودرع', () => {
  run('hp=10;ammo=[0,0];res=[0,0];gn=0;KS.use("support")');
  assert.strictEqual(run('hp'), 100); assert.strictEqual(run('JSON.stringify(ammo)'), '[30,7]'); assert.strictEqual(run('JSON.stringify(res)'), '[150,35]'); assert.strictEqual(run('gn'), 3); assert.ok(KS().shT > 14);
});
T('الموت بيصفّر السلسلة والجوايز والدرع', () => { run('KS.reset()'); const s = KS(); assert.strictEqual(s.n, 0); assert.strictEqual(s.q.shield + s.q.strike + s.q.support, 0); assert.strictEqual(s.shT, 0) });
T('ما بيشتغلش وأنت ميت أو في وقفة', () => { run('KS._s.q.shield=1;dead=1'); run('KS.use("shield")'); assert.strictEqual(q('shield'), 1); run("dead=0;st='pause'"); run('KS.use("shield")'); assert.strictEqual(q('shield'), 1); run("st='play'") });
T('الضربة الجوية ممنوعة وأنت في عربية', () => { run('KS._s.q.strike=1;vm=1'); run('KS.use("strike")'); assert.strictEqual(q('strike'), 1); run('vm=0') });
T('بداية جولة جديدة بتلغي قنابل معلّقة', () => { run('KS._s.q.strike=1;KS.use("strike")'); assert.ok(KS().bombs.length > 0); run('KS.reset(1)'); assert.strictEqual(KS().bombs.length, 0) });
