// اختبار خريطة الحظيرة (www/hangar.js) بمحاكاة بسيطة لـ three.js ودوال game.js المشتركة:
// بتتبني من غير أخطاء، بتعرّف MPS.hangar بنفس القيم القديمة، صناديق التصادم صح ومحصورة جوه الجدران،
// ما بتسرّبش حاجة في OB/OM بتاعة الخريطة الشغالة، وأماكن الظهور والصناديق والعربيتين مش جوه أي مجسم.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = process.argv[2] || path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'www/hangar.js'), 'utf8');
const game = fs.readFileSync(path.join(ROOT, 'www/game.js'), 'utf8');

function fn(name) {
  const i = game.indexOf('function ' + name + '('); if (i < 0) throw new Error('no ' + name);
  let d = 0, k = game.indexOf('{', i); for (; k < game.length; k++) { if (game[k] == '{') d++; else if (game[k] == '}' && !--d) break }
  return game.slice(i, k + 1);
}

class O3 { constructor() { this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z } }; this.rotation = {}; this.scale = { set() { } }; this.children = []; this.visible = true; this.material = { opacity: 1 } }
  add(...o) { this.children.push(...o); return this } }
const geo = class { };
const THREEs = { Group: O3, Mesh: class extends O3 { constructor(g, m) { super(); this.geometry = g; this.material = m || {} } }, PointLight: class extends O3 { constructor(c, i, d) { super(); this.isPointLight = true; this.intensity = i } },
  PlaneGeometry: geo, BoxGeometry: geo, CylinderGeometry: geo, MeshLambertMaterial: class { }, MeshPhongMaterial: class { }, MeshBasicMaterial: class { }, CanvasTexture: class { constructor() { this.repeat = { set() { } } } },
  RepeatWrapping: 1, AdditiveBlending: 2, Color: class { }, Fog: class { } };

function load() {
  const errs = [], calls = { decal: 0, shadows: 0, merged: [] };
  const pre = { x: -999, z: -999, hx: 1, hz: 1 };                         // صندوق تابع للخريطة الشغالة وقت التحميل (لازم يفضل زي ما هو)
  const code = `
    const OB=[${JSON.stringify(pre)}],OM=['airportMesh'];let TG=null,MP;
    const MPS={airport:{}},CRC={},TRC={},S={add(){}},dust={material:{opacity:.32}},flare={visible:true};
    let QN=()=>({ct:512,dt:1024,hl:4});const mat=c=>({c}),cvt=()=>({repeat:{set(){}}}),concC=()=>({}),ctn=c=>({ct:c}),crM={},pal=[1,2,3,4,5],stripeM={};
    const MD={fighter:()=>new THREE.Group(),cone:()=>new THREE.Group(),serviceCar:()=>new THREE.Group(),cart:()=>new THREE.Group()};
    const mgv=items=>{__calls.merged.push(items.length);return {}};
    function blk(w,h,d,x,z,mt,o){o=o||{};const m=new THREE.Mesh();(TG||S).add(m);OM.push(m);if(!o.nc)OB.push({x,z,hx:w/2+.1,hz:d/2+.1,h:(o.y||0)+h});return m}
    function fin(g,px,pz){g.position.set(px,0,pz);(TG||S).add(g)}
    function decalPlane(){__calls.decal++;return new THREE.Mesh()}
    function contactShadows(l,y,g){__calls.shadows++;__calls.shadowList=l;__calls.shadowParent=g}
    ${fn('fjOB')}
    let loaded=[];function loadMap(k){loaded.push(k);MP=MPS[k]||MPS.airport}
    MP=MPS.airport;window.applyMapQ=undefined;
  `;
  const ctx = vm.createContext({ THREE: THREEs, __calls: calls, performance: { now: () => 0 }, requestAnimationFrame() { }, console: { error: (m, e) => errs.push(String(m) + (e ? ': ' + (e.stack || e) : '')), log() { } }, Math });
  ctx.window = ctx;
  vm.runInContext(code, ctx);
  vm.runInContext(src, ctx, { filename: 'hangar.js' });
  const g = e => vm.runInContext(e, ctx);
  return { g, errs, calls, ctx, pre };
}
let ok = 0; const T = (n, f) => { try { f(); console.log('PASS', n); ok++ } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };

