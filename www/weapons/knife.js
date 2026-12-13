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

    // ---- المجسم ----
    const KM = new THREE.Group();
    bp(KM, 0.035, 0.05, 0.17, 0, -0.02, 0.06, 0x2a1d12, 20); // المقبض
    bp(KM, 0.075, 0.022, 0.03, 0, -0.01, -0.04, 0x8a8f94, 80); // الواقي
    bp(KM, 0.014, 0.075, 0.3, 0, 0.005, -0.21, 0xd5dade, 140); // النصل
    KM.rotation.set(0.15, 0.12, 0);
    KM.position.set(-0.05, -0.02, -0.1);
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
