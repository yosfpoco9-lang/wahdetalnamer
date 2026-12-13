/* hangar.js — خريطة حظيرة الطائرات (مغلقة، 82×82 متر): جدران عالية بأعمدة وشبابيك وباب كبير، سقف بكشافات وونش علوي، مقاتلتين، مكتب ورش وأرفف وبراميل، حاويات وصناديق.
   بتتحمّل بعد game.js وبتضيف نفسها للخرايط (MPS.hangar) من غير ما تغيّر باقي الخرايط.
   كانت جوه game.js، واتنقلت هنا بنفس المجسمات والأماكن والإضاءة بالظبط (مفيش حاجة اتغيّرت في اللعب).
   بتستخدم الدوال المشتركة من game.js: blk / fin / cvt / mat / concC / ctn / fjOB / decalPlane / contactShadows. */
(function () {
  'use strict';
  const T = THREE,
    PI = Math.PI;
  const H = 16; // ارتفاع الجدران
  const G = new T.Group();
  S.add(G); // كل مجسمات وإضاءة الحظيرة (بتتخفى لما نختار خريطة تانية)
  const HL = []; // لمبات السقف (بتتحكم فيها جودة الرسوميات: QN().hl)
  const beacons = [];
  let trolley = null; // لمبتين تحذير فوق الباب الكبير (بترمش) + عربة الونش العلوي (بتتحرك)
  const ob0 = OB.length,
    om0 = OM.length; // blk بيحط في OB/OM المشتركة: بنقص اللي اتضاف ونشيله منها بعد البناء

  TG = G; // blk/fin بيضيفوا على المجموعة دي
  try {
    /* ---------- الجدران والسقف ---------- */
    const wallTex = cvt(64, 128, (x) => {
      x.fillStyle = '#656b6e';
      x.fillRect(0, 0, 64, 128);
      for (let i = 0; i < 64; i += 8) {
        x.fillStyle = i % 16 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.09)';
        x.fillRect(i, 0, 4, 128);
      }
      x.fillStyle = '#e8c33a';
      x.fillRect(0, 104, 64, 5);
      x.fillStyle = 'rgba(0,0,0,.35)';
      x.fillRect(0, 109, 64, 3);
    });
    wallTex.wrapS = wallTex.wrapT = T.RepeatWrapping;
    wallTex.repeat.set(20, 1);
    const wallM = new T.MeshLambertMaterial({ map: wallTex });
    blk(82, H, 1, 0, -40, wallM);
    blk(82, H, 1, 0, 40, wallM);
    blk(1, H, 82, -40, 0, wallM);
    blk(1, H, 82, 40, 0, wallM);
    blk(82, 0.8, 82, 0, 0, mat(0x4a4f52), { y: H, nc: 1 }); // السقف (من غير تصادم)

    /* ---------- الأرضية + لمبتين ---------- */
    const ft = new T.CanvasTexture(concC(QN().ct, '#767b7a', 0));
    ft.wrapS = ft.wrapT = T.RepeatWrapping;
    ft.repeat.set(10, 10);
    ft.anisotropy = 4;
    const floor = new T.Mesh(
      new T.PlaneGeometry(80, 80),
      new T.MeshPhongMaterial({ map: ft, bumpMap: ft, bumpScale: 0.7, specular: 0x1c1c1c, shininess: 16 }),
    );
    [-22, 22].forEach((x) => {
      const l = new T.PointLight(0xfff0d0, 0.7, 45);
      l.position.set(x, 13, 0);
      G.add(l);
      HL.push(l);
    });
    floor.rotation.x = -PI / 2;
    floor.position.y = 0.03;
    floor.receiveShadow = true;
    G.add(floor);

    /* ---------- عوارض السقف + شرايط النور ---------- */
    for (let i = -3; i <= 3; i++) blk(82, 0.6, 0.8, 0, i * 12, mat(0x2c3033), { y: H - 0.7, nc: 1 });
    for (let i = -2; i <= 2; i++) {
      const l = new T.Mesh(new T.BoxGeometry(70, 0.1, 0.9), new T.MeshBasicMaterial({ color: 0xfff2cf }));
      l.position.set(0, H - 0.9, i * 12 + 3);
      G.add(l);
    }

    /* ---------- خطوط التحذير على الأرض + المقاتلتين ---------- */
    blk(0.5, 0.04, 76, -10, 0, stripeM, { nc: 1 });
    blk(0.5, 0.04, 76, 10, 0, stripeM, { nc: 1 });
    const jet = (px, pz) => {
      const g = MD.fighter();
      fin(g, px, pz);
      OB.push(...fjOB(px, pz));
    };
    jet(0, 0);
    jet(-2, -24);

    /* ---------- حاويات (واحدة من كل 3 فوقيها حاوية تانية) وصناديق ---------- */
    [
      [-26, -8, 0],
      [-26, 6, 0],
      [26, 8, 0],
      [26, -6, 0],
      [-12, 18, 1],
      [12, -18, 1],
      [-30, -28, 1],
      [30, 28, 1],
      [0, 30, 0],
      [0, -32, 0],
      [-14, -12, 1],
      [14, 12, 1],
    ].forEach((c, i) => {
      const w = c[2] ? 2.4 : 6,
        d = c[2] ? 6 : 2.4;
      blk(w, 2.6, d, c[0], c[1], ctn(pal[i % 5]));
      if (i % 3 == 0) blk(w, 2.6, d, c[0], c[1], ctn(pal[(i + 2) % 5]), { y: 2.6, nc: 1 });
    });
    [
      [-6, 12],
      [8, -10],
      [-18, 2],
      [18, -4],
      [-4, -14],
      [6, 16],
    ].forEach((c) => blk(1.4, 1.4, 1.4, c[0], c[1], crM));

    /* ================= تفاصيل إضافية =================
       الزخارف اللي مالهاش تصادم (أعمدة، أنابيب، ونش علوي، خطوط أرضية...) بتتدمج في قطعتين بس (واحدة بإضاءة وواحدة منوّرة)
       عشان عدد الرسم يفضل قليل على الموبايل. الحاجات الصلبة (مكتب، أرفف، ورش، براميل، إطارات...) ليها صناديق تصادم. */
    const dec = [],
      glow = []; // glow = حاجات منوّرة (شبابيك، علامات خروج، لمبات)
    const bxG = new T.BoxGeometry(1, 1, 1),
      cyG = new T.CylinderGeometry(1, 1, 1, 10);
    const bx = (L, c, x, y, z, sx, sy, sz) => L.push([bxG, c, x, y + sy / 2, z, 0, 0, 0, sx, sy, sz]); // y = أسفل المجسم
    const cyV = (c, x, y, z, r, h) => dec.push([cyG, c, x, y + h / 2, z, 0, 0, 0, r, h, r]); // أسطوانة واقفة
    const cyX = (c, x, y, z, r, len) => dec.push([cyG, c, x, y, z, 0, 0, PI / 2, r, len, r]); // أسطوانة طولها على x
    const cyZ = (c, x, y, z, r, len) => dec.push([cyG, c, x, y, z, PI / 2, 0, 0, r, len, r]); // أسطوانة طولها على z
    const solidCyl = (x, z, r, h, c) => {
      // أسطوانة صلبة (برميل/إطارات): مجسم + صندوق تصادم
      const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 12), mat(c));
      m.position.set(x, h / 2, z);
      m.castShadow = m.receiveShadow = true;
      G.add(m);
      OM.push(m);
      OB.push({ x, z, hx: r + 0.1, hz: r + 0.1, h });
    };
    const YL = 0xe8c33a,
      WH = 0xd8d4c4,
      DK = 0x23272a,
      ST = 0x4d5357,
      GR = 0x8a9094;

    /* --- أعمدة حديد على الجدران (كل 16م) + طفايات حريق --- */
    for (const x of [-32, -16, 16, 32])
      for (const s of [-1, 1]) {
        bx(dec, ST, x, 0, s * 39.1, 1.2, H, 0.8);
        bx(dec, YL, x, 0, s * 38.65, 1.3, 0.7, 0.12);
      }
    for (const z of [-32, -16, 16, 32])
      for (const s of [-1, 1]) {
        bx(dec, ST, s * 39.1, 0, z, 0.8, H, 1.2);
        bx(dec, YL, s * 38.65, 0, z, 0.12, 0.7, 1.3);
      }
    for (const [x, z, ax] of [
      [-16, 38.6, 0],
      [16, 38.6, 0],
      [-38.6, -16, 1],
      [38.6, 16, 1],
      [-38.6, 32, 1],
      [38.6, -32, 1],
    ]) {
      bx(dec, 0xb8281c, x, 1.1, z, ax ? 0.3 : 0.35, 0.9, ax ? 0.35 : 0.3);
      bx(dec, WH, x, 1.7, z + (ax ? 0 : z > 0 ? -0.17 : 0.17), ax ? 0.02 : 0.3, 0.3, ax ? 0.3 : 0.02);
    }

    /* --- باب الحظيرة الكبير (الحيط الشمال) + شباكين صغيرين + أبواب أفراد وعلامات خروج --- */
    bx(dec, DK, 0, 0, -39.4, 26, 12.4, 0.2); // فتحة الباب
    for (const s of [-1, 1]) {
      // ضلفتين مضلّعتين
      bx(dec, 0x3d444a, s * 6.2, 0.6, -39.25, 12, 11.4, 0.16);
      for (let i = 0; i < 6; i++) bx(dec, 0x2e3438, s * 6.2 - 5.4 + i * 2.16, 0.6, -39.15, 0.5, 11.4, 0.12);
    }
    bx(dec, 0x23272a, 0, 12.4, -39.2, 28, 1.2, 0.5);
    bx(dec, YL, 0, 0, -39.1, 26, 0.55, 0.1);
    for (const s of [-1, 1]) {
      bx(dec, YL, s * 13.3, 0, -39.1, 0.6, 12.4, 0.3);
      bx(dec, DK, s * 13.3, 4, -39.0, 0.3, 1.2, 0.4);
    } // كتف الباب + رولات
    for (const [x, z, ax] of [
      [-39.3, 0, 1],
      [39.3, 0, 1],
    ]) {
      // بابين أفراد على الحيطتين الجانبيتين
      bx(dec, 0x5b6268, x, 0, z, ax ? 0.2 : 1.8, 3.7, ax ? 1.8 : 0.2);
      bx(dec, DK, x + (x > 0 ? -0.12 : 0.12), 0, z, 0.08, 3.4, 1.5);
      bx(glow, 0x35d27a, x + (x > 0 ? -0.1 : 0.1), 3.9, z, 0.08, 0.45, 1.1); // علامة EXIT
    }
    bx(glow, 0x35d27a, 0, 12.5, -39.18, 1.6, 0.4, 0.06);
    bx(glow, 0x35d27a, 0, 12.5, 39.18, 1.6, 0.4, 0.06);

    /* --- شبابيك علوية (نور خافت) على الحيطان الأربعة --- */
    for (let i = 0; i < 4; i++) {
      const x = -30 + i * 20;
      bx(glow, 0x7fa6c2, x, 11.2, 39.45, 12, 2.6, 0.06);
      bx(dec, DK, x, 11.2, 39.35, 12.4, 0.15, 0.1);
      bx(dec, DK, x, 13.7, 39.35, 12.4, 0.15, 0.1);
      if (i != 1 && i != 2) bx(glow, 0x7fa6c2, x, 11.2, -39.45 + 0.0, 12, 2.6, 0.06);
      const z = -30 + i * 20;
      for (const s of [-1, 1]) {
        bx(glow, 0x7fa6c2, s * 39.45, 11.2, z, 0.06, 2.6, 12);
        bx(dec, DK, s * 39.35, 11.2, z, 0.1, 0.15, 12.4);
        bx(dec, DK, s * 39.35, 13.7, z, 0.1, 0.15, 12.4);
      }
    }

    /* --- أنابيب وسلالم كابلات على الحيطان --- */
    for (const s of [-1, 1]) {
      cyZ(0x8a2b22, s * 38.5, 8.6, 0, 0.25, 76);
      cyZ(0x2f5f8f, s * 38.5, 7.7, 0, 0.16, 76);
      cyZ(0xc9a227, s * 38.5, 6.9, 0, 0.12, 76);
      for (let z = -36; z <= 36; z += 8) bx(dec, DK, s * 38.55, 6.6, z, 0.25, 2.3, 0.2); // مشابك
    }
    cyX(0x8a2b22, 0, 8.6, 38.5, 0.25, 76);
    cyX(0x2f5f8f, 0, 7.7, 38.5, 0.16, 76);
    for (let x = -36; x <= 36; x += 8) bx(dec, DK, x, 6.6, 38.55, 0.2, 2.3, 0.25);
    for (const s of [-1, 1]) {
      cyZ(0x9aa0a4, s * 34, 13.4, 0, 0.72, 76);
      for (let z = -34; z <= 34; z += 10) cyZ(0x7a8084, s * 34, 13.4, z, 0.8, 0.35);
    } // مواسير تهوية سقف

    /* --- السقف: عوارض عرضية + لمبات معلّقة فوق الأرض + ونش علوي --- */
    for (const x of [-30, -10, 10, 30]) bx(dec, 0x34393c, x, H - 1.6, 0, 0.7, 0.6, 78);
    for (const [x, z] of [
      [-22, -24],
      [-22, 0],
      [-22, 24],
      [22, -24],
      [22, 0],
      [22, 24],
    ]) {
      cyV(0x15181a, x, 12.2, z, 0.03, 2.4);
      cyV(0x3a3f43, x, 11.7, z, 1.1, 0.5);
      bx(glow, 0xfff2cf, x, 11.62, z, 0.9, 0.08, 0.9);
    }
    for (const s of [-1, 1]) {
      bx(dec, 0xc9a227, s * 36.5, 12.3, 0, 0.6, 0.5, 77);
      bx(dec, DK, s * 36.5, 11.3, -6, 1.6, 1.4, 1.6);
    } // سكك الونش + عجلات الجسر
    bx(dec, 0xc9a227, 0, 11.6, -6, 73, 1.1, 1.0); // جسر الونش
    trolley = new T.Group();
    trolley.position.x = 8;
    G.add(trolley); // عربة + كابل + خطاف: بتتحرك ببطء على الجسر (في tick)
    const part = (geo, c, x, y, z) => {
      const m = new T.Mesh(geo, mat(c));
      m.position.set(x, y, z);
      trolley.add(m);
    };
    part(new T.BoxGeometry(2.4, 0.8, 1.6), DK, 0, 11.2, -6);
    part(new T.CylinderGeometry(0.06, 0.06, 5, 6), 0x111111, 0, 8.3, -6);
    part(new T.BoxGeometry(0.8, 0.6, 0.8), 0xc9a227, 0, 5.5, -6);
    part(new T.BoxGeometry(0.35, 0.5, 0.35), DK, 0, 5, -6);
    for (const x of [-14.2, 14.2]) {
      // لمبات تحذير فوق الباب الكبير
      const b = new T.Mesh(new T.BoxGeometry(0.5, 0.5, 0.5), new T.MeshBasicMaterial({ color: 0xff8a1a }));
      b.position.set(x, 13.9, -38.7);
      G.add(b);
      beacons.push(b);
    }

    /* --- علامات الأرضية: خط أمان على الدور + مربعات وقوف للمقاتلتين + بلاطات صرف --- */
    for (const s of [-1, 1]) {
      bx(dec, YL, 0, 0.05, s * 37.8, 76, 0.02, 0.3);
      bx(dec, YL, s * 37.8, 0.05, 0, 0.3, 0.02, 76);
    }
    for (const [cx, cz] of [
      [0, 0],
      [-2, -24],
    ]) {
      // مربع وقوف أصفر حوالين كل مقاتلة
      bx(dec, YL, cx, 0.05, cz - 8.5, 18, 0.02, 0.25);
      bx(dec, YL, cx, 0.05, cz + 8.5, 18, 0.02, 0.25);
      bx(dec, YL, cx - 9, 0.05, cz, 0.25, 0.02, 17);
      bx(dec, YL, cx + 9, 0.05, cz, 0.25, 0.02, 17);
    }
    bx(dec, 0x1a1d1f, -24, 0.05, -2, 8, 0.02, 0.6);
    bx(dec, 0x1a1d1f, 24, 0.05, 2, 8, 0.02, 0.6); // بلاعات
    for (let i = 0; i < 8; i++) bx(dec, WH, -9 + i * 2.6, 0.05, 30, 1.2, 0.02, 0.25); // خط مشاة
    const bayN = (x, z) => {
      bx(dec, WH, x, 0.05, z, 1.6, 0.02, 0.25);
      bx(dec, WH, x - 0.5, 0.05, z + 0.6, 0.25, 0.02, 1.2);
      bx(dec, WH, x + 0.5, 0.05, z + 0.6, 0.25, 0.02, 1.2);
    };
    bayN(-12, -4);
    bayN(12, -28);

    /* --- مخروطات تحذير حوالين المقاتلتين --- */
    for (const [x, z] of [
      [-9.5, 9],
      [9.5, 9],
      [-9.5, -9],
      [9.5, -9],
      [-11.5, -32],
      [7.5, -32],
      [-11.5, -16],
      [7.5, -16],
    ])
      fin(MD.cone(), x, z);

    /* --- مكتب الورشة في الركن الشمالي الغربي (بشبابيك ودواليب تكييف فوقه) --- */
    blk(10, 4, 5, -33, -36, mat(0x7d8488));
    bx(dec, DK, -33, 4, -36, 10.4, 0.2, 5.4);
    bx(glow, 0x8fc4e6, -33, 1.6, -33.46, 6.6, 1.1, 0.06);
    bx(glow, 0x8fc4e6, -27.96, 1.6, -36, 0.06, 1.1, 3);
    bx(dec, DK, -37, 0, -33.46, 1.4, 2.3, 0.08);
    bx(dec, YL, -37, 2.5, -33.45, 1.8, 0.25, 0.06);
    bx(dec, GR, -35.5, 4.2, -36, 2.4, 0.9, 1.7);
    bx(dec, GR, -31, 4.2, -36, 2.4, 0.9, 1.7);
    cyV(DK, -35.5, 5.1, -36, 0.55, 0.1);

    /* --- أرفف قطع غيار (أمام الأرفف علب ملوّنة) --- */
    const shelf = (x, z, alongX, front) => {
      // front = اتجاه الوش: +1/-1 على المحور العمودي
      const w = alongX ? 6 : 1.2,
        d = alongX ? 1.2 : 6;
      blk(w, 3, d, x, z, mat(0x31475e));
      const cols = [0xb2432a, 0xcf8a2a, 0x3f7f4a, 0x2f6fa8, 0x7a7f86];
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 6; i++) {
          const o = -2.5 + i,
            c = cols[(r * 2 + i) % 5],
            sx = alongX ? 0.8 : 0.25,
            sz = alongX ? 0.25 : 0.8;
          bx(dec, c, x + (alongX ? o : front * 0.72), 0.25 + r * 0.95, z + (alongX ? front * 0.72 : o), sx, 0.65, sz);
        }
    };
    shelf(33, 37, true, -1);
    shelf(24, 37, true, -1);
    shelf(-38.5, 8, false, 1);
    shelf(38.5, -8, false, -1);

    /* --- ورش: ترابيزة شغل + دولاب عدة (على الحيطتين الجانبيتين) --- */
    const bench = (x, z, front) => {
      blk(1.2, 1, 4, x, z, mat(0x6b5a45));
      bx(dec, 0x9b8365, x, 1, z, 1.3, 0.08, 4.1);
      bx(dec, GR, x - front * 0.15, 1.08, z - 1, 0.35, 0.3, 0.5);
      bx(dec, 0xb8281c, x, 1.08, z + 1.2, 0.4, 0.25, 0.6);
    };
    bench(38.4, -22, -1);
    bench(38.4, -27, -1);
    bench(-38.4, 22, 1);
    bench(-38.4, 27, 1);
    blk(0.8, 1.3, 1.4, 38.3, -18, mat(0xb8281c));
    blk(0.8, 1.3, 1.4, -38.3, 18, mat(0xb8281c));
    bx(dec, DK, 38.3, 1.3, -18, 0.85, 0.08, 1.45);
    bx(dec, DK, -38.3, 1.3, 18, 0.85, 0.08, 1.45);

    /* --- براميل (ركنين + ركن فاضل) + تبديل إطارات --- */
    for (const [x, z, c] of [
      [-37.4, 37.4, 0x2f6fa8],
      [-35.9, 37.6, 0xb2432a],
      [-37.3, 35.8, 0x7a7f86],
      [37.4, -37.4, 0xb2432a],
      [35.9, -37.6, 0x2f6fa8],
      [37.3, -35.8, 0x7a7f86],
      [37.6, 36.8, 0xcf8a2a],
      [37.4, 35.1, 0x2f6fa8],
    ]) {
      solidCyl(x, z, 0.46, 1.1, c);
      cyV(0x1a1c1e, x, 0.32, z, 0.485, 0.07);
      cyV(0x1a1c1e, x, 0.72, z, 0.485, 0.07);
    }
    solidCyl(-12, 6, 0.58, 1.3, 0x1c1c1c);
    for (let i = 0; i < 4; i++) cyV(0x3a3a3a, -12, 0.08 + i * 0.32, 6, 0.6, 0.06);

    /* --- عربية تغذية كهربا (GPU) + عربية خدمة + عربيتين شنط --- */
    blk(2.2, 1.1, 1.1, 3.5, -12.5, mat(0xd9b21c));
    bx(dec, DK, 3.5, 1.1, -12.5, 1.6, 0.5, 0.9);
    bx(dec, 0x15181a, 4.9, 0.1, -12.5, 0.08, 0.08, 2);
    for (const dx of [-0.8, 0.8]) cyZ(0x15181a, 3.5 + dx, 0.25, -12.5, 0.25, 1.3);
    {
      const car = MD.serviceCar();
      fin(car, -20, -22);
      OB.push({ x: -20, z: -22, hx: 2.3, hz: 1.05 });
    }
    for (const [x, z] of [
      [18, 22],
      [20.4, 22.6],
    ]) {
      const c = MD.cart();
      fin(c, x, z);
      OB.push({ x, z, hx: 1.05, hz: 0.6 });
    }

    /* --- شريط سفلي غامق على الحيطان + قضبان الباب الكبير + أعمدة حماية (بولارد) --- */
    bx(dec, 0x353b3f, 0, 0, 39.15, 78, 0.45, 0.5);
    for (const s of [-1, 1]) bx(dec, 0x353b3f, s * 39.15, 0, 0, 0.5, 0.45, 78);
    bx(dec, 0x1a1d1f, 0, 0.05, -38.2, 28, 0.03, 0.25);
    bx(dec, 0x1a1d1f, 0, 0.05, -37.6, 28, 0.03, 0.25); // قضبان الباب على الأرض
    for (const [x, z] of [
      [-15, -37],
      [-17, -37],
      [15, -37],
      [17, -37],
      [-37.8, -3],
      [-37.8, 3],
      [37.8, -3],
      [37.8, 3],
    ]) {
      cyV(YL, x, 0, z, 0.18, 1.05);
      cyV(DK, x, 0.55, z, 0.185, 0.12);
    }

    /* --- ونش محرك طيارة على عربة (بعد الورشة) + باليتات بضاعة --- */
    blk(3.4, 0.9, 1.2, -13, -21, mat(0x3d444a));
    cyX(0x9aa0a4, -13, 1.55, -21, 0.55, 2.8);
    cyX(0x4a4f52, -11.4, 1.55, -21, 0.4, 0.5);
    bx(dec, 0xc9a227, -14.4, 0.9, -21, 0.3, 0.5, 1.1);
    for (const [x, z] of [
      [9, 33],
      [12.5, 33.5],
      [-9, 34],
    ]) {
      blk(1.2, 1.4, 1.2, x, z, mat(0xb89a6a));
      bx(dec, 0x8a6b43, x, 0, z, 1.3, 0.15, 1.3);
      bx(dec, 0xdfe3e6, x, 0.5, z, 1.24, 0.55, 1.24);
    }

    /* --- حواجز خرسانة صفرا (غطا قصاد الطيارات): كل واحد حرف L --- */
    for (const [x, z] of [
      [-20, -5],
      [20, 5],
      [-12, 31],
      [12, -31],
    ]) {
      blk(3.2, 1, 0.8, x, z, mat(0x9a9a92));
      blk(0.8, 1, 2.4, x + 1.2, z + 1.95, mat(0x9a9a92));
      bx(dec, YL, x, 1, z, 3.25, 0.06, 0.85);
      bx(dec, YL, x + 1.2, 1, z + 1.95, 0.85, 0.06, 2.45);
    }

    /* --- أشعة نور داخلة من الشبابيك (شفافة، بتتجمّع على الأرض) --- */
    {
      const bt = cvt(16, 64, (g) => {
        const q = g.createLinearGradient(0, 0, 0, 64);
        q.addColorStop(0, 'rgba(255,248,225,.5)');
        q.addColorStop(1, 'rgba(255,248,225,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, 16, 64);
      });
      for (const s of [-1, 1])
        for (const z of [-10, 10]) {
          const m = new T.Mesh(
            new T.PlaneGeometry(3, 18),
            new T.MeshBasicMaterial({
              map: bt,
              transparent: true,
              depthWrite: false,
              blending: T.AdditiveBlending,
              side: T.DoubleSide,
              opacity: 0.55,
            }),
          );
          m.position.set(s * 32.5, 6.25, z);
          m.rotation.z = s * 0.805;
          m.renderOrder = 2;
          G.add(m);
        }
    }

    G.add(new T.Mesh(mgv(dec), new T.MeshLambertMaterial({ vertexColors: true })));
    G.add(new T.Mesh(mgv(glow), new T.MeshBasicMaterial({ vertexColors: true })));

    /* --- لافتات: اسم الحظيرة على الحيطة الجنوبية + لافتة فوق الباب الكبير --- */
    const sign = (txt, sub, w, h, x, y, z, ry) => {
      const t = cvt(512, 128, (g) => {
        g.fillStyle = '#1e2326';
        g.fillRect(0, 0, 512, 128);
        g.strokeStyle = '#e8c33a';
        g.lineWidth = 8;
        g.strokeRect(6, 6, 500, 116);
        g.fillStyle = '#f2f2e6';
        g.font = 'bold 54px sans-serif';
        g.textAlign = 'center';
        g.fillText(txt, 256, 70);
        g.fillStyle = '#e8c33a';
        g.font = 'bold 24px sans-serif';
        g.fillText(sub, 256, 104);
      });
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }));
      m.position.set(x, y, z);
      m.rotation.y = ry;
      G.add(m);
    };
    sign('HANGAR 3', 'AIRCRAFT MAINTENANCE BAY', 12, 3, 0, 10.4, 39.3, PI);
    sign('KEEP CLEAR', 'DOOR OPERATING AREA', 9, 2.25, 0, 14.5, -38.9, 0);
  } finally {
    TG = null;
  }

  const hgOB = OB.splice(ob0),
    hgOM = OM.splice(om0); // صناديق التصادم ومجسمات الرصاص بتاعة الحظيرة بس

  /* ---------- بقع زيت على الأرض + بقع إضاءة تحت اللمبات + ظلال تلامس ---------- */
  G.add(decalPlane(80, 0.045, 1.5, '22,20,16'));
  {
    const t = cvt(128, 128, (x) => {
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,238,200,.38)');
      g.addColorStop(0.5, 'rgba(255,230,185,.12)');
      g.addColorStop(1, 'rgba(255,225,170,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
    });
    for (const lx of [-22, 22]) {
      const m = new T.Mesh(
        new T.PlaneGeometry(36, 36),
        new T.MeshBasicMaterial({
          map: t,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          fog: false,
        }),
      );
      m.rotation.x = -PI / 2;
      m.position.set(lx, 0.06, 0);
      G.add(m);
    }
  }
  contactShadows(hgOB, 0.052, G);

  /* ---------- ربط الخريطة باللعبة ---------- */
  MPS.hangar = {
    n: 'حظيرة الطائرات',
    b: 37,
    a: [-28, 28],
    e: [28, -28],
    r: 5,
    s: [0, 20],
    y: -PI / 4,
    ob: hgOB,
    om: hgOM,
    bg: new T.Color(0x1b2024),
    fog: new T.Fog(0x1b2024, 25, 80),
    hi: 1.15,
    si: 0.12,
  };
  CRC.hangar = [
    [-22, 20],
    [-18, 24],
    [-24, 14],
    [-14, 26],
    [-20, 10],
  ]; // صندوق عند قاعدة كل فريق (التاني بيتحسب مقلوب)
  TRC.hangar = [
    [-22, 14],
    [22, -14],
  ]; // العربيتين: واحدة جنب كل قاعدة
  G.visible = MP === MPS.hangar;

  // loadMap في game.js مش بتعرف حاجة عن الحظيرة: بنلفّها هنا عشان نظهر/نخفي المجموعة ونظبط الغبار والوهج
  const _loadMap = loadMap;
  loadMap = function (k) {
    _loadMap(k);
    const on = MP === MPS.hangar;
    G.visible = on;
    dust.material.opacity = on ? 0.55 : dust.material.opacity; // غبار أكتر جوه الحظيرة
    if (on) flare.visible = false; // مفيش شمس جوه
  };

  // عدد اللمبات الشغالة حسب جودة الرسوميات (settings.js → hl)
  const _q = window.applyMapQ;
  window.applyMapQ = function () {
    if (_q) _q();
    const n = QN().hl;
    HL.forEach((l, i) => (l.visible = i < n));
  };
  window.applyMapQ();

  // حركة الحظيرة: رمشة خفيفة في النور + الونش العلوي + لمبات التحذير (بتشتغل وإحنا جواها بس)
  (function tick() {
    if (G.visible) {
      const tt = performance.now() * 0.001;
      HL.forEach((l, i) => (l.intensity = 0.7 + Math.sin(tt * 2.3 + i * 2) * 0.03));
      if (trolley) trolley.position.x = Math.sin(tt * 0.12) * 22; // الونش العلوي رايح جاي ببطء
      beacons.forEach((b, i) => (b.visible = (Math.floor(tt * 1.6) + i) % 2 == 0)); // اللمبتين بيرمشوا بالتبادل
    }
    requestAnimationFrame(tick);
  })();
  if (MP === MPS.hangar) loadMap('hangar');
})();