const W = load(), P = W.g('MPS.hangar'), B = P && P.ob;
T('بتتبني من غير أخطاء ومن غير ما تعدّل TG', () => { assert.deepStrictEqual(W.errs, []); assert.strictEqual(W.g('TG'), null) });
T('MPS.hangar بنفس القيم القديمة', () => {
  assert.strictEqual(P.n, 'حظيرة الطائرات'); assert.strictEqual(P.b, 37); assert.deepStrictEqual([...P.a], [-28, 28]); assert.deepStrictEqual([...P.e], [28, -28]);
  assert.strictEqual(P.r, 5); assert.deepStrictEqual([...P.s], [0, 20]); assert.strictEqual(P.hi, 1.15); assert.strictEqual(P.si, .12);
});
const BASE = 4 + 12 + 6 + 24;                                              // جدران + حاويات + صناديق + مقاتلتين (12 لكل واحدة)
T('صناديق التصادم: الأساس (46) + التفاصيل الصلبة (مكتب، 4 أرفف، 4 ترابيز، 2 دولاب، 8 براميل، إطارات، GPU، عربية خدمة، 2 عربية شنط، ونش محرك، 3 باليتات، 4×2 حواجز) = 82', () => assert.strictEqual(B.length, BASE + 1 + 4 + 4 + 2 + 8 + 1 + 1 + 1 + 2 + 1 + 3 + 8, 'OB=' + B.length));
T('الزخارف اتدمجت في قطعتين بس (عادية + منوّرة) وفيها تفاصيل كتير', () => { assert.strictEqual(W.calls.merged.length, 2); assert.ok(W.calls.merged[0] > 150 && W.calls.merged[1] > 10, W.calls.merged.join()) });
T('التفاصيل الجديدة الصلبة مش داخلة في بعض ولا في الأساس', () => {
  const ov = (a, b) => Math.abs(a.x - b.x) < a.hx + b.hx - .05 && Math.abs(a.z - b.z) < a.hz + b.hz - .05;
  for (let i = BASE; i < B.length; i++) for (let j = 4; j < B.length; j++) if (i != j) assert.ok(!ov(B[i], B[j]), 'تداخل ' + JSON.stringify(B[i]) + ' مع ' + JSON.stringify(B[j]));
});
T('الجدران الأربعة موجودة بحدود الخريطة (±40)', () => {
  const w = B.slice(0, 4); assert.strictEqual(JSON.stringify(w.map(b => [b.x, b.z])), '[[0,-40],[0,40],[-40,0],[40,0]]');
});
T('مجسمات الرصاص (OM) فيها الجدران والحاويات والصناديق', () => assert.ok(P.om.length >= 4 + 1 + 7 + 12 + 4 + 6, 'OM=' + P.om.length));
T('مفيش تسريب: OB/OM بتاعة الخريطة الشغالة فضلت زي ما هي', () => {
  assert.strictEqual(W.g('OB.length'), 1); assert.strictEqual(W.g('OM.length'), 1); assert.strictEqual(W.g('OB[0].x'), -999); assert.strictEqual(W.g('OM[0]'), 'airportMesh');
});
T('كل صناديق التصادم جوه الحظيرة (±41)', () => { for (const b of B) assert.ok(Math.abs(b.x) + b.hx <= 41.2 && Math.abs(b.z) + b.hz <= 41.2, JSON.stringify(b)) });
const inBox = (x, z, m = 0) => B.some(b => Math.abs(x - b.x) < b.hx + m && Math.abs(z - b.z) < b.hz + m);
T('قاعدتين الظهور (a / e / s) والنص مش جوه أي مجسم', () => { for (const p of [P.a, P.e, P.s]) assert.ok(!inBox(p[0], p[1], .6), 'جوه مجسم: ' + p) });
T('صناديق الذخيرة والعربيتين مش جوه أي مجسم', () => {
  for (const p of W.g('CRC.hangar')) assert.ok(!inBox(p[0], p[1], 1), 'crate ' + p);
  for (const p of W.g('CRC.hangar')) assert.ok(!inBox(-p[0], -p[1], 1), 'crate مقلوب ' + p);   // صندوق قاعدة العدو (مقلوب)
  const t = W.g('TRC.hangar'); assert.strictEqual(t.length, 2); for (const p of t) assert.ok(!inBox(p[0], p[1], 2), 'truck ' + p);
  assert.strictEqual(W.g('CRC.hangar').length, 5);
});
T('البقع + ظلال التلامس اتضافت على مجموعة الحظيرة بنفس صناديق التصادم', () => { assert.strictEqual(W.calls.decal, 1); assert.strictEqual(W.calls.shadows, 1); assert.strictEqual(W.calls.shadowList, B) });
T('مخفية وقت التحميل (المطار هو الشغال) وبتظهر لما نختارها بس', () => {
  const G = W.calls.shadowParent; assert.strictEqual(G.visible, false);
  W.g("loadMap('hangar')"); assert.strictEqual(G.visible, true); assert.strictEqual(W.g('dust.material.opacity'), .55); assert.strictEqual(W.g('flare.visible'), false);
  W.g("flare.visible=true;dust.material.opacity=.32;loadMap('airport')"); assert.strictEqual(G.visible, false); assert.strictEqual(W.g('dust.material.opacity'), .32);
});
T('جودة الرسوميات: عدد اللمبات الشغالة بيتبع QN().hl', () => {
  const G = W.calls.shadowParent, L = G.children.filter(c => c.isPointLight); assert.strictEqual(L.length, 2);
  W.g('QN=()=>({ct:512,dt:1024,hl:1})'); W.ctx.window.applyMapQ(); assert.deepStrictEqual(L.map(l => l.visible), [true, false]);
});
console.log(ok + ' passed');
