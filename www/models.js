/* models.js — مجسمات واقعية للخرايط (مبنية بالكود، بدون أي ملفات خارجية) — three.js r128
   الاستخدام من game.js:  MD.airliner() / MD.fighter() / MD.crane() / MD.ship() ... إلخ  */
(function () {
  'use strict';
  const T = THREE,
    DS = T.DoubleSide,
    PI = Math.PI;
  const MD = (window.MD = {});
  // تفاصيل المجسمات حسب الجودة (بتتطبق وقت بناء المجسم: غيّر الجودة وافتح اللعبة من جديد)
  const SF = typeof CFG !== 'undefined' && CFG.qp ? CFG.qp.sf : 1;
  const sg = (n, lo) => Math.max(lo || 6, Math.round(n * SF));

  /* ---------- أدوات عامة ---------- */
  const R = (() => {
    let a = 424242;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
  const css = (c, f) => {
    f = f || 0;
    let r = (c >> 16) & 255,
      g = (c >> 8) & 255,
      b = c & 255;
    if (f < 0) {
      r *= 1 + f;
      g *= 1 + f;
      b *= 1 + f;
    } else {
      r += (255 - r) * f;
      g += (255 - g) * f;
      b += (255 - b) * f;
    }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  };
  const cv = (w, h, f, rep) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    if (rep) {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(rep[0], rep[1]);
    }
    return t;
  };
  const PM = {};
  const pm = (c, sh, o) => {
    const k = c + '|' + sh + '|' + (o || '');
    return (
      PM[k] ||
      (PM[k] = new T.MeshPhongMaterial({
        color: c,
        shininess: sh == null ? 40 : sh,
        specular: 0x555555,
        side: o === 'd' ? DS : T.FrontSide,
      }))
    );
  };
  const LM = {};
  const lm = (c) => LM[c] || (LM[c] = new T.MeshLambertMaterial({ color: c }));
  const EM = {};
  const em = (c) => EM[c] || (EM[c] = new T.MeshBasicMaterial({ color: c }));
  const glass = new T.MeshPhongMaterial({ color: 0x1d2b33, shininess: 120, specular: 0x99aabb });
  function add(g, geo, m, x, y, z, rx, ry, rz) {
    const o = new T.Mesh(geo, m);
    o.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0);
    g.add(o);
    return o;
  }
  const box = (g, w, h, d, m, x, y, z, rx, ry, rz) => add(g, new T.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
  const cyl = (g, r1, r2, h, m, x, y, z, rx, ry, rz, seg) =>
    add(g, new T.CylinderGeometry(r1, r2, h, sg(seg || 12)), m, x, y, z, rx, ry, rz);
  function lathe(fn, a, b, n, seg) {
    const p = [];
    for (let i = 0; i <= n; i++) {
      const y = a + ((b - a) * i) / n;
      p.push(new T.Vector2(Math.max(fn(y), 0.001), y));
    }
    return new T.LatheGeometry(p, seg);
  }
  /* هيكل ذو وجهين (أجنحة/ذيول): A و B كل واحد 4 نقاط متقابلة */
  function hex(A, B, m) {
    const P = [],
      q = (a, b, c, d) => {
        P.push(
          a[0],
          a[1],
          a[2],
          b[0],
          b[1],
          b[2],
          c[0],
          c[1],
          c[2],
          a[0],
          a[1],
          a[2],
          c[0],
          c[1],
          c[2],
          d[0],
          d[1],
          d[2],
        );
      };
    q(A[0], A[1], A[2], A[3]);
    q(B[3], B[2], B[1], B[0]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) & 3;
      q(A[i], A[j], B[j], B[i]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    return new T.Mesh(g, m);
  }
  const _up = new T.Vector3(0, 1, 0);
  function strut(g, a, b, r, m, seg) {
    const A = new T.Vector3(a[0], a[1], a[2]),
      B = new T.Vector3(b[0], b[1], b[2]),
      d = B.clone().sub(A),
      L = d.length();
    const o = new T.Mesh(new T.CylinderGeometry(r, r, L, sg(seg || 6)), m);
    o.position.copy(A).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(_up, d.normalize());
    g.add(o);
    return o;
  }
  function wheel(g, x, y, z, r, w, alongZ) {
    const rx = alongZ ? PI / 2 : 0,
      rz = alongZ ? 0 : PI / 2;
    add(g, new T.CylinderGeometry(r, r, w, sg(14)), pm(0x161616, 6), x, y, z, rx, 0, rz);
    add(g, new T.CylinderGeometry(r * 0.58, r * 0.58, w + 0.04, sg(10)), pm(0x9aa0a5, 70), x, y, z, rx, 0, rz);
  }
  const noise = (x, n, W, H, a) => {
    for (let i = 0; i < n; i++) {
      x.fillStyle = 'rgba(' + (i % 2 ? '255,255,255' : '0,0,0') + ',' + R() * a + ')';
      x.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 3);
    }
  };

  /* =====================================================
   طيارة ركاب (أنف على +z، جناحين على x)
   ===================================================== */
  const fanT = cv(128, 128, (x) => {
    x.fillStyle = '#15171a';
    x.fillRect(0, 0, 128, 128);
    x.translate(64, 64);
    for (let i = 0; i < 22; i++) {
      x.rotate(PI / 11);
      x.fillStyle = 'rgba(175,180,186,.55)';
      x.fillRect(9, -3, 52, 6);
    }
    x.fillStyle = '#7a8086';
    x.beginPath();
    x.arc(0, 0, 13, 0, 7);
    x.fill();
  });
  function fusTex(col) {
    return cv(1024, 1024, (x, W, H) => {
      const Y = (y) => (1 - (y + 13.5) / 27.5) * H;
      x.fillStyle = '#f4f5f6';
      x.fillRect(0, 0, W, H);
      x.fillStyle = '#c3c9ce';
      x.fillRect(0, 0, W * 0.09, H);
      x.fillRect(W * 0.91, 0, W * 0.09, H);
      x.fillStyle = '#e3e7ea';
      x.fillRect(W * 0.09, 0, W * 0.03, H);
      x.fillRect(W * 0.88, 0, W * 0.03, H);
      x.fillStyle = 'rgba(0,0,0,.05)';
      for (let y = -12; y < 13; y += 1.4) x.fillRect(0, Y(y), W, 1.5);
      x.fillStyle = col;
      x.fillRect(W * 0.165, Y(11.8), W * 0.035, Y(-13.5) - Y(11.8));
      x.fillRect(W * 0.8, Y(11.8), W * 0.035, Y(-13.5) - Y(11.8));
      x.fillRect(0, Y(-10.2), W, H - Y(-10.2));
      x.fillStyle = '#7f868c';
      x.fillRect(0, 0, W, Y(12.3));
      // شبابيك الركاب
      const wins = [];
      for (let y = -5.2; y < 6.3; y += 0.5) wins.push(y);
      wins.push(9.1, 9.6);
      for (const y of wins)
        for (const u of [0.278, 0.722]) {
          x.fillStyle = '#1a2530';
          x.fillRect(W * u - 8, Y(y) - 5, 17, 10);
          x.fillStyle = 'rgba(255,255,255,.28)';
          x.fillRect(W * u - 7, Y(y) - 4, 3, 8);
        }
      // الأبواب
      x.strokeStyle = '#8a9096';
      x.lineWidth = 2;
      for (const [u0, u1, y0, y1] of [
        [0.158, 0.3, 6.9, 8.3],
        [0.7, 0.842, 6.9, 8.3],
        [0.158, 0.3, -7.2, -6.0],
        [0.7, 0.842, -7.2, -6.0],
      ]) {
        x.strokeRect(W * u0, Y(y1), W * (u1 - u0), Y(y0) - Y(y1));
        x.fillStyle = '#1a2530';
        x.fillRect((W * (u0 + u1)) / 2 - 6, Y(y1) + 12, 12, 16);
      }
      // قمرة القيادة
      x.fillStyle = '#10181f';
      x.fillRect(W * 0.405, Y(10.95), W * 0.09, Y(10.35) - Y(10.95));
      x.fillRect(W * 0.505, Y(10.95), W * 0.09, Y(10.35) - Y(10.95));
      x.fillRect(W * 0.33, Y(10.55), W * 0.06, Y(10.1) - Y(10.55));
      x.fillRect(W * 0.61, Y(10.55), W * 0.06, Y(10.1) - Y(10.55));
      noise(x, 700, W, H, 0.07);
      x.fillStyle = 'rgba(60,50,40,.10)';
      for (const u of [0.25, 0.75])
        for (let i = 0; i < 6; i++)
          x.fillRect(W * (u - 0.02) + R() * 8, Y(-4) + R() * 200, 4 + R() * 10, 60 + R() * 220);
    });
  }
  function airliner(o) {
    o = o || {};
    const fc = o.fin || 0x2f5f8f,
      g = new T.Group(),
      wm = pm(0xdfe3e6, 55, 'd'),
      dk = pm(0x2c3136, 30);
    const fm = new T.MeshPhongMaterial({ map: fusTex(css(fc)), shininess: 75, specular: 0x888888 });
    const fus = lathe(
      (y) => {
        if (y < -5) {
          const t = (y + 13.5) / 8.5;
          return 0.38 + 1.82 * Math.pow(t, 0.8);
        }
        if (y < 8.5) return 2.2;
        const t = (y - 8.5) / 5.5;
        return 2.2 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.2)));
      },
      -13.5,
      14,
      72,
      28,
    );
    add(g, fus, fm, 0, 3.4, 0, PI / 2);
    add(g, new T.SphereGeometry(1, sg(14), sg(8, 4)), pm(0xf4f5f6, 60), 0, 2.15, 0.6, 0, 0, 0).scale.set(2.3, 0.8, 6);
    for (const s of [-1, 1]) {
      const X = (x) => s * x;
      // جناح مائل ومدبّب
      g.add(
        hex(
          [
            [X(1.9), 2.35, 4.0],
            [X(1.9), 2.35, -3.2],
            [X(17), 3.0, -7.4],
            [X(17), 3.0, -5.2],
          ],
          [
            [X(1.9), 2.95, 4.0],
            [X(1.9), 2.95, -3.2],
            [X(17), 3.25, -7.4],
            [X(17), 3.25, -5.2],
          ],
          wm,
        ),
      );
      // جناحية صغيرة (winglet)
      const wl = [
        [X(17), 3.1, -5.9],
        [X(17), 3.1, -7.4],
        [X(17.7), 4.8, -7.55],
        [X(17.7), 4.8, -6.8],
      ];
      g.add(
        hex(
          wl,
          wl.map((p) => [p[0] + s * 0.12, p[1], p[2]]),
          pm(fc, 60, 'd'),
        ),
      );
      add(g, new T.SphereGeometry(0.14, sg(8), sg(6, 4)), em(s < 0 ? 0xff2a2a : 0x2aff5a), X(17.2), 3.3, -6.6);
      // ذيل أفقي
      g.add(
        hex(
          [
            [X(1.0), 4.0, -9.8],
            [X(1.0), 4.0, -12.9],
            [X(5.9), 4.55, -13.7],
            [X(5.9), 4.55, -12.0],
          ],
          [
            [X(1.0), 4.38, -9.8],
            [X(1.0), 4.38, -12.9],
            [X(5.9), 4.69, -13.7],
            [X(5.9), 4.69, -12.0],
          ],
          wm,
        ),
      );
      // المحرك
      const ex = X(6.3),
        ey = 1.7,
        ez = 3.0;
      const nac = lathe(
        (y) => (y < -1 ? 0.7 + (0.38 * (y + 2.4)) / 1.4 : y < 1.4 ? 1.08 : 1.08 - 0.1 * (y - 1.4)),
        -2.4,
        2.4,
        14,
        20,
      );
      add(g, nac, pm(0xe6e9eb, 60), ex, ey, ez, PI / 2);
      add(g, new T.CircleGeometry(0.96, 20), new T.MeshBasicMaterial({ map: fanT }), ex, ey, ez + 2.34);
      add(g, new T.TorusGeometry(1.0, 0.08, 6, 20), pm(0xb9bec2, 90), ex, ey, ez + 2.38);
      add(g, new T.ConeGeometry(0.55, 1.3, 12), pm(0x575c61, 70), ex, ey, ez - 2.95, -PI / 2);
      box(g, 0.45, 0.95, 3.2, wm, ex, ey + 1.12, ez - 0.2);
      // العجل الرئيسي
      const mx = X(3.7);
      cyl(g, 0.14, 0.14, 2.0, pm(0xa7acb0, 80), mx, 1.5, -0.3, 0, 0, 0, 8);
      box(g, 0.2, 0.2, 1.4, pm(0x4a4f54, 30), mx, 0.62, -0.3);
      for (const dx of [-0.28, 0.28]) for (const dz of [-0.55, 0.55]) wheel(g, mx + dx, 0.52, -0.3 + dz, 0.52, 0.36);
      box(g, 0.08, 1.2, 0.9, dk, mx + s * 0.45, 1.6, -0.3);
    }
    // الذيل العمودي بلون الشركة
    const fa = [
      [-0.17, 4.6, -7.4],
      [-0.17, 4.6, -12.9],
      [-0.11, 11.3, -13.7],
      [-0.11, 11.3, -11.7],
    ];
    g.add(
      hex(
        fa,
        fa.map((p) => [p[0] + 0.34, p[1], p[2]]),
        pm(fc, 60, 'd'),
      ),
    );
    g.add(
      hex(
        [
          [-0.18, 8.6, -12.2],
          [-0.18, 8.6, -13.5],
          [-0.12, 11.0, -13.65],
          [-0.12, 11.0, -12.4],
        ],
        [
          [0.18, 8.6, -12.2],
          [0.18, 8.6, -13.5],
          [0.12, 11.0, -13.65],
          [0.12, 11.0, -12.4],
        ],
        pm(0xf4f5f6, 60, 'd'),
      ),
    );
    add(g, new T.ConeGeometry(0.42, 1.4, 10), pm(0x575c61, 70), 0, 3.7, -14.1, -PI / 2);
    box(g, 0.1, 0.35, 0.9, pm(0xe8e8e8, 40), 0, 5.7, 4.2);
    // العجل الأمامي
    cyl(g, 0.09, 0.09, 1.2, pm(0xa7acb0, 80), 0, 0.95, 10.3, 0, 0, 0, 8);
    for (const dx of [-0.24, 0.24]) wheel(g, dx, 0.38, 10.3, 0.38, 0.26);
    box(g, 1.1, 0.08, 1.2, dk, 0, 1.28, 10.3);
    return g;
  }
  MD.airliner = airliner;

  /* سلم الصعود للطيارة (يرتفع نحو +x) */
  MD.stairs = function () {
    const g = new T.Group(),
      m = pm(0xd5d9db, 40),
      ym = pm(0xe8c33a, 40),
      k = 0.25,
      inc = new T.Group();
    inc.position.y = 1.1;
    inc.rotation.z = k;
    g.add(inc);
    for (let i = 0; i < 10; i++) box(inc, 0.78, 0.07, 1.9, m, -4.0 + i * 0.9, 0, 0, 0, 0, -k);
    for (const z of [-0.98, 0.98]) {
      box(inc, 9.2, 0.45, 0.1, pm(0x8d9296, 30), 0, -0.15, z);
      box(inc, 9.2, 0.06, 0.08, ym, 0, 0.98, z);
      for (const x of [-4.4, -1.5, 1.5, 4.4]) box(inc, 0.06, 0.98, 0.06, ym, x, 0.5, z);
    }
    box(g, 1.1, 0.1, 2.3, m, 4.45, 2.2, 0);
    for (const z of [-1.12, 1.12]) {
      box(g, 1.1, 0.07, 0.07, ym, 4.45, 3.1, z);
      box(g, 0.06, 0.9, 0.06, ym, 3.95, 2.65, z);
      box(g, 0.06, 0.9, 0.06, ym, 4.95, 2.65, z);
    }
    for (const z of [-1.0, 1.0]) wheel(g, -3.9, 0.22, z, 0.22, 0.15, true);
    return g;
  };

  /* =====================================================
   طيارة مقاتلة (الأنف +x والجناحين على z)
   ===================================================== */
  const camoT = cv(256, 256, (x, W, H) => {
    x.fillStyle = '#80868c';
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      x.fillStyle = ['#666c72', '#92989d', '#5b6166', '#767c82'][i & 3];
      x.beginPath();
      x.ellipse(R() * W, R() * H, 14 + R() * 36, 8 + R() * 18, R() * 3, 0, 7);
      x.fill();
    }
    noise(x, 1500, W, H, 0.06);
  });
  function fighter() {
    const g = new T.Group(),
      f = new T.Group();
    f.rotation.y = PI / 2;
    g.add(f);
    const gm = pm(0x6f757b, 45, 'd'),
      dk = pm(0x2b2f33, 40),
      mt = pm(0xaeb3b8, 80);
    const fus = lathe(
      (y) => {
        if (y < -4) {
          const t = (y + 7) / 3;
          return 0.62 + 0.36 * Math.sin((t * PI) / 2);
        }
        if (y < 3) return 0.98;
        const t = (y - 3) / 5.5;
        return 0.98 * Math.pow(1 - Math.pow(t, 1.8), 0.55);
      },
      -7,
      8.5,
      44,
      18,
    );
    add(
      f,
      fus,
      new T.MeshPhongMaterial({ map: camoT, shininess: 40, specular: 0x555555 }),
      0,
      1.9,
      0,
      PI / 2,
    ).scale.set(1.12, 1, 1);
    const can = add(
      f,
      new T.SphereGeometry(1, sg(16), sg(10, 4)),
      new T.MeshPhongMaterial({ color: 0x24394a, shininess: 140, specular: 0xbbddff }),
      0,
      2.62,
      3.6,
    );
    can.scale.set(0.56, 0.62, 1.75);
    box(f, 0.9, 0.12, 2.4, dk, 0, 2.28, 3.5);
    for (const s of [-1, 1]) {
      box(f, 0.85, 0.95, 2.8, gm, s * 1.12, 1.45, 1.3);
      box(f, 0.6, 0.7, 0.08, pm(0x0a0b0c, 5), s * 1.12, 1.42, 2.74);
      g_(
        f,
        hex(
          [
            [s * 0.9, 1.55, 1.8],
            [s * 0.9, 1.55, -4.4],
            [s * 5.8, 1.7, -5.0],
            [s * 5.8, 1.7, -3.0],
          ],
          [
            [s * 0.9, 1.86, 1.8],
            [s * 0.9, 1.86, -4.4],
            [s * 5.8, 1.78, -5.0],
            [s * 5.8, 1.78, -3.0],
          ],
          gm,
        ),
      );
      g_(
        f,
        hex(
          [
            [s * 0.9, 1.6, -5.3],
            [s * 0.9, 1.6, -7.4],
            [s * 3.6, 1.75, -7.6],
            [s * 3.6, 1.75, -6.3],
          ],
          [
            [s * 0.9, 1.8, -5.3],
            [s * 0.9, 1.8, -7.4],
            [s * 3.6, 1.81, -7.6],
            [s * 3.6, 1.81, -6.3],
          ],
          gm,
        ),
      );
      const fa = [
        [s * 1.0, 2.5, -4.2],
        [s * 1.0, 2.5, -7.3],
        [s * 1.9, 5.3, -7.7],
        [s * 1.8, 5.3, -6.3],
      ];
      g_(
        f,
        hex(
          fa,
          fa.map((p) => [p[0] + 0.12, p[1], p[2]]),
          gm,
        ),
      );
      box(f, 0.13, 0.5, 0.9, pm(0xb8281c, 40), s * 1.88, 5.0, -7.0);
      // الفوهات
      cyl(f, 0.46, 0.4, 1.3, dk, s * 0.46, 1.9, -7.3, PI / 2, 0, 0, 12);
      add(f, new T.CircleGeometry(0.36, 10), em(0x2a1a12), s * 0.46, 1.9, -7.96, 0, PI, 0);
      // صواريخ الأجنحة وخزانات
      cyl(f, 0.09, 0.09, 2.4, pm(0xe8e8e8, 50), s * 5.95, 1.7, -3.2, PI / 2, 0, 0, 8);
      cyl(f, 0.001, 0.09, 0.38, pm(0xcfd3d6, 50), s * 5.95, 1.7, -1.8, PI / 2, 0, 0, 8);
      box(f, 0.02, 0.36, 0.3, dk, s * 5.95, 1.7, -4.3);
      box(f, 0.36, 0.02, 0.3, dk, s * 5.95, 1.7, -4.3);
      add(f, new T.SphereGeometry(1, sg(10), sg(8, 4)), pm(0x8a9096, 40), s * 3.0, 1.2, -1.2).scale.set(0.3, 0.3, 1.35);
      box(f, 0.08, 0.3, 0.8, dk, s * 3.0, 1.45, -1.2);
      wheel(f, s * 1.1, 0.32, -1.8, 0.32, 0.2);
      cyl(f, 0.06, 0.06, 0.9, mt, s * 1.1, 0.8, -1.8, 0, 0, 0, 6);
    }
    wheel(f, 0, 0.26, 4.8, 0.26, 0.14);
    cyl(f, 0.05, 0.05, 0.8, mt, 0, 0.72, 4.8, 0, 0, 0, 6);
    return g;
  }
  function g_(p, m) {
    p.add(m);
    return m;
  }
  MD.fighter = fighter;

  /* =====================================================
   حاويات (جوانب مضلّعة + أبواب + سقف + صدأ)
   ===================================================== */
  const CT = {};
  function ctTex(c) {
    const base = css(c),
      dk = css(c, -0.38),
      lt = css(c, 0.12);
    const castings = (x, W, H) => {
      x.fillStyle = '#20252a';
      for (const [a, b] of [
        [0, 0],
        [W - 16, 0],
        [0, H - 14],
        [W - 16, H - 14],
      ])
        x.fillRect(a, b, 16, 14);
    };
    const wear = (x, W, H, n) => {
      for (let i = 0; i < n; i++) {
        const px = R() * W,
          w = 2 + R() * 9,
          h = 15 + R() * 55,
          q = x.createLinearGradient(0, 10, 0, 10 + h);
        q.addColorStop(0, 'rgba(120,62,24,.30)');
        q.addColorStop(1, 'rgba(120,62,24,0)');
        x.fillStyle = q;
        x.fillRect(px, 10, w, h);
      }
      noise(x, (W * H) / 40, W, H, 0.08);
      const q = x.createLinearGradient(0, H * 0.7, 0, H);
      q.addColorStop(0, 'rgba(30,24,18,0)');
      q.addColorStop(1, 'rgba(30,24,18,.35)');
      x.fillStyle = q;
      x.fillRect(0, H * 0.7, W, H * 0.3);
    };
    return {
      side: cv(512, 128, (x, W, H) => {
        x.fillStyle = base;
        x.fillRect(0, 0, W, H);
        for (let i = 14; i < W - 14; i += 8) {
          x.fillStyle = 'rgba(255,255,255,.17)';
          x.fillRect(i, 10, 2, H - 20);
          x.fillStyle = 'rgba(0,0,0,.3)';
          x.fillRect(i + 4, 10, 3, H - 20);
        }
        x.fillStyle = dk;
        x.fillRect(0, 0, W, 10);
        x.fillRect(0, H - 10, W, 10);
        x.fillStyle = 'rgba(0,0,0,.4)';
        x.fillRect(0, 0, 14, H);
        x.fillRect(W - 14, 0, 14, H);
        castings(x, W, H);
        x.fillStyle = 'rgba(255,255,255,.88)';
        x.font = 'bold 12px monospace';
        x.fillText('NMRU 482913 7', 28, 28);
        x.fillText('22G1', W - 70, 28);
        x.font = 'bold 30px Arial';
        x.fillText('NIMR', 190, 78);
        x.fillStyle = 'rgba(255,255,255,.55)';
        x.fillRect(190, 86, 84, 4);
        x.font = '9px monospace';
        x.fillStyle = 'rgba(255,255,255,.6)';
        x.fillText('MAX GROSS 30480 KG', 28, 112);
        wear(x, W, H, 14);
      }),
      door: cv(128, 128, (x, W, H) => {
        x.fillStyle = base;
        x.fillRect(0, 0, W, H);
        for (let i = 10; i < W - 10; i += 6) {
          x.fillStyle = 'rgba(255,255,255,.12)';
          x.fillRect(i, 10, 2, H - 20);
          x.fillStyle = 'rgba(0,0,0,.2)';
          x.fillRect(i + 3, 10, 2, H - 20);
        }
        x.fillStyle = dk;
        x.fillRect(0, 0, W, 10);
        x.fillRect(0, H - 10, W, 10);
        x.fillRect(0, 0, 8, H);
        x.fillRect(W - 8, 0, 8, H);
        x.fillStyle = 'rgba(0,0,0,.55)';
        x.fillRect(63, 8, 2, H - 16);
        for (const bx of [20, 42, 86, 108]) {
          x.fillStyle = '#b9bec3';
          x.fillRect(bx - 2, 12, 4, H - 24);
          x.fillStyle = '#5a5f63';
          x.fillRect(bx - 5, 40, 10, 4);
          x.fillRect(bx - 5, 86, 10, 4);
        }
        castings(x, W, H);
        wear(x, W, H, 6);
      }),
      roof: cv(256, 64, (x, W, H) => {
        x.fillStyle = lt;
        x.fillRect(0, 0, W, H);
        for (let i = 0; i < W; i += 10) {
          x.fillStyle = 'rgba(0,0,0,.25)';
          x.fillRect(i, 0, 3, H);
        }
        x.fillStyle = dk;
        x.fillRect(0, 0, W, 6);
        x.fillRect(0, H - 6, W, 6);
        noise(x, 600, W, H, 0.1);
      }),
    };
  }
  function ctA(c, long) {
    const k = c + (long ? 'L' : 'S');
    if (CT[k]) return CT[k];
    const t = CT[c] || (CT[c] = ctTex(c)),
      s = new T.MeshLambertMaterial({ map: t.side }),
      d = new T.MeshLambertMaterial({ map: t.door }),
      r = new T.MeshLambertMaterial({ map: t.roof }),
      b = lm(0x2a2a2a);
    return (CT[k] = long ? [d, d, r, b, s, s] : [s, s, r, b, d, d]);
  }
  MD.ctA = ctA;
  MD.ctn = (c) => {
    const m = new T.MeshLambertMaterial({ color: c });
    m.userData.ct = c;
    return m;
  };

  /* =====================================================
   ونش الميناء (gantry) — الأرجل تبقى صناديق التصادم بخامة شبكية
   ===================================================== */
  function latTex(rep, w, h) {
    return cv(
      64,
      64,
      (x) => {
        x.clearRect(0, 0, 64, 64);
        x.strokeStyle = '#d8a21c';
        x.lineWidth = 6;
        x.strokeRect(3, 3, 58, 58);
        x.lineWidth = 4;
        x.beginPath();
        x.moveTo(3, 3);
        x.lineTo(61, 61);
        x.moveTo(61, 3);
        x.lineTo(3, 61);
        x.stroke();
        x.strokeStyle = 'rgba(0,0,0,.25)';
        x.lineWidth = 1.5;
        x.strokeRect(5.5, 5.5, 53, 53);
      },
      rep,
    );
  }
  let LEG = null;
  MD.legMat = function () {
    return LEG || (LEG = new T.MeshLambertMaterial({ map: latTex([1, 9]), alphaTest: 0.5, side: DS }));
  };
  function crane() {
    const g = new T.Group(),
      Y = pm(0xd8a21c, 40),
      D = pm(0xa57812, 30),
      Wm = pm(0xdadcdc, 40),
      S = pm(0x3b3f43, 30);
    box(g, 22, 1.8, 2.6, D, 0, 18.9, 0);
    box(g, 22.4, 0.3, 3.0, S, 0, 17.95, 0);
    for (const x of [-9, 9]) box(g, 2.0, 0.6, 2.0, Y, x, 18.2, 0);
    // البوم (جسر الونش) شبكي
    const bm = new T.MeshLambertMaterial({ map: latTex([16, 1]), alphaTest: 0.5, side: DS });
    for (const x of [-0.95, 0.95]) {
      add(g, new T.PlaneGeometry(33, 1.8), bm, x, 21.1, 7.5, 0, PI / 2, 0);
      box(g, 0.35, 0.3, 33, Y, x, 22.05, 7.5);
      box(g, 0.35, 0.3, 33, Y, x, 20.15, 7.5);
    }
    for (let z = -8; z <= 23; z += 3.1) {
      box(g, 1.9, 0.14, 0.14, Y, 0, 22.05, z);
      box(g, 1.9, 0.14, 0.14, Y, 0, 20.15, z);
    }
    for (const z of [-1.2, 1.2]) box(g, 2.3, 0.5, 1.1, D, 0, 20.0, z);
    box(g, 4.2, 2.6, 4.2, Wm, 0, 21.9, -5.6);
    box(g, 4.3, 0.5, 4.3, S, 0, 23.4, -5.6);
    // الهيكل العلوي والكابلات
    for (const s of [-1, 1]) strut(g, [s * 9, 19.8, 0], [s * 0.5, 29.5, 3], 0.24, D);
    box(g, 1.1, 1.1, 1.1, D, 0, 29.8, 3);
    add(g, new T.SphereGeometry(0.22, sg(8), sg(6, 4)), em(0xff2a2a), 0, 30.6, 3);
    strut(g, [0, 29.5, 3], [0, 22, 24.2], 0.08, S);
    strut(g, [0, 29.5, 3], [0, 22, -9], 0.1, S);
    // العربة والسبريدر والحاوية
    box(g, 2.4, 0.7, 2.8, S, 0, 19.6, 12);
    for (const dx of [-0.9, 0.9])
      for (const dz of [-1, 1]) strut(g, [dx, 19.3, 12 + dz * 0.9], [dx * 1.2, 13.5, 12 + dz * 2.6], 0.035, S, 4);
    box(g, 2.5, 0.32, 6.2, S, 0, 13.3, 12);
    box(g, 2.4, 2.6, 6, ctA(0xcf8a2a, false), 0, 11.85, 12);
    return g;
  }
  MD.crane = crane;

  /* =====================================================
   خزان وقود/مياه
   ===================================================== */
  const tankT = cv(256, 128, (x, W, H) => {
    x.fillStyle = '#d9dcdb';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(70,74,76,.35)';
    x.lineWidth = 1.2;
    for (let i = 0; i < W; i += 32) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, H);
      x.stroke();
    }
    for (let j = 32; j < H; j += 32) {
      x.strokeStyle = 'rgba(70,74,76,.5)';
      x.beginPath();
      x.moveTo(0, j);
      x.lineTo(W, j);
      x.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const px = R() * W,
        w = 3 + R() * 10,
        h = 20 + R() * 70,
        q = x.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, 'rgba(110,70,35,.28)');
      q.addColorStop(1, 'rgba(110,70,35,0)');
      x.fillStyle = q;
      x.fillRect(px, 0, w, h);
    }
    const q = x.createLinearGradient(0, H * 0.6, 0, H);
    q.addColorStop(0, 'rgba(40,34,28,0)');
    q.addColorStop(1, 'rgba(40,34,28,.4)');
    x.fillStyle = q;
    x.fillRect(0, H * 0.6, W, H * 0.4);
    noise(x, 800, W, H, 0.08);
  });
  MD.tank = function (r, h) {
    const g = new T.Group(),
      m = new T.MeshPhongMaterial({ map: tankT, shininess: 25, specular: 0x333333 }),
      mt = pm(0x7b8084, 40),
      rd = pm(0xb8281c, 30);
    add(g, new T.CylinderGeometry(r, r, h, sg(24)), m, 0, h / 2, 0);
    add(g, new T.CylinderGeometry(r + 0.5, r + 0.6, 0.4, sg(24)), lm(0x8d9091), 0, 0.2, 0);
    add(g, new T.SphereGeometry(r * 1.005, sg(24), sg(8, 4), 0, PI * 2, 0, PI / 2), m, 0, h, 0).scale.set(1, 0.22, 1);
    add(g, new T.TorusGeometry(r * 0.99, 0.07, 6, 28), mt, 0, h + 0.75, 0, PI / 2);
    add(g, new T.TorusGeometry(r * 1.02, 0.22, 6, 28), mt, 0, h * 0.52, 0, PI / 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      box(g, 0.06, 0.75, 0.06, mt, Math.cos(a) * r * 0.99, h + 0.4, Math.sin(a) * r * 0.99);
    }
    for (let i = 0; i < 26; i++) {
      const a = 0.3 + (i / 26) * PI * 1.8;
      box(
        g,
        0.85,
        0.09,
        0.55,
        rd,
        Math.cos(a) * (r + 0.32),
        0.6 + (i / 26) * (h - 0.5),
        Math.sin(a) * (r + 0.32),
        0,
        -a,
        0,
      );
    }
    cyl(g, 0.22, 0.22, 3.2, mt, r + 1.6, 0.55, 0, 0, 0, PI / 2, 10);
    add(g, new T.TorusGeometry(0.3, 0.05, 5, 12), rd, r + 2.7, 1.05, 0, 0, PI / 2);
    cyl(g, 0.12, 0.12, h * 0.8, mt, 0, h * 0.5, -r - 0.12, 0, 0, 0, 6);
    return g;
  };

  /* =====================================================
   سفينة شحن (المقدمة على +x)
   ===================================================== */
  function outline(p, L, B) {
    const h = L / 2,
      b = B / 2,
      r = Math.min(1.8, b * 0.2);
    p.moveTo(-h, -b + r);
    p.lineTo(-h, b - r);
    p.quadraticCurveTo(-h, b, -h + r, b);
    p.lineTo(h - 26, b);
    p.bezierCurveTo(h - 12, b, h - 4, b * 0.45, h, 0);
    p.bezierCurveTo(h - 4, -b * 0.45, h - 12, -b, h - 26, -b);
    p.lineTo(-h + r, -b);
    p.quadraticCurveTo(-h, -b, -h, -b + r);
    return p;
  }
  const shipWin = cv(128, 64, (x, W, H) => {
    x.fillStyle = '#eceeed';
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = '#1b2a38';
      x.fillRect(5 + i * 15.5, 12, 11, 12);
      x.fillRect(5 + i * 15.5, 40, 11, 12);
      x.fillStyle = 'rgba(255,255,255,.3)';
      x.fillRect(6 + i * 15.5, 13, 3, 10);
    }
    noise(x, 300, W, H, 0.06);
  });
  MD.ship = function () {
    const g = new T.Group(),
      L = 96,
      B = 18;
    const ex = (sh, d, y, m) => {
      const o = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 10 }), m);
      o.rotation.x = -PI / 2;
      o.position.y = y;
      g.add(o);
      return o;
    };
    ex(outline(new T.Shape(), L, B), 4, -2, pm(0x7a2a24, 25));
    ex(outline(new T.Shape(), L, B), 8.2, 2, pm(0x1f2b3a, 45));
    ex(outline(new T.Shape(), L - 2, B - 1.4), 0.2, 10.2, pm(0x5b6258, 10, 'd'));
    const bs = outline(new T.Shape(), L, B);
    bs.holes.push(outline(new T.Path(), L - 1.2, B - 1.2));
    ex(bs, 1.2, 10.2, pm(0x2b3a4c, 30));
    box(g, L - 6, 0.25, 0.5, pm(0xe8e8e4, 20), -2, 2.1, B / 2 + 0.02);
    box(g, L - 6, 0.25, 0.5, pm(0xe8e8e4, 20), -2, 2.1, -B / 2 - 0.02);
    // البرج الخلفي (سكن + كوبري)
    const sx = -29,
      wm = new T.MeshLambertMaterial({ map: shipWin }),
      wh = lm(0xeceeed);
    box(g, 14, 6, 14, [wm, wm, wh, wh, wm, wm], sx, 13.3, 0);
    box(g, 12, 4, 13.2, [wm, wm, wh, wh, wm, wm], sx, 18.3, 0);
    box(g, 8.6, 2.6, 17.6, [glass, glass, wh, wh, glass, glass], sx + 1, 21.6, 0);
    box(g, 9.4, 0.35, 18.4, wh, sx + 1, 23.1, 0);
    cyl(g, 1.9, 2.2, 5.2, lm(0xb23a2a), sx - 4.5, 22.7, 0, 0, 0, 0, 18);
    cyl(g, 2.0, 2.0, 0.7, lm(0x15171a), sx - 4.5, 25.6, 0, 0, 0, 0, 18);
    cyl(g, 2.22, 2.22, 0.5, lm(0xeeeeee), sx - 4.5, 23.4, 0, 0, 0, 0, 18);
    cyl(g, 0.08, 0.1, 5.5, pm(0x8a8f94, 40), sx + 1, 26, 0, 0, 0, 0, 6);
    box(g, 3.6, 0.1, 0.1, pm(0x8a8f94, 40), sx + 1, 27, 0);
    box(g, 2.2, 0.25, 0.5, pm(0x6a7075, 40), sx + 1, 28.6, 0);
    // رافعات السطح
    for (const x of [-9, 15]) {
      cyl(g, 0.7, 0.9, 3, pm(0x8d9296, 30), x, 11.8, 0, 0, 0, 0, 10);
      box(g, 1.5, 1.4, 1.5, pm(0xd8a21c, 30), x, 13.9, 0);
      strut(g, [x, 14, 0], [x + 8, 19, 0], 0.25, pm(0xd8a21c, 30));
      strut(g, [x + 8, 19, 0], [x + 8, 12.4, 0], 0.05, pm(0x333333, 20), 4);
    }
    cyl(g, 0.1, 0.14, 9, pm(0x8a8f94, 40), 33, 15, 0, 0, 0, 0, 6);
    for (let i = 0; i < 5; i++) box(g, 0.5, 0.5, 0.5, pm(0x2a2d30, 20), 20 + i * 4.2, 10.7, 0);
    return g;
  };

  /* =====================================================
   برج المراقبة
   ===================================================== */
  MD.tower = function () {
    const g = new T.Group();
    const shaft = new T.MeshPhongMaterial({
      map: cv(128, 256, (x, W, H) => {
        x.fillStyle = '#c4c7c6';
        x.fillRect(0, 0, W, H);
        for (let j = 0; j < H; j += 24) {
          x.fillStyle = 'rgba(0,0,0,.18)';
          x.fillRect(0, j, W, 2);
        }
        for (let i = 0; i < W; i += 16) {
          x.fillStyle = 'rgba(255,255,255,.12)';
          x.fillRect(i, 0, 3, H);
        }
        noise(x, 1400, W, H, 0.08);
        const q = x.createLinearGradient(0, H * 0.75, 0, H);
        q.addColorStop(0, 'rgba(40,36,30,0)');
        q.addColorStop(1, 'rgba(40,36,30,.35)');
        x.fillStyle = q;
        x.fillRect(0, H * 0.75, W, H * 0.25);
      }),
      shininess: 10,
    });
    add(g, new T.CylinderGeometry(2.4, 3, 24, sg(16)), shaft, 0, 12, 0);
    add(g, new T.CylinderGeometry(3.6, 3.6, 0.7, sg(16)), lm(0x8d9091), 0, 0.35, 0);
    add(g, new T.CylinderGeometry(5.6, 2.9, 2.2, sg(18)), pm(0xb9bcbc, 20), 0, 25.1, 0);
    const gl = new T.MeshPhongMaterial({
      map: cv(512, 64, (x, W, H) => {
        const q = x.createLinearGradient(0, 0, 0, H);
        q.addColorStop(0, '#355a73');
        q.addColorStop(0.5, '#16242f');
        q.addColorStop(1, '#0d161d');
        x.fillStyle = q;
        x.fillRect(0, 0, W, H);
        x.fillStyle = 'rgba(255,255,255,.12)';
        for (let i = 0; i < W; i += 64) x.fillRect(i + 8, 0, 18, H);
        x.fillStyle = '#b9bcbc';
        for (let i = 0; i < W; i += 32) x.fillRect(i, 0, 3, H);
      }),
      shininess: 130,
      specular: 0xaaccee,
    });
    add(g, new T.CylinderGeometry(5.6, 5.6, 3.2, sg(24), 1, true), gl, 0, 27.8, 0);
    add(g, new T.CylinderGeometry(6.1, 6.1, 0.35, sg(24)), pm(0x6c7072, 30), 0, 26.3, 0);
    add(g, new T.TorusGeometry(6.0, 0.06, 5, 28), pm(0x333638, 30), 0, 27.1, 0, PI / 2);
    add(g, new T.CylinderGeometry(6.2, 5.8, 0.6, sg(24)), pm(0x4a4f52, 30), 0, 29.7, 0);
    add(g, new T.SphereGeometry(1.4, sg(12), sg(6, 4), 0, PI * 2, 0, PI / 2), pm(0xdfe3e4, 50), 0, 30, 0);
    cyl(g, 0.07, 0.1, 8, pm(0x8a8f94, 40), 1.2, 34, 0, 0, 0, 0, 6);
    add(g, new T.SphereGeometry(0.28, sg(8), sg(6, 4)), em(0xff2a2a), 1.2, 38.1, 0);
    box(g, 2.6, 0.15, 0.5, pm(0x6a7075, 40), -2, 31.2, 0, 0, 0, 0);
    return g;
  };

  /* =====================================================
   عمود إنارة
   ===================================================== */
  MD.lamp = function () {
    const g = new T.Group(),
      m = pm(0x5a5f63, 40),
      hm = pm(0x2a2d30, 30);
    cyl(g, 0.4, 0.5, 0.4, lm(0x777c80), 0, 0.2, 0, 0, 0, 0, 10);
    cyl(g, 0.13, 0.24, 16, m, 0, 8, 0, 0, 0, 0, 10);
    box(g, 3.4, 0.22, 0.32, m, 0, 16, 0);
    cyl(g, 0.3, 0.3, 0.5, m, 0, 15.8, 0, 0, 0, 0, 8);
    for (const o of [-1.4, 1.4]) {
      box(g, 1.1, 0.28, 0.65, hm, o, 15.8, 0);
      box(g, 0.95, 0.06, 0.5, em(0xfff4d0), o, 15.62, 0);
    }
    return g;
  };

  /* =====================================================
   مخروط مروري مخطّط
   ===================================================== */
  const coneT = cv(8, 64, (x, W, H) => {
    x.fillStyle = '#e8661a';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#f2f2f2';
    x.fillRect(0, 14, W, 11);
    x.fillRect(0, 31, W, 7);
  });
  MD.cone = function () {
    const g = new T.Group();
    box(g, 0.6, 0.06, 0.6, lm(0x232323), 0, 0.03, 0);
    add(
      g,
      new T.ConeGeometry(0.24, 0.72, 12, 1, true),
      new T.MeshPhongMaterial({ map: coneT, shininess: 30, side: DS }),
      0,
      0.42,
      0,
    );
    return g;
  };

  /* =====================================================
   مركبات المطار
   ===================================================== */
  const cateringT = cv(256, 96, (x, W, H) => {
    x.fillStyle = '#f1efe6';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#d9b21c';
    x.fillRect(0, H * 0.62, W, 10);
    x.fillStyle = '#b8281c';
    x.fillRect(0, H * 0.62 + 10, W, 5);
    x.strokeStyle = 'rgba(0,0,0,.35)';
    x.lineWidth = 2;
    x.strokeRect(150, 12, 80, 50);
    for (let i = 6; i < 50; i += 6) {
      x.beginPath();
      x.moveTo(150, 12 + i);
      x.lineTo(230, 12 + i);
      x.stroke();
    }
    x.fillStyle = '#b8281c';
    x.font = 'bold 20px Arial';
    x.fillText('CATERING', 18, 44);
    x.fillRect(18, 52, 90, 3);
    noise(x, 500, W, H, 0.07);
    const q = x.createLinearGradient(0, H * 0.75, 0, H);
    q.addColorStop(0, 'rgba(30,25,20,0)');
    q.addColorStop(1, 'rgba(30,25,20,.4)');
    x.fillStyle = q;
    x.fillRect(0, H * 0.75, W, H * 0.25);
  });
  MD.catering = function () {
    const g = new T.Group(),
      sm = new T.MeshLambertMaterial({ map: cateringT }),
      wh = pm(0xf1efe6, 50),
      dk = pm(0x2a2d30, 30),
      yl = pm(0xd9b21c, 50);
    box(g, 9.4, 0.5, 2.2, dk, 0.3, 0.95, 0);
    box(g, 6.6, 2.5, 2.5, [wh, wh, wh, dk, sm, sm], -1.5, 2.5, 0);
    box(g, 2.5, 0.35, 1.5, pm(0xb9bec2, 40), -1.5, 3.9, 0);
    box(g, 2.3, 1.35, 2.4, yl, 3.95, 1.5, 0);
    box(g, 0.08, 0.5, 1.5, dk, 5.14, 1.35, 0);
    box(g, 1.5, 1.15, 2.3, [glass, yl, yl, yl, glass, glass], 3.5, 2.75, 0);
    for (const z of [-0.8, 0.8]) box(g, 0.1, 0.2, 0.3, em(0xfff4d0), 5.14, 1.75, z);
    box(g, 0.5, 0.3, 2.5, dk, 5.2, 0.75, 0);
    box(g, 0.2, 0.35, 2.4, pm(0xb8281c, 30), -4.9, 0.8, 0);
    cyl(g, 0.2, 0.2, 0.25, em(0xff9a1a), 3.5, 3.45, 0, 0, 0, 0, 8);
    for (const x of [-3.8, -2.2, 3.9]) for (const z of [-1.15, 1.15]) wheel(g, x, 0.62, z, 0.62, 0.5, true);
    for (const z of [-1.0, 1.0]) {
      strut(g, [-4.2, 1.2, z], [1.2, 1.2, z], 0.08, dk, 4);
    }
    return g;
  };
  MD.serviceCar = function () {
    const g = new T.Group(),
      wh = pm(0xf0f0ee, 60),
      dk = pm(0x2a2d30, 30);
    box(g, 4.4, 0.85, 1.9, wh, 0, 0.85, 0);
    box(g, 4.42, 0.22, 1.92, pm(0x2f8a4a, 50), 0, 0.75, 0);
    box(g, 2.3, 0.78, 1.75, glass, -0.3, 1.65, 0);
    box(g, 2.4, 0.1, 1.85, wh, -0.3, 2.07, 0);
    for (const x of [-1.4, 0.8]) for (const z of [-0.87, 0.87]) box(g, 0.08, 0.8, 0.08, wh, x, 1.65, z);
    box(g, 0.9, 0.12, 0.25, em(0xffa11a), -0.3, 2.18, 0);
    box(g, 0.2, 0.3, 1.9, dk, 2.3, 0.55, 0);
    box(g, 0.2, 0.3, 1.9, dk, -2.3, 0.55, 0);
    for (const z of [-0.6, 0.6]) box(g, 0.08, 0.15, 0.3, em(0xfff4d0), 2.22, 0.95, z);
    for (const x of [-1.4, 1.4]) for (const z of [-0.93, 0.93]) wheel(g, x, 0.38, z, 0.38, 0.3, true);
    return g;
  };
  const rustT = cv(256, 128, (x, W, H) => {
    x.fillStyle = '#6a5238';
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      x.fillStyle = ['rgba(150,80,30,.35)', 'rgba(90,60,35,.4)', 'rgba(60,45,30,.35)', 'rgba(170,110,50,.25)'][i & 3];
      x.beginPath();
      x.ellipse(R() * W, R() * H, 6 + R() * 28, 4 + R() * 14, R() * 3, 0, 7);
      x.fill();
    }
    for (let i = 0; i < 9; i++) {
      const px = R() * W,
        py = R() * H;
      x.fillStyle = 'rgba(15,12,10,.85)';
      x.beginPath();
      x.arc(px, py, 2.2, 0, 7);
      x.fill();
      x.strokeStyle = 'rgba(190,190,190,.5)';
      x.lineWidth = 1;
      x.beginPath();
      x.arc(px, py, 3.6, 0, 7);
      x.stroke();
    }
    noise(x, 1400, W, H, 0.12);
  });
  MD.armored = function () {
    const g = new T.Group(),
      rm = new T.MeshLambertMaterial({ map: rustT }),
      dk = pm(0x2a2520, 20);
    box(g, 5, 1.3, 2.3, rm, 0, 1.2, 0);
    g.add(
      hex(
        [
          [2.5, 0.55, -1.15],
          [2.5, 0.55, 1.15],
          [3.3, 1.0, 1.0],
          [3.3, 1.0, -1.0],
        ],
        [
          [2.5, 1.85, -1.15],
          [2.5, 1.85, 1.15],
          [3.3, 1.45, 1.0],
          [3.3, 1.45, -1.0],
        ],
        pm(0x6a5238, 10, 'd'),
      ),
    );
    box(g, 2.4, 1.0, 2.0, rm, -0.2, 2.35, 0);
    for (const z of [-1.01, 1.01]) {
      box(g, 1.2, 0.2, 0.05, dk, 0.3, 2.55, z);
      box(g, 0.8, 0.2, 0.05, dk, -1.0, 2.55, z);
    }
    box(g, 0.05, 0.22, 1.3, dk, 1.02, 2.55, 0);
    box(g, 1.0, 0.12, 1.0, rm, -0.8, 2.9, 0);
    box(g, 0.06, 0.06, 1.2, dk, -0.8, 3.05, 0);
    for (const z of [-1.2, 1.2]) box(g, 2.6, 0.12, 0.12, dk, 1.4, 2.0, z);
    cyl(g, 0.03, 0.03, 2.0, dk, -1.8, 3.7, 0.7, 0, 0, 0.15, 4);
    for (const x of [-1.6, 1.7]) for (const z of [-1.2, 1.2]) wheel(g, x, 0.6, z, 0.6, 0.45, true);
    return g;
  };

  /* عربية الشنط مع حقائب */
  MD.cart = function () {
    const g = new T.Group(),
      cols = [0x8a2a2a, 0x2a4a7a, 0x3a3a3a, 0x7a6a3a, 0x2f6a4a],
      dk = pm(0x2b2f33, 30);
    box(g, 2, 0.12, 1.1, pm(0x6a6f75, 40), 0, 0.45, 0);
    box(g, 2.04, 0.1, 1.14, pm(0xd9b21c, 40), 0, 0.38, 0);
    for (const x of [-0.8, 0.8]) for (const z of [-0.5, 0.5]) wheel(g, x, 0.2, z, 0.2, 0.12, true);
    box(g, 0.06, 0.8, 0.06, dk, -1.0, 0.85, -0.5);
    box(g, 0.06, 0.8, 0.06, dk, -1.0, 0.85, 0.5);
    box(g, 0.06, 0.06, 1.05, dk, -1.0, 1.25, 0);
    const n = 3 + ((R() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const w = 0.55 + R() * 0.3,
        h = 0.38 + R() * 0.3,
        d = 0.35 + R() * 0.15,
        c = cols[(R() * 5) | 0],
        x = -0.5 + (i % 3) * 0.55 + (R() - 0.5) * 0.08,
        z = (i < 3 ? -0.28 : 0.28) + (R() - 0.5) * 0.08;
      box(g, w, h, d, pm(c, 25), x, 0.51 + h / 2, z, 0, (R() - 0.5) * 0.3, 0);
      box(g, 0.22, 0.05, 0.05, dk, x, 0.51 + h + 0.03, z);
    }
    return g;
  };

  /* جسر صعود الركاب (طوله على z) */
  const bridgeT = cv(256, 64, (x, W, H) => {
    x.fillStyle = '#d8d6ca';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#1d2b36';
    x.fillRect(0, 12, W, 22);
    for (let i = 0; i < W; i += 32) {
      x.fillStyle = '#d8d6ca';
      x.fillRect(i, 12, 4, 22);
      x.fillStyle = 'rgba(255,255,255,.2)';
      x.fillRect(i + 8, 14, 10, 18);
    }
    for (let i = 0; i < W; i += 6) {
      x.fillStyle = 'rgba(0,0,0,.12)';
      x.fillRect(i, 38, 2, 26);
    }
    x.fillStyle = '#b8281c';
    x.fillRect(0, 36, W, 3);
    noise(x, 400, W, H, 0.06);
  });
  MD.jetBridge = function () {
    const g = new T.Group(),
      bm = new T.MeshLambertMaterial({ map: bridgeT }),
      pl = lm(0xc8c4b6);
    box(g, 2.6, 2.6, 14, [bm, bm, pl, pl, pl, pl], 0, 3.9, 0);
    cyl(g, 1.75, 1.75, 1.5, pm(0x24272a, 15), 0, 3.9, -7.6, PI / 2, 0, 0, 16);
    box(g, 3.4, 3.2, 0.35, pm(0xd9b21c, 40), 0, 3.9, -8.5);
    box(g, 0.9, 0.18, 1.2, pl, 0, 5.3, 4.5);
    box(g, 1.5, 0.15, 1.5, pm(0x6a6f75, 30), 0, 5.35, 2.5);
    for (const x of [-0.55, 0.55]) wheel(g, x, 0.33, -6.2, 0.33, 0.26);
    box(g, 1.5, 0.12, 0.6, pm(0x2a2d30, 20), 0, 0.66, -6.2);
    return g;
  };

  /* أتوبيس مطار مفصلي (الطول على x) */
  const busT = cv(256, 64, (x, W, H) => {
    x.fillStyle = '#eef0ee';
    x.fillRect(0, 0, W, H);
    const q = x.createLinearGradient(0, 10, 0, 34);
    q.addColorStop(0, '#4f7088');
    q.addColorStop(1, '#1d2d3a');
    x.fillStyle = q;
    x.fillRect(0, 10, W, 24);
    for (let i = 0; i < W; i += 42) {
      x.fillStyle = '#eef0ee';
      x.fillRect(i, 10, 4, 24);
    }
    for (const dx of [96, 150]) {
      x.fillStyle = '#d8dcdd';
      x.fillRect(dx - 2, 8, 48, 50);
      x.fillStyle = '#1d2d3a';
      x.fillRect(dx + 2, 12, 18, 42);
      x.fillRect(dx + 24, 12, 18, 42);
    }
    x.fillStyle = '#35566f';
    x.fillRect(0, 38, W, 5);
    x.fillStyle = '#c4c21c';
    x.fillRect(0, 46, W, 5);
    x.fillStyle = '#16181a';
    for (const cx of [45, 211]) {
      x.beginPath();
      x.arc(cx, 64, 14, PI, 0);
      x.fill();
    }
    noise(x, 500, W, H, 0.06);
    const gq = x.createLinearGradient(0, H * 0.8, 0, H);
    gq.addColorStop(0, 'rgba(30,25,20,0)');
    gq.addColorStop(1, 'rgba(30,25,20,.35)');
    x.fillStyle = gq;
    x.fillRect(0, H * 0.8, W, H * 0.2);
  });
  const busF = cv(64, 64, (x, W, H) => {
    x.fillStyle = '#eef0ee';
    x.fillRect(0, 0, W, H);
    const q = x.createLinearGradient(0, 8, 0, 36);
    q.addColorStop(0, '#5a7a92');
    q.addColorStop(1, '#1d2d3a');
    x.fillStyle = q;
    x.fillRect(5, 8, 54, 28);
    x.fillStyle = '#c4c21c';
    x.fillRect(0, 46, W, 6);
    x.fillStyle = '#16181a';
    x.fillRect(5, 54, 54, 8);
  });
  MD.bus = function () {
    const g = new T.Group(),
      sm = new T.MeshLambertMaterial({ map: busT }),
      fr = new T.MeshLambertMaterial({ map: busF }),
      pl = lm(0xe9e9e6),
      blk_ = lm(0x1c1c1c),
      L = 7;
    for (const k of [-1, 1]) {
      const o = k * (L / 2 + 0.6);
      box(g, L, 2.5, 2.5, [k > 0 ? fr : blk_, k > 0 ? blk_ : fr, pl, blk_, sm, sm], o, 1.8, 0);
      for (const dx of [-1.4, 1.4]) box(g, 1.3, 0.28, 1.0, pm(0xb9bec2, 40), o + dx, 3.2, 0);
      for (const dx of [-2.24, 2.24]) for (const z of [-1.2, 1.2]) wheel(g, o + dx, 0.5, z, 0.5, 0.38, true);
    }
    box(g, 1.2, 2.3, 2.3, blk_, 0, 1.75, 0);
    box(g, 1.25, 0.12, 2.35, pm(0x2a2d30, 20), 0, 3.0, 0);
    for (const z of [-0.8, 0.8]) box(g, 0.08, 0.2, 0.3, em(0xfff4d0), 7.62, 1.0, z);
    for (const z of [-1.4, 1.4]) box(g, 0.06, 0.35, 0.2, pm(0x2a2d30, 20), 7.3, 2.6, z);
    return g;
  };

  /* درجات مرتفعة للأقفاص الخشب + خامات الجدران */
  MD.crateMat = function () {
    return new T.MeshLambertMaterial({
      map: cv(128, 128, (x, W, H) => {
        x.fillStyle = '#9a7648';
        x.fillRect(0, 0, W, H);
        for (let j = 0; j < H; j += 21) {
          x.fillStyle = 'rgba(0,0,0,.35)';
          x.fillRect(0, j, W, 2);
          for (let i = 0; i < 6; i++) {
            x.fillStyle = 'rgba(' + (R() < 0.5 ? '60,40,20' : '200,160,100') + ',.18)';
            x.fillRect(R() * W, j + 3 + R() * 15, 10 + R() * 40, 1);
          }
        }
        x.fillStyle = '#6e5130';
        x.fillRect(0, 0, W, 9);
        x.fillRect(0, H - 9, W, 9);
        x.fillRect(0, 0, 9, H);
        x.fillRect(W - 9, 0, 9, H);
        x.strokeStyle = '#6e5130';
        x.lineWidth = 8;
        x.beginPath();
        x.moveTo(9, 9);
        x.lineTo(W - 9, H - 9);
        x.stroke();
        x.fillStyle = '#3a3a3a';
        for (const [a, b] of [
          [14, 14],
          [W - 14, 14],
          [14, H - 14],
          [W - 14, H - 14],
        ]) {
          x.beginPath();
          x.arc(a, b, 2.5, 0, 7);
          x.fill();
        }
        x.fillStyle = 'rgba(20,20,20,.7)';
        x.font = 'bold 14px Arial';
        x.fillText('FRAGILE', 36, 70);
        noise(x, 500, W, H, 0.1);
      }),
    });
  };
  const concT = cv(128, 128, (x, W, H) => {
    x.fillStyle = '#8f9390';
    x.fillRect(0, 0, W, H);
    noise(x, 2500, W, H, 0.1);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = 'rgba(40,40,38,.12)';
      x.beginPath();
      x.ellipse(R() * W, R() * H, 8 + R() * 20, 5 + R() * 12, R() * 3, 0, 7);
      x.fill();
    }
    x.strokeStyle = 'rgba(0,0,0,.25)';
    x.lineWidth = 2;
    x.strokeRect(1, 1, W - 2, H - 2);
  });
  MD.concMat = () => new T.MeshLambertMaterial({ map: concT });
  const CR = {};
  MD.corrMat = function (c) {
    return (
      CR[c] ||
      (CR[c] = new T.MeshLambertMaterial({
        map: cv(256, 128, (x, W, H) => {
          x.fillStyle = css(c);
          x.fillRect(0, 0, W, H);
          for (let i = 0; i < W; i += 8) {
            x.fillStyle = 'rgba(255,255,255,.14)';
            x.fillRect(i, 0, 2, H);
            x.fillStyle = 'rgba(0,0,0,.22)';
            x.fillRect(i + 4, 0, 3, H);
          }
          for (let i = 0; i < 16; i++) {
            const px = R() * W,
              w = 3 + R() * 12,
              h = 20 + R() * 80,
              q = x.createLinearGradient(0, 0, 0, h);
            q.addColorStop(0, 'rgba(120,64,28,.3)');
            q.addColorStop(1, 'rgba(120,64,28,0)');
            x.fillStyle = q;
            x.fillRect(px, 0, w, h);
          }
          x.fillStyle = '#7d8182';
          x.fillRect(0, H * 0.9, W, H * 0.1);
          x.fillStyle = 'rgba(0,0,0,.25)';
          x.fillRect(0, H * 0.9, W, 2);
          noise(x, 900, W, H, 0.08);
        }),
      }))
    );
  };

  /* واجهة الترمينال */
  MD.terminalTex = function () {
    return cv(512, 96, (x, W, H) => {
      x.fillStyle = '#c9cdc9';
      x.fillRect(0, 0, W, H);
      const q = x.createLinearGradient(0, 18, 0, 74);
      q.addColorStop(0, '#6b97b3');
      q.addColorStop(0.5, '#2a4a5f');
      q.addColorStop(1, '#1b3141');
      x.fillStyle = q;
      x.fillRect(0, 18, W, 56);
      x.fillStyle = 'rgba(255,255,255,.13)';
      for (let i = -100; i < W; i += 120) {
        x.beginPath();
        x.moveTo(i, 74);
        x.lineTo(i + 50, 18);
        x.lineTo(i + 80, 18);
        x.lineTo(i + 30, 74);
        x.fill();
      }
      x.fillStyle = '#c9cdc9';
      for (let i = 0; i < W; i += 16) x.fillRect(i, 18, 3, 56);
      x.fillRect(0, 44, W, 3);
      x.fillStyle = '#9ba09c';
      x.fillRect(0, 74, W, 22);
      x.fillStyle = '#21323f';
      for (let i = 120; i < 400; i += 40) {
        x.fillRect(i, 76, 28, 20);
        x.fillStyle = '#c9cdc9';
        x.fillRect(i + 13, 76, 2, 20);
        x.fillStyle = '#21323f';
      }
      x.fillStyle = '#0f2a3f';
      x.fillRect(190, 2, 132, 15);
      x.fillStyle = '#fff';
      x.font = 'bold 13px Tajawal, Arial';
      x.textAlign = 'center';
      x.fillText('AIRPORT  |  المطار', 256, 14);
      noise(x, 500, W, H, 0.06);
    });
  };

  /* قماش شبابيك المباني */
  MD.winCanvas = function () {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#d9d4c7';
    x.fillRect(0, 0, 128, 128);
    noise(x, 900, 128, 128, 0.08);
    x.fillStyle = 'rgba(0,0,0,.12)';
    x.fillRect(0, 62, 128, 3);
    x.fillRect(0, 126, 128, 2);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const px = 12 + i * 60,
          py = 14 + j * 62;
        x.fillStyle = '#b9bcbb';
        x.fillRect(px - 3, py - 3, 46, 40);
        const q = x.createLinearGradient(px, py, px + 40, py + 34);
        if (R() < 0.18) {
          q.addColorStop(0, '#e7d79b');
          q.addColorStop(1, '#a8955a');
        } else {
          q.addColorStop(0, '#79a0b8');
          q.addColorStop(0.5, '#3d5a70');
          q.addColorStop(1, '#1f3140');
        }
        x.fillStyle = q;
        x.fillRect(px, py, 40, 34);
        x.fillStyle = 'rgba(255,255,255,.2)';
        x.beginPath();
        x.moveTo(px, py + 34);
        x.lineTo(px + 18, py);
        x.lineTo(px + 28, py);
        x.lineTo(px + 10, py + 34);
        x.fill();
        x.fillStyle = '#b9bcbb';
        x.fillRect(px + 19, py, 2, 34);
        x.fillStyle = 'rgba(0,0,0,.3)';
        x.fillRect(px - 3, py + 36, 46, 3);
      }
    return c;
  };

  /* أشجار منخفضة التفاصيل بس أقرب للطبيعي (للدمج في mgv) */
  let TGE = null;
  function treeGeos() {
    if (TGE) return TGE;
    const jig = (geo, a, seed) => {
      const p = geo.attributes.position,
        h = (x, y, z) => {
          const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed) * 43758.5453;
          return s - Math.floor(s);
        };
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          k = 1 + (h(Math.round(x * 40), Math.round(y * 40), Math.round(z * 40)) - 0.5) * a;
        p.setXYZ(i, x * k, y * k, z * k);
      }
      geo.computeVertexNormals();
      return geo;
    };
    return (TGE = {
      trunk: new T.CylinderGeometry(0.2, 0.34, 2.6, sg(6)),
      b: [jig(new T.IcosahedronGeometry(1, 1), 0.38, 1), jig(new T.IcosahedronGeometry(1, 1), 0.38, 7)],
      c1: jig(new T.ConeGeometry(1.9, 3.4, 8), 0.22, 3),
      c2: jig(new T.ConeGeometry(1.5, 3.0, 8), 0.22, 5),
      c3: jig(new T.ConeGeometry(1.0, 2.6, 8), 0.2, 9),
    });
  }
  MD.tree = function (x, z, s, cols) {
    const G = treeGeos(),
      h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1,
      h2 = (h * 97) % 1,
      c = cols[(h * cols.length) | 0],
      c2 = cols[(h2 * cols.length) | 0],
      ry = h * 6.283,
      it = [];
    it.push([G.trunk, 0x5a4632, x, 1.3 * s, z, 0, 0, 0, s, s, s]);
    if (h < 0.38) {
      [
        [G.c1, 3.0, 1],
        [G.c2, 4.7, 0.86],
        [G.c3, 6.1, 0.7],
      ].forEach((q) => it.push([q[0], c, x, q[1] * s, z, 0, ry, 0, q[2] * s, s, q[2] * s]));
    } else {
      [
        [0, 3.5, 0, 1.7],
        [1.0, 3.0, 0.5, 1.3],
        [-0.9, 3.2, -0.6, 1.4],
        [0.2, 4.7, -0.2, 1.2],
      ].forEach((q, i) =>
        it.push([
          G.b[i & 1],
          i & 1 ? c2 : c,
          x + q[0] * s,
          q[1] * s,
          z + q[2] * s,
          0,
          ry + i,
          0,
          q[3] * s,
          q[3] * 0.85 * s,
          q[3] * s,
        ]),
      );
    }
    return it;
  };
})();
