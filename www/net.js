// اللعب الجماعي على الواي فاي (مواجهة فرق بين لاعبين حقيقيين، بدون بوتات).
// بيتحمّل بعد game.js وlan.js. lan.js هو الناقل (TCP) والردهة، وهنا منطق المباراة نفسه.
//
// التصميم:
//  - كل لاعب بيحرّك نفسه محليًا وبيبعت حالته (مكان/اتجاه/حركة) للمضيف ~12 مرة في الثانية.
//  - المضيف بيجمّع حالات الكل في رسالة واحدة لكل لاعب (علشان ما نضغطش جسر الأندرويد).
//  - الإصابة: المهاجم هو اللي بيحدد إنه صاب، وبيبعت الضرر للمصاب مباشرة. المصاب هو المرجع لصحته.
//  - لما المصاب يموت بيبلّغ المضيف، والمضيف هو المرجع للنتيجة والوقت ونهاية الجولة.
//  - بنفس الأسلوب: اللاعبين التانيين بيظهروا كأعداء (E) أو زملاء (AL) في اللعبة، فكل نظام الرادار والعلامات بيشتغل عليهم.
const NT = (function () {
  'use strict';
  const DMG_SCALE = 18; // ضرر الأسلحة مظبوط على البوتات (صحتهم 5) — اللاعب صحته 100
  const TICK = 1 / 12; // معدل إرسال الحالة
  const WIN_SCORE = 30; // أول فريق يوصل لعدد القتلات ده يفوز
  const MATCH_TIME = 600; // ثواني

  const A = { on: false, id: -1, team: 0, isHost: false, players: [], sc: [0, 0], cap: [0, 0], lastId: -1, lastW: '' };
  const FL = [0, 1].map(() => ({ c: -1, home: true, x: 0, z: 0, rt: 0 })); // (المضيف) حالة العلمين: علم الفريق 0 وعلم الفريق 1
  const RP = new Map(); // id -> مجسّم اللاعب الآخر
  const latest = new Map(); // (عند المضيف) آخر حالة لكل لاعب
  let pend = []; // (عند المضيف) أحداث (طلقات/انفجارات) جاية في الدفعة الجاية
  let sendT = 0,
    over = false,
    lx = 0,
    lz = 0,
    inRx = false;

  const LN = () => window.LanNet;
  const r2 = (v) => Math.round(v * 100) / 100;
  const rel = (t) => (t === A.team ? 0 : 1); // 0 = فريقي (أزرق عندي) ، 1 = الخصم
  const pl = (id) => A.players.find((p) => p.id === id);

  // رسالة من لاعب للكل: المضيف بيبعت مباشرة، والعميل للمضيف (والمضيف بيوزّعها)
  function tx(o) {
    o.f = A.id;
    if (A.isHost) LN().sendAll(o);
    else LN().sendHost(o);
  }

  // ---------- بدء المباراة ----------
  function startLocal(cfg) {
    A.on = true;
    A.isHost = LN().isHost;
    A.id = LN().myId;
    A.players = cfg.players.map((p) => ({ id: p.id, name: p.name, team: p.team }));
    const me = pl(A.id);
    A.team = me ? me.team : 0;
    A.sc = [0, 0];
    A.cap = [0, 0];
    A.lastId = -1;
    over = false;
    sendT = 0;
    pend = [];
    latest.clear();
    RP.clear();
    selectedMode = cfg.mode === 'ctf' ? 'ctf' : 'tdm';
    selectedMap = cfg.map || 'airport';
    if (selectedWeapons.length < 2) {
      selectedWeapons.length = 0;
      selectedWeapons.push('rifle', 'sniper');
      if (typeof refreshWeaponUI === 'function') refreshWeaponUI();
    }
    WIN = WIN_SCORE;
    const lan = $('lan');
    if (lan) lan.classList.add('hidden');
    if (LN().setBusy) LN().setBusy(true);
    start();
    if (CT && A.isHost) initFlags();
  }
  // المضيف بيضغط «ابدأ» (أو لما الجولة تخلص: جولة جديدة بنفس اللاعبين)
  function hostGo() {
    if (!LN() || !LN().isHost) return;
    const cfg = {
      t: 'go',
      f: 0,
      map: selectedMap,
      mode: selectedMode === 'ctf' ? 'ctf' : 'tdm',
      players: LN().players.map((p) => ({ id: p.id, name: p.name, team: p.team })),
    };
    LN().sendAll(cfg);
    startLocal(cfg);
  }

  // تُنادى من tdmStart() في game.js
  function init() {
    mt = MATCH_TIME;
    for (const p of A.players) if (p.id !== A.id) stat(p.name, rel(p.team));
  }
  function spawnMe() {
    const B = A.team ? MP.e : MP.a;
    pos.x = B[0] + (Math.random() - 0.5) * 6;
    pos.z = B[1] + (Math.random() - 0.5) * 6;
    push(pos, 0.5, 1);
    yaw = MP.y + (A.team ? Math.PI : 0);
    lastBy = null;
    A.lastId = -1;
    A.lastW = '';
  }

  // ---------- اللاعبين التانيين ----------
  function spawnProxy(p, x, z) {
    let o;
    if (rel(p.team) === 0) {
      mkAl(x, z);
      o = AL[AL.length - 1];
    } else {
      mk(x, z, p.name);
      o = E[E.length - 1];
    }
    o.nm = p.name;
    o.rp = p.id;
    o.hp = 999;
    o.wp = 'رشاش';
    o.g.position.set(x, 0, z);
    o.tx = x;
    o.tz = z;
    o.ty = 0;
    o.cy = 0;
    o.mvF = 0;
    o.cr = 0;
    o.ry = 0;
    RP.set(p.id, o);
    return o;
  }
  function dropProxy(id, animate) {
    const o = RP.get(id);
    if (!o) return;
    RP.delete(id);
    for (const L of [E, AL]) {
      const i = L.indexOf(o);
      if (i >= 0) L.splice(i, 1);
    }
    if (animate) {
      o.dt = 0;
      DD.push(o);
      spark(o.g.position.clone().setY(1.3), 0xb02020, 10, 4);
    } else S.remove(o.g);
  }
  function onState(id, x, z, y, mv, c, h) {
    const p = pl(id);
    if (!p || id === A.id) return;
    const o = RP.get(id) || spawnProxy(p, x, z);
    o.tx = x;
    o.tz = z;
    o.ty = y;
    o.mvF = mv;
    o.cr = c;
    o.ry = h || 0;
  }
  function updProxy(o, dt) {
    const k = Math.min(1, dt * 10),
      g = o.g;
    const mx = o.tx - g.position.x,
      mz = o.tz - g.position.z;
    g.position.x += mx * k;
    g.position.z += mz * k;
    let d = o.ty - o.cy;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    o.cy += d * Math.min(1, dt * 12);
    anim(o, dt, o.mvF || Math.hypot(mx, mz) > 0.3);
    g.rotation.y = o.cy + Math.PI; // اللاعب بيبص ناحية -z عند yaw=0، والمجسّم بيبص +z
    g.position.y += o.ry;
    if (o.cr) g.scale.y *= 0.82;
    if (o.fl > 0) {
      o.fl -= dt;
      if (o.fl <= 0) o.parts.forEach((p) => p.material.emissive.setHex(0));
    }
  }

  // ---------- وضع العلم ----------
  // المضيف هو المرجع: بيكتشف الالتقاط والإسقاط والإرجاع والاستيلاء وبيبلّغ الكل برسالة «fe».
  // كل لاعب بيحوّل رقم الفريق لـ«علمنا/علمهم» (CF[0] علمنا، CF[1] علم العدو) زي ما اللعبة المحلية متعودة.
  const base = (t) => {
    const b = t ? MP.e : MP.a;
    return { x: b[0], z: b[1] };
  };
  const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
  function initFlags() {
    FL.forEach((f, t) => {
      const b = base(t);
      f.c = -1;
      f.home = true;
      f.x = b.x;
      f.z = b.z;
      f.rt = 0;
    });
  }
  function fpos(id) {
    if (id === 0) return dead ? null : { x: pos.x, z: pos.z };
    const s = latest.get(id);
    return s ? { x: s[1], z: s[2] } : null;
  }
  function feOut(o) {
    const m = Object.assign({ t: 'fe', f: 0, cp: A.cap.slice() }, o);
    LN().sendAll(m);
    applyFe(m);
  }
  function flagPick(ft, id) {
    const f = FL[ft];
    f.c = id;
    f.home = false;
    feOut({ ev: 'pick', ft, by: id, x: f.x, z: f.z });
  }
  function flagDrop(ft, x, z) {
    const f = FL[ft];
    f.c = -1;
    f.home = false;
    f.x = x;
    f.z = z;
    f.rt = 15;
    feOut({ ev: 'drop', ft, x, z });
  }
  function flagReturn(ft) {
    const f = FL[ft],
      b = base(ft);
    f.c = -1;
    f.home = true;
    f.x = b.x;
    f.z = b.z;
    feOut({ ev: 'ret', ft, x: b.x, z: b.z });
  }
  function flagCap(team, id) {
    const ft = 1 - team,
      f = FL[ft],
      b = base(ft);
    A.cap[team]++;
    f.c = -1;
    f.home = true;
    f.x = b.x;
    f.z = b.z;
    feOut({ ev: 'cap', ft, team, by: id, x: b.x, z: b.z });
  }
  function flagDropFor(id) {
    FL.forEach((f, ft) => {
      if (f.c === id) flagDrop(ft, f.x, f.z);
    });
  }
  function flagTick(dt) {
    for (const ft of [0, 1]) {
      const f = FL[ft];
      if (f.c >= 0) {
        const p = fpos(f.c);
        if (p) {
          f.x = p.x;
          f.z = p.z;
        } else flagDrop(ft, f.x, f.z);
      } else if (!f.home) {
        f.rt -= dt;
        if (f.rt <= 0) flagReturn(ft);
      }
    }
    for (const q of A.players) {
      const p = fpos(q.id);
      if (!p) continue;
      const own = FL[q.team],
        enemy = FL[1 - q.team];
      if (!own.home && own.c < 0 && near(p, own, 2.2)) flagReturn(q.team); // رجّع علمك الواقع
      if (enemy.c < 0 && near(p, enemy, 2.2)) flagPick(1 - q.team, q.id); // خد علم العدو
      if (enemy.c === q.id && own.home && near(p, base(q.team), 2.6)) flagCap(q.team, q.id); // استولى
    }
  }
  function carrier(id, x, z) {
    if (id === A.id) return 'me';
    const o = RP.get(id);
    if (o) return o;
    const p = pl(id);
    return p ? spawnProxy(p, x, z) : { nm: '؟', g: { add() {} } };
  }
  function setCap(cp) {
    if (!cp) return;
    A.cap = cp.slice();
    cA = A.cap[A.team];
    cB = A.cap[1 - A.team];
  }
  // (عند الكل) تطبيق حدث العلم
  function applyFe(m) {
    if (!A.on || !CT) return;
    const f = CF[rel(m.ft)];
    if (m.ev === 'pick') {
      if (f.c === null) ctfPick(f, carrier(m.by, m.x, m.z));
    } else if (m.ev === 'drop') {
      if (f.c !== null || f.atHome) ctfDrop(f, { x: m.x, z: m.z });
    } else if (m.ev === 'ret') {
      if (f.c !== null || !f.atHome) ctfReturn(f);
    } else if (m.ev === 'cap') ctfCap(rel(m.team), carrier(m.by, m.x, m.z));
    setCap(m.cp);
  }
  // (لاعب جديد) مزامنة حالة العلمين الحالية
  function applyFs(m) {
    if (!A.on || !CT) return;
    m.fl.forEach((s, ft) => {
      const f = CF[rel(ft)];
      if (s.c >= 0) {
        if (f.c === null) ctfPick(f, carrier(s.c, s.x, s.z));
      } else if (s.h) {
        if (f.c !== null || !f.atHome) ctfReturn(f, 1);
      } else if (f.c !== null || f.atHome) ctfDrop(f, { x: s.x, z: s.z });
    });
    setCap(m.cp);
  }

  // ---------- الإصابة ----------
  // بتتنادى من dmgE() لما اللاعب يصيب مجسّم لاعب حقيقي
  function hit(o, d, hs, wp) {
    o.fl = 0.12;
    o.hf = 1;
    o.parts.forEach((p) => p.material.emissive.setHex(0x992211));
    const m = { t: 'h', f: A.id, to: o.rp, d: Math.round(d * DMG_SCALE), w: wp || W[w].s };
    if (A.isHost) LN().sendTo(o.rp, m);
    else LN().sendHost(m);
  }
  function onHit(m) {
    if (!A.on || dead || st !== 'play') return;
    const o = RP.get(m.f);
    if (o) o.wp = m.w;
    A.lastId = m.f;
    A.lastW = m.w;
    hurt(m.d, o);
  }
  // بتتنادى من tdmUpdate() أول ما صحتي توصل صفر
  function died() {
    dP++;
    stat('أنت', 0).d = dP;
    const m = { t: 'k', v: A.id, b: A.lastId, w: A.lastW || 'رشاش' };
    if (A.isHost) scoreK(m);
    else tx(m);
  }
  // (المضيف فقط) تسجيل القتل وإبلاغ الكل
  function scoreK(m) {
    const v = pl(m.v);
    if (!v) return;
    const b = m.b >= 0 && m.b !== m.v ? pl(m.b) : null;
    if (CT) flagDropFor(m.v);
    A.sc[b ? b.team : 1 - v.team]++;
    latest.delete(m.v);
    const out = { t: 'kd', f: 0, v: m.v, b: b ? b.id : -1, w: m.w, sc: A.sc.slice(), mt };
    LN().sendAll(out);
    applyKd(out);
  }
  function setScore(sc) {
    A.sc = sc;
    kills = sc[A.team];
    sB = sc[1 - A.team];
  }
  function applyKd(m) {
    setScore(m.sc);
    if (typeof m.mt === 'number') mt = m.mt;
    const v = pl(m.v),
      b = m.b >= 0 ? pl(m.b) : null;
    const vr = v ? rel(v.team) : 0;
    const vn = m.v === A.id ? 'أنت' : v ? v.name : '؟';
    const bn = b ? (b.id === A.id ? 'أنت' : b.name) : 'العدو';
    if (m.v !== A.id) stat(vn, vr).d++;
    if (b && b.id !== A.id) stat(b.name, rel(b.team)).k++;
    if (b && b.id === A.id) {
      pk++;
      pXp += 10;
      xp('+10');
      window.MED && MED.kill(m.w);
      stat('أنت', 0).k = pk;
      res[w] = Math.min(res[w] + Math.ceil(W[w].mag / 2), W[w].mag * 8);
    }
    kill(bn, m.w || 'رشاش', vn, vr === 0 ? 1 : 0);
    if (m.v !== A.id) dropProxy(m.v, true);
  }
  // (المضيف فقط) نهاية الجولة
  function finish() {
    if (over) return;
    over = true;
    const m = { t: 'end', f: 0, sc: A.sc.slice(), cp: A.cap.slice() };
    LN().sendAll(m);
    applyEnd(m);
  }
  function applyEnd(m) {
    setScore(m.sc);
    setCap(m.cp);
    mt = 0;
    if (st === 'play' || st === 'pause') endRound();
  }
  // الجولة خلصت وعدّ الـ10 ثواني انتهى: المضيف بيبدأ جولة جديدة والباقي بيستنى رسالة «go»
  function rematch() {
    if (!A.isHost) return;
    const eor = $('eor');
    if (eor) eor.classList.add('hide');
    hostGo();
  }

  // ---------- أحداث (طلقات وانفجارات) ----------
  function sendEvent(e) {
    if (A.isHost) {
      e.f = 0;
      pend.push(e);
    } else tx(e);
  }
  const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  function onEvent(e) {
    inRx = true;
    try {
      if (e.t === 'tr') _tracer(V3(e.a), V3(e.b), e.c);
      else if (e.t === 'bm') _boom(V3(e.p), { splash: e.s, dmg: e.d, nm: e.n, nl: 1 });
    } finally {
      inRx = false;
    }
  }
  const _tracer = tracer,
    _boom = boom;
  tracer = function (a, b, c) {
    _tracer(a, b, c);
    if (A.on && !inRx) sendEvent({ t: 'tr', a: [r2(a.x), r2(a.y), r2(a.z)], b: [r2(b.x), r2(b.y), r2(b.z)], c });
  };
  boom = function (p, X) {
    if (A.on && !X.nl) sendEvent({ t: 'bm', p: [r2(p.x), r2(p.y), r2(p.z)], s: X.splash, d: X.dmg, n: X.nm });
    _boom(p, X);
  };

  // ---------- الحلقة (من tdmUpdate) ----------
  function tick(dt) {
    if (A.isHost && CT) flagTick(dt);
    sendT -= dt;
    const due = sendT <= 0;
    if (due) {
      sendT = TICK;
      if (!dead) {
        const mv = Math.hypot(pos.x - lx, pos.z - lz) > 0.05 ? 1 : 0;
        lx = pos.x;
        lz = pos.z;
        const s = [A.id, r2(pos.x), r2(pos.z), r2(yaw), mv, crh ? 1 : 0, r2(gy + jmpY)];
        if (A.isHost) latest.set(0, s);
        else LN().sendHost({ t: 's', f: A.id, s });
      }
      if (A.isHost) {
        // دفعة واحدة لكل لاعب: حالات الباقي + الأحداث + النتيجة والوقت
        const all = [...latest.values()];
        for (const p of A.players) {
          if (p.id === 0) continue;
          LN().sendTo(p.id, {
            t: 'S',
            f: 0,
            a: all.filter((s) => s[0] !== p.id),
            e: pend.filter((e) => e.f !== p.id),
            sc: A.sc,
            cp: A.cap,
            mt,
          });
        }
        pend.filter((e) => e.f !== 0).forEach(onEvent); // أحداث العملاء اللي لازم تظهر عند المضيف
        pend = [];
        if (
          !over &&
          ((CT ? A.cap[0] >= CW || A.cap[1] >= CW : A.sc[0] >= WIN_SCORE || A.sc[1] >= WIN_SCORE) || mt <= 0)
        )
          finish();
      }
    }
    for (const o of RP.values()) updProxy(o, dt);
  }

  // ---------- استقبال الرسائل ----------
  function onMsg(m, from) {
    if (from >= 0) m.f = from; // المضيف بيحدد المرسل بنفسه
    if (m.t === 'go') {
      if (!LN().isHost) startLocal(m);
      return;
    }
    if (!A.on) return;
    switch (m.t) {
      case 's':
        if (A.isHost && Array.isArray(m.s)) {
          const s = m.s;
          s[0] = m.f;
          latest.set(m.f, s);
          onState(s[0], s[1], s[2], s[3], s[4], s[5], s[6]);
        }
        break;
      case 'S':
        for (const s of m.a) onState(s[0], s[1], s[2], s[3], s[4], s[5], s[6]);
        for (const e of m.e || []) onEvent(e);
        if (m.sc) setScore(m.sc);
        if (CT && m.cp) setCap(m.cp);
        if (typeof m.mt === 'number' && Math.abs(mt - m.mt) > 1) mt = m.mt;
        break;
      case 'tr':
      case 'bm':
        if (A.isHost) pend.push(m);
        break;
      case 'h':
        if (m.to === A.id) onHit(m);
        else if (A.isHost) LN().sendTo(m.to, m);
        break;
      case 'k':
        if (A.isHost) {
          m.v = m.f;
          scoreK(m);
        }
        break;
      case 'kd':
        applyKd(m);
        break;
      case 'pj':
        addPlayer(m.p);
        break;
      case 'fe':
        applyFe(m);
        break;
      case 'fs':
        applyFs(m);
        break;
      case 'end':
        applyEnd(m);
        break;
      case 'left':
        dropProxy(m.v, false);
        {
          const i = A.players.findIndex((p) => p.id === m.v);
          if (i >= 0) {
            feed(A.players[i].name + ' غادر');
            A.players.splice(i, 1);
          }
        }
        break;
    }
  }
  // (من lan.js عند المضيف) لاعب فصل
  function onDrop(id) {
    if (!A.on) return;
    if (CT) flagDropFor(id);
    latest.delete(id);
    dropProxy(id, false);
    const i = A.players.findIndex((p) => p.id === id);
    if (i >= 0) {
      feed(A.players[i].name + ' غادر');
      A.players.splice(i, 1);
    }
    LN().sendAll({ t: 'left', f: 0, v: id });
    if (A.players.length < 2 && !LN().online) finish(); // في الأونلاين المباراة بتكمّل حتى لو لاعب واحد
  }
  // (المضيف فقط، أونلاين) لاعب دخل والمباراة شغالة: نبعتله «go» وبقية اللاعبين بيضيفوه
  function lateJoin(p) {
    if (!A.on || !A.isHost || pl(p.id)) return;
    const q = { id: p.id, name: p.name, team: p.team };
    LN().sendAll({ t: 'pj', f: 0, p: q }, p.id);
    addPlayer(q);
    LN().sendTo(p.id, {
      t: 'go',
      f: 0,
      map: selectedMap,
      mode: CT ? 'ctf' : 'tdm',
      players: LN().players.map((x) => ({ id: x.id, name: x.name, team: x.team })),
    });
    if (CT) LN().sendTo(p.id, { t: 'fs', f: 0, fl: FL.map((f) => ({ c: f.c, h: f.home, x: f.x, z: f.z })), cp: A.cap });
  }
  function addPlayer(q) {
    if (pl(q.id)) return;
    A.players.push({ id: q.id, name: q.name, team: q.team });
    if (q.id !== A.id) {
      stat(q.name, rel(q.team));
      feed(q.name + ' انضم');
    }
  }

  // ---------- الخروج ----------
  // fromNet: الخروج بسبب انقطاع الشبكة (lan.js بيتعامل مع الباقي)
  function quit(fromNet) {
    if (!A.on) return;
    A.on = false;
    for (const id of [...RP.keys()]) dropProxy(id, false);
    WIN = 100;
    eT = 0;
    ['eor', 'over', 'dth', 'sbd', 'pause'].forEach((i) => {
      const e = $(i);
      if (e) e.classList.add('hide');
    });
    st = 'menu';
    zoom = 0;
    fireHeld = 0;
    $('sc').style.display = 'none';
    gun.visible = true;
    $('main-menu').classList.remove('hidden');
    if (fromNet) {
      const lan = $('lan');
      if (lan) lan.classList.remove('hidden');
    } else if (LN()) LN().leave();
  }

  return {
    get on() {
      return A.on;
    },
    get team() {
      return A.team;
    },
    init,
    spawnMe,
    tick,
    hit,
    died,
    rematch,
    hostGo,
    lateJoin,
    onMsg,
    onDrop,
    quit,
  };
})();
