// اختبار اللفلات والمتجر: shop.js الحقيقي + Prog الحقيقي من settings.js داخل عالم vm
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const rd = (f) => fs.readFileSync(path.resolve(__dirname, '../www/' + f), 'utf8');
const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, style: {}, dataset: {}, appendChild() {}, remove() {}, querySelector: () => el(), querySelectorAll: () => [], offsetWidth: 0, insertBefore() {}, parentNode: null });
function boot(store) {
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const ctx = vm.createContext({ localStorage: ls, JSON, Math, Object, Number, isFinite, Date, setTimeout: (f) => { f(); return 0 },
    document: { body: el(), createElement: el, getElementById: () => null, querySelectorAll: () => [], activeElement: null },
    navigator: { userAgent: '' }, screen: { width: 1000, height: 600 } });
  ctx.window = ctx;
  vm.runInContext(rd('shop.js') + '\n;this.Shop=Shop;', ctx);
  vm.runInContext(rd('settings.js') + '\n;this.Prog=Prog;', ctx);
  return ctx;
}
const T = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };
const store = {};
let w = boot(store), S = w.Shop, P = w.Prog;

T('100 لفل، والمنحنى بيزيد دايمًا', () => {
  assert.strictEqual(S.MAXLV, 100);
  assert.strictEqual(S.levelOf(0), 1);
  assert.strictEqual(S.levelOf(1e9), 100);
  for (let L = 2; L <= 100; L++) assert.ok(S.xpAt(L) > S.xpAt(L - 1), 'L' + L);
  for (let L = 1; L <= 100; L++) assert.strictEqual(S.levelOf(S.xpAt(L)), L);
  assert.strictEqual(S.levelOf(S.xpAt(50) - 1), 49);
});
T('كل لفل ليه رتبة، وكل سلاح مدفوع لفله وسعره منطقيين', () => {
  for (let L = 1; L <= 100; L++) assert.ok(S.rank(L));
  for (const x of S.cat) assert.ok(x.lv >= 1 && x.lv <= 100 && x.p >= 0);
  const paid = S.cat.filter((x) => x.p > 0).map((x) => x.lv);
  assert.deepStrictEqual(paid, paid.slice().sort((a, b) => a - b));
});
T('الرشاش والقناصة والمسدس مجانًا، والباقي مقفول', () => {
  assert.ok(S.owned('rifle') && S.owned('sniper') && S.owned('pistol'));
  assert.ok(!S.owned('shotgun') && !S.owned('grav'));
});
T('Prog.level بيتحسب من منحنى المتجر', () => {
  assert.strictEqual(P.level(), 1);
  P.addXp(S.xpAt(10));
  assert.strictEqual(P.level(), 10);
});
T('الـXP ماله علاقة بالذهب', () => {
  assert.strictEqual(S.coins, 0);
});
T('الذهب: قتلة 1 · أخذ علم 20 · توصيله 30 · ترجيع علمك 20', () => {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(S.GOLD)), { kill: 1, pick: 20, cap: 30, ret: 20 });
  assert.strictEqual(S.earn('kill'), 1);
  assert.strictEqual(S.earn('pick'), 20);
  assert.strictEqual(S.earn('cap'), 30);
  assert.strictEqual(S.earn('ret'), 20);
  assert.strictEqual(S.earn('x'), 0);
  assert.strictEqual(S.coins, 71);
  for (let i = 0; i < 2000; i++) S.earn('cap');
});
T('مينفعش تشتري سلاح لفله لسه (حتى لو معاك فلوس)', () => {
  assert.ok(S.coins > 1e3);
  assert.strictEqual(S.buy('lmg'), false); // لفل 30
  assert.ok(!S.owned('lmg'));
});
T('شراء الشوزن (لفل 10): بيخصم السعر ويفتحه', () => {
  const c = S.coins;
  assert.strictEqual(S.buy('shotgun'), true);
  assert.strictEqual(S.coins, c - 150);
  assert.ok(S.owned('shotgun'));
  assert.strictEqual(S.buy('shotgun'), false); // مش بتتشرى مرتين
  assert.strictEqual(S.coins, c - 150);
});
T('مينفعش تشتري من غير فلوس كفاية', () => {
  const w2 = boot({}), S2 = w2.Shop;
  w2.Prog.addXp(S2.xpAt(20)); // لفل 20 بس من غير ذهب
  assert.strictEqual(S2.coins, 0);
  assert.strictEqual(S2.buy('revolver'), false);
});
T('التقدم بيتحفظ ويتحمّل تاني', () => {
  const w3 = boot(store);
  assert.ok(w3.Shop.owned('shotgun'));
  assert.strictEqual(w3.Shop.coins, S.coins);
  assert.strictEqual(w3.Prog.level(), 10);
});
T('sanitize بيشيل المقفول ويكمّل بالمجاني', () => {
  const a = ['lmg', 'grav'];
  S.sanitize(a);
  assert.deepStrictEqual(a, ['rifle', 'sniper']);
  const b = ['shotgun', 'lmg'];
  S.sanitize(b);
  assert.deepStrictEqual(b, ['shotgun', 'rifle']);
});
T('مسح الإحصائيات بيصفّر المتجر', () => {
  P.reset();
  assert.strictEqual(S.coins, 0);
  assert.ok(!S.owned('shotgun') && S.owned('rifle'));
});

