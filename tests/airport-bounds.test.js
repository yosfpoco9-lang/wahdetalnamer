// اختبار حدود التصادم في خريطة المطار مقابل الأشكال المرسومة فعلًا (www/airport.js).
// بيحمّل الخريطة بمحاكاة three.js بتسجّل أبعاد كل صندوق/أسطوانة وتحوّلها لإحداثيات العالم، وبيتأكد من اتجاهين:
//  1) "حيطان وهمية": أي صندوق تصادم (للاعب على الأرض) لازم يبقى فوق مجسم حقيقي، مش مساحة فاضية بتمنعك قبل ما توصل للمجسم.
//  2) "مجسم من غير تصادم": أي جزء بيلمس مستوى جسم اللاعب (من الأرض لحد 1.75م) لازم يبقى عليه تصادم (يعدّي منه اللاعب = غلط).
// وبعدها فحوصات سلوكية: العجل والسلالم والجسور والطيارات.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = process.argv[2] || path.resolve(__dirname, '..');
let src = fs.readFileSync(path.join(ROOT, 'www/airport.js'), 'utf8');
const SRC0 = src; src = src.replace('chunks = mergeStatic(Q, 26, true);', 'chunks = [];').replace('mergeStatic(RG, Infinity, false);', '');
assert.ok(src !== SRC0, 'الصيغة اتغيّرت في airport.js، حدّث الاختبار');

const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const mul = (a, b) => { const o = new Array(16).fill(0); for (let i = 0; i < 4; i++)for (let j = 0; j < 4; j++)for (let k = 0; k < 4; k++)o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o };
function local(p, r, s) { const a = Math.cos(r.x || 0), b = Math.sin(r.x || 0), c = Math.cos(r.y || 0), d = Math.sin(r.y || 0), e = Math.cos(r.z || 0), f = Math.sin(r.z || 0), ae = a * e, af = a * f, be = b * e, bf = b * f;
  const m = [c * e, af + be * d, bf - ae * d, 0, -c * f, ae - bf * d, be + af * d, 0, d, -b * c, a * c, 0, p.x, p.y, p.z, 1]; for (let i = 0; i < 3; i++) { m[i] *= s.x; m[4 + i] *= s.y; m[8 + i] *= s.z } return m }
class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this } copy(o) { this.x = o.x; this.y = o.y; this.z = o.z; return this } setScalar(s) { this.x = this.y = this.z = s } }
const ALL = [];
class O3 { constructor() { this.position = new V3(); this.rotation = { x: 0, y: 0, z: 0 }; this.scale = new V3(1, 1, 1); this.children = []; this._p = null; this.userData = {}; this.visible = true }
  add(...o) { for (const c of o) { c._p = this; this.children.push(c) } return this } remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1) } traverse(f) { f(this); for (const c of this.children.slice()) c.traverse(f) }
  wm() { const l = local(this.position, this.rotation, this.scale); return this._p ? mul(this._p.wm(), l) : l } }
class Geo { constructor(kind, a) { this.kind = kind; this.a = a } dispose() { } }
const G = k => class extends Geo { constructor(...a) { super(k, a) } };
class Mesh extends O3 { constructor(g, m) { super(); this.geometry = g; this.material = m; ALL.push(this) } }
class Mat { constructor(o = {}) { Object.assign(this, o) } }
const T3 = { Group: O3, Mesh, Vector3: V3, BoxGeometry: G('box'), CylinderGeometry: G('cyl'), SphereGeometry: G('sph'), ConeGeometry: G('cone'), RingGeometry: G('ring'), PlaneGeometry: G('plane'),
  MeshLambertMaterial: Mat, MeshBasicMaterial: Mat, CanvasTexture: class { constructor() { this.repeat = new V3(); this.offset = new V3() } }, RepeatWrapping: 1, FrontSide: 0, DoubleSide: 2, Fog: class { }, Sprite: O3 };
