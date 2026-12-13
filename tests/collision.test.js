// اختبار حدود التصادم: بيقارن أبعاد كل مجسم (models.js) بصناديق التصادم الحقيقية المكتوبة في game.js
// (المقاتلة صناديقها في hangar.js · الخزان في port.js · مجسمات المطار الجديد مش من models.js، وتصادمها في airport.js واتختبر في tests/airport.test.js)
// لو غيّرت شكل مجسم أو صندوقه وبقى فيه جزء بيعدّي منه اللاعب، الاختبار بيقع وبيقولك أنهي جزء.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { MD, worldBoxes } = require('./models-stub.js');
const ROOT = process.argv[2] || path.resolve(__dirname, '..');
const game = fs.readFileSync(path.join(ROOT, 'www/game.js'), 'utf8');
const hangar = fs.readFileSync(path.join(ROOT, 'www/hangar.js'), 'utf8');   // المقاتلة بتتحط في الحظيرة (hangar.js)
const port = fs.readFileSync(path.join(ROOT, 'www/port.js'), 'utf8');       // الخزان بيتحط في الميناء (port.js)
const R = .5, HEAD = 1.9;                      // نص قطر اللاعب، وارتفاع تحته اللاعب يعدّي (y0)

function fn(name) {
  const i = game.indexOf('function ' + name + '('); if (i < 0) throw new Error('مش لاقي ' + name + ' في game.js');
  let d = 0, k = game.indexOf('{', i); for (; k < game.length; k++) { if (game[k] == '{') d++; else if (game[k] == '}' && !--d) break }
  return game.slice(i, k + 1);
}
const helpers = fn('fjOB');
// يطلّع صناديق التصادم من سطر OB.push(...) بتاع المجسم نفسه في game.js (origin = مكان المجسم)
function boxesOf(re, vars, origin, src = game) {
  const m = src.match(re); if (!m) throw new Error('الصيغة اتغيّرت في الملف، حدّث الاختبار: ' + re);
  const ctx = vm.createContext(Object.assign({}, vars)); vm.runInContext(helpers, ctx);
  return vm.runInContext('[' + m[1] + ']', ctx).map(b => ({ x: b.x - origin[0], z: b.z - origin[1], hx: b.hx, hz: b.hz }));
}
const P0 = { px: 0, pz: 0, x: 0, z: 0, r: 4.5 };
const models = {
  fighter: [() => MD.fighter(), boxesOf(/const jet = \(px, pz\) => \{\s*const g = MD\.fighter\(\);\s*fin\(g, px, pz\);\s*OB\.push\((.*?)\);\s*\};/s, P0, [0, 0], hangar)],
  tank: [() => MD.tank(4.5, 9), boxesOf(/fin\(MD\.tank\(r, 9\), x, z\);\s*OB\.push\((.*?)\);\s*\};/s, P0, [0, 0], port)],
};
let ok = 0, bad = 0;
for (const [name, [mk, boxes]] of Object.entries(models)) {
  const parts = []; worldBoxes(mk(), p => p, parts);
  const inBox = (x, z) => boxes.some(c => Math.abs(x - c.x) <= c.hx + R && Math.abs(z - c.z) <= c.hz + R);
  const out = [];
  for (const b of parts) {
    if (b[2] >= HEAD || (b[1] - b[0]) * (b[5] - b[4]) < .05) continue;      // فوق راس اللاعب، أو تفصيلة صغيرة جدًا
    let miss = 0;
    for (const fx of [0, .5, 1]) for (const fz of [0, .5, 1]) if (!inBox(b[0] + (b[1] - b[0]) * fx, b[4] + (b[5] - b[4]) * fz)) miss++;
    if (miss >= 5) out.push(`X[${b[0].toFixed(1)},${b[1].toFixed(1)}] Z[${b[4].toFixed(1)},${b[5].toFixed(1)}] Y[${b[2].toFixed(1)},${b[3].toFixed(1)}]`);
  }
  if (out.length) { bad++; console.log('FAIL', name, 'أجزاء برّه حدود التصادم:\n   ' + out.slice(0, 6).join('\n   ')); process.exitCode = 1 }
  else { ok++; console.log('PASS', name) }
}
console.log(ok + ' passed, ' + bad + ' failed');
