// اللعب الجماعي (واي فاي وأونلاين). الواي فاي: لاعبين حقيقيين بس والمضيف هو اللاعب. الأونلاين: السيرفر هو المضيف، وكل فريق TEAM_SIZE والمكان الفاضي بيتملي ببوتات.
// بيتحمّل بعد game.js وlan.js. lan.js هو الناقل (TCP) والردهة، وهنا منطق المباراة نفسه.
//
// التصميم:
//  - كل لاعب بيحرّك نفسه محليًا وبيبعت حالته (مكان/اتجاه/حركة) للمضيف (أو السيرفر) ~12 مرة في الثانية.
//  - المضيف (أو السيرفر) بيجمّع حالات الكل في رسالة واحدة لكل لاعب (علشان ما نضغطش جسر الأندرويد).
//  - الإصابة: المهاجم هو اللي بيحدد إنه صاب، وبيبعت الضرر للمصاب مباشرة. المصاب هو المرجع لصحته.
//  - لما المصاب يموت بيبلّغ المضيف/السيرفر، وهو المرجع للنتيجة والوقت ونهاية الجولة.
//  - بوتات الأونلاين: بتتحرك عند مشغّل البوتات (نفس عقل bots.js) وبتتبعت حالتها زي أي لاعب (ids من BOT_BASE).
//    السيرفر بيشيل بوت لما لاعب حقيقي يدخل (bl) وبيرجّع بوت لما حد يخرج (pj). البوتات بتشتغل بس طول ما فيه لاعب حقيقي واحد على الأقل في المباراة.
//    ضرر البوتات: لو الهدف لاعب حقيقي بنبعتله رسالة «h» بـid البوت (botHit)، ولو اللاعب ضرب بوت بتوصل للمشغّل وهو اللي بيطبّقها (botDmg).
//  - الأونلاين بيتشغّل على السيرفر (server/worker.js الكلاس Match): كل اللاعبين عملاء (isHost=false) والسيرفر هو المرجع للنتيجة والوقت والعلم وتجميع الحالات وقايمة اللاعبين والبوتات.
//    البوتات لسه بتتحرك عند «مشغّل البوتات» (A.run = أول لاعب حقيقي، بيتنقل لغيره لو خرج): بيبعت حالتها للسيرفر برسالة «bs»، وبيطبّق الضرر اللي السيرفر بيحوّله له.
//    الواي فاي المحلي (من غير بوتات) لسه المضيف فيه هو اللاعب (A.isHost) وهو المرجع، زي ما كان.
//  - بنفس الأسلوب: اللاعبين التانيين بيظهروا كأعداء (E) أو زملاء (AL) في اللعبة، فكل نظام الرادار والعلامات بيشتغل عليهم.
const NT = (function () {
  'use strict';
  const DMG_SCALE = 18; // ضرر الأسلحة مظبوط على البوتات (صحتهم 5) — اللاعب صحته 100
  const TICK = 1 / 30; // معدل إرسال الحالة (لازم يطابق TICK_MS في السيرفر)
  const WIN_SCORE = 30; // أول فريق يوصل لعدد القتلات ده يفوز
  const MATCH_TIME = 600; // ثواني
  const TEAM_SIZE = 6; // أقصى عدد في الفريق الواحد (لاعبين + بوتات) — 6 ضد 6 زي حد الغرفة (12)
  const BOT_BASE = 100; // أرقام البوتات بتبدأ من هنا (اللاعبين الحقيقيين أرقامهم أقل)
  const BOT_DMG = 5.2 / 0.72; // نفس ضرر البوت على اللاعب الحقيقي اللي في hurt() (5.2) بدل ضرره على زميل بوت (0.72)
  const BOT_RESPAWN = [4, 7]; // ثواني لحد ما البوت يرجع بعد ما يموت

  const A = { on: false, id: -1, team: 0, isHost: false, run: false, players: [], sc: [0, 0], cap: [0, 0], lastId: -1, lastW: '' };
  const FL = [0, 1].map(() => ({ c: -1, home: true, x: 0, z: 0, rt: 0 })); // (المضيف) حالة العلمين: علم الفريق 0 وعلم الفريق 1
  const RP = new Map(); // id -> مجسّم اللاعب الآخر
  const BE = new Map(); // (المشغّل) id -> مجسّم البوت الحقيقي الحي (البوتات بتتحرك عند المشغّل بس)
  let botQ = []; // (المشغّل) بوتات ميتة مستنية ترجع: {id, t}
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
  const isBot = (id) => id >= BOT_BASE;
  const humans = () => A.players.filter((p) => !p.bot);
  const botHost = () => A.run; // مشغّل البوتات (أونلاين). الواي فاي من غير بوتات

  // ---------- البوتات (عند مشغّل البوتات بس؛ السيرفر هو اللي بيحدد مين البوتات) ----------
  function spawnBotEnt(p) {
    const r = rel(p.team),
      sp = botSP(r, (p.id - BOT_BASE) % TEAM_SIZE);
    let o;
    if (r === 0) {
      mkAl(sp[0], sp[1]);
      o = AL[AL.length - 1];
    } else {
      mk(sp[0], sp[1], p.name);
      o = E[E.length - 1];
    }
    o.nm = p.name;
    o.bid = p.id;
    BE.set(p.id, o);
    return o;
  }
  function detachBot(o) {
    for (const L of [E, AL]) {
      const i = L.indexOf(o);
      if (i >= 0) L.splice(i, 1);
    }
    BE.delete(o.bid);
  }
  // (المشغّل) ضرر على بوت حقيقي من fromId (لاعب أو بوت). بيموّته ويسجّل القتلة ويرجّعه بعد شوية
  function botDmg(o, d, fromId, hs, wp) {
    if (!A.on || !botHost() || o.bid == null || o.dying) return;
    o.hp -= d;
    o.fl = 0.1;
    o.hf = 1;
    o.parts.forEach((q) => q.material.emissive.setHex(0x992211));
    if (o.hp > 0) return;
    o.dying = 1;
    detachBot(o);
    o.dt = 0;
    DD.push(o);
    spark(o.g.position.clone().setY(1.3), 0xb02020, 10, 4);
    botQ.push({ id: o.bid, t: BOT_RESPAWN[0] + Math.random() * (BOT_RESPAWN[1] - BOT_RESPAWN[0]) });
    LN().sendHost({ t: 'k', v: o.bid, b: fromId, w: wp || 'رشاش' }); // السيرفر هو اللي بيسجّل القتلة
  }
  // (المشغّل) بوت بيضرب لاعب حقيقي (مجسّمه عندي proxy): الضرر بيتبعت للاعب نفسه باسم البوت (عن طريق السيرفر)
  function botHit(o, d, by) {
    o.fl = 0.12;
    o.hf = 1;
    o.parts.forEach((q) => q.material.emissive.setHex(0x992211));
    LN().sendHost({ t: 'h', f: by.bid, to: o.rp, d: Math.round(d * BOT_DMG), w: by.wp || 'رشاش' });
  }
  function botTick(dt) {
    for (let i = botQ.length - 1; i >= 0; i--) {
      botQ[i].t -= dt;
      if (botQ[i].t > 0) continue;
      const p = pl(botQ[i].id);
      botQ.splice(i, 1);
      if (p && p.bot && humans().length) spawnBotEnt(p);
    }
  }

  // رسالة من لاعب للكل: المضيف بيبعت مباشرة، والعميل للمضيف (والمضيف بيوزّعها)
  function tx(o) {
    o.f = A.id;
    if (A.isHost) LN().sendAll(o);
    else LN().sendHost(o);
  }


  // ---------- الشات (واي فاي + أونلاين) ----------
  // {t:'chat',x} عميل -> المضيف/السيرفر · {t:'cm',n,tm,x} المضيف/السيرفر -> الكل (n الاسم، tm الفريق، x النص)
  let chatEl = null;
  function chatUI() {
    if (chatEl || typeof document == 'undefined' || !document.body) return chatEl;
    const w = document.createElement('div');
    w.id = 'cht';
    w.className = 'hide';
    w.innerHTML =
      '<button type="button" id="cht-b" aria-label="شات">💬</button><div id="cht-l"></div>' +
      '<div id="cht-i" class="hide"><input id="cht-t" maxlength="80" autocomplete="off" placeholder="اكتب رسالة…" enterkeyhint="send">' +
      '<button type="button" id="cht-s">➤</button><button type="button" id="cht-x">✕</button></div>';
    document.body.appendChild(w);
    const inp = w.querySelector('#cht-t'),
      bar = w.querySelector('#cht-i');
    const open = () => {
      bar.classList.remove('hide');
      try {
        document.exitPointerLock && document.exitPointerLock();
      } catch (e) {}
      inp.focus();
    };
    const close = () => {
      bar.classList.add('hide');
      inp.blur();
    };
    const send = () => {
      chatSend(inp.value);
      inp.value = '';
      close();
    };
    w.querySelector('#cht-b').onclick = () => (bar.classList.contains('hide') ? open() : close());
    w.querySelector('#cht-s').onclick = send;
    w.querySelector('#cht-x').onclick = close;
    // الكتابة ما تحرّكش اللاعب (WASD/مسافة/Enter بتوصل لـwindow وبتشغّل اللعبة)
    ['keydown', 'keyup', 'keypress'].forEach((n) =>
      inp.addEventListener(n, (e) => {
        e.stopPropagation();
        if (n == 'keydown') {
          if (e.key == 'Enter') send();
          else if (e.key == 'Escape') close();
        }
      }),
    );
    // زرار T على الكمبيوتر يفتح الشات
    addEventListener('keydown', (e) => {
      if (A.on && !e.repeat && (e.key == 't' || e.key == 'T') && bar.classList.contains('hide') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        open();
      }
    });
    chatEl = w;
    return w;
  }
  function chatShow(on) {
    const w = chatUI();
    if (!w) return;
    w.classList.toggle('hide', !on);
    if (!on) {
      w.querySelector('#cht-l').innerHTML = '';
      w.querySelector('#cht-i').classList.add('hide');
    }
  }
  function chatLine(n, tm, x) {
    const w = chatUI();
    if (!w || !A.on) return;
    const L = w.querySelector('#cht-l'),
      d = document.createElement('div'),
      b = document.createElement('b'),
      t = document.createElement('span');
    b.className = rel(tm) === 0 ? 'bl' : 'r';
    b.textContent = String(n).slice(0, 14) + ': ';
    t.textContent = String(x).slice(0, 80);
    d.appendChild(b);
    d.appendChild(t);
    L.appendChild(d);
    setTimeout(() => d.remove(), 9000);
    while (L.children.length > 5) L.firstChild.remove();
  }
  function chatSend(x) {
    x = String(x || '').trim().slice(0, 80);
    if (!x || !A.on) return;
    if (A.isHost) {
      const me = pl(A.id);
      const n = me ? me.name : 'أنا';
      chatLine(n, A.team, x);
      LN().sendAll({ t: 'cm', f: A.id, n, tm: A.team, x });
    } else LN().sendHost({ t: 'chat', f: A.id, x });
  }

  // ---------- بدء المباراة ----------
  function startLocal(cfg) {
    A.on = true;
    chatShow(true);
    A.isHost = LN().isHost;
    A.run = !!cfg.br; // مشغّل البوتات (أونلاين)
    A.id = LN().myId;
    A.players = cfg.players.map((p) => (p.bot ? { id: p.id, name: p.name, team: p.team, bot: 1 } : { id: p.id, name: p.name, team: p.team }));
    BE.clear();
    botQ = [];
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
    if (botHost()) {
      botSpNew();
      A.players.filter((p) => p.bot).forEach(spawnBotEnt); // البوتات بتتحرك عندي أنا (المضيف/المشغّل) وبتتبعت للباقي
    }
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
    if (!p || id === A.id || BE.has(id)) return; // البوتات اللي بشغّلها أنا مش محتاجة مجسّم تاني
    const o = RP.get(id) || spawnProxy(p, x, z);
    o.tx = x;
    o.tz = z;
    o.ty = y;
    o.mvF = mv;
    o.cr = c;
    o.ry = h || 0;
  }
  function updProxy(o, dt) {
    const k = Math.min(1, dt * 20), // تتبّع أسرع للاعبين التانيين (كان 10 = تأخير ~100ms)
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
    const be = BE.get(id);
    if (be) return { x: be.g.position.x, z: be.g.position.z };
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
    const o = BE.get(id) || RP.get(id);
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
  function hit(o, d, hs, wp, by) {
    if (by && by.bid != null) return botHit(o, d, by); // البوت هو اللي ضرب مش أنا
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
    const bk = lastBy && lastBy.bid != null; // قتلني بوت (المضيف بس: البوتات الحقيقية عندي)
    const m = { t: 'k', v: A.id, b: bk ? lastBy.bid : A.lastId, w: (bk && lastBy.wp) || A.lastW || 'رشاش' };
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
      xp('+10' + (typeof gold == 'function' ? gold('kill') : ''));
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
    vehNetTick(dt);
    vehSend(dt);
    if (A.isHost && CT) flagTick(dt);
    if (botHost()) botTick(dt);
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
      if (botHost()) {
        const bs = [];
        for (const [id, o] of BE) {
          const g = o.g.position,
            mvb = Math.hypot(g.x - (o.lx === undefined ? g.x : o.lx), g.z - (o.lz === undefined ? g.z : o.lz)) > 0.05 ? 1 : 0;
          o.lx = g.x;
          o.lz = g.z;
          const bst = [id, r2(g.x), r2(g.z), r2(o.g.rotation.y - Math.PI), mvb, 0, 0]; // نفس معادلة updProxy: rotation = yaw + π
          bs.push(bst);
        }
        if (bs.length) LN().sendHost({ t: 'bs', a: bs }); // أونلاين: حالة البوتات للسيرفر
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
    if (m.t === 'vo' || m.t === 'vp' || m.t === 'vt' || m.t === 'vd' || m.t === 'vsn') return onVeh(m);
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
        else if (A.isHost) LN().sendTo(m.to, m); // واي فاي: المضيف بيوصّل الإصابة
        else if (A.run && isBot(m.to)) {
          const o = BE.get(m.to);
          if (o) botDmg(o, m.d / DMG_SCALE, m.f, false, m.w); // لاعب ضرب بوت: المشغّل بيطبّق (السيرفر وصّلها)
        }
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
      case 'pj': {
        const had = pl(m.p.id);
        addPlayer(m.p);
        if (A.run && m.p.bot && !had) spawnBotEnt(pl(m.p.id)); // بوت جديد (حد خرج): المشغّل بيشغّله
        break;
      }
      case 'br': // السيرفر بيخلّيني مشغّل البوتات (المشغّل القديم خرج)
        if (!A.isHost && !A.run) {
          A.run = true;
          botSpNew();
          for (const p of A.players)
            if (p.bot && !BE.has(p.id)) {
              dropProxy(p.id, false);
              spawnBotEnt(p);
            }
        }
        break;
      case 'bl': {
        // بوت اتشال (لاعب حقيقي دخل مكانه)
        const bo = BE.get(m.v);
        if (bo) {
          detachBot(bo);
          S.remove(bo.g);
        }
        botQ = botQ.filter((x) => x.id !== m.v);
        dropProxy(m.v, false);
        const i = A.players.findIndex((p) => p.id === m.v);
        if (i >= 0) {
          delete ST[A.players[i].name];
          A.players.splice(i, 1);
        }
        break;
      }
      case 'fe':
        applyFe(m);
        break;
      case 'fs':
        applyFs(m);
        break;
      case 'chat': {
        // (واي فاي) العميل بيبعت للمضيف والمضيف بيوزّعها على الكل
        if (!A.isHost) break;
        const p = pl(m.f),
          x = String(m.x || '').trim().slice(0, 80);
        if (!p || !x) break;
        chatLine(p.name, p.team, x);
        LN().sendAll({ t: 'cm', f: 0, n: p.name, tm: p.team, x });
        break;
      }
      case 'cm':
        chatLine(m.n, m.tm, m.x);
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
  // (من lan.js عند مضيف الواي فاي) لاعب فصل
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
    if (A.players.length < 2) finish(); // واي فاي: لاعب واحد بس فاضل = الجولة خلصت
  }
  function addPlayer(q) {
    if (pl(q.id)) return;
    A.players.push(q.bot ? { id: q.id, name: q.name, team: q.team, bot: 1 } : { id: q.id, name: q.name, team: q.team });
    if (q.id !== A.id) {
      stat(q.name, rel(q.team));
      feed(q.name + ' انضم');
    }
  }

  // ---------- العربيات (أونلاين) ----------
  // السيرفر هو المرجع للمقاعد والصحة. أنا لما أركب بطلب مقعد {vs} ومبركبش غير لما السيرفر يرد {vo} باسمي.
  // السواق بيبعت مكان العربية {vp}، واللي على الرشاش بيبعت اتجاه الماسورة {vt}، وأي ضرر بيتبعت {vd}.
  const vi = (v) => VEH.indexOf(v);
  let vSnap = null; // لقطة العربيات اللي جت قبل ما العربيات تتحط في الخريطة
  const vseat = (s) => (s ? 'gn' : 'dr');
  function vehOk(v) {
    return !!v && !v.dead;
  }
  function vehSeat(i, s) {
    if (i >= 0) LN().sendHost({ t: 'vs', i, s });
  }
  function vehLeave(v, s) {
    const i = vi(v);
    if (i >= 0) LN().sendHost({ t: 'vl', i, s });
  }
  function vehSync(v) {
    const i = vi(v);
    if (i >= 0) LN().sendHost({ t: 'vd', i, hp: r2(v.hp), dead: v.dead ? 1 : 0 });
  }
  function vehSeatSet(v, s, id) {
    const k = vseat(s);
    if (id === 0) {
      if (v[k] === 'me') return; // أنا نازل بنفسي
      v[k] = 0;
      v[k + 'Id'] = 0;
    } else {
      v[k] = id === A.id ? 'me' : 'net';
      v[k + 'Id'] = id;
    }
    vOcc(v);
    vObs(v);
  }
  function onVeh(m) {
    if (m.t === 'vsn') {
      vSnap = m.v || null;
      return;
    }
    const v = VEH[m.i];
    if (!v) return;
    if (m.t === 'vo') {
      if (m.id === A.id) {
        if (!vm && !dead) mountDo(v, m.s ? 'gun' : 'drive');
        if (!(vm && vm.v === v)) LN().sendHost({ t: 'vl', i: m.i, s: m.s ? 1 : 0 }); // ما قدرتش أركب: ارجع المقعد للسيرفر
        else v[vseat(m.s) + 'Id'] = A.id;
      } else {
        if (m.id === 0 && !m.s && v.dr === 'net' && v.tx !== undefined) {
          v.x = v.tx;
          v.z = v.tz;
          v.th = v.tth;
          v.g.position.set(v.x, 0, v.z);
          v.g.rotation.y = v.th;
        }
        vehSeatSet(v, m.s, m.id);
      }
    } else if (m.t === 'vp') {
      if (v.dr !== 'net') return;
      v.tx = m.x;
      v.tz = m.z;
      v.tth = m.th;
      v.sp = m.sp;
    } else if (m.t === 'vt') {
      v.tur.rotation.y = m.y;
      v.tur.rotation.x = m.p;
    } else if (m.t === 'vd') {
      v.hp = Math.min(v.hp, m.hp);
      if (m.dead && !v.dead) {
        vkRx = 1; // الموت جاي من الشبكة: ما نبعتوش تاني
        try {
          vehKill(v);
        } finally {
          vkRx = 0;
        }
      }
    }
  }
  function vehApplySnap() {
    const sn = vSnap;
    vSnap = null;
    sn.forEach((q, i) => {
      const v = VEH[i];
      if (!q || !v) return;
      v.hp = q.hp;
      if (q.x !== null && q.x !== undefined) {
        v.x = v.tx = q.x;
        v.z = v.tz = q.z;
        v.th = v.tth = q.th;
        v.g.position.set(v.x, 0, v.z);
        v.g.rotation.y = v.th;
      }
      if (q.dead) {
        vkRx = 1;
        try {
          vehKill(v);
        } finally {
          vkRx = 0;
        }
      }
      if (q.dr) vehSeatSet(v, 0, q.dr);
      if (q.gn) vehSeatSet(v, 1, q.gn);
    });
  }
  // كل فريم: عربيات اللاعبين التانيين بتتحرك ناعم ناحية آخر مكان وصل، وجسم اللاعب الراكب بيتخبّى
  function vehNetTick(dt) {
    if (vSnap && VEH.length) vehApplySnap();
    const k = Math.min(1, dt * 18);
    const seated = new Set();
    for (const v of VEH) {
      if (v.drId) seated.add(v.drId);
      if (v.gnId) seated.add(v.gnId);
      if (v.dr !== 'net' || v.tx === undefined || v.dead) continue;
      v.x += (v.tx - v.x) * k;
      v.z += (v.tz - v.z) * k;
      let d = v.tth - v.th;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      v.th += d * k;
      v.g.position.set(v.x, 0, v.z);
      v.g.rotation.y = v.th;
      v.wh.forEach((w) => (w.rotation.x -= ((v.sp || 0) * dt) / 0.52));
    }
    for (const [id, o] of RP) {
      const hide = seated.has(id);
      if (hide) {
        o.g.visible = false;
        o.vh = 1;
      } else if (o.vh) {
        o.g.visible = true;
        o.vh = 0;
      }
    }
  }
  let vsT = 0;
  function vehSend(dt) {
    if (!vm || dead) return;
    vsT -= dt;
    if (vsT > 0) return;
    vsT = TICK;
    const i = vi(vm.v);
    if (i < 0) return;
    if (vm.mode === 'drive') LN().sendHost({ t: 'vp', i, x: r2(vm.v.x), z: r2(vm.v.z), th: r2(vm.v.th), sp: r2(vm.v.sp) });
    else LN().sendHost({ t: 'vt', i, y: r2(vm.v.tur.rotation.y), p: r2(vm.v.tur.rotation.x) });
  }

  // ---------- الخروج ----------
  // fromNet: الخروج بسبب انقطاع الشبكة (lan.js بيتعامل مع الباقي)
  function quit(fromNet) {
    if (!A.on) return;
    A.on = false;
    chatShow(false);
    A.run = false;
    for (const id of [...RP.keys()]) dropProxy(id, false);
    BE.clear();
    botQ = [];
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
    botDmg,
    get id() {
      return A.id;
    },
    get players() {
      return A.players;
    },
    onMsg,
    onDrop,
    quit,
    chatSend,
    vehOk,
    vehSeat,
    vehLeave,
    vehSync,
  };
})();

// لازم NT يبقى على window: const في سكريبت عادي مش بيتحط على window، وlan.js بيشيك window.NT (من غيرها رسالة «go» بتتجاهل والزرار يعلق على «جاري الدخول…»)
window.NT = NT;
