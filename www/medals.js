/* medals.js — الميداليات والكؤوس
   5 ندرات (من الأسهل للأصعب): عادية ← نادرة ← ذهبية ← أسطورية ← كؤوس.
   كل ميدالية ليها مهمة (عدّاد + هدف)، وبتتفتح تلقائيًا وإنت بتلعب، مع إشعار وصوت حسب الندرة، ومكافأة XP وذهب 🪙 بتتضاف لتقدمك.
   الأحداث بتيجي من game.js/net.js: MED.kill / shot / hit / die / round / waves / flag / start / tick.
   التخزين: localStorage (tu_medals_v1). الشاشة: زرار "🏅 الميداليات والكؤوس" في القائمة الرئيسية. */
(function () {
  'use strict';
  const KEY = 'tu_medals_v1';
  const RAR = {
    c: { n: 'عادية', col: '#b8c2cc', xp: 50, au: 10 },
    r: { n: 'نادرة', col: '#4aa8ff', xp: 150, au: 30 },
    g: { n: 'ذهبية', col: '#ffc83a', xp: 400, au: 80 },
    l: { n: 'أسطورية', col: '#c05cff', xp: 1000, au: 200 },
    t: { n: 'كؤوس', col: '#3ff0c0', xp: 3000, au: 600 },
  };
  const ORDER = ['c', 'r', 'g', 'l', 't'];

  // sum = عدّاد تراكمي على مدى كل اللعب · max = أفضل رقم وصلت له
  const MET = {
    kills: 'sum',
    hs: 'sum',
    knife: 'sum',
    nade: 'sum',
    flags: 'sum',
    wins: 'sum',
    games: 'sum',
    revenge: 'sum',
    streak: 'max',
    multi: 'max',
    hsRow: 'max',
    far: 'max',
    flawless: 'max',
    acc: 'max',
    wave: 'max',
    winRow: 'max',
    legUnl: 'max',
  };

  // [id, ندرة, أيقونة, الاسم, المهمة, العدّاد, الهدف]
  const LIST = [
    // ───────── عادية: بداية اللعب ─────────
    ['c1', 'c', '🎯', 'أول دم', 'اقتل أول عدو ليك', 'kills', 1],
    ['c9', 'c', '🔟', 'عشرة على عشرة', 'اقتل 10 أعداء (إجمالي)', 'kills', 10],
    ['c2', 'c', '🪖', 'مقاتل', 'اقتل 25 عدو (إجمالي)', 'kills', 25],
    ['c3', 'c', '💀', 'رأس مصيبة', 'اقتل عدو بهيدشوت', 'hs', 1],
    ['c4', 'c', '🔥', 'ثلاثية', 'اقتل 3 أعداء ورا بعض من غير ما تموت', 'streak', 3],
    ['c5', 'c', '🎮', 'داخل المعركة', 'العب 3 معارك', 'games', 3],
    ['c6', 'c', '🏁', 'أول انتصار', 'اكسب جولة (فرق أو علم)', 'wins', 1],
    ['c7', 'c', '🔪', 'فتّاح العلب', 'اقتل عدو بالسكين', 'knife', 1],
    ['c8', 'c', '💣', 'فرقعة', 'اقتل عدو بالقنبلة', 'nade', 1],
    ['c10', 'c', '🧠', 'تصويب راس', 'اقتل 5 أعداء بهيدشوت (إجمالي)', 'hs', 5],
    ['c11', 'c', '🔪', 'طعنة غدر', 'اقتل 5 أعداء بالسكين', 'knife', 5],
    ['c12', 'c', '🧨', 'رامي مبتدئ', 'اقتل 5 أعداء بالقنبلة', 'nade', 5],
    // ───────── نادرة: لاعب مستمر ─────────
    ['r1', 'r', '⭐', 'جندي محترف', 'اقتل 150 عدو (إجمالي)', 'kills', 150],
    ['r2', 'r', '🎯', 'صائد الرؤوس', 'اقتل 25 عدو بهيدشوت', 'hs', 25],
    ['r3', 'r', '🖐', 'خماسية', 'اقتل 5 أعداء ورا بعض من غير ما تموت', 'streak', 5],
    ['r4', 'r', '⚡', 'ثلاثية سريعة', 'اقتل 3 أعداء في 6 ثواني', 'multi', 3],
    ['r5', 'r', '🔭', 'قنّاص', 'اقتل عدو من مسافة 60 متر أو أكتر', 'far', 60],
    ['r6', 'r', '🚩', 'حامل العلم', 'استولي على العلم 3 مرات (وضع العلم)', 'flags', 3],
    ['r7', 'r', '🏆', 'ثبات', 'اكسب 5 جولات', 'wins', 5],
    ['r8', 'r', '🛡', 'جولة نضيفة', 'اقتل 10 أعداء في جولة واحدة من غير ما تموت', 'flawless', 10],
    ['r9', 'r', '🎖', 'مقاتل دائم', 'العب 25 معركة', 'games', 25],
    ['r10', 'r', '🗡', 'سكينة سريعة', 'اقتل 15 عدو بالسكين', 'knife', 15],
    ['r11', 'r', '💣', 'قنّاص القنابل', 'اقتل 15 عدو بالقنبلة', 'nade', 15],
    ['r12', 'r', '🚩', 'لص الأعلام', 'استولي على العلم 8 مرات (وضع العلم)', 'flags', 8],
    // ───────── ذهبية: لاعب شاطر ─────────
    ['g1', 'g', '👑', 'جيش لوحده', 'اقتل 500 عدو (إجمالي)', 'kills', 500],
    ['g2', 'g', '🎯', 'سيّد الرؤوس', 'اقتل 100 عدو بهيدشوت', 'hs', 100],
    ['g3', 'g', '🔟', 'عشرية', 'اقتل 10 أعداء ورا بعض من غير ما تموت', 'streak', 10],
    ['g4', 'g', '💥', 'رباعية خاطفة', 'اقتل 4 أعداء في 6 ثواني', 'multi', 4],
    ['g5', 'g', '🦅', 'نظرة النسر', 'اقتل عدو من مسافة 100 متر أو أكتر', 'far', 100],
    ['g6', 'g', '⚔️', 'المنتقم', 'انتقم 10 مرات ممن قتلك (اقتله أول ما ترجع)', 'revenge', 10],
    ['g7', 'g', '📐', 'دقة قاتلة', 'دقة تصويب 60% في جولة (40 طلقة على الأقل)', 'acc', 60],
    ['g8', 'g', '🌊', 'قاهر الموجات', 'وصّل للموجة 10 في وضع الموجات', 'wave', 10],
    ['g9', 'g', '💀', 'ألف قتلة', 'اقتل 1000 عدو (إجمالي)', 'kills', 1000],
    ['g10', 'g', '🚩', 'سيد الأعلام', 'استولي على العلم 25 مرة (وضع العلم)', 'flags', 25],
    ['g11', 'g', '🔪', 'سفاح السكين', 'اقتل 30 عدو بالسكين', 'knife', 30],
    ['g12', 'g', '🏅', 'فائز دايم', 'اكسب 25 جولة', 'wins', 25],
    // ───────── أسطورية: من الأفضل ─────────
    ['l1', 'l', '👻', 'الشبح', 'اقتل 20 عدو في جولة واحدة من غير ما تموت', 'flawless', 20],
    ['l2', 'l', '🌋', 'جحيم', 'اقتل 15 عدو ورا بعض من غير ما تموت', 'streak', 15],
    ['l3', 'l', '🌩', 'صاعقة', 'اقتل 5 أعداء في 6 ثواني', 'multi', 5],
    ['l4', 'l', '🗡', 'ملك السكين', 'اقتل 50 عدو بالسكين', 'knife', 50],
    ['l5', 'l', '☠️', 'صياد الظلال', 'اقتل 5 أعداء بهيدشوت ورا بعض', 'hsRow', 5],
    ['l6', 'l', '🌪', 'بطل الموجات', 'وصّل للموجة 15 في وضع الموجات', 'wave', 15],
    ['l7', 'l', '💥', 'خبير المتفجرات', 'اقتل 50 عدو بالقنبلة', 'nade', 50],
    ['l8', 'l', '🏛', 'أسطورة حيّة', 'اقتل 2000 عدو (إجمالي)', 'kills', 2000],
    ['l9', 'l', '☠️', 'قناص لا يرحم', 'اقتل 500 عدو بهيدشوت', 'hs', 500],
    ['l10', 'l', '🏁', 'ملك الانتصارات', 'اكسب 100 جولة', 'wins', 100],
    ['l11', 'l', '🚩', 'سارق الأعلام', 'استولي على العلم 100 مرة (وضع العلم)', 'flags', 100],
    ['l12', 'l', '🎮', 'محارب لا يهدأ', 'العب 300 معركة', 'games', 300],
    // ───────── كؤوس: الأصعب على الإطلاق ─────────
    ['t1', 't', '🏆', 'كأس النمر', 'اقتل 25 عدو ورا بعض من غير ما تموت', 'streak', 25],
    ['t2', 't', '🏆', 'كأس الهيمنة', 'اكسب 7 جولات ورا بعض من غير ما تخسر أو تتعادل', 'winRow', 7],
    ['t3', 't', '🏆', 'كأس الكمال', 'اقتل 40 عدو في جولة واحدة من غير ما تموت', 'flawless', 40],
    ['t4', 't', '🏆', 'كأس الأسطورة', 'افتح كل الميداليات الأسطورية (12 من 12)', 'legUnl', 12],
    ['t5', 't', '🏆', 'كأس السيد المطلق', 'اقتل 5000 عدو (إجمالي)', 'kills', 5000],
    ['t6', 't', '🏆', 'كأس الجنرال', 'اقتل 10000 عدو (إجمالي)', 'kills', 10000],
    ['t7', 't', '🏆', 'كأس عين الصقر', 'اقتل 1000 عدو بهيدشوت', 'hs', 1000],
  ];
  const M = LIST.map((a) => ({ id: a[0], r: a[1], ic: a[2], n: a[3], d: a[4], k: a[5], g: a[6] }));
  const BYID = {};
  M.forEach((m) => (BYID[m.id] = m));

  /* ---------- الحالة والتخزين ---------- */
  const C = {};
  for (const k in MET) C[k] = 0;
  const U = {}; // id → وقت الفتح
  let winCur = 0; // سلسلة الانتصارات الحالية
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (o.c) for (const k in MET) if (typeof o.c[k] == 'number' && isFinite(o.c[k]) && o.c[k] >= 0) C[k] = o.c[k];
    if (o.u) for (const id in BYID) if (typeof o.u[id] == 'number') U[id] = o.u[id];
    if (typeof o.wr == 'number' && o.wr >= 0) winCur = o.wr;
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ c: C, u: U, wr: winCur }));
    } catch (e) {}
  };

  // حالة الجولة والحياة الحالية (مش بتتحفظ)
  let clk = 0,
    kt = [],
    life = { n: 0, hsRow: 0 },
    nemesis = null,
    match = { kills: 0, deaths: 0, shots: 0, hits: 0 },
    rem = null;
  const queue = [];

  const up = (k, v) => {
    if (MET[k] == 'sum') C[k] += v;
    else if (v > C[k]) C[k] = v;
  };

  /* ---------- الفتح ---------- */
  function check() {
    let again = true;
    while (again) {
      again = false;
      for (const m of M) {
        if (U[m.id] || C[m.k] < m.g) continue;
        U[m.id] = Date.now();
        again = true;
        try {
          if (typeof Prog != 'undefined' && Prog.addXp) Prog.addXp(RAR[m.r].xp);
          if (typeof Shop != 'undefined' && Shop.add) Shop.add(RAR[m.r].au); // مكافأة ذهب
          if (m.r == 't' && typeof Shop != 'undefined' && Shop.addKey) Shop.addKey(1); // كل كأس = مفتاح 🗝 يفتح أي سلاح
        } catch (e) {}
        queue.push(m);
        if (m.r == 'l') C.legUnl = M.filter((x) => x.r == 'l' && U[x.id]).length;
      }
    }
    save();
    pump();
  }

  /* ---------- الأحداث ---------- */
  const GUNS = { 'رشاش': 1, 'قناصة': 1, 'مسدس': 1, 'ريفولفر': 1, 'شوزن': 1, 'خفيف': 1, 'صاروخ': 1, 'رشاش ثقيل': 1 };
  // wp اسم السلاح · hs هيدشوت؟ · dist المسافة بالمتر · nm اسم المقتول
  function kill(wp, hs, dist, nm) {
    if (hs === undefined && rem && clk - rem.t < 2.5) {
      hs = rem.hs;
      if (dist === undefined) dist = rem.d;
    }
    rem = null;
    up('kills', 1);
    match.kills++;
    if (match.deaths === 0) up('flawless', match.kills);
    {
      life.n++;
      up('streak', life.n);
      kt.push(clk);
      while (kt.length && clk - kt[0] > 6) kt.shift();
      up('multi', kt.length);
      if (hs) {
        up('hs', 1);
        life.hsRow++;
        up('hsRow', life.hsRow);
      } else life.hsRow = 0;
      if (wp === 'سكين') up('knife', 1);
      else if (wp === 'قنبلة') up('nade', 1);
      if (GUNS[wp] && dist > 0) up('far', Math.floor(dist));
    }
    if (nemesis && nm && nm === nemesis) {
      up('revenge', 1);
      nemesis = null;
    }
    check();
  }
  const shot = () => {
    match.shots++;
  };
  const hit = () => {
    match.hits++;
  };
  // ضرب لاعب حقيقي (أونلاين): نحتفظ بالهيدشوت والمسافة لحد ما رسالة القتل توصل
  function rhit(o, hs) {
    try {
      rem = { hs: !!hs, d: Math.hypot(pos.x - o.g.position.x, pos.z - o.g.position.z), t: clk };
    } catch (e) {}
  }
  function die(nm) {
    life.n = 0;
    life.hsRow = 0;
    kt.length = 0;
    match.deaths++;
    nemesis = nm || null;
  }
  function endMatch() {
    if (match.shots >= 40) up('acc', Math.round((match.hits / match.shots) * 100));
  }
  function round(A, B) {
    // نهاية جولة فرق/علم
    up('games', 1);
    endMatch();
    if (A > B) {
      up('wins', 1);
      winCur++;
      up('winRow', winCur);
    } else winCur = 0;
    check();
  }
  function waves(wave) {
    up('games', 1);
    up('wave', wave);
    endMatch();
    check();
  } // نهاية وضع الموجات
  function flag() {
    up('flags', 1);
    check();
  }
  function start() {
    match = { kills: 0, deaths: 0, shots: 0, hits: 0 };
    life = { n: 0, hsRow: 0 };
    kt.length = 0;
    nemesis = null;
    rem = null;
  }
  function tick(dt) {
    clk += dt;
  }

  /* ---------- الإشعار ---------- */
  let toast = null,
    busy = false;
  function pump() {
    if (busy || !queue.length || typeof document == 'undefined' || !document.body) return;
    const m = queue.shift(),
      R = RAR[m.r];
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'medt';
      document.body.appendChild(toast);
    }
    toast.className = 'r-' + m.r;
    toast.innerHTML =
      '<i>' +
      m.ic +
      '</i><div><small>' +
      (m.r == 't' ? 'كأس جديد!' : 'ميدالية ' + R.n) +
      '</small><b>' +
      m.n +
      '</b><em>+' +
      R.xp +
      ' XP · +' +
      R.au +
      ' 🪙' +
      (m.r == 't' ? ' · +1 🗝' : '') +
      '</em></div>';
    void toast.offsetWidth;
    toast.classList.add('show');
    busy = true;
    window.SFX && SFX.medal && SFX.medal(m.r);
    setTimeout(
      () => {
        toast.classList.remove('show');
        setTimeout(() => {
          busy = false;
          pump();
        }, 500);
      },
      m.r == 't' ? 4200 : 3000,
    );
  }

  /* ---------- الشاشة ---------- */
  let tab = 'all';
  const prog = (m) => Math.min(1, C[m.k] / m.g);
  function renderScreen() {
    const sec = document.getElementById('med');
    if (!sec) return;
    const cnt = (r) => M.filter((m) => m.r == r && U[m.id]).length,
      tot = (r) => M.filter((m) => m.r == r).length;
    sec.querySelector('#med-sum').textContent =
      '🏅 ' +
      M.filter((m) => m.r != 't' && U[m.id]).length +
      '/' +
      M.filter((m) => m.r != 't').length +
      '  ·  🏆 ' +
      cnt('t') +
      '/' +
      tot('t');
    sec.querySelector('#med-tabs').innerHTML = ['all']
      .concat(ORDER)
      .map(
        (r) =>
          '<button type="button" class="lan-btn' +
          (tab == r ? ' on' : '') +
          '" data-t="' +
          r +
          '"' +
          (r != 'all' ? ' style="border-color:' + RAR[r].col + '"' : '') +
          '>' +
          (r == 'all' ? 'الكل' : RAR[r].n + ' ' + cnt(r) + '/' + tot(r)) +
          '</button>',
      )
      .join('');
    const fmt = (m) =>
      m.k == 'acc'
        ? Math.min(C.acc, 100) + '% / ' + m.g + '%'
        : m.k == 'far'
          ? Math.min(C.far, 9999) + ' م / ' + m.g + ' م'
          : Math.min(C[m.k], m.g) + ' / ' + m.g;
    sec.querySelector('#med-list').innerHTML = M.filter((m) => tab == 'all' || m.r == tab)
      .map(
        (m) =>
          '<div class="medc r-' +
          m.r +
          (U[m.id] ? ' ok' : '') +
          '"><i>' +
          m.ic +
          '</i><div><b>' +
          m.n +
          '</b><small>' +
          m.d +
          '</small>' +
          '<div class="medp"><u style="width:' +
          Math.round(prog(m) * 100) +
          '%"></u></div><span>' +
          (U[m.id] ? '✓ مفتوحة · +' + RAR[m.r].xp + ' XP · +' + RAR[m.r].au + ' 🪙' + (m.r == 't' ? ' · +1 🗝' : '') : fmt(m) + ' · ' + RAR[m.r].n + ' · 🪙' + RAR[m.r].au + (m.r == 't' ? ' · 🗝' : '')) +
          '</span></div></div>',
      )
      .join('');
    sec.querySelectorAll('#med-tabs [data-t]').forEach(
      (b) =>
        (b.onclick = () => {
          tab = b.dataset.t;
          renderScreen();
        }),
    );
  }
  function build() {
    if (typeof document == 'undefined' || document.getElementById('med')) return;
    const s = document.createElement('section');
    s.id = 'med';
    s.className = 'tu-menu lan hidden';
    s.dir = 'rtl';
    s.innerHTML =
      '<div class="tu-bg-grid"></div><header class="lan-head"><button type="button" id="med-back" class="lan-btn lan-ghost">رجوع</button><h2>الميداليات والكؤوس</h2><span class="lan-wifi" id="med-sum"></span></header>' +
      '<div id="med-tabs" class="lan-row"></div><div id="med-list"></div>';
    document.body.appendChild(s);
    const open = document.createElement('button');
    open.type = 'button';
    open.id = 'med-open';
    open.className = 'tu-lan-btn';
    open.textContent = '🏅 الميداليات والكؤوس';
    const ref = document.getElementById('cfg-open');
    if (ref && ref.parentNode) ref.parentNode.insertBefore(open, ref);
    else document.body.appendChild(open);
    open.onclick = () => {
      renderScreen();
      s.classList.remove('hidden');
    };
    s.querySelector('#med-back').onclick = () => s.classList.add('hidden');
  }
  build();
  try {
    if (typeof Shop != 'undefined' && Shop.grandfatherKeys) Shop.grandfatherKeys(M.filter((x) => x.r == 't' && U[x.id]).length); // كؤوس قديمة = مفاتيح (مرة)
  } catch (e) {}

  window.MED = {
    kill,
    shot,
    hit,
    rhit,
    die,
    round,
    waves,
    flag,
    start,
    tick,
    list: M,
    rar: RAR,
    _c: C,
    _u: U,
    _q: queue,
    render: renderScreen,
  };
})();
