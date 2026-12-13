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
  };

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
    const P = PERS[(Math.random() * PERS.length) | 0],
      wp = WP[e.wp] || WP['M4A1'],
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
    cand.sort((a, z) => a.d - z.d);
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
    let p = cl(0.82 - d / 62, 0.1, 0.82);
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
      if (q > 0.01 && q < 1.4) {
        vx += (mx / q) * (1.4 - q) * 2.2;
        vz += (mz / q) * (1.4 - q) * 2.2;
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
    const rd = wp.rng * (0.85 + 0.3 * P.ag);

    // الهدف يتحدد بعد كده في aim ramp
    if (b.vis) b.aim = Math.min(1, b.aim + dt / ((L.aimT * P.rt) / b.sk));
    else b.aim = Math.max(0, b.aim - dt * 0.8);

    // تعمير بعد ما يخلص (أو لما يهدى ويكون المخزن نصه)
    if (b.am <= 0 && b.rl <= 0) {
      b.rl = wp.rl * rr(0.95, 1.15);
      b.burst = 0;
    } else if (!b.vis && b.seeT > 4 && b.am < wp.mag * 0.5 && b.rl <= 0) b.rl = wp.rl * rr(0.95, 1.1);

    // طلب غطا: صحة قليلة أو بيعمّر تحت النار
    if (b.vis && b.cvT <= 0 && (b.needCv || (b.rl > 0 && P.cov * L.cov > 0.5 && d < 40 && b.cvCd <= 0))) {
      const cv = findCover(g, tp.x, tp.z);
      b.needCv = false;
      b.cvCd = rr(6, 10);
      if (cv) {
        b.cv = cv;
        b.cvT = rr(2.8, 5.5);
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
            r = Math.min(26, (MP.b || 60) * 0.4);
          b.wp2 = {
            x: cl(base[0] + rr(-r, r), -MP.b, MP.b),
            z: cl(base[1] + rr(-r, r), -(MP.bz || MP.b), MP.bz || MP.b),
          };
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
        b.cr = d > 18 && Math.random() < L.crouch;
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
      if (b.gT <= 0 && d > 10 && d < 26 && Math.random() < 0.5 * dt * P.gr * L.gr) {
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

  return { begin, step, skin: applySkin, skins: SKINS, newSpawns, spawnAt, spawns: () => SP };
})();
