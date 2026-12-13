// الأونلاين على السيرفر: كلاس Match (server/worker.js) + net.js الحقيقي. كل لاعب عالم vm، والسيرفر في النص (من غير لاعب مضيف)
const fs = require('fs'), path = require('path'), assert = require('assert');
const { mkWorld, pump, push, reset } = require('./sim.js');
const root = process.argv[2] || path.resolve(__dirname, '..');
const wsrc = fs.readFileSync(root + '/server/worker.js', 'utf8').replace('export default', 'const __def =').replace('export class Room', 'class Room').replace('export class Match', 'class Match');
const { Match } = new Function('WebSocketPair', 'Response', 'URL', wsrc + '\nreturn {Match};')(function () {}, function () {}, URL);

let ok = 0;
const T = (n, f) => { try { f(); console.log('PASS', n); ok++; } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1; } };

function room(map, mode) {
  reset();
  const srv = new Match({}); srv.noTimer = true; srv.map = map; srv.mode = mode;
  const ps = [];
  srv.connect = (name, opts) => {
    const L = {};
    const ws = { addEventListener(n, f) { (L[n] = L[n] || []).push(f); }, send(d) { const m = JSON.parse(d); if (m.t === 'msg') push({ to: ws.id, from: -1, m: JSON.parse(m.d) }); else ws.raw.push(m); }, close() {}, raw: [] };
    ws.id = srv.accept(ws);
    const w = mkWorld(ws.id, name, 0, { srv });
    w.ws = ws; w.L = Object.assign(w.L, {}); ps.push(w);
    w.send = (o) => push({ to: 'srv', srv, from: ws.id, raw: JSON.stringify(o) });
    w.send({ t: 'join', name }); pump();
    if (!opts || opts.start !== false) { w.send({ t: 'start' }); pump(); } // الردهة: اللاعب بيدوس «ابدأ» ويدخل المباراة
    return w;
  };
  srv.ps = ps;
  srv.frame = (dt = 0.05) => { for (const w of ps) if (w.get('NT.on')) w.run(`tdmUpdate(${dt})`); pump(); srv.tick(dt); pump(); };
  return srv;
}
const bots = (w) => w.get('E.concat(AL).filter(o=>o.bid!=null).length'); // بوتات حقيقية بتتحرك عند اللاعب ده
const prox = (w, f) => w.get(`E.concat(AL).filter(o=>o.rp!=null&&(${f})).map(o=>o.nm).sort().join()`);

// ---------- 1) الدخول وبدء المباراة ----------
const S = room('airport', 'tdm');
const P1 = S.connect('Ali');
T('أول لاعب بيبدأ المباراة لوحده لما يدوس ابدأ', () => { assert.strictEqual(P1.get('NT.on'), true); assert.strictEqual(P1.get('st'), 'play'); assert.strictEqual(S.status, 'play'); });
T('السيرفر ملّى الفريقين بوتات (6 ضد 6) واللاعب هو مشغّلها', () => { assert.strictEqual(S.pl.length, 12); assert.strictEqual(bots(P1), 11); assert.strictEqual(S.runner, P1.ws.id); });
T('الوقت 600 وسقف القتلات 30', () => { assert.strictEqual(P1.get('mt'), 600); assert.strictEqual(P1.get('WIN'), 30); });

const P2 = S.connect('Sara');
const t1 = S.get(P1.ws.id).team, t2 = S.get(P2.ws.id).team;
T('التاني دخل المباراة الشغالة وفي الفريق المقابل (توزيع متوازن)', () => { assert.strictEqual(P2.get('NT.on'), true); assert.notStrictEqual(t1, t2); });
T('دخوله شال بوت من فريقه (القايمة لسه 12 والبوتات 10)', () => { assert.strictEqual(S.pl.length, 12); assert.strictEqual(S.pl.filter((p) => p.bot).length, 10); assert.strictEqual(bots(P1), 10, 'المشغّل شال البوت'); });
T('اللاعب التاني مش مشغّل بوتات', () => { assert.strictEqual(bots(P2), 0); });

for (let i = 0; i < 40; i++) { P1.run('pos.x+=.2'); P2.run('pos.z+=.2;yaw=1.0'); S.frame(); }
T('كل لاعب شايف التاني (وبس التاني + بوتات)', () => {
  assert.ok(prox(P1, 'o.rp<100').includes('Sara'));
  assert.ok(prox(P2, 'o.rp<100').includes('Ali'));
});
T('اللاعب العادي شايف البوتات كمجسّمات من المشغّل، والمشغّل مش شايفهم مرتين', () => { assert.strictEqual(P2.get('E.concat(AL).filter(o=>o.rp>=100).length'), 10); assert.strictEqual(P1.get('E.concat(AL).filter(o=>o.rp!=null&&o.rp>=100).length'), 0); });
T('مكان Sara وصل لـAli', () => { const real = P2.get('pos.z'), seen = P1.get("E.concat(AL).find(o=>o.rp===" + P2.ws.id + ").g.position.z"); assert.ok(Math.abs(real - seen) < 1.5, real + ' vs ' + seen); });