T('اسم 123456789 بيفتح كل الأسلحة ولفل 100', () => {
  const a = boot({ tu_name: '123456789' });
  for (const x of a.Shop.cat) assert.ok(a.Shop.owned(x.k), x.k);
  assert.strictEqual(a.Prog.level(), 100);
  const b = ['grav', 'rpg'];
  a.Shop.sanitize(b);
  assert.deepStrictEqual(b, ['grav', 'rpg']);
  const c = boot({ tu_name: '12345' });
  assert.ok(!c.Shop.owned('grav'));
  assert.strictEqual(c.Prog.level(), 1);
});

// ===== مفاتيح الكؤوس 🗝 =====
T('المفتاح بيفتح أي سلاح مقفول من غير عملات ولا لفل، ومرة واحدة', () => {
  const k = boot({}), K = k.Shop;
  assert.strictEqual(K.keys, 0);
  assert.strictEqual(K.useKey('grav'), false); // من غير مفتاح
  K.addKey(1);
  assert.strictEqual(K.coins, 0);
  assert.strictEqual(k.Prog.level(), 1);
  assert.strictEqual(K.useKey('grav'), true); // لفل 80 وسعر 4000 وماتدفعش حاجة
  assert.ok(K.owned('grav'));
  assert.strictEqual(K.keys, 0);
  assert.strictEqual(K.coins, 0);
  assert.strictEqual(K.useKey('rpg'), false); // المفتاح اتصرف
});
T('المفتاح مبيتصرفش على سلاح مملوك أو مجاني أو مش موجود', () => {
  const k = boot({}), K = k.Shop;
  K.addKey(2);
  assert.strictEqual(K.useKey('rifle'), false);
  assert.strictEqual(K.useKey('nope'), false);
  assert.strictEqual(K.keys, 2);
  K.useKey('shotgun');
  assert.strictEqual(K.useKey('shotgun'), false);
  assert.strictEqual(K.keys, 1);
});
T('المفاتيح والأسلحة بتتحفظ وتتحمّل تاني', () => {
  const s2 = {}, k = boot(s2);
  k.Shop.addKey(3);
  k.Shop.useKey('tesla');
  const k2 = boot(s2);
  assert.strictEqual(k2.Shop.keys, 2);
  assert.ok(k2.Shop.owned('tesla'));
});
T('grandfatherKeys: مرة واحدة بس، ومسح الإحصائيات بيصفّر المفاتيح', () => {
  const k = boot({}), K = k.Shop;
  assert.strictEqual(K.grandfatherKeys(3), 3);
  assert.strictEqual(K.grandfatherKeys(3), 0);
  assert.strictEqual(K.keys, 3);
  k.Prog.reset();
  assert.strictEqual(K.keys, 0);
  assert.strictEqual(K.grandfatherKeys(5), 0); // بعد المسح مفيش رجعي
  assert.strictEqual(K.keys, 0);
});
