/* weapons/pistol.js — المسدس
   كل حاجة تخص السلاح ده في ملف واحد: الإحصائيات (stats) · سرعة الطلقة ومدى التصفير (bal) · المجسم (build) · التفاصيل (details) · الحركات (anim / shot).
   بيتسجل في WEAPON_DEFS، وgame.js بيرتّب الأسلحة بالـ idx (الترتيب ده هو رقم السلاح في باقي اللعبة: att.js وsfx.js وغيرهم، فمتغيّروش).
   لازم يتحمّل قبل game.js. الدوال بتاخد TK = أدوات الرسم من game.js (B صندوق · Z أسطوانة · LB عصاية · guard إلخ).

   المجسم: مسدس نصف آلي حديث (غطا/سلايد بحواف مشطوفة وتسنين وشعيرة ومنظر خلفي + هيكل بسكة وديك وbeavertail + مقبض مخرّش + مخزن بشبابيك عدّ + أيدي وأكمام مستديرة). المراسي اللي att.js بيركّب عليها الملحقات فضلت زي ما هي.
   الأجزاء المتحركة بتتخزّن في g.userData.rig: السلايد (slide) · المخزن (mag) · الإيدين (lh/rh) وأذرعهم.
   الحركات (anim): تنفّس · اهتزاز المشي · تأخّر السلاح مع لفّ الكاميرا · ارتداد زنبركي ·
   السلايد بيرجع ويرجع مع كل طلقة ويفضل ورا لما الذخيرة تخلص ·
   تعمير: فك المخزن ← مخزن جديد ← تثبيت ← (لو فاضي) إفلات السلايد — متزامن مع صوت SFX.reload (0.18 / 0.26 / 0.62 / آخر 0.12 ثانية). */
