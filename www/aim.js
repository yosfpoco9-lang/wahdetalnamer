/* aim.js — مساعدة التصويب للموبايل (بتتظبط من الإعدادات: CFG.aim = 0 مقفولة · 1 خفيفة · 2 قوية)
   • تبطيء (friction): لما عدو يبقى قريب من نص الشاشة، حساسية الكاميرا بتقل (AIM.f) فيسهل تثبّت عليه.
   • سحب: وإنت بتضرب (أو لسه ضارب من أقل من 0.3 ث، عشان القناصة والمسدس) الكاميرا بتتحرك ناحية العدو — حتى وإنت مقرّب بالمنظار.
   • الكروسهير بيتوهّج لما المساعدة ماسكة هدف، عشان تعرف إنها شغالة.
   العدو لازم يكون ظاهر (مفيش حاجة بينكم) — بنفحص كل 0.1 ثانية بس عشان الأداء. */
(function () {
  'use strict';
  const CONE = [0, 7, 11],
    SLOW = [1, 0.5, 0.32],
    PULL = [0, 1.6, 4.5],
    ZK = 0.5; // نصف قُطر المخروط بالدرجات (+ حجم الجسم حسب المسافة) · معامل التبطيء · سرعة السحب · نسبة السحب وقت المنظار
  const A = { f: 1, tgt: null, t: 0, fire: 0, glow: false };
  const DEG = 180 / Math.PI;
  const wrap = (a) => {
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    return a;
  };

  function pick() {
    const lv = CFG.aim | 0;
    let best = null,
      bd = 1e9;
    if (!lv || (typeof vm != 'undefined' && vm)) return null;
    const fw = C.getWorldDirection(new THREE.Vector3()),
      o = C.position,
      prev = A.tgt && A.tgt.e;
    for (const e of E) {
      if (!e || e.veh || !e.g) continue;
      const tx = e.g.position.x - o.x,
        ty = e.g.position.y + 1.3 - o.y,
        tz = e.g.position.z - o.z,
        d = Math.hypot(tx, ty, tz);
      if (d < 1.5 || d > 140) continue;
      const dot = (tx * fw.x + ty * fw.y + tz * fw.z) / d;
      // المخروط = قيمة المستوى + حجم جسم العدو من بعيده (القريب بيبان كبير فمخروطه أوسع)
      const ang = Math.acos(Math.min(1, dot)),
        lim = ((CONE[lv] + Math.atan(0.5 / d) * DEG) * Math.PI) / 180;
      if (ang > lim) continue;
      const sc = e === prev ? ang * 0.6 : ang; // بيفضّل الهدف الحالي عشان ما يتنططش بين اتنين
      if (sc < bd) {
        bd = sc;
        best = { e, d, tx, ty, tz };
      }
    }
    if (!best) return null;
    rc.set(o.clone(), new THREE.Vector3(best.tx, best.ty, best.tz).normalize());
    const h = rc.intersectObjects(OM)[0];
    return h && h.distance < best.d - 0.5 ? null : best; // في حاجة بينكم
  }

  function glow(on) {
    if (on === A.glow) return;
    A.glow = on;
    const c = document.getElementById('cx');
    if (c) c.style.filter = on ? 'drop-shadow(0 0 4px #ff3b3b) brightness(1.5)' : '';
  }

  function tick(dt) {
    A.t -= dt;
    if (A.t <= 0) {
      A.t = 0.1;
      A.tgt = st == 'play' && !dead ? pick() : null;
    }
    const lv = CFG.aim | 0,
      g = A.tgt;
    if (!lv || !g || !g.e.g || (typeof E != 'undefined' && !E.includes(g.e))) {
      A.tgt = null;
      A.f = 1;
      glow(false);
      return;
    }
    A.f = SLOW[lv];
    glow(true);
    if (fireHeld) A.fire = 0.3;
    else A.fire -= dt;
    if (PULL[lv] && A.fire > 0) {
      const e = g.e.g.position,
        dx = e.x - pos.x,
        dz = e.z - pos.z,
        hd = Math.hypot(dx, dz) || 1;
      const yT = Math.atan2(-dx, -dz),
        pT = Math.atan2(e.y + 1.3 - C.position.y, hd),
        k = Math.min(1, dt * PULL[lv] * (zoom ? ZK : 1));
      yaw += wrap(yT - yaw) * k;
      pitch = Math.max(-1.3, Math.min(1.3, pitch + (pT - pitch) * k));
    }
  }
  window.AIM = {
    get f() {
      return A.f;
    },
    tick,
    _s: A,
  };
})();
