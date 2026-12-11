// اختبار خريطة المطار الجديدة (www/airport.js) بمحاكاة بسيطة لـ three.js: بتتبني من غير أخطاء، المعالم الأساسية كلها اتحطت،
// القاعدتين فاضيين، صناديق التصادم جوه السور، وتوزيع التصادم واحد عند كل اللاعبين (مش بيعتمد على Math.random).
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = process.argv[2] || path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'www/airport.js'), 'utf8');

class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this } copy(o) { this.x = o.x; this.y = o.y; this.z = o.z; return this }
  setFromMatrixPosition(m) { this.x = m.e[12]; this.y = m.e[13]; this.z = m.e[14]; return this } fromBufferAttribute(a, i) { this.x = a.arr[i * 3]; this.y = a.arr[i * 3 + 1]; this.z = a.arr[i * 3 + 2]; return this }
  applyMatrix4(m) { this.x += m.e[12]; this.y += m.e[13]; this.z += m.e[14]; return this } applyMatrix3() { return this } normalize() { return this } setScalar(s) { this.x = this.y = this.z = s } }
class M4 { constructor() { this.e = new Array(16).fill(0) } }
class Col { constructor() { this.r = this.g = this.b = 0 } copy() { return this } }
class O3 { constructor() { this.position = new V3(); this.rotation = { x: 0, y: 0, z: 0 }; this.scale = new V3(1, 1, 1); this.children = []; this.parent = null; this.userData = {}; this.matrixWorld = new M4(); this.visible = true }
  add(...o) { for (const c of o) { c.parent = this; this.children.push(c) } return this } remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); o.parent = null }
  traverse(f) { f(this); for (const c of this.children.slice()) c.traverse(f) }
  updateMatrixWorld() { const p = this.parent ? this.parent.matrixWorld.e : new Array(16).fill(0); this.matrixWorld.e = p.slice(); this.matrixWorld.e[12] += this.position.x; this.matrixWorld.e[13] += this.position.y; this.matrixWorld.e[14] += this.position.z; for (const c of this.children) c.updateMatrixWorld() } }
class Attr { constructor(a, n) { this.arr = a; this.count = a.length / n } getX(i) { return this.arr[i] } }
class Geo { constructor() { this.attributes = {}; this.index = null } setAttribute(k, a) { this.attributes[k] = a } dispose() { } }
const prim = nv => class extends Geo { constructor() { super(); const a = new Array(nv * 3).fill(0); this.attributes.position = new Attr(a, 3); this.attributes.normal = new Attr(a, 3); this.index = new Attr(Array.from({ length: nv }, (_, i) => i), 1) } };
class Mesh extends O3 { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isMesh = true } }
class Mat { constructor(o = {}) { Object.assign(this, o); this.color = new Col(); this.side = o.side || 0 } }
class Lam extends Mat { get isMeshLambertMaterial() { return true } }
const THREEs = { Group: O3, Mesh, Vector3: V3, Matrix3: class { getNormalMatrix() { return this } }, Color: Col, FrontSide: 0, DoubleSide: 2,
  BoxGeometry: prim(24), CylinderGeometry: prim(60), SphereGeometry: prim(100), ConeGeometry: prim(40), RingGeometry: prim(60), PlaneGeometry: prim(4),
  MeshLambertMaterial: Lam, MeshBasicMaterial: Mat, CanvasTexture: class { constructor() { this.repeat = new V3(); this.offset = new V3() } }, RepeatWrapping: 1, BufferGeometry: Geo, Float32BufferAttribute: Attr, Fog: class { }, Sprite: O3 };
const canvas = () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' || k === 'createLinearGradient') ? () => ({ addColorStop() { } }) : () => { }, set: () => true }) });

function load(seed) {
  let s = seed; const M = Object.create(Math); M.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const errs = [], MPS = { airport: { ob: [], om: [] } }, CRC = {}, TRC = {}, airKids = [], loaded = [];
  const ctx = vm.createContext({ THREE: THREEs, MPS, CRC, TRC, airKids, S: { add() { } }, MP: MPS.airport, loadMap: k => loaded.push(k), document: { createElement: canvas },
    performance: { now: () => 0 }, requestAnimationFrame() { }, console: { error: (m, e) => errs.push(String(m) + (e ? ': ' + (e.stack || e) : '')), log() { } }, Math: M });
  ctx.window = ctx; vm.runInContext(src, ctx, { filename: 'airport.js' });
  return { MPS, CRC, TRC, airKids, loaded, errs, skipped: ctx.__airportSkipped };
}
let ok = 0; const T = (n, f) => { try { f(); console.log('PASS', n); ok++ } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };

