const $ = (i) => document.getElementById(i);
// جودة الرسوميات: البروفايلات في settings.js (CFG.qp). لو settings.js مش موجود نرجع لمتوسط.
const QN = () =>
  (typeof CFG != 'undefined' && CFG.qp) || {
    pr: 1.5,
    sh: 1,
    ms: 1024,
    sr: 32,
    aa: 1,
    an: 2,
    bm: 1,
    ds: 100,
    hl: 4,
    sf: 0.85,
    ct: 512,
    dt: 1024,
  };
const R = new THREE.WebGLRenderer({ antialias: !!QN().aa, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
document.body.appendChild(R.domElement);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.1;
const S = new THREE.Scene();
{
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const x = c.getContext('2d'),
    g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#5d9fd6');
  g.addColorStop(0.6, '#bcd8ea');
  g.addColorStop(1, '#f0e6d0');
  x.fillStyle = g;
  x.fillRect(0, 0, 2, 256);
  S.background = new THREE.CanvasTexture(c);
}
S.fog = new THREE.Fog(0xe6e0d2, 35, 130);
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(270, 24, 14),
  new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }),
);
S.add(sky);
{
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const x = c.getContext('2d'),
    g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#3a78bd');
  g.addColorStop(0.28, '#86b3da');
  g.addColorStop(0.46, '#e6e0d2');
  g.addColorStop(1, '#e6e0d2');
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 512);
  let a = 7;
  const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const cx = r() * 1024,
      cy = 60 + r() * 170,
      w = 60 + r() * 110,
      h = w * 0.3,
      lit = cy > 150 ? '255,236,205' : '255,255,255';
    for (let k = 0; k < 7; k++) {
      const px = cx + (r() - 0.5) * w,
        py = cy + (r() - 0.5) * h,
        rr = w * (0.22 + r() * 0.3);
      [-1024, 0, 1024].forEach((o) => {
        let q = x.createRadialGradient(px + o, py + rr * 0.25, 0, px + o, py + rr * 0.25, rr);
        q.addColorStop(0, 'rgba(110,118,130,.16)');
        q.addColorStop(1, 'rgba(110,118,130,0)');
        x.fillStyle = q;
        x.fillRect(px + o - rr, py + rr * 0.25 - rr, rr * 2, rr * 2);
        q = x.createRadialGradient(px + o, py, 0, px + o, py, rr);
        q.addColorStop(0, 'rgba(' + lit + ',.5)');
        q.addColorStop(1, 'rgba(' + lit + ',0)');
        x.fillStyle = q;
        x.fillRect(px + o - rr, py - rr, rr * 2, rr * 2);
      });
    }
  }
  sky.material.map = new THREE.CanvasTexture(c);
}
const C = new THREE.PerspectiveCamera(75, 1, 0.1, 300);
C.rotation.order = 'YXZ';
S.add(C);
const hemi = new THREE.HemisphereLight(0xdfeaf7, 0xb9a98a, 0.95);
S.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d0, 0.8);
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera;
sc.left = sc.bottom = -40;
sc.right = sc.top = 40;
sc.near = 1;
sc.far = 140;
S.add(sun, sun.target);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
const rim = new THREE.DirectionalLight(0x9fc4ff, 0.28);
rim.position.set(-30, 20, -25);
S.add(rim);
// غبار عالق في الجو + توهج الشمس + اهتزاز عند الإصابة
let shk = 0;
const DSN = 140,
  dsA = new Float32Array(DSN * 3);
for (let i = 0; i < DSN; i++) {
  dsA[i * 3] = (Math.random() - 0.5) * 28;
  dsA[i * 3 + 1] = 0.3 + Math.random() * 8.7;
  dsA[i * 3 + 2] = (Math.random() - 0.5) * 28;
}
const dsG = new THREE.BufferGeometry();
dsG.setAttribute('position', new THREE.BufferAttribute(dsA, 3));
const dust = new THREE.Points(
  dsG,
  new THREE.PointsMaterial({ color: 0xfff0d8, size: 0.07, transparent: true, opacity: 0.35, depthWrite: false }),
);
dust.frustumCulled = false;
S.add(dust);
const glT = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,248,220,1)');
  q.addColorStop(0.18, 'rgba(255,230,170,.55)');
  q.addColorStop(1, 'rgba(255,220,150,0)');
  x.fillStyle = q;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const flare = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glT,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    fog: false,
    opacity: 0.9,
  }),
);
flare.scale.set(70, 70, 1);
S.add(flare);
const sunDir = new THREE.Vector3(30, 50, 20).normalize();

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
function concC(sz, base, line) {
  const c = document.createElement('canvas');
  c.width = c.height = sz;
  const x = c.getContext('2d');
  x.fillStyle = base;
  x.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 5000; i++) {
    x.fillStyle = 'rgba(' + (i % 2 ? '255,255,255' : '0,0,0') + ',' + Math.random() * 0.06 + ')';
    x.fillRect(Math.random() * sz, Math.random() * sz, 1 + Math.random() * 4, 1 + Math.random() * 4);
  }
  for (let i = 0; i < 8; i++) {
    const px = Math.random() * sz,
      py = Math.random() * sz,
      r = 20 + Math.random() * 60,
      g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(30,28,25,.24)');
    g.addColorStop(1, 'rgba(30,28,25,0)');
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  x.strokeStyle = 'rgba(60,58,54,.55)';
  x.lineWidth = 3;
  x.strokeRect(0, 0, sz, sz);
  x.lineWidth = 1.5;
  x.beginPath();
  x.moveTo(sz / 2, 0);
  x.lineTo(sz / 2, sz);
  x.moveTo(0, sz / 2);
  x.lineTo(sz, sz / 2);
  x.stroke();
  if (line) {
    x.strokeStyle = '#e8c33a';
    x.setLineDash([40, 30]);
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(sz / 2 + sz / 4, 0);
    x.lineTo(sz / 2 + sz / 4, sz);
    x.stroke();
  }
  return c;
}
const gc = concC(QN().ct, '#b3b0a8', 1);
const gt = new THREE.CanvasTexture(gc);
gt.wrapS = gt.wrapT = THREE.RepeatWrapping;
gt.repeat.set(24, 24);
gt.anisotropy = 4;
const gr = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshPhongMaterial({ map: gt, bumpMap: gt, bumpScale: 0.7, specular: 0x1c1c1c, shininess: 16 }),
);
gr.rotation.x = -Math.PI / 2;
gr.receiveShadow = true;
S.add(gr);
function rs() {
  R.setSize(innerWidth, innerHeight);
  C.aspect = innerWidth / innerHeight;
  C.updateProjectionMatrix();
}
function applyQuality() {
  const q = QN();
  R.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr));
  R.shadowMap.enabled = !!q.sh;
  R.shadowMap.type = q.sh > 1 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  sun.castShadow = !!q.sh;
  sc.left = sc.bottom = -q.sr;
  sc.right = sc.top = q.sr;
  sc.updateProjectionMatrix();
  dsG.setDrawRange(0, q.ds);
  if (sun.shadow.mapSize.x !== q.ms) {
    sun.shadow.mapSize.set(q.ms, q.ms);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  S.traverse((o) => {
    if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true));
  });
  applyTexQ();
  window.applyMapQ && window.applyMapQ();
  rs();
}
// تكستشرز الخريطة: anisotropy حسب الجودة (متحدد بقدرة الكارت) + شيل bump الأرضيات في المنخفض
function applyTexQ() {
  const q = QN(),
    an = Math.max(1, Math.min(q.an, R.capabilities.getMaxAnisotropy ? R.capabilities.getMaxAnisotropy() : q.an));
  S.traverse((o) => {
    if (!o.material) return;
    [].concat(o.material).forEach((m) => {
      if (m.bumpMap !== undefined) {
        if (m.userData.bm === undefined) m.userData.bm = m.bumpMap;
        const t = q.bm ? m.userData.bm : null;
        if (m.bumpMap !== t) {
          m.bumpMap = t;
          m.needsUpdate = true;
        }
      }
      ['map', 'bumpMap'].forEach((k) => {
        const t = k == 'bumpMap' ? m.userData.bm : m[k];
        if (t && t.isTexture && t.anisotropy !== an) {
          t.anisotropy = an;
          t.needsUpdate = true;
        }
      });
    });
  });
}
window.applyQuality = applyQuality;
addEventListener('resize', rs);
applyQuality();
// cover
const cc = document.createElement('canvas');
cc.width = cc.height = 128;
const cx2 = cc.getContext('2d');
cx2.fillStyle = '#e6e1d6';
cx2.fillRect(0, 0, 128, 128);
cx2.strokeStyle = '#9a9384';
cx2.lineWidth = 6;
cx2.strokeRect(3, 3, 122, 122);
cx2.lineWidth = 3;
cx2.beginPath();
cx2.moveTo(8, 8);
cx2.lineTo(120, 120);
cx2.moveTo(120, 8);
cx2.lineTo(8, 120);
cx2.stroke();
for (let i = 0; i < 300; i++) {
  cx2.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.07 + ')';
  cx2.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);
}
const crT = new THREE.CanvasTexture(cc);
crT.anisotropy = 4;
// ===== خريطة المطار: حظيرة + ترمينال + طيارات + أتوبيسات =====
const OB = [],
  OM = [];
let NS = 0,
  SGC = null,
  MMC = null;
const GS = 8;
let TG = null;
const cvt = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
};
function blk(w, h, d, x, z, mt, o) {
  o = o || {};
  if (mt && mt.userData && mt.userData.ct) mt = MD.ctA(mt.userData.ct, w > d);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt);
  m.position.set(x, (o.y || 0) + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  (TG || S).add(m);
  OM.push(m);
  if (!o.nc) OB.push({ x, z, hx: w / 2, hz: d / 2, h: (o.y || 0) + h });
  return m;
}
function fin(g, px, pz) {
  g.position.set(px, 0, pz);
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      OM.push(o);
    }
  });
  (TG || S).add(g);
}
const ctn = (c) => MD.ctn(c),
  crM = MD.crateMat(),
  cnM = MD.concMat();
const stripeM = new THREE.MeshLambertMaterial({
  map: cvt(64, 64, (x) => {
    x.fillStyle = '#e8c33a';
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#1b1b1b';
    for (let i = -64; i < 64; i += 32) {
      x.beginPath();
      x.moveTo(i, 64);
      x.lineTo(i + 16, 64);
      x.lineTo(i + 80, 0);
      x.lineTo(i + 64, 0);
      x.fill();
    }
  }),
});
// خريطة المطار بتتبني في airport.js (بتملا MPS.airport) والميناء في port.js (بتضيف MPS.port) — هنا بس الدوال المشتركة مع باقي الخرايط
/* صناديق التصادم الدقيقة للطيارات (محسوبة من أبعاد المجسمات في models.js) */
function fjOB(px, pz) {
  const o = [],
    b = (dx, dz, hx, hz) => o.push({ x: px + dx, z: pz + dz, hx, hz });
  b(-2.5, 0, 5.5, 1.15);
  b(1.3, 0, 1.4, 1.6);
  b(4.5, 0, 1.5, 0.9);
  b(7.25, 0, 1.25, 0.35);
  for (const k of [-1, 1]) {
    b(-1.35, k * 1.75, 3.15, 0.75);
    b(-2.25, k * 3.35, 2.55, 0.85);
    b(-3.2, k * 5.15, 1.8, 0.95);
    b(-6.45, k * 2.25, 1.15, 1.35);
  }
  return o;
}
const pal = [0x2f6fa8, 0xb2432a, 0x3f7f4a, 0xcf8a2a, 0x7a7f86];
const airKids = [],
  airOB = [],
  airOM = [];
// خريطة حظيرة الطائرات بتتبني في hangar.js (بتضيف MPS.hangar) — زي المطار والصحرا

const DC = [],
  dcM = new THREE.MeshBasicMaterial({
    color: 0x14110e,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  }),
  dcG = new THREE.CircleGeometry(0.07, 8),
  smG = new THREE.SphereGeometry(0.7, 8, 6);
function decal(h) {
  if (!h.face) return;
  const n = h.face.normal.clone().transformDirection(h.object.matrixWorld),
    m = new THREE.Mesh(dcG, dcM);
  m.position.copy(h.point).addScaledVector(n, 0.015);
  m.lookAt(h.point.clone().add(n));
  m.scale.setScalar(0.7 + Math.random() * 0.8);
  S.add(m);
  DC.push(m);
  if (DC.length > 45) S.remove(DC.shift());
}
const csG = new THREE.BoxGeometry(0.025, 0.025, 0.07),
  csM = new THREE.MeshBasicMaterial({ color: 0xd9aa3a });
function casing() {
  const m = new THREE.Mesh(csG, csM);
  m.position.copy(gun.localToWorld(new THREE.Vector3(0.06, 0, -0.1)));
  const e = C.matrixWorld.elements,
    a = 1.6 + Math.random(),
    b = 1.5 + Math.random();
  m.v = new THREE.Vector3(e[0] * a + e[4] * b, e[1] * a + e[5] * b, e[2] * a + e[6] * b);
  m.l = 0.7;
  m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
  S.add(m);
  PT.push(m);
}
// ===== باليستيات: كل سلاح له سرعة طلقة ومدى تصفير وجاذبية (9.8) =====
// v = سرعة الطلقة م/ث (مقياس اللعبة) ، z = مدى التصفير: المسافة اللي الطلقة بتعدّي فيها خط التصويب
// منظار: تقريب القناصة 8x والرشاش 3x والـ RPG 2x (FOV بعد التقريب + حساسية اللمس)
// الأسلحة (الإحصائيات والباليستيات والتقريب والمجسمات) في www/weapons/*.js — بتتحمّل قبل game.js وبتترتب بالـ idx
const WD = (window.WEAPON_DEFS || []).slice().sort((a, b) => a.idx - b.idx);
if (WD.length != 9)
  console.error('weapons: اتحمّل ' + WD.length + ' سلاح من 9 — راجع <script> بتاع www/weapons في index.html');
const ZF = {},
  SS = {},
  ZR = {};
WD.forEach((d, i) => {
  if (d.zoom) {
    ZF[i] = d.zoom.f;
    SS[i] = d.zoom.s;
  }
});
const BAL = WD.map((d) => d.bal);
const rb = new THREE.Raycaster();
function los(ax, ay, az, bx, by, bz) {
  const a = new THREE.Vector3(ax, ay, az),
    d = new THREE.Vector3(bx - ax, by - ay, bz - az),
    L = d.length();
  if (L < 0.01) return null;
  d.divideScalar(L);
  rb.set(a, d);
  rb.near = 0;
  rb.far = L;
  return rb.intersectObjects(OM)[0] || null;
}
function trace(tg, wi, sx, sy) {
  rc.setFromCamera({ x: sx, y: sy }, C);
  const o = rc.ray.origin.clone(),
    d = rc.ray.direction.clone(),
    B = BAL[wi],
    tz = B.z / B.v,
    dd = new THREE.Vector3();
  let a = o.clone();
  for (let s = 10; s <= 170; s += 10) {
    const t = s / B.v,
      b = o.clone().addScaledVector(d, s);
    b.y += 4.9 * t * (tz - t);
    dd.subVectors(b, a);
    const L = dd.length();
    dd.divideScalar(L);
    rb.set(a, dd);
    rb.near = 0;
    rb.far = L;
    const h = rb.intersectObjects(tg)[0];
    if (h) return h;
    if (b.y < 0 && a.y >= 0) {
      const f = a.y / (a.y - b.y);
      return { point: a.clone().lerp(b, f), object: { userData: {} } };
    }
    a = b;
  }
  return null;
}
// ===== صناديق الذخيرة: صندوق عند قاعدة كل فريق، والتاني مرسوم بنفس الأبعاد بالضبط عكس الخريطة =====
const CRC = {
  airport: [
    [-48, 50],
    [-44, 44],
    [-52, 40],
    [-40, 56],
    [-36, 48],
    [-56, 44],
  ],
};
const AMC = [0, 1].map(() => {
  const g = new THREE.Group(),
    ct = cvt(128, 64, (x) => {
      x.fillStyle = '#4f5d3a';
      x.fillRect(0, 0, 128, 64);
      x.strokeStyle = '#2b3320';
      x.lineWidth = 4;
      x.strokeRect(2, 2, 124, 60);
      x.fillStyle = '#e8c33a';
      x.fillRect(0, 26, 128, 3);
      x.fillStyle = '#f2f2e6';
      x.font = 'bold 18px sans-serif';
      x.textAlign = 'center';
      x.fillText('AMMO', 64, 22);
      for (let i = 0; i < 5; i++) {
        x.fillStyle = '#d9aa3a';
        x.fillRect(20 + i * 20, 36, 8, 18);
        x.fillStyle = '#b8442a';
        x.fillRect(20 + i * 20, 32, 8, 5);
      }
    });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 1), new THREE.MeshLambertMaterial({ map: ct }));
  body.position.y = 0.5;
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.12, 1.08), mat(0x3a4530));
  lid.position.y = 1.05;
  g.add(lid);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 7, 6),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.3, fog: false, depthWrite: false }),
  );
  beam.position.y = 3.5;
  g.add(beam);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.75, 28),
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);
  g.visible = false;
  S.add(g);
  return { g, body, beam, ring, x: 0, z: 0, cd: 0 };
});
function placeCrates(m) {
  const key = Object.keys(MPS).find((n) => MPS[n] === m),
    L = CRC[key] || [];
  AMC.forEach((c, i) => {
    c.cd = 0;
    c.beam.visible = c.ring.visible = true;
    const ok = (p) =>
      Math.abs(p[0]) < m.b &&
      Math.abs(p[1]) < (m.bz || m.b) &&
      !OB.some((b) => Math.abs(p[0] - b.x) < b.hx + 1.6 && Math.abs(p[1] - b.z) < b.hz + 1.6);
    /* صندوق 0 عند قاعدة الحلفاء، وصندوق 1 نفس الإزاحة بس مقلوبة حوالين قاعدة العدو */
    const list = L.map((p) => (i ? [m.e[0] - (p[0] - m.a[0]), m.e[1] - (p[1] - m.a[1])] : p));
    let cand = list.find(ok);
    if (!cand) {
      const B = i ? m.e : m.a;
      for (let r = 5; r <= 20 && !cand; r += 3)
        for (let k = 0; k < 12 && !cand; k++) {
          const q = [B[0] + Math.cos(k * 0.5236) * r, B[1] + Math.sin(k * 0.5236) * r];
          if (ok(q)) cand = q;
        }
    }
    if (!cand) {
      c.g.visible = false;
      return;
    }
    c.x = cand[0];
    c.z = cand[1];
    c.g.position.set(c.x, 0, c.z);
    c.g.rotation.y = Math.atan2(-c.x, -c.z);
    c.g.visible = true;
    OB.push({ x: c.x, z: c.z, hx: 1.2, hz: 1.2 });
    OM.push(c.body);
  });
}
const AMK = [0, 1].map(() => {
  const d = document.createElement('div');
  d.className = 'fmk';
  d.style.color = '#7dffb0';
  document.body.appendChild(d);
  return d;
});
function ammoMarks() {
  AMC.forEach((c, i) => {
    const d = AMK[i];
    if (st != 'play' || dead || zoom || !c.g.visible || c.cd > 0) {
      d.style.display = 'none';
      return;
    }
    _v.set(c.x, 2.4, c.z).project(C);
    const on = _v.z < 1 && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1;
    d.style.display = on ? 'block' : 'none';
    if (on) {
      d.style.left = (_v.x * 0.5 + 0.5) * innerWidth + 'px';
      d.style.top = (-_v.y * 0.5 + 0.5) * innerHeight + 'px';
      d.textContent = '📦 ' + Math.round(Math.hypot(pos.x - c.x, pos.z - c.z)) + 'م';
    }
  });
}
function ammoUpdate(dt) {
  for (const c of AMC) {
    if (!c.g.visible) continue;
    if (c.cd > 0) {
      c.cd -= dt;
      if (c.cd <= 0) c.beam.visible = c.ring.visible = true;
      continue;
    }
    if (dead || st != 'play') continue;
    if (
      Math.hypot(pos.x - c.x, pos.z - c.z) < 2.6 &&
      (LD.some((i) => res[i] < W[i].mag * 3 || ammo[i] <= 0) || gn < 2)
    ) {
      ammo = W.map((x) => x.mag);
      res = W.map((x) => x.mag * 5);
      gn = 2;
      c.cd = 25;
      c.beam.visible = c.ring.visible = false;
      feed('📦 تم تعبئة الذخيرة');
      xp('+ذخيرة');
      window.SFX && SFX.pickup();
      try {
        navigator.vibrate && navigator.vibrate(30);
      } catch (e) {}
    }
  }
}
// ===== العربيات (شبه الشاص): قيادة + رشاش خلفي لا ينتهي + تدمير بصاروخ أو قنبلتين =====
let vm = 0,
  vNear = null,
  drvT = 0;
