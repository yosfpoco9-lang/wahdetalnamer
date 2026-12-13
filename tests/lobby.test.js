// ردهة الأونلاين على السيرفر: زرار «ابدأ» دايمًا، وعدّاد 30 ثانية لما يبقى لاعبين اتنين أو أكتر، واللي بيدوس بيدخل هو بس
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = process.argv[2] || path.resolve(__dirname, '..');
const wsrc = fs.readFileSync(root + '/server/worker.js', 'utf8').replace('export default', 'const __def =').replace('export class Match', 'class Match');
const { Match } = new Function('WebSocketPair', 'Response', 'URL', wsrc + '\nreturn {Match};')(function () {}, function () {}, URL);

let ok = 0;
const T = (n, f) => { try { f(); console.log('PASS', n); ok++; } catch (e) { console.log('FAIL', n, '\n  ', e.message); process.exitCode = 1; } };

const srv = new Match({}); srv.noTimer = true;
function client(name) {
  const L = {}, got = [];
  const ws = { addEventListener(n, f) { (L[n] = L[n] || []).push(f); }, send(d) { const m = JSON.parse(d); got.push(m.t === 'msg' ? JSON.parse(m.d) : m); }, close() {} };
  const id = srv.accept(ws);
  const c = { id, ws, got, say: (o) => srv.onMsg(id, JSON.stringify(o)), has: (t) => got.some((m) => m.t === t), last: (t) => [...got].reverse().find((m) => m.t === t), leave: () => srv.drop(id, ws) };
  c.say({ t: 'join', name });
  return c;
}

// 1) لاعب واحد: الزرار متاح، مفيش عدّاد، ومفيش مباراة بتبدأ لوحدها
const A = client('Ali');
T('اللاعب الأول بيدخل الردهة (مش المباراة)', () => { assert.ok(A.has('lobby')); assert.ok(!A.has('go')); assert.strictEqual(srv.status, 'idle'); });
T('لاعب واحد: مفيش عدّاد', () => { assert.strictEqual(A.last('lobby').cd, -1); assert.strictEqual(srv.cd, -1); });
srv.tick(40);
T('لاعب واحد بيستنى بدون ما المباراة تبدأ تلقائي', () => { assert.ok(!A.has('go')); assert.strictEqual(srv.status, 'idle'); });

// 2) تاني لاعب يدخل: العدّاد يبدأ 30
const B = client('Sara');
T('لاعبين في الردهة: العدّاد بدأ من 30 وعند الاتنين', () => { assert.strictEqual(srv.cd, 30); assert.strictEqual(A.last('lobby').cd, 30); assert.strictEqual(B.last('lobby').cd, 30); assert.strictEqual(B.last('lobby').players.length, 2); });
srv.tick(10);
T('العدّاد بينزل مع الوقت ومحدّش دخل لسه', () => { assert.ok(srv.cd > 19 && srv.cd < 21, 'cd=' + srv.cd); assert.ok(!A.has('go') && !B.has('go')); });

// 3) واحد يدوس ابدأ: هو بس بيدخل، والتاني يفضل في الردهة والعدّاد يكمّل والزرار عنده بقى «دخول»
A.say({ t: 'start' });
T('اللي داس «ابدأ» دخل المباراة والباقي بوتات (6 ضد 6)', () => { assert.ok(A.has('go')); assert.strictEqual(srv.status, 'play'); assert.strictEqual(srv.pl.length, 12); assert.strictEqual(srv.humans().length, 1); assert.strictEqual(srv.runner, A.id); });
T('التاني لسه في الردهة ومادخلش', () => { assert.ok(!B.has('go')); assert.ok(srv.wait.has(B.id)); });
T('الزرار عند التاني بقى «دخول» (live) والعدّاد كمّل من غير ما يتصفّر', () => { const l = B.last('lobby'); assert.strictEqual(l.live, 1); assert.ok(l.cd > 19 && l.cd < 21, 'cd=' + l.cd); });
srv.tick(19);
T('قبل ما العدّاد يخلص التاني لسه مستني', () => { assert.ok(!B.has('go')); });
srv.tick(1.5);
T('العدّاد خلص: التاني دخل تلقائي مكان بوت من فريقه', () => { assert.ok(B.has('go')); assert.strictEqual(srv.humans().length, 2); assert.strictEqual(srv.pl.length, 12); assert.strictEqual(srv.pl.filter((p) => p.bot).length, 10); assert.strictEqual(B.last('go').br, 0); });
T('اللاعب الأول اتبلّغ بدخول التاني', () => { assert.ok(A.got.some((m) => m.t === 'pj' && m.p.id === B.id)); });
T('الضغط مرتين أو من لاعب جوه المباراة مالوش أثر', () => { const n = B.got.filter((m) => m.t === 'go').length; B.say({ t: 'start' }); assert.strictEqual(B.got.filter((m) => m.t === 'go').length, n); });

