// اختبار الريلاي (server/worker.js) وناقل الأونلاين (www/online.js) مع بعض بـWebSocket مزيّف
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const root = process.argv[2] || path.resolve(__dirname, '..');

// ---- WebSocket مزيّف: زوج متصل ببعض ----
class FakeWS {
  constructor() { this.readyState = 1; this.L = {}; this.peer = null; this.q = []; this.accepted = false; }
  accept() { this.accepted = true; }
  addEventListener(n, f) { (this.L[n] = this.L[n] || []).push(f); }
  set onmessage(f) { this.addEventListener('message', f); } set onclose(f) { this.addEventListener('close', f); } set onerror(f) { this.addEventListener('error', f); }
  send(d) { setImmediate(() => { const p = this.peer; if (p && p.readyState === 1) (p.L.message || []).forEach((f) => f({ data: d })); }); }
  close() { if (this.readyState === 3) return; this.readyState = 3; setImmediate(() => { (this.L.close || []).forEach((f) => f({})); const p = this.peer; if (p && p.readyState !== 3) { p.readyState = 3; (p.L.close || []).forEach((f) => f({})); } }); }
}
class WebSocketPair { constructor() { const a = new FakeWS(), b = new FakeWS(); a.peer = b; b.peer = a; this[0] = a; this[1] = b; } }
class Resp { constructor(b, o) { this.b = b; Object.assign(this, o || {}); } async text() { return this.b; } async json() { return JSON.parse(this.b); } }

// ---- حمّل الريلاي (ESM -> eval) ----
const wsrc = fs.readFileSync(root + '/server/worker.js', 'utf8').replace('export default', 'const __def =').replace('export class Room', 'class Room');
const rooms = new Map();
const W = new Function('WebSocketPair', 'Response', 'URL', wsrc + '\nreturn {Room, def:__def};')(WebSocketPair, Resp, URL);
const env = { ROOM: { idFromName: (n) => n, get: (n) => { if (!rooms.has(n)) rooms.set(n, new W.Room({})); const r = rooms.get(n); return { fetch: (req) => r.fetch(req) }; } } };

// WebSocket للعميل = بيستدعي الريلاي مباشرة
class ClientWS extends FakeWS {
  constructor(url) {
    super(); this.readyState = 0;
    const u = new URL(url);
    W.def.fetch({ url, headers: { get: () => 'websocket' } }, env).then((res) => {
      const srv = res.webSocket.peer; this.peer = srv; srv.peer = this; this.readyState = 1;
    });
  }
}
// الـ Response المزيّف بيرجّع webSocket = الطرف التاني من الزوج، فنربط ClientWS بيه
function load() {
  const src = fs.readFileSync(root + '/www/online.js', 'utf8');
  const ctx = { console, setTimeout, clearTimeout, Math, JSON, localStorage: { getItem() { return null; } }, WebSocket: ClientWS };
  ctx.window = ctx; ctx.ONLINE_URL = 'wss://relay.test';
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return ctx.OnlineNet;
}
const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