const VEH = [],
  _tw = new THREE.Vector3(),
  _mz = new THREE.Vector3(),
  TZ = 1.25;
const TRC = {
  airport: [
    [-22, 28],
    [28, -24],
  ],
};
const TRM = {},
  tmt = (c, sh) =>
    TRM[c + '_' + sh] ||
    (TRM[c + '_' + sh] = new THREE.MeshPhongMaterial({
      color: c,
      shininess: sh == null ? 30 : sh,
      specular: 0x333333,
    }));
const charM = new THREE.MeshLambertMaterial({ color: 0x1b1a18 }),
  glsM = new THREE.MeshPhongMaterial({ color: 0x1d2b33, shininess: 120, specular: 0x99aabb }),
  lampM = new THREE.MeshBasicMaterial({ color: 0xf5efd6 });
const BV = $('bv');
function mkTruck() {
  const g = new THREE.Group(),
    b = new THREE.Group(),
    ms = [],
    wh = [];
  b.position.z = -0.25;
  g.add(b);
  const BG = 0xc7b389,
    RD = 0x8f2a1e,
    DK = 0x2a2c2b,
    CH = 0xb8bdc1;
  const X = (w, h, d, x, y, z, c, sh, keep, par) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c == 'object' ? c : tmt(c, sh));
    m.position.set(x, y, z);
    m.castShadow = true;
    (par || b).add(m);
    if (keep) ms.push(m);
    return m;
  };
  const CZ = (par, r1, r2, l, x, y, z, c, sh) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 12), tmt(c, sh));
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    m.castShadow = true;
    par.add(m);
    return m;
  };
  // الشاسيه والمحرك
  X(1.9, 0.4, 5.4, 0, 0.72, 0.1, 0x2b2d2c, 20, 1);
  X(2.0, 0.62, 1.7, 0, 1.2, -1.75, BG, 60, 1);
  X(1.1, 0.1, 1.3, 0, 1.55, -1.65, BG, 60);
  for (const s of [-1, 1]) {
    X(0.22, 0.3, 1.3, s * 1.05, 1.05, -1.55, BG, 60);
    X(0.22, 0.3, 1.2, s * 1.05, 1.05, 1.5, BG, 60);
  }
  // الكابينة
  X(2.0, 0.7, 1.55, 0, 1.2, -0.35, BG, 60, 1);
  X(1.88, 0.66, 1.42, 0, 1.88, -0.35, glsM, null, 1);
  X(2.0, 0.1, 1.7, 0, 2.25, -0.3, BG, 60, 1);
  for (const s of [-1, 1]) for (const z of [-1.06, 0.36]) X(0.1, 0.66, 0.12, s * 0.97, 1.88, z, BG, 60);
  X(1.4, 0.5, 0.4, 0, 1.55, 0.1, 0x2a2a28, 10);
  // الصندوق الخلفي
  X(2.0, 0.1, 2.5, 0, 1.0, 1.85, 0x2b2d2c, 20, 1);
  X(2.0, 0.7, 0.1, 0, 1.35, 0.6, BG, 60, 1);
  X(2.0, 0.55, 0.1, 0, 1.3, 3.05, BG, 60, 1);
  for (const s of [-1, 1]) {
    X(0.1, 0.55, 2.5, s * 0.95, 1.3, 1.85, BG, 60, 1);
    X(0.4, 0.28, 0.8, s * 0.78, 1.2, 1.5, 0x3a3d3b, 20);
  }
  // المصدات والأنوار والمرايا
  X(2.1, 0.28, 0.3, 0, 0.72, -2.65, CH, 90, 1);
  X(1.1, 0.42, 0.08, 0, 1.2, -2.62, 0x101010, 40);
  X(2.0, 0.2, 0.25, 0, 0.72, 3.12, DK, 30, 1);
  for (const s of [-1, 1]) {
    X(0.34, 0.24, 0.1, s * 0.78, 1.22, -2.62, lampM);
    X(0.2, 0.1, 0.1, s * 0.9, 0.98, -2.62, 0xd98a1a, 40);
    X(0.12, 0.08, 1.8, s * 1.08, 0.72, -0.35, CH, 80);
    X(0.06, 0.06, 0.18, s * 1.05, 1.9, -1.1, DK);
    X(0.06, 0.28, 0.2, s * 1.14, 1.95, -1.1, DK);
    X(0.02, 0.1, 1.7, s * 1.01, 1.2, -0.35, RD, 40);
    X(0.02, 0.05, 1.7, s * 1.01, 1.05, -0.35, 0x1a1a1a, 20);
    X(0.02, 0.1, 2.2, s * 1.005, 1.35, 1.85, RD, 40);
  }
  // العجلات
  for (const p of [
    [-1.03, -1.55],
    [1.03, -1.55],
    [-1.03, 1.5],
    [1.03, 1.5],
  ]) {
    const w = new THREE.Group();
    w.position.set(p[0], 0.52, p[1]);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.4, 16), tmt(0x151515, 10));
    t.rotation.z = Math.PI / 2;
    t.castShadow = true;
    w.add(t);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.43, 10), tmt(0xaeb4b8, 80));
    h.rotation.z = Math.PI / 2;
    w.add(h);
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.08), tmt(0x555a5e, 40));
    w.add(k);
    b.add(w);
    wh.push(w);
  }
  // الرشاش الخلفي على قاعدة دوّارة
  CZ(b, 0.12, 0.12, 0.8, 0, 1.45, 1.5, 0x2c2f2c, 40).rotation.x = 0;
  const tur = new THREE.Group();
  tur.position.set(0, 1.85, 1.5);
  tur.rotation.order = 'YXZ';
  b.add(tur);
  X(0.22, 0.24, 0.75, 0, 0, 0.05, 0x2c2f2c, 40, 0, tur);
  CZ(tur, 0.06, 0.06, 0.5, 0, 0.02, -0.6, 0x23262a, 60);
  CZ(tur, 0.035, 0.035, 1.0, 0, 0.02, -0.85, 0x15171a, 90);
  CZ(tur, 0.05, 0.05, 0.12, 0, 0.02, -1.38, 0x0e0e0e, 80);
  X(0.28, 0.24, 0.34, 0.26, -0.02, 0.15, 0x4f5d3a, 20, 0, tur);
  for (let i = 0; i < 5; i++) X(0.03, 0.03, 0.05, 0.14, 0.0 - 0.0, 0.0 - 0.12 + i * 0.07, 0xcaa24a, 100, 0, tur);
  X(0.3, 0.05, 0.05, 0, 0.1, 0.5, 0x15171a, 20, 0, tur);
  X(0.04, 0.14, 0.04, -0.14, 0.03, 0.5, 0x15171a, 20, 0, tur);
  X(0.04, 0.14, 0.04, 0.14, 0.03, 0.5, 0x15171a, 20, 0, tur);
  X(0.03, 0.1, 0.03, 0, 0.17, -0.2, 0x15171a, 20, 0, tur);
  X(1.1, 0.7, 0.05, 0, 0.1, -0.45, 0x3b413a, 40, 1, tur);
  X(0.05, 0.5, 0.3, -0.52, 0.02, -0.3, 0x3b413a, 40, 1, tur);
  X(0.05, 0.5, 0.3, 0.52, 0.02, -0.3, 0x3b413a, 40, 1, tur);
  const tFl = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glT,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  tFl.scale.set(0.9, 0.9, 1);
  tFl.position.set(0, 0.02, -1.45);
  tFl.visible = false;
  tur.add(tFl);
  return {
    g,
    b,
    ms,
    wh,
    tur,
    tFl,
    obs: [0, 1, 2].map(() => ({ x: 0, z: 0, hx: 1.15, hz: 1.15 })),
    x: 0,
    z: 0,
    th: 0,
    sp: 0,
    hp: 1,
    occ: 0,
    dead: 0,
    ft: 0,
    sk: 0,
    tc: 0,
  };
}
function updObs(v) {
  const fx = -Math.sin(v.th),
    fz = -Math.cos(v.th);
  [1.7, 0, -1.7].forEach((o, i) => {
    v.obs[i].x = v.x + fx * o;
    v.obs[i].z = v.z + fz * o;
  });
}
function spotFree(x, z, th) {
  const fx = -Math.sin(th),
    fz = -Math.cos(th);
  for (const o of [-2.2, -1.1, 0, 1.1, 2.2]) {
    const px = x + fx * o,
      pz = z + fz * o;
    for (const b of OB) if (Math.abs(px - b.x) < b.hx + 1.4 && Math.abs(pz - b.z) < b.hz + 1.4) return false;
  }
  return true;
}
function placeTrucks(m) {
  VEH.forEach((v) => {
    S.remove(v.g);
    freeTruck(v.g);
  });
  VEH.length = 0;
  const key = Object.keys(MPS).find((n) => MPS[n] === m),
    L = TRC[key] || [
      [0, 0],
      [10, 10],
    ],
    av = [m.a, m.e, m.s];
  for (let k = 0; k < 2; k++) {
    const c = L[k] || [0, 0];
    let sp = null;
    for (let r = 0; r <= 44 && !sp; r += 4)
      for (let q = 0; q < (r ? 12 : 1) && !sp; q++) {
        const a = (q * Math.PI) / 6 + k,
          x = c[0] + Math.cos(a) * r,
          z = c[1] + Math.sin(a) * r,
          th = Math.atan2(x, z);
        if (
          Math.abs(x) > m.b - 5 ||
          Math.abs(z) > (m.bz || m.b) - 5 ||
          av.some((p) => Math.hypot(x - p[0], z - p[1]) < 9)
        )
          continue;
        if (spotFree(x, z, th)) sp = { x, z, th };
      }
    if (!sp) continue;
    const v = mkTruck();
    v.x = v.sx = sp.x;
    v.z = v.sz = sp.z;
    v.th = v.sth = sp.th;
    v.g.position.set(v.x, 0, v.z);
    v.g.rotation.y = v.th;
    S.add(v.g);
    OM.push(...v.ms);
    updObs(v);
    OB.push(...v.obs);
    VEH.push(v);
  }
}
function smokeAt(x, y, z) {
  if (PT.length > 160) return;
  const s = new THREE.Mesh(smG, fxMat('sm', 0x2a2825, 0.5));
  s.position.set(x + (Math.random() - 0.5), y, z + (Math.random() - 0.5));
  s.v = new THREE.Vector3((Math.random() - 0.5) * 0.5, 1.6, (Math.random() - 0.5) * 0.5);
  s.sm = 1;
  s.l = s.L = 1.6 + Math.random();
  s.s0 = 0.5;
  s.scale.setScalar(0.5);
  S.add(s);
  PT.push(s);
}
function vehHit(p, X) {
  if (X.nm == 'عربية') return;
  const rk = X.nm != 'قنبلة';
  for (const v of VEH) {
    if (v.dead) continue;
    if (Math.hypot(v.x - p.x, v.z - p.z) < 4.8 && p.y < 4.5) {
      v.hp -= rk ? 1 : 0.5;
      if (v.hp <= 0.001) vehKill(v, X.nm);
      else {
        feed('🚙 العربية اتضررت');
        if (NT.on) NT.vehSync(v);
      }
    }
  }
}
const VBUL = 1000;
let hT = 0,
  vkRx = 0;
