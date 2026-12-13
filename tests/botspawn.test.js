// اختبار أماكن ظهور البوتات (BOT.newSpawns / BOT.spawnAt في www/bots.js): 5 نقاط لكل فريق، في ناحية الفريق بس،
// بعيدة عن علمه، ومتفرّقة، ومش جوه أي مجسم — على كل الخرايط (أبعادها نفس قيم game.js) وبمجسمات تصادم كتير عشوائية.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = process.argv[2] || path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'www/bots.js'), 'utf8');

// أبعاد الخرايط (b/bz = نص العرض، a/e = قاعدتك/العدو) زي ما هي في game.js و airport.js و port.js و desert.js و hangar.js
const MAPS = {
  hangar: { b: 37, a: [-28, 28], e: [28, -28], r: 5 },
  airport: { b: 157, bz: 117, a: [-128, -8], e: [128, -8], r: 10 },
  port: { b: 60, a: [-46, 46], e: [46, -46], r: 7 },
  desert: { b: 150, a: [-95, 95], e: [95, -95], r: 9 },
};
function mkWorld(map, seed) {
  let s = seed; const M = Object.create(Math); M.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const OB = [];                                        // مجسمات عشوائية (متفرّقة) عشان نتأكد إن النقاط بتتفادى التصادم
  for (let i = 0; i < 90; i++) OB.push({ x: (M.random() - .5) * 2 * map.b * .9, z: (M.random() - .5) * 2 * (map.bz || map.b) * .9, hx: 1 + M.random() * 3, hz: 1 + M.random() * 3 });
  const ctx = vm.createContext({ Math: M, console, MP: map, OB, NS: 0, SGC: null, GS: 8, pos: { x: 9999, z: 9999 }, CFG: { diff: 'normal', df: { hp: 1, dmg: 1, cd: 1, acc: 1, spd: 1 } } });
  ctx.window = ctx; vm.runInContext(src, ctx, { filename: 'bots.js' });
  return { BOT: ctx.window.BOT, OB, ctx };
}
const hyp = Math.hypot;
let ok = 0; const T = (n, f) => { try { f(); console.log('PASS', n); ok++ } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1 } };

for (const [name, map] of Object.entries(MAPS)) for (const seed of [11, 4242]) {
  const { BOT, OB, ctx } = mkWorld(map, seed); BOT.newSpawns();
  const D = hyp(map.e[0] - map.a[0], map.e[1] - map.a[1]), bz = map.bz || map.b;
  T(`${name}/${seed}: 5 نقاط لكل فريق، جوه الخريطة، مش جوه مجسم`, () => {
    for (const t of [0, 1]) { const L = BOT.spawns()[t]; assert.strictEqual(L.length, 5);
      for (const [x, z] of L) { assert.ok(Math.abs(x) <= map.b && Math.abs(z) <= bz, 'برّه: ' + [x, z]); assert.ok(!OB.some(o => Math.abs(x - o.x) < o.hx && Math.abs(z - o.z) < o.hz), 'جوه مجسم: ' + [x, z]) } }
  });
  T(`${name}/${seed}: في ناحية الفريق وبعيدة عن علمه`, () => {
    for (const t of [0, 1]) { const B = t ? map.e : map.a, O = t ? map.a : map.e;
      for (const [x, z] of BOT.spawns()[t]) {
        const proj = ((x - B[0]) * (O[0] - B[0]) + (z - B[1]) * (O[1] - B[1])) / D;   // المسافة على محور القاعدتين من علم الفريق
        assert.ok(proj < D * .45, `team ${t} عدّت نص الخريطة: ${proj.toFixed(1)} من ${D.toFixed(0)}`);
        assert.ok(hyp(x - B[0], z - B[1]) >= D * .2 - 1e-6, 'قريبة من العلم: ' + hyp(x - B[0], z - B[1]));
        assert.ok(hyp(x - O[0], z - O[1]) > hyp(x - B[0], z - B[1]), 'أقرب لعلم العدو من علم فريقها');
      } }
  });
  T(`${name}/${seed}: النقاط متفرّقة (مش فوق بعض)`, () => { for (const t of [0, 1]) { const L = BOT.spawns()[t]; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) assert.ok(hyp(L[i][0] - L[j][0], L[i][1] - L[j][1]) > 2, 'متقاربة') } });
  T(`${name}/${seed}: spawnAt بيرجّع من النقاط الخمس بس، بشكل عشوائي، ومش نفس النقطة ورا بعض`, () => {
    for (const t of [0, 1]) { const L = BOT.spawns()[t], seen = new Set(); let last = null;
      for (let n = 0; n < 200; n++) { const [x, z] = BOT.spawnAt(t); const k = L.findIndex(p => hyp(p[0] - x, p[1] - z) <= 1.5 * Math.SQRT2 + 1e-6); assert.ok(k >= 0, 'مش من النقاط: ' + [x, z]); assert.notStrictEqual(k, last, 'نفس النقطة ورا بعض'); seen.add(k); last = k }
      assert.strictEqual(seen.size, 5, 'مش كل النقاط اتستخدمت') }
  });
  T(`${name}/${seed}: مش بيظهر جنب اللاعب (12م)`, () => {
    const L = BOT.spawns()[1]; ctx.pos.x = L[2][0]; ctx.pos.z = L[2][1];
    for (let n = 0; n < 100; n++) { const [x, z] = BOT.spawnAt(1); assert.ok(hyp(x - L[2][0], z - L[2][1]) > 3, 'ظهر على اللاعب') }
    ctx.pos.x = ctx.pos.z = 9999;
  });
}
T('توزيع أول المباراة: i = 0..5 بياخد النقاط بالترتيب (السادس بيرجع للأولى بإزاحة أكبر)', () => {
  const { BOT } = mkWorld(MAPS.hangar, 7); BOT.newSpawns(); const L = BOT.spawns()[1];
  for (let i = 0; i < 6; i++) { const [x, z] = BOT.spawnAt(1, i); assert.ok(hyp(x - L[i % 5][0], z - L[i % 5][1]) <= (i >= 5 ? 3 : 1.5) * Math.SQRT2 + 1e-6) }
});
console.log(ok + ' passed');
