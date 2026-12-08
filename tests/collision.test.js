// اختبار حدود التصادم: بيقارن أبعاد كل مجسم (models.js) بصناديق التصادم الحقيقية المكتوبة في game.js
// لو غيّرت شكل مجسم أو صندوقه وبقى فيه جزء بيعدّي منه اللاعب، الاختبار بيقع وبيقولك أنهي جزء.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { MD, worldBoxes } = require('./models-stub.js');
const game = fs.readFileSync(path.join(process.argv[2] || path.resolve(__dirname, '..'), 'www/game.js'), 'utf8');
const R = .5, HEAD = 1.9;                      // نص قطر اللاعب، وارتفاع تحته اللاعب يعدّي (y0)

function fn(name) {
  const i = game.indexOf('function ' + name + '('); if (i < 0) throw new Error('مش لاقي ' + name + ' في game.js');
  let d = 0, k = game.indexOf('{', i); for (; k < game.length; k++) { if (game[k] == '{') d++; else if (game[k] == '}' && !--d) break }
  return game.slice(i, k + 1);
}
const helpers = fn('fjOB') + fn('alOB');
// يطلّع صناديق التصادم من سطر OB.push(...) بتاع المجسم نفسه في game.js (origin = مكان المجسم)
function boxesOf(re, vars, origin) {
  const m = game.match(re); if (!m) throw new Error('الصيغة اتغيّرت في game.js، حدّث الاختبار: ' + re);
  const ctx = vm.createContext(Object.assign({}, vars)); vm.runInContext(helpers, ctx);
  return vm.runInContext('[' + m[1] + ']', ctx).map(b => ({ x: b.x - origin[0], z: b.z - origin[1], hx: b.hx, hz: b.hz }));
}
const P0 = { px: 0, pz: 0, x: 0, z: 0, r: 4.5 };
const models = {
  airliner: [() => MD.airliner(), boxesOf(/MD\.airliner\(\{fin:fc\}\);fin\(g,px,pz\);OB\.push\((.*?)\);/, P0, [0, 0])],
  fighter: [() => MD.fighter(), boxesOf(/MD\.fighter\(\),px=HX,pz=HZ-1;fin\(g,px,pz\);OB\.push\((.*?)\)\}/, P0, [0, 0])],
  stairs: [() => MD.stairs(), boxesOf(/OB\.push\((\{x:px-7\.2,z:pz\+8[^}]*\})\)/, P0, [-7.2, 8])],
  catering: [() => MD.catering(), boxesOf(/MD\.catering\(\);fin\(g,28,-6\);OB\.push\((.*?)\)\}/, P0, [28, -6])],
  serviceCar: [() => MD.serviceCar(), boxesOf(/MD\.serviceCar\(\);fin\(g,22,34\);OB\.push\((.*?)\)\}/, P0, [22, 34])],
  armored: [() => MD.armored(), boxesOf(/MD\.armored\(\);fin\(g,18,-8\);OB\.push\((.*?)\)\}/, P0, [18, -8])],
  tower: [() => MD.tower(), boxesOf(/MD\.tower\(\);fin\(g,-72,-70\);OB\.push\((.*?)\)\}/, P0, [-72, -70])],
  cart: [() => MD.cart(), boxesOf(/MD\.cart\(\);fin\(g,x,z\);OB\.push\((.*?)\)\}/, P0, [0, 0])],
  tank: [() => MD.tank(4.5, 9), boxesOf(/fin\(MD\.tank\(r,9\),x,z\);OB\.push\((.*?)\)\};/, P0, [0, 0])],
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
