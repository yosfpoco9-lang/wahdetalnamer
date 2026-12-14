/* weapons/knife.js — السكينة 🔪
   كل حاجة تخص السكينة هنا: المجسم · الضربة · المدى · الضرر · وقت الأنيميشن.
   game.js بيعمل  KN = KNIFE.create(GX)  وبعدين بيربط:  زرار 🔪 وحرف F ← KN.stab ·  كل فريم ← KN.update(dt) ·  بداية المعركة ← KN.reset().
   GX = واجهة بتدّيها game.js (الحالة المشتركة: st/dead/vm/cd/pos/yaw/E/OM... + THREE وgun وGM وbp وrc وdmgE). */
window.KNIFE = {
  create(X) {
    const { THREE, gun, GM, bp, $ } = X;
    // ---- إعدادات (غيّر الأرقام دي لضبط السكينة) ----
    const DMG = 9; // الضرر (العدو hp بتاعه 5 × مستوى الصعوبة)
    const RANGE = 2.6; // أقصى مسافة بالمتر
    const CONE = 0.55; // لازم العدو يبقى قدامك: cos الزاوية (0.55 ≈ 57° من كل ناحية)
    const COOLDOWN = 0.55; // ثواني بين طعنة والتانية
    const ANIM = 0.34; // مدة ظهور السكينة في اليد

    // ---- المجسم: سكينة قتال بنصل drop-point + واقي + مقبض ملفوف + إيد بجوانتي وكم ----
    const mat = (c, sh, sp) => new THREE.MeshPhongMaterial({ color: c, shininess: sh || 60, specular: sp === undefined ? 0x444444 : sp });
    const put = (p, geo, c, sh, x, y, z, sp) => {
      const m = new THREE.Mesh(geo, mat(c, sh, sp));
      m.position.set(x, y, z);
      p.add(m);
      return m;
    };
    const box = (p, w, h, d, x, y, z, c, sh) => put(p, new THREE.BoxGeometry(w, h, d), c, sh, x, y, z);
    // أسطوانة على محور z (r1 = الطرف الخلفي، r2 = الأمامي)
    const zcyl = (p, r1, r2, l, x, y, z, c, sh, seg) => {
      const m = put(p, new THREE.CylinderGeometry(r1, r2, l, seg || 14), c, sh, x, y, z);
      m.rotation.x = Math.PI / 2;
      return m;
    };
    const STEEL = 0xcdd2d6,
      EDGE = 0xf1f4f6,
      DARK = 0x2b2f33,
      GL = 0x15171a,
      SL = 0x2d3427;
    const KM = new THREE.Group();

    // النصل: مقطع جانبي (z للأمام ← y للأعلى) بيتسحب بسمك 0.008. الظهر مستقيم والبطن منحني والرأس drop-point
    const BLADE = [
      [0.055, 0.034], [0.28, 0.034], [0.31, 0.028], [0.335, 0.016], [0.362, 0.002],
      [0.34, -0.012], [0.3, -0.025], [0.25, -0.032], [0.18, -0.036], [0.1, -0.036], [0.055, -0.034],
    ];
    const EDGEP = [
      [0.1, -0.036], [0.18, -0.036], [0.25, -0.032], [0.3, -0.025], [0.34, -0.012], [0.362, 0.002],
      [0.35, -0.001], [0.3, -0.0125], [0.25, -0.019], [0.18, -0.023], [0.1, -0.023],
    ];
    const slab = (pts, th, c, sh, sp) => {
      const sh2 = new THREE.Shape();
      pts.forEach((q, k) => (k ? sh2.lineTo(q[0], q[1] * 0.78) : sh2.moveTo(q[0], q[1] * 0.78)));
      const geo = new THREE.ExtrudeGeometry(sh2, { depth: th, bevelEnabled: false });
      geo.translate(0, 0, -th / 2);
      geo.rotateY(Math.PI / 2);
      const m = new THREE.Mesh(geo, mat(c, sh, sp));
      KM.add(m);
      return m;
    };
    if (THREE.Shape && THREE.ExtrudeGeometry) {
      slab(BLADE, 0.008, STEEL, 150, 0xffffff).position.y = 0.005;
      slab(EDGEP, 0.0092, EDGE, 190, 0xffffff).position.y = 0.005; // سنّ النصل (مسنون)
    } else box(KM, 0.014, 0.075, 0.3, 0, 0.005, -0.21, STEEL, 140);
    box(KM, 0.0094, 0.006, 0.17, 0, 0.0165, -0.2, 0x7d838a, 80); // مجرى الدم (fuller)
    for (let k = 0; k < 6; k++) box(KM, 0.0094, 0.004, 0.007, 0, 0.0325, -0.075 - k * 0.016, 0x3a3f44, 40); // سنون الظهر
    box(KM, 0.0095, 0.016, 0.03, 0, 0.0, -0.05, DARK, 90); // ricasso

    // الواقي (guard) بأطراف مشطوفة
    box(KM, 0.064, 0.024, 0.014, 0, -0.005, -0.03, DARK, 90);
    box(KM, 0.012, 0.024, 0.014, 0.034, -0.005, -0.034, DARK, 90).rotation.y = 0.5;
    box(KM, 0.012, 0.024, 0.014, -0.034, -0.005, -0.034, DARK, 90).rotation.y = -0.5;
    box(KM, 0.03, 0.006, 0.02, 0, -0.022, -0.018, DARK, 90); // مسند الإصبع

    // المقبض: أسطوانة متدرّجة + لفّات حبل بالتبادل + غطا خلفي + كاسر زجاج
    zcyl(KM, 0.021, 0.018, 0.17, 0, -0.005, 0.055, 0x33241a, 20, 14);
    for (let k = 0; k < 10; k++) {
      const z = -0.02 + k * 0.0155,
        r = 0.018 + ((z + 0.03) / 0.17) * 0.003 + 0.0007;
      zcyl(KM, r, r, 0.008, 0, -0.005, z, k % 2 ? 0x4a3523 : 0x1a120b, 10, 14);
    }
    zcyl(KM, 0.0235, 0.0215, 0.012, 0, -0.005, 0.146, DARK, 90, 14);
    zcyl(KM, 0.003, 0.009, 0.014, 0, -0.005, 0.158, 0x3a3f44, 80, 10);

    // الإيد (جوانتي) ماسكة المقبض + الكم
    const palm = put(KM, new THREE.SphereGeometry(0.04, 12, 9), GL, 30, 0, -0.01, 0.075);
    palm.scale.x = 1.0;
    palm.scale.y = 0.78;
    palm.scale.z = 1.35;
    for (let f = 0; f < 4; f++) {
      const fz = 0.035 + f * 0.027;
      const fg = put(KM, new THREE.CylinderGeometry(0.0105, 0.0105, 0.074, 10), GL, 30, 0, 0.022, fz);
      fg.rotation.z = Math.PI / 2;
      put(KM, new THREE.SphereGeometry(0.0108, 8, 6), GL, 30, 0.037, 0.022, fz);
      put(KM, new THREE.SphereGeometry(0.0108, 8, 6), GL, 30, -0.037, 0.022, fz);
    }
    const thumb = zcyl(KM, 0.012, 0.0095, 0.07, -0.032, 0.016, 0.02, GL, 30, 8);
    thumb.rotation.x = Math.PI / 2 + 0.2;
    thumb.rotation.y = -0.28;
    // الكم: مجموعة بتتمدّد من الإيد للكوع (المحور z، الطول بالـscale)
    const arm = new THREE.Group();
    {
      const a = [0, -0.03, 0.125],
        el = [0.12, -0.3, 0.75],
        dx = el[0] - a[0],
        dy = el[1] - a[1],
        dz = el[2] - a[2],
        len = Math.hypot(dx, dy, dz);
      arm.rotation.order = 'YXZ';
      arm.rotation.y = Math.atan2(dx, dz);
      arm.rotation.x = -Math.asin(dy / len);
      arm.scale.z = len;
      arm.position.set((a[0] + el[0]) / 2, (a[1] + el[1]) / 2, (a[2] + el[2]) / 2);
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 1, 12), mat(SL, 10));
      sl.rotation.x = Math.PI / 2;
      arm.add(sl);
      KM.add(arm);
    }

    // وضع السكينة: [نقطة من الأنيميشن 0←1، x، y، z، لفّ x، لفّ y، لفّ z] — طلعة من تحت ← رفع ← طعنة سريعة ← رجوع
    const POSE = [
      [0, -0.02, -0.16, 0.0, 0.95, 0.1, 0.45],
      [0.2, -0.02, 0.03, 0.12, 0.6, 0.1, 0.25],
      [0.4, -0.08, -0.01, -0.27, -0.08, 0.12, 0],
      [0.62, -0.07, -0.015, -0.21, -0.02, 0.12, 0],
      [1, -0.05, -0.12, -0.02, 0.5, 0.1, 0.25],
    ];
    const sstep = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
    const pose = (u) => {
      let k = 1;
      while (k < POSE.length - 1 && u > POSE[k][0]) k++;
      const a = POSE[k - 1],
        b = POSE[k],
        f = sstep((u - a[0]) / (b[0] - a[0]));
      const v = a.slice(1).map((q, i) => q + (b[i + 1] - q) * f);
      KM.position.set(v[0], v[1], v[2]);
      KM.rotation.set(v[3], v[4], v[5]);
    };
    pose(1);
    KM.visible = false;
    gun.add(KM);

    let t = 0; // الوقت المتبقي للأنيميشن

    function stab() {
      if (X.st != 'play' || X.dead || X.vm || X.cd > 0) return;
      if (X.zoom) {
        X.zoom = 0;
        $('sc').style.display = 'none';
        gun.visible = true;
      }
      X.cd = COOLDOWN;
      t = ANIM;
      pose(0);
      X.kick = -1.5;
      GM.forEach((g) => (g.visible = false));
      KM.visible = true;
      // أقرب عدو قدامك في المدى وبدون حيطة بينكم
      const pos = X.pos,
        rc = X.rc,
        fx = -Math.sin(X.yaw),
        fz = -Math.cos(X.yaw);
      let best = null,
        bd = 1e9;
      for (const e of X.E) {
        const dx = e.g.position.x - pos.x,
          dz = e.g.position.z - pos.z,
          d = Math.hypot(dx, dz);
        if (d > RANGE || d >= bd || (dx * fx + dz * fz) / (d || 1) < CONE) continue;
        rc.set(new THREE.Vector3(pos.x, 1.2, pos.z), new THREE.Vector3(dx, 0, dz).normalize());
        const h = rc.intersectObjects(X.OM)[0];
        if (h && h.distance < d) continue;
        best = e;
        bd = d;
      }
      if (best) {
        X.dmgE(best, DMG, 0, 0, 'سكين');
        X.hitT = 0.15;
        $('hm').style.opacity = 1;
      }
    }
    function update(dt) {
      if (t > 0) {
        t -= dt;
        pose(1 - Math.max(t, 0) / ANIM);
        if (t <= 0) {
          KM.visible = false;
          GM.forEach((g, k) => (g.visible = k == X.w));
        }
      }
    }
    function reset() {
      t = 0;
      KM.visible = false;
    }

    return { stab, update, reset, model: KM, cfg: { DMG, RANGE, CONE, COOLDOWN, ANIM } };
  },
};
