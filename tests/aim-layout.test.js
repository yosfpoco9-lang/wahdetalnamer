// اختبار مساعدة التصويب (aim.js) وتخصيص الأزرار (layout.js)
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const rd = (f) => fs.readFileSync(path.resolve(__dirname, '../www/' + f), 'utf8');
const T = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };

/* ---------- aim ---------- */
function aimWorld() {
  const ctx = vm.createContext({ Math, console, document: { getElementById() { return null } } });   // aim.js بيلمس #cx (الكروسهير) في الـDOM
  ctx.window = ctx;
  vm.runInContext(`
   const V=(x=0,y=0,z=0)=>({x,y,z,clone(){return V(this.x,this.y,this.z)},normalize(){const l=Math.hypot(this.x,this.y,this.z)||1;return V(this.x/l,this.y/l,this.z/l)}});
   const THREE={Vector3:function(x,y,z){return V(x,y,z)}};
   let CFG={aim:1}, st='play', dead=0, vm=0, fireHeld=0, zoom=0, yaw=0, pitch=0, pos={x:0,z:0}, E=[], OM=[], wall=null;
   const C={position:V(0,1.6,0),getWorldDirection(){return V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))}};
   const rc={set(){},intersectObjects(){return wall?[{distance:wall}]:[]}};
   const en=(x,z)=>({g:{position:V(x,0,z)}});
  `, ctx);
  vm.runInContext(rd('aim.js'), ctx);
  return (s) => vm.runInContext(s, ctx);
}
const A = aimWorld();
const frame = (dt = .12) => A(`AIM.tick(${dt});AIM.f`);
T('من غير عدو: الحساسية عادية', () => { A('E=[]'); assert.strictEqual(frame(), 1) });
T('عدو قدام الكروسهير: تبطيء (خفيفة .5)', () => { A('E=[en(0,-30)]'); assert.strictEqual(frame(), .5) });
T('عدو بعيد عن النص (30 درجة): مفيش تبطيء', () => { A('E=[en(-30*Math.sin(.52)*2,-30)]'); assert.strictEqual(frame(), 1) });
T('عدو ورا حاجة: مفيش تبطيء', () => { A('E=[en(0,-30)];wall=10'); assert.strictEqual(frame(), 1); A('wall=null') });
T('مقفولة (0): مفيش تبطيء', () => { A('E=[en(0,-30)];CFG.aim=0'); assert.strictEqual(frame(), 1) });
T('القوية: تبطيء أكتر ومخروط أوسع (11 درجة مقابل 7)', () => { A('CFG.aim=2;E=[en(-30*Math.tan(.157),-30)]'); assert.strictEqual(frame(), .32); A('CFG.aim=1'); assert.strictEqual(frame(), 1, 'الخفيفة مخروطها أضيق') });
T('القوية + ضرب: بتسحب الكاميرا ناحية العدو', () => {
  A('CFG.aim=2;E=[en(-30*Math.tan(.08),-30)];fireHeld=1;yaw=0;pitch=0'); const y0 = A('yaw'); for (let i = 0; i < 10; i++) frame(.1);
  const y1 = A('yaw'); assert.ok(y1 > y0 && y1 <= .0801 + 1e-6, 'yaw=' + y1);  // العدو شمال → yaw موجب
});
T('السحب بيحصل بس وأنت بتضرب (الخفيفة والقوية)، ومش بيحصل وأنت ساكت', () => { A('CFG.aim=1;fireHeld=1;yaw=0;E=[en(-30*Math.tan(.05),-30)]'); frame(.1); frame(.1); const y = A('yaw'); assert.ok(y > 0 && y <= .0501 + 1e-6, 'yaw=' + y); A('CFG.aim=2;fireHeld=0'); for (let i = 0; i < 5; i++) frame(.1); A('yaw=0'); for (let i = 0; i < 3; i++) frame(.1); assert.strictEqual(A('yaw'), 0, 'بعد 0.3 ث من آخر ضرب لازم يقف السحب') });
T('في عربية أو ميت: مفيش مساعدة', () => { A('CFG.aim=1;fireHeld=0;E=[en(0,-30)];vm=1'); assert.strictEqual(frame(), 1); A('vm=0;dead=1'); assert.strictEqual(frame(), 1); A('dead=0') });
T('العدو اتقتل (اتشال من E): بيرجع 1 فورًا', () => { A('CFG.aim=1;E=[en(0,-30)]'); assert.strictEqual(frame(), .5); A('E=[]'); assert.strictEqual(frame(.01), 1) });