// ---------- 2) الإصابة والقتل والنتيجة ----------
const before = S.sc.slice();
for (let i = 0; i < 6; i++) P2.run(`dmgE(E.concat(AL).find(o=>o.rp===${P1.ws.id}),1,0,0)`);
pump();
T('الضرر وصل للمصاب عن طريق السيرفر', () => { assert.ok(P1.get('hp') <= 0, 'hp=' + P1.get('hp')); });
S.frame(); S.frame();
T('السيرفر سجّل القتلة لفريق القاتل', () => { assert.strictEqual(S.sc[t2], before[t2] + 1); });
T('النتيجة وصلت للاتنين', () => { assert.strictEqual(P2.get('kills') + P2.get('sB'), 1); assert.strictEqual(P1.get('kills') + P1.get('sB'), 1); assert.ok(P2.log.some((l) => l.startsWith('kill:أنت>Ali'))); });

// ---------- 3) ضرر البوتات (بتتطبّق عند المشغّل) ----------
P1.run('hp=100;respawn()'); for (let i = 0; i < 10; i++) S.frame();
const bid = S.pl.find((p) => p.bot && p.team !== t2).id; // بوت من فريق Ali يضربه Sara
const botCount = bots(P1);
const bp = S.pl.find((p) => p.bot && p.team !== t2);
for (let i = 0; i < 12; i++) P2.run(`(function(){const o=E.concat(AL).find(o=>o.rp===${bp.id});if(o)dmgE(o,1,0,0)})()`);
pump(); S.frame(); S.frame();
T('ضرب البوت وصل للمشغّل وهو اللي طبّقه ومات', () => { assert.strictEqual(bots(P1), botCount - 1); });
T('قتلة البوت اتسجّلت عند السيرفر لـSara', () => { assert.strictEqual(S.sc[t2], before[t2] + 2); });

// البوت بيرجع بعد ثواني (عند المشغّل)
for (let i = 0; i < 80; i++) S.frame(.1);
T('البوت اللي مات رجع بعد ثواني', () => { assert.strictEqual(bots(P1), botCount, 'رجع للعدد الكامل'); });
// بوت بيضرب لاعب حقيقي: الضرر بيوصل عن طريق السيرفر باسم البوت، والقتل بيتحسب لفريق البوت
const hb = S.pl.find((p) => p.bot && p.team !== t2).id;
const sBefore = S.sc.slice();
P1.run(`dmgE(E.concat(AL).find(o=>o.rp===${P2.ws.id}),0.75,E.concat(AL).find(o=>o.bid===${hb}),0,'رشاش')`); pump();
T('ضرر البوت وصل للاعب الحقيقي', () => { assert.ok(P2.get('hp') < 100, 'hp=' + P2.get('hp')); });
P2.run('hp=0'); S.frame(); S.frame();
T('موته من بوت اتحسب لفريق البوت', () => { assert.strictEqual(S.sc[1 - t2], sBefore[1 - t2] + 1); });
P2.run('hp=100;respawn()'); for (let i = 0; i < 6; i++) S.frame();

// ---------- 4) المشغّل يخرج: بوتات الأونلاين تنتقل للتاني، والمباراة مكمّلة ----------
const P3 = S.connect('Zed');
T('التالت دخل (بدل بوت تاني)', () => { assert.strictEqual(P3.get('NT.on'), true); assert.strictEqual(S.humans().length, 3); });
const runnerId = S.runner; const rw = S.ps.find((w) => w.ws.id === runnerId);
const other = S.ps.find((w) => w.ws.id !== runnerId && w !== P3) || P3;
S.ps.splice(S.ps.indexOf(rw), 1);
rw.ws.close = () => {}; S.drop(runnerId, rw.ws); pump();
T('المباراة كملت واللاعب الحقيقي التاني بقى المشغّل', () => { assert.strictEqual(S.status, 'play'); assert.notStrictEqual(S.runner, runnerId); const nr = S.ps.find((w) => w.ws.id === S.runner); assert.ok(bots(nr) >= 10, 'بوتات: ' + bots(nr)); });
T('خروج اللاعب جاب بوت مكانه (القايمة 12)', () => { assert.strictEqual(S.pl.length, 12); });
T('اللي فضلوا اتبلّغوا إنه خرج', () => { for (const w of S.ps) assert.ok(w.log.some((l) => l.includes(rw.name + ' غادر'))); });

