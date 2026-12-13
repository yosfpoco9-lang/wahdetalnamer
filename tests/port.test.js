// اختبار خريطة الميناء (www/port.js) بمحاكاة three.js ودوال game.js المشتركة:
// بتتبني من غير أخطاء، بتعرّف MPS.port بنفس القيم القديمة، توزيع الحاويات وصناديق التصادم هو نفسه اللي كان في game.js بالظبط،
// ما بتسرّبش حاجة في OB/OM المشتركة، وأماكن الظهور وصناديق الذخيرة والعربيتين مش جوه أي مجسم، وإظهار/إخفاء المجموعة صح.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), crypto = require('crypto');
const ROOT = process.argv[2] || path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'www/port.js'), 'utf8');

const P = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : P(), apply: () => P(), construct: () => P(), set: () => true });
function load() {
  const errs = [], groups = [];
  const T = new Proxy({}, { get: (t, k) => k === 'Group' ? class { constructor() { this.visible = true; groups.push(this) } add() { } } : P() });
  const code = `
    const OB=[{x:-999,z:-999,hx:1,hz:1}],OM=['airportMesh'];let TG=null,MP;
    const MPS={airport:{}},CRC={},TRC={},flare={material:{opacity:.9}};
    const pal=[1,2,3,4,5],cnM={},stripeM={},glT={},MD=__P();
    const mat=c=>({c}),ctn=c=>({ct:c}),QN=()=>({ct:512,dt:1024}),concC=()=>({}),cvt=()=>__P();
    const mgv=()=>({}),decalPlane=()=>__P(),mkClouds=()=>{};
    const S={add(){}},contactShadows=(l,y,g)=>{__calls.shadowList=l};
    function blk(w,h,d,x,z,mt,o){o=o||{};if(!o.nc)OB.push({x,z,hx:w/2,hz:d/2,h:(o.y||0)+h});OM.push('m');return {}}
    function fin(g,px,pz){OM.push('f'+px+','+pz)}
    function loadMap(k){MP=MPS[k]||MPS.airport;flare.material.opacity=.9}
    MP=MPS.airport;
  `;
  const calls = {};
  const ctx = vm.createContext({ THREE: T, __P: P, __calls: calls, Math, performance: { now: () => 0 }, requestAnimationFrame() { }, document: { createElement: () => P() }, console: { error: (m, e) => errs.push(String(m) + (e ? ': ' + (e.stack || e) : '')) } });
  ctx.window = ctx; vm.runInContext(code, ctx); vm.runInContext(src, ctx, { filename: 'port.js' });
  return { g: e => vm.runInContext(e, ctx), errs, groups, calls };
}
let ok = 0; const T = (n, f) => { try { f(); console.log('PASS', n); ok++ } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };

const W = load(), M = W.g('MPS.port'), B = M && M.ob;
const free = (x, z, r = .6) => !B.some(b => Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r);
T('بتتبني من غير أخطاء ومن غير ما تعدّل TG', () => { assert.deepStrictEqual(W.errs, []); assert.strictEqual(W.g('TG'), null) });
T('MPS.port بنفس القيم القديمة', () => {
  assert.ok(M); assert.strictEqual(M.n, 'الميناء'); assert.strictEqual(M.b, 60); assert.strictEqual(JSON.stringify([M.a, M.e]), '[[-46,46],[46,-46]]');
  assert.strictEqual(M.r, 7); assert.strictEqual(JSON.stringify(M.s), '[0,0]'); assert.strictEqual(M.hi, .85); assert.strictEqual(M.si, .7); assert.ok(M.bg && M.fog) });
T('توزيع الحاويات وصناديق التصادم نفس اللي كان في game.js بالظبط', () => {
  const h = crypto.createHash('sha1').update(JSON.stringify(B)).digest('hex').slice(0, 12);
  assert.strictEqual(B.length, 56); assert.strictEqual(M.om.length, 168); assert.strictEqual(h, '91a1009a340e', 'البصمة اتغيّرت: ' + h) });
T('ما بتسرّبش حاجة في OB/OM المشتركة (الخريطة الشغالة)', () => { assert.strictEqual(W.g('OB.length'), 1); assert.strictEqual(W.g('OM.length'), 1); assert.strictEqual(W.g('OB[0].x'), -999) });
T('ظلال التلامس متحسبة على صناديق الميناء بس', () => assert.strictEqual(W.calls.shadowList, B));
T('كل الصناديق جوه حدود الخريطة (±60 + سور)', () => assert.ok(B.every(b => Math.abs(b.x) + b.hx <= 70 && Math.abs(b.z) + b.hz <= 70), 'صندوق برّه الحدود'));
T('قاعدتك وقاعدة العدو مش جوه أي مجسم', () => { for (const p of [M.a, M.e]) assert.ok(free(p[0], p[1], 1), 'نقطة جوه مجسم ' + p) });
T('صناديق الذخيرة (5) والعربيتين (2) متسجلة، وفيه مكان فاضي لصندوق كل فريق (placeCrates بتاخد أول مكان فاضي)', () => {
  const C = W.g('CRC.port'), V = W.g('TRC.port'); assert.strictEqual(C.length, 5); assert.strictEqual(V.length, 2);
  const mir = p => [M.e[0] - (p[0] - M.a[0]), M.e[1] - (p[1] - M.a[1])];
  assert.ok(C.some(p => free(p[0], p[1])), 'مفيش مكان فاضي لصندوق ناحيتك'); assert.ok(C.some(p => { const q = mir(p); return free(q[0], q[1]) }), 'مفيش مكان فاضي لصندوق العدو'); });
T('المجموعة بتظهر في الميناء بس والوهج أهدى', () => {
  const G = W.groups[0]; assert.strictEqual(G.visible, false);
  W.g("loadMap('port')"); assert.strictEqual(G.visible, true); assert.strictEqual(W.g('flare.material.opacity'), .7); assert.strictEqual(W.g('MP===MPS.port'), true);
  W.g("loadMap('airport')"); assert.strictEqual(G.visible, false); assert.strictEqual(W.g('flare.material.opacity'), .9) });
console.log(ok + ' passed');