const tgP = (e) => (e.gv ? e.parts.filter((p) => p.userData.head) : e.parts);
function vehDmg(v, a) {
  if (v.dead) return;
  v.hp -= a;
  if (v.hp <= 0.001) vehKill(v);
}
function vehKill(v, wp) {
  if (v.dead) return;
  v.dead = 1;
  v.rt = 30;
  if (vm && vm.v === v) dismount(1);
  {
    const gb = v.gb;
    if (gb) {
      vehGunOut(v);
      if (AL.includes(gb)) dmgAl(gb, 999, 0);
    }
  }
  const bb = v.bot;
  if (bb) {
    vehBotOut(v);
    if (E.includes(bb)) dmgE(bb, 999, 0, 0, wp || 'انفجار');
    else if (AL.includes(bb)) dmgAl(bb, 999, 0);
  }
  v.g.traverse((o) => {
    if (o.isMesh) o.material = charM;
  });
  v.g.rotation.z = 0.07;
  v.tFl.visible = false;
  boom(new THREE.Vector3(v.x, 1.2, v.z), { splash: 7, dmg: 6, nm: 'عربية', nl: vkRx ? 1 : 0 });
  feed('💥 العربية اتدمرت');
  v.dr = v.gn = 0;
  vOcc(v);
  vObs(v);
  if (NT.on && !vkRx) NT.vehSync(v);
}
// بعد 30 ثانية من الانفجار: الحطام يختفي وعربية جديدة سليمة تظهر في مكانها الأصلي
function vehRespawn(i) {
  const o = VEH[i];
  S.remove(o.g);
  freeTruck(o.g);
  o.obs.forEach((b) => {
    const k = OB.indexOf(b);
    if (k >= 0) OB.splice(k, 1);
  });
  o.ms.forEach((m) => {
    const k = OM.indexOf(m);
    if (k >= 0) OM.splice(k, 1);
  });
  const v = mkTruck();
  v.x = v.sx = o.sx;
  v.z = v.sz = o.sz;
  v.th = v.sth = o.sth;
  v.g.position.set(v.x, 0, v.z);
  v.g.rotation.y = v.th;
  S.add(v.g);
  OM.push(...v.ms);
  updObs(v);
  OB.push(...v.obs);
  VEH[i] = v;
  feed('🚙 رجعت عربية جديدة');
}
function vehAct() {
  if (st != 'play' || dead) return;
  if (vm) {
    dismount(0);
    return;
  }
  if (vNear) mount(vNear.v, vNear.mode);
}
// ===== مقعدين في العربية: سواق (dr) ورشاش (gn) — القيمة: 0 فاضي | 'me' أنا | 'bot' بوت | 'net' لاعب تاني أونلاين =====
function vOcc(v) {
  v.occ = v.dr || v.gn ? 1 : 0;
  return v.occ;
}
function vObs(v) {
  if (vOcc(v)) {
    v.obs.forEach((b) => {
      const i = OB.indexOf(b);
      if (i >= 0) OB.splice(i, 1);
    });
  } else {
    updObs(v);
    v.obs.forEach((b) => {
      if (OB.indexOf(b) < 0) OB.push(b);
    });
  }
}
function mount(v, mode) {
  const gs = mode == 'gun';
  if (v.dead || vm || (gs ? v.gn : v.dr)) return;
  if (NT.on) {
    NT.vehSeat(VEH.indexOf(v), gs ? 1 : 0);
    return;
  }
  mountDo(v, mode);
}
function mountDo(v, mode) {
  if (vm || v.dead) return;
  const gs = mode == 'gun';
  if (gs ? v.gn : v.dr) return;
  vm = { v, mode };
  if (gs) v.gn = 'me';
  else v.dr = 'me';
  vObs(v);
  v.ms.forEach((m) => {
    const i = OM.indexOf(m);
    if (i >= 0) OM.splice(i, 1);
  });
  zoom = 0;
  rl = 0;
  $('sc').style.display = 'none';
  gun.visible = false;
  setCrh(0);
  jmpY = jmpV = gy = 0;
  fireHeld = 0;
  fireEdge = 0;
  if (gs) {
    pos.x = v.x + Math.sin(v.th) * TZ;
    pos.z = v.z + Math.cos(v.th) * TZ;
    pitch = 0;
    yaw = v.th;
    feed('🔫 ركبت على رشاش العربية');
  } else {
    pos.x = v.x;
    pos.z = v.z;
    v.sp = 0;
    feed('🚙 ركبت العربية');
  }
  if (!NT.on) vehBuddy(v, gs);
}
function dismount(f) {
  const v = vm.v,
    m = vm.mode;
  vm = 0;
  if (m == 'gun') v.gn = 0;
  else {
    v.dr = 0;
    v.sp = 0;
  }
  v.tFl.visible = false;
  const c = Math.cos(v.th),
    s = Math.sin(v.th),
    lx = m == 'gun' ? 0 : -2.4,
    lz = m == 'gun' ? 3.5 : -0.2;
  pos.x = v.x + lx * c + lz * s;
  pos.z = v.z - lx * s + lz * c;
  v.ms.forEach((q) => {
    if (OM.indexOf(q) < 0) OM.push(q);
  });
  if (m != 'gun' && v.gb) vehGunOut(v);
  vObs(v);
  push(pos, 0.5);
  gun.visible = true;
  pitch = 0;
  if (NT.on) NT.vehLeave(v, m == 'gun' ? 1 : 0);
}
// ===== أوفلاين: بوت زميل بيركب المقعد التاني (لو أنا سواق: بوت على الرشاش، لو أنا على الرشاش: بوت بيسوق) =====
function vehBuddy(v, gs) {
  let nb = null,
    nd = 16;
  for (const a of AL) {
    if (a.veh || a.rp != null) continue;
    if (CT && CF.some((f) => f.c === a)) continue;
    const q = Math.hypot(a.g.position.x - v.x, a.g.position.z - v.z);
    if (q < nd) {
      nd = q;
      nb = a;
    }
  }
  if (!nb) return;
  if (gs) {
    if (!v.dr) {
      vehBotIn(v, nb, 0);
      v.btm = 75;
    }
  } else if (!v.gn) vehGunIn(v, nb);
}
function vehGunIn(v, b) {
  v.gb = b;
  v.gn = 'bot';
  b.veh = v;
  b.g.visible = false;
  v.gcd = 0.6;
  vObs(v);
  feed('🤝 ' + b.nm + ' ركب على الرشاش');
}
function vehGunOut(v) {
  const b = v.gb;
  if (!b) return;
  v.gb = null;
  v.gn = 0;
  b.veh = null;
  b.g.visible = true;
  const c = Math.cos(v.th),
    s = Math.sin(v.th);
  b.g.position.x = v.x + 1.4 * c + 3.4 * s;
  b.g.position.z = v.z - 1.4 * s + 3.4 * c;
  push(b.g.position, 0.5);
  v.tFl.visible = false;
  vObs(v);
}
function vehGun(v, dt) {
  const b = v.gb;
  if (!b || !AL.includes(b)) {
    vehGunOut(v);
    return;
  }
  v.gcd -= dt;
  if (v.gcd > 0) return;
  let T = null,
    bd = 46;
  for (const e of E) {
    if (e.veh || e.rp != null) continue;
    const q = Math.hypot(e.g.position.x - v.x, e.g.position.z - v.z);
    if (q < bd) {
      bd = q;
      T = e;
    }
  }
  if (!T) {
    v.gcd = 0.35;
    return;
  }
  const tp = T.g.position,
    dx = tp.x - v.x,
    dz = tp.z - v.z;
  v.tur.rotation.y = Math.atan2(-dx, -dz) - v.th;
  v.tur.rotation.x = -Math.atan2(0.8, bd);
  v.tur.updateWorldMatrix(true, true);
  v.tFl.getWorldPosition(_mz);
  const tt = new THREE.Vector3(tp.x, 1.2, tp.z),
    dd = tt.clone().sub(_mz),
    L = dd.length();
  dd.divideScalar(L);
  rb.set(_mz, dd);
  rb.near = 0;
  rb.far = L;
  if (rb.intersectObjects(OM)[0]) {
    v.gcd = 0.4;
    return;
  }
  v.gcd = 0.14;
  v.ft = 0.05;
  v.tFl.visible = true;
  v.tFl.scale.setScalar(0.6 + Math.random() * 0.6);
  v.tc++;
  window.SFX && bd < 35 && SFX.shot(9);
  if (Math.random() < 0.45) {
    dmgE(T, 0.85, b, 0, 'رشاش ثقيل');
    if (v.tc % 2) tracer(_mz.clone(), tt, 0xffd36a);
  } else if (v.tc % 2)
    tracer(
      _mz.clone(),
      tt.add(new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 3)),
      0xffd36a,
    );
}
function vehPose(v, dt, fx, fz, ox, oz) {
  const gh = MP.gh;
  let yv = 0,
    pt = 0,
    rl = 0;
  if (gh) {
    const sg = v.sp >= 0 ? 1 : -1;
    if (gh(v.x + fx * 1.9 * sg, v.z + fz * 1.9 * sg) > gh(v.x, v.z) + 1.25) {
      v.x = ox;
      v.z = oz;
      v.sp *= 0.3;
    }
    const rx = Math.cos(v.th),
      rz = -Math.sin(v.th),
      hf = gh(v.x + fx * 1.9, v.z + fz * 1.9),
      hr = gh(v.x - fx * 1.9, v.z - fz * 1.9),
      hR = gh(v.x + rx * 1.1, v.z + rz * 1.1),
      hL = gh(v.x - rx * 1.1, v.z - rz * 1.1);
    yv = (hf + hr + hR + hL) / 4;
    pt = Math.atan2(hf - hr, 3.8);
    rl = Math.atan2(hR - hL, 2.2);
    if (v.sp * pt > 0) v.sp -= Math.sin(Math.abs(pt)) * Math.sign(v.sp) * 4 * dt;
  }
  const y0 = v.y || 0;
  v.y = y0 + (yv - y0) * Math.min(1, dt * 12);
  v.pt = (v.pt || 0) + (pt - (v.pt || 0)) * Math.min(1, dt * 8);
  v.rl = (v.rl || 0) + (rl - (v.rl || 0)) * Math.min(1, dt * 8);
  v.g.rotation.order = 'YXZ';
  v.g.position.set(v.x, v.y, v.z);
  v.g.rotation.set(v.pt, v.th, v.rl);
}
function vehMove(dt, ix, iy) {
  const v = vm.v;
  if (vm.mode == 'gun') {
    pos.x = v.x + Math.sin(v.th) * TZ;
    pos.z = v.z + Math.cos(v.th) * TZ;
    return;
  }
  const thr = dead ? 0 : -iy;
  if (thr > 0.12) v.sp += (v.sp < 0 ? 18 : 9) * thr * dt;
  else if (thr < -0.12) v.sp -= (v.sp > 0 ? 18 : 7) * -thr * dt;
  else v.sp -= Math.sign(v.sp) * Math.min(Math.abs(v.sp), 6 * dt);
  v.sp = Math.max(-6, Math.min(17, v.sp));
  v.th -= ix * 1.5 * dt * Math.min(1, Math.abs(v.sp) / 4) * (v.sp >= 0 ? 1 : -1);
  const fx = -Math.sin(v.th),
    fz = -Math.cos(v.th),
    ox0 = v.x,
    oz0 = v.z;
  v.x += fx * v.sp * dt;
  v.z += fz * v.sp * dt;
  let hit = 0;
  for (const o of [1.7, 0, -1.7]) {
    const q = { x: v.x + fx * o, z: v.z + fz * o },
      ox = q.x,
      oz = q.z;
    push(q, 1.15, 2);
    const dx = q.x - ox,
      dz = q.z - oz;
    if (dx || dz) {
      v.x += dx;
      v.z += dz;
      hit = 1;
    }
  }
  if (hit) v.sp *= Math.max(0, 1 - 4 * dt);
  vehPose(v, dt, fx, fz, ox0, oz0);
  v.wh.forEach((w) => (w.rotation.x -= (v.sp * dt) / 0.52));
  if (Math.abs(v.sp) > 2.5 && !dead) {
    const c = Math.cos(v.th),
      s = Math.sin(v.th);
    for (const e of E.slice()) {
      const dx = e.g.position.x - v.x,
        dz = e.g.position.z - v.z,
        lx = dx * c - dz * s,
        lz = dx * s + dz * c;
      if (Math.abs(lx) < 1.6 && lz > -3.3 && lz < 3.4) {
        dmgE(e, 999, 0, 0, 'دهس');
        hitT = 0.15;
        $('hm').style.opacity = 1;
      }
    }
  }
  pos.x = v.x;
  pos.z = v.z;
  if (lk && vm && vm.mode == 'drive') drvT = 2;
  if (drvT > 0) drvT -= dt;
  else {
    let d = v.th - yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    yaw += d * Math.min(1, dt * 5);
  }
}
function vehCam() {
  const v = vm.v;
  if (vm.mode == 'drive') {
    const b = MP.b + 0.5;
    C.position.set(
      Math.max(-b, Math.min(b, v.x + Math.sin(yaw) * 7.5)),
      3.7 + (v.y || 0),
      Math.max(-(b - MP.b + BZ()), Math.min(b - MP.b + BZ(), v.z + Math.cos(yaw) * 7.5)),
    );
  } else {
    v.tur.getWorldPosition(_tw);
    C.position.set(_tw.x + Math.sin(yaw) * 0.85, _tw.y + 0.6, _tw.z + Math.cos(yaw) * 0.85);
  }
}
function mgShoot() {
  const v = vm.v;
  window.SFX && SFX.shot(9);
  cd = 0.055;
  v.ft = 0.05;
  v.tFl.visible = true;
  v.tFl.scale.setScalar(0.6 + Math.random() * 0.6);
  kick = 0.1;
  shk = Math.min(1, shk + 0.025);
  v.tur.rotation.y = yaw - v.th;
  v.tur.rotation.x = pitch;
  v.tFl.updateWorldMatrix(true, false);
  v.tFl.getWorldPosition(_mz);
  const tg = OM.concat(...E.map(tgP)),
    h = trace(tg, 8, (Math.random() - 0.5) * 0.035, (Math.random() - 0.5) * 0.035);
  v.tc++;
  if (h) {
    const o = h.object.userData.en;
    spark(h.point, o ? 0xb02418 : 0xcfc8b8, o ? 4 : 3, o ? 3 : 2.2);
    if (!o) decal(h);
    if (v.tc % 2) tracer(_mz.clone(), h.point, 0xffd36a);
    if (o) {
      dmgE(o, 0.85 * (h.object.userData.head ? 2.5 : 1), 0, h.object.userData.head, 'رشاش ثقيل');
      hitT = 0.15;
      $('hm').style.opacity = 1;
    }
  } else if (v.tc % 2) {
    rc.setFromCamera({ x: 0, y: 0 }, C);
    tracer(_mz.clone(), rc.ray.origin.clone().addScaledVector(rc.ray.direction, 120), 0xffd36a);
  }
}
// ===== البوتات تركب العربية وتسوقها وتدهس الأعداء =====
function vehBotIn(v, b, t) {
  v.bot = b;
  v.bt = t;
  v.dr = 'bot';
  vOcc(v);
  v.btm = 22 + Math.random() * 10;
  v.stk = 0;
  v.sp = 0;
  b.veh = v;
  b.g.visible = false;
  vObs(v);
}
function vehBotOut(v) {
  const b = v.bot;
  if (!b) return;
  v.bot = null;
  v.dr = 0;
  v.sp = 0;
  v.bcd = 14;
  b.veh = null;
  b.g.visible = true;
  const c = Math.cos(v.th),
    s = Math.sin(v.th);
  b.g.position.x = v.x - 2.4 * c - 0.2 * s;
  b.g.position.z = v.z + 2.4 * s - 0.2 * c;
  push(b.g.position, 0.5);
  vObs(v);
}
function vehBots(dt) {
  if (st != 'play' || !TD || NT.on) return;
  for (const v of VEH) {
    if (v.dead) continue;
    if (v.gb) vehGun(v, dt);
    if (v.bot) {
      const b = v.bot;
      if (!(E.includes(b) || AL.includes(b))) {
        vehBotOut(v);
        continue;
      }
      v.btm -= dt;
      let T = null,
        bd = 1e9;
      const cand = v.bt
        ? (dead || vm ? [] : [{ x: pos.x, z: pos.z, pl: 1 }]).concat(
            AL.filter((a) => !a.veh).map((a) => ({ x: a.g.position.x, z: a.g.position.z, al: a })),
          )
        : E.filter((e) => !e.veh).map((e) => ({ x: e.g.position.x, z: e.g.position.z, en: e }));
      for (const c of cand) {
        const q = Math.hypot(c.x - v.x, c.z - v.z);
        if (q < bd) {
          bd = q;
          T = c;
        }
      }
      if (!T || v.btm <= 0) {
        vehBotOut(v);
        continue;
      }
      let d = Math.atan2(-(T.x - v.x), -(T.z - v.z)) - v.th;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      v.th += Math.max(-1, Math.min(1, d * 2)) * 1.4 * dt * Math.min(1, Math.abs(v.sp) / 3 + 0.35);
      v.sp += ((bd > 9 ? 10 : 4) - v.sp) * Math.min(1, dt * 1.5);
      const fx = -Math.sin(v.th),
        fz = -Math.cos(v.th),
        ox0 = v.x,
        oz0 = v.z;
      v.x += fx * v.sp * dt;
      v.z += fz * v.sp * dt;
      let hit = 0;
      for (const o of [1.7, 0, -1.7]) {
        const q = { x: v.x + fx * o, z: v.z + fz * o },
          ox = q.x,
          oz = q.z;
        push(q, 1.15, 2);
        const dx = q.x - ox,
          dz = q.z - oz;
        if (dx || dz) {
          v.x += dx;
          v.z += dz;
          hit = 1;
        }
      }
      if (hit) {
        v.sp *= Math.max(0, 1 - 4 * dt);
        v.stk += dt;
      } else v.stk = Math.max(0, v.stk - dt);
      if (v.stk > 2.5) {
        vehBotOut(v);
        continue;
      }
      vehPose(v, dt, fx, fz, ox0, oz0);
      v.wh.forEach((w) => (w.rotation.x -= (v.sp * dt) / 0.52));
      b.g.position.x = v.x;
      b.g.position.z = v.z;
      if (v.sp > 2.5) {
        const c = Math.cos(v.th),
          s = Math.sin(v.th);
        for (const q of cand) {
          const dx = q.x - v.x,
            dz = q.z - v.z,
            lx = dx * c - dz * s,
            lz = dx * s + dz * c;
          if (Math.abs(lx) < 1.6 && lz > -3.3 && lz < 3.4) {
            if (q.en) dmgE(q.en, 999, b, 0);
            else if (q.al) dmgAl(q.al, 999, b);
            else if (q.pl) hurt(999, b);
          }
        }
      }
    } else if (!v.dr) {
      v.bcd = (v.bcd || 0) - dt;
      v.bck = (v.bck || 0) - dt;
      if (v.bcd <= 0 && v.bck <= 0) {
        v.bck = 1;
        let nb = null,
          nd = 14,
          nt = 0;
        for (const a of AL) {
          if (a.veh) continue;
          if (CT && CF.some((f) => f.c === a)) continue;
          const q = Math.hypot(a.g.position.x - v.x, a.g.position.z - v.z);
          if (q < nd) {
            nd = q;
            nb = a;
            nt = 0;
          }
        }
        for (const e of E) {
          if (e.veh || v.gn) continue;
          if (CT && CF.some((f) => f.c === e)) continue;
          const q = Math.hypot(e.g.position.x - v.x, e.g.position.z - v.z);
          if (q < nd) {
            nd = q;
            nb = e;
            nt = 1;
          }
        }
        if (nb && Math.random() < 0.6) vehBotIn(v, nb, nt);
      }
    }
  }
}
function vehUpdate(dt) {
  if (hp <= 0 && vm) dismount(1);
  vehBots(dt);
  for (let i = 0; i < VEH.length; i++) {
    const d = VEH[i];
    if (d.dead && d.rt > 0) {
      d.rt -= dt;
      if (d.rt <= 0) vehRespawn(i);
    }
  }
  for (const v of VEH) {
    if (v.ft > 0) {
      v.ft -= dt;
      if (v.ft <= 0) v.tFl.visible = false;
    }
    if (v.dead || v.hp < 0.6) {
      v.sk -= dt;
      if (v.sk <= 0) {
        v.sk = v.dead ? 0.22 : 0.4;
        smokeAt(v.x - Math.sin(v.th) * 1.6, 1.9, v.z - Math.cos(v.th) * 1.6);
        if (v.dead) spark(new THREE.Vector3(v.x, 1.6, v.z), 0xff8a2a, 2, 2);
      }
    }
  }
  if (vm && vm.mode == 'gun') {
    vm.v.tur.rotation.y = yaw - vm.v.th;
    vm.v.tur.rotation.x = pitch;
  }
  vNear = null;
  if (!vm && !dead && st == 'play') {
    let bd = 1e9;
    for (const v of VEH) {
      if (v.dead) continue;
      const dx = pos.x - v.x,
        dz = pos.z - v.z,
        c = Math.cos(v.th),
        s = Math.sin(v.th),
        lx = dx * c - dz * s,
        lz = dx * s + dz * c;
      let mode = null;
      if (lz > 2.2 && lz < 5.4 && Math.abs(lx) < 2.5) mode = 'gun';
      else if (!(CT && CF[1].c === 'me') && Math.abs(lx) < 3.1 && lz > -4.4 && lz <= 2.2) mode = 'drive';
      if (mode && !(mode == 'gun' ? v.gn : v.dr) && !(v.bot && v.bt) && (!NT.on || NT.vehOk(v, mode))) {
        const d = Math.hypot(lx, lz);
        if (d < bd) {
          bd = d;
          vNear = { v, mode };
        }
      }
    }
  }
  const on = (!!vm || !!vNear) && !dead,
    tx = vm ? 'نزول' : 'ركوب';
  if (BV.classList.contains('on') != on) BV.classList.toggle('on', on);
  if (BV.textContent != tx) BV.textContent = tx;
}
const VK = [0, 1].map(() => {
  const d = document.createElement('div');
  d.className = 'fmk';
  d.style.color = '#ffd24a';
  document.body.appendChild(d);
  return d;
});
function vehMarks() {
  VEH.forEach((v, i) => {
    const d = VK[i];
    if (!d) return;
    if (st != 'play' || dead || vm || zoom || v.dead) {
      d.style.display = 'none';
      return;
    }
    _v.set(v.x, 3.4, v.z).project(C);
    const dist = Math.hypot(pos.x - v.x, pos.z - v.z),
      on = dist < 45 && _v.z < 1 && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1;
    d.style.display = on ? 'block' : 'none';
    if (on) {
      d.style.left = (_v.x * 0.5 + 0.5) * innerWidth + 'px';
      d.style.top = (-_v.y * 0.5 + 0.5) * innerHeight + 'px';
      d.textContent = '🚙 ' + Math.round(dist) + 'م';
    }
  });
  for (let i = VEH.length; i < VK.length; i++) VK[i].style.display = 'none';
}
function vehMM() {
  for (const v of VEH) {
    const c = Math.cos(v.th),
      s = Math.sin(v.th);
    mx.fillStyle = v.dead ? '#555' : '#ffd24a';
    mx.beginPath();
    [
      [-1.6, -4],
      [1.6, -4],
      [1.6, 4],
      [-1.6, 4],
    ].forEach((p, i) => {
      const x = v.x + p[0] * c + p[1] * s,
        z = v.z - p[0] * s + p[1] * c;
      i ? mx.lineTo(x, z) : mx.moveTo(x, z);
    });
    mx.closePath();
    mx.fill();
  }
}
const MPS = {
  airport: {
    n: 'المطار',
    b: 157,
    bz: 117,
    a: [-128, -8],
    e: [128, -8],
    r: 10,
    s: [0, 0],
    y: -Math.PI / 2,
    ob: airOB,
    om: airOM,
    bg: S.background,
    fog: new THREE.Fog(0xe6e0d2, 90, 350),
    hi: 0.95,
    si: 0.9,
    sp: 1.3,
    far: 480,
  },
};
let MP = MPS.airport;

