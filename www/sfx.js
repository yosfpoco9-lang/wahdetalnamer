/* sfx.js — الصوت: كله متولّد بـ WebAudio (من غير ملفات صوت)، فمفيش تحميل ولا حجم زيادة.
   بيتحمّل بعد game.js. أي استدعاء قبل أول لمسة من اللاعب بيتجاهل (المتصفح بيمنع الصوت قبل التفاعل).
   الأصوات الموضعية (طلقات البوتات، الانفجارات، العربيات) بتتظبط حسب المسافة واتجاه اللاعب
   (pan يمين/شمال + فلتر للبعيد + تأخير سرعة الصوت + صدى للخارج).
   الإعدادات: CFG.vol (0..1) و CFG.mus (موسيقى الخلفية شغالة/لأ).

   العربية (محاكاة محرك حقيقية):
   • كل عربية فيها سواق (أنت / بوت / لاعب أونلاين) ليها صوت محرك موضعي خاص بيها (لحد 3 أصوات متزامنة).
   • المحرك 6 سلندر: تردد الاحتراق = RPM/20، موجة غنية بالهارمونيات + طبقة متفاوتة شوية (خشونة) + طقطقة ميكانيكية + عادم.
   • علبة تروس 4 سرعات: الـRPM بيطلع مع السرعة وبينزل عند تبديل الترس مع قطع بسيط في الكسب.
   • الحمل (دعس/رفع) بيفتّح الفلتر ويزوّد التشويه؛ ولو العربية متضررة المحرك بيتهزّ ويتقطّع.
   • صوت إطارات/طريق مع السرعة، وصرير الفرامل في اللفّات الحادة، وسلف (ستارتر) عند الركوب، وباب، وخبطة معدن،
     ودوبلر للعربيات اللي بتعدّي جنبك، وفرقعة نار على العربية المدمّرة. */
