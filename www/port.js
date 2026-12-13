/* port.js — خريطة الميناء (120×120 متر): رصيف على المياه، سفينة وحاويات الرصيف، ونشات جسرية، مستودع وخزانات، حاويات موزعة، إضاءة وغروب.
   بتتحمّل بعد game.js وبتضيف نفسها للخرايط (MPS.port) من غير ما تغيّر باقي الخرايط — زي المطار والحظيرة والصحرا.
   كانت جوه game.js، واتنقلت هنا بنفس المجسمات والأماكن بالظبط (توزيع الحاويات والتصادم ما اتغيّرش).
   بتستخدم الدوال المشتركة من game.js: blk / fin / cvt / mat / concC / ctn / pal / cnM / stripeM / decalPlane / mgv / mkClouds / contactShadows. */
(function () {
  'use strict';
  const G = new THREE.Group();
  S.add(G); // كل مجسمات الميناء والمياه والبقع والسحب (بتتخفى لما نختار خريطة تانية)
  const ob0 = OB.length,
    om0 = OM.length; // blk بيحط في OB/OM المشتركة: بنقص اللي اتضاف ونشيله منها بعد البناء

  // مولّد الأرقام العشوائية الثابت (نفس seed اللي كان في game.js): توزيع الحاويات لازم يفضل واحد عند كل اللاعبين وزي ما كان بالظبط
  const rnd = (() => {
    let a = 20261206;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
  const dr = (() => {
    let a = 777;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })(); // عشوائي ثابت للزينة البعيدة (الأرصفة والموج)
  // المطار القديم كان بيسحب أرقام من rnd() قبل الميناء: بنسحب نفس العدد عشان توزيع حاويات الميناء يفضل زي ما هو بالظبط
  {
    const NG = [
        [-38, 14, -48, -12],
        [-10, 72, 22, 84],
        [-70, -36, 40, 76],
        [32, 72, -72, -28],
        [-38, -22, 11, 17],
        [43, 49, 0, 16],
        [14, 22, -11, -5],
      ],
      fr = (x, z, r) =>
        Math.hypot(x, z) > 11 && NG.every((n) => x < n[0] - r || x > n[1] + r || z < n[2] - r || z > n[3] + r);
    for (let i = 0, n = 0; n < 20 && i < 300; i++) {
      const x = (rnd() - 0.5) * 150,
        z = (rnd() - 0.5) * 150;
      rnd();
      if (!fr(x, z, 4)) continue;
      n++;
      rnd();
    }
    for (let i = 0, n = 0; n < 10 && i < 300; i++) {
      const x = (rnd() - 0.5) * 150,
        z = (rnd() - 0.5) * 150;
      if (!fr(x, z, 2)) continue;
      n++;
    }
  }

  const cone = (x, z) => {
    fin(MD.cone(), x, z);
  };
  const lamp = (x, z) => {
    const g = MD.lamp();
    {
      const gs = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glT,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          color: 0xfff0c0,
          opacity: 0.7,
        }),
      );
      gs.scale.set(7, 7, 1);
      gs.position.set(0, 15.6, 0);
      g.add(gs);
    }
    fin(g, x, z);
    OB.push({ x, z, hx: 0.6, hz: 0.6 });
  };

  /* ---------- البناء ---------- */
  // تدرج سماء الغروب (خلفية المشهد)
  const pdBg = cvt(2, 256, (x) => {
    const q = x.createLinearGradient(0, 0, 0, 256);
    q.addColorStop(0, '#35527f');
    q.addColorStop(0.55, '#e39a5c');
    q.addColorStop(1, '#f2cf9a');
    x.fillStyle = q;
    x.fillRect(0, 0, 2, 256);
  });
  TG = G; // blk/fin بيضيفوا على المجموعة دي
  try {
    {
      const wt = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: 0x2d6b88 }));
      wt.rotation.x = -Math.PI / 2;
      wt.position.y = -0.5;
      G.add(wt);
      const gt2 = new THREE.CanvasTexture(concC(QN().ct, '#6d706c', 0));
      gt2.wrapS = gt2.wrapT = THREE.RepeatWrapping;
      gt2.repeat.set(12, 12);
      gt2.anisotropy = 4;
      const pg = new THREE.Mesh(
        new THREE.PlaneGeometry(140, 140),
        new THREE.MeshPhongMaterial({ map: gt2, bumpMap: gt2, bumpScale: 0.7, specular: 0x1c1c1c, shininess: 16 }),
      );
      pg.rotation.x = -Math.PI / 2;
      pg.receiveShadow = true;
      G.add(pg);
      blk(140, 0.5, 2, 0, 69, mat(0xb8b5ab), { nc: 1 });
      // سفينة على الرصيف
      {
        const sh = MD.ship();
        fin(sh, -5, 80);
      }
      for (let i = 0; i < 7; i++)
        blk(6, 2.6, 2.4, -4 + i * 6.4 - 12, 80 + (i % 2 ? 3 : -3), ctn(pal[i % 5]), { y: 10, nc: 1 });
      // حاويات السور (ثلاث جهات) والمياه من ناحية السفينة
      for (let i = -10; i <= 10; i++) {
        const x = i * 6.4;
        blk(6, 2.6, 2.4, x, -64, ctn(pal[(i + 10) % 5]), { nc: 1 });
        if (i % 3 == 0) blk(6, 2.6, 2.4, x, -64, ctn(pal[(i + 12) % 5]), { y: 2.6, nc: 1 });
      }
      for (const sx of [-1, 1])
        for (let i = -9; i <= 9; i++) {
          const z = i * 6.4;
          blk(2.4, 2.6, 6, sx * 64, z, ctn(pal[(i + 11) % 5]), { nc: 1 });
          if (i % 2 == 0) blk(2.4, 2.6, 6, sx * 64, z, ctn(pal[(i + 13) % 5]), { y: 2.6, nc: 1 });
        }
      // ونشات الحاويات (جسر)
      const crane = (x, z) => {
        const m = MD.legMat();
        blk(1.4, 18, 1.4, x - 9, z, m);
        blk(1.4, 18, 1.4, x + 9, z, m);
        fin(MD.crane(), x, z);
      };
      crane(0, 28);
      crane(0, -28);
      // مستودع + خزانات
      blk(40, 9, 14, 10, -52, MD.corrMat(0x8a8f8a));
      blk(40, 0.3, 1.2, 10, -44.4, stripeM, { nc: 1 });
      const tank = (x, z, r) => {
        fin(MD.tank(r, 9), x, z);
        OB.push({ x, z, hx: r + 0.1, hz: r + 0.1 }, { x: x + r + 1.6, z, hx: 1.6, hz: 0.3 });
      };
      tank(-49, -40, 4.5);
      tank(-49, -29, 4.5);
      // حاويات موزعة بشبكة (عشوائي ثابت)
      const pdOk = (x, z) =>
        Math.hypot(x + 46, z - 46) > 15 &&
        Math.hypot(x - 46, z + 46) > 15 &&
        !(z < -42 && x > -12 && x < 32) &&
        Math.hypot(x + 49, z + 35) > 12 &&
        !(Math.abs(Math.abs(x) - 9) < 2.5 && Math.abs(Math.abs(z) - 28) < 2.5);
      let pn = 0;
      for (let gx = -3; gx <= 3; gx++)
        for (let gz = -3; gz <= 3; gz++) {
          const x = gx * 16 + (rnd() - 0.5) * 4,
            z = gz * 16 + (rnd() - 0.5) * 4;
          if (!pdOk(x, z) || rnd() < 0.3 || (gx == 0 && gz == 0)) continue;
          pn++;
          const r = rnd() < 0.5,
            w = r ? 2.4 : 6,
            d = r ? 6 : 2.4;
          blk(w, 2.6, d, x, z, ctn(pal[pn % 5]));
          if (rnd() < 0.45) blk(w, 2.6, d, x, z, ctn(pal[(pn + 2) % 5]), { y: 2.6, nc: 1 });
          if (rnd() < 0.5) {
            const ox = r ? 2.8 : 0,
              oz = r ? 0 : 2.8;
            blk(w, 2.6, d, x + ox, z + oz, ctn(pal[(pn + 1) % 5]));
          }
        }
      // كتلة حماية وسط الخريطة
      blk(2, 1.4, 8, 0, 0, cnM);
      blk(8, 1.4, 2, 8, -6, cnM);
      blk(8, 1.4, 2, -8, 6, cnM);
      [
        [-26, 10],
        [26, -10],
        [-10, -22],
        [10, 22],
      ].forEach((c) => lamp(c[0], c[1]));
      [
        [-20, 40],
        [-16, 42],
        [-12, 40],
        [40, -20],
        [44, -24],
      ].forEach((c) => cone(c[0], c[1]));
    }
  } finally {
    TG = null;
  }
  const pdOB = OB.splice(ob0),
    pdOM = OM.splice(om0); // صناديق التصادم ومجسمات الرصاص بتاعة الميناء بس

  /* ---------- بيئة الميناء: بقع على الرصيف + أرصفة وونشات بعيدة + موج وسحب ورغوة + ظلال تلامس ---------- */
  // الميناء: بقع على الرصيف + رصيف وونشات بعيدة + موج متحرك
  G.add(decalPlane(128, 0.012, 2, '34,28,22'));
  {
    const it = [],
      pal2 = [0x2f6fa8, 0xcf8a2a, 0x3f7f4a, 0xb2432a, 0x7a7f84],
      bx = new THREE.BoxGeometry(1, 1, 1);
    const dock = (ax) => {
      const D = ax ? -105 : 105;
      const P = (a, b) => (ax ? [a, b] : [b, a]);
      let q = P(0, D);
      it.push([bx, 0x6b6a66, q[0], 0.5, q[1], 0, 0, 0, ax ? 140 : 18, 1.6, ax ? 18 : 140]);
      for (let i = 0; i < 15; i++) {
        const a = -66 + i * 9.4,
          h = 1 + ((dr() * 3) | 0),
          b = D + (dr() - 0.5) * 8;
        for (let k = 0; k < h; k++) {
          q = P(a, b);
          it.push([bx, pal2[(dr() * 5) | 0], q[0], 2.3 + k * 2.6, q[1], 0, 0, 0, ax ? 8 : 2.4, 2.6, ax ? 2.4 : 8]);
        }
      }
      for (const a of [-40, 0, 38]) {
        const b = D + (ax ? -5 : 5);
        for (const dx of [-4, 4])
          for (const dz of [-3, 3]) {
            q = P(a + dx, b + dz);
            it.push([bx, 0xc9a227, q[0], 10, q[1], 0, 0, 0, 1, 20, 1]);
          }
        q = P(a, b);
        it.push([bx, 0xc9a227, q[0], 20.6, q[1], 0, 0, 0, ax ? 11 : 1.4, 1.3, ax ? 1.4 : 11]);
        q = P(a + (ax ? 0 : 0), b + (ax ? -18 : 0));
        q = ax ? [a, b - 14] : [b - 14, a];
        it.push([bx, 0xb08a1e, q[0], 21, q[1], 0, 0, 0, ax ? 1.4 : 30, 1, ax ? 30 : 1.4]);
      }
    };
    dock(1);
    dock(0);
    G.add(new THREE.Mesh(mgv(it), new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  const rpT = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    x.lineCap = 'round';
    for (let i = 0; i < 170; i++) {
      const px = dr() * 256,
        py = dr() * 256,
        l = 6 + dr() * 16;
      x.strokeStyle = 'rgba(255,240,210,' + (0.12 + dr() * 0.2) + ')';
      x.lineWidth = 1 + dr() * 1.4;
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(px + l / 2, py - 2, px + l, py);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(60, 60);
    t.anisotropy = 4;
    return t;
  })();
  {
    const rip = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 600),
      new THREE.MeshBasicMaterial({ map: rpT, transparent: true, depthWrite: false, opacity: 0.55 }),
    );
    rip.rotation.x = -Math.PI / 2;
    rip.position.y = -0.46;
    G.add(rip);
  }
  mkClouds(G, '255,226,196', 10);
  // رغوة الموج على حافة رصيف الميناء
  {
    const t = cvt(256, 64, (x) => {
      const g = x.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,.85)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 500; i++) {
        x.fillStyle = 'rgba(255,255,255,' + dr() * 0.5 + ')';
        x.fillRect(dr() * 256, dr() * 64, 2 + dr() * 5, 1 + dr() * 2);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(24, 1);
    const fm = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.7 });
    for (const q of [
      [0, 73, 0],
      [0, -73, 0],
      [73, 0, 1],
      [-73, 0, 1],
    ]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(146, 6), fm);
      m.rotation.x = -Math.PI / 2;
      if (q[2]) m.rotation.z = Math.PI / 2;
      m.position.set(q[0], -0.42, q[1]);
      G.add(m);
    }
  }
  contactShadows(pdOB, 0.02, G);

  /* ---------- ربط الخريطة باللعبة ---------- */
  MPS.port = {
    n: 'الميناء',
    b: 60,
    a: [-46, 46],
    e: [46, -46],
    r: 7,
    s: [0, 0],
    y: -Math.PI / 4,
    ob: pdOB,
    om: pdOM,
    bg: pdBg,
    fog: new THREE.Fog(0xd9a77a, 30, 115),
    hi: 0.85,
    si: 0.7,
  };
  CRC.port = [
    [-38, 40],
    [-34, 44],
    [-40, 34],
    [-44, 36],
    [-30, 38],
  ]; // صندوق ذخيرة عند قاعدة كل فريق (التاني بيتحسب مقلوب)
  TRC.port = [
    [-30, -10],
    [30, 12],
  ]; // العربيتين
  G.visible = MP === MPS.port;

  // loadMap في game.js مش بتعرف حاجة عن الميناء: بنلفّها هنا عشان نظهر/نخفي المجموعة ونظبط وهج الشمس
  const _loadMap = loadMap;
  loadMap = function (k) {
    _loadMap(k);
    const on = MP === MPS.port;
    G.visible = on;
    if (on) flare.material.opacity = 0.7; // شمس الغروب أهدى من المطار (.9)
  };
  if (MP === MPS.port) loadMap('port');

  // تحريك الموج: تابع للميناء بس، وبيشتغل وهي ظاهرة
  let _rt = performance.now();
  (function rippleTick(now) {
    const dt = Math.min(0.1, (now - _rt) / 1000 || 0);
    _rt = now;
    if (G.visible) {
      rpT.offset.x += dt * 0.012;
      rpT.offset.y += dt * 0.005;
    }
    requestAnimationFrame(rippleTick);
  })(_rt);
})();
