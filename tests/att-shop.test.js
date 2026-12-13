// اختبار أسعار الملحقات: att.js الحقيقي + shop.js الحقيقي
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const rd = (f) => fs.readFileSync(path.resolve(__dirname, '../www/' + f), 'utf8');
const el = () => new Proxy(function () {}, { get: (t, k) => (k === 'classList' ? { add() {}, remove() {}, toggle() {} } : k === 'style' ? {} : el()), apply: () => el(), set: () => true });
function boot(store) {
  const ctx = vm.createContext({ localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    JSON, Math, Object, Number, Array, Date, String, isFinite, navigator: {}, setTimeout: (f) => { f(); return 0 },
    document: { readyState: 'complete', getElementById: () => null, addEventListener() {}, createElement: el, querySelectorAll: () => [], body: el() } });
  ctx.window = ctx;
  vm.runInContext(rd('shop.js') + '\n;this.Shop=Shop;', ctx);
  vm.runInContext(rd('att.js'), ctx);
  return ctx;
}
const T = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };
const store = { tu_att_v1: JSON.stringify({ rifle: { optic: 'x4' } }) };
let w = boot(store), A = w.__ATT, S = w.Shop;

T('كل ملحق في كل سلاح له سعر موجب', () => {
  for (const k of A.KEYS) for (const s of A.CFG[k].slots) for (const o of s.opts) assert.ok(A.priceOf(s.id, o.id) > 0, k + s.id + o.id);
});
T('المنظار الأقوى أغلى', () => { assert.ok(A.priceOf('optic', 'x12') > A.priceOf('optic', 'x4') && A.priceOf('optic', 'x4') > A.priceOf('optic', 'rd')) });
T('اللي كان مركّبه اللاعب قبل التحديث بيفضل ملكه', () => {
  assert.ok(S.attOwned('rifle:optic:x4'));
  assert.strictEqual(A.sel().rifle.optic, 'x4');
});
T('ملحق مش مملوك: مبيتطبقش، ومينفعش تشتريه من غير ذهب', () => {
  A.sel().rifle.muzzle = 'sup';
  assert.deepStrictEqual(JSON.parse(JSON.stringify(A.effSel('rifle'))), { optic: 'x4' });
  assert.strictEqual(S.buyAtt('rifle:muzzle:sup', 60), false);
});
T('الشراء بيخصم السعر ويفتح الملحق (مرة واحدة بس)', () => {
  S.add(100);
  assert.strictEqual(S.buyAtt('rifle:muzzle:sup', 60), true);
  assert.strictEqual(S.coins, 40);
  assert.strictEqual(S.buyAtt('rifle:muzzle:sup', 60), false);
  assert.strictEqual(S.coins, 40);
  assert.strictEqual(A.effSel('rifle').muzzle, 'sup');
});
T('الملكية بتتحفظ، والملحقات المش مملوكة بتتشال عند التحميل', () => {
  store.tu_att_v1 = JSON.stringify({ rifle: { optic: 'x4', muzzle: 'sup' } }); // زي ما الواجهة بتحفظ
  const w2 = boot(store);
  assert.ok(w2.Shop.attOwned('rifle:muzzle:sup'));
  assert.ok(!w2.Shop.attOwned('rifle:muzzle:fh'));
  assert.strictEqual(w2.__ATT.sel().rifle.muzzle, 'sup');
  store.tu_att_v1 = JSON.stringify({ rifle: { muzzle: 'sup', laser: 'green' } });
  assert.strictEqual(boot(store).__ATT.sel().rifle.laser, undefined);
});
T('كود الاسم السري بيفتح كل الملحقات', () => {
  const w3 = boot({ tu_name: '123456789' });
  assert.ok(w3.Shop.attOwned('grav:core:wide'));
  assert.strictEqual(w3.__ATT.effSel('rifle').optic, undefined); // مفيش اختيار، بس مملوك
});
