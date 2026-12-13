/* ==========================================================================
   وحدة النمر — عقل البوتات (BOT) + سكنات البوتات
   --------------------------------------------------------------------------
   بيتحمّل بعد game.js. game.js بينده على:
     BOT.begin()                  مرة في كل فريم قبل البوتات
     BOT.step(bot, dt, opts)      لكل بوت في كل فريم، وبيرجّع true لو البوت بيتحرك
        opts = { team: 0|1, T, E, d, G, waves }
          team 0 = زملاء اللاعب (أزرق)  ·  team 1 = الأعداء (أحمر)
          G = هدف وضع العلم {x,z,s} (s = المسافة اللي يقف عندها)
   وأي بوت بيتحرك بنفس قواعد اللاعب: بيخبط في الحيطان، بيتغطى، بيعمّر،
   وبيتصرف بشخصية مختلفة (مندفع · تكتيكي · ملتف · حارس).

   الأخطاء بتتصلح من هنا بس — مفيش حاجة في game.js محتاجة تتغير.
   ========================================================================== */
window.BOT = (function () {
  'use strict';
  const sin = Math.sin,
    cos = Math.cos,
    hyp = Math.hypot;
  const rr = (a, b) => a + Math.random() * (b - a);
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wr = (a) => Math.atan2(sin(a), cos(a));
  const DF = () => (typeof CFG !== 'undefined' && CFG.df) || { hp: 1, dmg: 1, cd: 1, acc: 1, spd: 1 };

  /* ------------------------------------------------------- مستويات اللعب */
  // مش مجرد أرقام: كل مستوى له "أسلوب" (بيشوف قد إيه، بيعرف مكانك ولا لأ، بيتحرك ويقفز ويتغطى قد إيه).
  // r0..r1: زمن رد الفعل (ث) · aimT: زمن ما التصويب يثبت · acc: دقة · sight/fov: مدى ومجال الرؤية · hear: مدى السمع
  // turn: سرعة اللفّ · rate/pause: بطء الطلقات وطول الوقفة بين الرشقات · str: حركة جانبية · cov: ميل للتغطية
  // intel: بيعرف مكان الأعداء من غير ما يشوفهم؟ (noise: عدم دقة المكان · intelT: كل كام ثانية بيتحدّث)
  // call: احتمال إنه يبلّغ زمايله · idle: احتمال الوقفات والتلفّت · crouch/hop: انحناء وقفز أثناء القتال
  const LV = {
    easy: {
      r0: 0.7,
      r1: 1.1,
      aimT: 1.7,
      acc: 0.55,
      sight: 0.7,
      fov: 1.0,
      hear: 25,
      turn: 4,
      rate: 1.35,
      pause: 1.6,
      str: 0.5,
      cov: 0.3,
      gr: 0.2,
      intel: 0,
      noise: 22,
      intelT: 6,
      call: 0.3,
      idle: 0.4,
      crouch: 0,
      hop: 0,
      spd: 0.88,
      flinch: 0.7,
      spread: 1.5,
    },
    normal: {
      r0: 0.35,
      r1: 0.6,
      aimT: 0.9,
      acc: 1,
      sight: 1,
      fov: 1.25,
      hear: 45,
      turn: 7,
      rate: 1.05,
      pause: 1,
      str: 1,
      cov: 1,
      gr: 1,
      intel: 1,
      noise: 16,
      intelT: 4,
      call: 0.7,
      idle: 0.15,
      crouch: 0.15,
      hop: 0.04,
      spd: 1,
      flinch: 0.35,
      spread: 1,
    },
    hard: {
      r0: 0.15,
      r1: 0.3,
      aimT: 0.5,
      acc: 1.3,
      sight: 1.15,
      fov: 1.5,
      hear: 60,
      turn: 11,
      rate: 0.95,
      pause: 0.7,
      str: 1.2,
      cov: 1.3,
      gr: 1.5,
      intel: 1,
      noise: 6,
      intelT: 1.5,
      call: 1,
      idle: 0.05,
      crouch: 0.4,
      hop: 0.3,
      spd: 1.05,
      flinch: 0.2,
      spread: 0.7,
    },
  };
  const lv = () => LV[typeof CFG !== 'undefined' && CFG.diff] || LV.normal;

  /* ---------------------------------------------------------------- أسلحة */
  // dmg: مضاعف الضرر · rate: ثواني بين الطلقات · b0..b1: طول الرشقة · rng: المدى المفضّل (متر)
  const WP = {
    'AK-47': { dmg: 1.2, rate: 0.115, b0: 3, b1: 5, acc: 0.92, rng: 26, mag: 30, rl: 2.2 },
    'M4A1': { dmg: 1, rate: 0.09, b0: 4, b1: 6, acc: 1.05, rng: 28, mag: 30, rl: 2.0 },
    'Vector SMG': { dmg: 0.72, rate: 0.06, b0: 5, b1: 9, acc: 0.8, rng: 13, mag: 33, rl: 1.7 },
    'MP5': { dmg: 0.85, rate: 0.075, b0: 4, b1: 7, acc: 0.9, rng: 17, mag: 30, rl: 1.8 },
    // fo = معامل مدى الإصابة (أكبر = دقته بتقع أبطأ مع المسافة)
    DMR: { dmg: 1.6, rate: 0.34, b0: 2, b1: 3, acc: 1.05, rng: 40, mag: 15, rl: 2.4, fo: 1.5 },
    Sniper: { dmg: 2.6, rate: 1.5, b0: 1, b1: 1, acc: 1.12, rng: 60, mag: 5, rl: 3.2, fo: 2.4 },
    Shotgun: { dmg: 2.4, rate: 0.85, b0: 1, b1: 2, acc: 0.78, rng: 9, mag: 6, rl: 3, fo: 0.35 },
    LMG: { dmg: 0.92, rate: 0.082, b0: 8, b1: 14, acc: 0.72, rng: 30, mag: 75, rl: 4.8, fo: 1.1 },
  };
  // توزيع الأسلحة حسب الشخصية (وزن) + حد أقصى لكل سلاح في الفريق الواحد عشان الفريق يطلع متنوع ومتوازن
  const WMIX = {
    rusher: { Shotgun: 3, 'Vector SMG': 3, MP5: 2, 'AK-47': 2 },
    tactical: { M4A1: 3, DMR: 2, MP5: 1, LMG: 1, 'AK-47': 1 },
    flanker: { 'Vector SMG': 2, MP5: 2, 'AK-47': 2, Shotgun: 2, M4A1: 1 },
    anchor: { Sniper: 3, LMG: 3, DMR: 2, M4A1: 1 },
  };
  const WCAP = { Sniper: 1, Shotgun: 2, LMG: 2, DMR: 2 };
  function pickWeapon(P, team) {
    const mix = WMIX[P.k] || WMIX.tactical,
      mates = (team ? E : AL) || [],
      cnt = {};
    for (const m of mates) if (m && m._b && m.wp) cnt[m.wp] = (cnt[m.wp] || 0) + 1;
    let tot = 0;
    const ws = [];
    for (const k in mix) {
      if (WCAP[k] && (cnt[k] || 0) >= WCAP[k]) continue;
      const w = (mix[k] * BR.wMul(k, team)) / (1 + 1.5 * (cnt[k] || 0));
      ws.push([k, w]);
      tot += w;
    }
    if (!ws.length) return 'M4A1';
    let r = Math.random() * tot;
    for (const [k, w] of ws) if ((r -= w) <= 0) return k;
    return ws[ws.length - 1][0];
  }

  /* ------------------------------------------------------------- شخصيات */
  // ag: جرأة · acc: دقة · rt: بطء رد الفعل · str: كثرة الحركة الجانبية · spd: سرعة
  // cov: حب التغطية · fl: ميل للالتفاف · gr: ميل للقنابل · fp: بيلزق في اللاعب (للزملاء)
  const PERS = [
    { k: 'rusher', ag: 1.0, acc: 0.88, rt: 0.8, str: 1.3, spd: 1.08, cov: 0.15, fl: 0.1, gr: 0.5, fp: 0 },
    { k: 'tactical', ag: 0.55, acc: 1.05, rt: 1, str: 1.0, spd: 1.0, cov: 0.8, fl: 0.25, gr: 1, fp: 0.2 },
    { k: 'flanker', ag: 0.8, acc: 0.95, rt: 0.95, str: 1.1, spd: 1.05, cov: 0.4, fl: 0.85, gr: 0.7, fp: 0 },
    { k: 'anchor', ag: 0.35, acc: 1.12, rt: 1.1, str: 0.7, spd: 0.92, cov: 0.9, fl: 0, gr: 0.6, fp: 0.8 },
  ];

  /* --------------------------------------------------------------- سكنات */
  // بتتطبق على البوتات بس. اللاعبين الحقيقيين (واي فاي) بيفضلوا بالشكل الأساسي.
  // camo: 3 ألوان تمويه · helm/vest/pack/gun/boot: لون القطعة · gog: لون النضارة
  // ring: حلقة على الخوذة · stripe: شريط على الصدر · scarf: كوفية · mask: قناع
  const SKINS = {
    0: [
      // زملاؤك (ألوان باردة)
      {
        n: 'Arctic',
        camo: ['#dfe6ea', '#aab6bf', '#8e9ba6'],
        helm: 0x516f8c,
        vest: 0xcfdcea,
        pack: 0xaab8c6,
        gun: 0xc2ccd6,
        boot: 0x2b3238,
        gog: 0x39c6ff,
        ring: 0x39c6ff,
        scarf: 0xeaf2f8,
      },
      {
        n: 'Cobalt',
        camo: ['#2f5d8f', '#1f3d63', '#5b86b3'],
        helm: 0x1d3a5c,
        vest: 0x7a9cc4,
        pack: 0x4a6d96,
        gun: 0x6e86a3,
        boot: 0x141a22,
        gog: 0xffc83d,
        stripe: 0xffc83d,
      },
      {
        n: 'Urban',
        camo: ['#6b7075', '#42464a', '#8d9296'],
        helm: 0x33383d,
        vest: 0x9aa2a8,
        pack: 0x70767c,
        gun: 0x8a9096,
        boot: 0x1a1c1e,
        gog: 0xff8a2a,
        mask: 0x1c1f22,
      },
      {
        n: 'Navy',
        camo: ['#1d2f4a', '#101b2e', '#3a557d'],
        helm: 0x14233a,
        vest: 0x56709a,
        pack: 0x2c4262,
        gun: 0x4d6384,
        boot: 0x0e131b,
        gog: 0x7dffd8,
        ring: 0x7dffd8,
        stripe: 0x7dffd8,
      },
      {
        n: 'Jade',
        camo: ['#2e6e6e', '#1b4545', '#58a0a0'],
        helm: 0x1e4f4f,
        vest: 0x7fbcbc,
        pack: 0x4c8e8e,
        gun: 0x6fa6a6,
        boot: 0x112222,
        gog: 0xff5fa8,
        scarf: 0xff5fa8,
      },
    ],
    1: [
      // الأعداء (ألوان دافية/غامقة)
      {
        n: 'Desert',
        camo: ['#b79a63', '#8a7040', '#d3bd8a'],
        helm: 0x8a6d3b,
        vest: 0xcdb27a,
        pack: 0xa88a52,
        gun: 0xb89c66,
        boot: 0x3a2d1b,
        gog: 0xffa21f,
        scarf: 0xd9c9a0,
      },
      {
        n: 'Crimson',
        camo: ['#6b1f1f', '#3a1010', '#9a3a32'],
        helm: 0x2a1010,
        vest: 0xb86a62,
        pack: 0x7a3028,
        gun: 0x8a4a44,
        boot: 0x180a0a,
        gog: 0xff3b3b,
        mask: 0x120808,
        stripe: 0xff3b3b,
      },
      {
        n: 'NightOps',
        camo: ['#16181c', '#0b0c0e', '#2a2e35'],
        helm: 0x0e0f12,
        vest: 0x5a606a,
        pack: 0x2a2e35,
        gun: 0x3a3e46,
        boot: 0x08090a,
        gog: 0x39ff6a,
        mask: 0x08090a,
        ring: 0x39ff6a,
      },
      {
        n: 'Woodland',
        camo: ['#3f5a2e', '#26381b', '#6d8a4a'],
        helm: 0x2d3b22,
        vest: 0x8aa06e,
        pack: 0x55703c,
        gun: 0x6a7f55,
        boot: 0x1c150d,
        gog: 0xe8ff6a,
        scarf: 0x6b4f2a,
      },
      {
        n: 'GoldElite',
        camo: ['#25221a', '#14120e', '#7a6428'],
        helm: 0xc9a227,
        vest: 0xd9bb55,
        pack: 0x7a6428,
        gun: 0xe6c350,
        boot: 0x0e0c08,
        gog: 0xffd36a,
        ring: 0xffd36a,
        stripe: 0xffd36a,
      },
      {
        n: 'Magma',
        camo: ['#3a2a25', '#1f1512', '#c2491d'],
        helm: 0x2a1a14,
        vest: 0xc77a58,
        pack: 0x7a3a22,
        gun: 0x9a5a40,
        boot: 0x120b08,
        gog: 0xff7a1f,
        mask: 0x1a0f0b,
        stripe: 0xff7a1f,
      },
      {
        n: 'Toxic',
        camo: ['#2d3a1f', '#161d0f', '#8bd12b'],
        helm: 0x1b2412,
        vest: 0x9ac24a,
        pack: 0x55701f,
        gun: 0x6a8a30,
        boot: 0x0c1008,
        gog: 0xb6ff2a,
        ring: 0xb6ff2a,
        scarf: 0x8bd12b,
      },
    ],
  };
  const skCnt = [0, 0],
    texC = {},
    tagC = {};

  function skinTex(t, i, s) {
    const k = t + '.' + i;
    if (texC[k]) return texC[k];
    return (texC[k] = typeof camo === 'function' ? camo(s.camo[0], s.camo[1], s.camo[2]) : null);
  }
  function tagTex(name, team) {
    const k = team + name;
    if (tagC[k]) return tagC[k];
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const x = c.getContext('2d');
    x.font = '800 30px Tajawal, Arial, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 6;
    x.strokeStyle = 'rgba(0,0,0,.85)';
    x.strokeText(name, 128, 34);
    x.fillStyle = team ? '#ff6a5a' : '#6cc0ff';
    x.fillText(name, 128, 34);
    return (tagC[k] = new THREE.CanvasTexture(c));
  }

  // قطعة ديكور: خامة Lambert (عشان وميض الإصابة والاختفاء عند الموت يشتغلوا عليها) وبدون raycast
  function extra(parent, e, geo, color, x, y, z, dbl) {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshLambertMaterial({ color, side: dbl ? THREE.DoubleSide : THREE.FrontSide }),
    );
    m.position.set(x, y, z);
    m.raycast = () => {};
    m.userData.en = e;
    parent.add(m);
    e.parts.push(m);
    return m;
  }

  function applySkin(e, team) {
    try {
      const L = SKINS[team],
        used = new Set();
      for (const x of team ? E : AL) if (x !== e && x._sk != null) used.add(x._sk);
      let idx = -1;
      const st0 = skCnt[team]++ % L.length;
      for (let k = 0; k < L.length; k++) {
        const i = (st0 + k) % L.length;
        if (!used.has(i)) {
          idx = i;
          break;
        }
      }
      if (idx < 0) idx = st0;
      const s = L[idx],
        P = e.parts;
      e._sk = idx;
      const tx = skinTex(team, idx, s);
      // التمويه: الجذع والرجلين والدراعين والأكتاف والأوراك
      [0, 2, 3, 4, 5, 23, 24, 25, 26].forEach((i) => {
        const m = P[i] && P[i].material;
        if (!m) return;
        if (tx) m.map = tx;
        else m.color.setHex(parseInt(s.camo[0].slice(1), 16));
        if (tx) m.color.setHex(0xffffff);
        m.needsUpdate = true;
      });
      P[7].material.color.setHex(s.helm); // الخوذة
      P[9].material.color.setHex(s.vest); // الصدرية
      P[10].material.color.setHex(s.pack); // الشنطة
      P[8].material.color.setHex(s.gun); // جسم السلاح
      P[11].material.color.setHex(s.gog); // النضارة
      [19, 20].forEach((i) => P[i] && P[i].material.color.setHex(s.boot));
      // إضافات
      const g = e.g;
      if (s.ring)
        extra(
          P[7],
          e,
          (() => {
            const q = new THREE.CylinderGeometry(0.222, 0.222, 0.035, 22, 1, true);
            q.scale(1, 1, 1.12);
            return q;
          })(),
          s.ring,
          0,
          0.03,
          0,
          true,
        );
      if (s.stripe) extra(g, e, new THREE.BoxGeometry(0.7, 0.05, 0.44), s.stripe, 0, 1.44, 0);
      if (s.scarf) extra(g, e, new THREE.CylinderGeometry(0.135, 0.17, 0.13, 14), s.scarf, 0, 1.66, 0.02);
      if (s.mask) extra(P[6], e, new THREE.BoxGeometry(0.25, 0.11, 0.13), s.mask, 0, -0.065, 0.105);
      // اسم البوت فوق راسه (مش جزء من parts عشان Sprite ملوش emissive)
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tagTex(e.nm, team), transparent: true, depthWrite: false, fog: false }),
      );
      sp.scale.set(1.7, 0.42, 1);
      sp.position.set(0, 2.45, 0);
      g.add(sp);
      e._tag = sp;
    } catch (err) {
      /* السكن ديكور: لو فشل اللعبة تكمل */
    }
  }

  /* ------------------------------------------------------------ فريم عام */
  const PL = {
    pl: 1,
    get x() {
      return pos.x;
    },
    get z() {
      return pos.z;
    },
  };
  let FE = [],
    FA = [],
    FP = [],
    budget = 0;
  const plOk = () => !dead && hpOf() > 0;
  const hpOf = () => (typeof hp === 'number' ? hp : 100);
  const camY = () => (typeof C !== 'undefined' ? C.position.y : 1.6);

  function begin() {
    BR.tick();
    budget = 8;
    FE = [];
    FA = [];
    for (const x of E) if (!x.veh && x.hp > 0) FE.push(x);
    for (const x of AL) if (!x.veh && x.hp > 0) FA.push(x);
    FP = plOk() ? FA.concat([PL]) : FA;
  }
  const pt = (c) =>
    c.pl ? { x: pos.x, z: pos.z, y: camY() - 0.3 } : { x: c.g.position.x, z: c.g.position.z, y: c.g.position.y + 1.25 };
  const alive = (c) => (c.pl ? plOk() : c.hp > 0 && !c.veh);


  /* ====================================================================== ذاكرة التعلّم (BR)
     البوتات بتتعلم من بعض ومن اللاعب (قواعد تكيّفية بسيطة مش ذكاء اصطناعي):
     • من اللاعب: خريطة حرارة لأماكن وجوده (الأعداء بيتجهوا لأكتر أماكنه) + أسلوب قتاله (قريب/بعيد) فيغيّروا مسافة قتالهم وأسلحتهم.
     • من بعض: مناطق الخطر (اللي فيها زمايلهم بيموتوا) فيتجنبوها ويتغطوا فيها، وأداء كل سلاح (قتلات/موتات) فالأنجح بيتوزع أكتر،
       ولما زميل يموت الباقيين بيعرفوا مكان اللي قتله.
     كل ده بيتحفظ في الجهاز (localStorage) فبيتحسنوا من مباراة للتانية، ومتخزّن لكل خريطة لوحدها. */
  const BR = (function () {
    const KEY = 'tu_botmem_v1',
      CS = 8;
    let M = { w: {}, st: { c: 0, m: 0, l: 0 }, maps: {} },
      dirty = 0,
      tSave = 0,
      tHeat = 0,
      tLK = 0,
      LK = {},
      cur = null,
      curK = '';
    try {
      const j = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (j && j.maps && j.w && j.st) M = j;
    } catch (e) {}
    const ck = (x, z) => Math.floor(x / CS) + ',' + Math.floor(z / CS);
    const cc = (k) => {
      const p = k.split(',');
      return { x: (+p[0] + 0.5) * CS, z: (+p[1] + 0.5) * CS };
    };
    function map() {
      const k = (typeof MP !== 'undefined' && (MP.n || MP.k)) || 'm';
      if (k !== curK || !cur) {
        curK = k;
        cur = M.maps[k] || (M.maps[k] = { h: {}, dz: [{}, {}] });
      }
      return cur;
    }
    function prune(o, n) {
      const ks = Object.keys(o);
      if (ks.length <= n) return;
      ks.sort((a, b) => o[b] - o[a]);
      for (const k of ks.slice(n)) delete o[k];
    }
    function save() {
      try {
        for (const k in M.maps) {
          const m = M.maps[k];
          for (const o of [m.h, m.dz[0], m.dz[1]]) {
            for (const c in o) {
              o[c] *= 0.9;
              if (o[c] < 0.3) delete o[c];
            }
            prune(o, 90);
          }
        }
        const t = M.st;
        if (t.c + t.m + t.l > 120) {
          t.c *= 0.5;
          t.m *= 0.5;
          t.l *= 0.5;
        }
        for (const k in M.w) {
          const a = M.w[k];
          if (a[0] + a[1] > 80) {
            a[0] *= 0.5;
            a[1] *= 0.5;
          }
        }
        localStorage.setItem(KEY, JSON.stringify(M));
        dirty = 0;
      } catch (e) {}
    }
    try {
      addEventListener('pagehide', () => dirty && save());
      document.addEventListener('visibilitychange', () => document.hidden && dirty && save());
    } catch (e) {}

    // كل فريم: مواقع الكل (لحظة الموت بنعرف مكان الضحية والقاتل) + حرارة مكان اللاعب كل ثانية
    function tick() {
      const now = performance.now();
      if (now - tLK > 200) {
        tLK = now;
        LK = {};
        try {
          for (const x of E) if (x && x.g && !x.veh) LK[x.nm] = { x: x.g.position.x, z: x.g.position.z, wp: x.wp, team: 1, e: x };
          for (const x of AL) if (x && x.g && !x.veh) LK[x.nm] = { x: x.g.position.x, z: x.g.position.z, wp: x.wp, team: 0, e: x };
          if (plOk()) LK['أنت'] = { x: pos.x, z: pos.z, team: 0, pl: 1 };
        } catch (e) {}
      }
      if (now - tHeat > 1000) {
        tHeat = now;
        if (plOk() && typeof st !== 'undefined' && st == 'play') {
          const h = map().h,
            k = ck(pos.x, pos.z);
          h[k] = (h[k] || 0) + 1;
          dirty = 1;
        }
      }
      if (dirty && now - tSave > 20000) {
        tSave = now;
        save();
      }
    }
    // حدث قتل: (اسم القاتل، السلاح، اسم الضحية، t: 0 = الضحية من أعداء اللاعب · 1 = من فريق اللاعب)
    function onKill(k, wp, v, t) {
      try {
        const V = LK[v],
          K = LK[k],
          vt = t ? 0 : 1,
          vp = V || (v === 'أنت' && plOk() ? { x: pos.x, z: pos.z } : null);
        if (vp) {
          const dz = map().dz[vt],
            c = ck(vp.x, vp.z);
          dz[c] = (dz[c] || 0) + 1;
        }
        // أداء الأسلحة (بس بين البوتات)
        if (K && K.e && K.wp && WP[K.wp]) (M.w[K.wp] || (M.w[K.wp] = [0, 0]))[0]++;
        if (V && V.e && V.wp && WP[V.wp]) (M.w[V.wp] || (M.w[V.wp] = [0, 0]))[1]++;
        // أسلوب اللاعب: بيقتل من قد إيه
        if (k === 'أنت' && V && V.e && plOk()) {
          const d = hyp(pos.x - V.x, pos.z - V.z);
          M.st[d < 15 ? 'c' : d > 35 ? 'l' : 'm']++;
        }
        // زملاء الضحية بيعرفوا مكان القاتل
        if (K && V && V.e) {
          const mt = vt ? FE : FA;
          for (const m of mt) {
            const mb = m._b;
            if (!mb || m === V.e || mb.vis || hyp(m.g.position.x - V.x, m.g.position.z - V.z) > 40) continue;
            mb.lx = K.x + rr(-3, 3);
            mb.lz = K.z + rr(-3, 3);
            mb.hasL = true;
            mb.seeT = Math.min(mb.seeT, 2);
            mb.al = Math.max(mb.al, 4);
          }
        }
        dirty = 1;
      } catch (e) {}
    }
    const sN = () => M.st.c + M.st.m + M.st.l;
    return {
      tick,
      onKill,
      save,
      // معامل مسافة القتال: الأعداء بيتأقلموا مع أسلوب اللاعب
      rm(team) {
        if (!team || sN() < 6) return 1;
        const n = sN(),
          c = M.st.c / n,
          l = M.st.l / n;
        return c > 0.55 ? 1.2 : l > 0.45 ? 0.8 : 1;
      },
      // وزن سلاح: أداء السلاح + أسلوب اللاعب (لفريق الأعداء)
      wMul(k, team) {
        const a = M.w[k];
        let m = a ? Math.max(0.6, Math.min(1.8, (a[0] + 2) / (a[1] + 2))) : 1;
        if (team && sN() >= 6) {
          const n = sN(),
            c = M.st.c / n,
            l = M.st.l / n,
            far = WP[k].rng >= 30;
          if (c > 0.55) m *= far ? 1.3 : k === 'Shotgun' ? 0.7 : 1;
          else if (l > 0.45) m *= far ? (k === 'Sniper' ? 0.8 : 1) : 1.25;
        }
        return m;
      },
      danger(team, x, z) {
        const dz = map().dz[team],
          cx = Math.floor(x / CS),
          cz = Math.floor(z / CS);
        let v = 0;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) v += (dz[cx + i + ',' + (cz + j)] || 0) * (i || j ? 0.5 : 1);
        return v;
      },
      // نقطة من أكتر أماكن اللاعب زيارةً (أو null لو لسه ماتعلمش كفاية)
      hot() {
        const h = map().h,
          ks = Object.keys(h);
        let tot = 0;
        for (const k of ks) tot += h[k];
        if (tot < 40) return null;
        let r = Math.random() * tot;
        for (const k of ks) if ((r -= h[k]) <= 0) {
          const c = cc(k);
          return { x: c.x + rr(-3, 3), z: c.z + rr(-3, 3) };
        }
        return null;
      },
      // أقل نقطة خطر من بين مرشحين
      safest(team, arr) {
        let b = arr[0],
          bv = 1e9;
        for (const p of arr) {
          const v = BR.danger(team, p.x, p.z);
          if (v < bv) {
            bv = v;
            b = p;
          }
        }
        return b;
      },
      info: () => JSON.parse(JSON.stringify(M)),
      reset() {
        M = { w: {}, st: { c: 0, m: 0, l: 0 }, maps: {} };
        cur = null;
        dirty = 1;
        save();
      },
    };
  })();

  /* ------------------------------------------------------------ تصادم */
  function blocked(x, z, r) {
    const l = SGC && SGC.get(Math.floor(x / GS) * 4096 + Math.floor(z / GS));
    if (l)
      for (let i = 0; i < l.length; i++) {
        const o = l[i];
        if (Math.abs(x - o.x) < o.hx + r && Math.abs(z - o.z) < o.hz + r) return true;
      }
    for (let i = NS; i < OB.length; i++) {
      const o = OB[i];
      if (Math.abs(x - o.x) < o.hx + r && Math.abs(z - o.z) < o.hz + r) return true;
    }
    return false;
  }

  // أقرب غطا: نقطة ورا عائق بحيث العائق يبقى بينك وبين العدو
  function findCover(g, fx, fz) {
    let best = null,
      bs = 1e9;
    for (let i = 0; i < OB.length; i++) {
      const o = OB[i];
      if (o.h !== undefined || o.t || o.hx > 14 || o.hz > 14) continue;
      const dd = hyp(o.x - g.x, o.z - g.z);
      if (dd > 24) continue;
      let ax = o.x - fx,
        az = o.z - fz;
      const al = hyp(ax, az) || 1;
      ax /= al;
      az /= al;
      const t =
        Math.min(Math.abs(ax) < 1e-3 ? 1e9 : o.hx / Math.abs(ax), Math.abs(az) < 1e-3 ? 1e9 : o.hz / Math.abs(az)) +
        1.1;
      const sx = o.x + ax * t,
        sz = o.z + az * t;
      if (blocked(sx, sz, 0.55)) continue;
      const cost = hyp(sx - g.x, sz - g.z) + (hyp(sx - fx, sz - fz) < 7 ? 30 : 0);
      if (cost < bs) {
        bs = cost;
        best = { x: sx, z: sz };
      }
    }
    return best;
  }

  /* ------------------------------------------------------------ تهيئة بوت */
  function ini(e, team) {
    if (e._b) return e._b;
    const P = PERS[(Math.random() * PERS.length) | 0];
    e.wp = pickWeapon(P, team);
    const wp = WP[e.wp] || WP['M4A1'],
      g = e.g.position;
    const b = (e._b = {
      team,
      P,
      wp,
      mh: e.hp,
      lh: e.hp,
      am: wp.mag,
      rl: 0,
      hd: e.g.rotation.y || rr(0, 6.28),
      idleH: rr(0, 6.28),
      idleT: rr(1, 3),
      sd: Math.random() < 0.5 ? -1 : 1,
      sdT: rr(0.4, 1.2),
      fT: 0,
      burst: 0,
      bp: rr(0.2, 0.6),
      aim: 0,
      react: 0,
      pk: 0,
      vis: false,
      seeT: 99,
      tg: null,
      near: null,
      lx: 0,
      lz: 0,
      hasL: false,
      ltmr: rr(0, 0.25),
      al: 0,
      flinch: 0,
      px: g.x,
      pz: g.z,
      ckT: 0.5,
      stk: 0,
      want: 0,
      dtr: 0,
      dd: Math.random() < 0.5 ? -1 : 1,
      sk: rr(0.85, 1.15),
      inT: 0,
      intel: null,
      idT: rr(3, 8),
      pauseT: 0,
      jy: 0,
      hv: 0,
      hopC: rr(1, 3),
      cr: false,
      cdec: 0,
      cv: null,
      cvT: 0,
      needCv: false,
      cvCd: rr(0, 3),
      gT: rr(8, 22),
      off: { x: 0, z: 0 },
      offT: 0,
      wp2: null,
      wpT: 0,
      glT: rr(1, 3),
      glA: 0,
      sp: 0,
    });
    applySkin(e, team);
    return b;
  }

  /* --------------------------------------------------------- إدراك الأعداء */
  function sense(e, b, dt, team) {
    const g = e.g.position,
      L = lv();
    // الصحة نزلت = اتضرب: يلتفت ويتنبه ويتوتر
    if (e.hp < b.lh - 1e-6) {
      b.flinch = L.flinch;
      b.al = Math.max(b.al, 6);
      b.ltmr = 0;
      b.lh = e.hp;
      if (b.hasL === false && !b.vis) {
        const n = nearest(team ? FP : FE, g);
        if (n.c) {
          const p = pt(n.c);
          b.lx = p.x;
          b.lz = p.z;
          b.hasL = true;
          b.seeT = 2;
        }
      }
      if (e.hp < b.mh * 0.45 && Math.random() < b.P.cov * L.cov + 0.1) b.needCv = true; // يطلب غطا
    } else b.lh = e.hp;

    // صوت طلقات اللاعب بيلفت الأعداء القريبين
    if (team && typeof flT !== 'undefined' && flT > 0 && plOk() && hyp(pos.x - g.x, pos.z - g.z) < L.hear) {
      b.al = Math.max(b.al, 4);
      if (!b.vis) {
        b.lx = pos.x + rr(-6, 6);
        b.lz = pos.z + rr(-6, 6);
        b.hasL = true;
        b.seeT = Math.min(b.seeT, 3);
      }
    }

    b.ltmr -= dt;
    if (b.ltmr > 0) return;
    b.ltmr = 0.22 + Math.random() * 0.08;

    const list = team ? FP : FE,
      sight = cl((MP.b || 60) * 1.2 * L.sight, 30, 120);
    // لو الهدف الحالي مات/اتشال
    if (b.tg && !alive(b.tg)) {
      b.tg = null;
      b.vis = false;
    }
    const cand = [];
    let nd = 1e9,
      nc = null;
    for (const c of list) {
      const p = pt(c),
        d = hyp(p.x - g.x, p.z - g.z);
      if (d < nd) {
        nd = d;
        nc = c;
      }
      if (d > sight) continue;
      if (d > 6 && b.al <= 0 && Math.abs(wr(Math.atan2(p.x - g.x, p.z - g.z) - b.hd)) > L.fov) continue; // برا مجال الرؤية
      cand.push({ c, p, d });
    }
    b.near = nc;
    {
      // تركيز النار: الهدف اللي زميل شايفه وبيضربه بيتقدّم في الترتيب (≈ 9م مقابل كل زميل)
      const mt = team ? FE : FA;
      for (const q of cand) {
        let n = 0;
        for (const m of mt) if (m !== e && m._b && m._b.vis && m._b.tg === q.c) n++;
        q.n = n;
        q.k = q.d - Math.min(2, n) * 9;
      }
    }
    cand.sort((a, z) => a.k - z.k);
    let found = null;
    for (let i = 0; i < cand.length && i < 2; i++) {
      if (budget <= 0) {
        found = b.vis && b.tg && cand.some((q) => q.c === b.tg) ? cand.find((q) => q.c === b.tg) : null;
        break;
      }
      budget--;
      const q = cand[i];
      if (!los(g.x, g.y + 1.5, g.z, q.p.x, q.p.y, q.p.z)) {
        found = q;
        break;
      }
    }
    const was = b.vis;
    if (found) {
      b.vis = true;
      b.tg = found.c;
      b.fc = found.n || 0;
      b.seeT = 0;
      b.hasL = true;
      b.lx = found.p.x;
      b.lz = found.p.z;
      b.al = Math.max(b.al, 3);
      if (!was) {
        // لسه شايفه: وقت رد فعل، وبيبلّغ زمايله
        b.react = (rr(L.r0, L.r1) * b.P.rt) / b.sk;
        const mates = Math.random() < L.call ? (team ? FE : FA) : [];
        for (const m of mates) {
          const mb = m._b;
          if (m === e || !mb || hyp(m.g.position.x - g.x, m.g.position.z - g.z) > 32) continue;
          if (!mb.vis) {
            mb.lx = found.p.x + rr(-3, 3);
            mb.lz = found.p.z + rr(-3, 3);
            mb.hasL = true;
            mb.seeT = Math.min(mb.seeT, 3);
            mb.al = Math.max(mb.al, 3);
          }
        }
      }
    } else {
      b.vis = false;
    }
  }
  function nearest(list, g) {
    let bd = 1e9,
      bc = null;
    for (const c of list) {
      const p = pt(c),
        d = hyp(p.x - g.x, p.z - g.z);
      if (d < bd) {
        bd = d;
        bc = c;
      }
    }
    return { c: bc, d: bd };
  }

  /* ------------------------------------------------------------- الإصابة */
  function hitP(b, c, d, moving) {
    const L = lv();
    let p = cl(0.82 - d / (62 * (b.wp.fo || 1)), 0.1, 0.82);
    p *= L.acc * b.sk * b.P.acc * b.wp.acc * (0.55 + 0.45 * b.aim);
    if (b.cr) p *= 1.1;
    if (b.jy > 0.05) p *= 0.75;
    if (moving) p *= 0.8;
    if (b.flinch > 0) p *= 0.8;
    if (c.pl) {
      if (
        typeof jx !== 'undefined' &&
        (Math.abs(jx) + Math.abs(jy) > 0.25 || (typeof keys !== 'undefined' && (keys.w || keys.a || keys.s || keys.d)))
      )
        p *= 0.8;
      if (typeof crh !== 'undefined' && crh) p *= 0.85;
    }
    return cl(p, 0.04, 0.9);
  }

  function shoot(e, b, c, d, moving) {
    const g = e.g.position,
      df = DF(),
      L = lv(),
      wp = b.wp,
      tp = pt(c);
    b.am--;
    b.fT = wp.rate * L.rate * rr(0.92, 1.18);
    e.rk = 1;
    const mx = g.x + sin(b.hd) * 0.55,
      mz = g.z + cos(b.hd) * 0.55,
      my = g.y + 1.28;
    const hit = Math.random() < hitP(b, c, d, moving);
    let hx = tp.x,
      hy = tp.y,
      hz = tp.z;
    if (!hit) {
      // بيعدّي بجنبه: الطلقة بتكمّل بعد الهدف
      const m = (rr(0.6, 1.7) + d * 0.025) * L.spread;
      hx += rr(-m, m);
      hz += rr(-m, m);
      hy += rr(-0.5, 0.5);
      const vx = hx - mx,
        vy = hy - my,
        vz = hz - mz,
        ln = hyp(vx, vy, vz) || 1,
        k = (d + rr(3, 12)) / ln;
      hx = mx + vx * k;
      hy = my + vy * k;
      hz = mz + vz * k;
    }
    if (typeof PT === 'undefined' || PT.length < 150)
      tracer(new THREE.Vector3(mx, my, mz), new THREE.Vector3(hx, hy, hz), 0xffe08a);
    window.SFX && SFX.foeShot && SFX.foeShot(g.x, g.z);
    if (!hit) return;
    const hs = Math.random() < 0.08,
      hm = hs ? 1.8 : 1;
    if (c.pl) hurt(5.2 * wp.dmg * df.dmg * hm * (1 - Math.min(0.35, d / 200)), e);
    else if (b.team === 1) dmgAl(c, 0.72 * wp.dmg * df.dmg * hm, e);
    else dmgE(c, 0.75 * wp.dmg * hm, e, 0, e.wp);
  }

  // قنبلة: بتتحسب يدوي عشان boom() الأصلية بتضر أعداء اللاعب (E) بس
  function grenade(e, b, c) {
    if (typeof boom !== 'function' || typeof tracer !== 'function') return;
    const g = e.g.position,
      tp = pt(c),
      df = DF(),
      team = b.team;
    const px = tp.x + rr(-2, 2),
      pz = tp.z + rr(-2, 2),
      P3 = new THREE.Vector3(px, 0.3, pz);
    e.rk = 1;
    tracer(new THREE.Vector3(g.x, g.y + 1.5, g.z), P3, 0x44aa44);
    setTimeout(() => {
      if (typeof st === 'undefined' || st !== 'play') return;
      boom(P3, { nl: 1, splash: 6, dmg: 0, nm: 'قنبلة' });
      const R = 5;
      if (team === 1) {
        const dp = hyp(pos.x - px, pos.z - pz);
        if (plOk() && dp < R) hurt(45 * (1 - dp / R) * df.dmg, e);
        for (const a of AL.slice()) {
          const q = hyp(a.g.position.x - px, a.g.position.z - pz);
          if (q < R) dmgAl(a, 6 * (1 - q / R) + 0.4, e);
        }
      } else {
        for (const x of E.slice()) {
          const q = hyp(x.g.position.x - px, x.g.position.z - pz);
          if (q < R) dmgE(x, 6 * (1 - q / R) + 0.4, e, 0, 'قنبلة');
        }
      }
    }, 1000);
  }

  /* ------------------------------------------------------------- الحركة */
  // لو البوت بعيد (>26م) عن أقرب زميل بيرجّع مركز الزمايل الأحياء، وإلا null
  function teamFar(e, g, team, thr) {
    thr = thr || 26;
    const mt = team ? FE : FA;
    let n = 0,
      sx = 0,
      sz = 0,
      nd = 1e9;
    for (const m of mt) {
      if (m === e) continue;
      const p = m.g.position,
        d = hyp(p.x - g.x, p.z - g.z);
      if (d < nd) nd = d;
      sx += p.x;
      sz += p.z;
      n++;
    }
    if (!n && !team && plOk()) return hyp(pos.x - g.x, pos.z - g.z) > thr ? { x: pos.x, z: pos.z } : null;
    return n && nd > thr ? { x: sx / n, z: sz / n } : null;
  }

  function moveBot(e, b, g, h, sp, dt, mates) {
    const ox = g.x,
      oz = g.z;
    // استشعار قدام: لو في عائق يلف يمين/شمال
    if (blocked(ox + sin(h) * 1.7, oz + cos(h) * 1.7, 0.45)) {
      for (const a of [0.55, -0.55, 1.1, -1.1, 1.7, -1.7]) {
        const hh = h + a * b.dd;
        if (!blocked(ox + sin(hh) * 1.7, oz + cos(hh) * 1.7, 0.45)) {
          h = hh;
          break;
        }
      }
    }
    if (b.dtr > 0) h += b.dd * 1.25;
    let vx = sin(h) * sp,
      vz = cos(h) * sp;
    // مسافة بين الزملاء عشان ما يتكوموش
    for (const m of mates) {
      if (m === e) continue;
      const mx = g.x - m.g.position.x,
        mz = g.z - m.g.position.z,
        q = hyp(mx, mz);
      if (q > 0.01 && q < 2.4) {
        vx += (mx / q) * (2.4 - q) * 1.6;
        vz += (mz / q) * (2.4 - q) * 1.6;
      }
    }
    g.x += vx * dt;
    g.z += vz * dt;
    push(g, 0.5, 0);
    const gh = MP.gh;
    if (gh) {
      const lim = gh(ox, oz) + 0.12 + hyp(g.x - ox, g.z - oz) * 1.1;
      if (gh(g.x, g.z) > lim) {
        if (gh(g.x, oz) <= lim) g.z = oz;
        else if (gh(ox, g.z) <= lim) g.x = ox;
        else {
          g.x = ox;
          g.z = oz;
        }
      }
    }
    return hyp(g.x - ox, g.z - oz);
  }

  /* ---------------------------------------------------------- الخطوة الأساسية */
  function step(e, dt, o) {
    const team = o && o.team ? 1 : 0,
      b = ini(e, team),
      g = e.g.position,
      L = lv(),
      wp = b.wp,
      P = b.P;
    // مؤقتات
    b.react -= dt;
    b.fT -= dt;
    b.cvCd -= dt;
    b.gT -= dt;
    b.flinch -= dt;
    b.al -= dt;
    b.seeT += dt;
    if (b.dtr > 0) b.dtr -= dt;
    if (b.cvT > 0) b.cvT -= dt;
    if (b.pk > 0) b.pk -= dt;
    b.sdT -= dt;
    if (b.sdT <= 0) {
      b.sd = -b.sd;
      b.sdT = rr(0.5, 1.5) / (P.str * L.str);
    }
    if (b.rl > 0) {
      b.rl -= dt;
      if (b.rl <= 0) b.am = wp.mag;
    }

    sense(e, b, dt, team);

    const mates = team ? FE : FA,
      tg = b.tg && alive(b.tg) ? b.tg : null;
    if (!tg) {
      b.vis = false;
      b.tg = null;
    }
    const tp = tg ? pt(tg) : null;
    const d = tg && b.vis ? hyp(tp.x - g.x, tp.z - g.z) : 1e9;
    const G = o && o.G,
      carry = typeof CT !== 'undefined' && CT && typeof CF !== 'undefined' && CF.some((f) => f.c === e);
    const rd = wp.rng * (0.85 + 0.3 * P.ag) * BR.rm(team);

    // الهدف يتحدد بعد كده في aim ramp
    if (b.vis) b.aim = Math.min(1, b.aim + dt / ((L.aimT * P.rt) / b.sk));
    else b.aim = Math.max(0, b.aim - dt * 0.8);

    // تعمير بعد ما يخلص (أو لما يهدى ويكون المخزن نصه)
    if (b.am <= 0 && b.rl <= 0) {
      b.rl = wp.rl * rr(0.95, 1.15);
      b.burst = 0;
    } else if (!b.vis && b.seeT > 4 && b.am < wp.mag * 0.5 && b.rl <= 0) b.rl = wp.rl * rr(0.95, 1.1);

    // طلب غطا: صحة قليلة أو بيعمّر تحت النار
    if (
      b.vis &&
      b.cvT <= 0 &&
      (b.needCv || (b.rl > 0 && P.cov * L.cov > 0.5 && d < 40 && b.cvCd <= 0) || (b.cvCd <= 0 && BR.danger(team, g.x, g.z) >= 3))
    ) {
      const cv = findCover(g, tp.x, tp.z);
      b.needCv = false;
      b.cvCd = rr(6, 10);
      if (cv) {
        b.cv = cv;
        b.cvT = rr(2.8, 5.5);
      } else {
        // مفيش غطا قريب: يتراجع ناحية أقرب زميل
        const mt = team ? FE : FA;
        let bm = null,
          bd = 1e9;
        for (const m of mt) {
          if (m === e) continue;
          const d2 = hyp(m.g.position.x - g.x, m.g.position.z - g.z);
          if (d2 < bd) {
            bd = d2;
            bm = m;
          }
        }
        if (bm && bd > 4) {
          b.cv = { x: bm.g.position.x, z: bm.g.position.z };
          b.cvT = rr(2, 3.5);
        }
      }
    }

    // ----- اختيار السلوك
    let mode,
      gx = 0,
      gz = 0,
      gs = 2.2;
    if (b.cvT > 0 && b.cv) {
      mode = 'cover';
      gx = b.cv.x;
      gz = b.cv.z;
      gs = 0.7;
    } else if (carry && G) {
      mode = 'run';
      gx = G.x;
      gz = G.z;
      gs = G.s;
    } else if (b.vis && (!G || G.s >= 5 || d < Math.max(14, rd * 1.1))) mode = 'fight';
    else if (G) {
      mode = 'obj';
      gx = G.x;
      gz = G.z;
      gs = G.s;
    } else if (b.hasL && b.seeT < 9) {
      mode = 'hunt';
      gx = b.lx;
      gz = b.lz;
      gs = 3;
      if (P.fl > 0.5) {
        // الزملاء بيضغطوا من الأمام وهو بيلف من الجنب
        const fx = b.lx - g.x,
          fz = b.lz - g.z,
          fl = hyp(fx, fz) || 1;
        if (fl > 14) {
          gx += (-fz / fl) * 13 * b.sd;
          gz += (fx / fl) * 13 * b.sd;
        }
      }
    } else {
      mode = 'adv';
    }

    // معرفة تقريبية بمكان العدو (زي لاعب بيبص على الرادار): متأخرة ومش دقيقة حسب المستوى. في السهل مفيش (إلا في الموجات).
    b.inT -= dt;
    if (b.inT <= 0) {
      b.inT = L.intelT * rr(0.7, 1.3);
      const nn = b.near && alive(b.near) ? pt(b.near) : null,
        ns = o && o.waves ? 1 : L.intel;
      b.intel = nn && ns ? { x: nn.x + rr(-L.noise, L.noise), z: nn.z + rr(-L.noise, L.noise) } : null;
    }
    if (mode === 'adv') {
      // مفيش معلومة مؤكدة: الزملاء بيلزقوا في اللاعب أو بيتقدموا، والأعداء بيتقدموا ناحية آخر معلومة (مع التفاف حسب الشخصية)
      b.offT -= dt;
      const n = b.intel;
      if (team === 0 && P.fp > 0.5 && plOk()) {
        if (b.offT <= 0) {
          b.offT = rr(5, 9);
          b.off = { x: rr(-9, 9), z: rr(-9, 9) };
        }
        gx = pos.x + b.off.x;
        gz = pos.z + b.off.z;
        gs = 5;
      } else if (P.fl < 0.5 && teamFar(e, g, team, wp.fo >= 2 ? 12 : 26)) {
        // بعيد عن الفريق: يرجع للتشكيل بدل ما يتفرّد (القناص بيفضل قريب من الفريق يغطيه)
        const c = teamFar(e, g, team, wp.fo >= 2 ? 12 : 26);
        gx = c.x;
        gz = c.z;
        gs = 7;
      } else if (n) {
        const dx = n.x - g.x,
          dz = n.z - g.z,
          ln = hyp(dx, dz) || 1;
        if (b.offT <= 0) {
          b.offT = rr(5, 9);
          const lat = (o && o.waves ? 0.15 : 1) * (P.fl * rr(-22, 22) + rr(-6, 6));
          b.off = { x: (-dz / ln) * lat, z: (dx / ln) * lat };
        }
        gx = n.x + b.off.x;
        gz = n.z + b.off.z;
        gs = Math.max(6, rd * 0.6);
      } else {
        // من غير معلومة: بيروح ناحية قاعدة الخصم ويتجول (زي لاعب مبتدئ بيدوّر)
        b.wpT -= dt;
        if (!b.wp2 || b.wpT <= 0 || hyp(b.wp2.x - g.x, b.wp2.z - g.z) < 2) {
          const base = team ? MP.a : MP.e,
            r = Math.min(26, (MP.b || 60) * 0.4),
            mk = () => ({
              x: cl(base[0] + rr(-r, r), -MP.b, MP.b),
              z: cl(base[1] + rr(-r, r), -(MP.bz || MP.b), MP.bz || MP.b),
            });
          // التعلّم: الأعداء أحيانًا بيروحوا لأماكن اللاعب المعتادة، والكل بيتجنب مناطق موت زمايله
          const hot = team && Math.random() < 0.5 ? BR.hot() : null;
          b.wp2 = hot ? { x: cl(hot.x, -MP.b, MP.b), z: cl(hot.z, -(MP.bz || MP.b), MP.bz || MP.b) } : BR.safest(team, [mk(), mk(), mk()]);
          b.wpT = rr(8, 14);
        }
        gx = b.wp2.x;
        gz = b.wp2.z;
        gs = 1.5;
      }
    }
    if (mode === 'hunt' && hyp(gx - g.x, gz - g.z) < gs) {
      b.hasL = false;
      mode = 'adv';
      b.al = 0;
    }
    b.mode = mode;

    // ----- الحركة
    const base = (team ? 4.5 : 4.4) * L.spd * P.spd * (b.flinch > 0 ? (L.flinch > 0.5 ? 0.35 : 0.55) : 1);
    let sp = 0,
      h = b.hd;
    if (mode === 'fight') {
      const dx = tp.x - g.x,
        dz = tp.z - g.z,
        ln = hyp(dx, dz) || 1,
        ux = dx / ln,
        uz = dz / ln;
      let fw = 0;
      if (d > rd * 1.5) fw = 0.9;
      else if (d < rd * 0.55 && P.ag < 0.8) fw = -0.7;
      else fw = P.ag > 0.8 ? 0.25 : 0;
      const str = b.pk > 0 ? 1.4 : 1,
        sdv = b.sd * (0.6 + 0.4 * Math.random()) * P.str * L.str * str;
      let vx = ux * fw - uz * sdv,
        vz = uz * fw + ux * sdv; // العمودي على اتجاه العدو
      const m = hyp(vx, vz);
      if (m > 0.05) {
        h = Math.atan2(vx, vz);
        sp = base * 0.62 * Math.min(1, m);
      }
    } else {
      const dx = gx - g.x,
        dz = gz - g.z,
        dist = hyp(dx, dz);
      if (dist > gs) {
        h = Math.atan2(dx, dz);
        sp = base * (mode === 'cover' ? 1.1 : 1);
        if (mode === 'cover' && dist < 2) sp *= 0.6;
      } else if (mode === 'cover') {
        b.hold = (b.hold || 0) + dt;
        if (b.cvT <= 0 || (b.rl <= 0 && b.hold > 1.2 && b.am > 0)) {
          b.cvT = 0;
          b.pk = rr(0.9, 1.5);
        }
      }
    }
    if (mode !== 'cover') b.hold = 0;
    // وقفات تلفّت عشوائية (بتتكرر أكتر في السهل) — مش وهو شايل علم ولا شايف عدو
    b.idT -= dt;
    if (b.idT <= 0) {
      b.idT = rr(5, 10);
      if (!b.vis && !carry && Math.random() < L.idle) b.pauseT = rr(1, 2.4);
    }
    if (b.pauseT > 0) {
      b.pauseT -= dt;
      if (b.vis || carry) b.pauseT = 0;
      else sp = 0;
    }
    // انحناء (بيثبّت التصويب على المدى البعيد) وقفز جانبي أثناء القتال
    if (mode === 'fight') {
      if (!b.cdec) {
        b.cdec = 1;
        b.cr = d > 18 && (Math.random() < L.crouch || (wp.fo >= 2 && d > 25));
      }
      if (b.cr) sp *= 0.55;
      b.hopC -= dt;
      if (!b.cr && b.jy <= 0 && b.hopC <= 0) {
        b.hopC = rr(1.5, 3.5);
        if (Math.random() < L.hop) b.hv = 4.2;
      }
    } else {
      b.cdec = 0;
      b.cr = false;
    }
    if (b.hv !== 0 || b.jy > 0) {
      b.hv -= 14 * dt;
      b.jy += b.hv * dt;
      if (b.jy <= 0) {
        b.jy = 0;
        b.hv = 0;
      }
    }
    b.want = sp;
    let moved = 0;
    if (sp > 0.05) moved = moveBot(e, b, g, h, sp, dt, mates);
    // عالق؟
    b.ckT -= dt;
    if (b.ckT <= 0) {
      b.ckT = 0.5;
      const mv = hyp(g.x - b.px, g.z - b.pz);
      b.px = g.x;
      b.pz = g.z;
      if (b.want > 0.5 && mv < b.want * 0.5 * 0.3) {
        if (++b.stk >= 2) {
          b.dtr = rr(0.8, 1.6);
          b.dd = Math.random() < 0.5 ? -1 : 1;
          b.stk = 0;
        }
      } else b.stk = 0;
    }

    // ----- الاتجاه (بيبص للعدو لو شايفه، وإلا ناحية حركته مع نظرات يمين وشمال)
    let want = b.hd;
    if (b.vis && tp) want = Math.atan2(tp.x - g.x, tp.z - g.z);
    else if (moved > 0.001) {
      b.glT -= dt;
      if (b.glT <= 0) {
        b.glT = rr(1.5, 3.5);
        b.glA = Math.random() < 0.4 ? rr(-0.7, 0.7) : 0;
      }
      want = h + b.glA * 0.6;
    } else {
      b.idleT -= dt;
      if (b.idleT <= 0) {
        b.idleT = rr(1.2, 3);
        b.idleH = b.hd + rr(-1.3, 1.3);
      }
      want = b.idleH;
    }
    const fe = wr(want - b.hd),
      tr = (b.vis ? L.turn : L.turn * 0.55) * b.sk;
    b.hd += cl(fe, -tr * dt, tr * dt);
    e.g.rotation.y = b.hd;

    // ----- الضرب
    if (
      b.vis &&
      tg &&
      b.react <= 0 &&
      b.rl <= 0 &&
      Math.abs(wr(want - b.hd)) < 0.3 &&
      d < 80 &&
      !(tg.pl && typeof iv !== 'undefined' && iv > 0)
    ) {
      if (b.burst > 0) {
        if (b.fT <= 0 && b.am > 0) {
          shoot(e, b, tg, d, moved > 0);
          if (--b.burst <= 0) b.bp = (rr(0.25, 0.8) / (0.6 + 0.5 * P.ag)) * (d < 12 ? 0.6 : d > 35 ? 1.5 : 1) * L.pause;
        }
      } else {
        b.bp -= dt;
        if (b.bp <= 0) b.burst = Math.max(1, Math.round(rr(wp.b0, wp.b1) * (d < 12 ? 1.6 : d > 35 ? 0.6 : 1)));
      }
      // قنبلة
      if (b.gT <= 0 && d > 10 && d < 26 && Math.random() < 0.5 * dt * P.gr * L.gr * (1 + 0.6 * (b.fc || 0))) {
        b.gT = rr(25, 45);
        grenade(e, b, tg);
      }
    } else if (!b.vis) b.burst = 0;

    return moved > 0.0005;
  }

  /* ------------------------------------------------ تعديلات بعد anim الأصلية */
  // anim() بتكتب position.y من أول (قفزة الخطوة) فمنضيف ارتفاع الأرض (الصحرا) ونخفي/نظهر الاسم بعدها
  const anim0 = window.anim,
    death0 = window.deathAnim;
  if (typeof anim0 === 'function') {
    window.anim = function (o, dt, mv) {
      anim0(o, dt, mv);
      if (!o._b) return;
      const g = o.g.position;
      if (typeof MP !== 'undefined' && MP.gh) g.y += MP.gh(g.x, g.z);
      g.y += o._b.jy;
      if (o._b.cr) o.g.scale.y *= 0.82;
      if (o._tag && typeof C !== 'undefined')
        o._tag.visible = hyp(C.position.x - g.x, C.position.z - g.z) < (o._b.team ? 38 : 55);
    };
  }
  if (typeof death0 === 'function') {
    window.deathAnim = function (o) {
      if (o._tag) o._tag.visible = false;
      return death0(o);
    };
  }

  /* ------------------------------------------------- أماكن ظهور البوتات */
  // خمس نقاط لكل فريق: في ناحية الفريق بس (قبل نص الخريطة) وبعيدة عن علمه/قاعدته (على الأقل 20% من المسافة بين القاعدتين)،
  // ومتفرّقة عن بعض ومش جوه أي مجسم. بتتولّد من جديد مع كل مباراة، وكل بوت يرجع للحياة بيظهر في واحدة منهم عشوائي.
  const SPN = 5,
    SP = [[], []],
    spLast = [-1, -1];
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  };
  function genSpawns(team) {
    const B = team ? MP.e : MP.a,
      O = team ? MP.a : MP.e,
      D = hyp(O[0] - B[0], O[1] - B[1]) || 1,
      ux = (O[0] - B[0]) / D,
      uz = (O[1] - B[1]) / D;
    const bxm = (MP.b || 60) - 4,
      bzm = (MP.bz || MP.b || 60) - 4,
      far0 = Math.max(10, D * 0.2),
      maxT = D * 0.42,
      lat = D * 0.3;
    let cand = [],
      far = far0;
    for (const fk of [1, 0.6, 0.3]) {
      // لو الخريطة ضيقة بنقلّل شرط البُعد خطوة خطوة
      far = far0 * fk;
      cand = [];
      for (let k = 0; k < 600 && cand.length < 70; k++) {
        const t = rr(-D * 0.05, maxT),
          l = rr(-lat, lat),
          x = B[0] + ux * t - uz * l,
          z = B[1] + uz * t + ux * l;
        if (Math.abs(x) > bxm || Math.abs(z) > bzm || hyp(x - B[0], z - B[1]) < far || blocked(x, z, 1.4)) continue;
        cand.push([x, z]);
      }
      if (cand.length >= SPN) break;
    }
    const pick = [];
    for (
      let S = Math.max(8, far * 0.6);
      pick.length < SPN && S >= 0;
      S -= 3 // نبدأ بمسافة تفرقة كبيرة ونصغّرها لحد ما نكمّل 5
    )
      for (const c of shuffle(cand.slice()))
        if (pick.length < SPN && !pick.includes(c) && pick.every((p) => hyp(p[0] - c[0], p[1] - c[1]) >= S))
          pick.push(c);
    while (pick.length < SPN) pick.push([B[0] + ux * 6 + rr(-6, 6), B[1] + uz * 6 + rr(-6, 6)]); // احتياطي: جنب القاعدة
    return pick;
  }
  function newSpawns() {
    SP[0] = genSpawns(0);
    SP[1] = genSpawns(1);
    spLast[0] = spLast[1] = -1;
  }
  // i = رقم النقطة (للتوزيع في أول المباراة) · من غيره = اختيار عشوائي (مش نفس النقطة مرتين ورا بعض ومش جنب اللاعب)
  function spawnAt(team, i) {
    if (!SP[team].length) newSpawns();
    const L = SP[team];
    let k;
    if (i != null) k = i % L.length;
    else {
      const near = (j) => typeof pos !== 'undefined' && hyp(L[j][0] - pos.x, L[j][1] - pos.z) < 12;
      let idx = L.map((_, j) => j).filter((j) => j !== spLast[team] && !near(j));
      if (!idx.length) idx = L.map((_, j) => j);
      k = idx[(Math.random() * idx.length) | 0];
    }
    spLast[team] = k;
    const r = i != null && i >= SPN ? 3 : 1.5,
      x = L[k][0] + rr(-r, r),
      z = L[k][1] + rr(-r, r);
    return blocked(x, z, 0.8) ? [L[k][0], L[k][1]] : [x, z];
  }

  // نسمع على كل قتل من غير ما نغيّر game.js
  const kill0 = window.kill;
  if (typeof kill0 === 'function') {
    window.kill = function (k, wp, v, t) {
      BR.onKill(k, wp, v, t);
      return kill0.apply(this, arguments);
    };
  }

  return { begin, step, skin: applySkin, skins: SKINS, newSpawns, spawnAt, spawns: () => SP, brain: BR };
})();