// 3-ب) لاعب داخل والمباراة شغالة: الزرار «دخول» من الأول، ويقدر يدخل بالضغط قبل العدّاد
const P = client('Pam');
T('لاعب داخل على مباراة شغالة: الزرار «دخول» والعدّاد شغّال حتى لو لوحده', () => { const l = P.last('lobby'); assert.strictEqual(l.live, 1); assert.strictEqual(l.cd, 30); assert.ok(!P.has('go')); });
srv.tick(5);
P.say({ t: 'start' });
T('ضغط «دخول» بيدخّله فورًا قبل العدّاد', () => { assert.ok(P.has('go')); assert.strictEqual(srv.humans().length, 3); assert.strictEqual(srv.cd, -1); });

// 4) انتهاء الـ30 ثانية: كل اللي في الردهة يدخلوا مع بعض
const C = client('Zed'), D = client('Mona');
T('لاعبين جداد في الردهة والعدّاد رجع 30', () => { assert.strictEqual(srv.cd, 30); });
srv.tick(29.5);
T('قبل ما الـ30 تخلص مادخلوش', () => { assert.ok(!C.has('go') && !D.has('go')); });
srv.tick(1);
T('الـ30 ثانية خلصت: الاتنين دخلوا تلقائي', () => { assert.ok(C.has('go') && D.has('go')); assert.strictEqual(srv.wait.size, 0); assert.strictEqual(srv.humans().length, 5); assert.strictEqual(srv.cd, -1); });

// 4-ب) مستني في الردهة والجولة بتخلص: يدخل مع الجولة الجديدة
const E = client('Eve');
srv.mt = 0.1; srv.tick(0.2);
T('الجولة خلصت وإيف لسه مستنية', () => { assert.strictEqual(srv.status, 'over'); assert.ok(!E.has('go')); });
srv.tick(11);
T('الجولة الجديدة بدأت ودخلت إيف معاها', () => { assert.strictEqual(srv.status, 'play'); assert.ok(E.has('go')); assert.strictEqual(srv.wait.size, 0); assert.strictEqual(srv.humans().length, 6); });

// 5) خروج من الردهة
const srv2 = new Match({}); srv2.noTimer = true;
const mk = (name) => { const ws = { addEventListener() {}, send() {}, close() {} }; const id = srv2.accept(ws); srv2.onMsg(id, JSON.stringify({ t: 'join', name })); return { id, ws }; };
const p1 = mk('a'), p2 = mk('b');
T('خروج واحد من اللاعبين في الردهة بيلغي العدّاد', () => { assert.strictEqual(srv2.cd, 30); srv2.drop(p2.id, p2.ws); assert.strictEqual(srv2.cd, -1); assert.strictEqual(srv2.wait.size, 1); });
T('/status بيعدّ اللي في الردهة', () => { assert.strictEqual(srv2.humans().length + srv2.wait.size, 1); });
srv2.drop(p1.id, p1.ws);
T('آخر واحد خرج من الردهة: السيرفر فاضي', () => { assert.strictEqual(srv2.wait.size, 0); assert.strictEqual(srv2.status, 'idle'); assert.strictEqual(srv2.peers.size, 0); });

// 6) آخر لاعب خرج من المباراة والتاني لسه في الردهة: المباراة تتفضّى والتاني يفضل مستني
const srv3 = new Match({}); srv3.noTimer = true;
const mk3 = (name) => { const got = []; const ws = { addEventListener() {}, send(d) { const m = JSON.parse(d); got.push(m.t === 'msg' ? JSON.parse(m.d) : m); }, close() {} }; const id = srv3.accept(ws); srv3.onMsg(id, JSON.stringify({ t: 'join', name })); return { id, ws, got }; };
const q1 = mk3('x'), q2 = mk3('y');
srv3.onMsg(q1.id, JSON.stringify({ t: 'start' }));
srv3.drop(q1.id, q1.ws);
T('اللاعب اللي في الردهة فضل ومعاه الزرار بعد ما المباراة فضيت', () => { assert.strictEqual(srv3.status, 'idle'); assert.ok(srv3.wait.has(q2.id)); assert.strictEqual(srv3.last === undefined || true, true); assert.strictEqual(q2.got[q2.got.length - 1].t, 'lobby'); assert.strictEqual(q2.got[q2.got.length - 1].players.length, 1); });
srv3.onMsg(q2.id, JSON.stringify({ t: 'start' }));
T('وبيقدر يبدأ مباراة جديدة', () => { assert.strictEqual(srv3.status, 'play'); assert.strictEqual(srv3.pl.length, 12); });

console.log(ok + ' passed');