// ===== تحسين بيئة الخرايط: بقع وعلامات على الأرض + أشجار وتلال بعيدة + رصيف بعيد + موج الميناء + بقع نور الحظيرة =====
const mgv = (items) => {
  const P = [],
    N = [],
    C = [];
  for (const it of items) {
    const ge = it[0].clone();
    ge.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(it[2] || 0, it[3] || 0, it[4] || 0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(it[5] || 0, it[6] || 0, it[7] || 0)),
        new THREE.Vector3(it[8] || 1, it[9] || 1, it[10] || 1),
      ),
    );
    const ng = ge.index ? ge.toNonIndexed() : ge,
      pa = ng.attributes.position.array,
      na = ng.attributes.normal.array,
      cl = new THREE.Color(it[1]);
    for (let i = 0; i < pa.length; i++) {
      P.push(pa[i]);
      N.push(na[i]);
    }
    for (let i = 0; i < pa.length / 3; i++) C.push(cl.r, cl.g, cl.b);
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  r.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return r;
};
const dr = (() => {
  let a = 777;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();
function decalTex(sz, dark) {
  const c = document.createElement('canvas');
  c.width = c.height = sz;
  const x = c.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const px = dr() * sz,
      py = dr() * sz,
      r = sz * (0.02 + dr() * 0.08),
      g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(' + dark + ',' + (0.1 + dr() * 0.14) + ')');
    g.addColorStop(1, 'rgba(' + dark + ',0)');
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  x.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    x.strokeStyle = 'rgba(12,12,12,' + (0.1 + dr() * 0.14) + ')';
    x.lineWidth = sz * (0.003 + dr() * 0.004);
    const ax = dr() * sz,
      ay = dr() * sz;
    x.beginPath();
    x.moveTo(ax, ay);
    x.quadraticCurveTo(
      ax + (dr() - 0.5) * sz * 0.6,
      ay + (dr() - 0.5) * sz * 0.6,
      ax + (dr() - 0.5) * sz * 0.8,
      ay + (dr() - 0.5) * sz * 0.8,
    );
    x.stroke();
  }
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = 'rgba(0,0,0,' + (0.18 + dr() * 0.2) + ')';
    x.lineWidth = 1;
    let px = dr() * sz,
      py = dr() * sz;
    x.beginPath();
    x.moveTo(px, py);
    for (let k = 0; k < 7; k++) {
      px += (dr() - 0.5) * sz * 0.04;
      py += (dr() - 0.5) * sz * 0.04;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function decalPlane(w, y, rep, dark) {
  const t = decalTex(QN().dt, dark);
  t.repeat.set(rep, rep);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, w),
    new THREE.MeshLambertMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  m.renderOrder = 1;
  return m;
}
const dcA = new THREE.Group();
S.add(dcA);
// المطار: بقع وزيوت وشروخ + غابة وتلال بعيدة برّه السور (السور على ±158 × ±118)
dcA.add(decalPlane(330, 0.012, 3, '30,26,20'));
{
  const it = [],
    cols = [0x3f6b3a, 0x4d7a3f, 0x35592f, 0x56803f],
    bs = new THREE.SphereGeometry(0.9, 6, 5),
    hl = new THREE.SphereGeometry(1, 10, 6);
  for (let n = 0; n < 520; n++) {
    const x = (dr() - 0.5) * 640,
      z = (dr() - 0.5) * 540;
    if (Math.abs(x) < 172 && Math.abs(z) < 132) continue;
    const s = 1.1 + dr() * 1.1;
    it.push(...MD.tree(x, z, s, cols));
  }
  for (let n = 0; n < 420; n++) {
    const x = (dr() - 0.5) * 400,
      z = (dr() - 0.5) * 340;
    if ((Math.abs(x) < 168 && Math.abs(z) < 128) || Math.abs(x) > 192 || Math.abs(z) > 152) continue;
    const s = 0.8 + dr() * 1.2;
    it.push([bs, cols[(dr() * 4) | 0], x, 0.45 * s, z, 0, 0, 0, 1.5 * s, 0.8 * s, 1.5 * s]);
  }
  for (let n = 0; n < 16; n++) {
    const a = dr() * 6.283,
      r = 250 + dr() * 40;
    it.push([
      hl,
      0x6b8266,
      Math.cos(a) * r * 1.3,
      -1,
      Math.sin(a) * r,
      0,
      0,
      0,
      30 + dr() * 34,
      7 + dr() * 10,
      30 + dr() * 34,
    ]);
  }
  dcA.add(new THREE.Mesh(mgv(it), new THREE.MeshLambertMaterial({ vertexColors: true })));
}
// الحظيرة: بقع الزيت وبقع الإضاءة وظلال التلامس بتتضاف في hangar.js

// ===== تحسينات إضافية: عشب برّه سور المطار + سحب متحركة + هالات نور (موج الميناء وسحبه في port.js) =====
{
  const sh = new THREE.Shape();
  sh.moveTo(-480, -420);
  sh.lineTo(480, -420);
  sh.lineTo(480, 420);
  sh.lineTo(-480, 420);
  sh.closePath();
  const ho = new THREE.Path();
  ho.moveTo(-159.5, -119.5);
  ho.lineTo(-159.5, 119.5);
  ho.lineTo(159.5, 119.5);
  ho.lineTo(159.5, -119.5);
  ho.closePath();
  sh.holes.push(ho);
  const rg = new THREE.Mesh(
    new THREE.ShapeGeometry(sh),
    new THREE.MeshLambertMaterial({
      color: 0x607e44,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  rg.rotation.x = -Math.PI / 2;
  rg.position.y = 0.015;
  rg.receiveShadow = true;
  dcA.add(rg);
}
// سحب متحركة
const CLD = [];
function cloudTex(tint) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const px = 40 + dr() * 176,
      py = 50 + dr() * 30,
      r = 18 + dr() * 30,
      g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(' + tint + ',.55)');
    g.addColorStop(1, 'rgba(' + tint + ',0)');
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  return new THREE.CanvasTexture(c);
}
function mkClouds(grp, tint, n) {
  const t = cloudTex(tint);
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        fog: false,
        opacity: 0.55 + dr() * 0.35,
      }),
    );
    const a = dr() * 6.283,
      r = 140 + dr() * 90,
      w = 90 + dr() * 90;
    sp.position.set(Math.cos(a) * r, 45 + dr() * 55, Math.sin(a) * r);
    sp.scale.set(w, w * 0.45, 1);
    sp.userData.v = 0.6 + dr() * 1.2;
    grp.add(sp);
    CLD.push(sp);
  }
}
mkClouds(dcA, '255,255,255', 12); // سحب الميناء بتتضاف في port.js
// ===== ظلال تلامس ناعمة تحت المجسمات (بتثبّتها على الأرض وتدّي واقعية) =====
const csT = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.shadowColor = 'rgba(0,0,0,.8)';
  x.shadowBlur = 26;
  x.shadowOffsetX = 400;
  x.fillStyle = '#000';
  x.fillRect(32 - 400, 32, 64, 64);
  return new THREE.CanvasTexture(c);
})();
function contactShadows(list, y, grp) {
  const P = [],
    U = [],
    I = [];
  let n = 0;
  for (const b of list) {
    if (b.hx < 0.6 || b.hz < 0.6) continue;
    const w = (b.hx - 0.4) * 2 * 1.9 + 2.5,
      d = (b.hz - 0.4) * 2 * 1.9 + 2.5,
      x0 = b.x - w / 2,
      x1 = b.x + w / 2,
      z0 = b.z - d / 2,
      z1 = b.z + d / 2;
    P.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
    U.push(0, 1, 1, 1, 1, 0, 0, 0);
    I.push(n, n + 2, n + 1, n, n + 3, n + 2);
    n += 4;
  }
  if (!n) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      map: csT,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  );
  m.renderOrder = 3;
  m.frustumCulled = false;
  grp.add(m);
}
contactShadows(airOB, 0.02, dcA);
function loadMap(k) {
  const m = MPS[k] || MPS.airport;
  MP = m;
  OB.length = 0;
  OB.push(...m.ob);
  buildGrid(m.ob.length);
  buildMM(m);
  OM.length = 0;
  OM.push(...m.om);
  airKids.forEach((o) => (o.visible = m === MPS.airport));
  dcA.visible = m === MPS.airport;
  gr.visible = false;
  C.far = m.far || 300;
  C.updateProjectionMatrix();
  sky.visible = m === MPS.airport;
  S.background = m.bg;
  S.fog = m.fog;
  hemi.intensity = m.hi;
  sun.intensity = m.si;
  rim.intensity = m.si * 0.35;
  DC.forEach((d) => S.remove(d));
  DC.length = 0;
  dust.material.opacity = 0.32;
  flare.visible = true;
  flare.material.opacity = 0.9;
  document.querySelectorAll('.mpn').forEach((e) => (e.textContent = m.n));
  placeCrates(m);
  placeTrucks(m);
  applyTexQ();
  window.applyMapQ && window.applyMapQ();
}
loadMap('airport');
/* شبكة مكانية للصناديق الثابتة: push بيفحص الخلايا اللي حوالين اللاعب بس + الصناديق المتحركة (عربيات/صناديق ذخيرة) */
function buildGrid(n) {
  NS = n;
  SGC = new Map();
  for (let i = 0; i < n; i++) {
    const b = OB[i],
      x0 = Math.floor((b.x - b.hx - 1.6) / GS),
      x1 = Math.floor((b.x + b.hx + 1.6) / GS),
      z0 = Math.floor((b.z - b.hz - 1.6) / GS),
      z1 = Math.floor((b.z + b.hz + 1.6) / GS);
    for (let a = x0; a <= x1; a++)
      for (let c = z0; c <= z1; c++) {
        const k = a * 4096 + c;
        let l = SGC.get(k);
        if (!l) SGC.set(k, (l = []));
        l.push(b);
      }
  }
}
/* خلفية الميني ماب للصناديق الثابتة: بتترسم مرة واحدة لكل خريطة */
function buildMM(m) {
  const R = m.b + 45,
    K = 1.5,
    c = document.createElement('canvas');
  c.width = c.height = Math.ceil(R * 2 * K);
  const x = c.getContext('2d');
  x.scale(K, K);
  x.translate(R, R);
  x.fillStyle = '#fff';
  for (let i = 0; i < NS; i++) {
    const b = OB[i];
    x.fillRect(b.x - b.hx, b.z - b.hz, b.hx * 2, b.hz * 2);
  }
  MMC = { c, R };
}
const BZ = () => MP.bz || MP.b;
function pushB(o, r, pl, b) {
  if (pl && (b.t || (b.h !== undefined && b.h <= gy + jmpY + 0.2) || (b.y0 !== undefined && b.y0 >= gy + jmpY + 1.75)))
    return;
  const dx = o.x - b.x,
    dz = o.z - b.z;
  if (Math.abs(dx) < b.hx + r && Math.abs(dz) < b.hz + r) {
    const px = b.hx + r - Math.abs(dx),
      pz = b.hz + r - Math.abs(dz);
    if (px < pz) o.x += Math.sign(dx || 1) * px;
    else o.z += Math.sign(dz || 1) * pz;
  }
}
function push(o, r, pl) {
  for (let t = 0; t < 2; t++) {
    const ox = o.x,
      oz = o.z,
      l = SGC && SGC.get(Math.floor(o.x / GS) * 4096 + Math.floor(o.z / GS));
    if (l) for (let i = 0; i < l.length; i++) pushB(o, r, pl, l[i]);
    if (!t) for (let i = NS; i < OB.length; i++) pushB(o, r, pl, OB[i]);
    if (o.x === ox && o.z === oz) break;
  }
  o.x = Math.max(-MP.b, Math.min(MP.b, o.x));
  o.z = Math.max(-BZ(), Math.min(BZ(), o.z));
}
// weapons
const W = WD.map((d) => d.stats);
const gun = new THREE.Group();
C.add(gun);
const GM = [],
  bx = (g, w, h, d, x, y, z, c) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
const bp = (g, w, h, d, x, y, z, c, sh) => {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshPhongMaterial({ color: c, shininess: sh || 60, specular: 0x444444 }),
  );
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
const cyl = (g, r, l, x, y, z, c, sh) => {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, l, 14),
    new THREE.MeshPhongMaterial({ color: c, shininess: sh || 60, specular: 0x444444 }),
  );
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
{
  // ===== موديلات الأسلحة المفصّلة =====
  const gnT = cvt(64, 64, (x) => {
    x.fillStyle = '#ececec';
    x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 500; i++) {
      x.fillStyle = i % 2 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.14)';
      x.fillRect(Math.random() * 64, Math.random() * 64, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  });
  const MC = {};
  const pm = (c, sh, sp) => {
    const k = c + '_' + sh + '_' + sp;
    return (
      MC[k] ||
      (MC[k] = new THREE.MeshPhongMaterial({
        color: c,
        shininess: sh == null ? 50 : sh,
        specular: sp == null ? 0x555555 : sp,
        map: gnT,
      }))
    );
  };
  const mt = (c, sh) => (typeof c == 'object' ? c : pm(c, sh));
  const glassM = (c, o, e) =>
    new THREE.MeshPhongMaterial({
      color: c,
      transparent: true,
      opacity: o,
      shininess: 220,
      specular: 0xffffff,
      emissive: e || 0,
      depthWrite: false,
    });
  const B = (g, w, h, d, x, y, z, c, sh, rx, ry, rz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt(c, sh));
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    g.add(m);
    return m;
  };
  // أسطوانة على محور z (r1 = الطرف الخلفي، r2 = الأمامي)
  const Z = (g, r1, r2, l, x, y, z, c, sh, seg) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, seg || 16), mt(c, sh));
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  const XC = (g, r, l, x, y, z, c, sh) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 12), mt(c, sh));
    m.rotation.z = Math.PI / 2;
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  const YC = (g, r, l, x, y, z, c, sh) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 12), mt(c, sh));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  const SP = (g, r, x, y, z, c, sh) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mt(c, sh));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  const LB = (g, a, b, w, h, c, sh) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      len = Math.hypot(dx, dy, dz),
      m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len), mt(c, sh));
    m.rotation.order = 'YXZ';
    m.rotation.y = Math.atan2(dx, dz);
    m.rotation.x = -Math.asin(dy / len);
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    g.add(m);
    return m;
  };
  const GL = 0x15171a,
    SL = 0x2d3427;
  const hand = (g, x, y, z) => {
    B(g, 0.078, 0.062, 0.1, x, y, z, GL, 30);
    for (let f = 0; f < 4; f++) B(g, 0.074, 0.016, 0.021, x, y + 0.032, z - 0.039 + f * 0.026, GL, 30);
    B(g, 0.02, 0.022, 0.06, x + 0.042, y + 0.012, z - 0.03, GL, 30, 0, 0.3);
  };
  const arms = (g, r, l, re, le) => {
    hand(g, r[0], r[1], r[2]);
    hand(g, l[0], l[1], l[2]);
    LB(g, [r[0], r[1] - 0.02, r[2] + 0.05], re, 0.078, 0.078, SL, 10);
    LB(g, [l[0], l[1] - 0.02, l[2] + 0.05], le, 0.078, 0.078, SL, 10);
  };
  const teeth = (g, n, z0, dz, y, c) => {
    for (let i = 0; i < n; i++) B(g, 0.036, 0.006, 0.012, 0, y, z0 + i * dz, c, 40);
  };
  const guard = (g, y, z, len, c) => {
    B(g, 0.012, 0.012, len, 0, y, z, c, 40);
    B(g, 0.012, 0.032, 0.012, 0, y + 0.016, z - len / 2, c, 40);
    B(g, 0.008, 0.026, 0.01, 0, y + 0.02, z - 0.005, 0x0a0a0a, 60);
  };

  // تفاصيل ميكانيكية خفيفة مشتركة، مع الحفاظ على عدد المجسمات المناسب للموبايل
  // أدوات الرسم اللي بتتبعت لملفات الأسلحة (www/weapons/*.js) عشان ترسم مجسماتها
  const TK = { B, Z, XC, YC, SP, LB, glassM, teeth, guard, arms };
  const weaponDetails = (g, i) => WD[i].details(g, TK);

  const BLD = WD.map((d) => d.build);
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    BLD[i](g, TK);
    weaponDetails(g, i);
    g.visible = false;
    gun.add(g);
    GM.push(g);
  }
}

gun.position.set(0.24, -0.24, -0.55);
const fLight = new THREE.PointLight(0xffb040, 0, 8);
fLight.position.set(0, 0, -0.6);
gun.add(fLight);
const fl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc233 }));
fl.position.set(0, 0, -0.5);
fl.visible = false;
gun.add(fl);
const mzS = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glT,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    fog: false,
  }),
);
mzS.scale.set(0.5, 0.5, 1);
mzS.visible = false;
gun.add(mzS);
// واجهة الحالة المشتركة لـ weapons/knife.js و weapons/grenade.js (getters/setters على متغيرات اللعبة)
const GX = {
  THREE,
  S,
  C,
  gun,
  GM,
  bp,
  $,
  get rc() {
    return rc;
  },
  get OM() {
    return OM;
  },
  get E() {
    return E;
  },
  get pos() {
    return pos;
  },
  get yaw() {
    return yaw;
  },
  get st() {
    return st;
  },
  get dead() {
    return dead;
  },
  get vm() {
    return vm;
  },
  get w() {
    return w;
  },
  get zoom() {
    return zoom;
  },
  set zoom(v) {
    zoom = v;
  },
  get cd() {
    return cd;
  },
  set cd(v) {
    cd = v;
  },
  get kick() {
    return kick;
  },
  set kick(v) {
    kick = v;
  },
  get hitT() {
    return hitT;
  },
  set hitT(v) {
    hitT = v;
  },
  get gn() {
    return gn;
  },
  set gn(v) {
    gn = v;
  },
  dmgE: (...a) => dmgE(...a),
  boom: (...a) => boom(...a),
};
const KN = KNIFE.create(GX);
// state
let kcT = 0,
  kcOn = false,
  kcYaw = 0,
  kcP = 0;
let st = 'menu',
  hp,
  wave,
  kills,
  w,
  ammo,
  res,
  lastBy,
  cd,
  rl,
  zoom,
  E = [],
  spawnQ,
  banT,
  yaw,
  pitch,
  kick,
  fireHeld,
  fireEdge,
  hitT = 0,
  pos = { x: 0, z: 0 },
  flT = 0;
