/* sfx.js — الصوت: كله متولّد بـ WebAudio (من غير ملفات صوت)، فمفيش تحميل ولا حجم زيادة.
   بيتحمّل بعد game.js. أي استدعاء قبل أول لمسة من اللاعب بيتجاهل (المتصفح بيمنع الصوت قبل التفاعل).
   الأصوات الموضعية (طلقات البوتات، الانفجارات) بتتظبط حسب المسافة واتجاه اللاعب (pan يمين/شمال + فلتر للبعيد).
   الإعدادات: CFG.vol (0..1) و CFG.mus (موسيقى الخلفية شغالة/لأ). */
(function () {
  'use strict';
  let ac = null, master = null, musG = null, noiseB = null, started = false, voices = 0, vt = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const vol = () => (typeof CFG !== 'undefined' && typeof CFG.vol === 'number') ? CFG.vol : .8;
  const mus = () => !(typeof CFG !== 'undefined' && CFG.mus === 0);

  /* ---------- تهيئة (بعد أول لمسة) ---------- */
  function init() {
    if (ac) return ac.state === 'suspended' ? (ac.resume(), ac) : ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain(); master.gain.value = vol();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;     // عشان الانفجار والطلق ما يعمّلوش تشويه
      master.connect(comp); comp.connect(ac.destination);
      noiseB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      startAmbient();
    } catch (e) { ac = null }
    return ac;
  }
  const ok = () => ac && ac.state === 'running';
  ['pointerdown', 'touchstart', 'keydown', 'mousedown'].forEach(n => addEventListener(n, () => { if (!started) started = true; init() }, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume() });

  /* ---------- لبنات الصوت ---------- */
  function out(pan, extra) {            // نقطة خروج: pan اختياري
    let node = master;
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(master); node = p }
    return node;
  }
  // فرقعة ضوضاء بفلتر وغلاف
  function noise(t, dur, g, type, f0, f1, q, dest) {
    const s = ac.createBufferSource(); s.buffer = noiseB; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); f.Q.value = q || .7;
    const e = ac.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .004); e.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(f); f.connect(e); e.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur + .05);
  }
  // نغمة بتنزل في التردد (دوبّة/نبضة)
  function tone(t, dur, g, f0, f1, type, dest) {
    const o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const e = ac.createGain(); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(e); e.connect(dest); o.start(t); o.stop(t + dur + .02);
  }
  // حدّ أقصى للأصوات المتزامنة (حماية للموبايلات الضعيفة)
  function budget(n) { const now = ac.currentTime; if (now - vt > .12) { vt = now; voices = 0 } return ++voices <= n }

  /* ---------- أصوات الأسلحة: [مدة الضوضاء، كسب، فلتر، تردد الدوبّة العالي، الواطي، كسب الدوبّة، ذيل] ---------- */
  const GUN = [
    /* 0 رشاش   */ { n: .10, g: .55, lp: 4200, t0: 150, t1: 55, tg: .5, tail: 0 },
    /* 1 قناصة  */ { n: .30, g: .8, lp: 3000, t0: 95, t1: 32, tg: .9, tail: .55 },
    /* 2 مسدس   */ { n: .075, g: .5, lp: 5200, t0: 190, t1: 80, tg: .4, tail: .15 },
    /* 3 شوزن   */ { n: .24, g: .85, lp: 2300, t0: 100, t1: 38, tg: .85, tail: .25 },
    /* 4 خفيف   */ { n: .08, g: .5, lp: 3600, t0: 125, t1: 50, tg: .55, tail: 0 },
    /* 5 صاروخ  */ { n: .55, g: .55, lp: 1800, t0: 85, t1: 30, tg: .7, tail: .4, sweep: 1 },
    /* 6 تسلا (بيتعمل بـ zap) */ { n: .12, g: .5, lp: 6000, t0: 200, t1: 90, tg: .4, tail: 0 },
    /* 7 جاذبية (بيتعمل بـ whoom) */ { n: .2, g: .5, lp: 900, t0: 120, t1: 40, tg: .6, tail: 0 },
    /* 8 ريفولفر .357 */ { n: .22, g: .95, lp: 2600, t0: 92, t1: 30, tg: 1, tail: .5 },
    /* 9 رشاش العربية */ { n: .11, g: .6, lp: 3000, t0: 105, t1: 42, tg: .65, tail: 0 },
  ];
  function gun(i, v, pan, far) {            // far: 0 قريب .. 1 بعيد (بيقفل الفلتر ويشيل الدوبّة)
    const p = GUN[i] || GUN[0], t = ac.currentTime, d = out(pan), lp = p.lp * (1 - .7 * far);
    const jit = R(.92, 1.08);
    noise(t, p.n, p.g * v, 'lowpass', lp * jit, p.sweep ? lp * .15 : lp * .4, .6, d);
    noise(t, .018, p.g * v * .9, 'highpass', 1800, 0, .5, d);                    // "طقّة" أول الطلقة
    if (!far || far < .6) tone(t, .13, p.tg * v * (1 - far), p.t0 * jit, p.t1, 'sine', d);
    if (p.tail) noise(t + .035, .45, p.tail * v * (1 - far * .5), 'lowpass', 900, 220, .5, d);   // صدى بعيد
  }
  function zap() {                          // مدفع تسلا: طقّة كهربا + صفير نازل
    const t = ac.currentTime;
    tone(t, .22, .5, 2400, 260, 'sawtooth', master); tone(t, .12, .3, 180, 60, 'square', master);
    noise(t, .18, .45, 'highpass', 3000, 6000, .8, master); tone(t + .05, .15, .25, 1400, 200, 'sawtooth', master);
  }
  function whoom() {                        // قاذف الجاذبية: دوّة واطية + شفط
    const t = ac.currentTime;
    tone(t, .4, .6, 320, 45, 'sine', master); noise(t, .25, .35, 'lowpass', 1200, 200, .6, master); tone(t + .1, .3, .2, 90, 400, 'triangle', master);
  }
  function relPan(x, z) {                   // اتجاه ومسافة مصدر الصوت بالنسبة للاعب
    const dx = x - pos.x, dz = z - pos.z, d = Math.hypot(dx, dz) || 1;
    return { d, pan: (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d };
  }

  const API = {
    /* طلقة اللاعب أو رشاش العربية */
    shot(i) { if (!ok()) return; if (i === 6) return zap(); if (i === 7) return whoom(); gun(i, 1, 0, 0) },
    /* طلقة بوت/زميل — بتتأثر بالمسافة */
    foeShot(x, z) {
      if (!ok() || !budget(5)) return;
      const r = relPan(x, z), g = 1 / (1 + r.d / 14);
      if (g < .05) return;
      gun(0, .75 * g + .05, r.pan * .9, Math.min(1, r.d / 70));
    },
    /* إصابة عدو: علامة على الصوت */
    hit(head) {
      if (!ok()) return; const t = ac.currentTime;
      tone(t, .045, .35, head ? 2900 : 1900, head ? 2600 : 1500, 'square', master);
      if (head) tone(t + .05, .09, .3, 3900, 3500, 'sine', master);
    },
    /* قتل */
    kill() {
      if (!ok()) return; const t = ac.currentTime;
      tone(t, .16, .45, 220, 90, 'triangle', master); tone(t + .06, .22, .22, 1320, 1320, 'sine', master); tone(t + .12, .3, .2, 1760, 1760, 'sine', master);
    },
    /* اللاعب اتصاب */
    hurt() {
      if (!ok() || !budget(3)) return; const t = ac.currentTime;
      tone(t, .2, .55, 130, 50, 'sine', master); noise(t, .12, .3, 'lowpass', 1200, 400, .6, master);
    },
    /* نبض قلب لما الصحة تقل */
    beat() { if (!ok()) return; const t = ac.currentTime; tone(t, .12, .5, 62, 40, 'sine', master); tone(t + .17, .1, .35, 55, 38, 'sine', master) },
    /* انفجار: x,z مكانه */
    boom(x, z) {
      if (!ok()) return; const t = ac.currentTime, r = relPan(x, z), g = Math.max(.12, 1 / (1 + r.d / 25)), far = Math.min(1, r.d / 90), d = out(r.pan * .8);
      noise(t, 1.1, .95 * g, 'lowpass', 2200 * (1 - .6 * far), 90, .6, d);
      noise(t, .06, .7 * g, 'highpass', 1500, 0, .5, d);
      tone(t, .8, 1 * g, 70, 24, 'sine', d);
      noise(t + .12, 1.6, .35 * g, 'lowpass', 500, 80, .5, d);
    },
    /* رمي قنبلة */
    pin() { if (!ok()) return; const t = ac.currentTime; noise(t, .03, .4, 'bandpass', 3400, 0, 4, master); noise(t + .12, .04, .35, 'bandpass', 2200, 0, 4, master) },
    /* تعمير: dur مدة التعمير */
    reload(dur) {
      if (!ok()) return; const t = ac.currentTime, d = Math.max(.8, dur || 1.5), k = (dt, f, g) => { noise(t + dt, .035, g, 'bandpass', f, 0, 5, master); tone(t + dt, .05, g * .6, 220, 120, 'square', master) };
      k(.18 * d, 1800, .35); k(.62 * d, 2600, .4); k(d - .12, 1400, .5);
    },
    /* تبديل سلاح */
    swap() { if (!ok()) return; const t = ac.currentTime; noise(t, .06, .25, 'bandpass', 1500, 600, 2, master); noise(t + .08, .03, .3, 'bandpass', 2600, 0, 5, master) },
    /* أخد ذخيرة */
    pickup() { if (!ok()) return; const t = ac.currentTime; tone(t, .09, .3, 660, 660, 'sine', master); tone(t + .08, .14, .3, 990, 990, 'sine', master) },
    /* خطوة: s=1 جري */
    step(s) {
      if (!ok()) return; const t = ac.currentTime;
      noise(t, .07, (s ? .16 : .09) * R(.8, 1.2), 'bandpass', R(180, 320), 0, 1.2, master); tone(t, .06, .1, 90, 50, 'sine', master);
    },
    /* سلسلة قتل: t = shield / strike / support */
    streak(t) {
      if (!ok()) return; const n = ac.currentTime, N = t == 'strike' ? [392, 523, 659, 784] : t == 'support' ? [523, 659, 784, 1047] : [440, 554, 659];
      N.forEach((f, i) => { tone(n + i * .09, .28, .22, f, f, 'triangle', master); tone(n + i * .09, .28, .08, f * 2, f * 2, 'sine', master) });
      noise(n, .05, .25, 'bandpass', 2800, 0, 3, master);
    },
    /* درع شغّال (on=1) / خلص (on=0) */
    power(on) {
      if (!ok()) return; const n = ac.currentTime;
      if (on) { tone(n, .45, .3, 260, 1100, 'sine', master); noise(n, .3, .18, 'bandpass', 1800, 4000, 2, master) }
      else { tone(n, .4, .25, 900, 180, 'sine', master) }
    },
    /* طيارة بتعدّي (قبل الضربة الجوية) */
    jet() {
      if (!ok()) return; const n = ac.currentTime, D = 2.4;
      const s = ac.createBufferSource(); s.buffer = noiseB; s.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(260, n); f.frequency.exponentialRampToValueAtTime(1700, n + D * .5); f.frequency.exponentialRampToValueAtTime(240, n + D);
      const g = ac.createGain(); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.5, n + D * .5); g.gain.linearRampToValueAtTime(0, n + D);
      let o = master;
      if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.setValueAtTime(-.85, n); p.pan.linearRampToValueAtTime(.85, n + D); p.connect(master); o = p }
      s.connect(f); f.connect(g); g.connect(o); s.start(n, Math.random()); s.stop(n + D + .05);
      tone(n, D, .22, 70, 110, 'sawtooth', o);
    },
    /* ميدالية جديدة: r = c عادية / r نادرة / g ذهبية / l أسطورية / t كأس */
    medal(r) {
      if (!ok()) return; const n = ac.currentTime;
      const S = { c: [[880]], r: [[660], [990]], g: [[523], [659], [784], [1047]], l: [[392], [523], [659], [784], [1047]], t: [[392], [523], [659], [784], [1047], [1319]] }[r] || [[880]];
      const gap = r == 'c' ? 0 : r == 'r' ? .12 : .1, big = r == 'l' || r == 't';
      S.forEach((f, i) => { tone(n + i * gap, big ? .5 : .3, big ? .28 : .24, f[0], f[0], 'triangle', master); tone(n + i * gap, big ? .5 : .3, .08, f[0] * 2, f[0] * 2, 'sine', master) });
      if (big) { const e = n + S.length * gap; [523, 659, 784].forEach((f) => tone(e, 1.1, .22, f, f, 'triangle', master)); noise(n, .9, .12, 'bandpass', 3500, 6000, 2, master) }
      if (r == 't') { [262, 392].forEach((f) => tone(n + S.length * gap, 1.4, .25, f, f, 'sine', master)); noise(n + .4, 1.2, .1, 'highpass', 5000, 0, .5, master) }
    },
    /* العلم / حدث إيجابي */
    cheer() { if (!ok()) return; const t = ac.currentTime;[523, 659, 784].forEach((f, i) => tone(t + i * .1, .25, .25, f, f, 'triangle', master)) },
    /* تحديث الصوت الرئيسي لما اللاعب يغيّر الإعدادات */
    setVol() { if (master) master.gain.value = vol(); API.setMusic() },
    setMusic() { if (musG) musG.gain.setTargetAtTime(mus() ? .5 : 0, ac.currentTime, .3) },

    /* كل فريم: خطوات + نبض + محرك العربية */
    tick(dt) {
      if (!ok()) return;
      const run = typeof st !== 'undefined' && st == 'play' && !dead;
      // خطوات اللاعب حسب المسافة المقطوعة (بس على الأرض ومش في عربية)
      if (run && !vm) {
        const dx = API._px === undefined ? 0 : pos.x - API._px, dz = API._pz === undefined ? 0 : pos.z - API._pz, m = Math.hypot(dx, dz);
        if (m < 3 && (typeof jmpY == 'undefined' || jmpY <= .05)) { API._ds = (API._ds || 0) + m; const need = (typeof crh !== 'undefined' && crh) ? 1.6 : 2.2; if (API._ds > need) { API._ds = 0; API.step(!(typeof crh !== 'undefined' && crh)) } }
      }
      API._px = pos.x; API._pz = pos.z;
      if (run && typeof hp !== 'undefined' && hp < 35 && hp > 0) { API._hb = (API._hb || 0) - dt; if (API._hb <= 0) { API._hb = .95; API.beat() } }
      // محرك العربية
      const drive = run && vm && vm.mode == 'drive';
      if (drive && !API._eng) {
        const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
        o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0;
        o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start(); API._eng = { o, o2, g, f };
      }
      const E = API._eng;
      if (E) {
        const sp = drive ? Math.min(1, Math.abs(vm.v.sp) / 14) : 0;
        E.o.frequency.setTargetAtTime(38 + sp * 70, ac.currentTime, .1); E.o2.frequency.setTargetAtTime(19 + sp * 35, ac.currentTime, .1);
        E.f.frequency.setTargetAtTime(260 + sp * 700, ac.currentTime, .1); E.g.gain.setTargetAtTime(drive ? .09 + sp * .08 : 0, ac.currentTime, .15);
        if (!drive && E.g.gain.value < .002) { E.o.stop(); E.o2.stop(); API._eng = null }
      }
    },
  };

  /* ---------- الخلفية: ريح خفيفة + بساط هادي (Am–F–C–G) ---------- */
  function startAmbient() {
    const t = ac.currentTime;
    // ريح
    const s = ac.createBufferSource(); s.buffer = noiseB; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = .8;
    const g = ac.createGain(); g.gain.value = .045;
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .07; lg.gain.value = .03; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    s.connect(f); f.connect(g); g.connect(master); s.start();
    // موسيقى
    musG = ac.createGain(); musG.gain.value = mus() ? .5 : 0; musG.connect(master);
    const pf = ac.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 900; pf.connect(musG);
    const CH = [[110, 164.8, 220, 261.6], [87.3, 130.8, 174.6, 220], [130.8, 196, 261.6, 329.6], [98, 146.8, 196, 246.9]];
    const voicesO = [0, 1, 2, 3].map(i => { const o = ac.createOscillator(), og = ac.createGain(); o.type = i ? 'triangle' : 'sine'; og.gain.value = i ? .02 : .05; o.frequency.value = CH[0][i]; o.connect(og); og.connect(pf); o.start(); return o });
    let k = 0;
    setInterval(() => { if (!ac || ac.state !== 'running') return; k = (k + 1) % 4; voicesO.forEach((o, i) => o.frequency.setTargetAtTime(CH[k][i], ac.currentTime, 1.6)) }, 8000);
  }

  window.SFX = API;
})();
