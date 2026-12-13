// اختبار ملفات الأسلحة (www/weapons/*.js): كل سلاح مسجّل صح، ومجسمه بيتبني من غير أخطاء، والملفات كلها متضافة في index.html
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(__dirname, '..'), DIR = path.join(ROOT, 'www/weapons');
const T = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };
const log = [], rec = (n) => (...a) => { log.push(n); return {} };
const ctx = vm.createContext({ Math, JSON, THREE: { MeshBasicMaterial: function () { log.push('MBM') }, Group: function () { this.add = () => {}; this.position = { set() {} }; this.rotation = {}; this.scale = {}; this.userData = {} } }, GL: 0, SL: 0 });
ctx.window = ctx;
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.js')).sort();
for (const f of files) vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f });
const D = ctx.WEAPON_DEFS.slice().sort((a, b) => a.idx - b.idx);
const TK = {}; ['B', 'Z', 'XC', 'YC', 'SP', 'LB', 'glassM', 'teeth', 'guard', 'arms'].forEach((k) => TK[k] = rec(k));

T('9 أسلحة وكل واحد ليه idx مختلف من 0 لـ8', () => { assert.strictEqual(D.length, 9); assert.strictEqual(D.map((d) => d.idx).join(), '0,1,2,3,4,5,6,7,8') });
T('ترتيب الـid مطابق لـ WK في game.js (رقم السلاح بيتحدد بيه)', () => {
  const m = fs.readFileSync(path.join(ROOT, 'www/game.js'), 'utf8').match(/const WK\s*=\s*\[([^\]]*)\]/); assert.ok(m);
  assert.strictEqual(m[1].replace(/['\s]/g, ''), D.map((d) => d.id).join());
});
T('كل سلاح: إحصائيات وباليستيات سليمة', () => {
  for (const d of D) {
    const s = d.stats; assert.ok(s.n && s.s && s.mag > 0 && s.dmg > 0 && s.rate > 0 && s.rl > 0 && typeof s.fz == 'number', d.id);
    assert.ok(d.bal.v > 0 && d.bal.z >= 0, d.id + ' bal');
    if (d.zoom) assert.ok(d.zoom.f > 0 && d.zoom.s > 0, d.id + ' zoom');
  }
});
T('التقريب: الرشاش والقناصة والـRPG بس (زي الأصل)', () => { assert.strictEqual(D.map((d, i) => d.zoom ? i : -1).filter((i) => i >= 0).join(), '0,1,5') });
T('المجسم والتفاصيل بيتبنوا من غير ReferenceError (أي أداة ناقصة من TK هتبان هنا)', () => {
  for (const d of D) { log.length = 0; d.build({ add() {}, userData: {} }, TK); assert.ok(log.length > 10, d.id + ' build'); log.length = 0; d.details({ add() {}, userData: {} }, TK); assert.ok(log.length > 0, d.id + ' details') }
});
T('كل ملفات weapons متضافة في www/index.html قبل game.js', () => {
  const h = fs.readFileSync(path.join(ROOT, 'www/index.html'), 'utf8'), g = h.indexOf('src="game.js"');
  for (const f of files) { const i = h.indexOf('src="weapons/' + f + '"'); assert.ok(i >= 0 && i < g, f) }
});