const canvas = () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() { } }), set: () => true }) });
let sd = 123456; const MM = Object.create(Math); MM.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const errs = [], MPS = { airport: { ob: [], om: [] } };
const ctx = vm.createContext({ THREE: T3, MPS, CRC: {}, TRC: {}, airKids: [], S: { add() { } }, MP: MPS.airport, loadMap() { }, document: { createElement: canvas }, performance: { now: () => 0 }, requestAnimationFrame() { }, console: { error: (m, e) => errs.push(String(m) + (e ? (e.stack || e) : '')), log() { } }, Math: MM });
ctx.window = ctx; vm.runInContext(src, ctx, { filename: 'airport.js' });
const P = MPS.airport, OB = P.ob;

// ---- أجزاء مرسومة: صناديق (بصمة موجّهة) + اسطوانات/كور (مستطيل محيط) ----
const HEAD = 1.75, parts = [];
for (const m of ALL) { const g = m.geometry, k = g.kind; if (!['box', 'cyl', 'cone', 'sph'].includes(k) || m.userData.keep) continue;
  let hw, hh, hd; if (k === 'box') [hw, hh, hd] = [g.a[0] / 2, g.a[1] / 2, g.a[2] / 2]; else if (k === 'cyl') { hw = hd = Math.max(g.a[0], g.a[1]); hh = g.a[2] / 2 } else if (k === 'cone') { hw = hd = g.a[0]; hh = g.a[1] / 2 } else hw = hh = hd = g.a[0];
  const W = m.wm(), tilted = Math.abs(m.rotation.x) > 1e-6 || Math.abs(m.rotation.z) > 1e-6; let p = m; while (p._p) p = p._p;
  const ex = [], ey = [], ez = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * hw, y = sy * hh, z = sz * hd; ex.push(W[0] * x + W[4] * y + W[8] * z + W[12]); ey.push(W[1] * x + W[5] * y + W[9] * z + W[13]); ez.push(W[2] * x + W[6] * y + W[10] * z + W[14]) }
  parts.push({ k, W, hw, hd, tilted, x0: Math.min(...ex), x1: Math.max(...ex), y0: Math.min(...ey), y1: Math.max(...ey), z0: Math.min(...ez), z1: Math.max(...ez), tr: !!m.material.transparent }) }
// نقط على بصمة الجزء على الأرض (موجّهة للصناديق اللي مش مايلة)
function footprint(p, step) { const out = [];
  if (p.k === 'box' && !p.tilted) { const nu = Math.max(1, Math.ceil(p.hw * 2 / step)), nv = Math.max(1, Math.ceil(p.hd * 2 / step));
    for (let i = 0; i <= nu; i++)for (let j = 0; j <= nv; j++) { const u = -p.hw + p.hw * 2 * i / nu, v = -p.hd + p.hd * 2 * j / nv; out.push([p.W[0] * u + p.W[8] * v + p.W[12], p.W[2] * u + p.W[10] * v + p.W[14]]) } }
  else { const nu = Math.max(1, Math.ceil((p.x1 - p.x0) / step)), nv = Math.max(1, Math.ceil((p.z1 - p.z0) / step)); for (let i = 0; i <= nu; i++)for (let j = 0; j <= nv; j++)out.push([p.x0 + (p.x1 - p.x0) * i / nu, p.z0 + (p.z1 - p.z0) * j / nv]) }
  return out }
// نفس منطق pushB في game.js: اللاعب (نص قطره r) على ارتفاع y
const blocks = (b, x, z, y, r) => !(b.h !== undefined && b.h <= y + .2) && !(b.y0 !== undefined && b.y0 >= y + HEAD) && Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r;
const solidAt = (x, z, y = 0, r = .5) => OB.some(b => blocks(b, x, z, y, r));
const inBox = (b, x, z, m = 0) => Math.abs(x - b.x) <= b.hx + m && Math.abs(z - b.z) <= b.hz + m;

