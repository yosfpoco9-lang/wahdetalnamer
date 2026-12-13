// سيرفر وحدة النمر أونلاين — Cloudflare Worker + Durable Object (الكلاس Match تحت). كل مباراة عامة = Durable Object واحد.
// السيرفر هو المضيف: مفيش لاعب مضيف، وكل اللاعبين عملاء بيدخلوا /play/<الخريطة>/<النوع>/<رقم> عن طريق WebSocket.
const MAX = 12; // 6 ضد 6
const MAPS = ['airport', 'hangar', 'port', 'desert'];
const MODES = ['tdm', 'ctf'];
const SHARDS = 2; // عدد السيرفرات لكل (خريطة + نوع)، لازم يطابق SHARDS في online.js
// منطقة الـDurable Object: بتتحدد أول ما الكائن يتعمل. من غير تحديد، Cloudflare بيحطه جنب أول لاعب يتصل (وممكن يطلع بعيد عن مصر = لاج).
// «me» = الشرق الأوسط. الاسم فيه r2- علشان الكائنات القديمة (اللي ممكن تكون في منطقة بعيدة) تتساب وتتعمل جديدة في المنطقة دي.
const REGION = 'me';
const stub = (env, m, d, n) => env.MATCH.get(env.MATCH.idFromName('r2-play-' + m + '-' + d + '-' + n), { locationHint: REGION });
let cache = { t: 0, v: '' }; // القايمة بتتخزّن 8 ثواني علشان ما نستهلكش طلبات Cloudflare المجانية

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/')
      return new Response('wahdat-alnimr relay ok', { headers: { 'access-control-allow-origin': '*' } });
    // قايمة السيرفرات: كل خريطة ليها SHARDS سيرفرات، وكل واحد بيرجّع عدد لاعبينه
    if (url.pathname === '/list') {
      const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*' };
      if (Date.now() - cache.t < 8000) return new Response(cache.v, { headers: H });
      const jobs = [];
      MAPS.forEach((m) =>
        MODES.forEach((d) => {
          for (let n = 1; n <= SHARDS; n++) jobs.push([m, d, n]);
        }),
      );
      const out = await Promise.all(
        jobs.map(async ([m, d, n]) => {
          try {
            const r = await stub(env, m, d, n).fetch('https://room/status');
            return { m, d, n, c: (await r.json()).c | 0 };
          } catch (e) {
            return { m, d, n, c: 0, bad: 1 };
          }
        }),
      );
      // كل الغرف فشلت = الحصّة اليومية خلصت (أو عطل): نرد 503 علشان اللعبة تروح للريلاي اللي بعده
      if (out.every((x) => x.bad)) return new Response('quota', { status: 503, headers: H });
      out.forEach((x) => delete x.bad);
      cache = { t: Date.now(), v: JSON.stringify({ max: MAX, servers: out }) };
      return new Response(cache.v, { headers: H });
    }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
    // مباراة عامة: /play/<الخريطة>/<النوع tdm|ctf>/<رقم السيرفر> — السيرفر هو المضيف، وكل اللاعبين عملاء
    const pm = url.pathname.match(/^\/play\/(airport|hangar|port|desert)\/(tdm|ctf)\/([1-9])$/);
    if (pm) return stub(env, pm[1], pm[2], pm[3]).fetch(req);
    return new Response('not found', { status: 404 });
  },
};

function safe(ws, o) {
  try {
    ws && ws.send(JSON.stringify(o));
  } catch (e) {}
}