// ---------- 5) نهاية الجولة (وقت) وجولة جديدة تلقائي ----------
S.mt = 0.1; S.frame(); S.frame();
T('الوقت خلص: السيرفر أنهى الجولة عند الكل', () => { assert.strictEqual(S.status, 'over'); for (const w of S.ps) assert.ok(w.log.includes('endRound'), w.name); });
for (let i = 0; i < 110; i++) S.frame(.1);
T('بعد 10 ثواني السيرفر بدأ جولة جديدة بنفس اللاعبين من غير ما حد يدوس', () => { assert.strictEqual(S.status, 'play'); assert.deepStrictEqual(S.sc, [0, 0]); for (const w of S.ps) { assert.strictEqual(w.get('st'), 'play', w.name); assert.strictEqual(w.get('mt') > 590, true); } });

// ---------- 6) آخر لاعب يخرج = السيرفر يتفضّى ----------
for (const w of [...S.ps]) { S.drop(w.ws.id, w.ws); }
T('السيرفر بيتفضّى لما اللاعبين كلهم يخرجوا', () => { assert.strictEqual(S.status, 'idle'); assert.strictEqual(S.pl.length, 0); });

// ---------- 7) وضع العلم على السيرفر ----------
const _rnd = Math.random; Math.random = () => 0.1; // أول لاعب فريق 0 دايمًا (نقط ظهور البوتات في الـsim ثابتة)
const C = room('port', 'ctf');
const c1 = C.connect('Ali'), c2 = C.connect('Sara');
Math.random = _rnd;
const ct1 = C.get(c1.ws.id).team, ct2 = C.get(c2.ws.id).team;
T('المباراة وضع علم', () => { assert.strictEqual(c1.get('CT'), 1); assert.strictEqual(C.ctf, true); });
const bs = (t) => C.base(t);
// Ali (فريق ct1) يروح لعلم فريق ct2 ويخده
c1.run(`pos.x=${bs(ct2).x};pos.z=${bs(ct2).z}`);
for (let i = 0; i < 6; i++) C.frame();
T('السيرفر سجّل التقاط العلم', () => { assert.strictEqual(C.FL[ct2].c, c1.ws.id); });
// لاعب بيدخل متأخر والعلم مع Ali: السيرفر بيبعتله الحالة
const c3 = C.connect('Zed'); for (let i = 0; i < 4; i++) C.frame();
T('اللاعب المتأخر شاف إن العلم مع حد (fs)', () => { assert.strictEqual(c3.get('CT'), 1); assert.strictEqual(c3.get('CF.filter(f=>f.c!==null).length'), 1); });
c1.run(`pos.x=${bs(ct1).x};pos.z=${bs(ct1).z}`);
for (let i = 0; i < 6; i++) C.frame();
T('الاستيلاء اتحسب وبلّغ الكل (cap)', () => { assert.strictEqual(C.cap[ct1], 1); assert.strictEqual(C.FL[ct2].home, true); });
c1.run(`pos.x=${bs(ct2).x};pos.z=${bs(ct2).z}`); C.cap[ct1] = 2;
for (let i = 0; i < 6; i++) C.frame();
c1.run(`pos.x=${bs(ct1).x};pos.z=${bs(ct1).z}`);
for (let i = 0; i < 6; i++) C.frame();
T('الجولة خلصت لما فريق وصل 3 استيلاءات', () => { assert.strictEqual(C.status, 'over'); assert.ok(c2.log.includes('endRound')); });

// ---------- 8) حماية ----------
const X = room('desert', 'tdm'); const x1 = X.connect('A'), x2 = X.connect('B');
x2.send({ t: 'bs', a: [[100, 1, 1, 0, 0, 0, 0]] }); x2.send({ t: 'k', v: 100, b: x2.ws.id, w: 'x' }); pump();
T('لاعب عادي مش بيقدر يتحكم في البوتات ولا يسجّل موت وهو مش حي عند السيرفر', () => { assert.deepStrictEqual(X.sc, [0, 0]); assert.ok(!X.latest.has(100)); });
x2.send({ t: 'h', to: x1.ws.id, d: 1e9, w: 'x' }); pump();
T('ضرر أكبر من المسموح بيتتجاهل', () => { assert.ok(x1.get('hp') > 0); });
const Y = new Match({}); Y.noTimer = true; let full = 0; for (let i = 0; i < 13; i++) { const w = { addEventListener() {}, send(d) { if (JSON.parse(d).why === 'full') full++; }, close() {} }; Y.accept(w); }
T('السيرفر بيرفض اللاعب الـ13', () => { assert.strictEqual(full, 1); });
console.log(ok + ' passed');