let ok = 0; const Tt = (n, f) => { try { f(); console.log('PASS', n); ok++ } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };
const f1 = n => n.toFixed(1);
const inRamp = (x, z) => Math.abs(Math.abs(x) - 25) < 27 && z > 8 && z < 45 && Math.abs(x) > 1;      // السيور (بتتحكم فيها MP.gh مش صناديق)
const inSpiral = (x, z) => Math.abs(x - 16) < 7 && Math.abs(z - 102) < 7;                            // سلم البرج الحلزوني (MP.gh)
const inMezz = (x, z) => Math.abs(x) > 61.5 && Math.abs(x) < 72 && z > -107.5 && z < -85;            // سلم وبلكونة الترمينال (MP.gh)

Tt('الخريطة اتبنت من غير أخطاء', () => assert.deepStrictEqual(errs, []));

Tt('مفيش حيطان وهمية: كل صندوق تصادم فوق مجسم حقيقي (مش مساحة فاضية)', () => {
  const lv = parts.filter(p => !p.tr && p.y0 < HEAD && p.y1 > .05 && p.x0 > -165 && p.x1 < 165 && p.z0 > -125 && p.z1 < 125 && p.x1 - p.x0 < 250 && p.z1 - p.z0 < 250);
  const any = parts.filter(p => !p.tr && p.y0 < HEAD + 3.2 && p.y1 > .05 && p.x1 - p.x0 < 250 && p.z1 - p.z0 < 250);
  const bad = [];
  OB.forEach((b, i) => { if (Math.abs(b.z) > 116) return;                                                    // السور
    const src = b.y0 !== undefined ? any : lv, cov = (x, z) => src.some(p => x >= p.x0 - .4 && x <= p.x1 + .4 && z >= p.z0 - .4 && z <= p.z1 + .4);
    let n = 0, t = 0; const nx = Math.max(1, Math.ceil(b.hx * 2 / .8)), nz = Math.max(1, Math.ceil(b.hz * 2 / .8));
    for (let a = 0; a <= nx; a++)for (let c = 0; c <= nz; c++) { t++; if (!cov(b.x - b.hx + b.hx * 2 * a / nx, b.z - b.hz + b.hz * 2 * c / nz)) n++ }
    if (n / t > .4) bad.push(`x=${f1(b.x)} z=${f1(b.z)} نص-عرض ${f1(b.hx)}×${f1(b.hz)} فاضي ${(n / t * 100) | 0}%`) });
  assert.ok(!bad.length, bad.length + ' صندوق فوق مساحة فاضية:\n   ' + bad.slice(0, 8).join('\n   ')) });

Tt('مفيش مجسم بيعدّي منه اللاعب: كل جزء مرسوم من الأرض لـ 1.75م عليه تصادم', () => {
  const vis = parts.filter(p => p.k === 'box' && !p.tilted && !p.tr && p.y0 < HEAD && p.y1 > .3 && p.y1 - p.y0 > .25 && Math.min(p.hw, p.hd) * 2 >= .45 && p.hw * p.hd * 4 > .5 && p.x0 > -160 && p.x1 < 160 && p.z0 > -120 && p.z1 < 120);
  const bad = [];
  for (const p of vis) { const pts = footprint(p, 1).filter(([x, z]) => !inRamp(x, z) && !inSpiral(x, z) && !inMezz(x, z)); if (pts.length < 2) continue;
    let miss = 0; for (const [x, z] of pts) if (!OB.some(b => b.y0 === undefined && inBox(b, x, z, .12))) miss++;
    if (miss / pts.length > .5 && p.y1 - p.y0 > .6) bad.push(`X[${f1(p.x0)},${f1(p.x1)}] Z[${f1(p.z0)},${f1(p.z1)}] Y[${f1(p.y0)},${f1(p.y1)}]`) }
  const u = [...new Set(bad)]; assert.ok(!u.length, u.length + ' جزء بدون تصادم:\n   ' + u.slice(0, 8).join('\n   ')) });