// ================= Match: مباراة أونلاين السيرفر فيها هو المضيف =================
// اللاعبين كلهم عملاء. السيرفر هو المرجع لـ: قايمة اللاعبين والفرق، الدخول والخروج، بدء الجولة ونهايتها وإعادتها،
// النتيجة والوقت، وضع العلم، تجميع حالات اللاعبين وبثّها، وتوصيل الإصابات والطلقات.
// البوتات لسه بتتحرك عند «مشغّل البوتات» (أول لاعب حقيقي، وبيتنقل لغيره لو خرج) — الخطوة الجاية تنقلها هنا.
//   عميل -> سيرفر : {t:"join",name} {t:"s",s} {t:"h",to,d,w} {t:"k",b,w} {t:"tr"|"bm",...}  (المشغّل كمان: {t:"bs",a} وk/h بإسم بوت)
//   سيرفر -> عميل : hello lobby go pj bl left br S(حالات+أحداث+نتيجة+وقت) kd end fe fs h
const TEAM_SIZE = 6; // أقصى عدد في الفريق (لاعبين + بوتات)
const BOT_BASE = 100; // أرقام البوتات بتبدأ من هنا (اللاعبين الحقيقيين من 1 لـ99)
const BOT_NAMES = ['Falcon', 'Viper', 'Shadow', 'Hunter', 'Cobra', 'Ghost', 'Raven', 'Wolf', 'Phantom', 'Storm', 'Blaze', 'Nomad'];
const WIN_SCORE = 30; // قتلات وضع المواجهة
const CAP_WIN = 3; // استيلاءات وضع العلم
const MATCH_TIME = 600; // ثواني
const TICK_MS = 33; // 30 مرة في الثانية (كان 12). لازم يطابق TICK في net.js. لو عايز أسرع: 16 (60 مرة) بس بيزوّد استهلاك Cloudflare
const NEXT_ROUND = 10.5; // ثواني بين نهاية الجولة وبداية اللي بعدها
const LOBBY_WAIT = 30; // ثواني الانتظار في الردهة لما يبقى فيها لاعبين اتنين أو أكتر، وبعدها بيدخلوا المباراة تلقائي
const BASES = {
  // قاعدة الفريق 0 (a) والفريق 1 (e) لكل خريطة — لازم تطابق MPS في الكلاينت
  airport: { a: [-128, -8], e: [128, -8] },
  port: { a: [-46, 46], e: [46, -46] },
  hangar: { a: [-28, 28], e: [28, -28] },
  desert: { a: [-95, 95], e: [95, -95] },
};

export class Match {
  constructor(state) {
    this.state = state;
    this.map = 'airport';
    this.mode = 'tdm';
    this.noTimer = false; // للاختبارات
    this.peers = new Map(); // id -> WebSocket (كل المتصلين: اللي في المباراة واللي في الردهة)
    this.wait = new Map(); // id -> {id,name,team}: لاعبين في الردهة لسه ما دخلوش المباراة
    this.cd = -1; // عدّاد الردهة (ثواني)، -1 = مش شغّال
    this.wipe();
  }

  wipe() {
    this.pl = []; // القايمة: [{id,name,team,bot?}] (اللاعبين + البوتات)
    this.runner = 0; // مشغّل البوتات
    this.status = 'idle'; // idle | play | over
    this.sc = [0, 0];
    this.cap = [0, 0];
    this.mt = MATCH_TIME;
    this.t = 0; // ساعة السيرفر (ثواني)
    this.overAt = 0;
    this.latest = new Map(); // id -> آخر حالة [id,x,z,yaw,mv,crh,y]
    this.veh = [null, null]; // حالة العربيتين (مقاعد/صحة/مكان) — بتتبني أول ما حد يتعامل معاها
    this.pend = []; // أحداث (طلقات/انفجارات) للدفعة الجاية
    this.FL = [0, 1].map(() => ({ c: -1, home: true, x: 0, z: 0, rt: 0 }));
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.last = 0;
  }

  humans() {
    return this.pl.filter((p) => !p.bot);
  }
  everyone() {
    return [...this.humans(), ...this.wait.values()]; // اللي في المباراة + اللي في الردهة
  }
  get(id) {
    return this.pl.find((p) => p.id === id);
  }
  get ctf() {
    return this.mode === 'ctf';
  }