function camo(a, b, c) {
  const z = 128,
    cv = document.createElement('canvas');
  cv.width = cv.height = z;
  const x = cv.getContext('2d');
  x.fillStyle = a;
  x.fillRect(0, 0, z, z);
  const cols = [b, c, a, b];
  for (let i = 0; i < 46; i++) {
    x.fillStyle = cols[i % 4];
    const px = Math.random() * z,
      py = Math.random() * z,
      rx = 8 + Math.random() * 18,
      ry = 5 + Math.random() * 12,
      rot = Math.random() * 3.14;
    for (const ox of [-z, 0, z])
      for (const oy of [-z, 0, z]) {
        x.beginPath();
        x.ellipse(px + ox, py + oy, rx, ry, rot, 0, 6.283);
        x.fill();
      }
  }
  for (let i = 0; i < 500; i++) {
    x.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.12 + ')';
    x.fillRect(Math.random() * z, Math.random() * z, 1, 1);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 2;
  return t;
}
const ECAMO = [
    camo('#3f4631', '#262b1e', '#58583a'),
    camo('#6e6246', '#4f4530', '#85774f'),
    camo('#3e4246', '#26292c', '#585c60'),
  ],
  ALCAMO = camo('#35618f', '#234367', '#5b86b3');
const MGC = {},
  GG = {};
// وش الجندي: فتحة بالاكلافا بجلد وعيون وحواجب (3 درجات بشرة) — بيتشارك بين كل الشخصيات
function faceTex(sk) {
  return (
    GG['fc' + sk] ||
    (GG['fc' + sk] = (() => {
      const z = 256,
        cv = document.createElement('canvas');
      cv.width = cv.height = z;
      const x = cv.getContext('2d');
      const sc_ = ['#b08968', '#8d6748', '#d1a384'][sk],
        dk = ['#8a6a4d', '#6d4f35', '#b0856a'][sk],
        ir = ['#3b2a1c', '#2f4a3a', '#3a4a5a'][(Math.random() * 3) | 0];
      const gr = x.createLinearGradient(0, 76, 0, 132);
      gr.addColorStop(0, dk);
      gr.addColorStop(0.4, sc_);
      gr.addColorStop(1, dk);
      x.fillStyle = gr;
      x.beginPath();
      x.ellipse(128, 104, 68, 27, 0, 0, 6.283);
      x.fill();
      x.strokeStyle = 'rgba(10,11,12,.9)';
      x.lineWidth = 8;
      x.stroke();
      for (const e of [-1, 1]) {
        const cx = 128 + e * 30,
          cy = 104;
        x.fillStyle = 'rgba(60,35,20,.35)';
        x.beginPath();
        x.ellipse(cx, cy + 1, 17, 10, 0, 0, 6.283);
        x.fill();
        x.fillStyle = '#ece7de';
        x.beginPath();
        x.ellipse(cx, cy, 12, 6.2, 0, 0, 6.283);
        x.fill();
        x.fillStyle = ir;
        x.beginPath();
        x.arc(cx, cy, 5.2, 0, 6.283);
        x.fill();
        x.fillStyle = '#050505';
        x.beginPath();
        x.arc(cx, cy, 2.6, 0, 6.283);
        x.fill();
        x.fillStyle = '#fff';
        x.beginPath();
        x.arc(cx - 1.6, cy - 1.9, 1.2, 0, 6.283);
        x.fill();
        x.strokeStyle = '#2a1c12';
        x.lineWidth = 2.4;
        x.beginPath();
        x.ellipse(cx, cy, 12.5, 6.5, 0, 3.35, 6.07);
        x.stroke();
        x.strokeStyle = '#1d1612';
        x.lineWidth = 5;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(cx - e * 13, 89);
        x.lineTo(cx + e * 17, 83);
        x.stroke();
      }
      const t = new THREE.CanvasTexture(cv);
      t.anisotropy = 2;
      return t;
    })())
  );
}
function mk(x, z, nm) {
  const g = new THREE.Group(),
    o = {
      g,
      nm: nm || NM[nmI++ % NM.length],
      wp: WPN[(Math.random() * WPN.length) | 0],
      hp: 5 * CFG.df.hp,
      cd: 0.8 + Math.random() * 1.2,
      parts: [],
      t: Math.random() * 6,
      fl: 0,
    };
  g.rotation.order = 'YXZ';
  const add = (geo, c, y, hd, px, pz, mt) => {
    const m = new THREE.Mesh(geo, mt || mat(c));
    m.position.set(px || 0, y, pz || 0);
    m.castShadow = true;
    m.userData.en = o;
    if (hd) m.userData.head = 1;
    g.add(m);
    o.parts.push(m);
  };
  const uc = [0x23272b, 0x2b2d27, 0x2a2a2e, 0x1e2428][(Math.random() * 4) | 0],
    B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  const vi = (Math.random() * 3) | 0,
    vc = [0x1a1d20, 0x2b2f26, 0x3a3a34][vi],
    hc = [0x3a4030, 0x2f3430, 0x4a4a3c, 0x23272b][(Math.random() * 4) | 0],
    cm = ECAMO[(Math.random() * 3) | 0],
    cmat = () => new THREE.MeshLambertMaterial({ map: cm }),
    vp_ = () => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x444444 });
  const CY = (r1, r2, h, n) => new THREE.CylinderGeometry(r1, r2, h, n || 10);
  const vm_ = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  // دمج مجسمات صغيرة بألوان مختلفة في مجسم واحد (أخف على الموبايل) — بيتخزن ويتشارك بين الشخصيات
  const mg = (key, items) =>
    MGC[key] ||
    (MGC[key] = (() => {
      const P = [],
        N = [],
        C = [];
      for (const it of items) {
        const ge = it[0].clone();
        ge.applyMatrix4(
          new THREE.Matrix4().compose(
            new THREE.Vector3(it[2] || 0, it[3] || 0, it[4] || 0),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(it[5] || 0, it[6] || 0, it[7] || 0)),
            new THREE.Vector3(1, 1, 1),
          ),
        );
        const ng = ge.index ? ge.toNonIndexed() : ge,
          pa = ng.attributes.position.array,
          na = ng.attributes.normal.array,
          cl = new THREE.Color(it[1]);
        for (let i = 0; i < pa.length; i++) {
          P.push(pa[i]);
          N.push(na[i]);
        }
        for (let i = 0; i < pa.length / 3; i++) C.push(cl.r, cl.g, cl.b);
      }
      const r = new THREE.BufferGeometry();
      r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      r.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return r;
    })());
  const sc = (ge, x, y, z) => {
    ge.scale(x, y, z);
    return ge;
  };
  const HQ = QN().sf >= 0.85,
    SKT = [0xb08968, 0x8d6748, 0xd1a384],
    sk = (Math.random() * 3) | 0;
  // 0 الجذع (بيضاوي) · 1 الحزام · 2،3 الرجلين · 4،5 الدراعين · 6 الراس · 7 الخوذة · 8 جسم السلاح
  add(GG.torso || (GG.torso = sc(CY(0.31, 0.27, 0.8, HQ ? 22 : 14), 1, 1, 0.62)), uc, 1.25, 0, 0, 0, cmat());
  add(GG.belt || (GG.belt = sc(CY(0.3, 0.3, 0.14, HQ ? 22 : 14), 1, 1, 0.66)), 0x2a2a2a, 0.84);
  add(GG.leg || (GG.leg = CY(0.125, 0.095, 0.78, HQ ? 16 : 10)), 0x30343a, 0.4, 0, -0.15, 0, cmat());
  add(GG.leg, 0x30343a, 0.4, 0, 0.15, 0, cmat());
  add(GG.arm || (GG.arm = CY(0.09, 0.075, 0.7, HQ ? 14 : 8)), uc, 1.2, 0, -0.4, 0, cmat());
  add(GG.arm, uc, 1.2, 0, 0.4, 0, cmat());
  add(
    mg('head' + sk + (HQ ? 'h' : ''), [
      [new THREE.SphereGeometry(0.17, HQ ? 22 : 14, HQ ? 16 : 10), 0x23262a, 0, 0, 0],
      [CY(0.075, 0.085, 0.14, HQ ? 12 : 8), SKT[sk], 0, -0.2, 0],
      [CY(0.175, 0.175, 0.05, 14), 0x15171a, 0, 0.05, 0],
      [B(0.05, 0.09, 0.05), 0x23262a, -0.17, -0.02, 0],
      [B(0.05, 0.09, 0.05), 0x23262a, 0.17, -0.02, 0],
    ]),
    0,
    1.82,
    1,
    0,
    0,
    vm_(),
  );
  add(
    GG.helm ||
      (GG.helm = (() => {
        const ge = new THREE.SphereGeometry(0.215, HQ ? 28 : 16, HQ ? 12 : 8, 0, Math.PI * 2, 0, Math.PI / 2);
        ge.scale(1, 0.95, 1.12);
        return ge;
      })()),
    hc,
    1.86,
    1,
    0,
    0,
    new THREE.MeshPhongMaterial({ color: hc, shininess: 45, specular: 0x3a3a3a }),
  );
  add(
    mg('gun', [
      [B(0.075, 0.11, 0.42), 0x222222, 0, 0, -0.1],
      [B(0.065, 0.085, 0.26), 0x2c2f2c, 0, -0.005, 0.24],
      [B(0.055, 0.12, 0.22), 0x3a3128, 0, -0.015, -0.42],
      [B(0.045, 0.18, 0.09), 0x15171a, 0, -0.13, -0.05, 0.15, 0, 0],
      [B(0.04, 0.055, 0.12), 0x101010, 0, 0.085, -0.1],
      [B(0.03, 0.03, 0.1), 0x101010, 0, 0.06, 0.28],
    ]),
    0,
    1.2,
    0,
    0.3,
    0.35,
    vp_(),
  );
  // 9 الصدرية · 10 الشنطة · 11 النضارة · 12،13 جيوب الفخذ · 14 شريط الفريق · 15 ماسورة السلاح · 16 قاعدة الخوذة
  add(
    mg('vest' + vi, [
      [B(0.66, 0.46, 0.42), vc, 0, 0, 0],
      [B(0.44, 0.32, 0.06), 0x2a3036, 0, 0.03, 0.24],
      [B(0.1, 0.14, 0.07), 0x2f3529, -0.15, -0.12, 0.27],
      [B(0.1, 0.14, 0.07), 0x2f3529, 0, -0.12, 0.27],
      [B(0.1, 0.14, 0.07), 0x2f3529, 0.15, -0.12, 0.27],
      [B(0.1, 0.05, 0.46), 0x111315, -0.2, 0.25, 0],
      [B(0.1, 0.05, 0.46), 0x111315, 0.2, 0.25, 0],
    ]),
    0,
    1.36,
    0,
    0,
    0,
    vm_(),
  );
  add(
    mg('pack', [
      [B(0.44, 0.5, 0.2), 0x2b3029, 0, 0, 0],
      [CY(0.1, 0.1, 0.4, 10), 0x3a4030, 0, 0.3, 0, 0, 0, Math.PI / 2],
      [B(0.34, 0.18, 0.05), 0x1f241d, 0, -0.08, -0.12],
    ]),
    0,
    1.3,
    0,
    0,
    -0.3,
    vm_(),
  );
  add(
    GG.gog || (GG.gog = B(0.3, 0.075, 0.05)),
    0x0e2e38,
    1.86,
    1,
    0,
    0.17,
    new THREE.MeshPhongMaterial({ color: 0x0e2e38, shininess: 120, specular: 0x99ddee }),
  );
  add(B(0.12, 0.12, 0.08), 0x353a30, 1.02, 0, -0.22, 0.2);
  add(B(0.12, 0.12, 0.08), 0x353a30, 1.02, 0, 0.22, 0.2);
  add(B(0.68, 0.07, 0.44), 0xd23a2a, 1.6);
  add(
    GG.brl ||
      (GG.brl = (() => {
        const ge = CY(0.022, 0.026, 0.5, 8);
        ge.rotateX(Math.PI / 2);
        return ge;
      })()),
    0x111111,
    1.24,
    0,
    0.3,
    0.78,
  );
  add(GG.knob || (GG.knob = CY(0.06, 0.07, 0.05, 8)), 0x15171a, 2.08, 1);
  const piv = (i, py) => {
    const m = o.parts[i],
      p = new THREE.Group();
    p.position.set(m.position.x, py, m.position.z);
    m.position.set(0, m.position.y - py, 0);
    g.add(p);
    p.add(m);
    return p;
  };
  o.lL = piv(2, 0.79);
  o.lR = piv(3, 0.79);
  o.aL = piv(4, 1.55);
  o.aR = piv(5, 1.55);
  const xt = (P, ge, c, x, y, z) => {
    const m = new THREE.Mesh(ge, mat(c));
    m.position.set(x, y, z);
    m.castShadow = true;
    m.userData.en = o;
    P.add(m);
    o.parts.push(m);
  };
  xt(
    o.aL,
    GG.glv || (GG.glv = sc(new THREE.SphereGeometry(0.088, HQ ? 12 : 8, HQ ? 8 : 6), 1, 1.1, 1)),
    0x15171a,
    0,
    -0.72,
    0,
  );
  xt(o.aR, GG.glv, 0x15171a, 0, -0.72, 0);
  xt(o.lL, GG.boot || (GG.boot = B(0.17, 0.15, 0.32)), 0x14110f, 0, -0.73, 0.05);
  xt(o.lR, GG.boot, 0x14110f, 0, -0.73, 0.05);
  xt(o.lL, GG.kp || (GG.kp = B(0.2, 0.15, 0.12)), 0x1d2024, 0, -0.4, 0.11);
  xt(o.lR, GG.kp, 0x1d2024, 0, -0.4, 0.11);
  // 23،24 كتف · 25،26 ورك — بيداروا الفجوة بين الجذع والأطراف وبيتحركوا معاها
  {
    const sh = GG.sho || (GG.sho = sc(new THREE.SphereGeometry(0.125, HQ ? 14 : 10, HQ ? 10 : 8), 1, 1, 1)),
      hp_ = GG.hip || (GG.hip = new THREE.SphereGeometry(0.14, HQ ? 14 : 10, HQ ? 10 : 8));
    xt(o.aL, sh, uc, 0, 0, 0);
    xt(o.aR, sh, uc, 0, 0, 0);
    xt(o.lL, hp_, 0x30343a, 0, 0, 0);
    xt(o.lR, hp_, 0x30343a, 0, 0, 0);
    [23, 24, 25, 26].forEach((i) => {
      o.parts[i].material = cmat();
    });
  }
  // ===== تفاصيل إضافية للشخصيات (وش بملامح، خوذة، عتاد، حماية أكتاف وكوع، جزم) — للجودة المتوسطة والعالية فقط =====
  // كل القطع دي ديكور: raycast متعطل عشان ما تتقلش حساب التصويب، وبتتلون/تختفي مع باقي الأجزاء لما الجندي يتصاب أو يموت.
  if (HQ) {
    const ex = (P, ge, mt, x, y, z, rx, ry, rz) => {
      const m = new THREE.Mesh(ge, mt);
      m.position.set(x || 0, y || 0, z || 0);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      m.raycast = () => {};
      m.userData.en = o;
      P.add(m);
      o.parts.push(m);
    };
    const mgl = (k, f) => MGC[k] || mg(k, f());
    const PI = Math.PI,
      Y = 0x15171a;
    // الوش + النضارة اترفعت على الخوذة عشان العيون تبان
    ex(
      o.parts[6],
      GG.fcg || (GG.fcg = new THREE.SphereGeometry(0.1745, 24, 14, PI / 2 - 0.75, 1.5, 0.95, 1.55)),
      new THREE.MeshLambertMaterial({ map: faceTex(sk), transparent: true, alphaTest: 0.05 }),
    );
    {
      const gg = o.parts[11];
      gg.position.set(0, 1.975, 0.215);
      gg.rotation.x = -0.5;
    }
    // الخوذة: حلقة الحافة + حامل النضارة الليلية + سكة فوق + سكك جانبية + رباط الدقن
    ex(
      o.parts[7],
      mgl('hx', () => {
        const it = [
          [sc(new THREE.TorusGeometry(0.215, 0.012, 6, 28).rotateX(PI / 2), 1, 1, 1.12), 0x1b1d1a, 0, 0.004, 0],
          [B(0.075, 0.06, 0.05), Y, 0, 0.075, 0.23],
          [B(0.035, 0.03, 0.012), 0x0a0b0c, 0, 0.075, 0.258],
          [B(0.024, 0.014, 0.26), 0x111315, 0, 0.202, 0],
          [B(0.2, 0.02, 0.07), 0x15171a, 0, -0.195, 0.085],
        ];
        for (const s of [-1, 1]) {
          it.push(
            [B(0.012, 0.03, 0.14), 0x111315, s * 0.214, 0.04, 0],
            [B(0.012, 0.1, 0.022), 0x15171a, s * 0.168, -0.05, 0.04],
            [B(0.012, 0.1, 0.022), 0x15171a, s * 0.13, -0.14, 0.05, 0, 0, -s * 0.5],
          );
        }
        return it;
      }),
      vp_(),
    );
    // الصدرية: ياقة + راديو بهوائي + شعار
    ex(
      o.parts[9],
      mgl('vx', () => [
        [CY(0.095, 0.115, 0.08, 16), 0x2a2e28, 0, 0.255, -0.01],
        [B(0.075, 0.13, 0.05), 0x1a1d1c, -0.26, 0.08, 0.235],
        [CY(0.008, 0.008, 0.12, 6), 0x0c0c0c, -0.26, 0.2, 0.235],
        [B(0.13, 0.07, 0.012), 0x4f5a3c, 0.14, 0.11, 0.277],
        [B(0.13, 0.014, 0.014), 0xcaa24a, 0.14, 0.085, 0.278],
      ]),
      vm_(),
    );
    // الحزام والشنطة: إبزيم + جيوب خزن + مطرة + هوائي راديو
    ex(
      g,
      mgl('gx', () => [
        [B(0.07, 0.055, 0.014), 0x8a8f94, 0, 0.84, 0.2],
        [B(0.085, 0.11, 0.05), 0x2b3029, -0.11, 0.8, 0.21],
        [B(0.085, 0.11, 0.05), 0x2b3029, 0.11, 0.8, 0.21],
        [B(0.06, 0.02, 0.035), 0x111111, -0.11, 0.865, 0.21],
        [B(0.06, 0.02, 0.035), 0x111111, 0.11, 0.865, 0.21],
        [CY(0.055, 0.055, 0.17, 10), 0x3a4030, 0.28, 0.82, -0.14],
        [CY(0.03, 0.03, 0.03, 8), 0x111111, 0.28, 0.925, -0.14],
        [CY(0.007, 0.004, 0.55, 6), 0x0c0c0c, 0.14, 1.82, -0.34, 0, 0, -0.1],
      ]),
      vm_(),
    );
    // الدراعين: كتافية + واقي كوع + كفة
    for (const s of [-1, 1])
      ex(
        s < 0 ? o.aL : o.aR,
        mgl(s < 0 ? 'axL' : 'axR', () => [
          [
            sc(new THREE.SphereGeometry(0.135, 12, 8, 0, PI * 2, 0, PI / 2).rotateZ((-s * PI) / 2), 0.55, 1.05, 1.15),
            0x1d2024,
            s * 0.07,
            0.03,
            0,
          ],
          [CY(0.1, 0.1, 0.07, 12), 0x1a1c1a, 0, -0.36, 0],
          [CY(0.082, 0.09, 0.06, 10), Y, 0, -0.64, 0],
        ]),
        vm_(),
      );
    // الرجلين: كفة الجزمة + نعل + مقدمة مدورة (+ جراب مسدس على الفخذ اليمين)
    for (const s of [-1, 1])
      ex(
        s < 0 ? o.lL : o.lR,
        mgl(s < 0 ? 'lxL' : 'lxR', () => {
          const it = [
            [CY(0.1, 0.11, 0.07, 10), 0x1d1a16, 0, -0.66, 0],
            [B(0.185, 0.035, 0.345), 0x0a0908, 0, -0.81, 0.055],
            [sc(new THREE.SphereGeometry(0.088, 10, 8), 1, 0.85, 1), 0x14110f, 0, -0.74, 0.2],
          ];
          if (s > 0)
            it.push(
              [B(0.055, 0.22, 0.1), 0x1b1c1a, 0.14, -0.26, 0.02],
              [B(0.03, 0.07, 0.05), 0x0d0e0f, 0.14, -0.12, -0.01, 0.3, 0, 0],
            );
          return it;
        }),
        vm_(),
      );
  }
  o.mw = 0;
  o.ph = Math.random() * 6;
  o.ib = Math.random() * 6;
  o.rk = 0;
  o.hf = 0;
  g.position.set(x, 0, z);
  S.add(g);
  E.push(o);
}
function anim(o, dt, mv) {
  // انتقال ناعم بين الوقوف والمشي، بدل تبديل الحركة فجأة عند بداية/نهاية المشي.
  o.mw += ((mv ? 1 : 0) - o.mw) * Math.min(1, dt * 10);
  o.ph += dt * (6.4 + o.mw * 2.8) * o.mw;
  o.ib += dt;
  o.rk = Math.max(0, o.rk - dt * 7);
  o.hf = Math.max(0, o.hf - dt * 6);
  const m = o.mw,
    id = 1 - m,
    s = Math.sin(o.ph),
    c = Math.cos(o.ph),
    sw = s * 0.72 * m,
    ib = o.ib,
    g = o.g,
    P = o.parts;
  const breath = Math.sin(ib * 1.65) * 0.018,
    idle = Math.sin(ib * 0.8),
    impact = Math.sin(ib * 2.4) * o.hf;
  // الرجلان: عكس الحركة مع التفاف بسيط للقدمين حتى لا تبدو الحركة آلية.
  o.lL.rotation.x = sw + idle * 0.025 * id;
  o.lR.rotation.x = -sw - idle * 0.025 * id;
  o.lL.rotation.z = (0.015 + 0.055 * Math.max(0, -s)) * m;
  o.lR.rotation.z = -(0.015 + 0.055 * Math.max(0, s)) * m;
  o.lL.rotation.y = -c * 0.035 * m;
  o.lR.rotation.y = -c * 0.035 * m;
  // الذراعان يتبعان الرجل المقابلة، مع ارتداد واضح عند الإصابة وإطلاق النار.
  o.aL.rotation.x = -1.15 + sw * 0.23 + o.rk * 0.22 + impact * 0.06 + idle * 0.012;
  o.aR.rotation.x = -1.15 - sw * 0.23 + o.rk * 0.22 + impact * 0.06 + idle * 0.012;
  o.aL.rotation.z = c * 0.035 * m + idle * 0.012 * id;
  o.aR.rotation.z = c * 0.035 * m + idle * 0.012 * id;
  P[0].rotation.y = -s * 0.11 * m + idle * 0.012;
  P[9].rotation.y = -s * 0.11 * m + idle * 0.012;
  P[0].rotation.x = breath + impact * 0.03;
  P[9].rotation.x = breath * 0.7 + impact * 0.04;
  const step = Math.abs(s),
    gb = step * 0.018 * m + Math.max(0, breath) * 0.35;
  P[8].position.y = 1.2 + gb;
  P[15].position.y = 1.24 + gb;
  P[8].position.z = 0.35 - o.rk * 0.07 + breath * 0.25;
  P[15].position.z = 0.78 - o.rk * 0.07 + breath * 0.25;
  // حركة الجذع: ميل للأمام أثناء المشي، وعودة تدريجية لوضع الوقوف.
  g.position.y = step * 0.075 * m + Math.max(0, breath) * 0.35;
  g.rotation.x = 0.08 * m - o.rk * 0.05 - o.hf * 0.22 + breath * 0.35;
  g.rotation.z = s * 0.04 * m + idle * 0.012 * id;
  g.scale.y = 1 + Math.sin(ib * 2.1) * 0.009 * id + impact * 0.015;
}
function deathAnim(o) {
  const f = Math.min(1, o.dt / 0.65),
    e = 1 - Math.pow(1 - f, 3),
    g = o.g;
  if (o.dsd == null) o.dsd = Math.random() < 0.5 ? -1 : 1;
  // سقوط متدرج مع ارتداد خفيف وشفافية متأخرة، بدل اختفاء الشخصية وهي ثابتة.
  g.rotation.x = -1.52 * e;
  g.rotation.z = 0.34 * o.dsd * e;
  g.position.y = Math.sin(f * Math.PI) * 0.16;
  if (o.parts[0]) {
    o.parts[0].rotation.y = 0;
    o.parts[0].rotation.x = 0.15 * e;
  }
  if (o.parts[9]) o.parts[9].rotation.y = 0;
  g.scale.y = 1 - 0.06 * Math.sin(f * Math.PI);
  if (o.lL) {
    o.lL.rotation.x = 0.5 * e;
    o.lR.rotation.x = -0.3 * e;
    o.aL.rotation.x = -1.15 + 1.55 * e;
    o.aR.rotation.x = -1.15 + 1.9 * e;
  }
  if (o.dt > 1.15) {
    const a = Math.max(0, 1 - (o.dt - 1.15) / 0.5);
    o.parts.forEach((p) => {
      p.material.transparent = true;
      p.material.opacity = a;
    });
  }
}
function banner(t) {
  const b = $('bn');
  b.textContent = t;
  b.style.opacity = 1;
  setTimeout(() => (b.style.opacity = 0), 1800);
}
function nextWave() {
  wave++;
  spawnQ = 4 + wave * 2;
  banT = 0;
  banner('الموجة ' + wave);
  if (wave > 1) {
    hp = Math.min(100, hp + 20);
    ammo = W.map((x) => x.mag);
    res = W.map((x) => x.mag * 5);
  }
}
function start() {
  if (typeof Shop != 'undefined') Shop.sanitize(selectedWeapons);
  if (selectedWeapons.length < 2) return;
  typeof applyAtt == 'function' && applyAtt();
  LD.length = 0;
  selectedWeapons.forEach((k) => LD.push(WK.indexOf(k)));
  // المسدس الجانبي (ثالث سلاح): اللي اتختار من القائمة (مسدس أو ريفولفر). حامل العلم بيستخدم المسدس العادي (setW(2)) بغض النظر عنه
  {
    let sd = typeof selectedSidearm == 'string' ? WK.indexOf(selectedSidearm) : 2;
    if (sd < 0) sd = 2;
    if (LD.indexOf(sd) < 0) LD.push(sd);
  }
  CT = selectedMode == 'ctf' ? 1 : 0;
  TD = selectedMode != 'waves';
  ctfClear();
  vm = 0;
  loadMap(selectedMap);
  try {
    const d = document.documentElement;
    d.requestFullscreen && d.requestFullscreen().catch(() => {});
    screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {});
  } catch (e) {}
  for (const e of E.concat(DD)) {
    S.remove(e.g);
    freeMats(e.g);
  }
  E = [];
  DD.length = 0;
  for (const a of AL) {
    S.remove(a.g);
    freeMats(a.g);
  }
  AL.length = 0;
  at.length = 0;
  mv = null;
  lk = null;
  jx = jy = 0;
  jmpY = jmpV = gy = 0;
  setCrh(0);
  pXp = 0;
  window.MED && MED.start();
  GRN.clear();
  KN.reset();
  $('js').style.display = 'none';
  hp = 100;
  wave = 0;
  kills = 0;
  w = 0;
  ammo = W.map((x) => x.mag);
  res = W.map((x) => x.mag * 5);
  cd = 0;
  rl = 0;
  zoom = 0;
  yaw = 0;
  pitch = 0;
  kick = 0;
  fireHeld = 0;
  fireEdge = 0;
  pos = { x: MP.s[0], z: MP.s[1] };
  st = 'play';
  $('main-menu').classList.add('hidden');
  $('over').classList.add('hide');
  buildWs();
  setW(LD[0]);
  ['tb', 'tw', 'mm', 'bt'].forEach((i) => {
    const e = $(i);
    if (e) e.style.display = TD ? (i == 'tb' || i == 'bt' ? 'flex' : 'block') : 'none';
  });
  $('top').style.display = TD ? 'none' : '';
  $('over').querySelector('h1').textContent = 'انتهت المعركة';
  if (TD) tdmStart();
  else nextWave();
}
function setW(i) {
  window.SFX && SFX.swap();
  if (vm) return;
  if (CT && CF[1].c === 'me' && i != 2) return;
  w = i;
  zoom = 0;
  rl = 0;
  swT = 0.28;
  GM.forEach((g, k) => (g.visible = k == i));
  fl.position.z = W[i].fz;
  document.querySelectorAll('.wb').forEach((b) => b.classList.toggle('on', +b.dataset.i == i));
  $('bz').style.display = ZF[i] ? 'flex' : 'none';
  $('sc').style.display = 'none';
  gun.visible = true;
}
function reload() {
  if (vm || rl > 0 || ammo[w] == W[w].mag || res[w] <= 0) return;
  rl = W[w].rl;
  window.SFX && SFX.reload(rl);
  zoom = 0;
  $('sc').style.display = 'none';
  gun.visible = true;
}
const rc = new THREE.Raycaster();
const PT = [];
// موارد مشتركة للمؤثرات: بدل Geometry/Material جديدة لكل شرارة ودخانة (كانت بتتسرب في الـGPU لأن مفيش dispose)
const spG = new THREE.BoxGeometry(0.06, 0.06, 0.06),
  trG = new THREE.BoxGeometry(0.03, 0.03, 1),
  fbG = new THREE.SphereGeometry(1, 12, 10),
  spC = {},
  trC = {},
  FXP = { sm: [], fb: [] };
