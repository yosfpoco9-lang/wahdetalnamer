// اختبار القنبلة والسكينة (www/weapons/grenade.js و knife.js) بعالم vm وTHREE مبسّط
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const DIR = path.resolve(__dirname, '../www/weapons');
const T = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };

class V3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this } copy(o) { return this.set(o.x, o.y, o.z) } clone() { return new V3(this.x, this.y, this.z) }
  add(o) { this.x += o.x; this.y += o.y; this.z += o.z; return this } multiplyScalar(k) { this.x *= k; this.y *= k; this.z *= k; return this }
  addScaledVector(o, k) { this.x += o.x * k; this.y += o.y * k; this.z += o.z * k; return this } length() { return Math.hypot(this.x, this.y, this.z) }
  normalize() { const l = this.length() || 1; return this.multiplyScalar(1 / l) } transformDirection() { return this }
  crossVectors(a, b) { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x) }
  reflect(n) { const d = 2 * (this.x * n.x + this.y * n.y + this.z * n.z); return this.set(this.x - d * n.x, this.y - d * n.y, this.z - d * n.z) }
}
const col = () => ({ setHex(h) { this.h = h } });
const obj = () => ({ position: new V3(), rotation: { x: 0, y: 0, z: 0, set() {} }, scale: { y: 1 }, visible: true, userData: {}, children: [], add(c) { this.children.push(c) } });
const THREE = {
  Vector3: V3, Group: function () { Object.assign(this, obj()) },
  Mesh: function (g, m) { Object.assign(this, obj()); this.material = m }, Line: function (g, m) { Object.assign(this, obj()); this.material = m },
  BufferGeometry: function () { this.attributes = {}; this.setAttribute = (k, a) => { this.attributes[k] = a }; this.setDrawRange = (a, b) => { this.range = [a, b] } },
  BufferAttribute: function (arr) { this.array = arr },
};
['SphereGeometry', 'BoxGeometry', 'TorusGeometry', 'CylinderGeometry', 'RingGeometry'].forEach((k) => THREE[k] = function () { });
['MeshPhongMaterial', 'MeshBasicMaterial', 'LineBasicMaterial'].forEach((k) => THREE[k] = function (o) { Object.assign(this, o); this.color = col(); this.emissive = col() });
const dom = () => ({ style: {}, appendChild() {} });
const sandbox = { THREE, Math, Date, navigator: {}, document: { createElement: dom, body: dom() }, console };
sandbox.window = sandbox; vm.createContext(sandbox);
for (const f of ['grenade.js', 'knife.js']) vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), sandbox, { filename: f });

// "لعبة" وهمية: الحالة المشتركة + شاشة
function game() {
  const removed = [], added = [], booms = [], hits = [], els = {};
  const g = {
    THREE, S: { add(o) { added.push(o) }, remove(o) { removed.push(o) } }, C: Object.assign(obj(), { getWorldDirection: () => new V3(0, 0, -1) }), gun: Object.assign(obj(), { visible: true }),
    GM: [{ visible: true }, { visible: false }], bp() {}, $: (id) => els[id] || (els[id] = { style: {} }),
    rc: { far: Infinity, set() {}, intersectObjects: () => [] }, OM: [], E: [], pos: { x: 0, z: 0 }, yaw: 0, st: 'play', dead: 0, vm: 0, w: 0, zoom: 0, cd: 0, kick: 0, hitT: 0, gn: 2,
    dmgE: (...a) => hits.push(a), boom: (p, X) => booms.push([p, X]),
  };
  g.C.position.set(0, 1.6, 0);
  return { g, removed, added, booms, hits };
}
const run = (G, n, dt = 1 / 60) => { for (let i = 0; i < n; i++) G.update(dt) };

