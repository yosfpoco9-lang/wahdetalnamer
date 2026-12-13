/* desert.js — خريطة الصحرا (300×300 متر): تلال + جبال + العربيتين
   بتتحمّل بعد game.js وبتضيف نفسها للخرايط (MPS.desert) من غير ما تغيّر باقي الخرايط.
   الخريطة بتتبني أول مرة بس لما اللاعب يختارها (عشان باقي الخرايط ما تتأثرش في التحميل). */
(function () {
  const T = THREE,
    PI = Math.PI,
    HB = 150; // HB = نص عرض الخريطة → 300×300
  const A0 = [-95, 95],
    E0 = [95, -95]; // قاعدتك وقاعدة العدو
  const POND = [
    [62, -88, 9],
    [-62, 88, 7],
  ]; // الواحات (x, z, نصف القطر)
  let built = false,
    G = null;
  const OBd = [],
    OMd = [],
    PRP = []; // صناديق التصادم، مجسمات الرصاص، عناصر ليها ظل تلامس

  const rg = (() => {
    let a = 90210;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
  const rr = (a, b) => a + rg() * (b - a);

  /* ---------- تلال وجبال: شكل رياضي واحد بيتبني منه المجسم وصناديق التصادم ---------- */
  const lfG = (f, th) =>
    1 + 0.14 * Math.sin(th * 3 + f.p2) + 0.09 * Math.sin(th * 5 + f.p3) + 0.05 * Math.sin(th * 8 + f.p1);
  const lfH = (f, t, th) => {
    if (t >= 1) return 0;
    if (f.k === 'hill')
      return f.h * Math.pow(1 - t * t, 1.35) * (1 + 0.1 * Math.sin(th * 3 + f.p1) + 0.06 * Math.sin(th * 5 + f.p2));
    return (
      f.h *
      Math.pow(1 - t, 1.18) *
      (1 +
        0.2 * Math.sin(th * 4 + f.p1 + t * 2.5) +
        0.13 * Math.sin(th * 7 + f.p2 - t * 3) +
        0.07 * Math.sin(th * 13 + f.p3)) *
      (1 + 0.25 * Math.exp(-t * t * 14))
    );
  };
  const mkLf = (k, x, z, rx, rz, h, r) => ({
    k,
    x,
    z,
    rx,
    rz,
    h,
    r: r || 0,
    p1: rg() * 6.28,
    p2: rg() * 6.28,
    p3: rg() * 6.28,
  });
  const lfAt = (f, x, z) => {
    // ارتفاع التلّ/الجبل عند نقطة في العالم
    const dx = x - f.x,
      dz = z - f.z,
      c = Math.cos(f.r),
      s = Math.sin(f.r),
      nx = (dx * c + dz * s) / f.rx,
      nz = (-dx * s + dz * c) / f.rz;
    const th = Math.atan2(nz, nx);
    return lfH(f, Math.hypot(nx, nz) / lfG(f, th), th);
  };
  const cc1 = new T.Color(),
    cc2 = new T.Color();
  function lfColor(f, y, th) {
    const q = Math.min(1, y / f.h),
      bd = 0.5 + 0.5 * Math.sin(y * (f.k === 'hill' ? 0.8 : 0.5) + th * 2 + f.p1);
    if (f.k === 'hill') {
      cc1.setHex(0xd2ad70);
      cc2.setHex(0xa57c4c);
      cc1.lerp(cc2, Math.min(1, 0.2 + q * 0.5 + bd * 0.25));
    } else {
      cc1.setHex(0xc79e66);
      cc2.setHex(0x8f694a);
      cc1.lerp(cc2, Math.min(1, q * 1.1 + bd * 0.2));
      if (q > 0.7) {
        cc2.setHex(0x7e6e68);
        cc1.lerp(cc2, Math.min(1, (q - 0.7) * 2.8));
      }
    }
    return cc1;
  }
  // يرجّع مصفوفات (مواضع/عمودي/ألوان) جاهزة للدمج — smooth: تلال ناعمة، غير كده جبال بوجوه حادة
  function lfArrays(f, NR, NS, smooth) {
    const V = [],
      Cl = [],
      c = Math.cos(f.r),
      s = Math.sin(f.r);
    const vx = (i, j) => (i ? 1 + (i - 1) * NS + (j % NS) : 0);
    const addV = (t, th) => {
      const g = lfG(f, th),
        u = f.rx * g * t * Math.cos(th),
        v = f.rz * g * t * Math.sin(th);
      let y = lfH(f, t, th);
      if (t > 0 && t < 1) y = Math.max(0, y * (1 + (rg() - 0.5) * (smooth ? 0.03 : 0.12)));
      V.push(f.x + u * c - v * s, y, f.z + u * s + v * c);
      const k = lfColor(f, y, th);
      Cl.push(k.r, k.g, k.b);
    };
    addV(0, 0);
    for (let i = 1; i <= NR; i++) for (let j = 0; j < NS; j++) addV(i / NR, (j / NS) * 6.2832);
    const tri = [];
    for (let j = 0; j < NS; j++) {
      tri.push(0, vx(1, j), vx(1, j + 1));
      for (let i = 1; i < NR; i++) {
        const a = vx(i, j),
          b = vx(i + 1, j),
          cq = vx(i + 1, j + 1),
          d = vx(i, j + 1);
        tri.push(a, b, cq, a, cq, d);
      }
    }
    const cr = (a, b, d) => {
      const ux = V[b * 3] - V[a * 3],
        uy = V[b * 3 + 1] - V[a * 3 + 1],
        uz = V[b * 3 + 2] - V[a * 3 + 2],
        wx = V[d * 3] - V[a * 3],
        wy = V[d * 3 + 1] - V[a * 3 + 1],
        wz = V[d * 3 + 2] - V[a * 3 + 2];
      return [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    };
    const VN = new Array(V.length).fill(0),
      FN = [];
    for (let q = 0; q < tri.length; q += 3) {
      let a = tri[q],
        b = tri[q + 1],
        d = tri[q + 2],
        n = cr(a, b, d);
      if (n[1] < 0) {
        const tmp = b;
        b = d;
        d = tmp;
        n = [-n[0], -n[1], -n[2]];
      } // نخلّي الوش لفوق
      tri[q + 1] = b;
      tri[q + 2] = d;
      FN.push(n);
      for (const v of [a, b, d]) {
        VN[v * 3] += n[0];
        VN[v * 3 + 1] += n[1];
        VN[v * 3 + 2] += n[2];
      }
    }
    const P = [],
      N = [],
      Co = [],
      nz = (x, y, z) => {
        const l = Math.hypot(x, y, z) || 1;
        return [x / l, y / l, z / l];
      };
    for (let q = 0; q < tri.length; q += 3)
      for (let k = 0; k < 3; k++) {
        const v = tri[q + k];
        P.push(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]);
        Co.push(Cl[v * 3], Cl[v * 3 + 1], Cl[v * 3 + 2]);
        const n = smooth ? nz(VN[v * 3], VN[v * 3 + 1], VN[v * 3 + 2]) : nz(...FN[q / 3]);
        N.push(n[0], n[1], n[2]);
      }
    return { P, N, C: Co };
  }
  const toGeo = (o) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(o.P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(o.N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(o.C, 3));
    return g;
  };
  // صناديق تصادم على شكل شرايح: كل شريحة 3م عرضها حسب امتداد التلّ في الصف ده
  function lfBoxes(f, minH) {
    const ext = Math.max(f.rx, f.rz) * 1.32,
      st = 3,
      out = [];
    for (let zz = f.z - ext; zz < f.z + ext; zz += st) {
      if (Math.abs(zz) > HB + 6) continue;
      let lo = 1e9,
        hi = -1e9;
      for (const zs of [0.1, st / 2, st - 0.1])
        for (let xx = f.x - ext; xx <= f.x + ext; xx += 2)
          if (lfAt(f, xx, zz + zs) > minH) {
            if (xx < lo) lo = xx;
            if (xx > hi) hi = xx;
          }
      if (hi >= lo) out.push({ x: (lo + hi) / 2, z: zz + st / 2, hx: (hi - lo) / 2 + 1.2, hz: st / 2 + 0.15, t: 1 });
    }
    return out;
  }

  /* ---------- أماكن حرة (لتوزيع الصخور والنباتات) ---------- */
  const SOLID = [];
  const nearLf = (x, z, m) =>
    SOLID.some(
      (f) =>
        lfAt(f, x, z) > 0.05 ||
        lfAt(f, x + m, z) > 0.05 ||
        lfAt(f, x - m, z) > 0.05 ||
        lfAt(f, x, z + m) > 0.05 ||
        lfAt(f, x, z - m) > 0.05,
    );
  const roadD = (x, z) => Math.abs(x + z) / 1.4142;
  function okAt(x, z, m, roadW) {
    if (Math.abs(x) > HB - 6 || Math.abs(z) > HB - 6) return false;
    if (Math.hypot(x - A0[0], z - A0[1]) < 22 || Math.hypot(x - E0[0], z - E0[1]) < 22) return false;
    if (roadW && roadD(x, z) < roadW) return false;
    if (POND.some((p) => Math.hypot(x - p[0], z - p[1]) < p[2] + m + 3)) return false;
    if (OBd.some((b) => Math.abs(x - b.x) < b.hx + m && Math.abs(z - b.z) < b.hz + m)) return false;
    return !nearLf(x, z, m + 2);
  }

  /* ---------- الخامات ---------- */
  const wallMs = {};
  const wallMat = (rep) =>
    wallMs[rep] ||
    (wallMs[rep] = (() => {
      const t = cvt(128, 128, (x) => {
        x.fillStyle = '#cfae82';
        x.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 700; i++) {
          x.fillStyle = 'rgba(' + (i % 2 ? '255,240,210' : '90,64,38') + ',' + rg() * 0.1 + ')';
          x.fillRect(rg() * 128, rg() * 128, 2 + rg() * 5, 1 + rg() * 3);
        }
        x.fillStyle = 'rgba(80,56,34,.18)';
        x.fillRect(0, 96, 128, 32);
        for (const k of [16, 84]) {
          x.fillStyle = '#4b3a2a';
          x.fillRect(k, 30, 28, 40);
          x.strokeStyle = '#ead7ae';
          x.lineWidth = 3;
          x.strokeRect(k - 1.5, 28.5, 31, 43);
        }
      });
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(rep, 1);
      return new T.MeshLambertMaterial({ map: t });
    })());

  /* ---------- بناء الخريطة ---------- */
  function build() {
    built = true;
    G = new T.Group();
    G.visible = false;
    S.add(G);

    // الأرض الرملية + بقع + طريق ترابي بين القاعدتين
    const sandT = cvt(256, 256, (x) => {
      x.fillStyle = '#d6b67c';
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9000; i++) {
        x.fillStyle = 'rgba(' + (i % 2 ? '255,238,200' : '120,88,50') + ',' + rg() * 0.09 + ')';
        x.fillRect(rg() * 256, rg() * 256, 1 + rg() * 3, 1 + rg() * 2);
      }
      x.strokeStyle = 'rgba(120,90,50,.10)';
      x.lineWidth = 1.2;
      for (let i = 0; i < 14; i++) {
        const y0 = rg() * 256;
        x.beginPath();
        x.moveTo(0, y0);
        for (let k = 0; k <= 256; k += 16) x.lineTo(k, y0 + Math.sin((k / 256) * 6.2832 * 2 + i) * 3);
        x.stroke();
      }
    });
    sandT.wrapS = sandT.wrapT = T.RepeatWrapping;
    sandT.repeat.set(80, 80);
    const gnd = new T.Mesh(new T.PlaneGeometry(1400, 1400), new T.MeshLambertMaterial({ map: sandT }));
    gnd.rotation.x = -PI / 2;
    gnd.receiveShadow = true;
    G.add(gnd);
    G.add(decalPlane(330, 0.012, 3, '150,108,58'));
    const rdT = cvt(64, 256, (x) => {
      const g = x.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0, 'rgba(120,92,56,0)');
      g.addColorStop(0.25, 'rgba(120,92,56,.5)');
      g.addColorStop(0.75, 'rgba(120,92,56,.5)');
      g.addColorStop(1, 'rgba(120,92,56,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 256);
      x.fillStyle = 'rgba(60,42,24,.22)';
      x.fillRect(18, 0, 5, 256);
      x.fillRect(41, 0, 5, 256);
      for (let i = 0; i < 260; i++) {
        x.fillStyle = 'rgba(255,235,200,' + rg() * 0.1 + ')';
        x.fillRect(rg() * 64, rg() * 256, 2, 2);
      }
    });
    rdT.wrapS = rdT.wrapT = T.RepeatWrapping;
    rdT.repeat.set(1, 24);
    const road = new T.Mesh(
      new T.PlaneGeometry(10, 330),
      new T.MeshLambertMaterial({
        map: rdT,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
    );
    road.rotation.set(-PI / 2, -PI / 4, 0, 'YXZ');
    road.position.y = 0.02;
    road.receiveShadow = true;
    road.renderOrder = 2;
    G.add(road);

    // التلال (مجسّم ناعم + تصادم) والجبال الكبيرة جوه الحدود
    const lfMat = new T.MeshLambertMaterial({ vertexColors: true });
    const addLf = (f, NR, NS, smooth, cast) => {
      const m = new T.Mesh(toGeo(lfArrays(f, NR, NS, smooth)), lfMat);
      m.position.y = -0.05;
      m.castShadow = cast;
      m.receiveShadow = true;
      G.add(m);
      OMd.push(m);
      OBd.push(...lfBoxes(f, smooth ? 1.3 : 1.6));
      SOLID.push(f);
    };
    [
      [-72, 16, 24, 17, 9, 0.5],
      [58, 40, 21, 25, 10, -0.3],
      [-28, -72, 27, 18, 8, 0.2],
      [80, -20, 19, 22, 9, 0.9],
      [-96, -36, 17, 21, 7, 0],
      [28, 104, 25, 17, 9, 1.2],
      [-30, 72, 13, 11, 6, 0.4],
    ].forEach((q) => addLf(mkLf('hill', q[0], q[1], q[2], q[3], q[4], q[5]), 9, 26, true, true));
    [
      [-120, -112, 38, 34, 44, 0.3],
      [120, 118, 36, 36, 40, -0.5],
      [0, -132, 58, 16, 30, 0.05],
      [-136, 8, 14, 46, 32, 0],
      [138, 6, 14, 44, 34, 0.1],
      [4, 136, 52, 14, 30, 0],
    ].forEach((q) => addLf(mkLf('mtn', q[0], q[1], q[2], q[3], q[4], q[5]), 10, 28, false, false));

    // جبال الخلفية (شكل بس، برّه الحدود) — مدموجة في مجسّم واحد
    const ring = { P: [], N: [], C: [] };
    const addRing = (n, rxA, rxB, rzA, rzB, hA, hB, gapA, gapB) => {
      for (let i = 0; i < n; i++) {
        const th = ((i + rg() * 0.6) / n) * 6.2832,
          rx = rr(rxA, rxB),
          rz = rr(rzA, rzB),
          h = rr(hA, hB);
        const d =
          HB / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th))) + Math.max(rx, rz) * 1.3 + rr(gapA, gapB);
        const a = lfArrays(mkLf('mtn', Math.cos(th) * d, Math.sin(th) * d, rx, rz, h, rg() * 3), 8, 24, false);
        for (const k of ['P', 'N', 'C']) for (const v of a[k]) ring[k].push(v);
      }
    };
    addRing(20, 38, 56, 30, 46, 40, 70, 8, 30);
    addRing(16, 70, 100, 50, 80, 60, 100, 60, 110);
    const rm = new T.Mesh(toGeo(ring), lfMat);
    rm.position.y = -0.05;
    G.add(rm);

    /* ---- عناصر مساعدة للمباني والتحصينات ---- */
    const box = (w, h, d, x, z, mt, o) => {
      o = o || {};
      if (mt && mt.userData && mt.userData.ct) mt = MD.ctA(mt.userData.ct, w > d);
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mt);
      m.position.set(x, (o.y || 0) + h / 2, z);
      m.castShadow = m.receiveShadow = true;
      G.add(m);
      OMd.push(m);
      if (!o.nc) {
        const b = { x, z, hx: w / 2 + 0.1, hz: d / 2 + 0.1, h: (o.y || 0) + h };
        OBd.push(b);
        if (b.hx >= 0.6 && b.hz >= 0.6) PRP.push(b);
      }
      return m;
    };
    const roofM = mat(0xa89270),
      sbM = mat(0xb39a6a),
      wdM = mat(0x6e5a3e);
    const house = (x, z, w, d, h) => {
      const mx = wallMat(Math.max(1, Math.round(d / 4.5))),
        mz = wallMat(Math.max(1, Math.round(w / 4.5)));
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), [mx, mx, roofM, roofM, mz, mz]);
      m.position.set(x, h / 2, z);
      m.castShadow = m.receiveShadow = true;
      G.add(m);
      OMd.push(m);
      const b = { x, z, hx: w / 2 + 0.1, hz: d / 2 + 0.1, h };
      OBd.push(b);
      PRP.push(b);
      box(w + 0.5, 0.45, d + 0.5, x, z, roofM, { y: h, nc: 1 });
    };
    const tent = (x, z, col) => {
      const m = new T.Mesh(new T.ConeGeometry(3.4, 2.9, 4), mat(col));
      m.rotation.y = PI / 4;
      m.position.set(x, 1.45, z);
      m.castShadow = m.receiveShadow = true;
      G.add(m);
      OMd.push(m);
      const b = { x, z, hx: 2, hz: 2 };
      OBd.push(b);
      PRP.push(b);
    };
    const tower = (x, z) => {
      [
        [-2, -2],
        [2, -2],
        [-2, 2],
        [2, 2],
      ].forEach((p) => {
        box(0.6, 9, 0.6, x + p[0], z + p[1], wdM, { nc: 1 });
        OBd.push({ x: x + p[0], z: z + p[1], hx: 0.7, hz: 0.7 });
      });
      box(5.6, 0.4, 5.6, x, z, wdM, { y: 9, nc: 1 });
      box(6.2, 0.3, 6.2, x, z, mat(0x4d4a40), { y: 12.4, nc: 1 });
      [
        [-2.7, 0, 0.2, 5.6],
        [2.7, 0, 0.2, 5.6],
        [0, -2.7, 5.6, 0.2],
        [0, 2.7, 5.6, 0.2],
      ].forEach((r) => box(r[2], 1, r[3], x + r[0], z + r[1], wdM, { y: 9.4, nc: 1 }));
      [
        [-2.6, -2.6],
        [2.6, -2.6],
        [-2.6, 2.6],
        [2.6, 2.6],
      ].forEach((p) => box(0.25, 3, 0.25, x + p[0], z + p[1], wdM, { y: 9.4, nc: 1 }));
    };
    const barrelIt = [],
      barrelCol = [0x9b3a28, 0x3f5a73, 0x55603a, 0x7a7d80];
    const barrels = (x, z, n) => {
      for (let i = 0; i < n; i++) {
        const bx = x + (i % 3) * 1.05,
          bz = z + Math.floor(i / 3) * 1.05;
        barrelIt.push([new T.CylinderGeometry(0.42, 0.42, 1.05, 10), barrelCol[i % 4], bx, 0.52, bz]);
        OBd.push({ x: bx, z: bz, hx: 0.82, hz: 0.82, h: 1.05 });
      }
    };
    const sand = (x, z, w, d) => box(w, 1.2, d, x, z, sbM);

    // القاعدتين (نفس التصميم مقلوب): فاضيين حوالين نقطة الظهور
    const base = (sg) => {
      const X = (dx, dz) => [(A0[0] + dx) * sg, (A0[1] + dz) * sg];
      [
        [26, 10, 0x6c7048],
        [27, -10, 0xb3a57a],
        [-24, -16, 0x6c7048],
      ].forEach((q) => {
        const p = X(q[0], q[1]);
        tent(p[0], p[1], q[2]);
      });
      [
        [16, -9, 1.2, 8],
        [16, 9, 1.2, 8],
        [-2, -20, 8, 1.2],
      ].forEach((q) => {
        const p = X(q[0], q[1]);
        sand(p[0], p[1], q[2], q[3]);
      });
      {
        const p = X(-20, 18);
        barrels(p[0], p[1], 5);
      }
      {
        const p = X(-22, 4);
        box(1.5, 1.5, 1.5, p[0], p[1], crM);
        box(1.5, 1.5, 1.5, p[0] + 1.6 * sg, p[1], crM);
        box(1.5, 1.5, 1.5, p[0] + 0.8 * sg, p[1], crM, { y: 1.5, nc: 1 });
      }
      {
        const p = X(10, -22);
        box(5, 1.4, 1.2, p[0], p[1], cnM);
      }
    };
    base(1);
    base(-1);
    // البلد في النص على الطريق
    [
      [-22, -4, 9, 8, 5.2],
      [-14, -22, 8, 8, 4.6],
      [22, 6, 9, 8, 5],
      [14, 22, 8, 9, 5.6],
      [-10, 26, 10, 7, 4.4],
      [10, -26, 10, 7, 4.4],
      [36, -12, 8, 8, 5],
      [-36, 12, 8, 8, 5],
    ].forEach((q) => house(q[0], q[1], q[2], q[3], q[4]));
    barrels(-9, -9, 6);
    box(1.5, 1.5, 1.5, 9, 8, crM);
    box(1.5, 1.5, 1.5, 10.6, 8, crM);
    [
      [-14, 10, 7, 1.2],
      [12, -12, 7, 1.2],
      [13, 14, 1.2, 6],
      [-13, -14, 1.2, 6],
    ].forEach((q) => sand(q[0], q[1], q[2], q[3]));
    tower(20, -34);
    tower(-20, 34);
    // نقطة تفتيش: حاويات + كتل خرسانة جنب الطريق
    [
      [-46, 42, 0x3f7f4a],
      [46, -42, 0xb2432a],
    ].forEach((q) => {
      box(6, 2.6, 2.4, q[0], q[1], ctn(q[2]));
      box(6, 2.6, 2.4, q[0] + 7, q[1] - 7, ctn(0x7a7f86));
    });
    [
      [-30, -40],
      [30, 40],
      [-56, 62],
      [56, -62],
    ].forEach((q) => box(5, 1.4, 1.2, q[0], q[1], cnM));
    // طيارة مقاتلة مهجورة (معلم)
    {
      const g = MD.fighter();
      g.position.set(104, 0, 50);
      g.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          OMd.push(o);
        }
      });
      G.add(g);
      OBd.push(...fjOB(104, 50));
    }

    // الواحات: بركة + نخيل
    const palmIt = [];
    const palm = (px, pz) => {
      palmIt.push([new T.CylinderGeometry(0.16, 0.3, 6, 6).translate(0, 3, 0), 0x7a5a38, px, 0, pz]);
      for (let i = 0; i < 7; i++)
        palmIt.push([
          new T.BoxGeometry(0.5, 0.05, 3.6)
            .translate(0, 0, 1.8)
            .rotateX(0.55)
            .rotateY((i / 7) * 6.2832)
            .translate(0, 6, 0),
          0x4f7d34,
          px,
          0,
          pz,
        ]);
      OBd.push({ x: px, z: pz, hx: 0.45, hz: 0.45 });
    };
    POND.forEach((p) => {
      const w = new T.Mesh(
        new T.CircleGeometry(p[2], 28),
        new T.MeshPhongMaterial({
          color: 0x2f8aa0,
          transparent: true,
          opacity: 0.88,
          shininess: 120,
          specular: 0xbfe8f0,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        }),
      );
      w.rotation.x = -PI / 2;
      w.position.set(p[0], 0.04, p[1]);
      w.renderOrder = 2;
      G.add(w);
      const rg2 = new T.Mesh(
        new T.RingGeometry(p[2], p[2] + 3.2, 28),
        new T.MeshLambertMaterial({
          color: 0x6f8a4a,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      rg2.rotation.x = -PI / 2;
      rg2.position.set(p[0], 0.03, p[1]);
      rg2.renderOrder = 1;
      G.add(rg2);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283 + rg() * 0.5,
          d = p[2] + 1.5 + rg() * 3;
        palm(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d);
      }
    });

    // صخور متفرقة على شكل مجموعات
    const rockIt = [],
      ico = new T.IcosahedronGeometry(1, 0),
      rockCol = [0x9a8a78, 0x8a7a68, 0xa89880, 0x7c6e60];
    for (let c = 0, tries = 0; c < 16 && tries < 400; tries++) {
      const cx = rr(-HB + 14, HB - 14),
        cz = rr(-HB + 14, HB - 14);
      if (!okAt(cx, cz, 6, 8)) continue;
      c++;
      for (let k = 0, n = 3 + ((rg() * 4) | 0); k < n; k++) {
        const x = cx + rr(-8, 8),
          z = cz + rr(-8, 8),
          s = rr(0.9, 2.6);
        if (!okAt(x, z, s, 7)) continue;
        const rc = rockCol[(rg() * 4) | 0],
          ra = rg() * 3,
          rb = rg() * 6,
          rd = rg() * 3,
          sx = s * rr(0.9, 1.4),
          sy = s * rr(0.7, 1.1),
          sz = s * rr(0.9, 1.4);
        rockIt.push([ico, rc, x, s * 0.45, z, ra, rb, rd, sx, sy, sz]);
        OBd.push({ x, z, hx: Math.max(sx, sz) * 0.9, hz: Math.max(sx, sz) * 0.9, h: s });
      }
    }
    const mgm = (items, solid) => {
      const m = new T.Mesh(mgv(items), new T.MeshLambertMaterial({ vertexColors: true }));
      m.castShadow = true;
      G.add(m);
      if (solid) OMd.push(m);
    };
    mgm(palmIt, true);
    mgm(rockIt, true);
    mgm(barrelIt, true);

    // صبّار وشجيرات للزينة (من غير تصادم)
    const decoIt = [];
    for (let i = 0, tries = 0; i < 34 && tries < 300; tries++) {
      const x = rr(-HB + 8, HB - 8),
        z = rr(-HB + 8, HB - 8);
      if (!okAt(x, z, 1.5, 6)) continue;
      i++;
      const h = rr(1.6, 3),
        cl = rg() < 0.5 ? 0x4f7a3c : 0x5b8442,
        ry = rg() * 6.28;
      decoIt.push([new T.CylinderGeometry(0.24, 0.28, h, 7).translate(0, h / 2, 0), cl, x, 0, z]);
      decoIt.push([
        new T.CylinderGeometry(0.13, 0.13, 0.9, 6)
          .rotateZ(PI / 2)
          .translate(0.5, h * 0.55, 0)
          .rotateY(ry),
        cl,
        x,
        0,
        z,
      ]);
      decoIt.push([
        new T.CylinderGeometry(0.13, 0.13, 0.8, 6).translate(0.95, h * 0.55 + 0.4, 0).rotateY(ry),
        cl,
        x,
        0,
        z,
      ]);
    }
    for (let i = 0, tries = 0; i < 70 && tries < 500; tries++) {
      const x = rr(-HB + 6, HB - 6),
        z = rr(-HB + 6, HB - 6);
      if (!okAt(x, z, 1, 5)) continue;
      i++;
      decoIt.push([
        new T.DodecahedronGeometry(rr(0.5, 0.9), 0).scale(1, 0.55, 1),
        rg() < 0.5 ? 0x8b8a4f : 0x9a8b55,
        x,
        0.25,
        z,
      ]);
    }
    mgm(decoIt, false);

    contactShadows(PRP, 0.03, G);
    mkClouds(G, '255,250,240', 10);

    // سماء وضباب الصحرا
    const bg = cvt(2, 256, (x) => {
      const q = x.createLinearGradient(0, 0, 0, 256);
      q.addColorStop(0, '#3a78c0');
      q.addColorStop(0.45, '#8fc1e3');
      q.addColorStop(0.8, '#e9d9b6');
      q.addColorStop(1, '#e9d3a4');
      x.fillStyle = q;
      x.fillRect(0, 0, 2, 256);
    });
    MPS.desert = {
      gh: (x, z) => {
        let m = 0;
        for (const f of SOLID) {
          const v = lfAt(f, x, z) - 0.05;
          if (v > m) m = v;
        }
        return m;
      },
      n: 'الصحرا',
      b: HB,
      a: A0,
      e: E0,
      r: 9,
      s: A0,
      y: -PI / 4,
      ob: OBd,
      om: OMd,
      bg,
      fog: new T.Fog(0xe9d3a4, 90, 470),
      hi: 1,
      si: 0.95,
      sp: 1.3,
    };
    CRC.desert = [
      [-86, 98],
      [-90, 90],
      [-82, 104],
      [-94, 86],
      [-80, 94],
    ]; // صندوق عند قاعدة كل فريق (التاني بيتحسب مقلوب)
    TRC.desert = [
      [-65, 65],
      [65, -65],
    ]; // العربيتين: واحدة جنب كل قاعدة على الطريق
  }

  /* ---------- أماكن الظهور: ما يتولّدش حد جوه تلّ أو جبل ---------- */
  function freeSp(x, z) {
    for (let k = 0; k < 14; k++) {
      if (!OB.some((b) => Math.abs(x - b.x) < b.hx + 1.2 && Math.abs(z - b.z) < b.hz + 1.2)) return [x, z];
      const a = rg() * 6.283,
        d = 5 + k * 3;
      x = Math.max(-HB + 3, Math.min(HB - 3, x + Math.cos(a) * d));
      z = Math.max(-HB + 3, Math.min(HB - 3, z + Math.sin(a) * d));
    }
    return [x, z];
  }

  /* ---------- ربط الخريطة باللعبة ---------- */
  const _loadMap = loadMap;
  loadMap = function (k) {
    if (k === 'desert' && !built) {
      try {
        build();
      } catch (e) {
        console.error('desert map failed', e);
        k = 'airport';
      }
    }
    _loadMap(k);
    const on = !!MPS.desert && MP === MPS.desert;
    if (G) G.visible = on;
    C.far = on ? 520 : MP.far || 300;
    C.updateProjectionMatrix(); // الجبال البعيدة محتاجة مدى رؤية أكبر
  };
  const _mk = mk;
  mk = function (x, z, nm) {
    if (MPS.desert && MP === MPS.desert) {
      const p = freeSp(x, z);
      x = p[0];
      z = p[1];
    }
    return _mk(x, z, nm);
  };
})();