function spMat(c) {
  return spC[c] || (spC[c] = new THREE.MeshBasicMaterial({ color: c }));
}
function trMat(c) {
  return trC[c] || (trC[c] = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8 }));
}
function fxMat(k, c, o) {
  const m =
    FXP[k].pop() ||
    new THREE.MeshBasicMaterial(k == 'sm' ? { transparent: true, depthWrite: false } : { transparent: true });
  m.color.setHex(c);
  m.opacity = o;
  m.userData.k = k;
  return m;
}
// تحرير الذاكرة: البوتات ماديرياتها خاصة بيها (الجيومتري مشتركة فمنلمسهاش) · العربيات جيومتريها خاصة وماديرياتها مشتركة
function freeMats(g) {
  g.traverse((o) => {
    if (o.material) [].concat(o.material).forEach((m) => m.dispose());
  });
}
function freeTruck(g) {
  g.traverse((o) => {
    if (o.isMesh && o.geometry) o.geometry.dispose();
    if (o.isSprite && o.material) o.material.dispose();
  });
}
function spark(p, c, n, s) {
  if (PT.length > 160) return;
  for (let i = 0; i < (n || 4); i++) {
    const m = new THREE.Mesh(spG, spMat(c || 0xffd27a));
    m.position.copy(p);
    m.v = new THREE.Vector3(
      (Math.random() - 0.5) * (s || 3),
      Math.random() * (s || 3),
      (Math.random() - 0.5) * (s || 3),
    );
    m.l = 0.4;
    S.add(m);
    PT.push(m);
  }
}
const DD = [];
function tracer(a, b, c) {
  const l = a.distanceTo(b);
  const m = new THREE.Mesh(trG, trMat(c || 0xffe08a));
  m.position.copy(a).lerp(b, 0.5);
  m.scale.z = l;
  m.lookAt(b);
  m.l = 0.07;
  S.add(m);
  PT.push(m);
}
function dmgE(o, d, by, hs, wp) {
  if (o.veh) return;
  if (o.rp != null) {
    !by && window.HF && HF.hit(o, d, hs, 0);
    !by && window.MED && MED.rhit(o, hs);
    NT.hit(o, d, hs, wp, by);
    return;
  }
  if (o.bid != null && NT.on) {
    // بوت الأونلاين (عند المضيف): الضرر والقتل والنتيجة في net.js
    !by && window.HF && HF.hit(o, d, hs, o.hp - d <= 0);
    NT.botDmg(o, d, by ? by.bid : NT.id, hs, wp || (by && by.wp));
    return;
  }
  o.hp -= d;
  !by && window.HF && HF.hit(o, d, hs, o.hp <= 0);
  o.fl = 0.1;
  o.hf = 1;
  o.parts.forEach((p) => p.material.emissive.setHex(0x992211));
  if (o.hp <= 0 && E.includes(o)) {
    E.splice(E.indexOf(o), 1);
    kills++;
    stat(o.nm, 1).d++;
    if (by) {
      stat(by.nm, 0).k++;
      kill(by.nm, by.wp || 'رشاش', o.nm, 0);
    } else {
      pk++;
      window.MED && MED.kill(wp || W[w].s, !!hs, Math.hypot(pos.x - o.g.position.x, pos.z - o.g.position.z), o.nm);
      window.SFX && SFX.kill();
      kill('أنت', wp || W[w].s, o.nm, 0);
      const kn = wp == 'سكين',
        pt = kn ? 30 : hs ? 15 : 10;
      pXp += pt;
      xp((kn ? '+30 سكين' : hs ? '+15 رأس' : '+10') + gold('kill'));
      res[w] = Math.min(res[w] + Math.ceil(W[w].mag / 2), W[w].mag * 8);
    }
    if (CT) ctfLose(o);
    o.dt = 0;
    DD.push(o);
    spark(o.g.position.clone().setY(1.3), 0xb02020, 10, 4);
  }
}
function boom(p, X) {
  window.SFX && SFX.boom(p.x, p.z);
  spark(p, 0xff8a2a, 24, 9);
  const f = new THREE.Mesh(fbG, fxMat('fb', 0xffb347, 0.7));
  f.position.copy(p);
  f.l = 0.35;
  f.big = 1;
  S.add(f);
  PT.push(f);
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(smG, fxMat('sm', 0x4a4640, 0.45));
    s.position.set(p.x + (Math.random() - 0.5) * 2.2, p.y + Math.random() * 0.8, p.z + (Math.random() - 0.5) * 2.2);
    s.v = new THREE.Vector3((Math.random() - 0.5) * 0.8, 1.2 + Math.random() * 1.4, (Math.random() - 0.5) * 0.8);
    s.sm = 1;
    s.l = s.L = 1.1 + Math.random() * 0.7;
    s.s0 = 0.8 + Math.random() * 0.7;
    s.scale.setScalar(s.s0);
    S.add(s);
    PT.push(s);
  }
  if (!X.nl)
    for (const e of E.slice()) {
      const d = e.g.position.distanceTo(p);
      if (d < X.splash) {
        dmgE(e, X.dmg * (1 - d / X.splash) * 1.5 + 1, 0, 0, X.nm);
        hitT = 0.15;
        $('hm').style.opacity = 1;
      }
    }
  if (X.nl) return;
  const dp = Math.hypot(pos.x - p.x, pos.z - p.z);
  if (dp < 4 && !X.np) hurt(20 * (1 - dp / 4));
  vehHit(p, X);
}
function gravWell(p, X) {
  const R = X.splash + 3;
  let n = 0;
  const iv = setInterval(() => {
    if (st == 'pause') return;
    if (st != 'play' || ++n > 50) {
      clearInterval(iv);
      if (st == 'play') boom(p, { splash: X.splash, dmg: X.dmg, nm: 'جاذبية', np: 1 });
      return;
    }
    for (const e of E) {
      if (e.veh || e.rp != null) continue;
      const dx = p.x - e.g.position.x,
        dz = p.z - e.g.position.z,
        d = Math.hypot(dx, dz);
      if (d > R || d < 1) continue;
      const s = Math.min(d - 0.5, 0.3 * (1 + (1 - d / R)));
      e.g.position.x += (dx / d) * s;
      e.g.position.z += (dz / d) * s;
    }
    if (n % 2 == 0) spark(p, 0xb06bff, 6, 6);
  }, 50);
}
function bolt(a, b, c) {
  const n = 5,
    d = new THREE.Vector3().subVectors(b, a);
  let p = a.clone();
  for (let i = 1; i <= n; i++) {
    const q =
      i == n
        ? b.clone()
        : a
            .clone()
            .addScaledVector(d, i / n)
            .add(
              new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5),
            );
    tracer(p, q, c || 0x8fdcff);
    p = q;
  }
}
function chainZap(o, X, dm) {
  const done = [o];
  let cur = o,
    d = dm;
  for (let k = 0; k < X.chain; k++) {
    const a = cur.g.position.clone().setY(1.2);
    let b = null,
      bd = X.rng || 9;
    for (const e of E) {
      if (e.veh || done.includes(e)) continue;
      const t = e.g.position.clone().setY(1.2),
        v = t.clone().sub(a),
        L = v.length();
      if (L >= bd) continue;
      rc.set(a, v.normalize());
      const h = rc.intersectObjects(OM)[0];
      if (h && h.distance < L) continue;
      b = e;
      bd = L;
    }
    if (!b) break;
    d *= 0.75;
    const t = b.g.position.clone().setY(1.2);
    bolt(a, t);
    spark(t, 0x8fdcff, 6, 3);
    done.push(b);
    dmgE(b, d, 0, 0, 'تسلا');
    cur = b;
  }
}
function shoot() {
  if (ammo[w] <= 0) {
    reload();
    return;
  }
  const X = W[w];
  ammo[w]--;
  window.MED && MED.shot();
  cd = X.rate;
  window.SFX && SFX.shot(w);
  WD[w] && WD[w].shot && WD[w].shot();
  if ((w < 5 || w > 7) && w != 8 && w != 1) casing(); // القناصة: الظرف بيطلع مع شدّ الترباس (weapons/sniper.js)
  kick = (w == 1 || w == 3 || w == 5 ? 0.4 : w == 8 ? 0.38 : w == 6 ? 0.25 : 0.12) * (X.kk || 1);
  flT = 0.05;
  fl.visible = true;
  mzS.visible = true;
  mzS.position.copy(fl.position);
  mzS.scale.setScalar((0.35 + Math.random() * 0.35) * (X.fl || 1));
  fl.scale.setScalar((0.8 + Math.random() * 1.2) * (X.fl || 1));
  fLight.intensity = 2.5 * (X.fl || 1);
  const tg = OM.concat(...E.map(tgP)),
    sp0 = w == 1 || zoom ? 0 : X.spr || 0.01;
  let hit = false,
    hd = 0;
  for (let p = 0; p < (X.pel || 1); p++) {
    const h = trace(tg, w, (Math.random() - 0.5) * 2 * sp0, (Math.random() - 0.5) * 2 * sp0);
    if (h) {
      const o0 = h.object.userData.en;
      if (!X.splash) spark(h.point, o0 ? 0xb02418 : 0xcfc8b8, o0 ? 5 : 6, o0 ? 3 : 2.2);
      if (!o0 && !X.splash) decal(h);
      if (X.chain) bolt(gun.localToWorld(new THREE.Vector3(0, 0, X.fz)), h.point);
      else tracer(gun.localToWorld(new THREE.Vector3(0, 0, X.fz)), h.point, X.grav ? 0xb06bff : 0);
      const o = h.object.userData.en;
      if (X.splash) {
        const pp = h.point.clone(),
          dl = (C.position.distanceTo(pp) / BAL[w].v) * 1000;
        setTimeout(() => {
          if (st == 'play') X.grav ? gravWell(pp, X) : boom(pp, X);
        }, dl);
      } else if (o) {
        const dm = X.dmg * (h.object.userData.head ? X.hs || 2.5 : 1);
        dmgE(o, dm, 0, h.object.userData.head);
        hit = true;
        if (X.chain) chainZap(o, X, X.dmg);
        if (h.object.userData.head) hd = 1;
      }
    }
  }
  if (hit) {
    hitT = 0.15;
    $('hm').style.opacity = 1;
    window.SFX && SFX.hit(hd);
    window.MED && MED.hit();
  }
  if (ammo[w] <= 0) reload();
}
function hurt(d, s, hs) {
  if (vm) {
    const hd = vm.mode == 'gun' && (hs || (hs === undefined && !NT.on && s && Math.random() < 0.2));
    if (!hd) {
      if (s) vehDmg(vm.v, 1 / VBUL);
      return;
    }
  }
  if (iv > 0) return;
  if (s) lastBy = s;
  hp -= d;
  hT = 0;
  window.SFX && SFX.hurt();
  dArc(s);
  $('dm').style.opacity = 0.45;
  setTimeout(() => ($('dm').style.opacity = 0), 200);
  try {
    navigator.vibrate && navigator.vibrate(40);
  } catch (e) {}
}
// input
let mv = null,
  lk = null,
  jx = 0,
  jy = 0;
const keys = {};
const dpEl = $('dp'),
  dpS = { u: 0, d: 0, l: 0, r: 0 };
let dpShown = false;
dpEl.querySelectorAll('.dpb').forEach((b) => {
  const k = b.dataset.k,
    set = (v) => {
      dpS[k] = v;
      b.classList.toggle('on', !!v);
    };
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      b.setPointerCapture(e.pointerId);
    } catch (_) {}
    set(1);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => b.addEventListener(n, () => set(0)));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
});
const onBtn = (t) => t.closest && t.closest('.b,.nt,#dp');
document.addEventListener(
  'touchstart',
  (e) => {
    if (st != 'play') return;
    for (const t of e.changedTouches) {
      if (onBtn(t.target)) continue;
      const drvM = !!vm;
      if (!drvM && (CFG.lh ? t.clientX >= innerWidth / 2 : t.clientX < innerWidth / 2) && !mv) {
        if (CFG.fj) {
          const r = $('js').getBoundingClientRect(),
            cx = r.left + r.width / 2,
            cy = r.top + r.height / 2;
          mv = { id: t.identifier, ox: cx, oy: cy };
          let dx = t.clientX - cx,
            dy = t.clientY - cy;
          const m = Math.hypot(dx, dy),
            R = 55;
          if (m > R) {
            dx *= R / m;
            dy *= R / m;
          }
          jx = dx / R;
          jy = dy / R;
          $('jk').style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        } else {
          mv = { id: t.identifier, ox: t.clientX, oy: t.clientY };
          const j = $('js');
          j.style.display = 'block';
          j.style.left = t.clientX + 'px';
          j.style.top = t.clientY + 'px';
        }
      } else if (!lk) lk = { id: t.identifier, x: t.clientX, y: t.clientY };
    }
  },
  { passive: true },
);
document.addEventListener(
  'touchmove',
  (e) => {
    if (st != 'play') return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (mv && t.identifier == mv.id) {
        let dx = t.clientX - mv.ox,
          dy = t.clientY - mv.oy;
        const m = Math.hypot(dx, dy),
          r = 55;
        if (m > r) {
          dx *= r / m;
          dy *= r / m;
        }
        jx = dx / r;
        jy = dy / r;
        $('jk').style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      }
      if (lk && t.identifier == lk.id) {
        const s = (zoom ? (SS[w] || 0.0011) * CFG.zs : 0.005) * CFG.sens * (window.AIM ? AIM.f : 1);
        yaw -= (t.clientX - lk.x) * s;
        if (vm && vm.mode == 'drive') drvT = 2;
        pitch = Math.max(-1.3, Math.min(1.3, pitch - (t.clientY - lk.y) * s));
        lk.x = t.clientX;
        lk.y = t.clientY;
      }
    }
  },
  { passive: false },
);
const te = (e) => {
  for (const t of e.changedTouches) {
    if (mv && t.identifier == mv.id) {
      mv = null;
      jx = jy = 0;
      $('js').style.display = 'none';
      $('jk').style.transform = '';
    }
    if (lk && t.identifier == lk.id) lk = null;
  }
};
document.addEventListener('touchend', te);
document.addEventListener('touchcancel', te);
function btn(id, dn, up) {
  const b = $(id);
  if (!b) return;
  b.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      dn();
    },
    { passive: false },
  );
  b.addEventListener(
    'touchend',
    (e) => {
      e.preventDefault();
      up && up();
    },
    { passive: false },
  );
  b.addEventListener('touchcancel', () => up && up());
  b.addEventListener('mousedown', dn);
  b.addEventListener('mouseup', () => up && up());
}
btn(
  'bf',
  () => {
    fireHeld = 1;
    fireEdge = 1;
  },
  () => (fireHeld = 0),
);
const LD = [];
function buildWs() {
  $('ws').innerHTML = '';
  LD.forEach((i) => {
    const b = document.createElement('div');
    b.className = 'b wb';
    b.dataset.i = i;
    b.textContent = W[i].s;
    $('ws').appendChild(b);
    b.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (st == 'play') setW(i);
      },
      { passive: false },
    );
    b.addEventListener('mousedown', () => {
      if (st == 'play') setW(i);
    });
  });
}
const WK = ['rifle', 'sniper', 'pistol', 'shotgun', 'lmg', 'rpg', 'tesla', 'grav', 'revolver'];
btn('br', () => {
  if (st == 'play') reload();
});
btn('bz', () => {
  if (!vm && ZF[w] && rl <= 0) {
    zoom = 1 - zoom;
    $('sc').className = 's' + w + (ZR[w] ? ' rd' : '');
    $('sc').style.display = zoom ? 'block' : 'none';
    gun.visible = !zoom;
  }
});
let jmpY = 0,
  jmpV = 0,
  gy = 0,
  crh = 0,
  pXp = 0,
  crhV = 0,
  swT = 0;