T('القنبلة: خط التوقّع بيظهر وإنت ماسك الزرار بس، والحلقة بتقع على بعد ≈ 30–45م على مستوى النظر', () => {
  const { g, added } = game(), G = sandbox.GRENADE.create(g);
  const line = added.find((o) => o.material && o.material.transparent && o.frustumCulled === false), ring = added.find((o) => o.rotation && o.rotation.x === -Math.PI / 2);
  assert.ok(line && ring); G.update(1 / 60); assert.ok(!line.visible && !ring.visible, 'قبل الإمساك');
  G.down(); G.update(1 / 60); assert.ok(line.visible && ring.visible, 'أثناء الإمساك'); assert.strictEqual(g.gn, 2, 'التصويب مش بيخصم قنبلة');
  const z = -ring.position.z; assert.ok(z > 30 && z < 45, 'المدى ' + z.toFixed(1)); assert.strictEqual(line.material.color.h, 0xffd24a, 'أصفر: بعيد عنك');
  g.C.getWorldDirection = () => new V3(0, -1, 0); G.update(1 / 60); assert.strictEqual(line.material.color.h, 0xff3a2a, 'أحمر: واقعة تحت رجلك');
  g.C.getWorldDirection = () => new V3(0, 0, -1); g.dead = 1; G.update(1 / 60); assert.ok(!line.visible, 'اختفى بالموت');
});
T('القنبلة: لو بصيت لفوق المدى بيزيد (15° ≈ 60م+)', () => {
  const { g, added } = game(), G = sandbox.GRENADE.create(g), ring = added.find((o) => o.rotation && o.rotation.x === -Math.PI / 2);
  const a = 15 * Math.PI / 180; g.C.getWorldDirection = () => new V3(0, Math.sin(a), -Math.cos(a));
  G.down(); G.update(1 / 60); assert.ok(-ring.position.z > 50, 'المدى ' + (-ring.position.z).toFixed(1));
});
T('القنبلة: الرمي بيخصم قنبلة وبتنفجر بعد 5 ثواني بالضبط (نصف قطر 6 وضرر 5 واسم قنبلة)', () => {
  const { g, booms } = game(), G = sandbox.GRENADE.create(g);
  G.down(); G.up(); assert.strictEqual(g.gn, 1); assert.strictEqual(g.kick, -1.1);
  run(G, 60 * 4.9); assert.strictEqual(booms.length, 0, 'لسه');
  run(G, 60 * .3); assert.strictEqual(booms.length, 1); const X = booms[0][1];
  assert.strictEqual(X.splash, 6); assert.strictEqual(X.dmg, 5); assert.strictEqual(X.nm, 'قنبلة');
});
T('القنبلة: مبتترميش لو الرصيد صفر أو ميت أو في عربية أو الإفلات من غير إمساك', () => {
  const { g } = game(), G = sandbox.GRENADE.create(g);
  g.gn = 0; G.down(); G.up(); assert.strictEqual(g.gn, 0);
  g.gn = 2; g.dead = 1; G.down(); G.up(); assert.strictEqual(g.gn, 2); g.dead = 0;
  g.vm = 1; G.down(); G.up(); assert.strictEqual(g.gn, 2); g.vm = 0;
  G.up(); assert.strictEqual(g.gn, 2, 'من غير إمساك');
});
T('القنبلة: clear() بيشيل القنابل وبتتلغي من غير انفجار', () => {
  const { g, booms, removed } = game(), G = sandbox.GRENADE.create(g);
  G.down(); G.up(); G.clear(); assert.ok(removed.length >= 2); run(G, 60 * 6); assert.strictEqual(booms.length, 0);
});
T('السكينة: طعنة عدو قدامك (2م): ضرر 9 باسم سكين + كولداون + إخفاء السلاح ورجوعه بعد 0.34 ث', () => {
  const { g, hits } = game(), K = sandbox.KNIFE.create(g);
  g.E = [{ g: { position: new V3(0, 0, -2) } }];
  K.stab(); assert.strictEqual(hits.length, 1); assert.strictEqual(hits[0][1], 9); assert.strictEqual(hits[0][4], 'سكين');
  assert.strictEqual(g.cd, .55); assert.strictEqual(g.kick, -1.5); assert.ok(g.GM.every((m) => !m.visible) && K.model.visible);
  K.update(.2); assert.ok(K.model.visible); K.update(.2); assert.ok(!K.model.visible); assert.deepStrictEqual(g.GM.map((m) => m.visible), [true, false]);
});
T('السكينة: ما بتصيبش لو العدو وراك أو بعيد (3م) أو في حيطة بينكم، ولا أثناء الكولداون', () => {
  const { g, hits } = game(), K = sandbox.KNIFE.create(g);
  g.E = [{ g: { position: new V3(0, 0, 2) } }]; K.stab(); assert.strictEqual(hits.length, 0, 'وراك'); g.cd = 0;
  g.E = [{ g: { position: new V3(0, 0, -3) } }]; K.stab(); assert.strictEqual(hits.length, 0, 'بعيد'); g.cd = 0;
  g.E = [{ g: { position: new V3(0, 0, -2) } }]; g.rc.intersectObjects = () => [{ distance: 1 }]; K.stab(); assert.strictEqual(hits.length, 0, 'حيطة'); g.cd = 0;
  g.rc.intersectObjects = () => []; g.cd = .3; K.stab(); assert.strictEqual(hits.length, 0, 'كولداون');
});
T('السكينة: بتختار الأقرب من اتنين قدامك', () => {
  const { g, hits } = game(), K = sandbox.KNIFE.create(g), a = { g: { position: new V3(0, 0, -2.4) } }, b = { g: { position: new V3(0, 0, -1.2) } };
  g.E = [a, b]; K.stab(); assert.strictEqual(hits[0][0], b);
});
T('السكينة: reset() بيخفي السكينة', () => { const { g } = game(), K = sandbox.KNIFE.create(g); g.E = []; K.stab(); assert.ok(K.model.visible); K.reset(); assert.ok(!K.model.visible) });
T('ملفات السكينة والقنبلة متضافة في index.html قبل game.js', () => {
  const h = fs.readFileSync(path.resolve(__dirname, '../www/index.html'), 'utf8'), g = h.indexOf('src="game.js"');
  for (const f of ['knife', 'grenade']) { const i = h.indexOf('src="weapons/' + f + '.js"'); assert.ok(i >= 0 && i < g, f) }
});