/* ---------- layout ---------- */
function layoutWorld(store) {
  const els = {}, handlers = {}, docHandlers = {};
  const mk = (id) => (els[id] = { id, dataset: {}, style: { setProperty() {} }, classList: { add(c) { this.l = (this.l || new Set()).add(c) }, remove(c) { this.l && this.l.delete(c) }, contains(c) { return !!(this.l && this.l.has(c)) } }, children: [], appendChild(c) { this.children.push(c) }, addEventListener(n, f) { (this.h = this.h || {})[n] = f }, closest() { return null }, set innerHTML(v) { }, remove() {} });
  ['bk', 'bg', 'bj', 'bz', 'bh', 'bf', 'bc', 'bv', 'br', 'ks', 'ws', 'le-sm', 'le-sv', 'le-lg', 'le-rs', 'le-ok', 'cfg-layout', 'cfg-lh', 'main-menu', 'cfg'].forEach(mk);
  const doc = { body: { appendChild() {}, classList: els.cfg.classList }, documentElement: { style: { setProperty() {} } },
    getElementById: (i) => els[i] || null, createElement: () => mk('x' + Math.random()), querySelectorAll: () => [],
    addEventListener(n, f) { (docHandlers[n] = docHandlers[n] || []).push(f) } };
  const ctx = vm.createContext({ localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) } }, JSON, Math, Array, isFinite, setTimeout: (f) => f(), document: doc, innerWidth: 800, innerHeight: 400, CFG: { lh: 0 } });
  ctx.window = ctx; vm.runInContext(rd('layout.js'), ctx);
  const fire = (n, e) => (docHandlers[n] || []).forEach((f) => f(e));
  return { ctx, els, fire, run: (s) => vm.runInContext(s, ctx) };
}
const st = {};
let Lw = layoutWorld(st);
T('بيشتغل من غير تعديل: الأماكن 0', () => { assert.strictEqual(Lw.els.bk.style.left, '0px'); assert.strictEqual(Lw.els.ks.style.transform, 'translate(0px,0px) scale(1)') });
T('السحب: زرار القفز يتحرك ويتحفظ (في وضع التعديل بس)', () => {
  const tgt = { closest: (s) => Lw.els.bj };
  Lw.fire('pointerdown', { target: tgt, clientX: 100, clientY: 100, pointerId: 1, preventDefault() {} }); Lw.fire('pointermove', { clientX: 150, clientY: 80, pointerId: 1 }); Lw.fire('pointerup', {});
  assert.strictEqual(Lw.els.bj.style.left, '0px', 'برا وضع التعديل: ما يتحركش');
  Lw.els['cfg-layout'].h.click(); assert.ok(Lw.els.cfg.classList.contains('hidden'), 'القائمة اتقفلت');
  Lw.fire('pointerdown', { target: tgt, clientX: 100, clientY: 100, pointerId: 1, preventDefault() {} }); Lw.fire('pointermove', { clientX: 150, clientY: 80, pointerId: 1 }); Lw.fire('pointerup', {});
  assert.strictEqual(Lw.els.bj.style.left, '50px'); assert.strictEqual(Lw.els.bj.style.top, '-20px');
});
T('مجموعة الستريك بتتزحزح وبتتكبّر بالـtransform', () => {
  Lw.fire('pointerdown', { target: { closest: () => Lw.els.ks }, clientX: 10, clientY: 10, pointerId: 2, preventDefault() {} }); Lw.fire('pointermove', { clientX: 40, clientY: 30, pointerId: 2 }); Lw.fire('pointerup', {});
  Lw.els['le-lg'].onclick(); assert.strictEqual(Lw.els.ks.style.transform, 'translate(30px,20px) scale(1.1)');
});
T('التخزين: جلسة جديدة بترجّع نفس الأماكن والحجم', () => { const L2 = layoutWorld(st); assert.strictEqual(L2.els.bj.style.left, '50px'); assert.strictEqual(L2.els.ks.style.transform, 'translate(30px,20px) scale(1.1)') });
T('اليد الشمال ليها أماكن منفصلة', () => { const L3 = layoutWorld(st); L3.run('CFG.lh=1'); L3.els['cfg-lh'].h.click(); assert.strictEqual(L3.els.bj.style.left, '0px'); L3.run('CFG.lh=0'); L3.els['cfg-lh'].h.click(); assert.strictEqual(L3.els.bj.style.left, '50px') });
T('الحجم محدود بين 0.7 و1.5', () => { for (let i = 0; i < 20; i++) Lw.els['le-lg'].onclick(); assert.ok(Lw.run('LAYOUT._s().s') <= 1.5); for (let i = 0; i < 30; i++) Lw.els['le-sm'].onclick(); assert.ok(Lw.run('LAYOUT._s().s') >= .7) });
T('الافتراضي بيمسح كل حاجة، و"تم" بيرجّع القائمة', () => { Lw.els['le-rs'].onclick(); assert.strictEqual(Lw.els.bj.style.left, '0px'); Lw.els['le-ok'].onclick(); assert.ok(!Lw.els.cfg.classList.contains('hidden')) });
T('تخزين بايظ ما يوقعش', () => { const L4 = layoutWorld({ tu_layout_v1: '{"s":99,"r":{"bj":["x",1],"zzz":[1,2]}}' }); assert.strictEqual(L4.run('LAYOUT._s().s'), 1); assert.strictEqual(L4.els.bj.style.left, '0px') });
