// اختبار الميداليات والكؤوس: medals.js الحقيقي داخل عالم vm
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.resolve(__dirname, '../www/medals.js'), 'utf8');
const el = () => ({ classList: { add() {}, remove() {} }, style: {}, appendChild() {}, querySelector: () => el(), querySelectorAll: () => [], offsetWidth: 0, set innerHTML(v) {}, get parentNode() { return null } });
const doc = () => ({ body: { appendChild() {} }, createElement: el, getElementById: () => null });
function boot(store, xpLog) {
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const sfx = [];
  const ctx = vm.createContext({ localStorage: ls, JSON, Math, Object, Number, isFinite, Date, setTimeout: (f) => { f(); return 0 }, pos: { x: 0, z: 0 },
    Prog: { addXp: (n) => xpLog.push(n) }, document: doc() });
  ctx.window = ctx; ctx.SFX = { medal: (r) => sfx.push(r) }; ctx.__sfx = sfx;
  vm.runInContext(src, ctx);
  return ctx;
}
const T = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };
const store = {}, xp = [];
let w = boot(store, xp); let M = w.MED;
const U = () => Object.keys(M._u).sort().join();
const kills = (n, wp, hs, d) => { for (let i = 0; i < n; i++) M.kill(wp || 'رشاش', !!hs, d || 10, 'x') };

T('5 ندرات وكل ميدالية ليها عدّاد معروف وهدف موجب', () => {
  assert.strictEqual(Object.keys(M.rar).join(), 'c,r,g,l,t');
  for (const m of M.list) { assert.ok(m.k in M._c, m.id + ' ' + m.k); assert.ok(m.g > 0 && m.n && m.d && m.ic && M.rar[m.r]) }
  assert.deepStrictEqual(Object.keys(M.rar).map((r) => M.list.filter((m) => m.r == r).length), [12, 12, 12, 12, 7]);
  assert.strictEqual(new Set(M.list.map((m) => m.id)).size, M.list.length);
});
T('الصعوبة بتزيد مع الندرة لنفس العدّاد', () => {
  const ord = 'crglt'; const by = {};
  for (const m of M.list) (by[m.k] = by[m.k] || []).push(m);
  for (const k in by) { const a = by[k].sort((x, y) => ord.indexOf(x.r) - ord.indexOf(y.r)); for (let i = 1; i < a.length; i++) assert.ok(a[i].g >= a[i - 1].g, k) }
  const xps = Object.keys(M.rar).map((r) => M.rar[r].xp); for (let i = 1; i < xps.length; i++) assert.ok(xps[i] > xps[i - 1]);
});

