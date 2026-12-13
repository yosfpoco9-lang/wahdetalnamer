// اختبار دوري الأونلاين: league.js الحقيقي داخل عالم vm
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.resolve(__dirname, '../www/league.js'), 'utf8');
const el = () => ({ classList: { add() {}, remove() {} }, style: {}, appendChild() {}, querySelector: () => el(), parentNode: null, insertBefore() {} });
function boot(store) {
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const ctx = vm.createContext({ localStorage: ls, JSON, Math, Object, Number, isFinite, Date, document: { body: el(), createElement: el, getElementById: () => null } });
  ctx.window = ctx;
  vm.runInContext(src + '\n;this.L=League;', ctx);
  return ctx.L;
}
const T = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };
const L = boot({});

T('الثوابت: فوز 10 · أداء 20 · أقصى 30', () => {
  assert.strictEqual(L.WIN_CUPS, 10); assert.strictEqual(L.PERF_MAX, 20); assert.strictEqual(L.MAX_PER_MATCH, 30);
});
T('فوز من غير أداء = 10 بالظبط', () => {
  assert.strictEqual(L.calc({ win: true, k: 0, d: 5, top: false, caps: 0 }).total, 10);
});
T('خسارة من غير أداء = 0', () => {
  assert.strictEqual(L.calc({ win: false, k: 0, d: 9 }).total, 0);
});
T('خسارة بأداء كويس بتاخد كؤوس أداء بس', () => {
  const r = L.calc({ win: false, k: 12, d: 4, top: true, caps: 0 });
  assert.strictEqual(r.win, 0); assert.ok(r.total > 0 && r.total <= 20);
});
T('الأداء مستحيل يعدّي 20 والإجمالي مستحيل يعدّي 30', () => {
  const r = L.calc({ win: true, k: 500, d: 0, top: true, caps: 99 });
  assert.strictEqual(r.perf, 20); assert.strictEqual(r.total, 30);
  for (let k = 0; k < 80; k += 3) for (let d = 0; d < 10; d += 3) for (const win of [true, false]) {
    const x = L.calc({ win, k, d, top: k % 2 == 0, caps: k % 5 });
    assert.ok(x.total >= 0 && x.total <= 30 && x.perf <= 20);
  }
});
T('award بيجمّع الكؤوس ويحفظها ويتحمّل تاني', () => {
  const st = {}, a = boot(st);
  const r = a.award({ win: true, k: 6, d: 2, top: false, caps: 0, opp: true, sec: 300 });
  assert.ok(r.ok); assert.strictEqual(a.cups, r.total);
  assert.strictEqual(boot(st).cups, r.total);
});
T('مفيش خصم أو لعبت أقل من دقيقة = مفيش كؤوس', () => {
  const a = boot({});
  assert.strictEqual(a.award({ win: true, k: 30, d: 0, opp: false, sec: 300 }).ok, false);
  assert.strictEqual(a.award({ win: true, k: 30, d: 0, opp: true, sec: 10 }).ok, false);
  assert.strictEqual(a.cups, 0);
});
T('الدرجات بتترقّى مع الكؤوس والكؤوس مبتنقصش', () => {
  const a = boot({ tu_league_v1: JSON.stringify({ cups: 95 }) });
  assert.strictEqual(a.tier, 'برونز');
  const r = a.award({ win: true, k: 0, d: 0, opp: true, sec: 120 });
  assert.ok(r.promoted); assert.strictEqual(a.tier, 'فضة');
  const c = a.cups; a.award({ win: false, k: 0, d: 9, opp: true, sec: 120 });
  assert.strictEqual(a.cups, c);
});