function setCrh(v) {
  crh = v ? 1 : 0;
  const b = $('bc');
  if (b) b.classList.toggle('on', !!crh);
}
function doJump() {
  if (st == 'play' && !dead && !vm && jmpY <= 0.1 && jmpV <= 0) {
    setCrh(0);
    jmpV = 6.532;
  }
}
function doCrouch() {
  if (st == 'play' && !dead && !vm) setCrh(!crh);
}
btn('bj', doJump);
btn('bc', doCrouch);
btn('bk', KN.stab);
btn('bv', vehAct);
addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = 1;
  if (e.key == 'v') doJump();
  if (e.key == 'c') doCrouch();
  if (e.key == 'f') KN.stab();
  if (e.key == ' ') {
    fireHeld = 1;
    fireEdge = 1;
  }
  if (e.key == 'r') reload();
  if (e.key == 'e') vehAct();
});
addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = 0;
  if (e.key == ' ') fireHeld = 0;
});
$('start-game-btn').onclick = start;
$('again').onclick = () => {
  $('over').classList.add('hide');
  $('main-menu').classList.remove('hidden');
};
// loop
let last = 0;
function update(dt) {
  GRN.update(dt);
  document.body.classList.toggle('fj', !!(CFG.fj && st == 'play' && !vm));
  for (const c of CLD) {
    c.position.x += c.userData.v * dt;
    if (c.position.x > 260) c.position.x -= 520;
  }
  const dpOn = !!(vm && vm.mode == 'drive');
  if (dpOn !== dpShown) {
    dpShown = dpOn;
    dpEl.style.display = dpOn ? 'grid' : 'none';
    document.body.classList.toggle('drv', dpOn);
    if (!dpOn) dpS.u = dpS.d = dpS.l = dpS.r = 0;
    dpEl.querySelectorAll('.dpb').forEach((e) => e.classList.remove('on'));
  }
  let ix = jx + (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + dpS.r - dpS.l,
    iy = jy + (keys.s ? 1 : 0) - (keys.w ? 1 : 0) + dpS.d - dpS.u;
  const m = Math.hypot(ix, iy);
  if (m > 1) {
    ix /= m;
    iy /= m;
  }
  const sp = dead ? 0 : 5.5 * (W[w].spd || 1) * (zoom ? 0.5 : 1) * (crh ? 0.55 : 1);
  if (vm) vehMove(dt, ix, iy);
  else {
    const ox = pos.x,
      oz = pos.z,
      fy0 = gy + jmpY;
    pos.x += (-Math.sin(yaw) * -iy + Math.cos(yaw) * ix) * sp * dt;
    pos.z += (-Math.cos(yaw) * -iy - Math.sin(yaw) * ix) * sp * dt;
    if (MP.belt && gy > 0.1) MP.belt(pos, dt);
    push(pos, 0.5, 1);
    const gh = MP.gh;
    if (gh) {
      const lim = fy0 + 0.12 + Math.hypot(pos.x - ox, pos.z - oz) * 1.1;
      if (gh(pos.x, pos.z) > lim) {
        if (gh(pos.x, oz) <= lim) pos.z = oz;
        else if (gh(ox, pos.z) <= lim) pos.x = ox;
        else {
          pos.x = ox;
          pos.z = oz;
        }
      }
    }
  }
  {
    let fy = gy + jmpY,
      S = MP.gh && !vm ? MP.gh(pos.x, pos.z) : 0;
    if (!vm) {
      const l = SGC && SGC.get(Math.floor(pos.x / GS) * 4096 + Math.floor(pos.z / GS));
      if (l)
        for (let i = 0; i < l.length; i++) {
          const b = l[i];
          if (
            b.h !== undefined &&
            !b.t &&
            b.h > S &&
            b.h <= fy + 0.2 &&
            Math.abs(pos.x - b.x) < b.hx - 0.2 &&
            Math.abs(pos.z - b.z) < b.hz - 0.2
          )
            S = b.h;
        }
      for (let i = NS; i < OB.length; i++) {
        const b = OB[i];
        if (
          b.h !== undefined &&
          !b.t &&
          b.h > S &&
          b.h <= fy + 0.2 &&
          Math.abs(pos.x - b.x) < b.hx - 0.2 &&
          Math.abs(pos.z - b.z) < b.hz - 0.2
        )
          S = b.h;
      }
    }
    if (fy > S + 0.001 || jmpV > 0) {
      jmpV -= 16 * dt;
      fy += jmpV * dt;
      if (fy <= S) {
        fy = S;
        jmpV = 0;
      }
    } else fy = S;
    gy = S;
    jmpY = fy - S;
  }
  crhV += ((crh ? 1 : 0) - crhV) * Math.min(1, dt * 10);
  const bob = jmpY > 0 ? 0 : Math.sin(performance.now() * 0.011) * 0.022 * Math.min(m, 1) * (1 - crhV * 0.5);
  if (vm) vehCam();
  else C.position.set(pos.x, dead ? 0.5 : 1.6 - 0.55 * crhV + gy + jmpY + bob, pos.z);
  kcOn = false;
  if (dead && lastBy && lastBy.g) {
    kcT = Math.min(1, kcT + dt * 2.5);
    const kv = lastBy.veh,
      gp = kv ? kv : lastBy.g.position,
      ex = gp.x,
      ez = gp.z,
      ey = kv ? 2.9 : 1.7,
      dx = pos.x - ex,
      dz = pos.z - ez,
      hd = Math.hypot(dx, dz);
    if (hd > 0.5) {
      const ty = Math.atan2(-dx, -dz),
        tp = Math.atan2(1.1 - ey, hd);
      let da = ty - yaw;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      const e = kcT * kcT * (3 - 2 * kcT);
      kcYaw = yaw + da * e;
      kcP = pitch + (tp - pitch) * e;
      kcOn = true;
      C.position.set(
        pos.x + (ex - Math.sin(ty) * 0.4 - pos.x) * e,
        0.5 + (ey - 0.5) * e,
        pos.z + (ez - Math.cos(ty) * 0.4 - pos.z) * e,
      );
    }
  } else kcT = 0;
  sky.position.copy(C.position);
  C.rotation.y = (kcOn ? kcYaw : yaw) + (Math.random() - 0.5) * shk * 0.05;
  shk *= Math.pow(0.02, dt);
  flare.position.copy(C.position).addScaledVector(sunDir, 220);
  sun.position.set(pos.x + 30, 50, pos.z + 20);
  sun.target.position.set(pos.x, 0, pos.z);
  gun.position.x = 0.24 + Math.sin(performance.now() * 0.008) * 0.012 * Math.min(m, 1);
  gun.position.y = -0.24 + Math.abs(Math.sin(performance.now() * 0.008)) * 0.012 * Math.min(m, 1);
  if (swT > 0) swT -= dt;
  {
    const rd = rl > 0 ? Math.sin(Math.max(0, Math.min(1, 1 - rl / W[w].rl)) * Math.PI) : 0,
      sd = Math.max(0, swT) / 0.28;
    gun.position.y -= rd * 0.3 + sd * sd * 0.35;
    gun.rotation.x = rd * 0.5 + sd * 0.4;
    gun.rotation.z = -rd * 0.3;
  }
  for (let i = DD.length - 1; i >= 0; i--) {
    const o = DD[i];
    o.dt += dt;
    deathAnim(o);
    if (o.dt > 1.7) {
      S.remove(o.g);
      freeMats(o.g);
      DD.splice(i, 1);
    }
  }
  for (let i = PT.length - 1; i >= 0; i--) {
    const m = PT[i];
    m.l -= dt;
    if (m.big) {
      m.scale.setScalar(1 + (0.35 - m.l) * 14);
      m.material.opacity = Math.max(0, m.l * 2);
    } else if (m.sm) {
      m.position.addScaledVector(m.v, dt);
      m.scale.setScalar(m.s0 * (1 + (1 - m.l / m.L) * 2.2));
      m.material.opacity = 0.45 * Math.max(0, m.l / m.L);
    } else if (m.v) {
      m.v.y -= 9 * dt;
      m.position.addScaledVector(m.v, dt);
    }
    if (m.l <= 0) {
      S.remove(m);
      const fk = m.material.userData.k;
      if (fk) FXP[fk].push(m.material);
      PT.splice(i, 1);
    }
  }
  C.rotation.x =
    (kcOn ? kcP : pitch + (vm && vm.mode == 'drive' ? -0.2 : 0) + kick * 0.15) + (Math.random() - 0.5) * shk * 0.05;
  sky.rotation.y += dt * 0.004;
  {
    const a = dsA,
      cx = C.position.x,
      cz = C.position.z,
      t = performance.now() * 0.0004;
    for (let i = 0; i < DSN; i++) {
      const k = i * 3;
      a[k] += Math.sin(t + i) * 0.12 * dt;
      a[k + 1] += 0.04 * dt;
      a[k + 2] += Math.cos(t * 0.8 + i) * 0.12 * dt;
      if (a[k] - cx > 14) a[k] -= 28;
      else if (a[k] - cx < -14) a[k] += 28;
      if (a[k + 2] - cz > 14) a[k + 2] -= 28;
      else if (a[k + 2] - cz < -14) a[k + 2] += 28;
      if (a[k + 1] > 9) a[k + 1] = 0.3;
    }
    dsG.attributes.position.needsUpdate = true;
  }
  document.body.classList.toggle('zm', !!zoom);
  C.fov += ((zoom ? ZF[w] || 11 : 75) - C.fov) * Math.min(1, dt * 12);
  C.updateProjectionMatrix();
  marks();
  $('cx').style.visibility = zoom || (vm && vm.mode == 'drive') ? 'hidden' : 'visible';
  kick *= Math.pow(0.001, dt);
  // حركة السلاح: لو السلاح ليه anim في ملفه (weapons/*.js) بيتحكم في الوضع كله، وإلا الحركة العامة
  if (WD[w] && WD[w].anim)
    WD[w].anim(GM[w], {
      dt,
      now: performance.now(),
      gun,
      p: rl > 0 ? Math.max(0, Math.min(1, 1 - rl / W[w].rl)) : -1,
      ammo: ammo[w],
      mv: Math.min(m, 1),
      sw: Math.max(0, swT) / 0.28,
      yaw,
      pitch,
      rate: W[w].rate,
      casing,
    });
  else {
    gun.rotation.y = 0;
    gun.position.z = -0.55 + kick * 0.3;
  }
  KN.update(dt);
  if (flT > 0) {
    flT -= dt;
    if (flT <= 0) {
      fl.visible = false;
      mzS.visible = false;
      fLight.intensity = 0;
    }
  }
  if (hitT > 0) {
    hitT -= dt;
    if (hitT <= 0) $('hm').style.opacity = 0;
  }
  cd -= dt;
  hT += dt;
  if (!dead && hp > 0 && hp < 100 && hT >= 3) hp = Math.min(100, hp + 20 * dt);
  if (rl > 0) {
    rl -= dt;
    if (rl <= 0) {
      rl = 0;
      const n = Math.min(W[w].mag - ammo[w], res[w]);
      ammo[w] += n;
      res[w] -= n;
    }
  }
  if (vm) {
    if (vm.mode == 'gun' && !dead && cd <= 0 && fireHeld) mgShoot();
  } else if (!dead && rl <= 0 && cd <= 0 && ((W[w].auto && fireHeld) || fireEdge)) shoot();
  fireEdge = 0;
  if (spawnQ > 0) {
    banT -= dt;
    if (banT <= 0) {
      const a = Math.random() * 6.28,
        d = (35 + Math.random() * 25) * (MP.sp || MP.b / 85);
      mk(
        Math.max(-MP.b, Math.min(MP.b, pos.x + Math.cos(a) * d)),
        Math.max(-BZ(), Math.min(BZ(), pos.z + Math.sin(a) * d)),
      );
      spawnQ--;
      banT = Math.max(0.4, 1.2 - wave * 0.08);
    }
  }
  BOT.begin();
  for (const e of E) {
    if (e.veh || e.rp != null) continue;
    const T = TD ? nearT(e.g.position) : pos,
      dx = T.x - e.g.position.x,
      dz = T.z - e.g.position.z,
      d = Math.hypot(dx, dz);
    // الحركة والنار والتصرفات (غطا/التفاف/تراجع) في bots.js
    const mvg = BOT.step(e, dt, { team: 1, T, d, G: CT ? ctfGoal(e, 1, T, d) : null, waves: !TD });
    anim(e, dt, mvg);
    if (e.fl > 0) {
      e.fl -= dt;
      if (e.fl <= 0) e.parts.forEach((p) => p.material.emissive.setHex(0));
    }
  }
  window.SFX && SFX.tick(dt);
  window.AIM && AIM.tick(dt);
  window.MED && MED.tick(dt);
  ammoUpdate(dt);
  vehUpdate(dt);
  if (TD) tdmUpdate(dt);
  if (!TD && !spawnQ && !E.length && st == 'play') nextWave();
  if (hp <= 0 && !TD) {
    window.MED && MED.waves(wave);
    Prog.waves(wave, kills, pXp);
    st = 'over';
    zoom = 0;
    $('sc').style.display = 'none';
    $('res').textContent = 'وصلت إلى الموجة ' + wave + ' وأسقطت ' + kills + ' من الأعداء.';
    $('over').classList.remove('hide');
  }
  $('top').textContent = 'الموجة ' + wave + ' · الإصابات ' + kills;
  $('hpf').style.width = Math.max(0, hp) + '%';
  $('hpn').textContent = Math.max(0, Math.round(hp)) + '%';
  $('hp').classList.toggle('low', hp < 40);
  document.body.classList.toggle('lowhp', hp < 35 && hp > 0 && st == 'play');
  $('wn').textContent = vm ? (vm.mode == 'gun' ? 'رشاش العربية' : 'قيادة العربية') : rl > 0 ? 'جارٍ التعمير…' : W[w].n;
  $('amc').textContent = vm ? (vm.mode == 'gun' ? '∞' : '🚙') : ammo[w];
  $('ams').textContent = vm ? '' : '/' + res[w];
  $('gc').textContent = '💣 ' + gn;
  const gb = $('bg');
  if (gb) gb.dataset.n = gn;
}
// شبكة أمان: أي خطأ جوه اللعبة كان بيوقف حلقة الرسم نهائيًا (= اللعبة تقف)، دلوقتي الحلقة بتكمل وبيظهر الخطأ على الشاشة
let errN = 0,
  errBox = null;
function showErr(where, e) {
  errN++;
  try {
    console.error(where, e);
    if (!errBox) {
      errBox = document.createElement('div');
      errBox.style.cssText =
        'position:fixed;left:6px;right:6px;bottom:6px;z-index:99999;background:rgba(160,0,0,.92);color:#fff;font:11px/1.4 monospace;padding:6px 8px;border-radius:8px;max-height:30vh;overflow:auto;direction:ltr;text-align:left;pointer-events:none';
      document.body.appendChild(errBox);
    }
    const m = e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e);
    errBox.textContent = '[' + errN + '] ' + where + ': ' + (e && e.message ? e.message : '') + ' — ' + m;
  } catch (_) {}
}
addEventListener('error', (ev) => showErr('error', ev.error || ev.message));
addEventListener('unhandledrejection', (ev) => showErr('promise', ev.reason));
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.066, (t - last) / 1000 || 0);
  last = t;
  try {
    const v = st == 'play' ? 'flex' : 'none';
    if (pzS !== v) {
      pzS = v;
      $('pz').style.display = v;
    }
    if (st == 'play') update(dt);
    else if (st == 'over' && eT > 0) {
      eT -= dt;
      $('ecd').textContent = '00:' + String(Math.max(0, Math.ceil(eT))).padStart(2, '0');
      if (eT <= 0) {
        if (NT.on) NT.rematch();
        else {
          $('eor').classList.add('hide');
          start();
        }
      }
    }
  } catch (e) {
    showErr('update', e);
  }
  try {
    R.render(S, C);
  } catch (e) {
    showErr('render', e);
  }
}
C.position.set(0, 1.6, 0);
requestAnimationFrame(loop);

// ===== وضع مواجهة الفرق =====
let TD = true,
  CT = 0,
  cA = 0,
  cB = 0,
  wPrev = 0,
  iv = 0,
  rt = 0,
  gn = 2,
  sB = 0,
  dead = 0,
  dT = 0,
  pk = 0,
  pCaps = 0, // استيلاءات العلم بتاعتي في الجولة (للدوري)
  dP = 0,
  mt = 600,
  ST = {},
  eT = 0,
  daT;
const AL = [],
  at = [],
  CW = 3;
let WIN = 100;

const WPN = ['AK-47', 'M4A1', 'Vector SMG', 'MP5'],
  ALN = ['Falcon', 'Viper', 'Shadow', 'Hunter', 'Cobra'],
  ENN = ['Raven', 'Wolf', 'Phantom', 'Storm', 'Blaze', 'Nomad'];
const NM = [
  'Ghost',
  'Falcon',
  'Viper',
  'Shadow',
  'Hunter',
  'Cobra',
  'Raven',
  'Wolf',
  'Phantom',
  'Storm',
  'Blaze',
  'Nomad',
  'Eagle',
  'Tiger',
  'Dragon',
  'Scorpion',
];
let nmI = 0;
const DN = (n) => (n == 'أنت' ? PName.get() || n : n),
  ESC = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function kill(k, wp, v, t) {
  const f = $('kf'),
    d = document.createElement('div'),
    a = document.createElement('b'),
    s = document.createElement('i'),
    c = document.createElement('b');
  k = DN(k);
  v = DN(v);
  a.textContent = k;
  a.className = t ? 'r' : 'bl';
  s.textContent = ' ' + wp + ' ';
  c.textContent = v;
  c.className = t ? 'bl' : 'r';
  d.append(a, s, c);
  f.appendChild(d);
  setTimeout(() => d.remove(), 4500);
  while (f.children.length > 3) f.firstChild.remove();
}
function xp(t) {
  const e = $('xp');
  e.textContent = t;
  e.style.transition = 'none';
  e.style.opacity = 1;
  e.style.transform = 'translate(-50%,0)';
  void e.offsetWidth;
  e.style.transition = 'opacity .9s,transform .9s';
  e.style.opacity = 0;
  e.style.transform = 'translate(-50%,-28px)';
}
function feed(t) {
  const k = $('kf'),
    d = document.createElement('div');
  d.textContent = t;
  k.appendChild(d);
  setTimeout(() => d.remove(), 4000);
  while (k.children.length > 3) k.firstChild.remove();
}
function nearT(p) {
  let r = pos,
    bd = Math.hypot(pos.x - p.x, pos.z - p.z);
  for (const a of AL) {
    const q = Math.hypot(a.g.position.x - p.x, a.g.position.z - p.z);
    if (q < bd) {
      bd = q;
      r = { x: a.g.position.x, z: a.g.position.z, al: a };
    }
  }
  return r;
}
function mkAl(x, z) {
  mk(x, z, pickNm(ALN, AL));
  const o = E.pop();
  AL.push(o);
  o.hp = 8;
  o.cd = 1;
  o.parts.forEach((p, i) => {
    if (i == 0 || i == 2 || i == 3 || i == 4 || i == 5 || (i >= 23 && i <= 26)) {
      p.material.map = ALCAMO;
      p.material.color.setHex(0xffffff);
      p.material.needsUpdate = true;
    }
    if (i == 7) p.material.color.setHex(0x1f3b57);
    if (i == 14) p.material.color.setHex(0x3fa0ff);
  });
}
function dmgAl(a, d, s) {
  if (a.veh) return;
  if (a.rp != null) {
    // لاعب حقيقي (زميل) بيضربه بوت عدو: الضرر بيروح للاعب نفسه
    if (s && s.bid != null) NT.hit(a, d, 0, s.wp, s);
    return;
  }
  if (a.bid != null && NT.on) {
    NT.botDmg(a, d, s && s.bid != null ? s.bid : -1, 0, s && s.wp);
    return;
  }
  a.hp -= d;
  a.fl = 0.1;
  a.hf = 1;
  a.parts.forEach((p) => p.material.emissive.setHex(0x992211));
  if (a.hp <= 0 && AL.includes(a)) {
    AL.splice(AL.indexOf(a), 1);
    sB++;
    stat(a.nm, 0).d++;
    if (s) stat(s.nm, 1).k++;
    kill(s ? s.nm : 'العدو', (s && s.wp) || 'رشاش', a.nm, 1);
    if (CT) ctfLose(a);
    a.dt = 0;
    DD.push(a);
    at.push(3);
  }
}
// أماكن ظهور البوتات (التوليد والاختيار في bots.js: 5 نقاط لكل فريق في ناحيته وبعيدة عن العلم). لو bots.js مش موجود نرجع للظهور القديم جنب القاعدة
function botSpNew() {
  if (typeof BOT != 'undefined' && BOT.newSpawns) BOT.newSpawns();
}
function botSP(t, i) {
  const p = typeof BOT != 'undefined' && BOT.spawnAt && BOT.spawnAt(t, i);
  if (p) return p;
  if (!t) return [MP.a[0] + 3 + Math.random() * 10, MP.a[1] - 6 + Math.random() * 10];
  const a = i != null ? i * 1.05 : Math.random() * 6.28,
    r = MP.r + (i != null ? 0 : 2);
  return [
    Math.max(-MP.b, Math.min(MP.b, MP.e[0] + Math.cos(a) * r)),
    Math.max(-BZ(), Math.min(BZ(), MP.e[1] + Math.sin(a) * r)),
  ];
}
function tdmStart() {
  dead = 0;
  pk = 0;
  dP = 0;
  pCaps = 0;
  window.League && League.start();
  mt = 1200;
  eT = 0;
  ST = {};
  stat('أنت', 0);
  if (!NT.on) {
    ALN.forEach((n) => stat(n, 0));
    ENN.forEach((n) => stat(n, 1));
  }
  ['dth', 'eor', 'sbd'].forEach((i) => $(i).classList.add('hide'));
  sB = 0;
  kills = 0;
  iv = 0;
  rt = 0;
  gn = 2;
  spawnQ = 0;
  if (NT.on) {
    NT.init();
    NT.spawnMe();
  } else {
    pos.x = MP.a[0];
    pos.z = MP.a[1];
    yaw = MP.y;
    botSpNew();
    for (let i = 0; i < 5; i++) mkAl(...botSP(0, i));
    for (let i = 0; i < 6; i++) mk(...botSP(1, i), pickNm(ENN, E));
  }
  rt = 2.5;
  if (CT) ctfInit();
  feed(CT ? 'وضع العلم: أول فريق يحقق ' + CW + ' استيلاء' : 'بدأت المعركة: أول فريق يصل إلى ' + WIN);
}
function tdmUpdate(dt) {
  iv -= dt;
  rt -= dt;
  mt -= dt;
  if (!NT.on && E.length < 6 && rt <= 0) {
    mk(...botSP(1), pickNm(ENN, E));
    rt = 2;
  }
  for (let i = at.length - 1; i >= 0; i--) {
    at[i] -= dt;
    if (at[i] <= 0) {
      at.splice(i, 1);
      mkAl(...botSP(0));
    }
  }
  if (NT.on) NT.tick(dt);
  for (const a of AL) {
    if (a.veh || a.rp != null) continue;
    let b = null,
      bd = 1e9;
    for (const e of E) {
      const q = Math.hypot(e.g.position.x - a.g.position.x, e.g.position.z - a.g.position.z);
      if (q < bd) {
        bd = q;
        b = e;
      }
    }
    const bp = b ? b.g.position : null,
      mvg = BOT.step(a, dt, { team: 0, T: bp, E: b, d: b ? bd : 1e9, G: CT ? ctfGoal(a, 0, bp, bd) : null });
    anim(a, dt, mvg);
    if (a.fl > 0) {
      a.fl -= dt;
      if (a.fl <= 0) a.parts.forEach((p) => p.material.emissive.setHex(0));
    }
  }
  if (hp <= 0 && !dead) {
    dead = 1;
    window.MED && MED.die(lastBy && lastBy.nm);
    if (CT) ctfMeDied();
    dT = 5;
    iv = 999;
    if (NT.on) NT.died();
    else {
      dP++;
      sB++;
      stat('أنت', 0).d = dP;
      if (lastBy) stat(lastBy.nm, 1).k++;
      kill(lastBy ? lastBy.nm : 'العدو', (lastBy && lastBy.wp) || 'رشاش', 'أنت', 1);
    }
    zoom = 0;
    $('sc').style.display = 'none';
    gun.visible = false;
    $('dkn').textContent = lastBy ? lastBy.nm : 'العدو';
    $('dkw').textContent = (lastBy && lastBy.wp) || '';
    $('dth').classList.remove('hide');
  }
  if (dead) {
    dT -= dt;
    $('dcd').textContent = Math.max(0, Math.ceil(dT));
    $('drs').classList.toggle('on', dT <= 0);
    if (dT <= -4) respawn();
  }
  if (CT) {
    ctfUpdate(dt);
    ctfHud();
  } else {
    $('tsa').textContent = kills;
    $('tsb').textContent = sB;
    $('tba').style.width = Math.min(100, (kills / WIN) * 100) + '%';
    $('tbb').style.width = Math.min(100, (sB / WIN) * 100) + '%';
    $('tw').textContent = (kills > sB ? 'متقدم' : kills < sB ? 'متأخر' : 'تعادل') + ' · ' + fmt(mt);
  }
  drawMM();
  if (!NT.on && (CT ? cA >= CW || cB >= CW || mt <= 0 : kills >= WIN || sB >= WIN || mt <= 0)) endRound();
}
const mx = $('mm').getContext('2d');
function drawMM() {
  mx.clearRect(0, 0, 120, 120);
  mx.save();
  mx.translate(60, 60);
  mx.rotate(yaw);
  mx.scale(0.8, 0.8);
  mx.translate(-pos.x, -pos.z);
  if (MMC) {
    mx.globalAlpha = 0.4;
    mx.drawImage(MMC.c, -MMC.R, -MMC.R, MMC.R * 2, MMC.R * 2);
    mx.globalAlpha = 1;
  }
  mx.fillStyle = '#ffffff66';
  for (let i = NS; i < OB.length; i++) {
    const b = OB[i];
    mx.fillRect(b.x - b.hx, b.z - b.hz, b.hx * 2, b.hz * 2);
  }
  mx.fillStyle = '#4ade80';
  AMC.forEach((c) => {
    if (c.g.visible && c.cd <= 0) mx.fillRect(c.x - 2.5, c.z - 2.5, 5, 5);
  });
  mx.fillStyle = '#ff4a3a';
  for (const e of E) {
    mx.beginPath();
    mx.arc(e.g.position.x, e.g.position.z, 3.5, 0, 6.28);
    mx.fill();
  }
  mx.fillStyle = '#4aa8ff';
  for (const a of AL) {
    mx.beginPath();
    mx.arc(a.g.position.x, a.g.position.z, 3.5, 0, 6.28);
    mx.fill();
  }
  vehMM();
  mx.restore();
  if (CT) ctfMM();
  mx.fillStyle = '#fff';
  mx.beginPath();
  mx.moveTo(60, 50);
  mx.lineTo(55, 66);
  mx.lineTo(65, 66);
  mx.closePath();
  mx.fill();
}
// ===== القنبلة: كلها في weapons/grenade.js (إمساك الزرار = تصويب بخط المسار · إفلات = رمي) =====
const GRN = GRENADE.create(GX);
btn('bg', GRN.down, GRN.up);

