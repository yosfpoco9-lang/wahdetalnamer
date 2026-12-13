// اختبار السيرفر (server/worker.js) وناقل الأونلاين (www/online.js) مع بعض بـWebSocket مزيّف
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const root = process.argv[2] || path.resolve(__dirname, '..');

class FakeWS {
  constructor() { this.readyState = 1; this.L = {}; this.peer = null; this.accepted = false; }
  accept() { this.accepted = true; }
  addEventListener(n, f) { (this.L[n] = this.L[n] || []).push(f); }
  set onmessage(f) { this.addEventListener('message', f); } set onclose(f) { this.addEventListener('close', f); } set onerror(f) { this.addEventListener('error', f); }
  send(d) { setImmediate(() => { const p = this.peer; if (p && p.readyState === 1) (p.L.message || []).forEach((f) => f({ data: d })); }); }
  close() { if (this.readyState === 3) return; this.readyState = 3; setImmediate(() => { (this.L.close || []).forEach((f) => f({})); const p = this.peer; if (p && p.readyState !== 3) { p.readyState = 3; (p.L.close || []).forEach((f) => f({})); } }); }
}
class WebSocketPair { constructor() { const a = new FakeWS(), b = new FakeWS(); a.peer = b; b.peer = a; this[0] = a; this[1] = b; } }
class Resp { constructor(b, o) { this.b = b; Object.assign(this, o || {}); } async text() { return this.b; } async json() { return JSON.parse(this.b); } }

// ---- حمّل السيرفر (ESM -> eval) ----
const wsrc = fs.readFileSync(root + '/server/worker.js', 'utf8').replace('export default', 'const __def =').replace('export class Match', 'class Match');
const W = new Function('WebSocketPair', 'Response', 'URL', wsrc + '\nreturn {Match, def:__def};')(WebSocketPair, Resp, URL);
const matches = new Map();
const env = { MATCH: { idFromName: (n) => n, get: (n) => { if (!matches.has(n)) { const m = new W.Match({}); m.noTimer = true; matches.set(n, m); } const r = matches.get(n); return { fetch: (req) => r.fetch(req) }; } } };

class ClientWS extends FakeWS {
  constructor(url) {
    super(); this.readyState = 0;
    W.def.fetch({ url, headers: { get: () => 'websocket' } }, env).then((res) => {
      if (res.status === 404) { this.readyState = 3; (this.L.error || []).forEach((f) => f({})); return; }
      const srv = res.webSocket.peer; this.peer = srv; srv.peer = this; this.readyState = 1;
    });
  }
}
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
  const ps = []; const roles = []; const msgs = [];
  const joinAs = (o, name) => { const log = []; o.addListener('msg', (e) => log.push(JSON.parse(e.data))); msgs.push(log); o.send({ data: JSON.stringify({ t: 'join', name }) }); o.send({ data: JSON.stringify({ t: 'start' }) }); };
  for (let i = 0; i < 13; i++) { const o = load(); const r = await o.quick('desert', 'tdm'); ps.push(o); roles.push(r.role); joinAs(o, 'p' + i); }
  await wait(40);
  assert.deepStrictEqual(roles, Array(13).fill('client'), 'مفيش لاعب مضيف: الكل عملاء');
  assert.ok(msgs[0].some((m) => m.t === 'lobby' && m.you === 1), 'السيرفر بيدّي كل لاعب رقمه في lobby');
  assert.ok(msgs[0].some((m) => m.t === 'go' && m.br === 1), 'أول لاعب بيبدأ المباراة لوحده وبيبقى مشغّل البوتات');
  assert.ok(msgs[1].some((m) => m.t === 'go' && m.br === 0), 'التاني بيدخل المباراة الشغالة');
  assert.ok(msgs[12].some((m) => m.t === 'go'), 'اللاعب 13 اتحوّل لسيرفر تاني وبدأ فيه');
  const other = load(); assert.strictEqual((await other.quick('airport', 'tdm')).role, 'client', 'خريطة تانية = مباراة تانية');
  // رسالة غير متوقعة من لاعب لسه مدخلش ما بتعملش حاجة، والاتصال بمسار غلط بيتقفل
  await assert.rejects(load().join('nomap', 'tdm', 1), /net/, 'مسار غلط');
  // أول لاعب يخرج: الباقيين مش بيتفصلوا، والمباراة بتكمّل
  let closed = 0; ps[1].addListener('link', (e) => { if (e.state === 'closed') closed++; });
  ps[0].disconnect(); await wait(40);
  assert.strictEqual(closed, 0, 'خروج لاعب مش بيقفل المباراة على الباقي');
  assert.ok(msgs[1].some((m) => m.t === 'left' && m.v === 1), 'الباقيين اتبلّغوا إنه خرج');
  assert.ok(msgs[1].some((m) => m.t === 'br'), 'اللاعب التاني بقى مشغّل البوتات');
  // السيرفر نفسه لو قفل الاتصال: العميل بيتبلّغ (علشان يحاول يدخل تاني)
  let down = 0; ps[2].addListener('link', (e) => { if (e.state === 'closed') down++; });
  matches.get('r2-play-desert-tdm-1').peers.get(3).close(); await wait(40);
  assert.strictEqual(down, 1, 'العميل اتبلّغ إن الاتصال اتقفل');
  // قايمة السيرفرات: 4 خرايط × نوعين × سيرفرين، وعدد اللاعبين الحقيقيين صحيح
  const lr = await W.def.fetch({ url: 'https://r/list', headers: { get: () => null } }, env);
  const list = await lr.json();
  assert.strictEqual(list.servers.length, 16, '4 خرايط × نوعين × سيرفرين');
  const cnt = (m, n, d = 'tdm') => list.servers.find((x) => x.m === m && x.d === d && x.n === n).c;
  assert.strictEqual(cnt('desert', 1), 10, 'desert-1: 12 دخلوا وخرج اتنين');
  assert.strictEqual(cnt('desert', 2), 1, 'desert-2: اللاعب الـ13');
  assert.strictEqual(cnt('airport', 1), 0, 'اللي دخل من غير join مش محسوب');
  assert.strictEqual(cnt('port', 2), 0); assert.strictEqual(cnt('desert', 1, 'ctf'), 0, 'نوع تاني = سيرفرات تانية');
  const pj = load(); assert.strictEqual((await pj.join('port', 'ctf', 2)).role, 'client', 'الدخول لسيرفر معيّن');
  const lr2 = await W.def.fetch({ url: 'https://r/list', headers: { get: () => null } }, env);
  assert.strictEqual(lr2.b, lr.b, 'القايمة متخزّنة');
  // الغرف القديمة بالكود اتشالت
  const old = await W.def.fetch({ url: 'wss://r/room/ABCDE/host', headers: { get: () => 'websocket' } }, env);
  assert.strictEqual(old.status, 404, '/room مبقاش موجود');
  console.log('online relay OK');
})().catch((e) => { console.log('FAIL', e.stack || e.message); process.exitCode = 1; });