(function () {
  'use strict';
  let ac = null,
    master = null,
    duckF = null,
    musG = null,
    noiseB = null,
    rev = null,
    started = false,
    voices = 0,
    vt = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const vol = () => (typeof CFG !== 'undefined' && typeof CFG.vol === 'number' ? CFG.vol : 0.8);
  const mus = () => !(typeof CFG !== 'undefined' && CFG.mus === 0);
  const mvol = () => (typeof CFG !== 'undefined' && typeof CFG.mv === 'number' ? CFG.mv : 0.7);
  const mg = () => (mus() ? 0.5 * mvol() : 0); // مستوى الموسيقى (CFG.mv 0..1)
  const soft = () => !(typeof CFG !== 'undefined' && CFG.soft === 0); // وضع راحة الودن
  const engL = () => (typeof CFG !== 'undefined' && (CFG.eng === 0 || CFG.eng === 1 || CFG.eng === 2) ? CFG.eng : 1);
  let lpmF = null,
    pfF = null,
    actv = 0;
  const act = () => (typeof CFG !== 'undefined' && (CFG.act === 0 || CFG.act === 1 || CFG.act === 2) ? CFG.act : 2);
  const AM = () => [0.8, 1, 1.25][act()]; // قوة المؤثرات
  const heat = (a) => {
    actv = Math.min(1, actv + a);
  }; // سخونة القتال: بتشغّل إيقاع الأكشن

  /* ---------- تهيئة (بعد أول لمسة) ---------- */
  function init() {
    if (ac) return ac.state === 'suspended' ? (ac.resume(), ac) : ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      try {
        ac = new AC({ latencyHint: 'balanced' });
      } catch (e) {
        ac = new AC();
      }
      master = ac.createGain();
      master.gain.value = vol() * 0.8;
      // سلسلة الماستر: فلتر "كتم" مؤقت (بعد الانفجار/الإصابة) ← تشبّع خفيف (دسم وقوة) ← كومبريسور تقيل (لكمة) ← تعويض
      duckF = ac.createBiquadFilter();
      duckF.type = 'lowpass';
      duckF.frequency.value = 20000;
      duckF.Q.value = 0.5;
      const sat = ac.createWaveShaper(),
        sc = new Float32Array(1024),
        th = Math.tanh(1.0);
      for (let i = 0; i < 1024; i++) sc[i] = Math.tanh((i / 512 - 1) * 1.0) / th;
      sat.curve = sc;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 24;
      comp.ratio.value = 4;
      comp.attack.value = 0.012;
      comp.release.value = 0.28;
      // فلتر يشيل الدمدمة تحت 40Hz (بتتعب الودن وتشغّل الكومبريسور على الفاضي) + فلتر يهدّي الحدّة فوق 8.5kHz
      const hpm = ac.createBiquadFilter();
      hpm.type = 'highpass';
      hpm.frequency.value = 40;
      hpm.Q.value = 0.7;
      const lpm = ac.createBiquadFilter();
      lpm.type = 'lowpass';
      lpm.frequency.value = soft() ? 7200 : 11000;
      lpm.Q.value = 0.5;
      lpmF = lpm;
      const mk = ac.createGain();
      mk.gain.value = 0.85;
      master.connect(duckF);
      duckF.connect(hpm);
      hpm.connect(sat);
      sat.connect(comp);
      comp.connect(lpm);
      lpm.connect(mk);
      mk.connect(ac.destination);
      noiseB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseB.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      try {
        initReverb();
      } catch (e) {
        rev = null;
      }
      try {
        initCar();
      } catch (e) {
        engWave = null;
      }
      startAmbient();
    } catch (e) {
      ac = null;
    }
    return ac;
  }
  const ok = () => ac && ac.state === 'running';
  ['pointerdown', 'touchstart', 'keydown', 'mousedown'].forEach((n) =>
    addEventListener(
      n,
      () => {
        if (!started) started = true;
        init();
      },
      { passive: true },
    ),
  );
  document.addEventListener('visibilitychange', () => {
    if (ac) document.hidden ? ac.suspend() : ac.resume();
  });

  /* ---------- صدى الأماكن المفتوحة (Convolver بنبضة متولّدة بالكود) ---------- */
  function initReverb() {
    const sr = ac.sampleRate,
      len = Math.floor(sr * 1.0),
      b = ac.createBuffer(2, len, sr),
      at = Math.floor(sr * 0.012);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        lp += (Math.random() * 2 - 1 - lp) * (0.6 - 0.5 * t); // الذيل بيبقى أغمق مع الوقت
        d[i] = lp * Math.pow(1 - t, 3.4) * (i < at ? i / at : 1);
      }
    }
    rev = ac.createConvolver();
    rev.buffer = b;
    const g = ac.createGain();
    g.gain.value = 0.4;
    rev.connect(g);
    g.connect(master);
  }

  /* ---------- لبنات الصوت ---------- */
  function out(pan, wet) {
    // نقطة خروج: pan اختياري + wet = كمية الصدى (0..1)
    const g = ac.createGain();
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      g.connect(p);
      p.connect(master);
    } else g.connect(master);
    if (wet && rev) {
      const w = ac.createGain();
      w.gain.value = wet;
      g.connect(w);
      w.connect(rev);
    }
    return g;
  }
  // فرقعة ضوضاء بفلتر وغلاف
  function noise(t, dur, g, type, f0, f1, q, dest) {
    const s = ac.createBufferSource();
    s.buffer = noiseB;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    f.Q.value = q || 0.7;
    const e = ac.createGain();
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(g, t + 0.004);
    e.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f);
    f.connect(e);
    e.connect(dest);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.05);
  }
  // نغمة بتنزل في التردد (دوبّة/نبضة)
  function tone(t, dur, g, f0, f1, type, dest) {
    const o = ac.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(38, f0), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(38, f1), t + dur);
    const e = ac.createGain();
    e.gain.setValueAtTime(g, t);
    e.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(e);
    e.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  // حدّ أقصى للأصوات المتزامنة (حماية للموبايلات الضعيفة)
  function budget(n) {
    const now = ac.currentTime;
    if (now - vt > 0.12) {
      vt = now;
      voices = 0;
    }
    return ++voices <= Math.max(2, n - 2);
  }
  // اتجاه ومسافة مصدر الصوت بالنسبة للاعب
  function relPan(x, z) {
    const dx = x - pos.x,
      dz = z - pos.z,
      d = Math.hypot(dx, dz) || 1;
    return { d, pan: (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d };
  }
  function duck(f, rec) {
    // كتم مؤقت للأصوات العالية (إحساس ضغط الانفجار/الضربة) ورجوع تدريجي
    if (!duckF) return;
    const T = ac.currentTime;
    duckF.frequency.cancelScheduledValues(T);
    duckF.frequency.setValueAtTime(f, T);
    duckF.frequency.setTargetAtTime(20000, T + 0.06, rec);
  }
  function musDuck(a, rec) {
    // الموسيقى بتنزل وقت الأكشن وترجع
    if (!musG || !mus()) return;
    const T = ac.currentTime;
    musG.gain.cancelScheduledValues(T);
    musG.gain.setTargetAtTime(mg() * a, T, 0.02);
    musG.gain.setTargetAtTime(mg(), T + 0.22, rec);
  }
  const delayOf = (d) => Math.min(0.55, d / 340); // سرعة الصوت: الطلقة البعيدة بتوصل متأخرة

  /* ---------- أصوات الأسلحة: [مدة الضوضاء، كسب، فلتر، تردد الدوبّة العالي، الواطي، كسب الدوبّة، ذيل، صدى] ---------- */
  const GUN = [
    /* 0 رشاش   */ {
      n: 0.12,
      g: 0.6,
      lp: 4200,
      t0: 160,
      t1: 52,
      tg: 0.6,
      tail: 0.14,
      wet: 0.35,
      pn: 750,
      cr: 1,
      sb: 0.4,
    },
    /* 1 قناصة  */ {
      n: 0.38,
      g: 0.95,
      lp: 3200,
      t0: 100,
      t1: 28,
      tg: 1.1,
      tail: 0.7,
      wet: 0.75,
      pn: 380,
      cr: 1.3,
      sb: 0.9,
    },
    /* 2 مسدس   */ {
      n: 0.09,
      g: 0.6,
      lp: 5400,
      t0: 200,
      t1: 75,
      tg: 0.5,
      tail: 0.22,
      wet: 0.4,
      pn: 1000,
      cr: 1.2,
      sb: 0.25,
    },
    /* 3 شوزن   */ {
      n: 0.3,
      g: 1,
      lp: 2400,
      t0: 105,
      t1: 34,
      tg: 1.05,
      tail: 0.35,
      wet: 0.55,
      pn: 320,
      cr: 0.9,
      sb: 1,
    },
    /* 4 خفيف   */ {
      n: 0.1,
      g: 0.55,
      lp: 3800,
      t0: 135,
      t1: 48,
      tg: 0.6,
      tail: 0.08,
      wet: 0.3,
      pn: 900,
      cr: 1.1,
      sb: 0.3,
    },
    /* 5 صاروخ  */ {
      n: 0.7,
      g: 0.65,
      lp: 1900,
      t0: 90,
      t1: 28,
      tg: 0.8,
      tail: 0.5,
      sweep: 1,
      wet: 0.55,
      pn: 260,
      cr: 0.3,
      sb: 0.8,
    },
    /* 6 تسلا (بيتعمل بـ zap) */ { n: 0.12, g: 0.5, lp: 6000, t0: 200, t1: 90, tg: 0.4, tail: 0, wet: 0.2 },
    /* 7 جاذبية (بيتعمل بـ whoom) */ { n: 0.2, g: 0.5, lp: 900, t0: 120, t1: 40, tg: 0.6, tail: 0, wet: 0.2 },
    /* 8 ريفولفر .357 */ {
      n: 0.3,
      g: 1.1,
      lp: 2800,
      t0: 95,
      t1: 26,
      tg: 1.2,
      tail: 0.6,
      wet: 0.65,
      pn: 300,
      cr: 1.4,
      sb: 1.1,
    },
    /* 9 رشاش العربية */ {
      n: 0.14,
      g: 0.7,
      lp: 3100,
      t0: 110,
      t1: 40,
      tg: 0.75,
      tail: 0.12,
      wet: 0.4,
      pn: 480,
      cr: 0.95,
      sb: 0.65,
    },
  ];
  function gun(i, v, pan, far, dly) {
    // far: 0 قريب .. 1 بعيد (بيقفل الفلتر ويشيل الدوبّة)
    const p = GUN[i] || GUN[0],
      t = ac.currentTime + (dly || 0),
      d = out(pan, p.wet * 0.6 * (0.45 + 0.55 * far)),
      lp = p.lp * (1 - 0.7 * far),
      near = 1 - far;
    const jit = R(0.93, 1.07),
      cr = p.cr || 1,
      pn = p.pn || 600,
      sb = p.sb || 0.4;
    v *= R(0.93, 1.06) * (soft() ? 0.9 : 1) * AM();
    noise(t, 0.007, p.g * v * 0.8 * cr, 'highpass', 3000, 0, 0.5, d);
    noise(t, 0.03, p.g * v * 0.5 * cr * near, 'bandpass', 1900 * jit, 0, 1.1, d); // طقّة الضرب (من غير حدّة)                                // نقرة الانفجار الأولى
    noise(t, 0.02 + p.n * 0.1, p.g * v * 0.6 * cr, 'bandpass', 2200 * jit, 0, 0.6, d); // طقّة (الانكسار)
    noise(t, p.n * 0.9, p.g * v * 0.95, 'bandpass', pn * jit, pn * 0.3, 0.9, d); // لكمة الجسم (وسط)
    noise(t, p.n, p.g * v * 0.7, 'lowpass', lp * jit, p.sweep ? lp * 0.1 : lp * 0.22, 0.5, d); // الدوي
    if (far < 0.5) {
      tone(t, 0.2, p.tg * v * near * 1.25, p.t0 * jit, p.t1, 'sine', d);
      tone(t, 0.09, p.tg * v * near * 0.55, 230, 90, 'triangle', d); // لكمة                           // دوبّة الضغط (بتخبط في الصدر)
      tone(t, 0.07, p.tg * v * near * 0.5, p.t0 * 2.4, p.t1 * 2, 'triangle', d);
      tone(t, 0.13, sb * v * near, p.t0 * 0.65, Math.max(20, p.t1 * 0.6), 'sine', d); // ساب واطي تقيل
    }
    if (p.tail) noise(t + 0.035, 0.65, p.tail * v * (1 - far * 0.5), 'lowpass', 1300, 180, 0.5, d); // صدى بعيد
  }
  function whiz(pan, dly) {
    // رصاصة بتعدّي جنب ودنك
    const t = ac.currentTime + dly,
      d = out(pan);
    noise(t, 0.15, 0.32, 'bandpass', 4600, 1300, 3, d);
    tone(t, 0.12, 0.05, 2600, 1400, 'sine', d);
  }
  function brass(dly) {
    // فارغة بتقع على الأرض
    const t = ac.currentTime + dly,
      f = R(3600, 5200);
    tone(t, 0.06, 0.05, f, f * 0.8, 'sine', master);
    tone(t + 0.03, 0.05, 0.03, f * 1.3, f * 1.1, 'sine', master);
    noise(t, 0.02, 0.04, 'bandpass', 6500, 0, 6, master);
  }
  function clack(t, f, g) {
    noise(t, 0.035, g, 'bandpass', f, 0, 4, master);
    tone(t, 0.05, g * 0.6, 300, 120, 'square', master);
  }
  function zap() {
    // مدفع تسلا: طقّة كهربا + صفير نازل
    const t = ac.currentTime;
    tone(t, 0.22, 0.22, 1800, 260, 'triangle', master);
    tone(t, 0.12, 0.2, 180, 60, 'sine', master);
    noise(t, 0.18, 0.2, 'bandpass', 2500, 4000, 0.8, master);
    tone(t + 0.05, 0.15, 0.12, 1200, 200, 'triangle', master);
  }
  function whoom() {
    // قاذف الجاذبية: دوّة واطية + شفط
    const t = ac.currentTime;
    tone(t, 0.4, 0.6, 320, 45, 'sine', master);
    noise(t, 0.25, 0.35, 'lowpass', 1200, 200, 0.6, master);
    tone(t + 0.1, 0.3, 0.2, 90, 400, 'triangle', master);
  }
  function grunt(t, g) {
    // أنّة الإصابة: صوت حلق بسيط (فورمانتات)
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(R(112, 135), t);
    o.frequency.exponentialRampToValueAtTime(78, t + 0.24);
    const e = ac.createGain();
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(g, t + 0.02);
    e.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    [
      [650, 5],
      [1150, 6],
    ].forEach((a) => {
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = a[0];
      f.Q.value = a[1];
      o.connect(f);
      f.connect(e);
    });
    e.connect(master);
    o.start(t);
    o.stop(t + 0.3);
  }

  /* =====================================================================
     العربية — محرك + علبة تروس + إطارات
     ===================================================================== */
  const GT = [5, 9, 13, 18]; // أقصى سرعة (وحدة/ث) لكل ترس
  const IDLE = 850,
    REDL = 5200,
    UP = 4700,
    DOWN = 1800;
  const MAXV = 2; // أقصى عدد أصوات محركات متزامنة
  let engWave = null,
    satCurve = null,
    fireT = 0,
    pvm = 0;
  const CS = new WeakMap(); // حالة كل عربية

  function initCar() {
    const N = 26,
      re = new Float32Array(N),
      im = new Float32Array(N);
    // نبضة الاحتراق: هارمونيات مع تركيز حوالين الرابعة (جسم المحرك) وقوة أكبر للزوجية
    for (let k = 1; k < N; k++)
      im[k] = (k % 2 ? 0.8 : 1) * Math.pow(k, -0.9) * (1 + 0.7 * Math.exp(-((k - 4) * (k - 4)) / 8));
    engWave = ac.createPeriodicWave(re, im);
    satCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) satCurve[i] = Math.tanh((i / 512 - 1) * 1.3);
  }
  function nsrc(dest, type, f, q, g) {
    // مصدر ضوضاء دايم بفلتر وكسب
    const s = ac.createBufferSource();
    s.buffer = noiseB;
    s.loop = true;
    const fl = ac.createBiquadFilter();
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    const ga = ac.createGain();
    ga.gain.value = g;
    s.connect(fl);
    fl.connect(ga);
    ga.connect(dest);
    s.start(0, Math.random() * 1.5);
    return { s, f: fl, g: ga };
  }
  function mkEngine() {
    const V = { src: [] };
    const o1 = ac.createOscillator(),
      o2 = ac.createOscillator(),
      o3 = ac.createOscillator();
    o1.setPeriodicWave(engWave);
    o2.setPeriodicWave(engWave);
    o3.type = 'sine';
    o1.frequency.value = o2.frequency.value = 40;
    o3.frequency.value = 20;
    const pre = ac.createGain(),
      sh = ac.createWaveShaper();
    sh.curve = satCurve;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 800;
    lp.Q.value = 0.9;
    const body = ac.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = 260;
    body.Q.value = 1.1;
    body.gain.value = 5;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 55;
    const vg = ac.createGain();
    vg.gain.value = 0;
    const pn = ac.createStereoPanner ? ac.createStereoPanner() : null;
    [
      [o1, 0.55],
      [o2, 0.35],
      [o3, 0.3],
    ].forEach((a) => {
      const g = ac.createGain();
      g.gain.value = a[1];
      a[0].connect(g);
      g.connect(pre);
    });
    pre.connect(sh);
    sh.connect(lp);
    lp.connect(body);
    body.connect(hp);
    hp.connect(vg);
    // خشونة/تفاوت الأسطوانات: LFO بطيء على التردد
    const lfo = ac.createOscillator(),
      lg = ac.createGain();
    lfo.frequency.value = R(4.6, 6.4);
    lg.gain.value = 10;
    lfo.connect(lg);
    lg.connect(o1.detune);
    lg.connect(o2.detune);
    lfo.start();
    // عادم: خبطات واطية متزامنة مع الاحتراق (AM بتردد الاحتراق)
    const chug = nsrc(body, 'lowpass', 170, 0.7, 0.0),
      am = ac.createOscillator(),
      amD = ac.createGain();
    chug.g.gain.value = 0.3;
    am.frequency.value = 40;
    amD.gain.value = 0.3;
    am.connect(amD);
    amD.connect(chug.g.gain);
    am.start();
    // طقطقة ميكانيكية / سحب الهواء
    const mech = nsrc(body, 'bandpass', 1500, 1.1, 0.0);
    // إطارات وطريق (بتتوصل بعد الفلاتر عشان تفضل واضحة)
    const road = nsrc(vg, 'bandpass', 600, 0.8, 0);
    // صرير فرامل
    const sq = ac.createOscillator(),
      sq2 = ac.createOscillator(),
      sqf = ac.createBiquadFilter(),
      sqg = ac.createGain();
    sq.type = 'triangle';
    sq2.type = 'sine';
    sq.frequency.value = 1750;
    sq2.frequency.value = 2310;
    sqf.type = 'bandpass';
    sqf.frequency.value = 1950;
    sqf.Q.value = 5;
    sqg.gain.value = 0;
    sq.connect(sqf);
    sq2.connect(sqf);
    sqf.connect(sqg);
    sqg.connect(vg);
    sq.start();
    sq2.start();
    [o1, o2, o3].forEach((o) => o.start());
    if (pn) {
      vg.connect(pn);
      pn.connect(master);
    } else vg.connect(master);
    V.o1 = o1;
    V.o2 = o2;
    V.o3 = o3;
    V.am = am;
    V.lfo = lfo;
    V.lg = lg;
    V.pre = pre;
    V.lp = lp;
    V.vg = vg;
    V.pn = pn;
    V.chug = chug;
    V.mech = mech;
    V.road = road;
    V.sq = sq;
    V.sq2 = sq2;
    V.sqg = sqg;
    V.sqf = sqf;
    V.src = [o1, o2, o3, lfo, am, sq, sq2, chug.s, mech.s, road.s];
    return V;
  }
  function stopEngine(V) {
    // الموتور بيقف: نزول تردد + اختفاء تدريجي
    if (!V) return;
    const T = ac.currentTime;
    try {
      V.vg.gain.cancelScheduledValues(T);
      V.vg.gain.setTargetAtTime(0, T, 0.13);
      [V.o1, V.o2].forEach((o) => o.frequency.setTargetAtTime(14, T, 0.28));
      V.o3.frequency.setTargetAtTime(8, T, 0.28);
      V.src.forEach((s) => {
        try {
          s.stop(T + 1.1);
        } catch (e) {}
      });
    } catch (e) {}
  }
  function updEngine(V, p) {
    const C = V.cc || (V.cc = new Map());
    const _stc = AudioParam.prototype.setTargetAtTime;
    const set = (prm, v, T, tc) => {
      const l = C.get(prm);
      if (l !== undefined && Math.abs(l - v) <= Math.abs(l) * 0.015 + 0.0004) return;
      C.set(prm, v);
      _stc.call(prm, v, T, tc);
    }; // p: f0 تردد الاحتراق، rn RPM مطبّع 0..1، ld حمل 0..1، vol، pan، lps فلتر، rd طريق، sq صرير، rough خشونة، dop
    const T = ac.currentTime,
      f = p.f0 * p.dop;
    set(V.o1.frequency, f, T, 0.045);
    set(V.o2.frequency, f * 1.007, T, 0.045);
    set(V.o3.frequency, f * 0.5, T, 0.045);
    set(V.am.frequency, f, T, 0.045);
    set(V.lp.frequency, (320 + p.rn * 1000 + p.ld * 600) * p.lps, T, 0.09);
    set(V.pre.gain, 1 + p.ld * 1.1 + p.rn * 0.3, T, 0.09);
    set(V.vg.gain, p.vol, T, 0.05);
    set(V.chug.g.gain, 0.15 + 0.5 * (1 - p.rn) * (0.5 + 0.5 * p.ld), T, 0.08);
    set(V.mech.g.gain, (0.01 + 0.05 * p.rn) * (0.4 + 0.6 * p.ld), T, 0.1);
    set(V.mech.f.frequency, 1000 + p.rn * 1800, T, 0.1);
    set(V.lg.gain, (2 + 16 * (1 - p.rn)) * p.rough, T, 0.1);
    set(V.road.g.gain, p.rd * 0.07, T, 0.1);
    set(V.road.f.frequency, 380 + p.rd * 900, T, 0.1);
    set(V.sqg.gain, p.sq * 0.05, T, 0.05);
    set(V.sqf.frequency, 1800 + p.sq * 500, T, 0.08);
    if (V.pn) set(V.pn.pan, clamp(p.pan, -1, 1), T, 0.08);
  }
  function rpmAt(g, a) {
    return IDLE + (REDL - IDLE) * Math.min(1.08, a / GT[g]);
  }

  /* سلف: كرنكة + قفشة + لفّة زيادة */
  function starter(x, z, mine, dly) {
    const r = mine ? { d: 0, pan: 0 } : relPan(x, z),
      g = mine ? 1 : 1 / (1 + r.d / 14);
    if (g < 0.07) return;
    const T = ac.currentTime + dly,
      d = out(mine ? 0 : r.pan * 0.9, mine ? 0.1 : 0.25);
    for (let i = 0; i < 6; i++) {
      const t = T + i * 0.095;
      tone(t, 0.08, 0.22 * g, 62 + i * 3, 46 + i * 2, 'sawtooth', d);
      noise(t, 0.05, 0.1 * g, 'lowpass', 520, 200, 0.7, d);
    }
    tone(T, 0.58, 0.05 * g, 420, 640, 'sawtooth', d); // أنين الستارتر
    noise(T + 0.58, 0.3, 0.28 * g, 'lowpass', 1000, 200, 0.6, d);
    tone(T + 0.58, 0.32, 0.32 * g, 95, 52, 'sine', d); // القفشة
  }
  /* باب العربية */
  function door() {
    if (!ok()) return;
    const t = ac.currentTime;
    noise(t, 0.05, 0.3, 'bandpass', 430, 0, 1.2, master);
    tone(t, 0.07, 0.32, 150, 70, 'sine', master);
    noise(t + 0.012, 0.02, 0.22, 'highpass', 2500, 0, 0.8, master);
    noise(t + 0.24, 0.06, 0.4, 'bandpass', 380, 0, 1.2, master);
    tone(t + 0.24, 0.09, 0.5, 130, 58, 'sine', master);
    noise(t + 0.252, 0.03, 0.35, 'highpass', 2200, 0, 0.8, master);
  }
  /* خبطة معدن (العربية خبطت حيطة/حاجة): k قوة 0..1 */
  function crash(x, z, k, mine) {
    if (!ok() || !budget(4)) return;
    const r = mine ? { d: 0, pan: 0 } : relPan(x, z),
      g = (mine ? 1 : 1 / (1 + r.d / 14)) * k;
    if (g < 0.05) return;
    const t = ac.currentTime + (mine ? 0 : delayOf(r.d)),
      d = out(r.pan * 0.8, 0.25);
    noise(t, 0.2, 0.8 * g, 'bandpass', 900, 300, 0.8, d);
    noise(t, 0.04, 0.9 * g, 'highpass', 1800, 0, 0.8, d);
    tone(t, 0.24, 0.9 * g, 110, 40, 'sine', d);
    [1210, 1830, 2490].forEach((f, i) => tone(t + 0.02 * i, 0.28, 0.1 * g, f, f * 0.96, 'sine', d)); // رنين الصاج
  }
  /* دهس: خبطة جسم */
  function thud(x, z) {
    if (!ok() || !budget(4)) return;
    const r = relPan(x, z),
      g = 1 / (1 + r.d / 16);
    if (g < 0.06) return;
    const t = ac.currentTime,
      d = out(r.pan * 0.8, 0.15);
    tone(t, 0.14, 0.75 * g, 95, 42, 'sine', d);
    noise(t, 0.1, 0.45 * g, 'lowpass', 420, 150, 0.7, d);
    noise(t + 0.01, 0.04, 0.25 * g, 'bandpass', 1200, 0, 1.2, d);
  }
  function carState(v) {
    let S = CS.get(v);
    if (!S) {
      S = {
        on: false,
        V: null,
        g: 0,
        rpm: IDLE,
        load: 0.2,
        lsp: 0,
        lth: v.th || 0,
        lx: v.x,
        lz: v.z,
        spp: 0,
        pd: null,
        vr: 0,
        cut: 0,
        mis: 0,
        crT: 0,
        startT: 0,
      };
      CS.set(v, S);
    }
    return S;
  }
  /* كل فريم: بيمشّي كل العربيات */
  function cars(dt) {
    if (!engWave || typeof VEH === 'undefined' || !VEH.length) return;
    const run = typeof st !== 'undefined' && st == 'play',
      T = ac.currentTime,
      cand = [];
    // باب: ركبت/نزلت
    const hv = typeof vm !== 'undefined' && vm ? 1 : 0;
    if (hv !== pvm) {
      pvm = hv;
      if (run) door();
    }
    for (const v of VEH) {
      const S = carState(v),
        mine = !!(typeof vm !== 'undefined' && vm && vm.v === v);
      const powered = run && !v.dead && !!v.dr,
        dx = v.x - S.lx,
        dz = v.z - S.lz;
      S.spp += (Math.hypot(dx, dz) / dt - S.spp) * Math.min(1, dt * 6);
      S.lx = v.x;
      S.lz = v.z; // سرعة من الحركة (للاعبين الأونلاين)
      if (!powered) {
        if (S.on) {
          S.on = false;
          stopEngine(S.V);
          S.V = null;
          S.lsp = 0;
        }
        continue;
      }
      const d = Math.hypot(v.x - pos.x, v.z - pos.z);
      if (!S.on) {
        // لسه مشغّل دلوقتي → ستارتر
        S.on = true;
        S.g = 0;
        S.rpm = 250;
        S.load = 0.2;
        S.cut = 0;
        S.lsp = 0;
        S.lth = v.th;
        S.pd = null;
        S.startT = T + 0.3 + 0.6;
        if (mine || d < 80) starter(v.x, v.z, mine, mine ? 0.3 : 0.25);
      }
      cand.push({ v, S, d, mine });
    }
    cand.sort((a, b) => (a.mine ? -1e9 : a.d) - (b.mine ? -1e9 : b.d));
    cand.forEach((c, idx) => {
      const { v, S, d, mine } = c,
        drv = mine || v.dr === 'bot';
      let sp = drv ? +v.sp || 0 : S.spp,
        a = Math.abs(sp);
      const want = engL() > 0 && idx < MAXV && (mine || d < (S.V ? 120 : 90));
      // ----- محاكاة السرعة/الترس/RPM (بتشتغل حتى لو الصوت بعيد عشان الحالة تفضل متّسقة) -----
      const la = Math.abs(S.lsp),
        acc = (a - la) / dt;
      let ld = acc > 1.2 ? 1 : acc < -3 ? 0 : a > 12 ? 0.55 : a < 0.3 ? 0.15 : 0.35;
      if (S.cut > 0) {
        S.cut -= dt;
        ld = 0;
      }
      S.load += (ld - S.load) * Math.min(1, dt * 8);
      if (S.g < 3 && rpmAt(S.g, a) > UP) {
        S.g++;
        S.cut = 0.12;
        S.rpm = Math.max(S.rpm - 900, IDLE);
      } else if (S.g > 0 && rpmAt(S.g, a) < DOWN) {
        S.g--;
        S.cut = 0.06;
      }
      let tr = rpmAt(S.g, a);
      if (a < 1.5 && acc > 0.8) tr = Math.max(tr, 2300); // دعس واقف: لفّة بتطلع
      if (v.hp < 0.6 && Math.random() < dt * 1.4 && S.mis <= 0) S.mis = R(0.06, 0.16); // عربية متضررة: تقطيع
      if (S.mis > 0) {
        S.mis -= dt;
        tr *= 0.8;
      }
      S.rpm += (tr - S.rpm) * Math.min(1, dt * (tr > S.rpm ? 6 : 3.4));
      if (T >= S.startT && !S.fl) {
        S.fl = 1;
        S.rpm = 1900;
      } // لفّة القفشة
      if (T < S.startT) S.fl = 0;
      // خبطة؟
      if (la > 3.5 && (la - a) / dt > 28 && T > S.crT) {
        S.crT = T + 0.45;
        crash(v.x, v.z, clamp((la - a) / dt / 80, 0.3, 1), mine);
      }
      // صرير: عجلة قيادة حادة بسرعة
      let dth = v.th - S.lth;
      dth = Math.atan2(Math.sin(dth), Math.cos(dth));
      const lat = (a * Math.abs(dth)) / dt,
        sq = a > 5 ? clamp((lat - 12) / 12, 0, 1) : 0;
      S.lsp = sp;
      S.lth = v.th;
      // دوبلر
      let dop = 1;
      if (!mine) {
        if (S.pd != null) S.vr += ((S.pd - d) / dt - S.vr) * Math.min(1, dt * 5);
        S.pd = d;
        dop = clamp(150 / (150 - S.vr), 0.88, 1.14);
      }
      if (!want) {
        if (S.V) {
          stopEngine(S.V);
          S.V = null;
        }
        return;
      }
      let fresh = 0;
      if (!S.V) {
        S.V = mkEngine();
        fresh = 1;
      }
      S.ut = (S.ut || 0) + dt;
      S.dbg = {
        g: S.g,
        rpm: Math.round(S.rpm),
        f0: +(S.rpm / 20).toFixed(1),
        load: +S.load.toFixed(2),
        sp: +a.toFixed(1),
        sq: +sq.toFixed(2),
      };
      API._dbg = S.dbg;
      if (!fresh && S.ut < 0.055) return; // تحديث الصوت ~30 مرة في الثانية كفاية (يخفّف الحمل)
      S.ut = 0;
      const rn = clamp((S.rpm - IDLE) / (REDL - IDLE), 0, 1),
        r = mine ? { pan: 0 } : relPan(v.x, v.z);
      const dist = mine ? 1 : 1 / (1 + d / 16),
        ramp = T < S.startT ? 0 : clamp((T - S.startT) / 0.25, 0, 1);
      const cut = S.cut > 0 ? 0.55 : 1,
        mis = S.mis > 0 ? 0.35 : 1;
      updEngine(S.V, {
        f0: Math.max(14, S.rpm / 20),
        rn,
        ld: S.load,
        dop,
        vol: 0.2 * (engL() == 1 ? 0.6 : 1) * dist * ramp * (0.38 + 0.62 * S.load) * cut * mis * (idx == 0 ? 1 : 0.85),
        pan: r.pan * 0.9,
        lps: mine ? 1 : 1 - 0.65 * Math.min(1, d / 90),
        rd: Math.pow(Math.min(1, a / 14), 1.2) * dist * ramp,
        sq: sq * dist * ramp,
        rough: v.hp < 0.6 ? 2.6 : 1,
      });
    });
    // فرقعة نار على العربيات المدمّرة القريبة
    fireT -= dt;
    if (run && fireT <= 0) {
      fireT = R(0.12, 0.3);
      let best = null,
        bd = 45;
      for (const v of VEH)
        if (v.dead) {
          const q = Math.hypot(v.x - pos.x, v.z - pos.z);
          if (q < bd) {
            bd = q;
            best = v;
          }
        }
      if (best && budget(5)) {
        const r = relPan(best.x, best.z),
          g = 0.45 / (1 + r.d / 9),
          dd = out(r.pan * 0.8);
        noise(ac.currentTime, R(0.008, 0.03), g, 'highpass', R(1500, 4200), 0, 0.7, dd);
        if (Math.random() < 0.35) noise(ac.currentTime, 0.16, g * 0.5, 'bandpass', R(500, 900), 250, 0.8, dd);
      }
    }
  }

  const API = {
    /* طلقة اللاعب أو رشاش العربية */
    shot(i) {
      if (!ok()) return;
      if (i === 6) return zap();
      if (i === 7) return whoom();
      gun(i, 1, 0, 0);
      heat(0.1);
      const t = ac.currentTime;
      musDuck(i === 1 || i === 3 || i === 8 ? 0.35 : 0.6, 0.35);
      if (i === 5) {
        noise(t + 0.03, 0.9, 0.4, 'bandpass', 500, 2600, 1.1, master);
        tone(t, 0.5, 0.35, 160, 60, 'sawtooth', master);
      }
      if (i <= 4 && (i == 1 || i == 2 || i == 3 || Math.random() < 0.55)) brass(R(0.22, 0.34)); // الفارغة
      if (i === 1) {
        clack(t + 0.55, 1500, 0.3);
        clack(t + 0.72, 2200, 0.35);
      } // سحب الترباس
      else if (i === 3) {
        clack(t + 0.4, 900, 0.35);
        clack(t + 0.53, 1700, 0.4);
      } // مضخة الشوزن
    },
    /* طلقة بوت/زميل — بتتأثر بالمسافة */
    foeShot(x, z) {
      if (!ok() || !budget(5)) return;
      const nw = ac.currentTime;
      if (nw - (API._fs || 0) < 0.07) return;
      API._fs = nw;
      const r = relPan(x, z),
        g = 1 / (1 + r.d / 14);
      if (g < 0.05) return;
      gun(Math.random() < 0.7 ? 0 : 4, 0.75 * g + 0.05, r.pan * 0.9, Math.min(1, r.d / 70), delayOf(r.d));
      if (r.d < 40) heat(0.04);
      if (r.d < 38 && Math.random() < (act() == 2 ? 0.5 : 0.3)) whiz(r.pan * 0.9, delayOf(r.d) * 0.4);
    },
    /* إصابة عدو: نقرة + خبطة (والهيدشوت رنين معدني حاد) */
    hit(head) {
      if (!ok()) return;
      const t = ac.currentTime;
      tone(t, 0.05, 0.16, head ? 2400 : 1700, head ? 2100 : 1400, 'triangle', master);
      heat(0.12);
      tone(t, 0.09, 0.55 * AM(), head ? 230 : 160, 70, 'sine', master);
      noise(t, 0.03, 0.3, 'bandpass', head ? 4200 : 2600, 0, 2, master);
      if (head) {
        tone(t + 0.03, 0.16, 0.1, 2800, 2700, 'sine', master);
      }
    },
    /* قتل: خبطة تقيلة + نزول ساب + نغمة نجاح */
    kill() {
      if (!ok()) return;
      const t = ac.currentTime;
      heat(0.3);
      tone(t, 0.36, 0.75 * AM(), 190, 45, 'sine', master);
      noise(t, 0.12, 0.4, 'lowpass', 1800, 300, 0.7, master);
      noise(t, 0.02, 0.4, 'highpass', 3000, 0, 0.6, master);
      tone(t, 0.16, 0.45, 220, 90, 'triangle', master);
      tone(t + 0.06, 0.24, 0.24, 1320, 1320, 'sine', master);
      tone(t + 0.12, 0.34, 0.22, 1760, 1760, 'sine', master);
    },
    /* اللاعب اتصاب: خبطة في الجسم + أنّة + كتم لحظي */
    hurt() {
      if (!ok() || !budget(3)) return;
      const t = ac.currentTime;
      heat(0.25);
      tone(t, 0.28, 0.8 * AM(), 140, 50, 'sine', master);
      noise(t, 0.14, 0.4, 'lowpass', 1400, 350, 0.6, master);
      noise(t, 0.02, 0.3, 'highpass', 2000, 0, 0.6, master);
      grunt(t + 0.02, 0.24);
      duck(1500, 0.3);
      musDuck(0.4, 0.5);
    },
    /* نبض قلب لما الصحة تقل */
    beat() {
      if (!ok()) return;
      const t = ac.currentTime;
      tone(t, 0.12, 0.22, 70, 48, 'sine', master);
      tone(t + 0.17, 0.1, 0.15, 62, 46, 'sine', master);
    },
    /* انفجار: x,z مكانه — ضغط تقيل + رعد + حطام، ولو قريب كتم لحظي ورنين */
    boom(x, z) {
      if (!ok()) return;
      const r = relPan(x, z),
        g = Math.max(0.14, 1 / (1 + r.d / 25)) * AM(),
        far = Math.min(1, r.d / 90),
        t = ac.currentTime + delayOf(r.d) * 0.8,
        d = out(r.pan * 0.8, 0.5 + 0.3 * far);
      heat(0.4);
      noise(t, 1.3, 1 * g, 'lowpass', 2600 * (1 - 0.6 * far), 80, 0.6, d); // جسم الانفجار
      noise(t, 0.08, 0.85 * g, 'highpass', 1500, 0, 0.5, d); // الفرقعة الأولى
      noise(t, 0.35, 0.7 * g, 'bandpass', 600, 150, 0.9, d); // موجة الضغط
      tone(t, 1.0, 0.6 * g, 75, 42, 'sine', d);
      tone(t, 0.5, 0.45 * g, 120, 45, 'sine', d); // الدوّة الواطية (ساب)
      noise(t + 0.12, 2, 0.42 * g, 'lowpass', 520, 60, 0.5, d); // الرعد المتأخر
      for (let i = 0; i < 9; i++)
        noise(t + R(0.15, 1.5), R(0.01, 0.04), 0.24 * g, 'highpass', R(1800, 4800), 0, 0.7, d); // حطام بيتساقط
      if (r.d < 26) {
        duck(Math.max(500, 300 + r.d * 60), 0.55 + (26 - r.d) * 0.03);
        musDuck(0.2, 0.9);
      }
      /* رنين الودن اتشال: كان سبب صداع */ // رنين الودن لو قريب
    },
    /* رمي قنبلة */
    pin() {
      if (!ok()) return;
      const t = ac.currentTime;
      noise(t, 0.03, 0.4, 'bandpass', 3400, 0, 4, master);
      noise(t + 0.12, 0.04, 0.35, 'bandpass', 2200, 0, 4, master);
      tone(t + 0.12, 0.05, 0.2, 700, 400, 'square', master);
    },
    /* تعمير: dur مدة التعمير */
    reload(dur) {
      if (!ok()) return;
      const t = ac.currentTime,
        d = Math.max(0.8, dur || 1.5),
        k = (dt, f, g) => {
          noise(t + dt, 0.035, g, 'bandpass', f, 0, 5, master);
          tone(t + dt, 0.05, g * 0.6, 220, 120, 'square', master);
        };
      k(0.18 * d, 1800, 0.4);
      tone(t + 0.18 * d, 0.09, 0.4, 130, 55, 'sine', master);
      tone(t + 0.26 * d, 0.08, 0.3, 140, 60, 'sine', master);
      k(0.62 * d, 2600, 0.45);
      tone(t + 0.62 * d, 0.07, 0.3, 150, 70, 'sine', master);
      k(d - 0.12, 1400, 0.6);
      tone(t + d - 0.12, 0.1, 0.5, 150, 60, 'sine', master);
    },
    /* تبديل سلاح */
    swap() {
      if (!ok()) return;
      const t = ac.currentTime;
      noise(t, 0.06, 0.3, 'bandpass', 1500, 600, 2, master);
      tone(t, 0.08, 0.3, 140, 60, 'sine', master);
      noise(t + 0.08, 0.035, 0.4, 'bandpass', 2600, 0, 5, master);
      tone(t + 0.08, 0.06, 0.25, 280, 140, 'square', master);
    },
    /* أخد ذخيرة */
    pickup() {
      if (!ok()) return;
      const t = ac.currentTime;
      tone(t, 0.09, 0.3, 660, 660, 'sine', master);
      tone(t + 0.08, 0.14, 0.3, 990, 990, 'sine', master);
    },
    /* خطوة: s=1 جري — كعب ثم مقدّمة القدم، وبتتغيّر شوية كل مرة */
    step(s) {
      if (!ok()) return;
      const t = ac.currentTime,
        g = (s ? 0.16 : 0.09) * R(0.8, 1.2),
        f = R(180, 320);
      noise(t, 0.06, g, 'bandpass', f, 0, 1.2, master);
      tone(t, 0.07, g * 0.75, R(80, 100), 48, 'sine', master);
      noise(t + 0.065, 0.05, g * 0.55, 'bandpass', R(500, 900), 0, 1, master);
    },
    /* سلسلة قتل: t = shield / strike / support */
    streak(t) {
      if (!ok()) return;
      const n = ac.currentTime,
        N = t == 'strike' ? [392, 523, 659, 784] : t == 'support' ? [523, 659, 784, 1047] : [440, 554, 659];
      N.forEach((f, i) => {
        tone(n + i * 0.09, 0.28, 0.22, f, f, 'triangle', master);
        tone(n + i * 0.09, 0.28, 0.08, f * 2, f * 2, 'sine', master);
      });
      noise(n, 0.05, 0.25, 'bandpass', 2800, 0, 3, master);
    },
    /* درع شغّال (on=1) / خلص (on=0) */
    power(on) {
      if (!ok()) return;
      const n = ac.currentTime;
      if (on) {
        tone(n, 0.45, 0.3, 260, 1100, 'sine', master);
        noise(n, 0.3, 0.18, 'bandpass', 1800, 4000, 2, master);
      } else {
        tone(n, 0.4, 0.25, 900, 180, 'sine', master);
      }
    },
    /* طيارة بتعدّي (قبل الضربة الجوية) */
    jet() {
      if (!ok()) return;
      const n = ac.currentTime,
        D = 2.4;
      const s = ac.createBufferSource();
      s.buffer = noiseB;
      s.loop = true;
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 1.4;
      f.frequency.setValueAtTime(260, n);
      f.frequency.exponentialRampToValueAtTime(1700, n + D * 0.5);
      f.frequency.exponentialRampToValueAtTime(240, n + D);
      const g = ac.createGain();
      g.gain.setValueAtTime(0, n);
      g.gain.linearRampToValueAtTime(0.5, n + D * 0.5);
      g.gain.linearRampToValueAtTime(0, n + D);
      let o = master;
      if (ac.createStereoPanner) {
        const p = ac.createStereoPanner();
        p.pan.setValueAtTime(-0.85, n);
        p.pan.linearRampToValueAtTime(0.85, n + D);
        p.connect(master);
        o = p;
      }
      s.connect(f);
      f.connect(g);
      g.connect(o);
      s.start(n, Math.random());
      s.stop(n + D + 0.05);
      tone(n, D, 0.22, 70, 110, 'sawtooth', o);
      const w = ac.createOscillator(),
        wg = ac.createGain();
      w.type = 'sine'; // صفير التوربين مع دوبلر نازل
      w.frequency.setValueAtTime(1500, n);
      w.frequency.setValueAtTime(1500, n + D * 0.48);
      w.frequency.exponentialRampToValueAtTime(950, n + D * 0.62);
      wg.gain.setValueAtTime(0, n);
      wg.gain.linearRampToValueAtTime(0.06, n + D * 0.48);
      wg.gain.linearRampToValueAtTime(0, n + D);
      w.connect(wg);
      wg.connect(o);
      w.start(n);
      w.stop(n + D + 0.05);
    },
    /* ميدالية جديدة: r = c عادية / r نادرة / g ذهبية / l أسطورية / t كأس */
    medal(r) {
      if (!ok()) return;
      const n = ac.currentTime;
      const S = {
        c: [[880]],
        r: [[660], [990]],
        g: [[523], [659], [784], [1047]],
        l: [[392], [523], [659], [784], [1047]],
        t: [[392], [523], [659], [784], [1047], [1319]],
      }[r] || [[880]];
      const gap = r == 'c' ? 0 : r == 'r' ? 0.12 : 0.1,
        big = r == 'l' || r == 't';
      S.forEach((f, i) => {
        tone(n + i * gap, big ? 0.5 : 0.3, big ? 0.28 : 0.24, f[0], f[0], 'triangle', master);
        tone(n + i * gap, big ? 0.5 : 0.3, 0.08, f[0] * 2, f[0] * 2, 'sine', master);
      });
      if (big) {
        const e = n + S.length * gap;
        [523, 659, 784].forEach((f) => tone(e, 1.1, 0.22, f, f, 'triangle', master));
        noise(n, 0.9, 0.12, 'bandpass', 3500, 6000, 2, master);
      }
      if (r == 't') {
        [262, 392].forEach((f) => tone(n + S.length * gap, 1.4, 0.25, f, f, 'sine', master));
        noise(n + 0.4, 1.2, 0.1, 'highpass', 5000, 0, 0.5, master);
      }
    },
    /* العلم / حدث إيجابي */
    cheer() {
      if (!ok()) return;
      const t = ac.currentTime;
      [523, 659, 784].forEach((f, i) => tone(t + i * 0.1, 0.25, 0.25, f, f, 'triangle', master));
    },
    /* العربية: أصوات إضافية بتتنده من game.js */
    thud(x, z) {
      thud(x, z);
    },
    door() {
      door();
    },
    /* تحديث الصوت الرئيسي لما اللاعب يغيّر الإعدادات */
    setVol() {
      if (master) master.gain.value = vol() * 0.8;
      API.setMusic();
    },
    setMusic() {
      if (musG) musG.gain.setTargetAtTime(mg(), ac.currentTime, 0.3);
    },
    setSoft() {
      if (lpmF) lpmF.frequency.setTargetAtTime(soft() ? 7200 : 11000, ac.currentTime, 0.1);
    },

    /* كل فريم: خطوات + نبض + العربيات (محرك/إطارات/صرير/نار) */
    tick(dt) {
      if (!ok()) return;
      dt = clamp(dt || 0.016, 0.004, 0.1);
      const run = typeof st !== 'undefined' && st == 'play' && !dead;
      // خطوات اللاعب حسب المسافة المقطوعة (بس على الأرض ومش في عربية)
      if (run && !vm) {
        const dx = API._px === undefined ? 0 : pos.x - API._px,
          dz = API._pz === undefined ? 0 : pos.z - API._pz,
          m = Math.hypot(dx, dz);
        if (m < 3 && (typeof jmpY == 'undefined' || jmpY <= 0.05)) {
          API._ds = (API._ds || 0) + m;
          const need = typeof crh !== 'undefined' && crh ? 1.6 : 2.2;
          if (API._ds > need) {
            API._ds = 0;
            API.step(!(typeof crh !== 'undefined' && crh));
          }
        }
      }
      API._px = pos.x;
      API._pz = pos.z;
      actv = Math.max(0, actv - dt * 0.14);
      if (pfF && (API._pt = (API._pt || 0) - dt) <= 0) {
        API._pt = 0.12;
        pfF.frequency.setTargetAtTime(900 + actv * 1500, ac.currentTime, 0.15);
      }
      if (run && typeof hp !== 'undefined' && hp < 35 && hp > 0) {
        API._hb = (API._hb || 0) - dt;
        if (API._hb <= 0) {
          API._hb = 0.95;
          API.beat();
        }
      }
      try {
        cars(dt);
      } catch (e) {}
    },
  };

  /* ---------- الخلفية: ريح خفيفة + بساط هادي (Am–F–C–G) ---------- */
  function startAmbient() {
    // ريح
    const s = ac.createBufferSource();
    s.buffer = noiseB;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    f.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.value = 0.045;
    const lfo = ac.createOscillator(),
      lg = ac.createGain();
    lfo.frequency.value = 0.07;
    lg.gain.value = 0.03;
    lfo.connect(lg);
    lg.connect(g.gain);
    lfo.start();
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start();
    // موسيقى
    musG = ac.createGain();
    musG.gain.value = mg();
    musG.connect(master);
    const pf = ac.createBiquadFilter();
    pf.type = 'lowpass';
    pf.frequency.value = 900;
    pf.connect(musG);
    pfF = pf;
    const CH = [
      [110, 164.8, 220, 261.6],
      [87.3, 130.8, 174.6, 220],
      [130.8, 196, 261.6, 329.6],
      [98, 146.8, 196, 246.9],
    ];
    const voicesO = [0, 1, 2, 3].map((i) => {
      const o = ac.createOscillator(),
        og = ac.createGain();
      o.type = i ? 'triangle' : 'sine';
      og.gain.value = i ? 0.02 : 0.05;
      o.frequency.value = CH[0][i];
      o.connect(og);
      og.connect(pf);
      o.start();
      return o;
    });
    let k = 0,
      beat = 0;
    // إيقاع الأكشن: كيك + بَم واطي بيشتغل لما القتال يسخن، وبيهدى لوحده
    setInterval(() => {
      if (!ac || ac.state !== 'running' || !mus() || act() === 0 || actv < 0.22) return;
      const T = ac.currentTime,
        a = actv * (act() == 2 ? 1 : 0.7);
      beat = (beat + 1) % 4;
      tone(T, 0.17, 0.34 * a, 105, 46, 'sine', musG);
      noise(T, 0.012, 0.1 * a, 'lowpass', 1800, 0, 0.5, musG);
      if (beat == 2 && a > 0.45) {
        tone(T + 0.24, 0.1, 0.2 * a, 90, 50, 'sine', musG);
      }
    }, 250);
    setInterval(() => {
      if (!ac || ac.state !== 'running') return;
      k = (k + 1) % 4;
      voicesO.forEach((o, i) => o.frequency.setTargetAtTime(CH[k][i], ac.currentTime, 1.6));
    }, 8000);
  }

  window.SFX = API;
})();