const W = load(123456), P = W.MPS.airport, OB = P.ob, A = [-128, -8], E = [128, -8];
T('بتتبني من غير أخطاء وبتعيد تهيئة الخريطة', () => { assert.deepStrictEqual(W.errs, []); assert.deepStrictEqual(W.loaded, ['airport']); assert.strictEqual(W.airKids.length, 1) });
T('فيه صناديق تصادم وقطع مدمجة', () => { assert.ok(OB.length > 90, 'OB=' + OB.length); assert.ok(P.om.length > 20 && P.om.length < 400, 'chunks=' + P.om.length) });
T('كل المعالم الأساسية اتحطت (ما اتشالتش بسبب تداخل)', () => {
  for (const n of ['terminal', 'plane1', 'plane2', 'plane3', 'bridge1', 'bridge2', 'stairs1', 'stairs2', 'tower', 'unfinished', 'hangar1', 'hangar2', 'rampL', 'rampR', 'burnbus', 'saucer', 'mastL', 'heli'])
    assert.ok(!W.skipped.includes(n), n + ' اتشال');
  for (const n of ['basecover', 'armored', 'tug1', 'tug2', 'suv0', 'suv1', 'suv2', 'tech0', 'tech1', 'tech2', 'sand0', 'sand1', 'fuel1', 'fuel2', 'barrier0', 'barrier1', 'barrier2', 'windsock'])
    assert.ok(!W.skipped.includes(n), n + ' اتشال') });
T('القاعدتين فاضيين (مفيش تصادم 13م حوالين نقطة الظهور)', () => { for (const c of [A, E]) assert.deepStrictEqual(OB.filter(b => Math.abs(b.x - c[0]) < b.hx + 13 && Math.abs(b.z - c[1]) < b.hz + 13), []) });
T('كل الصناديق جوه السور', () => assert.deepStrictEqual(OB.filter(b => b.x - b.hx < -159.1 || b.x + b.hx > 159.1 || b.z - b.hz < -119.1 || b.z + b.hz > 119.1), []));
T('صناديق الذخيرة ليها مكان حر عند القاعدتين', () => {
  const free = p => Math.abs(p[0]) < 157 && Math.abs(p[1]) < 117 && !OB.some(b => Math.abs(p[0] - b.x) < b.hx + 1.6 && Math.abs(p[1] - b.z) < b.hz + 1.6);
  assert.ok(W.CRC.airport.every(free), 'ناحيتك'); assert.ok(W.CRC.airport.map(p => [E[0] - (p[0] - A[0]), E[1] - (p[1] - A[1])]).every(free), 'ناحية العدو') });
T('تصادم المطار واحد عند كل اللاعبين حتى لو Math.random اختلف', () => { assert.strictEqual(JSON.stringify(load(999).MPS.airport.ob), JSON.stringify(OB)) });
T('السير: بيطلع من الأرض لحد منصة، واللاعب يقدر يطلعه خطوة خطوة', () => {
  const R = { cx: -24.9, cz: 25.5, yw: -Math.PI / 3 }, c = Math.cos(R.yw), s = Math.sin(R.yw), at = lz => [R.cx + lz * s, R.cz + lz * c];
  const gh = P.gh; let prev = gh(...at(14.5)); assert.strictEqual(prev, 0);
  for (let lz = 13.7; lz >= -26.6; lz -= .09) { const h = gh(...at(lz)); assert.ok(h <= prev + .12 + .09 * 1.1, 'خطوة عالية عند ' + lz.toFixed(1)); assert.ok(h >= prev - 1e-9, 'نزلة في نص السير'); prev = h }
  assert.ok(Math.abs(prev - 5.15) < .01, 'المنصة فوق: ' + prev);
  assert.strictEqual(gh(...[R.cx + 3.5 * c, R.cz - 3.5 * s]), 0, 'جنب السير أرض عادية') });
T('السير بيشد اللاعب لفوق ومش بيدفعه برّه السير', () => {
  const R = { cx: 24.9, cz: 25.5, yw: Math.PI / 3 }, c = Math.cos(R.yw), s = Math.sin(R.yw), at = lz => ({ x: R.cx + lz * s, z: R.cz + lz * c });
  const p = at(0), z0 = p.z, x0 = p.x; P.belt(p, 1); const lz1 = (p.x - R.cx) * s + (p.z - R.cz) * c;
  assert.ok(lz1 < -3 && lz1 > -3.3, 'اتحرك لفوق ' + lz1); assert.ok(Math.abs((p.x - R.cx) * c - (p.z - R.cz) * s) < 1e-9, 'فضل في نص السير');
  const top = at(-25); const t0 = JSON.stringify(top); P.belt(top, 1); assert.strictEqual(JSON.stringify(top), t0, 'مفيش شد على المنصة');
  const out = { x: 0, z: 0 }; P.belt(out, 1); assert.deepStrictEqual([out.x, out.z], [0, 0]) });