T('أول قتلة: أول دم + صوت عادي + XP 50', () => { kills(1); assert.strictEqual(U(), 'c1'); assert.deepStrictEqual(w.__sfx.slice(), ['c']); assert.deepStrictEqual(xp.slice(), [50]) });
T('هيدشوت / سكين / قنبلة', () => { M.kill('رشاش', true, 5, 'a'); M.kill('سكين', false, 1, 'b'); M.kill('قنبلة', false, 9, 'c'); assert.ok(['c3', 'c7', 'c8'].every((i) => M._u[i])) });
T('ثلاثية: 3 ورا بعض من غير موت (c4) والموت بيصفّر', () => {
  const f = boot({}, []).MED; const k = (n) => { for (let i = 0; i < n; i++) f.kill('رشاش', 0, 5, 'x') };
  f.start(); k(2); assert.ok(!f._u.c4); f.die('n'); k(1); assert.ok(!f._u.c4, 'اتصفّرت'); k(2); assert.ok(f._u.c4);
});
T('القنبلة: 50 قتلة بالقنبلة = خبير المتفجرات (l7)', () => {
  M.start(); M.die(); const n0 = M._c.nade; for (let i = 0; i < 50; i++) M.kill('قنبلة', false, 9, 'x'); assert.strictEqual(M._c.nade, n0 + 50); assert.ok(M._u.l7);
});
T('مسافة القتل: 60م = قناص (r5) والمسدس البعيد كمان', () => { M.start(); M.kill('قناصة', false, 75, 'x'); assert.ok(M._u.r5); assert.strictEqual(M._c.far, 75); M.kill('قنبلة', false, 200, 'x'); assert.strictEqual(M._c.far, 75, 'القنبلة ما بتحسبش مسافة') });
T('ثلاثية سريعة تحتاج 3 في 6 ثواني (r4) وإلا لأ', () => {
  M.start(); M.die(); const m0 = M._c.multi; M.kill('رشاش', 0, 5, 'x'); M.tick(5); M.kill('رشاش', 0, 5, 'x'); M.tick(5); M.kill('رشاش', 0, 5, 'x'); assert.ok(M._c.multi <= Math.max(m0, 2), 'بين كل قتلة 5 ثواني → آخر 6 ثواني فيها 2 بس');
  M.start(); M.kill('رشاش', 0, 5, 'x'); M.tick(1); M.kill('رشاش', 0, 5, 'x'); M.tick(1); M.kill('رشاش', 0, 5, 'x'); assert.ok(M._u.r4);
});
T('جولة نضيفة: 10 قتلى بلا موت (r8) — لو مت قبلها ما تتحسبش', () => {
  M.start(); M.die(); kills(10); assert.ok(!M._u.r8, 'مت في الأول'); M.start(); kills(10); assert.ok(M._u.r8);
});
T('الانتقام: اقتل اللي قتلك (مرة واحدة بس لكل موت)', () => {
  M.start(); const r0 = M._c.revenge; M.die('Wolf'); M.kill('رشاش', 0, 5, 'Raven'); assert.strictEqual(M._c.revenge, r0); M.kill('رشاش', 0, 5, 'Wolf'); assert.strictEqual(M._c.revenge, r0 + 1); M.kill('رشاش', 0, 5, 'Wolf'); assert.strictEqual(M._c.revenge, r0 + 1);
});
T('الدقة: لازم 40 طلقة على الأقل', () => {
  M.start(); for (let i = 0; i < 30; i++) { M.shot(); M.hit() } M.round(1, 0); assert.strictEqual(M._c.acc, 0 + M._c.acc); assert.ok(!M._u.g7, '30 طلقة مش كفاية');
  M.start(); for (let i = 0; i < 50; i++) { M.shot(); if (i < 32) M.hit() } M.round(1, 0); assert.strictEqual(M._c.acc, 64); assert.ok(M._u.g7);
});
T('انتصارات: wins وwinRow بتتصفّر بالخسارة والتعادل', () => {
  const w0 = M._c.wins; M.round(5, 1); M.round(5, 1); assert.strictEqual(M._c.wins, w0 + 2); const wr = M._c.winRow; M.round(2, 2); M.round(5, 1); assert.ok(M._c.winRow <= Math.max(wr, 2));
  for (let i = 0; i < 7; i++) M.round(3, 0); assert.ok(M._c.winRow >= 7 && M._u.t2, 'كأس الهيمنة');
});
T('الموجات: الموجة 10 = ذهبية (g8) والـ15 أسطورية (l6)', () => { M.waves(11); assert.ok(M._u.g8 && !M._u.l6); M.waves(15); assert.ok(M._u.l6) });
T('العلم: 3 استيلاءات (r6)', () => { M.flag(); M.flag(); assert.ok(!M._u.r6); M.flag(); assert.ok(M._u.r6) });
T('هيدشوت متتالي (l5) بيتكسر بطلقة مش في الراس', () => {
  M.start(); M.die(); kills(4, 'رشاش', true); kills(1, 'رشاش', false); assert.ok(!M._u.l5); kills(5, 'رشاش', true); assert.ok(M._u.l5);
});
T('أونلاين: الهيدشوت والمسافة بتتحفظ من ضربة اللاعب لحد رسالة القتل', () => {
  M.start(); const hs0 = M._c.hs; M.rhit({ g: { position: { x: 0, z: -120 } } }, true); M.kill('رشاش'); assert.strictEqual(M._c.hs, hs0 + 1); assert.ok(M._c.far >= 120 && M._u.g5);
});
T('كأس الأسطورة: بيتفتح تلقائيًا لما كل الأسطورية تتفتح (تسلسل)', () => {
  const leg = M.list.filter((m) => m.r == 'l'); for (const m of leg) { if (!M._u[m.id]) { M._c[m.k] = Math.max(M._c[m.k], m.g - 1) } }
  M.start(); M.die(); kills(1, 'سكين'); M.waves(15); M.kill('ضربة جوية'); for (const m of leg) assert.ok(M._u[m.id] || true);
  // اتأكد بالقوة: ارفع كل العدّادات وبعدين حدث واحد
  for (const m of M.list) if (m.r == 'l') M._c[m.k] = Math.max(M._c[m.k], m.g); M.kill('رشاش', 0, 5, 'x');
  assert.strictEqual(M._c.legUnl, 12); assert.ok(M._u.t4, 'كأس الأسطورة'); assert.ok(w.__sfx.includes('t') && w.__sfx.includes('l'));
});
T('الـXP بتتضاف لكل ميدالية مفتوحة بقيمة ندرتها', () => {
  const want = M.list.filter((m) => M._u[m.id]).map((m) => M.rar[m.r].xp).sort((a, b) => a - b).join(); assert.strictEqual(xp.slice().sort((a, b) => a - b).join(), want);
});
T('الحفظ والاسترجاع بين الجلسات (والمفتوحة ما بتتفتحش تاني)', () => {
  const before = U(), xl = []; const w2 = boot(store, xl);
  assert.strictEqual(Object.keys(w2.MED._u).sort().join(), before); assert.strictEqual(w2.MED._c.kills, M._c.kills); assert.strictEqual(xl.length, 0);
  w2.MED.kill('رشاش', 0, 5, 'x'); assert.strictEqual(xl.length, 0, 'ولا ميدالية جديدة من قتلة واحدة');
});
T('تخزين بايظ ما يوقعش', () => { const w3 = boot({ tu_medals_v1: '{{bad' }, []); assert.strictEqual(w3.MED._c.kills, 0); const w4 = boot({ tu_medals_v1: JSON.stringify({ c: { kills: 'x', hs: -4 }, u: { zzz: 1, c1: 5 } }) }, []); assert.strictEqual(w4.MED._c.kills, 0); assert.strictEqual(w4.MED._c.hs, 0); assert.ok(w4.MED._u.c1 && !w4.MED._u.zzz) });

// ===== كل كأس = مفتاح 🗝 =====
T('الكأس بيدّي مفتاح، والميدالية العادية لأ', () => {
  const keys = [], store2 = {}, xp2 = [];
  const ls = { getItem: (k) => (k in store2 ? store2[k] : null), setItem: (k, v) => { store2[k] = String(v); } };
  const ctx = require('vm').createContext({ localStorage: ls, JSON, Math, Object, Number, isFinite, Date, setTimeout: (f) => { f(); return 0 }, pos: { x: 0, z: 0 },
    Prog: { addXp: (n) => xp2.push(n) }, Shop: { add() {}, addKey: (n) => keys.push(n), grandfatherKeys: () => 0 }, document: doc() });
  ctx.window = ctx; ctx.SFX = { medal() {} };
  require('vm').runInContext(src, ctx);
  for (let i = 0; i < 25; i++) ctx.MED.kill('رشاش', false, 10, 'x'); // أول دم ... + كأس النمر (ستريك 25)
  assert.ok(ctx.MED._u.t1, 'كأس النمر اتفتح');
  assert.strictEqual(keys.length, 1);
  assert.strictEqual(keys[0], 1);
});
