/* aim.js — مساعدة التصويب للموبايل (بتتظبط من الإعدادات: CFG.aim = 0 مقفولة · 1 خفيفة · 2 قوية)
   • تبطيء (friction): لما عدو يبقى قريب من نص الشاشة، حساسية الكاميرا بتقل (AIM.f) فيسهل تثبّت عليه.
   • سحب خفيف (للقوية بس): وإنت ماسك الضرب بتتحرك الكاميرا شوية ناحية العدو.
   العدو لازم يكون ظاهر (مفيش حاجة بينكم) — بنفحص كل 0.1 ثانية بس عشان الأداء. */
(function () {
  'use strict';
  const CONE = [0, 4.5, 7], SLOW = [1, .55, .4], PULL = [0, 0, 2.2];   // نصف قُطر المخروط بالدرجات · معامل التبطيء · سرعة السحب
  const A = { f: 1, tgt: null, t: 0 };
  const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a };

  function pick() {
    const lv = CFG.aim | 0; let best = null, bd = 1e9;
    if (!lv || (typeof vm != 'undefined' && vm)) return null;
    const fw = C.getWorldDirection(new THREE.Vector3()), o = C.position, cone = Math.cos(CONE[lv] * Math.PI / 180) ;
    for (const e of E) {
      if (!e || e.veh || !e.g) continue;
      const tx = e.g.position.x - o.x, ty = e.g.position.y + 1.3 - o.y, tz = e.g.position.z - o.z, d = Math.hypot(tx, ty, tz);
      if (d < 1.5 || d > 140) continue;
      const dot = (tx * fw.x + ty * fw.y + tz * fw.z) / d;
      if (dot < cone) continue;
      // العدو بعيد = مخروط أضيق شوية (عشان ما يسحبش على أهداف بعيدة جدًا من غير قصد)
      const ang = Math.acos(Math.min(1, dot));
      if (ang < bd) { bd = ang; best = { e, d, tx, ty, tz } }
    }
    if (!best) return null;
    rc.set(o.clone(), new THREE.Vector3(best.tx, best.ty, best.tz).normalize());
    const h = rc.intersectObjects(OM)[0];
    return h && h.distance < best.d - .5 ? null : best;      // في حاجة بينكم
  }

  function tick(dt) {
    A.t -= dt;
    if (A.t <= 0) { A.t = .1; A.tgt = (st == 'play' && !dead) ? pick() : null }
    const lv = CFG.aim | 0, g = A.tgt;
    if (!lv || !g || !g.e.g || (typeof E != 'undefined' && !E.includes(g.e))) { A.tgt = null; A.f = 1; return }
    A.f = SLOW[lv];
    if (PULL[lv] && fireHeld && !zoom) {
      const e = g.e.g.position, dx = e.x - pos.x, dz = e.z - pos.z, hd = Math.hypot(dx, dz) || 1;
      const yT = Math.atan2(-dx, -dz), pT = Math.atan2(e.y + 1.3 - C.position.y, hd), k = Math.min(1, dt * PULL[lv]);
      yaw += wrap(yT - yaw) * k; pitch += (pT - pitch) * k;
    }
  }
  window.AIM = { get f() { return A.f }, tick, _s: A };
})();
