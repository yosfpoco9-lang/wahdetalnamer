/* airport.js — خريطة المطار (316×236 متر): ترمينال زجاجي، 3 طيارات، جسور صعود، هناجر، برج، مبنى تحت الإنشاء، شحن، عربيات.
   بتتحمّل بعد game.js وبتملا MPS.airport (الخريطة القديمة اتشالت من game.js).
   المجسمات الثابتة بتتدمج في قطع كبيرة (حسب المربع اللي واقعة فيه) عشان عدد الرسم يقل على الموبايل،
   وصناديق التصادم (OB) محسوبة من نفس مدير التخطيط بتاع الخريطة. التوزيع العشوائي بـ seed ثابت فبيطلع واحد عند كل اللاعبين. */
(function () {
  'use strict';
  const G = new THREE.Group(),
    Q = G; // Q = الأب اللي كل المجسمات بتتضاف عليه
  const BA = [-128, -8],
    BE = [128, -8]; // قاعدتك وقاعدة العدو (قدام بعض على محور x)
  let rotor = null;
  try {
    const M = (c) => new THREE.MeshLambertMaterial({ color: c });

    function box(w, h, d, c, x, y, z, p, o) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        o ? new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: o }) : M(c),
      );
      m.position.set(x, y + h / 2, z);
      m.castShadow = !o;
      m.receiveShadow = true;
      (p || Q).add(m);
      return m;
    }
    function cyl(r, l, c, x, y, z, p, seg) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg || 14), M(c));
      m.position.set(x, y, z);
      m.castShadow = true;
      (p || Q).add(m);
      return m;
    }
    /* ---------- layout manager: every object reserves its footprint ---------- */
    const occ = [],
      solids = [],
      skipped = [];
    const hit = (a, b, m) => a[0] < b[1] + m && a[1] > b[0] - m && a[2] < b[3] + m && a[3] > b[2] - m;
    const free = (r, m = 1.4) => !occ.some((o) => hit(r, o, m));
    function rect(x, z, hw, hd, ry) {
      const c = Math.abs(Math.cos(ry || 0)),
        s = Math.abs(Math.sin(ry || 0));
      const ex = c * hw + s * hd,
        ez = s * hw + c * hd;
      return [x - ex, x + ex, z - ez, z + ez];
    }
    function putNear(name, x, z, hw, hd, ry, build, solid) {
      for (let r = 0; r <= 44; r += 4)
        for (let k = 0; k < (r ? 12 : 1); k++) {
          const a = (k / 12) * 6.283 + r,
            px = x + Math.cos(a) * r,
            pz = z + Math.sin(a) * r;
          if (Math.abs(px) > 146 || Math.abs(pz) > 108 || !free(rect(px, pz, hw, hd, ry))) continue;
          return put(name, px, pz, hw, hd, ry, () => build(px, pz), solid);
        }
      skipped.push(name);
      return false;
    }
    function put(name, x, z, hw, hd, ry, build, solid, force) {
      const r = rect(x, z, hw, hd, ry);
      if (!force && !free(r)) {
        skipped.push(name);
        return false;
      }
      occ.push(r);
      // التصادم لازم يطابق المجسم المدوّر، وليس الـ AABB الكبير الذي يحجز زوايا فارغة.
      if (solid !== false) ob(x, z, ry, -hw, hw, -hd, hd);
      build();
      return true;
    }
    function tex(base, spots, n) {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < n; i++) {
        g.fillStyle = spots[i % spots.length];
        g.globalAlpha = 0.25;
        g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 10, 2 + Math.random() * 10);
      }
      g.strokeStyle = 'rgba(0,0,0,.22)';
      g.lineWidth = 1;
      for (let i = 0; i < 7; i++) {
        let x = Math.random() * 256,
          y = Math.random() * 256;
        g.beginPath();
        g.moveTo(x, y);
        for (let j = 0; j < 5; j++) {
          x += Math.random() * 40 - 12;
          y += Math.random() * 40 - 12;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    }
    const gt = tex('#85847f', ['#777670', '#94938d', '#6b6a65'], 600);
    gt.repeat.set(70, 70);
    const at = tex('#9c9b96', ['#8c8b86', '#adaca6', '#807f7a'], 700);
    at.repeat.set(26, 19);
    function slab(w, d, t, x, z, y) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), new THREE.MeshLambertMaterial({ map: t }));
      m.position.set(x, y, z);
      m.receiveShadow = true;
      Q.add(m);
    }
    slab(900, 900, gt, 0, 0, -0.12);
    slab(330, 250, at, 0, 0, -0.1);
    // apron markings
    box(290, 0.12, 0.5, 0xe8e6dc, 0, 0, -16);
    box(0.5, 0.12, 100, 0xe8e6dc, -10, 0, 34);
    box(0.5, 0.12, 100, 0xe8e6dc, 120, 0, 34);
    for (let i = -6; i <= 6; i++) box(0.4, 0.12, 8, 0xe8e6dc, i * 22, 0, -18);
    for (let x = -150; x <= 150; x += 10) [-15.4, -16.6].forEach((z) => box(0.3, 0.25, 0.3, 0x2a6af0, x, 0, z));
    arc(-60, 60, 45, 0, Math.PI * 1.2, 0xe8e6dc, 0.7);
    arc(70, 70, 52, Math.PI * 0.8, Math.PI * 2, 0xe8e6dc, 0.7);
    arc(10, 40, 60, Math.PI * 1.1, Math.PI * 1.7, 0xe6c020, 0.6);
    arc(-10, -20, 70, 0, Math.PI * 0.6, 0xe8e6dc, 0.7);
    function plane(col, tail, x, ry, z) {
      const g = new THREE.Group(),
        sw = 0.45;
      const f = cyl(3.6, 48, col, 0, 6.8, 0, g, 20);
      f.rotation.z = Math.PI / 2;
      const n = new THREE.Mesh(new THREE.SphereGeometry(3.6, 20, 12), M(col));
      n.scale.set(1.5, 1, 1);
      n.position.set(24, 6.8, 0);
      n.castShadow = true;
      g.add(n);
      const tc = new THREE.Mesh(new THREE.ConeGeometry(3.6, 10, 20), M(col));
      tc.rotation.z = Math.PI / 2;
      tc.position.set(-28, 7.4, 0);
      g.add(tc);
      [1, -1].forEach((k) => {
        const w = box(9, 0.7, 26, col, 3, 5, k * 14, g);
        w.rotation.y = -k * sw;
        w.position.x = -2;
        const e = cyl(1.7, 6, 0x606060, 5, 3.6, k * 11, g);
        e.rotation.z = Math.PI / 2;
        cyl(1.25, 0.4, 0x161616, 8.1, 3.6, k * 11, g, 16).rotation.z = Math.PI / 2;
        box(1.4, 1.2, 0.5, 0x606060, 3, 4.4, k * 11, g);
        box(1.6, 2.6, 0.25, tail, -7.4, 5, k * 25.4, g);
        const h = box(5, 0.5, 9, col, -27, 8.4, k * 5, g);
        h.rotation.y = -k * 0.4;
        for (let q = 0; q < 16; q++) box(1, 0.9, 0.1, 0x2a4a6a, 15 - q * 2.2, 7.4, k * 3.62, g);
      });
      box(8, 11, 0.9, tail, -26, 8, 0, g).rotation.z = -0.4;
      box(4, 2.2, 0.2, 0x2a4a6a, 22, 8, 0, g);
      cyl(3.66, 7, tail, -12, 6.8, 0, g, 20).rotation.z = Math.PI / 2; // شريط لون الشركة
      box(1.4, 1, 4.6, 0x1c2b3a, 26, 7.7, 0, g);
      [-1, 1].forEach((k) => {
        box(1.6, 3.2, 0.1, 0x8a8d92, 17.5, 4.8, k * 3.65, g);
        box(1.4, 3, 0.1, 0x8a8d92, -15, 4.8, k * 3.65, g);
      });
      box(0.6, 0.5, 0.6, 0xe02020, -24, 12.2, 0, g);
      box(40, 0.4, 3.4, 0x6a6e74, 0, 3.3, 0, g); // زجاج القمرة
      box(0.5, 3, 0.5, 0x777777, 19, 0.3, 0, g);
      [-0.55, 0.55].forEach((b) => wh(0.55, 0.45, 19, 0.55, b, g)); // عجلة الأنف
      [-4.8, 4.8].forEach((b) => {
        box(0.7, 3.1, 0.7, 0x777777, 0, 0.3, b, g);
        [-0.6, 0.6].forEach((d) => wh(0.95, 0.7, d, 0.95, b, g));
      }); // العجل الرئيسي

      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function wh(r, l, x, y, z, g) {
      cyl(r, l, 0x141414, x, y, z, g).rotation.x = Math.PI / 2;
      cyl(r * 0.55, l + 0.06, 0x9a9ca0, x, y, z, g, 10).rotation.x = Math.PI / 2;
    }
    function lamps(g, xf, y, zz, xr) {
      [-1, 1].forEach((k) => {
        box(0.12, 0.3, 0.5, 0xfff2b0, xf, y, k * zz - 0.25, g);
        if (xr !== undefined) box(0.12, 0.3, 0.5, 0xc02020, xr, y, k * zz - 0.25, g);
      });
    }
    /* أوتوبيس مفصلي مجوف (بدون ميل ry عشان التصادم مضبوط): بابين على الجنب، كراسي، أعمدة مسك، كابينة سواق. ملحوظة: ry لازم يبقى 0 */
    function bus(x, z, ry, c) {
      const g = new THREE.Group(),
        B = 0x25458f,
        Cr = 0xf4f1e6,
        K = 0x2c4258,
        GL = 0x9ad0e8;
      const wp = (x0, x1, zc) => {
        const w = x1 - x0,
          m = (x0 + x1) / 2;
        box(w, 0.9, 0.2, B, m, 0.12, zc, g);
        box(w, 0.4, 0.2, 0xe8c21c, m, 1.02, zc, g);
        box(w, 1, 0.2, Cr, m, 1.42, zc, g);
        box(w, 1.5, 0.12, GL, m, 2.42, zc, g, 0.35);
        box(w, 0.63, 0.2, K, m, 3.92, zc, g);
      };
      const ep = (xc) => {
        box(0.2, 1.9, 3.4, B, xc, 0.12, 0, g);
        box(0.12, 1.9, 3.2, GL, xc, 2.02, 0, g, 0.35);
        box(0.2, 0.63, 3.4, K, xc, 3.92, 0, g);
      };
      const sd = (a, x0, x1, zs, h) => {
        const cx = (x0 + x1) / 2,
          w = x1 - x0;
        box(w, 0.25, 0.7, B, cx, 0.5, zs * 1.3, g);
        box(w, 0.38, 0.6, 0x2a2a2a, cx, 0.12, zs * 1.3, g);
        box(w, 0.6, 0.1, 0x1c3670, cx, 0.78, zs * 1.6, g);
        sol(x + cx, z + zs * 1.3, w / 2, 0.4, 0.95);
      };
      [-4.6, 4.6].forEach((a) => {
        box(8, 0.12, 3.6, 0x55524c, a, 0, 0, g);
        box(8, 0.25, 3.6, Cr, a, 4.55, 0, g);
        box(7.9, 0.15, 3.5, 0xd8d4c8, a, 4.8, 0, g);
        wp(a - 4, a + 4, -1.7);
        wp(a - 4, a - 1.1, 1.7);
        wp(a + 1.1, a + 4, 1.7);
        box(2.2, 1.45, 0.2, Cr, a, 3.1, 1.7, g);
        rr(x + a - 4, x + a + 4, z - 1.8, z - 1.6);
        rr(x + a - 4, x + a - 1.1, z + 1.6, z + 1.8);
        rr(x + a + 1.1, x + a + 4, z + 1.6, z + 1.8);
        sd(a, a - 3.8, a + 3.8, -1);
        sd(a, a - 3.8, a - 1.4, 1);
        sd(a, a + 1.4, a + 3.8, 1);
        box(0.08, 3.7, 0.08, 0xd0d0d0, a - 1, 0.12, 0.6, g);
        box(0.08, 3.7, 0.08, 0xd0d0d0, a + 1, 0.12, -0.6, g);
        box(7.4, 0.08, 0.08, 0xd0d0d0, a, 3.8, 0, g);
        box(6, 0.1, 0.4, 0xfff4c8, a, 4.45, 0, g);
      });
      ep(-8.6);
      ep(8.6);
      rr(x - 8.7, x - 8.5, z - 1.8, z + 1.8);
      rr(x + 8.5, x + 8.7, z - 1.8, z + 1.8);
      [-1.7, 1.7].forEach((zc) => {
        box(1.2, 4.43, 0.1, 0x1a1a1a, 0, 0.12, zc, g);
      });
      box(1.2, 0.25, 3.6, 0x1a1a1a, 0, 4.55, 0, g);
      box(1.2, 0.12, 3.6, 0x777777, 0, 0, 0, g);
      rr(x - 0.7, x + 0.7, z - 1.8, z - 1.6);
      rr(x - 0.7, x + 0.7, z + 1.6, z + 1.8);
      box(0.8, 0.9, 3.2, 0x2a2a2a, 7.9, 0.12, 0, g);
      sol(x + 7.9, z, 0.45, 1.6, 1);
      box(0.1, 0.5, 0.5, 0x111111, 7.4, 1.5, 0.6, g);
      box(0.7, 0.15, 0.8, 0x222222, 6.6, 0.55, 0.6, g);
      box(0.15, 0.9, 0.8, 0x222222, 6.2, 0.6, 0.6, g);
      sol(x + 6.4, z + 0.6, 0.5, 0.5, 0.6);
      box(0.1, 0.5, 2, 0xff9020, 8.55, 3.9, 0, g);
      lamps(g, 8.62, 0.9, 1.2, -8.62);
      [-7, -2.5, 2.5, 7].forEach((a) => [-2, 2].forEach((b) => wh(0.8, 0.5, a, 0.8, b, g)));
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function suv(x, z, ry) {
      const g = new THREE.Group();
      lamps(g, 2.72, 1.1, 0.9, -2.72);
      box(0.1, 0.7, 2, 0x1c2b3a, 1.1, 2.4, 0, g);
      box(2.4, 0.6, 0.1, 0x1c2b3a, -0.4, 2.5, 1.12, g);
      box(2.4, 0.6, 0.1, 0x1c2b3a, -0.4, 2.5, -1.12, g);
      box(5.4, 1.6, 2.4, 0xf4f4f0, 0, 0.5, 0, g);
      box(3, 1.2, 2.2, 0xf4f4f0, -0.4, 2.1, 0, g);
      box(5.5, 0.3, 2.5, 0x4caf50, 0, 1.2, 0, g);
      [-1.7, 1.7].forEach((a) => [-1.2, 1.2].forEach((b) => wh(0.5, 0.4, a, 0.5, b, g)));
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function armored(x, z, ry) {
      const g = new THREE.Group();
      lamps(g, 3.72, 1.2, 1.2);
      box(0.1, 0.7, 2.2, 0x1c2b3a, 3.72, 2.7, 0, g);
      box(7, 1.6, 3.2, 0x4a4430, 0, 0.6, 0, g);
      box(3, 1.8, 3, 0x4a4430, 2.2, 2.2, 0, g);
      box(3.6, 2.6, 2.6, 0x8a6a30, -1.6, 2.2, 0, g);
      box(0.3, 0.3, 3, 0x222, -3.5, 4.6, 0, g);
      [-2.4, 2.4].forEach((a) => [-1.6, 1.6].forEach((b) => wh(0.7, 0.5, a, 0.7, b, g)));
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function firetruck(x, z, ry) {
      const g = new THREE.Group();
      lamps(g, 6.82, 1.3, 1.4, -6.02);
      box(12, 3, 3.8, 0xe3b524, 0, 1, 0, g);
      box(3.6, 3.6, 3.6, 0xe3b524, 5, 1, 0, g);
      box(0.3, 1.4, 3.3, 0x1f2f3a, 6.8, 2.9, 0, g);
      box(0.8, 0.4, 3, 0x2a62d6, 5, 4.6, 0, g);
      cyl(1.3, 8, 0xd9ab20, -1.5, 5.2, 0, g, 16).rotation.z = Math.PI / 2;
      [-4.5, -1, 5].forEach((a) => [-1.9, 1.9].forEach((b) => wh(0.95, 0.7, a, 0.95, b, g)));
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function fueltruck(x, z, ry) {
      const g = new THREE.Group();
      lamps(g, 4.92, 1.2, 1.1, -4.52);
      box(9, 1.2, 2.8, 0x3a3a3a, 0, 0.7, 0, g);
      box(2.6, 2.4, 2.8, 0xe8e8e0, 3.6, 1.9, 0, g);
      box(0.3, 1.1, 2.5, 0x1f2f3a, 5, 2.8, 0, g);
      cyl(1.5, 6.2, 0xd9d9d2, -1.2, 2.9, 0, g, 18).rotation.z = Math.PI / 2;
      cyl(1.54, 1.4, 0xc0392b, -1.2, 2.9, 0, g, 18).rotation.z = Math.PI / 2;
      box(5.4, 0.3, 0.8, 0xaaaaaa, -1.2, 4.4, 0, g);
      [-3.5, -0.5, 3.6].forEach((a) => [-1.4, 1.4].forEach((b) => wh(0.75, 0.6, a, 0.75, b, g)));
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function barrier(x, z, ry, n) {
      const g = new THREE.Group();
      for (let k = 0; k < n; k++) {
        box(2.8, 1, 0.7, 0xb8b6ae, k * 3 - (n - 1) * 1.5, 0, 0, g);
        box(2.2, 0.3, 0.5, 0xa8a69e, k * 3 - (n - 1) * 1.5, 1, 0, g);
        box(2.8, 0.25, 0.72, 0xe6c020, k * 3 - (n - 1) * 1.5, 0.55, 0, g);
      }
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function drums(x, z) {
      const cs = [0x2d5f8a, 0xb5392b, 0x4a6a3a, 0x2d5f8a, 0x8a6a2a];
      [
        [0, 0],
        [1.1, 0.3],
        [0.4, 1.1],
        [-0.9, 0.8],
        [1.5, -1],
      ].forEach(([a, b], i) => {
        cyl(0.45, 1.1, cs[i], x + a, 0.55, z + b);
        cyl(0.47, 0.1, 0x222222, x + a, 0.55, z + b);
        cyl(0.43, 0.08, 0x3a3a3a, x + a, 1.12, z + b);
      });
    }
    function windsock(x, z) {
      cyl(0.5, 0.4, 0x666666, x, 0.2, z);
      cyl(0.12, 9, 0x888888, x, 4.5, z);
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3, 8), M(0xe8601c));
      s.rotation.z = -Math.PI / 2;
      s.position.set(x + 1.6, 8.6, z);
      Q.add(s);
    }
    function tug(x, z, ry) {
      const g = new THREE.Group();
      lamps(g, 1.52, 0.9, 0.6);
      box(3, 1.6, 2, 0xf0f0ea, 0, 0.6, 0, g);
      for (let k = 1; k < 4; k++) box(3.6, 1.2, 2.4, 0x2c2c2c, -k * 4.4, 0.5, 0, g);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function stairs(x, z, ry) {
      const g = new THREE.Group();
      box(6, 2.2, 2.6, 0xe8e8e0, 0, 0.5, 0, g);
      for (let i = 0; i < 6; i++) box(2.2, 0.3, 1.4, 0x9a9a92, 0, 0.5 + i * 0.75, 1.3 + i * 0.9, g);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function bridge(x, pz) {
      const zc = pz - 7.5;
      [
        [5.4, 4.8, 0xb9bcbc, -77.2, 3],
        [4.8, 4.4, 0xa6a9aa, -65.5, 3.2],
        [4.2, 4, 0x949798, -53.8, 3.4],
      ].forEach(([w, h, c, z, y]) => {
        box(w, h, 11.8, c, x, y, z);
        [-1, 1].forEach((k) => box(0.15, 1.1, 10.5, 0x2a4a6a, x + k * (w / 2 + 0.05), y + 2.2, z));
      });
      cyl(3.6, 5.5, 0xb0b0ac, x, 5.7, -83, null, 18);
      box(6, 5.5, 5, 0x8a8a86, x, 2.5, zc);
      box(6.4, 0.4, 1.2, 0xe6c020, x, 8, zc + 2.4);
      [-60, -72].forEach((z) => {
        box(0.9, 3, 0.9, 0x555555, x, 0.5, z);
        box(3, 0.5, 1.6, 0x333333, x, 0, z);
      });
    }
    function heli(x, z, ry) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 10), M(0x2f6fd0));
      b.scale.set(1.5, 1, 1);
      b.position.y = 3;
      b.castShadow = true;
      g.add(b);
      box(6, 0.5, 0.5, 0x2f6fd0, -5, 2.6, 0, g);
      box(0.4, 2, 0.4, 0x2f6fd0, -8, 2.6, 0, g);
      box(0.3, 0.3, 12, 0x222, 0, 5.6, 0, g);
      [-1.2, 1.2].forEach((a) => {
        box(6, 0.15, 0.2, 0x222, 0, 0.3, a, g);
        box(0.15, 2.2, 0.15, 0x222, -1.4, 0.3, a * 0.8, g);
        box(0.15, 2.2, 0.15, 0x222, 1.4, 0.3, a * 0.8, g);
      });
      box(1, 1, 2.2, 0x1c2b3a, 2.5, 3.2, 0, g);
      box(0.15, 1.8, 0.15, 0x222, -8, 3.2, 0.3, g);
      const rt = box(12, 0.3, 0.3, 0x222, 0, 5.6, 0, g);
      rotor = rt;
      rt.userData.keep = 1;
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    /* ---------- داخليات: أثاث (كراسي/مكاتب) + هناجر مجوفة + برج بسلم حلزوني + دور علوي في الترمينال ---------- */
    function sol(x, z, hw, hd, h) {
      const r = [x - hw, x + hw, z - hd, z + hd];
      if (h !== undefined) r.h = h;
      solids.push(r);
    }
    function rr(x0, x1, z0, z1) {
      solids.push([Math.min(x0, x1), Math.max(x0, x1), z0, z1]);
    }
    /* ob: تصادم مضبوط على حدود المجسم الفعلية. (x,z)=نقطة أصل المجسم، ry=دورانه، [lx0..lx1]×[lz0..lz1]=حدوده المحلية (محور x للأمام).
   الصندوق في اللعبة محاذي للمحاور (AABB)، فالمستطيل المايل بيتقسّم لقطع صغيرة عشان الأركان الفاضية ما تمنعش اللاعب. o={h} للي ينفع تطلعه، o={y0} للي اللاعب يعدّي تحته */
    function ob(x, z, ry, lx0, lx1, lz0, lz1, o) {
      const c = Math.cos(ry || 0),
        s = Math.sin(ry || 0),
        ac = Math.abs(c),
        as = Math.abs(s),
        d = Math.min(as, ac),
        big = o && o.y0 !== undefined,
        sg = d < 0.05 ? 1e9 : Math.max(big ? 7 : 1.2, (big ? 3 : 0.5) / d); // القطع اللي فوق راس اللاعب (y0) أخشن: ما بتأثرش إلا على اللي واقف عالي
      const nx = Math.max(1, Math.ceil((lx1 - lx0) / sg)),
        nz = Math.max(1, Math.ceil((lz1 - lz0) / sg)),
        wx = (lx1 - lx0) / nx,
        wz = (lz1 - lz0) / nz;
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const mx = lx0 + wx * (i + 0.5),
            mz = lz0 + wz * (j + 0.5),
            cx = x + mx * c + mz * s,
            cz = z - mx * s + mz * c,
            hx = (wx / 2) * ac + (wz / 2) * as,
            hz = (wx / 2) * as + (wz / 2) * ac;
          const r = [cx - hx, cx + hx, cz - hz, cz + hz];
          if (o) {
            if (o.h !== undefined) r.h = o.h;
            if (o.y0 !== undefined) r.y0 = o.y0;
          }
          solids.push(r);
        }
    }
    function chair(x, y, z, s, c) {
      c = c || 0x3a4a6a;
      box(0.7, 0.1, 0.7, c, x, y + 0.45, z);
      box(0.7, 0.7, 0.12, c, x, y + 0.55, z + 0.29 * s);
      [-0.28, 0.28].forEach((a) => [-0.28, 0.28].forEach((b) => box(0.08, 0.45, 0.08, 0x333, x + a, y, z + b)));
      sol(x, z, 0.38, 0.38, y + 0.5);
    }
    function desk(x, y, z, w, d, c) {
      box(w, 0.1, d, c || 0x7a5a3a, x, y + 0.75, z);
      [-1, 1].forEach((a) =>
        [-1, 1].forEach((b) => box(0.1, 0.75, 0.1, 0x333, x + a * (w / 2 - 0.1), y, z + b * (d / 2 - 0.1))),
      );
      sol(x, z, w / 2, d / 2);
    }
    function hangar(x, z) {
      const W = 0xb9b2a0,
        Z0 = z - 8,
        Z1 = z + 8;
      box(40, 0.1, 16, 0x5c5b57, x, 0, z);
      [-8, 8].forEach((a) => box(0.3, 0.02, 15, 0xd8b21f, x + a, 0.1, z));
      box(34, 0.02, 0.3, 0xd8b21f, x, 0.1, z - 6.5);
      box(40, 6, 0.6, W, x, 0, Z1 - 0.3);
      box(14, 1.4, 0.6, W, x, 4.6, Z0 + 0.3);
      box(40.6, 0.5, 16.6, 0x8d8a80, x, 6, z);
      [-1, 1].forEach((k) => {
        box(0.6, 6, 16, W, x + k * 19.7, 0, z);
        box(13, 6, 0.6, W, x + k * 13.5, 0, Z0 + 0.3);
        rr(x + k * 19.4, x + k * 20, Z0, Z1);
        rr(x + k * 7, x + k * 20, Z0 - 0.3, Z0 + 0.6);
      });
      rr(x - 20, x + 20, Z1 - 0.6, Z1);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 40, 20, 1, false, 0, Math.PI), M(0x8d8a80));
      r.rotation.z = Math.PI / 2;
      r.scale.x = 0.55;
      r.position.set(x, 6.25, z);
      r.castShadow = true;
      Q.add(r); // نص أسطوانة: القوس فوق السقف بس
      [0, 1, 4, 5].forEach((i) => box(5, 4.6, 0.3, 0xd8b21f, x - 17.5 + i * 7, 0, Z0 - 0.15));
      box(41, 0.4, 0.4, 0x555, x, 6, Z0 - 0.2);
      for (let i = 0; i < 5; i++) box(2.2, 0.2, 0.6, 0xfff4c8, x - 16 + i * 8, 5.8, z);
      box(8, 1, 0.2, 0x1b3f8f, x, 4.9, Z0 - 0.1);
      [-3, 3].forEach((a) => box(0.6, 0.4, 0.6, 0xfff4c8, x + a, 6.1, Z0 - 0.5));
      const rk = x - 11;
      [-6, 6].forEach((a) => [-0.45, 0.45].forEach((b) => box(0.15, 4.2, 0.15, 0x4a5a6a, rk + a, 0, Z1 - 1.2 + b))); // أرفف
      for (let k = 0; k < 3; k++) {
        box(12.4, 0.12, 1.1, 0x6a7a8a, rk, 0.7 + k * 1.4, Z1 - 1.2);
        for (let j = 0; j < 4; j++)
          box(
            1.6,
            0.9,
            0.8,
            [0xa08050, 0x5a7a9a, 0xb5392b, 0x7a8a5a][(j + k) % 4],
            rk - 4.5 + j * 3,
            0.82 + k * 1.4,
            Z1 - 1.2,
          );
      }
      rr(rk - 6.2, rk + 6.2, Z1 - 1.8, Z1 - 0.6);
      desk(x + 11, 0, Z1 - 1.4, 7, 1.4, 0x6a6a66);
      box(0.6, 0.5, 0.4, 0x333, x + 13, 0.85, Z1 - 1.4);
      chair(x + 11, 0, Z1 - 3.2, -1);
      box(1.4, 1.2, 0.9, 0xb5392b, x + 16.5, 0, Z1 - 1.5);
      sol(x + 16.5, Z1 - 1.5, 0.7, 0.45); // ورشة
      desk(x - 14, 0, Z0 + 3.5, 3, 1.4, 0xcfcfc9);
      chair(x - 14, 0, Z0 + 2, -1, 0x6a3f8f);
      chair(x - 14, 0, Z0 + 5, 1, 0x6a3f8f);
      chair(x - 16.2, 0, Z0 + 3.5, 1, 0x6a3f8f);
      box(0.5, 0.5, 0.5, 0x555, x - 13.2, 0.85, Z0 + 3.5); // استراحة الطاقم
      const en = cyl(1.1, 4, 0x8a8a86, x - 2, 1.9, z + 1, null, 16);
      en.rotation.z = Math.PI / 2;
      box(4.4, 0.8, 1.8, 0x333, x - 2, 0, z + 1);
      sol(x - 2, z + 1, 2.3, 1.2); // موتور على حامل
      box(1.8, 1.4, 1.8, 0xa08050, x + 4, 0, z - 3.5);
      box(1.8, 1.4, 1.8, 0x8f6f40, x + 5.9, 0, z - 3.5);
      box(1.8, 1.4, 1.8, 0xa08050, x + 5, 1.4, z - 3.5);
      sol(x + 5, z - 3.5, 1.9, 0.95);
      [0, 1, 2].forEach((k) => cyl(0.6, 0.5, 0x1a1a1a, x + 16, 0.25 + k * 0.5, Z0 + 2.5, null, 14));
      sol(x + 16, Z0 + 2.5, 0.7, 0.7);
      drums(x - 17, Z1 - 3);
      sol(x - 16.5, Z1 - 2.6, 1.6, 1.6);
    }
    /* برج المراقبة: جسم مجوف 12×12، سلم حلزوني حوالين عمود (بيطلع 24م) لغرفة التحكم الزجاجية. الارتفاع من EXH */
    function tower(cx, cz) {
      const C = 0xd8d0bc,
        H = 24,
        A = 0.698,
        T = 6.2832,
        N = 40;
      box(11, 0.12, 11, 0x77746c, cx, 0, cz);
      box(12, H, 0.5, C, cx, 0, cz - 5.75);
      box(12, H, 0.5, C, cx, 0, cz + 5.75);
      box(0.5, H, 11, C, cx - 5.75, 0, cz);
      box(0.5, H, 6, C, cx + 5.75, 0, cz - 2.5);
      box(0.5, H, 2.5, C, cx + 5.75, 0, cz + 4.25);
      box(0.5, H - 2.8, 2.5, C, cx + 5.75, 2.8, cz + 1.75); // الباب: فتحة 2.5م في الحيطة الشرقية
      rr(cx - 6, cx + 6, cz - 6, cz - 5.5);
      rr(cx - 6, cx + 6, cz + 5.5, cz + 6);
      rr(cx - 6, cx - 5.5, cz - 5.5, cz + 5.5);
      rr(cx + 5.5, cx + 6, cz - 5.5, cz + 0.5);
      rr(cx + 5.5, cx + 6, cz + 3, cz + 5.5);
      [5, 11, 17].forEach((y) =>
        [-3, 3].forEach((a) => {
          box(2, 1.4, 0.1, 0x1f2f3a, cx + a, y, cz - 6);
          box(2, 1.4, 0.1, 0x1f2f3a, cx + a, y, cz + 6);
        }),
      );
      box(5, H, 5, 0xbfb8a4, cx, 0, cz);
      const core = [cx - 2.5, cx + 2.5, cz - 2.5, cz + 2.5];
      core.h = H;
      solids.push(core);
      const E = T - 0.45,
        st = (E - A) / N;
      for (let k = 0; k < N + 3; k++) {
        const q = k < N,
          t = q ? A + (k + 0.5) * st : E + (k - N + 0.5) * 0.15,
          c = Math.cos(t),
          s = Math.sin(t),
          m = Math.max(Math.abs(c), Math.abs(s)),
          r = 4 / m; // 40 درجة + 3 درجات بسطة فوق (آخر 26°)
        box(
          3 / m,
          q ? (H * (k + 0.5)) / N : H,
          r * (q ? st : 0.15) * 1.3,
          k % 2 ? 0x9a978d : 0xa9a69c,
          cx + r * c,
          0,
          cz + r * s,
        ).rotation.y = -t;
      }
      box(3, H, 0.3, C, cx + 4, 0, cz);
      rr(cx + 2.5, cx + 5.5, cz - 0.15, cz + 0.15); // حيطة بتفصل أول السلم عن آخره
      const sl = (x0, x1, z0, z1) => box(x1 - x0, 0.3, z1 - z0, 0x6e6a60, (x0 + x1) / 2, H - 0.3, (z0 + z1) / 2);
      sl(cx - 6, cx + 2.5, cz - 6, cz + 6);
      sl(cx + 2.5, cx + 6, cz, cz + 6);
      box(12.2, 4.6, 0.2, 0x9ad0e8, cx, H, cz - 5.9, null, 0.35);
      box(12.2, 4.6, 0.2, 0x9ad0e8, cx, H, cz + 5.9, null, 0.35);
      box(0.2, 4.6, 12, 0x9ad0e8, cx - 5.9, H, cz, null, 0.35);
      box(0.2, 4.6, 12, 0x9ad0e8, cx + 5.9, H, cz, null, 0.35);
      [-5.9, 5.9].forEach((a) => [-5.9, 5.9].forEach((b) => box(0.4, 4.6, 0.4, 0x555, cx + a, H, cz + b)));
      box(13.4, 0.7, 13.4, 0x666, cx, H + 4.6, cz);
      box(10, 0.3, 10, C, cx, H + 5.3, cz);
      cyl(0.2, 8, 0x555, cx, H + 9.3, cz);
      box(0.5, 0.5, 0.5, 0xe02020, cx, H + 13.3, cz);
      box(0.1, 0.6, 1.8, 0x1b3f8f, cx + 6.05, 3.4, cz + 1.75);
      box(5, 1, 0.12, 0xb9b9b4, cx, H, cz - 2.44);
      box(5, 1, 0.12, 0xb9b9b4, cx, H, cz + 2.44);
      box(0.12, 1, 5, 0xb9b9b4, cx - 2.44, H, cz);
      box(0.12, 1, 2.5, 0xb9b9b4, cx + 2.44, H, cz + 1.25);
      rr(cx - 2.5, cx + 2.5, cz - 2.55, cz - 2.45);
      rr(cx - 2.5, cx + 2.5, cz + 2.45, cz + 2.55);
      rr(cx - 2.55, cx - 2.45, cz - 2.5, cz + 2.5);
      rr(cx + 2.4, cx + 2.6, cz, cz + 2.5);
      desk(cx, H, cz + 1.4, 3.8, 0.8, 0x4a4a46);
      [-1.2, 0, 1.2].forEach((a) => box(0.9, 0.6, 0.08, 0x1a3a5a, cx + a, H + 0.95, cz + 1.35));
      chair(cx - 0.6, H, cz + 0.3, -1, 0x333);
      chair(cx + 0.9, H, cz + 0.3, -1, 0x333);
    }
    /* الدور العلوي في الترمينال: سلم + بلكونة (sx=1 غرب، -1 شرق). الارتفاع 5م من EXH */
    function mezz(sx) {
      const X = (v) => v * sx,
        Z0 = TZ - 11.5,
        ZF = TZ,
        ZS = TZ + 9,
        HH = 5,
        bx = (w, h, d, c, x, y, z) => box(w, h, d, c, X(x), y, z),
        R = (a, b, z0, z1) => rr(X(a), X(b), z0, z1);
      bx(9.5, 0.4, 11.5, 0x6e6c68, -66.75, HH - 0.4, (Z0 + ZF) / 2);
      bx(5.5, HH - 0.4, 0.3, 0x8a8a86, -64.75, 0, ZF - 0.15);
      bx(0.3, HH - 0.4, 11.5, 0x8a8a86, -62.15, 0, (Z0 + ZF) / 2);
      bx(0.1, 1, 11.5, 0xb9b9b4, -62.15, HH, (Z0 + ZF) / 2);
      bx(5.5, 1, 0.1, 0xb9b9b4, -64.75, HH, ZF - 0.15);
      for (let i = 0; i < 15; i++) bx(4, (HH * (i + 0.5)) / 15, 0.6, 0x9a9a92, -69.5, 0, ZS - 0.3 - i * 0.6);
      [0, 1, 2].forEach((j) => bx(0.3, 2.4 + j * 1.7, 3, 0xc9c6bc, -67.4, 0, ZS - 1.5 - j * 3));
      R(-62.3, -62, Z0, ZF);
      R(-67.5, -62, ZF - 0.3, ZF);
      R(-67.55, -67.25, ZF, ZS);
      desk(X(-65), HH, Z0 + 2, 4, 1.1);
      chair(X(-66), HH, Z0 + 3.4, 1);
      chair(X(-64), HH, Z0 + 3.4, 1);
      bx(5, 0.3, 1.2, 0x6a3f8f, -65.5, HH + 0.45, Z0 + 7.5);
      bx(5, 0.8, 0.25, 0x58327a, -65.5, HH + 0.5, Z0 + 8.15);
      sol(X(-65.5), Z0 + 7.5, 2.5, 0.7, HH + 0.75);
    }
    function mast(x, z) {
      cyl(0.45, 30, 0x6a6a6a, x, 15, z);
      box(8.8, 0.5, 0.5, 0x555, x, 29.6, z);
      for (let k = 0; k < 6; k++) box(1.4, 0.7, 0.9, 0xfff4c8, x - 3.5 + k * 1.4, 30, z);
    }

    function arc(cx, cz, r, a0, a1, c, w) {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(r - w / 2, r + w / 2, 64, 1, a0, a1 - a0),
        new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(cx, 0.04, cz);
      m.receiveShadow = true;
      Q.add(m);
    }
    function label(t, x, y, z, w, h) {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = '#1b3f8f';
      g.fillRect(0, 0, 128, 64);
      g.fillStyle = '#fff';
      g.font = 'bold 44px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, 64, 34);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }),
      );
      m.position.set(x, y, z);
      Q.add(m);
    }
    function technical(x, z, ry) {
      const g = new THREE.Group();
      lamps(g, 2.82, 1.1, 0.8, -2.82);
      box(5.6, 1.2, 2.4, 0x5b5a3c, 0, 0.7, 0, g);
      box(2, 1.6, 2.3, 0x4f4e34, 1.6, 1.9, 0, g);
      box(1.9, 0.5, 2.2, 0x22303a, 1.7, 2.5, 0, g);
      box(3, 0.3, 2.4, 0x6a4a2c, -1.2, 1.9, 0, g);
      [-1.2, 1.2].forEach((s) => {
        box(3, 1.5, 0.15, 0x4a463a, -1.2, 2.2, s, g);
        box(3, 0.15, 0.15, 0x2b2b2b, -1.2, 3.7, s, g);
      });
      box(1.8, 0.25, 0.25, 0x222, -0.3, 3.5, 0, g);
      box(0.3, 1.4, 0.3, 0x333, -0.8, 2.2, 0, g);
      [-1.8, 1.8].forEach((a) => [-1.2, 1.2].forEach((b) => wh(0.6, 0.5, a, 0.6, b, g)));
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    /* ---------- terminal (north), hollow ---------- */
    const TZ = -95;
    put(
      'terminal',
      0,
      TZ,
      76,
      13,
      0,
      () => {
        box(144, 0.4, 24, 0x6e6c68, 0, 0, TZ);
        box(144, 13, 1, 0xc9c6bc, 0, 0, TZ - 12);
        [-72, 72].forEach((x) => box(1, 13, 24, 0xc9c6bc, x, 0, TZ));
        box(148, 1.6, 28, 0x2c2e30, 0, 13, TZ);
        box(110, 6, 16, 0x34373a, 0, 14.6, TZ);
        box(110, 3, 0.5, 0x15191c, 0, 16, TZ + 8.1);
        box(2, 7, 2, 0x555555, 0, 20.6, TZ);
        for (let k = 0; k < 4; k++) box(1.4, 0.5, 0.8, 0xdddddd, -1.5 + k, 27, TZ);
        for (let k = 0; k < 6; k++) {
          box(10, 0.8, 1.2, 0x6b6a66, -60 + k * 24, 0, TZ + 14.5);
          box(9, 0.9, 1, 0x2f7a3a, -60 + k * 24, 0.8, TZ + 14.5);
          sol(-60 + k * 24, TZ + 14.5, 5, 0.6, 1.7);
          box(14, 8, 1, 0xc9c6bc, -60 + k * 24, 0, TZ + 12);
          box(1.8, 13, 1.8, 0xa9a9a4, -48 + k * 24, 0, TZ + 13);
          sol(-48 + k * 24, TZ + 13, 0.9, 0.9);
        }
        box(144, 4, 0.4, 0x161b1f, 0, 9, TZ + 12.2);
        for (let x = -72; x <= 72; x += 2.5) box(0.5, 5, 0.9, 0x6c7078, x, 8.2, TZ + 12.9);
        for (let r = 0; r < 3; r++)
          for (let k = 0; k < 8; k++) {
            const sx = -56 + k * 16,
              sz = TZ - 4 + r * 4.5;
            box(8, 0.28, 1.6, 0x6a3f8f, sx, 0.5, sz);
            box(8, 0.9, 0.28, 0x58327a, sx, 0.5, sz - 0.85);
            [-3.8, -1.3, 1.3, 3.8].forEach((a) => box(0.14, 0.5, 1.2, 0x333, sx + a, 0, sz));
            [-4, -2, 0, 2, 4].forEach((a) => box(0.12, 0.35, 1.4, 0x3a2150, sx + a, 0.78, sz));
            sol(sx, sz, 4, 0.9, 0.78);
          }
        for (let k = 0; k < 5; k++)
          for (let r = 0; r < 2; r++) box(3, 0.15, 0.7, 0xfff6d0, -48 + k * 24, 12.8, TZ - 6 + r * 10);
        [1, -1].forEach(mezz);
        box(70, 3, 3, 0x4a4036, 0, 0, TZ - 9);
        rr(-35, 35, TZ - 10.5, TZ - 7.5);
        for (let k = -5; k <= 5; k++) box(0.3, 0.02, 22, 0xcfcac0, k * 12, 0.4, TZ);
        box(144, 0.02, 3, 0x8a8d92, 0, 0.4, TZ + 5);
        for (let k = 0; k < 5; k++) {
          box(3.6, 2.2, 0.3, 0x15202a, -56 + k * 28, 5, TZ - 11.4);
          box(3, 1.6, 0.1, 0x4a9be8, -56 + k * 28, 5.3, TZ - 11.2);
        }
        box(10, 4, 0.5, 0x111, 20, 6, TZ - 11.3);
        box(8, 0.6, 0.2, 0xd02020, 20, 7.7, TZ - 11.0);
        [-60, -30, 0, 30, 60].forEach((x) =>
          [-11, 11].forEach((z) => {
            box(3.2, 1.4, 2.2, 0x9a9a96, x, 14.6, TZ + z);
            box(2.4, 0.15, 1.6, 0x555, x, 16, TZ + z);
          }),
        );
        box(150, 1.4, 15, 0x77797b, 0, 12, TZ + 19);
        box(150, 0.5, 15.6, 0x3a3c3e, 0, 13.4, TZ + 19);
        for (let k = -3; k <= 3; k++) {
          box(2.6, 12, 2.6, 0x9c9c97, k * 22, 0, TZ + 25.5);
          sol(k * 22, TZ + 25.5, 1.3, 1.3);
        }
        [-31, 54].forEach((bx, i) => {
          box(7, 3.4, 0.4, 0x1b3f8f, bx, 13.9, TZ + 26.3);
          label(i ? '19' : '17', bx, 15.6, TZ + 26.55, 6.6, 3);
        });
      },
      false,
    );
    // terminal collision walls (player can only enter through the door gaps)
    solids.push([-72, 72, TZ - 12.5, TZ - 11.5], [-72.5, -71.5, TZ - 12, TZ + 12], [71.5, 72.5, TZ - 12, TZ + 12]);
    for (let k = 0; k < 6; k++) solids.push([-67 + k * 24, -53 + k * 24, TZ + 11.5, TZ + 12.5]);

    /* ---------- planes + bridges + stairs ---------- */
    const PZ = -38;
    /* تصادم الطيارة من أبعادها الفعلية: عجل الأنف (x=19) والعجل الرئيسي (x=0, z=±4.8) بس هما اللي على الأرض؛ البدن (3.2م) والمحركات (1.9م) فوق راس اللاعب فبيعدّي تحتهم */
    function planeOB(x, z, ry) {
      ob(x, z, ry, 18.4, 19.6, -0.8, 0.8);
      [-1, 1].forEach((k) => {
        ob(x, z, ry, -1.6, 1.6, k * 4.8 - 0.4, k * 4.8 + 0.4);
        ob(x, z, ry, 2, 8.2, k * 11 - 1.7, k * 11 + 1.7, { y0: 1.9 });
      });
      ob(x, z, ry, -33, 29.4, -3.6, 3.6, { y0: 3.2 });
    }
    put(
      'plane1',
      -45,
      PZ,
      31,
      28,
      0.08,
      () => {
        plane(0x2f72d6, 0xf2f2f2, -45, 0.08, PZ);
        planeOB(-45, PZ, 0.08);
      },
      false,
    );
    put(
      'plane2',
      40,
      PZ,
      31,
      28,
      -0.07,
      () => {
        plane(0xeeede6, 0x3a4252, 40, -0.07, PZ);
        planeOB(40, PZ, -0.07);
      },
      false,
    );
    put(
      'plane3',
      -104,
      50,
      31,
      28,
      0.9,
      () => {
        plane(0xe4e2da, 0x2e3a58, -104, 0.9, 50);
        planeOB(-104, 50, 0.9);
      },
      false,
    );
    /* الجسر مرفوع 3م: تحته عبور. اللي على الأرض هو رجلين الجسر (z=-60,-72) وقاعدتهم؛ النفق (3م) والكابينة (2.5م) فوق راس اللاعب */
    function bridgeOB(x) {
      [-60, -72].forEach((z) => {
        sol(x, z, 0.5, 0.5);
        sol(x, z, 1.5, 0.8, 0.5);
      });
      solids.push(
        Object.assign([x - 2.7, x + 2.7, -83, -47.9], { y0: 2.95 }),
        Object.assign([x - 3, x + 3, -48, -43], { y0: 2.5 }),
      );
    }
    put(
      'bridge1',
      -31,
      -65,
      3.4,
      19,
      0,
      () => {
        bridge(-31, PZ);
        bridgeOB(-31);
      },
      false,
      true,
    );
    put(
      'bridge2',
      54,
      -65,
      3.4,
      19,
      0,
      () => {
        bridge(54, PZ);
        bridgeOB(54);
      },
      false,
      true,
    );
    /* السلم: الجسم (6×2.6) + أول درجتين على الأرض؛ باقي الدرجات (من 2م) فوق راس اللاعب */
    function stairsOB(x, z) {
      ob(x, z, Math.PI, -3, 3, -1.3, 1.3);
      ob(x, z, Math.PI, -1.1, 1.1, 1.3, 2.9);
      ob(x, z, Math.PI, -1.1, 1.1, 2.9, 6.5, { y0: 2 });
    }
    put(
      'stairs1',
      -63,
      PZ + 10,
      3.2,
      6,
      0,
      () => {
        stairs(-63, PZ + 10.3, Math.PI);
        stairsOB(-63, PZ + 10.3);
      },
      false,
      true,
    );
    put(
      'stairs2',
      22,
      PZ + 10,
      3.2,
      6,
      0,
      () => {
        stairs(22, PZ + 10.3, Math.PI);
        stairsOB(22, PZ + 10.3);
      },
      false,
      true,
    );

    /* ---------- fixed landmarks ---------- */
    put('tower', 16, 102, 6.4, 6.4, 0, () => tower(16, 102), false);
    put(
      'unfinished',
      118,
      -72,
      16,
      9,
      0,
      () => {
        for (let f = 0; f < 4; f++) box(30, f ? 0.8 : 0.12, 16, 0xa9a69c, 118, f * 6, -72); // أرضية الدور الأرضي رفيعة عشان اللاعب ما يغطسش فيها
        for (let x = 0; x <= 30; x += 10) for (let z = 0; z <= 16; z += 8) sol(103 + x, -80 + z, 0.6, 0.6); // الأعمدة 1.2م
        for (let x = 0; x <= 30; x += 10)
          for (let z = 0; z <= 16; z += 8) box(1.2, 24, 1.2, 0x9a978d, 103 + x, 0, -80 + z);
        for (let x = 0; x <= 30; x += 10)
          for (let z = 0; z <= 16; z += 8) box(0.15, 3, 0.15, 0x7a5a3a, 103 + x, 24, -80 + z);
        box(1, 34, 1, 0xe0a020, 135, 0, -72);
        box(26, 0.6, 0.8, 0xe0a020, 125, 34, -72);
        box(3, 1.6, 2, 0x555555, 137, 32.6, -72);
        box(0.2, 8, 0.2, 0x333, 114, 26, -72);
        box(1.4, 1, 1.4, 0x777, 114, 25, -72);
        solids.push([134.5, 135.5, -72.5, -71.5]);
        box(31, 0.4, 0.4, 0xbca36a, 118, 24, -72);
        box(31, 0.4, 0.4, 0xbca36a, 118, 12, -64.2);
      },
      false,
    );
    put('hangar1', -25, 100, 21, 9, 0, () => hangar(-25, 100), false);
    put('hangar2', 60, 100, 21, 9, 0, () => hangar(60, 100), false);
    /* السير: طالع من الأرض لحد منصة فوق (ارتفاع 5م). اللاعب يقدر يطلعه (MP.gh)، والسير بيشده لفوق (MP.belt)، والشرايط الصفرا بتتحرك لفوق */
    const RT = { f: 13.7, h: -22.7, p: -26.7, tn: 5 / 36.4, hw: 2.4, spd: 3.2 };
    RT.th = Math.atan(RT.tn);
    RT.top = 0.15 + (RT.f - RT.h) * RT.tn;
    const rampH = (lz) => (lz > RT.f ? 0 : lz >= RT.h ? 0.15 + (RT.f - lz) * RT.tn : lz >= RT.p ? RT.top : 0);
    const bc = document.createElement('canvas');
    bc.width = 64;
    bc.height = 128;
    {
      const g = bc.getContext('2d');
      g.fillStyle = '#1d1d1d';
      g.fillRect(0, 0, 64, 128);
      g.fillStyle = '#e8c020';
      g.beginPath();
      g.moveTo(0, 56);
      g.lineTo(32, 30);
      g.lineTo(64, 56);
      g.lineTo(64, 80);
      g.lineTo(32, 54);
      g.lineTo(0, 80);
      g.closePath();
      g.fill();
    }
    const beltTex = new THREE.CanvasTexture(bc);
    beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping;
    beltTex.repeat.set(1, 36.4 / 4);
    const ramp = (cx, cz, yw) => {
      const o = new THREE.Group(),
        g = new THREE.Group(),
        L = 36.4 / Math.cos(RT.th);
      box(5, 0.6, L, 0x1d1d1d, 0, 0, 0, g);
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(4.4, L - 0.4), new THREE.MeshLambertMaterial({ map: beltTex }));
      bm.rotation.x = -Math.PI / 2;
      bm.position.y = 0.62;
      bm.receiveShadow = true;
      g.add(bm);
      [-2.8, 2.8].forEach((x) => box(0.7, 1.6, L, 0xb9b9b4, x, 0, 0, g));
      g.rotation.x = RT.th;
      g.position.set(0, 0.15 + 18.2 * RT.tn - 0.6 * Math.cos(RT.th), -4.5);
      o.add(g);
      box(5, 0.5, 4.2, 0x2a2a2a, 0, RT.top - 0.5, -24.8, o);
      [-2.3, 2.3].forEach((x) => box(0.18, 1.1, 4.2, 0xb9b9b4, x, RT.top, -24.8, o));
      box(4.8, 1.1, 0.18, 0xb9b9b4, 0, RT.top, -26.8, o);
      [-2.2, 2.2].forEach((x) => box(0.8, RT.top - 0.5, 0.8, 0x777777, x, 0, -25.6, o));
      [-2.6, 2.6].forEach((x) =>
        [-18, -6, 6].forEach((z) => box(0.8, Math.max(0.2, rampH(z) - 0.7), 0.8, 0x777777, x, 0, z, o)),
      );
      box(4.6, 1.2, 9, 0xf0f0ea, 0, 0.9, 20, o);
      box(3.8, 2.2, 3, 0xf0f0ea, 0, 0.9, 26, o);
      box(3.9, 0.8, 0.2, 0x1f2f3a, 0, 2.2, 27.55, o);
      [-2.4, 2.4].forEach((x) =>
        [17, 24].forEach((z) => {
          const w = cyl(0.9, 0.6, 0x111111, x, 0.9, z, o);
          w.rotation.z = Math.PI / 2;
        }),
      );
      o.position.set(cx, 0, cz);
      o.rotation.y = yw;
      Q.add(o);
    };
    const RMP = [
      { cx: -24.9, cz: 25.5, yw: -Math.PI / 3 },
      { cx: 24.9, cz: 25.5, yw: Math.PI / 3 },
    ];
    RMP.forEach((r, k) =>
      put(
        k ? 'rampR' : 'rampL',
        r.cx,
        r.cz,
        3.4,
        28,
        r.yw,
        () => {
          ramp(r.cx, r.cz, r.yw);
          ob(r.cx, r.cz, r.yw, -2.5, 2.5, 15.5, 27.5);
        },
        false,
        true,
      ),
    );
    const fire = new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff7a18 }));
    fire.position.set(0, 3, -27);
    Q.add(fire);
    const fi = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
    fi.position.set(0, 2.8, -27);
    Q.add(fi);
    const smoke = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(3 + i * 0.7, 10, 8),
        new THREE.MeshLambertMaterial({ color: 0x3a3632, transparent: true, opacity: 0.55 - i * 0.04 }),
      );
      m.position.set(i * 0.6, 7 + i * 5, -27);
      Q.add(m);
      smoke.push(m);
    }
    occ.push([-6, 6, -33, -21]);
    [BA, BE].forEach((b) => occ.push([b[0] - 13, b[0] + 13, b[1] - 13, b[1] + 13])); // قاعدتين: مساحة فاضية حوالين نقط الظهور
    /* ---------- شكاير رمل حوالين القاعدتين (غطا): بتتحط قبل العربيات والحاويات عشان ليها الأولوية ---------- */
    function sandWall(x, z, len) {
      const g = new THREE.Group(),
        n = Math.round(len / 1.4);
      for (let r = 0; r < 2; r++)
        for (let k = 0; k < n; k++)
          box(0.9, 0.8, 1.4, 0xb09a70, 0, r * 0.8, -len / 2 + 0.7 + k * 1.4 + (r % 2) * 0.5, g);
      g.position.set(x, 0, z);
      Q.add(g);
      sol(x, z + 0.15, 0.5, 5.15);
    }
    [
      [BA, 1],
      [BE, -1],
    ].forEach(([b, sg]) => {
      put('basecover', b[0] + 17 * sg, b[1] - 11, 0.9, 5.6, 0, () => sandWall(b[0] + 17 * sg, b[1] - 11, 10), false);
      put('basecover', b[0] + 17 * sg, b[1] + 9, 0.9, 5.6, 0, () => sandWall(b[0] + 17 * sg, b[1] + 9, 10), false);
    });

    put(
      'mastL',
      140,
      -30,
      3,
      3,
      0,
      () => {
        for (let y = 0; y < 14; y += 4) {
          box(0.35, 4, 0.35, 0x777, 139, y, -30);
          box(0.35, 4, 0.35, 0x777, 142, y, -30);
        }
        sol(139, -30, 0.25, 0.25);
        sol(142, -30, 0.25, 0.25);
      },
      false,
    );

    /* ---------- vehicles (checked against everything above) ---------- */
    [
      [-5, 48, 0, 0x3a9a4a],
      [-20, 60, 0, 0xe6c020],
      [35, 56, 0, 0x3a9a4a],
      [100, 52, 0, 0xe6c020],
      [-45, 70, 0, 0x3a9a4a],
    ].forEach(([x, z, r, c], i) => put('bus' + i, x, z, 8.8, 2.3, r, () => bus(x, z, r, c), false));
    [
      [-22, 22, 0.3],
      [60, 24, -0.2],
      [10, 30, 0.9],
    ].forEach(([x, z, r], i) =>
      putNear(
        'suv' + i,
        x,
        z,
        2.8,
        1.3,
        r,
        (X, Z) => {
          suv(X, Z, r);
          ob(X, Z, r, -2.76, 2.78, -1.25, 1.25);
        },
        false,
      ),
    );
    putNear(
      'armored',
      -38,
      8,
      3.8,
      1.8,
      0.4,
      (X, Z) => {
        armored(X, Z, 0.4);
        ob(X, Z, 0.4, -3.5, 3.8, -1.6, 1.6);
      },
      false,
    );
    put(
      'fire',
      110,
      24,
      5.8,
      1.9,
      Math.PI,
      () => {
        firetruck(110, 24, Math.PI);
        ob(110, 24, Math.PI, -6.1, 6.9, -1.9, 1.9);
      },
      false,
    );
    /* التراكتور: مقدمته عند الأصل وعربياته ورا (x من -15 لـ 1.6)، فالحجز والتصادم متمركزين على الشكل الفعلي مش على الأصل */
    const tugNear = (n, x, z, r) => {
      const c = Math.cos(r),
        s = Math.sin(r);
      putNear(
        n,
        x - 6.7 * c,
        z + 6.7 * s,
        8.4,
        1.3,
        r,
        (X, Z) => {
          const ox = X + 6.7 * c,
            oz = Z - 6.7 * s;
          tug(ox, oz, r);
          ob(ox, oz, r, -1.5, 1.65, -1, 1);
          for (let k = 1; k < 4; k++) ob(ox, oz, r, -k * 4.4 - 1.8, -k * 4.4 + 1.8, -1.2, 1.2);
        },
        false,
      );
    };
    tugNear('tug1', -40, 40, 0.05);
    tugNear('tug2', 30, 76, -0.1);
    put(
      'heli',
      135,
      64,
      6,
      6,
      0.6,
      () => {
        heli(135, 64, 0.6);
        ob(135, 64, 0.6, -3.6, 3.6, -2.4, 2.4);
      },
      false,
    );
    putNear(
      'fuel1',
      -62,
      80,
      4.8,
      1.7,
      0.1,
      (X, Z) => {
        fueltruck(X, Z, 0.1);
        ob(X, Z, 0.1, -4.6, 5, -1.4, 1.4);
      },
      false,
    );
    putNear(
      'fuel2',
      96,
      70,
      4.8,
      1.7,
      -0.2,
      (X, Z) => {
        fueltruck(X, Z, -0.2);
        ob(X, Z, -0.2, -4.6, 5, -1.4, 1.4);
      },
      false,
    );
    [
      [-70, 8, 0, 5],
      [70, 6, 0, 5],
      [0, 48, 0, 6],
      [-40, -5, 1.2, 3],
      [45, -8, -1.1, 3],
    ].forEach(([x, z, r, n], i) =>
      putNear(
        'barrier' + i,
        x,
        z,
        n * 1.5 + 0.3,
        0.7,
        r,
        (X, Z) => {
          barrier(X, Z, r, n);
          ob(X, Z, r, -(n * 1.5 - 0.1), n * 1.5 - 0.1, -0.36, 0.36);
        },
        false,
      ),
    );
    [
      [-18, -6],
      [30, 44],
      [-90, 36],
      [105, -40],
      [-100, -52],
      [70, 92],
    ].forEach(([x, z], i) =>
      putNear(
        'drums' + i,
        x,
        z,
        2,
        2,
        0,
        (X, Z) => {
          drums(X, Z);
          [
            [0, 0],
            [1.1, 0.3],
            [0.4, 1.1],
            [-0.9, 0.8],
            [1.5, -1],
          ].forEach(([a, b]) => sol(X + a, Z + b, 0.47, 0.47));
        },
        false,
      ),
    );
    putNear(
      'windsock',
      100,
      90,
      1.2,
      1.2,
      0,
      (X, Z) => {
        windsock(X, Z);
        sol(X, Z, 0.5, 0.5, 0.4);
      },
      false,
    );
    [
      [-14, 40],
      [-26, -2],
    ].forEach(([x, z], i) =>
      putNear(
        'sand' + i,
        x,
        z,
        4,
        1.5,
        0,
        (X, Z) => {
          for (let r = 0; r < 2; r++)
            for (let k = 0; k < 5; k++) box(1.4, 0.8, 0.9, 0xb09a70, X - 3.5 + k * 1.4 + (r % 2) * 0.7, r * 0.8, Z);
          sol(X - 0.35, Z, 3.85, 0.45);
        },
        false,
      ),
    );
    put(
      'cones',
      62,
      40,
      9,
      1,
      0,
      () => {
        for (let i = 0; i < 10; i++) {
          const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 8), M(0xe86a1c));
          c.position.set(54 + i * 1.8, 0.6, 40);
          c.castShadow = true;
          Q.add(c);
          box(0.9, 0.1, 0.9, 0x222222, 54 + i * 1.8, 0, 40);
          cyl(0.32, 0.2, 0xf4f4f0, 54 + i * 1.8, 0.7, 40, null, 8);
          sol(54 + i * 1.8, 40, 0.45, 0.45, 1.2);
        }
      },
      false,
    );
    [
      [-9, -12],
      [-30, 86],
    ].forEach(([x, z], i) =>
      put(
        'flag' + i,
        x,
        z,
        1,
        1,
        0,
        () => {
          cyl(0.12, 7, 0x888, x, 3.5, z);
          box(2.4, 1.5, 0.1, 0x8a5adf, x + 1.3, 5.2, z);
          cyl(0.25, 0.5, 0xd8b21f, x, 7.1, z, null, 8);
        },
        false,
      ),
    );

    function xpole(x, z) {
      const g = new THREE.Group();
      [0.6, -0.6].forEach((a) => {
        const b = box(0.35, 7, 0.35, 0x6a5a48, 0, 0, 0, g);
        b.position.y = 4.2;
        b.rotation.z = a;
      });
      cyl(0.5, 1.2, 0x555555, 0, 0.6, 0, g);
      g.position.set(x, 0, z);
      Q.add(g);
    }
    function beltloader(x, z, ry) {
      const g = new THREE.Group();
      box(8, 0.8, 2.4, 0xe8e8e0, 0, 0.7, 0, g);
      box(7, 0.3, 1.5, 0xb8c030, 0, 1.5, 0, g);
      [-3, 3].forEach((a) => [-1.2, 1.2].forEach((b) => wh(0.5, 0.4, a, 0.5, b, g)));
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    function uld(x, z, ry, c) {
      const g = new THREE.Group();
      box(4, 0.5, 4, 0xe8e8e2, 0, 0.5, 0, g);
      box(3.6, 3.8, 3.6, c, 0, 1, 0, g);
      box(3.65, 0.3, 3.65, 0x7a2a14, 0, 4.6, 0, g);
      box(3.7, 0.18, 3.7, 0x2a2a2a, 0, 2.6, 0, g);
      box(0.12, 3.7, 0.12, 0x2a2a2a, 1.82, 1, 1.82, g);
      box(0.12, 3.7, 0.12, 0x2a2a2a, -1.82, 1, -1.82, g);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      Q.add(g);
    }
    (function () {
      let sd = 5;
      const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      let n = 0,
        tr = 0;
      while (n < 9 && tr < 400) {
        tr++;
        const x = -140 + rnd() * 280,
          z = -12 + rnd() * 110;
        if (
          put(
            'xpole',
            x,
            z,
            1.8,
            1.8,
            0,
            () => {
              xpole(x, z);
              sol(x, z, 0.7, 0.7);
            },
            false,
          )
        )
          n++;
      }
    })();
    [[75, 46, 0.1]].forEach(([x, z, r], i) =>
      put(
        'belt' + i,
        x,
        z,
        4.2,
        1.4,
        r,
        () => {
          beltloader(x, z, r);
          ob(x, z, r, -4, 4, -1.2, 1.2);
        },
        false,
      ),
    );
    (function () {
      let sd = 9;
      const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const cs = [0xc2481c, 0xb83a1c, 0xc2481c, 0x9a2e1a];
      let n = 0,
        tr = 0;
      while (n < 14 && tr < 600) {
        tr++;
        const q = rnd(),
          x = q < 0.7 ? -70 + rnd() * 140 : q < 0.85 ? -150 + rnd() * 40 : 110 + rnd() * 40,
          z = q < 0.7 ? -80 + rnd() * 14 : -40 + rnd() * 50,
          r = rnd() * 3,
          c = cs[n % 4];
        if (
          put(
            'uld',
            x,
            z,
            2.7,
            2.7,
            r,
            () => {
              uld(x, z, r, c);
              ob(x, z, r, -2, 2, -2, 2);
            },
            false,
          )
        )
          n++;
      }
    })();
    const RG = new THREE.Group(); // مباني الأفق: مجسم واحد من غير ظل ولا تصادم
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2,
        d = 170 + Math.random() * 40;
      box(
        30 + Math.random() * 60,
        6 + Math.random() * 26,
        18 + Math.random() * 30,
        i % 3 ? 0xa4a6a8 : 0x93979b,
        Math.sin(a) * d * 1.35,
        0,
        Math.cos(a) * d,
        RG,
      ).rotation.y = -a;
    }
    put('burnbus', 0, -27, 9.5, 2.4, 0, () => bus(0, -27, 0, 0), false, true);
    put(
      'saucer',
      -122,
      -98,
      34,
      17,
      0,
      () => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M(0xcfcfca));
        m.scale.set(32, 10, 15);
        m.position.set(-122, 0, -98);
        m.castShadow = true;
        Q.add(m);
        const b = cyl(32, 2.2, 0x2a3a46, -122, 4.4, -98, null, 40);
        b.scale.set(1, 1, 0.47);
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          box(1.2, 0.7, 1, 0x8ae8ff, -122 + Math.cos(a) * 32.1, 3.9, -98 + Math.sin(a) * 15.1).rotation.y = -a;
        }
        for (let i = -5; i < 5; i++) {
          const zc = i * 3 + 1.5,
            zn = Math.max(0, Math.abs(zc) - 1.5);
          sol(-122, -98 + zc, 32 * Math.sqrt(Math.max(0, 1 - (zn * zn) / 225)), 1.5);
        }
      },
      false,
    );
    [
      [22, 16, 0.5],
      [-62, 24, -0.4],
      [88, 32, 2.6],
    ].forEach(([x, z, r], i) =>
      putNear(
        'tech' + i,
        x,
        z,
        3.4,
        1.8,
        r,
        (X, Z) => {
          technical(X, Z, r);
          ob(X, Z, r, -2.8, 2.9, -1.45, 1.45);
        },
        false,
      ),
    );
    /* ---------- scattered cargo / GSE, collision-free ---------- */
    (function () {
      let sd = 11;
      const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const cols = [0x6a7a7a, 0x4a8a8a, 0xc0501f, 0x8a8a84, 0x9a2e1a, 0x4a4a46, 0xd8d2bc];
      let n = 0,
        tries = 0;
      while (n < 24 && tries < 900) {
        tries++;
        const w = 3 + rnd() * 5,
          h = 1.2 + rnd() * 2,
          d = 1.6 + rnd() * 1.4,
          ry = rnd() * Math.PI;
        let x, z;
        const q = rnd();
        if (q < 0.55) {
          x = -145 + rnd() * 290;
          z = 12 + rnd() * 95;
        } else if (q < 0.8) {
          x = 96 + rnd() * 50;
          z = -60 + rnd() * 70;
        } else {
          x = -148 + rnd() * 22;
          z = -60 + rnd() * 60;
        }
        const c = cols[n % cols.length];
        if (
          put(
            'clutter',
            x,
            z,
            w / 2,
            d / 2,
            ry,
            () => {
              box(w, h, d, c, x, 0, z).rotation.y = ry;
              ob(x, z, ry, -w / 2, w / 2, -d / 2, d / 2, h <= 1.5 ? { h } : null);
            },
            false,
          )
        ) {
          n++;
        }
      }
      for (let gx = -135; gx <= 135; gx += 36)
        [-26, 26, 62, 98].forEach((gz) =>
          put(
            'mast',
            gx,
            gz,
            0.7,
            0.7,
            0,
            () => {
              mast(gx, gz);
              sol(gx, gz, 0.45, 0.45);
            },
            false,
          ),
        );
    })();
    /* ---------- boundary walls ---------- */

    box(318, 5, 1.4, 0xaaa8a2, 0, 0, 118);
    box(318, 5, 1.4, 0xaaa8a2, 0, 0, -118);
    box(1.4, 5, 236, 0xaaa8a2, -158, 0, 0);
    box(1.4, 5, 236, 0xaaa8a2, 158, 0, 0);
    [
      [318, 0, 118],
      [318, 0, -118],
    ].forEach(([w, x, z]) => box(w, 0.4, 1.8, 0x8a8884, x, 5, z));
    [-158, 158].forEach((x) => box(1.8, 0.4, 236, 0x8a8884, x, 5, 0));
    solids.push([-159, -157, -118, 118], [157, 159, -118, 118], [-159, 159, 117, 119], [-159, 159, -119, -117]);
    /* ---------- مباني الأفق + دمج المجسمات الثابتة ---------- */
    function mergeStatic(root, cell, shadow) {
      root.updateMatrixWorld(true);
      const meshes = [];
      root.traverse((o) => {
        if (o.isMesh) meshes.push(o);
      });
      const B = new Map(),
        v = new THREE.Vector3(),
        n = new THREE.Vector3(),
        nm = new THREE.Matrix3(),
        c = new THREE.Color();
      for (const m of meshes) {
        const mt = m.material;
        if (
          m.userData.keep ||
          !mt ||
          !mt.isMeshLambertMaterial ||
          mt.map ||
          mt.transparent ||
          mt.side !== THREE.FrontSide
        )
          continue;
        const g = m.geometry,
          pa = g.attributes.position,
          na = g.attributes.normal,
          ix = g.index,
          cnt = ix ? ix.count : pa.count,
          mw = m.matrixWorld;
        v.setFromMatrixPosition(mw);
        const key = cell === Infinity ? 'a' : Math.floor(v.x / cell) + ',' + Math.floor(v.z / cell);
        let b = B.get(key);
        if (!b) B.set(key, (b = { P: [], N: [], C: [] }));
        nm.getNormalMatrix(mw);
        c.copy(mt.color);
        const jit = 0.95 + 0.05 * (Math.abs(Math.sin(v.x * 12.9898 + v.z * 78.233) * 43758.5453) % 1);
        for (let i = 0; i < cnt; i++) {
          const j = ix ? ix.getX(i) : i;
          v.fromBufferAttribute(pa, j).applyMatrix4(mw);
          n.fromBufferAttribute(na, j).applyMatrix3(nm).normalize();
          const k = jit * (Math.abs(n.y) < 0.5 ? 0.76 + 0.24 * Math.min(1, Math.max(0, v.y / 5)) : 1); // ضلّ مصطنع عند أسفل الجدران
          b.P.push(v.x, v.y, v.z);
          b.N.push(n.x, n.y, n.z);
          b.C.push(c.r * k, c.g * k, c.b * k);
        }
        m.parent.remove(m);
        g.dispose();
      }
      const out = [],
        mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      for (const b of B.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
        const m = new THREE.Mesh(g, mat);
        m.castShadow = shadow;
        m.receiveShadow = true;
        root.add(m);
        out.push(m);
      }
      return out;
    }
    let chunks = [];
    try {
      chunks = mergeStatic(Q, 26, true);
    } catch (e) {
      console.error('airport merge failed', e);
      Q.traverse((o) => {
        if (
          o.isMesh &&
          !o.userData.keep &&
          o.material &&
          o.material.isMeshLambertMaterial &&
          !o.material.map &&
          !o.material.transparent
        )
          chunks.push(o);
      });
    }
    try {
      mergeStatic(RG, Infinity, false);
    } catch (e) {
      console.error('airport skyline merge failed', e);
    }
    Q.add(RG);

    /* ---------- تصادم + ربط الخريطة باللعبة ---------- */
    const OBL = solids.map((r) => {
      const o = { x: (r[0] + r[1]) / 2, z: (r[2] + r[3]) / 2, hx: (r[1] - r[0]) / 2, hz: (r[3] - r[2]) / 2 };
      if (r.h !== undefined) o.h = r.h;
      if (r.y0 !== undefined) o.y0 = r.y0;
      return o;
    });
    const P = MPS.airport;
    P.ob.push(...OBL);
    P.om.push(...chunks);
    CRC.airport = [
      [8, -6],
      [11, -11],
      [5, -12],
      [12, -1],
      [3, 4],
      [-4, -9],
    ].map((p) => [BA[0] + p[0], BA[1] + p[1]]); // الصندوق التاني بيتحسب مقلوب عند قاعدة العدو
    TRC.airport = [
      [-100, 12],
      [100, 12],
    ];
    window.__airportSkipped = skipped;
    const rl = (r, x, z) => {
      const c = Math.cos(r.yw),
        s = Math.sin(r.yw),
        dx = x - r.cx,
        dz = z - r.cz;
      return [dx * c - dz * s, dx * s + dz * c, c, s];
    };
    /* ارتفاع الأرض للداخليات: سلم+بلكونة الترمينال (5م) وسلم البرج الحلزوني (24م) */
    const EXH = (x, z) => {
      for (const sx of [1, -1]) {
        const u = x * sx;
        if (u >= -71.5 && u <= -62 && z >= TZ - 11.5 && z <= TZ) return 5;
        if (u >= -71.5 && u <= -67.5 && z > TZ && z < TZ + 9) return (5 * (TZ + 9 - z)) / 9;
      }
      const dx = x - 16,
        dz = z - 102,
        m = Math.max(Math.abs(dx), Math.abs(dz));
      if (m > 5.5) return 0;
      if (m < 2.5) return 24;
      let t = Math.atan2(dz, dx);
      if (t < 0) t += 6.2832;
      return t < 0.698 ? 0 : 24 * Math.min(1, (t - 0.698) / 5.135);
    };
    P.gh = (x, z) => {
      for (const r of RMP) {
        const [lx, lz] = rl(r, x, z);
        if (Math.abs(lx) <= RT.hw && lz <= RT.f && lz >= RT.p) return rampH(lz);
      }
      return EXH(x, z);
    }; // ارتفاع الأرض: السير والمنصة
    P.belt = (pos, dt) => {
      for (const r of RMP) {
        const [lx, lz, c, s] = rl(r, pos.x, pos.z);
        if (Math.abs(lx) <= RT.hw - 0.1 && lz <= RT.f && lz > RT.h + 0.3) {
          pos.x -= s * RT.spd * dt;
          pos.z -= c * RT.spd * dt;
        }
      }
    }; // السير بيشدك لفوق

    /* ---------- حركة: نار + دخان + مروحة الهليكوبتر ---------- */
    const t0 = performance.now();
    (function tick() {
      if (G.visible) {
        const t = (performance.now() - t0) / 1000;
        fire.scale.setScalar(1 + Math.sin(t * 9) * 0.12);
        smoke.forEach((m, i) => (m.position.x = i * 0.6 + Math.sin(t + i) * 0.8));
        if (rotor) rotor.rotation.y = t * 14;
        beltTex.offset.y = -((t * RT.spd) / 4) % 1; // الشرايط بتتحرك لفوق (لو اتجاهها معكوس بدّل الإشارة)
      }
      requestAnimationFrame(tick);
    })();
  } catch (e) {
    console.error('airport map failed', e);
  }

  S.add(G);
  airKids.push(G);
  G.visible = MP === MPS.airport;
  if (MP === MPS.airport) loadMap('airport'); // game.js بناها فاضية وقت التحميل: نعيد التهيئة بعد ما اتملت
})();