  async fetch(req) {
    if (typeof req === 'string' || req.headers.get('Upgrade') !== 'websocket') {
      return new Response(JSON.stringify({ c: this.humans().length + this.wait.size }), { headers: { 'content-type': 'application/json' } });
    }
    const pm = new URL(req.url).pathname.match(/^\/play\/(airport|hangar|port|desert)\/(tdm|ctf)\//);
    if (pm && this.status === 'idle') {
      this.map = pm[1];
      this.mode = pm[2];
    }
    const pair = new WebSocketPair();
    const [client, ws] = Object.values(pair);
    ws.accept();
    this.accept(ws);
    return new Response(null, { status: 101, webSocket: client });
  }

  // اتصال جديد: بيتدّى رقم وبيستنى رسالة join
  accept(ws) {
    if (this.peers.size >= MAX) {
      safe(ws, { t: 'err', why: 'full' });
      try {
        ws.close(1008, 'full');
      } catch (e) {}
      return 0;
    }
    let id = 1;
    while (this.peers.has(id)) id++;
    this.peers.set(id, ws);
    safe(ws, { t: 'hello', id });
    ws.addEventListener('message', (e) => {
      if (typeof e.data === 'string' && e.data.length < 8192) this.onMsg(id, e.data);
    });
    const drop = () => this.drop(id, ws);
    ws.addEventListener('close', drop);
    ws.addEventListener('error', drop);
    return id;
  }

  // ---------- القايمة والبوتات ----------
  botName(slot, taken) {
    let n = BOT_NAMES[slot % BOT_NAMES.length];
    while (taken.some((x) => x.name === n)) n += '·';
    return n;
  }
  withBots(list) {
    const out = list.map((p) => ({ id: p.id, name: p.name, team: p.team }));
    if (!out.length) return out;
    let k = 0;
    for (const t of [0, 1]) {
      for (let n = out.filter((p) => p.team === t).length; n < TEAM_SIZE; n++, k++)
        out.push({ id: BOT_BASE + k, name: this.botName(k, out), team: t, bot: 1 });
    }
    return out;
  }
  addBot(team) {
    let id = BOT_BASE;
    while (this.get(id)) id++;
    if (id >= BOT_BASE + 2 * TEAM_SIZE) return null;
    const p = { id, name: this.botName(id - BOT_BASE, this.pl), team, bot: 1 };
    this.pl.push(p);
    return p;
  }
  removeBot(team) {
    const b = [...this.pl].reverse().find((x) => x.bot && x.team === team);
    if (!b) return null;
    if (this.ctf) this.flagDropFor(b.id);
    this.latest.delete(b.id);
    this.pl.splice(this.pl.indexOf(b), 1);
    this.sendAll({ t: 'bl', f: 0, v: b.id });
    return b;
  }
  uniqueName(n) {
    n = String(n || 'لاعب').trim().slice(0, 14) || 'لاعب';
    if (n === 'أنت') n = 'لاعب';
    let u = n,
      i = 2;
    while (this.pl.some((p) => p.name === u) || [...this.wait.values()].some((p) => p.name === u)) u = n.slice(0, 12) + ' ' + i++;
    return u;
  }
  pickTeam() {
    const h = this.everyone();
    const a = h.filter((p) => p.team === 0).length,
      b = h.filter((p) => p.team === 1).length;
    return a < b ? 0 : b < a ? 1 : Math.random() < 0.5 ? 0 : 1;
  }

  // ---------- الإرسال ----------
  // رسائل اللعبة بتتلف في {t:"msg", d} زي ما ناقل الأونلاين (online.js) متعود، وبعدين لان.js بيفك d
  wrap(o) {
    return JSON.stringify({ t: 'msg', d: JSON.stringify(o) });
  }
  sendTo(id, o) {
    const ws = this.peers.get(id);
    if (ws)
      try {
        ws.send(this.wrap(o));
      } catch (e) {}
  }
  sendAll(o, exceptId) {
    const s = this.wrap(o);
    for (const p of this.pl) {
      if (p.bot || p.id === exceptId) continue;
      const ws = this.peers.get(p.id);
      if (ws)
        try {
          ws.send(s);
        } catch (e) {}
    }
  }
  roster() {
    return this.pl.map((p) => (p.bot ? { id: p.id, name: p.name, team: p.team, bot: 1 } : { id: p.id, name: p.name, team: p.team }));
  }
  goMsg(id) {
    return { t: 'go', f: 0, map: this.map, mode: this.mode, players: this.roster(), br: id === this.runner ? 1 : 0 };
  }

  // ---------- الرسائل ----------
  onMsg(id, raw) {
    let m;
    try {
      m = JSON.parse(raw);
    } catch (e) {
      return;
    }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'join') return this.join(id, m);
    if (m.t === 'start') return this.enter([id]); // زرار «ابدأ» في الردهة: اللاعب ده بس بيدخل
    const me = this.get(id);
    if (!me) return; // لسه ما دخلش
    switch (m.t) {
      case 's': {
        const s = m.s;
        if (this.status !== 'play' || !Array.isArray(s) || s.length !== 7 || !s.every(Number.isFinite)) return;
        s[0] = id;
        this.latest.set(id, s);
        break;
      }
      case 'bs': {
        if (id !== this.runner || this.status !== 'play' || !Array.isArray(m.a) || m.a.length > 2 * TEAM_SIZE) return;
        for (const s of m.a) {
          if (!Array.isArray(s) || s.length !== 7 || !s.every(Number.isFinite)) continue;
          const b = this.get(s[0]);
          if (b && b.bot) this.latest.set(s[0], s);
        }
        break;
      }
      case 'h': {
        if (this.status !== 'play' || !Number.isFinite(m.d) || m.d <= 0 || m.d > 1000) return;
        const from = id === this.runner && this.get(m.f) && this.get(m.f).bot ? m.f : id; // المشغّل بس يضرب بإسم بوت
        const to = this.get(m.to);
        if (!to || to.id === from) return;
        const out = { t: 'h', f: from, to: to.id, d: m.d, w: String(m.w || '').slice(0, 24) };
        if (to.bot) this.sendTo(this.runner, out); // ضرر على بوت: المشغّل بيطبّقه
        else this.sendTo(to.id, out);
        break;
      }
      case 'k': {
        const v = id === this.runner && this.get(m.v) && this.get(m.v).bot ? m.v : id; // المشغّل بس يبلّغ بموت بوت
        if (!this.get(v).bot && !this.latest.has(v)) return; // لاعب مش حي عند السيرفر (مات خلاص أو لسه ما بعتش حالة): تجاهل، يمنع تكرار القتلة
        this.scoreK({ v, b: Number.isFinite(m.b) ? m.b : -1, w: String(m.w || 'رشاش').slice(0, 24) });
        break;
      }
      case 'vs':
      case 'vl':
      case 'vp':
      case 'vt':
      case 'vd':
        this.vehMsg(id, m);
        break;
      case 'chat': {
        // شات: رسالة نصية قصيرة بتتبعت لكل اللاعبين الحقيقيين (بحد أقصى رسالة كل 0.7 ثانية لكل لاعب)
        const now = Date.now();
        if (now - (me.ct || 0) < 700) return;
        const x = String(m.x == null ? '' : m.x).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80);
        if (!x) return;
        me.ct = now;
        this.sendAll({ t: 'cm', f: 0, n: me.name, tm: me.team, x });
        break;
      }
      case 'tr':
      case 'bm':
        if (this.pend.length < 300) this.pend.push(Object.assign({}, m, { f: id }));
        break;
    }
  }

  // ---------- العربيات ----------
  // السيرفر هو المرجع للمقاعد (سواق dr / رشاش gn) وصحة العربية. السواق بيبعت مكانها {vp} والراكب على الرشاش بيبعت اتجاه الماسورة {vt}.
  //   عميل -> سيرفر : {t:"vs",i,s} طلب مقعد (s: 0 سواق | 1 رشاش) · {t:"vl",i,s} نزول · {t:"vp",i,x,z,th,sp} · {t:"vt",i,y,p} · {t:"vd",i,hp,dead} ضرر
  //   سيرفر -> عميل : {t:"vo",i,s,id} (id=0 يعني المقعد فضي) · vp · vt · vd · {t:"vsn",v:[...]} لقطة للي بيدخل متأخر
  vstate(i) {
    return this.veh[i] || (this.veh[i] = { dr: 0, gn: 0, hp: 1, dead: 0, rt: 0, x: null, z: null, th: 0, sp: 0 });
  }
  vehMsg(id, m) {
    if (this.status !== 'play' || !Number.isInteger(m.i) || m.i < 0 || m.i > 1) return;
    const v = this.vstate(m.i),
      seat = m.s === 1 ? 'gn' : 'dr';
    switch (m.t) {
      case 'vs':
        if (v.dead || v[seat] || v.dr === id || v.gn === id) return; // مقعد مشغول أو العربية مدمّرة أو أنت راكب بالفعل
        v[seat] = id;
        this.sendAll({ t: 'vo', f: 0, i: m.i, s: m.s === 1 ? 1 : 0, id });
        break;
      case 'vl':
        if (v[seat] !== id) return;
        v[seat] = 0;
        this.sendAll({ t: 'vo', f: 0, i: m.i, s: m.s === 1 ? 1 : 0, id: 0 });
        break;
      case 'vp':
        if (v.dr !== id || ![m.x, m.z, m.th, m.sp].every(Number.isFinite)) return;
        v.x = m.x;
        v.z = m.z;
        v.th = m.th;
        v.sp = m.sp;
        this.sendAll({ t: 'vp', f: 0, i: m.i, x: m.x, z: m.z, th: m.th, sp: m.sp }, id);
        break;
      case 'vt':
        if (v.gn !== id || ![m.y, m.p].every(Number.isFinite)) return;
        this.sendAll({ t: 'vt', f: 0, i: m.i, y: m.y, p: m.p }, id);
        break;
      case 'vd': {
        if (v.dead || !Number.isFinite(m.hp)) return;
        v.hp = Math.min(v.hp, m.hp);
        if (m.dead || v.hp <= 0.001) {
          v.dead = 1;
          v.rt = this.t + 30; // العربية بترجع جديدة عند الكل بعد 30 ثانية
          v.dr = v.gn = 0;
        }
        this.sendAll({ t: 'vd', f: 0, i: m.i, hp: v.hp, dead: v.dead }, id);
        break;
      }
    }
  }
  vehTick() {
    for (let i = 0; i < 2; i++) {
      const v = this.veh[i];
      if (v && v.dead && this.t >= v.rt) this.veh[i] = null; // اتبدّلت بعربية سليمة في مكانها الأصلي
    }
  }
  vehFree(id) {
    this.veh.forEach((v, i) => {
      if (!v) return;
      for (const s of [0, 1]) {
        const k = s ? 'gn' : 'dr';
        if (v[k] === id) {
          v[k] = 0;
          this.sendAll({ t: 'vo', f: 0, i, s, id: 0 });
        }
      }
    });
  }
  vehSnap(id) {
    if (!this.veh.some(Boolean)) return;
    this.sendTo(id, { t: 'vsn', f: 0, v: this.veh.map((v) => v && { dr: v.dr, gn: v.gn, hp: v.hp, dead: v.dead, x: v.x, z: v.z, th: v.th }) });
  }

  // اللاعب الجديد بيدخل الردهة الأول (الزرار ظاهر دايمًا). بيدخل المباراة لما يدوس «ابدأ» أو لما الـ30 ثانية تخلص.
  join(id, m) {
    if (this.get(id) || this.wait.has(id)) return;
    this.wait.set(id, { id, name: this.uniqueName(m.name), team: this.pickTeam() });
    this.ensureTimer();
    this.lobbyUpdate();
  }

  // بيبعت لكل واحد في الردهة القايمة والعدّاد وهل في مباراة شغالة (live: الزرار يبقى «دخول» بدل «ابدأ»).
  // العدّاد (30 ثانية) بيشتغل لما يبقى في الردهة لاعبين اتنين أو أكتر، أو لما تكون في مباراة شغالة وفي حد مستني.
  // لو واحد داس وفضل غيره، العدّاد بيكمّل للباقيين من غير ما يتصفّر.
  lobbyUpdate() {
    const live = this.status !== 'idle';
    if (this.wait.size >= 2 || (live && this.wait.size >= 1)) {
      if (this.cd < 0) this.cd = LOBBY_WAIT;
    } else this.cd = -1;
    const players = this.everyone().map((x) => ({ id: x.id, name: x.name, team: x.team }));
    const cd = this.cd < 0 ? -1 : Math.round(this.cd * 10) / 10;
    for (const id of this.wait.keys()) this.sendTo(id, { t: 'lobby', players, you: id, cd, live: live ? 1 : 0 });
  }

  // دخول لاعبين من الردهة للمباراة. لو مفيش مباراة شغالة بتبدأ والباقي بوتات، ولو شغالة بيدخلوا مكان بوتات من فرقهم.
  enter(ids) {
    const list = ids.map((i) => this.wait.get(i)).filter(Boolean);
    if (!list.length) return;
    for (const p of list) this.wait.delete(p.id);
    if (this.status === 'idle') {
      this.pl = this.withBots(list); // أول اللاعبين: الباقي بوتات
      this.runner = list[0].id;
      this.ensureTimer();
      this.startRound();
      return this.lobbyUpdate(); // بعد بدء المباراة: اللي لسه في الردهة الزرار عندهم بقى «دخول» والعدّاد شغّال
    }
    for (const p of list) {
      this.removeBot(p.team); // اللاعب الحقيقي بيدخل مكان بوت من فريقه
      this.sendAll({ t: 'pj', f: 0, p }, p.id);
      this.pl.push(p);
      if (this.runner === 0 || !this.peers.has(this.runner)) this.runner = p.id;
      if (this.status === 'play') {
        this.sendTo(p.id, this.goMsg(p.id));
        this.vehSnap(p.id);
        if (this.ctf) this.sendTo(p.id, { t: 'fs', f: 0, fl: this.FL.map((f) => ({ c: f.c, h: f.home, x: f.x, z: f.z })), cp: this.cap });
      } // لو الجولة خلصت: هيدخل مع «go» الجولة الجاية
    }
    this.lobbyUpdate();
  }

  drop(id, ws) {
    if (this.peers.get(id) !== ws) return;
    this.peers.delete(id);
    if (this.wait.delete(id)) {
      // كان في الردهة: نحدّث الباقيين ولو السيرفر فضي نقفله
      this.lobbyUpdate();
      if (!this.wait.size && !this.humans().length) this.wipe();
      return;
    }
    const i = this.pl.findIndex((p) => p.id === id);
    if (i < 0) return;
    const tm = this.pl[i].team;
    this.vehFree(id);
    if (this.ctf) this.flagDropFor(id);
    this.latest.delete(id);
    this.pl.splice(i, 1);
    if (!this.humans().length) {
      this.wipe(); // آخر لاعب في المباراة خرج: المباراة تتفضّى، واللي في الردهة يفضلوا مستنيين
      if (this.wait.size) {
        this.ensureTimer();
        this.lobbyUpdate();
      }
      return;
    }
    this.sendAll({ t: 'left', f: 0, v: id });
    if (this.runner === id) {
      this.runner = this.humans()[0].id;
      this.sendTo(this.runner, { t: 'br', f: 0 });
    }
    if (this.pl.filter((p) => p.team === tm).length < TEAM_SIZE) {
      const b = this.addBot(tm); // بوت بدل اللي خرج
      if (b) this.sendAll({ t: 'pj', f: 0, p: { id: b.id, name: b.name, team: b.team, bot: 1 } });
    }
    this.lobbyUpdate();
  }

  // ---------- الجولة ----------
  startRound() {
    this.sc = [0, 0];
    this.cap = [0, 0];
    this.mt = MATCH_TIME;
    this.latest.clear();
    this.pend = [];
    this.veh = [null, null];
    this.initFlags();
    this.status = 'play';
    for (const p of this.humans()) this.sendTo(p.id, this.goMsg(p.id));
  }
  finish() {
    if (this.status !== 'play') return;
    this.status = 'over';
    this.overAt = this.t + NEXT_ROUND;
    this.sendAll({ t: 'end', f: 0, sc: this.sc.slice(), cp: this.cap.slice() });
  }
  scoreK(m) {
    const v = this.get(m.v);
    if (!v || this.status !== 'play') return;
    const b = m.b >= 0 && m.b !== m.v ? this.get(m.b) : null;
    if (this.ctf) this.flagDropFor(m.v);
    this.sc[b ? b.team : 1 - v.team]++;
    this.latest.delete(m.v);
    this.sendAll({ t: 'kd', f: 0, v: m.v, b: b ? b.id : -1, w: m.w, sc: this.sc.slice(), mt: this.mt });
  }

  // ---------- الحلقة ----------
  ensureTimer() {
    if (this.timer || this.noTimer || typeof setInterval !== 'function') return;
    this.last = Date.now();
    this.timer = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(0.5, (now - this.last) / 1000);
      this.last = now;
      try {
        this.tick(dt);
      } catch (e) {}
    }, TICK_MS);
  }
  tick(dt) {
    this.t += dt;
    if (this.cd >= 0) {
      this.cd -= dt;
      if (this.cd <= 0) {
        this.cd = -1;
        this.enter([...this.wait.keys()]); // الـ30 ثانية خلصت: كل اللي في الردهة يدخلوا
      }
    }
    if (this.status === 'over') {
      if (this.t >= this.overAt && this.humans().length) {
        this.startRound();
        if (this.wait.size) this.enter([...this.wait.keys()]); // الجولة الجديدة بدأت: اللي مستنيين في الردهة يدخلوا معاها
      }
      return;
    }
    if (this.status !== 'play') return;
    this.mt -= dt;
    this.vehTick();
    if (this.ctf) this.flagTick(dt);
    const all = [...this.latest.values()];
    const sc = this.sc,
      cp = this.cap,
      mt = Math.round(this.mt * 10) / 10;
    for (const p of this.humans())
      this.sendTo(p.id, {
        t: 'S',
        f: 0,
        a: all.filter((s) => s[0] !== p.id && !(p.id === this.runner && s[0] >= BOT_BASE)), // المشغّل عنده البوتات بنفسه
        e: this.pend.filter((e) => e.f !== p.id),
        sc,
        cp,
        mt,
      });
    this.pend = [];
    if ((this.ctf ? cp[0] >= CAP_WIN || cp[1] >= CAP_WIN : sc[0] >= WIN_SCORE || sc[1] >= WIN_SCORE) || this.mt <= 0) this.finish();
  }

  // ---------- وضع العلم (نفس منطق net.js القديم) ----------
  base(t) {
    const b = BASES[this.map][t ? 'e' : 'a'];
    return { x: b[0], z: b[1] };
  }
  initFlags() {
    this.FL.forEach((f, t) => {
      const b = this.base(t);
      f.c = -1;
      f.home = true;
      f.x = b.x;
      f.z = b.z;
      f.rt = 0;
    });
  }
  fpos(id) {
    const s = this.latest.get(id);
    return s ? { x: s[1], z: s[2] } : null;
  }
  feOut(o) {
    this.sendAll(Object.assign({ t: 'fe', f: 0, cp: this.cap.slice() }, o));
  }
  flagPick(ft, id) {
    const f = this.FL[ft];
    f.c = id;
    f.home = false;
    this.feOut({ ev: 'pick', ft, by: id, x: f.x, z: f.z });
  }
  flagDrop(ft, x, z) {
    const f = this.FL[ft];
    f.c = -1;
    f.home = false;
    f.x = x;
    f.z = z;
    f.rt = 15;
    this.feOut({ ev: 'drop', ft, x, z });
  }
  flagReturn(ft) {
    const f = this.FL[ft],
      b = this.base(ft);
    f.c = -1;
    f.home = true;
    f.x = b.x;
    f.z = b.z;
    this.feOut({ ev: 'ret', ft, x: b.x, z: b.z });
  }
  flagCap(team, id) {
    const ft = 1 - team,
      f = this.FL[ft],
      b = this.base(ft);
    this.cap[team]++;
    f.c = -1;
    f.home = true;
    f.x = b.x;
    f.z = b.z;
    this.feOut({ ev: 'cap', ft, team, by: id, x: b.x, z: b.z });
  }
  flagDropFor(id) {
    this.FL.forEach((f, ft) => {
      if (f.c === id) this.flagDrop(ft, f.x, f.z);
    });
  }
  flagTick(dt) {
    const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
    for (const ft of [0, 1]) {
      const f = this.FL[ft];
      if (f.c >= 0) {
        const p = this.fpos(f.c);
        if (p) {
          f.x = p.x;
          f.z = p.z;
        } else this.flagDrop(ft, f.x, f.z);
      } else if (!f.home) {
        f.rt -= dt;
        if (f.rt <= 0) this.flagReturn(ft);
      }
    }
    for (const q of this.pl) {
      const p = this.fpos(q.id);
      if (!p) continue;
      const own = this.FL[q.team],
        enemy = this.FL[1 - q.team];
      if (!own.home && own.c < 0 && near(p, own, 2.2)) this.flagReturn(q.team); // رجّع علمك الواقع
      if (enemy.c < 0 && near(p, enemy, 2.2)) this.flagPick(1 - q.team, q.id); // خد علم العدو
      if (enemy.c === q.id && own.home && near(p, this.base(q.team), 2.6)) this.flagCap(q.team, q.id); // استولى
    }
  }
}