// ---- سلوك: الطيارات (تحتها يعدّي، العجل بيمنع، وتقدر توصل لجنب العجل) ----
const planes = [[-45, -38, .08], [40, -38, -.07], [-104, 50, .9]];
const L2W = (p, lx, lz) => { const c = Math.cos(p[2]), s = Math.sin(p[2]); return [p[0] + lx * c + lz * s, p[1] - lx * s + lz * c] };
Tt('الطيارات: بتعدّي تحت البدن (3.2م) وبتتمنع من العجل بس', () => { for (const p of planes) {
  for (const lx of [-25, -12, 8, 14, 24]) { const [x, z] = L2W(p, lx, 0); assert.ok(!solidAt(x, z), `تحت بدن الطيارة (${p}) عند x=${lx} اتمنعت`) }
  for (const [lx, lz] of [[19, 0], [0, 4.8], [0, -4.8]]) { const [x, z] = L2W(p, lx, lz); assert.ok(solidAt(x, z), `العجل (${lx},${lz}) من غير تصادم`) } } });
Tt('الطيارات: توصل لجنب العجل (أقل من 1.3م) من غير ما يمنعك صندوق وهمي', () => { for (const p of planes) {
  for (const [lx, lz] of [[19, 2.0], [19, -2.0], [24, 0], [0, 6.9], [0, -6.9], [0, 3.1], [3.2, 4.8], [-3.2, -4.8]]) { const [x, z] = L2W(p, lx, lz); assert.ok(!solidAt(x, z), `واقف قدام العجل عند (${lx},${lz}) واتمنعت`) } } });
Tt('الطيارات: اللاعب العالي (واقف على حاجة ≥1.5م) بيخبط في البدن', () => { for (const p of planes) { const [x, z] = L2W(p, -10, 0); assert.ok(solidAt(x, z, 1.6), 'البدن من غير تصادم للي فوق') } });

// ---- الجسور (مرفوعة 3م): تحتها يعدّي إلا الرجلين ----
Tt('جسور الصعود: تعدّي تحتها، والرجلين بتمنع', () => { for (const bx of [-31, 54]) {
  for (const z of [-76, -70, -66, -56, -50, -46]) if (z !== -60 && z !== -72) assert.ok(!solidAt(bx + 1.2, z), `تحت الجسر x=${bx} z=${z} اتمنعت`);
  for (const z of [-60, -72]) assert.ok(solidAt(bx, z), `رجل الجسر z=${z} من غير تصادم`);
  assert.ok(solidAt(bx, -66, 1.5), 'النفق من غير تصادم للي واقف فوق') } });
Tt('سلالم الطيارة: الجسم والدرجتين على الأرض بتمنع، وتحت الدرجات العالية والجنب مفتوح', () => { for (const sx of [-63, 22]) {
  assert.ok(solidAt(sx, -27.7), 'جسم السلم'); assert.ok(solidAt(sx, -29.5), 'أول درجة');
  assert.ok(!solidAt(sx, -33.2), 'تحت الدرجات العالية'); assert.ok(!solidAt(sx, -23.5), 'قدام السلم (كان محجوز 6م زيادة)'); assert.ok(!solidAt(sx + 4.2, -29), 'جنب السلم') } });

// ---- مجسمات اتصلحت ----
Tt('المبنى تحت الإنشاء: الأعمدة ليها تصادم، والأرض مش مرفوعة', () => {
  for (const x of [103, 113, 123, 133]) for (const z of [-80, -72, -64]) assert.ok(solidAt(x, z), `عمود (${x},${z}) من غير تصادم`);
  assert.ok(!solidAt(110, -76), 'بين الأعمدة لازم يبقى مفتوح') });