(window.WEAPON_DEFS = window.WEAPON_DEFS || []).push(
  (() => {
    const TRAVEL = 0.045; // مشوار السلايد للورا
    const R_HAND = [0.0, -0.1, 0.08]; // إيد اليمين على المقبض
    const REST_L = [-0.05, -0.12, 0.04]; // إيد الشمال حاضنة اليمين
    const MAG0 = [0, -0.045, 0.055]; // مكان المخزن وهو متثبّت (أعلاه)
    const MH = [0, -0.14, 0.02]; // إيد الشمال على قاعدة المخزن بالنسبة لأعلاه
    const ELB_L = [-0.3, -0.4, 0.5];
    const ELB_R = [0.04, -0.28, 0.6];
    const MAG_TILT = -0.18; // ميل المقبض والمخزن

    const sstep = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
    const track = (keys, p) => {
      if (p <= keys[0][0]) return keys[0].slice(1);
      for (let i = 1; i < keys.length; i++) {
        if (p <= keys[i][0]) {
          const a = keys[i - 1],
            b = keys[i],
            t = sstep((p - a[0]) / (b[0] - a[0]));
          return a.slice(1).map((v, k) => v + (b[k + 1] - v) * t);
        }
      }
      return keys[keys.length - 1].slice(1);
    };

    // وضع السلاح كله أثناء التعمير: [p, نزول y, رجوع z, ميل x, لفّ y, لفّ z]
    const BODY = [
      [0, 0, 0, 0, 0, 0],
      [0.12, 0.03, 0.02, 0.25, 0.08, -0.3],
      [0.2, 0.07, 0.03, 0.4, 0.12, -0.55],
      [0.64, 0.07, 0.03, 0.4, 0.12, -0.55],
      [0.8, 0.03, 0.02, 0.15, 0.05, -0.2],
      [0.92, 0, 0, 0, 0, 0],
      [1, 0, 0, 0, 0, 0],
    ];
    const G = [MAG0[0] + MH[0], MAG0[1] + MH[1], MAG0[2] + MH[2]];
    // إيد الشمال: بتروح قاعدة المخزن، تسحبه، تجيب جديد، تثبّته، وترجع تحضن اليمين
    const HAND_L = [
      [0, ...REST_L],
      [0.08, ...REST_L],
      [0.18, ...G],
      [0.3, 0, -0.34, 0.11],
      [0.36, -0.12, -0.46, 0.16],
      [0.45, -0.12, -0.46, 0.16],
      [0.58, 0, -0.3, 0.1],
      [0.62, ...G],
      [0.7, ...G],
      [0.82, -0.03, -0.14, 0.05],
      [0.92, ...REST_L],
      [1, ...REST_L],
    ];
    // خط نزول المخزن (محور المقبض المايل)
    const AX = [0, -Math.cos(MAG_TILT), -Math.sin(MAG_TILT)];

    const A = {
      z: 0, vz: 0, rx: 0, vrx: 0, ry: 0, vry: 0, rz: 0, vrz: 0,
      lagY: 0, lagX: 0, py: null, pp: null, t: 9, hold: false, locked: false, prevP: -1,
    };

    return {
      id: 'pistol',
      idx: 2,
      stats: { n: 'المسدس', s: 'مسدس', spd: 1.1, mag: 12, dmg: 1.2, rate: 0.28, rl: 1.1, auto: 0, fz: -0.2 },
      bal: { v: 240, z: 20 },

      details: (g, TK) => {
        const { B, Z } = TK;
        const R = 0x080a0b;
        // خطوط تثبيت على المقبض
        for (let k = 0; k < 4; k++) {
          B(g, 0.004, 0.006, 0.05, 0.0225, -0.075 - k * 0.018, 0.066 + k * 0.003, R, 10, -0.18);
          B(g, 0.004, 0.006, 0.05, -0.0225, -0.075 - k * 0.018, 0.066 + k * 0.003, R, 10, -0.18);
        }
        // سكة تحت الإطار + زرار فك المخزن + زرار السلايد
        for (let k = 0; k < 3; k++) B(g, 0.032, 0.004, 0.006, 0, -0.048, -0.13 + k * 0.016, R, 10);
        B(g, 0.006, 0.016, 0.014, -0.0235, -0.045, 0.02, 0x2a2d30, 60);
        B(g, 0.006, 0.012, 0.03, -0.0235, -0.012, 0.0, 0x2a2d30, 60);
        Z(g, 0.007, 0.007, 0.03, 0, 0.012, -0.19, 0xd09a35, 100);
      },

      build: (g, TK) => {
        const { B, Z, guard } = TK;
        const M = 0x23272b, // سلايد
          P = 0x15171a, // هيكل بوليمر
          K = 0x050505,
          GL = 0x15171a,
          SL = 0x2d3427;

        // ----- الهيكل (frame) -----
        B(g, 0.038, 0.036, 0.2, 0, -0.026, -0.02, P, 40);
        B(g, 0.04, 0.02, 0.08, 0, -0.04, -0.1, P, 40);
        B(g, 0.03, 0.02, 0.05, 0, -0.012, 0.09, P, 40); // ذيل خلفي
        B(g, 0.042, 0.115, 0.07, 0, -0.095, 0.065, P, 20, MAG_TILT);
        B(g, 0.003, 0.09, 0.05, 0.022, -0.095, 0.066, K, 10, MAG_TILT);
        B(g, 0.003, 0.09, 0.05, -0.022, -0.095, 0.066, K, 10, MAG_TILT);
        guard(g, -0.058, 0.0, 0.09, M);
        // ----- السبطانة (ثابتة، بتبان لما السلايد يرجع) -----
        Z(g, 0.0075, 0.0075, 0.1, 0, 0.012, -0.15, 0x0e0e0e, 90);
        Z(g, 0.006, 0.006, 0.004, 0, 0.012, -0.2, K, 10);

        // ----- السلايد (بيتحرك مع كل طلقة) -----
        const slide = new THREE.Group();
        g.add(slide);
        B(slide, 0.044, 0.052, 0.28, 0, 0.012, -0.04, M, 90);
        B(slide, 0.03, 0.01, 0.26, 0, 0.04, -0.04, 0x1a1d20, 80); // سطح علوي
        for (let i = 0; i < 5; i++) {
          B(slide, 0.003, 0.04, 0.006, 0.0225, 0.012, 0.045 + i * 0.012, K, 10); // تسنين خلفية
          B(slide, 0.003, 0.04, 0.006, -0.0225, 0.012, 0.045 + i * 0.012, K, 10);
        }
        for (let i = 0; i < 3; i++) {
          B(slide, 0.003, 0.04, 0.006, 0.0225, 0.012, -0.15 + i * 0.012, K, 10); // تسنين أمامية
          B(slide, 0.003, 0.04, 0.006, -0.0225, 0.012, -0.15 + i * 0.012, K, 10);
        }
        B(slide, 0.003, 0.025, 0.055, 0.0225, 0.022, -0.045, K, 10); // فتحة الإخراج (يمين)
        B(slide, 0.016, 0.004, 0.05, 0.008, 0.0455, -0.045, K, 10);
        B(slide, 0.008, 0.016, 0.01, 0, 0.051, -0.165, 0x0a0a0a, 60); // الشعيرة
        B(slide, 0.004, 0.004, 0.004, 0, 0.055, -0.1645, 0xe8e8e8, 20);
        B(slide, 0.01, 0.016, 0.01, 0.014, 0.051, 0.09, 0x0a0a0a, 60); // المنظر الخلفي
        B(slide, 0.01, 0.016, 0.01, -0.014, 0.051, 0.09, 0x0a0a0a, 60);
        B(slide, 0.004, 0.004, 0.004, 0.014, 0.055, 0.0845, 0xe8e8e8, 20);
        B(slide, 0.004, 0.004, 0.004, -0.014, 0.055, 0.0845, 0xe8e8e8, 20);
        B(slide, 0.01, 0.02, 0.012, 0, 0.038, 0.105, M, 60);

        // ----- المخزن (بيتفك ويتركّب في التعمير) -----
        const mag = new THREE.Group();
        mag.position.set(MAG0[0], MAG0[1], MAG0[2]);
        mag.rotation.x = MAG_TILT;
        g.add(mag);
        B(mag, 0.034, 0.11, 0.056, 0, -0.055, 0, 0x2a2d30, 40);
        B(mag, 0.046, 0.012, 0.074, 0, -0.114, 0.002, K, 20);
        B(mag, 0.024, 0.006, 0.04, 0, 0.002, 0, 0xb8913a, 90); // الطلقات من فوق

        // ----- تفاصيل واقعية إضافية -----
        const MT = 0x2a2d30,
          BR = 0xb8913a,
          WH = 0xe8e8e8;
        // حواف السلايد مشطوفة + طوق فوهة السبطانة + مؤشر وجود طلقة بالبيت
        for (const sx of [-1, 1]) B(slide, 0.008, 0.008, 0.28, sx * 0.0205, 0.0385, -0.04, M, 90, 0, 0, sx * 0.785);
        Z(slide, 0.0108, 0.0108, 0.012, 0, 0.012, -0.177, 0x0e0e0e, 90, 12);
        Z(slide, 0.0078, 0.0078, 0.004, 0, 0.012, -0.1845, K, 10, 12);
        B(slide, 0.003, 0.004, 0.012, 0.0226, 0.03, -0.012, BR, 90);
        // شعيرة وعلامات المنظر الخلفي بنقط بيضا
        B(slide, 0.0035, 0.0035, 0.002, 0, 0.0555, -0.1595, WH, 20);
        // ديك (hammer) + beavertail
        B(g, 0.032, 0.01, 0.03, 0, -0.006, 0.1, P, 30);
        B(g, 0.008, 0.014, 0.012, 0, 0.004, 0.1085, MT, 80);
        // ذراع فك السلايد + مفتاح الفك (takedown) على الشمال
        B(g, 0.006, 0.008, 0.028, -0.0225, -0.026, -0.05, MT, 70);
        B(g, 0.004, 0.012, 0.02, 0.0205, -0.026, -0.05, MT, 70);
        // سكة الإطار: شقوق جانبية
        for (let k = 0; k < 3; k++) {
          B(g, 0.0415, 0.003, 0.006, 0, -0.0385, -0.135 + k * 0.016, K, 10);
        }
        // أمان الزناد (trigger safety) + حلقة حبل الرقبة (lanyard) أسفل المقبض
        B(g, 0.0035, 0.018, 0.005, 0, -0.037, 0.003, MT, 80);
        const lan = Z(g, 0.007, 0.007, 0.01, 0, -0.158, 0.082, 0x0e0e0e, 40, 10);
        lan.rotation.set(0, 0, Math.PI / 2);
        // شبابيك عدّ الطلقات على المخزن
        for (let k = 0; k < 5; k++) B(mag, 0.0016, 0.004, 0.004, 0.0172, -0.02 - k * 0.018, 0, k < 3 ? WH : 0x555555, 10);

        // ----- الأيدي والأذرع -----
        const { SP, XC } = TK;
        const hand = (p, x, y, z) => {
          const palm = SP(p, 0.04, x, y, z, GL, 30);
          palm.scale.set(1.0, 0.78, 1.35);
          for (let f = 0; f < 4; f++) {
            const fz = z - 0.04 + f * 0.027;
            XC(p, 0.0105, 0.074, x, y + 0.03, fz, GL, 30);
            SP(p, 0.0108, x + 0.037, y + 0.03, fz, GL, 30);
            SP(p, 0.0108, x - 0.037, y + 0.03, fz, GL, 30);
          }
          Z(p, 0.012, 0.0095, 0.07, x + 0.04, y + 0.016, z - 0.03, GL, 30, 8).rotation.set(Math.PI / 2 + 0.2, 0.28, 0);
        };
        const rh = new THREE.Group();
        rh.position.set(R_HAND[0], R_HAND[1], R_HAND[2]);
        g.add(rh);
        hand(rh, 0, 0, 0);
        const lh = new THREE.Group();
        lh.position.set(REST_L[0], REST_L[1], REST_L[2]);
        g.add(lh);
        hand(lh, 0, 0, 0);
        const SLM = B(new THREE.Group(), 0.001, 0.001, 0.001, 0, 0, 0, SL, 10).material;
        const sleeve = (r1, r2) => {
          const geo = new THREE.CylinderGeometry(r1, r2, 1, 12);
          geo.rotateX(Math.PI / 2);
          const m = new THREE.Mesh(geo, SLM);
          m.rotation.order = 'YXZ';
          g.add(m);
          return m;
        };
        const rfore = sleeve(0.046, 0.04);
        const lfore = sleeve(0.044, 0.038);

        g.userData.rig = { slide, mag, lh, rh, lfore, rfore };
      },

      // بيتندهي من shoot() في game.js مع كل طلقة
      shot: () => {
        A.vz += 1.3 + Math.random() * 0.3;
        A.vrx += 1.7 + Math.random() * 0.4;
        A.vry += (Math.random() - 0.5) * 0.7;
        A.vrz += (Math.random() - 0.5) * 0.9;
        A.t = 0;
      },

      // بيتندهي كل فريم من game.js بدل الحركة العامة. c = { dt, now, gun, p, ammo, mv, sw, yaw, pitch }
      anim: (g, c) => {
        const R = g.userData.rig,
          gun = c.gun,
          dt = Math.min(c.dt, 0.05),
          reloading = c.p >= 0,
          p = reloading ? c.p : 0;
        if (!R) return;

        if (reloading && A.prevP < 0) A.locked = c.ammo <= 0;
        const locked = reloading ? A.locked : c.ammo <= 0;
        if (reloading && A.prevP < 0.62 && p >= 0.62) {
          A.vz += 0.5;
          A.vrx += 0.4;
        }
        if (reloading && A.locked && A.prevP < 0.89 && p >= 0.89) {
          A.vz += 0.7;
          A.vrx += 0.5;
        }
        A.prevP = reloading ? p : -1;

        // ---------- زنبرك الارتداد ----------
        const n = Math.max(1, Math.ceil(dt / 0.008)),
          h = dt / n;
        for (let i = 0; i < n; i++) {
          A.vz += (-900 * A.z - 42 * A.vz) * h;
          A.z += A.vz * h;
          A.vrx += (-900 * A.rx - 42 * A.vrx) * h;
          A.rx += A.vrx * h;
          A.vry += (-700 * A.ry - 36 * A.vry) * h;
          A.ry += A.vry * h;
          A.vrz += (-700 * A.rz - 36 * A.vrz) * h;
          A.rz += A.vrz * h;
        }

        // ---------- تأخّر السلاح مع لفّ الكاميرا ----------
        if (A.py === null) {
          A.py = c.yaw;
          A.pp = c.pitch;
        }
        let dy = c.yaw - A.py,
          dp = c.pitch - A.pp;
        A.py = c.yaw;
        A.pp = c.pitch;
        if (Math.abs(dy) > 1 || Math.abs(dp) > 1) dy = dp = 0;
        const k = Math.min(1, dt * 12);
        A.lagY += (Math.max(-0.07, Math.min(0.07, (-dy / Math.max(dt, 0.001)) * 0.02)) - A.lagY) * k;
        A.lagX += (Math.max(-0.05, Math.min(0.05, (-dp / Math.max(dt, 0.001)) * 0.02)) - A.lagX) * k;

        // ---------- المشي والتنفّس ----------
        const t = c.now,
          mv = c.mv,
          st = Math.sin(t * 0.008),
          br = Math.sin(t * 0.0016);
        let px = 0.24 + st * 0.012 * mv,
          py = -0.24 + Math.abs(st) * 0.012 * mv + br * 0.0025 * (1 - mv * 0.7),
          pz = -0.55 + A.z,
          rx = A.rx + A.lagX + Math.cos(t * 0.016) * 0.008 * mv + br * 0.004,
          ry = A.ry + A.lagY,
          rz = A.rz + st * 0.02 * mv;

        if (c.sw > 0) {
          py -= c.sw * c.sw * 0.4;
          px += c.sw * 0.06;
          rx += c.sw * 0.5;
          ry += c.sw * 0.25;
          rz -= c.sw * 0.45;
        }

        // ---------- التعمير + السلايد ----------
        let sz = 0,
          lp = REST_L,
          magVis = true,
          magPos = MAG0,
          magRot = MAG_TILT;
        if (reloading) {
          const b = track(BODY, p);
          py += b[0];
          pz += b[1];
          rx += b[2];
          ry += b[3];
          rz += b[4];
          lp = track(HAND_L, p);
          const rel = [lp[0] - MH[0], lp[1] - MH[1], lp[2] - MH[2]];
          if (p >= 0.18 && p < 0.34) {
            magPos = rel;
            magRot = MAG_TILT + 0.1 * sstep((p - 0.18) / 0.08);
          } else if (p >= 0.34 && p < 0.42) magVis = false;
          else if (p >= 0.42 && p < 0.62) {
            magPos = rel;
            magRot = MAG_TILT - 0.3 * (1 - sstep((p - 0.52) / 0.1));
          } else if (p >= 0.62 && p < 0.68)
            magPos = [MAG0[0], MAG0[1] + 0.004 * Math.sin(((p - 0.62) / 0.06) * Math.PI), MAG0[2]];
          // السلايد: لو مفتوح بيتفلت قبل آخر التعمير (الضغطة على زرار الإفلات)
          sz = locked ? TRAVEL * (1 - sstep((p - 0.84) / 0.05)) : 0;
        } else {
          // خارج التعمير: بيرجع بسرعة وبيرجع، ويفضل ورا لو الذخيرة خلصت
          A.t += dt;
          const back = sstep(A.t / 0.03),
            fwd = sstep((A.t - 0.03) / 0.07);
          sz = locked ? TRAVEL * back : TRAVEL * back * (1 - fwd);
        }

        gun.position.set(px, py, pz);
        gun.rotation.set(rx, ry, rz);
        R.slide.position.z = sz;
        R.mag.visible = magVis;
        R.mag.position.set(magPos[0], magPos[1], magPos[2]);
        R.mag.rotation.x = magRot;
        R.lh.position.set(lp[0], lp[1], lp[2]);

        const limb = (f, hp, el) => {
          const a = [hp[0], hp[1] - 0.02, hp[2] + 0.05],
            dx = el[0] - a[0],
            dyy = el[1] - a[1],
            dz = el[2] - a[2],
            len = Math.hypot(dx, dyy, dz);
          f.rotation.y = Math.atan2(dx, dz);
          f.rotation.x = -Math.asin(dyy / len);
          f.scale.z = len;
          f.position.set((a[0] + el[0]) / 2, (a[1] + el[1]) / 2, (a[2] + el[2]) / 2);
        };
        limb(R.lfore, lp, ELB_L);
        limb(R.rfore, R_HAND, ELB_R);
      },
    };
  })(),
);