// ===== واجهة وسير المباراة على طريقة الفيديو =====
const fmt = (v) => {
  v = Math.max(0, Math.ceil(v));
  return ((v / 60) | 0) + ':' + String(v % 60).padStart(2, '0');
};
function stat(nm, t) {
  return ST[nm] || (ST[nm] = { nm, t, k: 0, d: 0 });
}
function pickNm(l, a) {
  return l.find((n) => !a.some((o) => o.nm == n)) || l[0];
}
function tbl() {
  const P = stat('أنت', 0);
  P.k = pk;
  P.d = dP;
  const h = (t) =>
    '<div class="tm"><div class="tt ' +
    (t ? 'r' : 'bl') +
    '">' +
    (CT ? (t ? cB : cA) : t ? sB : kills) +
    '</div><table><tr><th>لاعب</th><th>XP</th><th>قتل</th><th>موت</th></tr>' +
    Object.values(ST)
      .filter((o) => o.t == t)
      .sort((a, b) => b.k - a.k)
      .map(
        (o) =>
          '<tr' +
          (o.nm == 'أنت' ? ' class="me"' : '') +
          '><td>' +
          ESC(DN(o.nm)) +
          '</td><td>' +
          (o.nm == 'أنت' ? pXp : o.k * 10) +
          '</td><td>' +
          o.k +
          '</td><td>' +
          o.d +
          '</td></tr>',
      )
      .join('') +
    '</table></div>';
  return h(0) + h(1);
}
function showSb(on) {
  if (on && (st != 'play' || !TD)) return;
  if (on) {
    $('sbt').textContent = 'الوقت المتبقي ' + fmt(mt);
    $('sbb').innerHTML = tbl();
  }
  $('sbd').classList.toggle('hide', !on);
}
function respawn() {
  dead = 0;
  hp = 100;
  jmpY = jmpV = gy = 0;
  setCrh(0);
  iv = 2.5;
  ammo = W.map((x) => x.mag);
  res = W.map((x) => x.mag * 5);
  gn = 2;
  rl = 0;
  if (NT.on) NT.spawnMe();
  else {
    pos.x = MP.a[0] + Math.random() * 8;
    pos.z = MP.a[1] - 4 + Math.random() * 8;
    yaw = MP.y;
  }
  pitch = 0;
  setW(w);
  $('dth').classList.add('hide');
  banner('عدت إلى المعركة');
}
function endRound() {
  window.MED && MED.round(CT ? cA : kills, CT ? cB : sB);
  Prog.match(CT ? cA : kills, CT ? cB : sB, pk, dP, pXp);
  st = 'over';
  zoom = 0;
  $('sc').style.display = 'none';
  MK.forEach((d) => (d.style.display = 'none'));
  if (CT) ctfEnd();
  $('sbd').classList.add('hide');
  const A = CT ? cA : kills,
    B = CT ? cB : sB,
    win = A > B ? 1 : A < B ? -1 : 0,
    e = $('eth');
  e.textContent = win > 0 ? 'فزت' : win < 0 ? 'أخسر' : 'تعادل';
  e.className = win > 0 ? 'w' : win < 0 ? 'l' : '';
  $('etb').innerHTML = tbl();
  leagueEnd(A, B);
  $('ecd').textContent = '00:10';
  eT = 10;
  $('eor').classList.remove('hide');
}
// ===== دوري الأونلاين: كؤوس آخر المباراة (league.js) =====
function leagueEnd(A, B) {
  const box = $('elg');
  if (!box) return;
  box.innerHTML = '';
  if (!(NT.on && window.LanNet && LanNet.online && window.League)) return;
  const all = Object.values(ST),
    top = all.every((o) => o.nm == 'أنت' || o.k <= pk);
  const r = League.award({ win: A > B, k: pk, d: dP, top, caps: pCaps, opp: all.some((o) => o.t == 1), sec: League.secs() });
  box.innerHTML = r.ok
    ? '<b>+' +
      r.total +
      ' 🏆</b> <small>' +
      (r.win ? 'فوز +' + r.win : 'مفيش فوز') +
      r.parts.map((p) => ' · ' + p[0] + ' +' + p[1]).join('') +
      ' · إجمالي ' +
      r.cups +
      ' · ' +
      r.tier +
      (r.promoted ? ' ⬆️ درجة جديدة!' : '') +
      '</small>'
    : '<small>' + r.why + '</small>';
}
function dArc(s) {
  if (!s || !s.g) return;
  const rel = Math.atan2(s.g.position.x - pos.x, s.g.position.z - pos.z) - Math.atan2(-Math.sin(yaw), -Math.cos(yaw)),
    a = $('da');
  a.style.transform = 'rotate(' + -rel + 'rad)';
  a.style.opacity = 1;
  clearTimeout(daT);
  daT = setTimeout(() => (a.style.opacity = 0), 700);
}
const MK = [];
for (let i = 0; i < 6; i++) {
  const d = document.createElement('div');
  d.className = 'mk';
  document.body.appendChild(d);
  MK.push(d);
}
const _v = new THREE.Vector3();
function marks() {
  C.updateMatrixWorld();
  AL.forEach((a, i) => {
    const d = MK[i];
    if (!d) return;
    _v.set(a.g.position.x, 2.5, a.g.position.z).project(C);
    const on = TD && !dead && !zoom && _v.z < 1 && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1;
    d.style.display = on ? 'block' : 'none';
    if (on) {
      d.style.left = (_v.x * 0.5 + 0.5) * innerWidth + 'px';
      d.style.top = (-_v.y * 0.5 + 0.5) * innerHeight + 'px';
    }
  });
  for (let i = AL.length; i < MK.length; i++) MK[i].style.display = 'none';
  ctfMarks();
  ammoMarks();
  vehMarks();
}
$('drs').onclick = () => {
  if (dead && dT <= 0) respawn();
};
$('eml').onclick = () => {
  eT = 0;
  $('eor').classList.add('hide');
  $('main-menu').classList.remove('hidden');
  NT.quit();
};
btn(
  'bt',
  () => showSb(1),
  () => showSb(0),
);
addEventListener('keydown', (e) => {
  if (e.key == 'Tab') {
    e.preventDefault();
    showSb(1);
  }
  if (e.key == 'Enter' && dead && dT <= 0) respawn();
});
addEventListener('keyup', (e) => {
  if (e.key == 'Tab') showSb(0);
});

// ===== وضع العلم (Capture the Flag) =====
// فريقك (أزرق) علمه في قاعدتك MP.a — العدو (أحمر) علمه في MP.e. أول فريق يحقق CW استيلاءات يفوز.
const CF = [0, 1].map((t) => {
  const col = t ? 0xd8372a : 0x2f7fd8,
    g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), mat(0x9aa0a6));
  pole.position.y = 1.7;
  g.add(pole);
  const cl = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.8, 0.05),
    new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.25 }),
  );
  cl.position.set(0.7, 3, 0);
  g.add(cl);
  const bm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 40, 6),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.32, fog: false, depthWrite: false }),
  );
  bm.position.y = 20;
  g.add(bm);
  const b = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 0.08, 24),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  S.add(b);
  S.add(g);
  g.visible = b.visible = false;
  return { t, g, b, cl, c: null, atHome: true, home: { x: 0, z: 0 }, pos: { x: 0, z: 0 }, rt: 0 };
});
const FM = [0, 1].map((i) => {
  const d = document.createElement('div');
  d.className = 'fmk ' + (i ? 'b' : 'a');
  document.body.appendChild(d);
  return d;
});
const cpos = (c) => (c === 'me' ? pos : c.g.position);
function ctfPlace(f) {
  S.add(f.g);
  f.g.position.set(f.pos.x, 0, f.pos.z);
  f.g.rotation.set(0, 0, 0);
  f.g.scale.setScalar(1);
  f.g.visible = true;
}
function ctfClear() {
  CF.forEach((f) => {
    f.c = null;
    f.g.visible = f.b.visible = !!CT;
  });
  $('ws').classList.remove('lock');
  $('fc').style.display = 'none';
  $('bh').classList.remove('on');
}
function ctfInit() {
  cA = cB = 0;
  const P = NT.on && NT.team ? [MP.e, MP.a] : [MP.a, MP.e];
  CF.forEach((f, i) => {
    f.home = { x: P[i][0], z: P[i][1] };
    f.c = null;
    f.atHome = true;
    f.pos = { x: f.home.x, z: f.home.z };
    ctfPlace(f);
    f.b.position.set(f.home.x, 0.05, f.home.z);
  });
}
function ctfEnd() {
  FM.forEach((d) => (d.style.display = 'none'));
  $('bh').classList.remove('on');
}
const fname = (f) => (f.t ? 'علم العدو' : 'علمنا');
// ذهب المتجر: kill / pick / cap / ret (shop.js)
function gold(ev) {
  const n = typeof Shop == 'undefined' ? 0 : Shop.earn(ev);
  return n ? ' · +' + n + ' 🪙' : ''; // نص يتضاف على إشعار الـXP
}
function ctfDrop(f, p) {
  f.c = null;
  f.atHome = false;
  f.pos = { x: p.x, z: p.z };
  f.rt = 15;
  ctfPlace(f);
  feed(fname(f) + ' وقع');
}
function ctfReturn(f, q) {
  f.c = null;
  f.atHome = true;
  f.pos = { x: f.home.x, z: f.home.z };
  ctfPlace(f);
  if (!q) feed(fname(f) + ' رجع القاعدة');
}
function ctfLose(o) {
  CF.forEach((f) => {
    if (f.c === o) ctfDrop(f, o.g.position);
  });
}
function ctfMeDied() {
  const f = CF[1];
  if (f.c !== 'me') return;
  ctfDrop(f, pos);
  w = wPrev;
  $('ws').classList.remove('lock');
  $('fc').style.display = 'none';
}
function ctfPick(f, m) {
  f.c = m;
  f.atHome = false;
  if (m === 'me') {
    wPrev = w;
    f.g.visible = false;
    setW(2);
    $('ws').classList.add('lock');
    $('fc').style.display = 'block';
    banner('معاك علم العدو!');
    feed('أنت أخذت علم العدو');
    xp('علم العدو' + gold('pick'));
  } else {
    m.g.add(f.g);
    f.g.position.set(0, 0.3, -0.45);
    f.g.rotation.set(0, 0, 0);
    f.g.scale.setScalar(0.55);
    f.g.visible = true;
    feed(m.nm + ' أخذ ' + fname(f));
  }
}
function ctfCap(t, m) {
  const g = CF[1 - t],
    me = m === 'me';
  if (t) cB++;
  else cA++;
  ctfReturn(g, 1);
  if (me) {
    $('ws').classList.remove('lock');
    $('fc').style.display = 'none';
    setW(wPrev);
    pXp += 100;
    xp('+100 علم' + gold('cap'));
    window.MED && MED.flag();
    pCaps++;
  }
  banner(t ? 'العدو سجّل نقطة' : 'نقطة لفريقك! 🚩');
  if (!t) window.SFX && SFX.cheer();
  feed((me ? 'أنت' : m.nm) + ' استولى على العلم');
}
function ctfGoal(b, t, T, d) {
  const my = CF[t],
    ot = CF[1 - t],
    h = my.home;
  if (ot.c === b) return { x: h.x, z: h.z, s: 1.2 };
  if (b.role == 'a') {
    if (!ot.c) return { x: ot.pos.x, z: ot.pos.z, s: 1 };
    const c = cpos(ot.c);
    return { x: c.x, z: c.z, s: 5 };
  }
  if (my.c) {
    const c = cpos(my.c);
    return { x: c.x, z: c.z, s: 6 };
  }
  if (!my.atHome) return { x: my.pos.x, z: my.pos.z, s: 1 };
  if (T && d < 26) return { x: T.x, z: T.z, s: 12 };
  const k = b.pi || (b.pi = Math.random() * 6.28);
  return { x: h.x + Math.cos(k) * 7, z: h.z + Math.sin(k) * 7, s: 1.5 };
}
let hintT = 0;
function ctfUpdate(dt) {
  const tt = performance.now() * 0.004;
  hintT -= dt;
  for (const f of CF) {
    if (f.c === 'me') {
      f.pos.x = pos.x;
      f.pos.z = pos.z;
    } else if (f.c) {
      f.pos.x = f.c.g.position.x;
      f.pos.z = f.c.g.position.z;
    } else if (!f.atHome && !NT.on) {
      f.rt -= dt;
      if (f.rt <= 0) ctfReturn(f);
    }
    f.cl.rotation.y = Math.sin(tt + f.t * 2) * 0.3;
  }
  [
    [AL, 2],
    [E, 3],
  ].forEach(([L, n]) => {
    let a = L.filter((b) => b.role == 'a').length;
    L.forEach((b) => {
      if (!b.role) {
        b.role = a < n ? 'a' : 'd';
        if (b.role == 'a') a++;
      }
    });
  });
  if (!NT.on)
    for (const [L, t] of [
      [dead ? AL : AL.concat(['me']), 0],
      [E, 1],
    ]) {
      const my = CF[t],
        ot = CF[1 - t];
      for (const m of L) {
        const p = cpos(m);
        if (my.atHome === false && !my.c && Math.hypot(p.x - my.pos.x, p.z - my.pos.z) < 2.2) {
          ctfReturn(my);
          if (m === 'me') xp('رجّعت علمك' + gold('ret'));
        }
        if (!ot.c && m !== 'me' && Math.hypot(p.x - ot.pos.x, p.z - ot.pos.z) < 2.2) ctfPick(ot, m);
        if (ot.c === m && Math.hypot(p.x - my.home.x, p.z - my.home.z) < 2.6) {
          if (my.atHome) {
            ctfCap(t, m);
            break;
          } else if (m === 'me' && hintT <= 0) {
            hintT = 3;
            banner('علمك مش في مكانه! رجّعه الأول');
          }
        }
      }
    }
  const g = CF[1];
  $('bh').classList.toggle('on', !dead && !g.c && Math.hypot(pos.x - g.pos.x, pos.z - g.pos.z) < 3.4);
}
function ctfHud() {
  $('tsa').textContent = cA;
  $('tsb').textContent = cB;
  $('tba').style.width = Math.min(100, (cA / CW) * 100) + '%';
  $('tbb').style.width = Math.min(100, (cB / CW) * 100) + '%';
  const fs = (f) => (f.c ? 'محمول' : f.atHome ? 'بالقاعدة' : 'واقع');
  $('tw').textContent = '🚩 علمنا: ' + fs(CF[0]) + ' · علمهم: ' + fs(CF[1]) + ' · ' + fmt(mt);
}
function ctfMM() {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  CF.forEach((f, i) => {
    const dx = f.pos.x - pos.x,
      dz = f.pos.z - pos.z;
    let sx = 0.8 * (dx * c - dz * s),
      sy = 0.8 * (dx * s + dz * c);
    const l = Math.hypot(sx, sy);
    if (l > 50) {
      sx *= 50 / l;
      sy *= 50 / l;
    }
    mx.fillStyle = i ? '#ff4a3a' : '#4aa8ff';
    mx.fillRect(60 + sx - 5, 60 + sy - 5, 10, 10);
    mx.strokeStyle = '#fff';
    mx.lineWidth = 1.5;
    mx.strokeRect(60 + sx - 5, 60 + sy - 5, 10, 10);
  });
}
function ctfMarks() {
  FM.forEach((d, i) => {
    const f = CF[i];
    if (!CT || st != 'play' || dead || zoom || f.c === 'me') {
      d.style.display = 'none';
      return;
    }
    _v.set(f.pos.x, 4.2, f.pos.z).project(C);
    const on = _v.z < 1 && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1;
    d.style.display = on ? 'block' : 'none';
    if (on) {
      d.style.left = (_v.x * 0.5 + 0.5) * innerWidth + 'px';
      d.style.top = (-_v.y * 0.5 + 0.5) * innerHeight + 'px';
      d.textContent = '🚩 ' + Math.round(Math.hypot(pos.x - f.pos.x, pos.z - f.pos.z)) + 'م';
    }
  });
}
btn('bh', () => {
  if (!CT || st != 'play' || dead || vm || NT.on) return;
  const g = CF[1];
  if (!g.c && Math.hypot(pos.x - g.pos.x, pos.z - g.pos.z) < 3.6) ctfPick(g, 'me');
});

let pzS = '';
(function () {
  const b = $('pz'),
    o = $('pause'),
    stop = (e) => e.stopPropagation();
  ['touchstart', 'touchend', 'pointerdown', 'mousedown'].forEach((n) => {
    b.addEventListener(n, stop, { passive: true });
    o.addEventListener(n, stop, { passive: true });
  });
  const pause = () => {
    if (st != 'play') return;
    if (NT.on) {
      o.classList.remove('hide');
      fireHeld = 0;
      fireEdge = 0;
      jx = jy = 0;
      return;
    }
    st = 'pause';
    fireHeld = 0;
    fireEdge = 0;
    jx = jy = 0;
    o.classList.remove('hide');
  };
  const go = () => {
    o.classList.add('hide');
    if (st == 'pause') st = 'play';
  };
  b.onclick = pause;
  $('pz-go').onclick = go;
  const toMenu = () => {
    o.classList.add('hide');
    const was = NT.on;
    if (was) NT.quit();
    if (st == 'pause' && !was) {
      st = 'menu';
      zoom = 0;
      $('sc').style.display = 'none';
      gun.visible = true;
    }
    $('main-menu').classList.remove('hidden');
  };
  $('pz-back').onclick = toMenu;
  /* زر الرجوع في التليفون / إيماءة السحب من الجنب: أثناء اللعب = إيقاف، وهو متوقف = رجوع للقائمة */
  history.pushState({ g: 1 }, '');
  window.addEventListener('popstate', () => {
    if (st == 'play') {
      if (NT.on && !o.classList.contains('hide')) toMenu();
      else pause();
      history.pushState({ g: 1 }, '');
    } else if (st == 'pause') {
      toMenu();
      history.pushState({ g: 1 }, '');
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
})();