Tt('الترمينال: أعمدة الواجهة والكاونتر ليهم تصادم', () => { for (let k = 0; k < 6; k++) assert.ok(solidAt(-48 + k * 24, -82), 'عمود الواجهة ' + k); assert.ok(solidAt(0, -104), 'الكاونتر') });
Tt('الهليكوبتر والصحن الطاير: الركن الفاضي مش محجوز', () => {
  const h = [135, 64, .6]; for (const [lx, lz] of [[0, 0], [-3, 1], [3, -1]]) { const [x, z] = L2W(h, lx, lz); assert.ok(solidAt(x, z), 'جسم الهليكوبتر') }
  for (const [lx, lz] of [[0, 4.6], [0, -4.6], [6.6, 0]]) { const [x, z] = L2W(h, lx, lz); assert.ok(!solidAt(x, z), 'مساحة فاضية جنب الهليكوبتر (' + lx + ',' + lz + ')') }
  assert.ok(solidAt(-122, -98) && solidAt(-140, -98) && solidAt(-104, -98), 'جسم الصحن'); assert.ok(!solidAt(-90.5, -113.5) && !solidAt(-153, -83.5) && !solidAt(-153, -112), 'أركان الصحن لازم تبقى فاضية') });
Tt('الهنجر: ألواح الأبواب الصفرا ليها تصادم', () => { for (const hx of [-25, 60]) assert.ok(solidAt(hx - 17.5, 91.8) && solidAt(hx + 17.5, 91.8), 'لوح باب الهنجر ' + hx) });
console.log(ok + ' passed');

// ---- مجسمات اتضبط تصادمها على الشكل الفعلي (مش مربع حجز كبير) ----
// putNear ممكن يزحزح المجسم عن مكانه الاسمي، فبندوّر على الصناديق الفعلية.
const near = (b, w, h) => Math.abs(b.hx - w) < .01 && Math.abs(b.hz - h) < .01;
Tt('البراميل: تصادم لكل برميل (5 لكل مجموعة) مش مربع واحد كبير', () => {
  const d = OB.filter(b => near(b, .47, .47)); assert.ok(d.length >= 5 && d.length % 5 === 0, 'عدد صناديق البراميل ' + d.length);
  assert.ok(!OB.some(b => near(b, 1.68, 1.53)), 'لسه فيه مربع براميل كبير');
  for (const b of d) assert.ok(!OB.some(c => c !== b && near(c, 1.68, 1.53))) });
Tt('صواري الإضاءة: تصادم الأسطوانة (نص قطر .45) مش مربع 1.4م', () => { assert.ok(solidAt(-135, 98)); assert.ok(!solidAt(-135 + 1.3, 98), 'حيطة وهمية جنب الصاري'); assert.ok(!OB.some(b => near(b, .7, .7) && b.h === undefined && Math.abs(b.x + 135) < .1 && Math.abs(b.z - 98) < .1), 'مربع الحجز لسه متحول لتصادم') });
Tt('أعمدة واجهة الترمينال: 2.6م مش 3م', () => { assert.ok(solidAt(0, -69.5)); assert.ok(!solidAt(1.9, -69.5), 'حيطة وهمية جنب العمود') });
Tt('التراكتور: الكابينة + 3 عربيات كل واحدة لوحدها (مش صندوق واحد 16م)', () => {
  assert.ok(!OB.some(b => Math.abs(b.hx - 8.325) < .05 && Math.abs(b.hz - 1.25) < .05), 'لسه صندوق واحد طويل للتراكتور');
  const carts = OB.filter(b => b.hz > 1.1 && b.hz < 1.4 && b.hx > 1.7 && b.hx < 1.95); assert.ok(carts.length >= 6 && carts.length % 3 === 0, 'عربيات التراكتور ' + carts.length) });
Tt('السيور: تصادم 8×2.4 على الجسم نفسه', () => { assert.ok(solidAt(75, 46)); assert.ok(!solidAt(75, 46 + 2.3), 'حيطة وهمية جنب السير') });
console.log('extended checks done');