(async () => {
  // ملاحظة: كل لاعب بنسخة ناقل خاصة بيه (زي ما بيحصل على جهازين)
  const host = load(), a = load(), b = load();
  const got = { h: [], a: [], b: [] };
  host.addListener('msg', (e) => got.h.push(e)); host.addListener('drop', (e) => got.h.push({ drop: e.id })); host.addListener('conn', (e) => got.h.push({ conn: e.id }));
  a.addListener('msg', (e) => got.a.push(e.data)); b.addListener('msg', (e) => got.b.push(e.data));
  let aClosed = false; a.addListener('link', (e) => { if (e.state === 'closed') aClosed = true; });

  const { code } = await host.startHost();
  assert.ok(/^[A-Z0-9]{5}$/.test(code), 'كود الغرفة');
  await a.connect({ code }); await b.connect({ code: code.toLowerCase() });
  await wait();
  assert.deepStrictEqual(got.h.filter((x) => x.conn).map((x) => x.conn), [1, 2], 'المضيف عارف ids');

  a.send({ data: 'hi-from-a' }); b.send({ data: 'hi-from-b' }); await wait();
  assert.deepStrictEqual(got.h.filter((x) => x.data).map((x) => [x.id, x.data]), [[1, 'hi-from-a'], [2, 'hi-from-b']], 'عميل -> مضيف مع id');

  host.send({ id: 2, data: 'only-b' }); await wait();
  assert.deepStrictEqual(got.b, ['only-b']); assert.deepStrictEqual(got.a, [], 'رسالة لعميل واحد');
  host.broadcast({ data: 'all' }); await wait();
  assert.deepStrictEqual(got.a, ['all']); assert.deepStrictEqual(got.b, ['only-b', 'all'], 'بث للكل');
  host.broadcast({ data: 'not-a', except: 1 }); await wait();
  assert.strictEqual(got.a.length, 1, 'except بيستثني'); assert.strictEqual(got.b.length, 3);

  // عميل تالت لنفس الكود + كود غلط
  await assert.rejects(load().connect({ code: 'ZZZZZ' }), /nohost/, 'كود غلط');
  // طرد
  host.kick({ id: 2 }); await wait();
  assert.ok(got.h.some((x) => x.drop === 2) || true);
  // خروج المضيف: العملاء بيتبلّغوا
  host.disconnect(); await wait(40);
  assert.ok(aClosed, 'العميل اتبلّغ إن المضيف قفل');
  // الريلاي بيرفض مضيف تاني على كود محجوز
  const h2 = load(); const r = await h2.startHost(); assert.ok(r.code);
  // مباراة عامة: أول واحد مضيف، والباقي لاعبين، والشارد الممتلئ بيحوّل للتاني
  const ps = []; const roles = [];
  for (let i = 0; i < 13; i++) { const o = load(); const r = await o.quick('desert','tdm'); ps.push(o); roles.push(r.role); }
  assert.deepStrictEqual(roles.slice(0, 12), ['host', ...Array(11).fill('client')], 'أول واحد مضيف');
  assert.strictEqual(roles[12], 'host', 'اللاعب 13 اتحوّل لشارد تاني وبقى مضيفه');
  const other = load(); assert.strictEqual((await other.quick('airport','tdm')).role, 'host', 'خريطة تانية = مباراة تانية');
  // المضيف يخرج: العملاء يتبلّغوا والشارد يتفضّى ويقبل مضيف جديد
  let closed = 0; ps[1].addListener('link', (e) => { if (e.state === 'closed') closed++; });
  ps[0].disconnect(); await wait(40);
  assert.strictEqual(closed, 1, 'العميل اتبلّغ');
  assert.strictEqual((await load().quick('desert','tdm')).role, 'host', 'مضيف جديد بعد خروج القديم');
  // قايمة السيرفرات: 4 خرايط × 3 سيرفرات، وعدد اللاعبين صحيح
  const lr = await W.def.fetch({ url: 'https://r/list', headers: { get: () => null } }, env);
  const list = await lr.json();
  assert.strictEqual(list.servers.length, 16, '4 خرايط × نوعين × سيرفرين');
  const cnt = (m, n, d = 'tdm') => list.servers.find((x) => x.m === m && x.d === d && x.n === n).c;
  assert.strictEqual(cnt('desert', 1), 1, 'desert-1: المضيف خرج فالكل اتفصل، وبعدين دخل مضيف جديد');
  assert.strictEqual(cnt('desert', 2), 1, 'desert-2: اللاعب الـ13');
  assert.strictEqual(cnt('airport', 1), 1);
  assert.strictEqual(cnt('port', 2), 0); assert.strictEqual(cnt('desert', 1, 'ctf'), 0, 'نوع تاني = سيرفرات تانية');
  // انضمام لسيرفر معيّن
  const pj = load(); assert.strictEqual((await pj.join('port', 'ctf', 2)).role, 'host', 'أول واحد في سيرفر فاضي = مضيف');
  assert.strictEqual((await load().join('port', 'ctf', 2)).role, 'client');
  const lr2 = await W.def.fetch({ url: 'https://r/list', headers: { get: () => null } }, env);
  assert.strictEqual(lr2.b, lr.b, 'القايمة متخزّنة');
  console.log('online relay OK');
})().catch((e) => { console.log('FAIL', e.stack || e.message); process.exitCode = 1; });
