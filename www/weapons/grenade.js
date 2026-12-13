/* weapons/grenade.js — القنبلة اليدوية 💣
   كل حاجة تخص القنبلة هنا: المجسم · الرمية والفيزيا (قوس + ارتداد) · الفتيل والعدّاد · خط توقّع المسار · الانفجار.
   game.js بيعمل  GRN = GRENADE.create(GX)  وبعدين بيربط:  زرار 💣 ← GRN.down (إمساك = تصويب) / GRN.up (إفلات = رمي) ·
   كل فريم ← GRN.update(dt) ·  بداية المعركة ← GRN.clear().   عدد القنابل (gn) بيفضل في game.js (بيتملا من صناديق الذخيرة وعند الظهور).
   GX = واجهة بتدّيها game.js (الحالة المشتركة: st/dead/vm/gn/kick/pos/OM... + THREE وS وC وrc وboom). */
window.GRENADE = {
  create(X) {
    const { THREE, S, C, rc } = X;
    // ---- إعدادات (غيّر الأرقام دي لضبط القنبلة) ----
    const FUSE = 5; // ثواني الفتيل
    const RADIUS = 6; // نصف قطر الانفجار بالمتر
    const DMG = 5; // ضرر الانفجار (بيقل مع المسافة)
    const SPEED = 36; // سرعة الرمي (قبل التعديل كانت 17) — المدى ≈ 34م على مستوى النظر وأكتر لو بصيت لفوق
    const LIFT = 8; // دفعة لفوق عشان القوس
    const GRAV = 20; // الجاذبية
    const AIMN = 56; // أقصى عدد نقاط في خط التوقّع

    const GR = []; // القنابل الطايرة/الواقفة دلوقتي
    let aiming = 0;

    // ---- عدّاد الفتيل على الشاشة ----
    const el = document.createElement('div');
    el.id = 'gfz';
    el.style.cssText =
      'position:fixed;top:20%;left:50%;transform:translateX(-50%);z-index:30;pointer-events:none;display:none;font:bold 34px sans-serif;color:#ffd24a;text-shadow:0 2px 6px #000,0 0 14px #c22;text-align:center;direction:ltr';
    document.body.appendChild(el);

    // ---- المجسم ----
    const bodyG = new THREE.SphereGeometry(0.06, 12, 10),
      leverG = new THREE.BoxGeometry(0.016, 0.075, 0.012),
      ringG = new THREE.TorusGeometry(0.022, 0.004, 6, 12),
      capG = new THREE.CylinderGeometry(0.02, 0.024, 0.03, 10);
    const blastG = new THREE.RingGeometry(RADIUS - 0.12, RADIUS, 40); // حلقة الانفجار
    function makeModel() {
      const m = new THREE.Group(),
        bd = new THREE.Mesh(bodyG, new THREE.MeshPhongMaterial({ color: 0x3b4a2a, shininess: 40, emissive: 0 }));
      bd.scale.y = 1.2;
      m.add(bd);
      const cap = new THREE.Mesh(capG, new THREE.MeshPhongMaterial({ color: 0x8a8f94, shininess: 90 }));
      cap.position.y = 0.075;
      m.add(cap);
      const lv = new THREE.Mesh(leverG, new THREE.MeshPhongMaterial({ color: 0x9aa0a5 }));
      lv.position.set(0.03, 0.07, 0);
      m.add(lv);
      const rg = new THREE.Mesh(ringG, new THREE.MeshPhongMaterial({ color: 0xd9aa3a }));
      rg.position.set(-0.025, 0.09, 0);
      m.add(rg);
      m.userData.bd = bd;
      return m;
    }

    // ---- خط توقّع المسار ----
    const aimG = new THREE.BufferGeometry();
    aimG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(AIMN * 3), 3));
    const aimLine = new THREE.Line(
      aimG,
      new THREE.LineBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.95, depthTest: false }),
    );
    aimLine.frustumCulled = false;
    aimLine.renderOrder = 999;
    aimLine.visible = false;
    S.add(aimLine);
    const aimRing = new THREE.Mesh(
      blastG,
      new THREE.MeshBasicMaterial({
        color: 0xffd24a,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    aimRing.rotation.x = -Math.PI / 2;
    aimRing.visible = false;
    S.add(aimRing);

    // نقطة وسرعة بداية الرمية (نفس المعادلة للتوقّع وللرمية الفعلية)
    function launch() {
      const dir = C.getWorldDirection(new THREE.Vector3()),
        r = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      const p = C.position
        .clone()
        .addScaledVector(dir, 0.5)
        .addScaledVector(r, 0.22)
        .add(new THREE.Vector3(0, -0.28, 0));
      const v = dir.clone().multiplyScalar(SPEED);
      v.y += LIFT;
      return { p, v };
    }
    // الخط بيتحسب بنفس فيزيا الرمية لحد أول اصطدام، والحلقة بحجم الانفجار عند نقطة الوقوع (أحمر لو الانفجار هيوصلك)
    function updateAim() {
      const on = aiming && X.st == 'play' && !X.dead && !X.vm && X.gn > 0;
      if (!on) {
        if (aiming && (X.st != 'play' || X.dead || X.vm)) aiming = 0;
        aimLine.visible = aimRing.visible = false;
        return;
      }
      const { p, v } = launch(),
        h = 1 / 30,
        a = aimG.attributes.position.array;
      let n = 1,
        end = null;
      a[0] = p.x;
      a[1] = p.y;
      a[2] = p.z;
      for (let i = 0; i < AIMN - 1; i++) {
        v.y -= GRAV * h;
        const o = p.clone(),
          d = v.clone().multiplyScalar(h),
          L = d.length();
        if (L > 1e-4) {
          rc.set(o, d.clone().normalize());
          rc.far = L + 0.07;
          const hit = rc.intersectObjects(X.OM)[0];
          rc.far = Infinity;
          if (hit && hit.face) {
            const nrm = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
            if (nrm.y < 0.6) {
              end = hit.point;
              a[n * 3] = end.x;
              a[n * 3 + 1] = end.y;
              a[n * 3 + 2] = end.z;
              n++;
              break;
            }
          }
        }
        p.add(d);
        if (p.y < 0.07) {
          p.y = 0.07;
          end = p;
        }
        a[n * 3] = p.x;
        a[n * 3 + 1] = p.y;
        a[n * 3 + 2] = p.z;
        n++;
        if (end) break;
      }
      if (!end) end = p;
      aimG.setDrawRange(0, n);
      aimG.attributes.position.needsUpdate = true;
      aimRing.position.set(end.x, 0.07, end.z);
      aimLine.visible = aimRing.visible = true;
      const col = Math.hypot(end.x - X.pos.x, end.z - X.pos.z) < RADIUS + 1 ? 0xff3a2a : 0xffd24a;
      aimLine.material.color.setHex(col);
      aimRing.material.color.setHex(col);
    }

    // ---- الزرار: إمساك = تصويب · إفلات = رمي ----
    function down() {
      if (X.st != 'play' || X.vm || X.gn <= 0 || X.dead) return;
      aiming = 1;
      window.SFX && SFX.pin();
    }
    function up() {
      if (!aiming) return;
      aiming = 0;
      aimLine.visible = aimRing.visible = false;
      if (X.st != 'play' || X.vm || X.gn <= 0 || X.dead) return;
      X.gn--;
      const { p, v } = launch(),
        m = makeModel();
      m.position.copy(p);
      S.add(m);
      const rg = new THREE.Mesh(
        blastG,
        new THREE.MeshBasicMaterial({
          color: 0xff3a2a,
          transparent: true,
          opacity: 0.4,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      rg.rotation.x = -Math.PI / 2;
      rg.visible = false;
      S.add(rg);
      GR.push({ m, rg, v, t: FUSE, sp: 9, rest: 0 });
      X.kick = -1.1;
      try {
        navigator.vibrate && navigator.vibrate(25);
      } catch (e) {}
    }

    // ---- كل فريم: فيزيا القنابل + الفتيل + الانفجار ----
    function update(dt) {
      updateAim();
      if (!GR.length) return;
      let soon = 1e9;
      const T = Date.now() / 1000;
      for (let i = GR.length - 1; i >= 0; i--) {
        const g = GR[i];
        g.t -= dt;
        if (!g.rest) {
          const n = 2,
            h = dt / n;
          for (let k = 0; k < n; k++) {
            g.v.y -= GRAV * h;
            const o = g.m.position.clone(),
              d = g.v.clone().multiplyScalar(h),
              L = d.length();
            if (L > 1e-4) {
              rc.set(o, d.clone().normalize());
              rc.far = L + 0.07;
              const hit = rc.intersectObjects(X.OM)[0];
              rc.far = Infinity;
              if (hit && hit.face) {
                const nrm = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
                if (nrm.y < 0.6) {
                  g.v.reflect(nrm).multiplyScalar(0.4);
                  g.m.position.copy(o);
                  continue;
                } // ارتداد من الحيطة
              }
            }
            g.m.position.add(d);
            if (g.m.position.y < 0.07) {
              // الأرض: ارتداد ثم احتكاك ثم سكون
              g.m.position.y = 0.07;
              if (g.v.y < -1.8) {
                g.v.y *= -0.42;
                g.v.x *= 0.7;
                g.v.z *= 0.7;
              } else {
                g.v.y = 0;
                const f = Math.max(0, 1 - 4 * h);
                g.v.x *= f;
                g.v.z *= f;
                if (Math.hypot(g.v.x, g.v.z) < 0.15) {
                  g.v.set(0, 0, 0);
                  g.rest = 1;
                }
              }
            }
          }
          g.m.rotation.x += g.sp * dt;
          g.m.rotation.z += g.sp * 0.6 * dt;
          if (g.rest) g.m.rotation.x *= 0.9;
        }
        const blink = g.t < 1.2 ? Math.sin(T * 28) > 0 : Math.sin(T * 9) > 0.6; // وميض الفتيل (أسرع في آخر 1.2 ثانية)
        g.m.userData.bd.material.emissive.setHex(blink ? 0x992211 : 0);
        g.rg.position.set(g.m.position.x, 0.05, g.m.position.z);
        g.rg.material.opacity = 0.25 + 0.2 * Math.sin(T * 8);
        g.rg.visible = g.t < 3;
        soon = Math.min(soon, g.t);
        if (g.t <= 0) {
          const p = g.m.position.clone();
          S.remove(g.m);
          S.remove(g.rg);
          GR.splice(i, 1);
          X.boom(p, { splash: RADIUS, dmg: DMG, nm: 'قنبلة' });
        }
      }
      if (GR.length) {
        el.style.display = 'block';
        el.textContent = '💣 ' + Math.max(0, soon).toFixed(1);
        el.style.color = soon < 2 ? '#ff4a3a' : '#ffd24a';
        el.style.transform = 'translateX(-50%) scale(' + (soon < 2 ? 1.15 + 0.1 * Math.sin(T * 20) : 1) + ')';
      } else el.style.display = 'none';
    }

    function clear() {
      for (const g of GR) {
        S.remove(g.m);
        S.remove(g.rg);
      }
      GR.length = 0;
      el.style.display = 'none';
      aiming = 0;
      aimLine.visible = aimRing.visible = false;
    }

    return { down, up, update, clear, active: GR, cfg: { FUSE, RADIUS, DMG, SPEED, LIFT, GRAV } };
  },
};