// ---- لاعب افتراضي بنفس قواعد game.js (pushB + حد الصعود): يدخل البرج ويطلع السلم الحلزوني، ويطلع سلم الترمينال ----
function walker(x, z) {
  const o = { x, z, y: 0 };
  const push = () => { for (let t = 0; t < 2; t++) for (const b of OB) { if (b.h !== undefined && b.h <= o.y + .2) continue; const dx = o.x - b.x, dz = o.z - b.z;
    if (Math.abs(dx) < b.hx + .5 && Math.abs(dz) < b.hz + .5) { const px = b.hx + .5 - Math.abs(dx), pz = b.hz + .5 - Math.abs(dz); if (px < pz) o.x += Math.sign(dx || 1) * px; else o.z += Math.sign(dz || 1) * pz } } };
  o.go = (tx, tz) => { for (let i = 0; i < 400 && Math.hypot(tx - o.x, tz - o.z) > .15; i++) { const ox = o.x, oz = o.z, d = Math.hypot(tx - o.x, tz - o.z), st = Math.min(.1, d);
      o.x += (tx - o.x) / d * st; o.z += (tz - o.z) / d * st; push();
      const lim = o.y + .12 + Math.hypot(o.x - ox, o.z - oz) * 1.1;
      if (P.gh(o.x, o.z) > lim) { if (P.gh(o.x, oz) <= lim) o.z = oz; else if (P.gh(ox, o.z) <= lim) o.x = ox; else { o.x = ox; o.z = oz } }
      o.y = P.gh(o.x, o.z) } return Math.hypot(tx - o.x, tz - o.z) <= .3 };
  return o;
}
T('البرج: اللاعب يدخل من الباب ويطلع السلم الحلزوني لغرفة التحكم (24م)', () => {
  const w = walker(25, 104); assert.ok(w.go(19, 104), 'الباب'); assert.ok(w.go(20.2, 104), 'جوه');
  for (let t = .9; t < 6.05; t += .02) { const m = Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))), r = 4 / m; assert.ok(w.go(16 + r * Math.cos(t), 102 + r * Math.sin(t)), 'السلم عند زاوية ' + t.toFixed(2) + ' y=' + w.y.toFixed(1)) }
  const e = w.go(16, 100.8); assert.ok(e, 'الغرفة x=' + w.x.toFixed(2) + ' z=' + w.z.toFixed(2) + ' y=' + w.y.toFixed(2)); assert.ok(w.y > 23.9, 'y=' + w.y) });
T('البرج: من برّه مفيش دخول غير من الباب، ومن الأرض مفيش طلوع على العمود', () => { const w = walker(16, 112); w.go(16, 102); assert.ok(Math.hypot(w.x - 16, w.z - 102) > 5, 'دخل من الحيطة'); const v = walker(20.5, 104.5); v.go(16, 102); assert.ok(v.y < 1, 'طلع العمود') });
T('الترمينال: سلم الدور العلوي (غرب وشرق) بيوصل للبلكونة، ومفيش دخول تحتها', () => {
  for (const s of [1, -1]) { const w = walker(s * 69.5, -80); assert.ok(w.go(s * 69.5, -86), 'سلم'); assert.ok(w.go(s * 69.5, -97), 'فوق'); assert.ok(Math.abs(w.y - 5) < .01, 'y=' + w.y); assert.ok(w.go(s * 70, -102), 'البلكونة x=' + w.x.toFixed(2) + ' z=' + w.z.toFixed(2) + ' y=' + w.y.toFixed(2));
    const v = walker(s * 64, -90); v.go(s * 64, -101); assert.ok(v.y < 1 && v.z > -96, 'دخل تحت البلكونة') } });
T('الهنجر: اللاعب يدخل من الباب لجوه ويوصل لآخره', () => { for (const x of [-25, 60]) { const w = walker(x, 88); assert.ok(w.go(x + 1, 95), 'جوه'); assert.ok(w.go(x + 8, 102) && w.go(x - 8, 94), 'يتحرك'); const v = walker(x - 14, 88); v.go(x - 14, 100); assert.ok(v.z < 92, 'دخل من الحيطة') } });
T('الأوتوبيس: اللاعب يدخل من الباب ويمشي بين العربيتين المفصليتين، ومن الحيطة مفيش', () => { for (const [bx, bz] of [[-5, 48], [35, 56], [0, -27]]) {
  const w = walker(bx + 4.6, bz + 5); assert.ok(w.go(bx + 4.6, bz + 3), 'قدّام الباب'); assert.ok(w.go(bx + 4.6, bz), 'جوه'); assert.ok(w.go(bx - 4.6, bz), 'عدّى المفصل x=' + w.x.toFixed(1));
  const v = walker(bx - 7.2, bz + 5); v.go(bx - 7.2, bz); assert.ok(v.z > bz + 1.5, 'دخل من الحيطة') } });
console.log(ok + ' passed');
