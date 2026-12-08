// اختبار الإعدادات والإحصائيات: الحفظ والاسترجاع والقيم الغلط
const vm = require("vm"), fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.resolve(__dirname, "../www/settings.js"), "utf8");
function boot(store) {
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const ctx = vm.createContext({ localStorage: ls, JSON, Math, Object, Number, isFinite, document: { body: { classList: { toggle(c, f) { ctx.__lh = f; } } }, getElementById: () => null } });
  vm.runInContext(src + "\n;this.CFG=CFG;this.Prog=Prog;", ctx);
  return ctx;
}
const store = {};
let a = boot(store);
assert.strictEqual(a.CFG.sens, 1); assert.strictEqual(a.CFG.q, "auto"); assert.strictEqual(a.CFG.qk, "high"); assert.strictEqual(a.CFG.qp.ds, 140); assert.strictEqual(a.CFG.diff, "normal"); assert.strictEqual(a.CFG.df.dmg, 1);
a.CFG.set("sens", 1.8); a.CFG.set("lh", 1); a.CFG.set("diff", "hard"); a.CFG.set("q", "low");
a.Prog.match(30, 12, 9, 4, 120); a.Prog.waves(5, 20, 200);
let b = boot(store); // جلسة جديدة بنفس التخزين
assert.strictEqual(b.CFG.sens, 1.8); assert.strictEqual(b.CFG.lh, 1); assert.strictEqual(b.CFG.diff, "hard"); assert.strictEqual(b.CFG.q, "low"); assert.ok(b.CFG.qp.sf < 1 && b.CFG.qp.bm === 0 && b.CFG.qp.hl <= 2 && b.CFG.qp.sh === 0); assert.strictEqual(b.__lh, true);
assert.ok(b.CFG.df.hp > 1 && b.CFG.df.cd < 1);
const s = b.Prog.s;
assert.deepStrictEqual([s.games, s.wins, s.kills, s.deaths, s.bestKills, s.bestWave], [2, 1, 29, 5, 20, 5]);
assert.strictEqual(s.xp, 120 + 50 + 200 + 100);
assert.strictEqual(b.Prog.level(), Math.floor(Math.sqrt(470 / 100)) + 1);
// قيم بايظة في التخزين ما توقعش اللعبة
const c = boot({ tu_cfg_v1: '{"sens":99,"diff":"x","q":"ultra"}', tu_stats_v1: "{{not json" });
assert.strictEqual(c.CFG.sens, 1); assert.strictEqual(c.CFG.diff, "normal"); assert.strictEqual(c.CFG.q, "auto"); assert.strictEqual(c.Prog.s.games, 0);
// التخزين نفسه بيرمي استثناء
const d = vm.createContext({ localStorage: { getItem() { throw 1; }, setItem() { throw 1; } }, JSON, Math, Object, Number, isFinite, document: { body: { classList: { toggle() {} } }, getElementById: () => null } });
vm.runInContext(src + "\n;CFG.set('sens',1.2);Prog.match(1,0,1,0,1);", d);
console.log("settings OK");
