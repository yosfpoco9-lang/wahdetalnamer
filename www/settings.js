// الإعدادات (حساسية اللمس، وضع اليد الشمال، صعوبة البوتات) + إحصائيات وتقدم اللاعب.
// كله بيتحفظ في الجهاز (localStorage) وبيتحمّل قبل game.js. لو التخزين مش متاح اللعبة بتشتغل عادي بالقيم الافتراضية.
const CFG = (function () {
  const KEY = 'tu_cfg_v1';
  // hp = صحة البوت، dmg = ضرره، cd = زمن بين طلقاته، acc = احتمال الإصابة، spd = سرعته
  const DIFF = {
    easy: { n: 'سهل', hp: 0.8, dmg: 0.6, cd: 1.5, acc: 0.6, spd: 0.85 },
    normal: { n: 'عادي', hp: 1, dmg: 1, cd: 1, acc: 1, spd: 1 },
    hard: { n: 'صعب', hp: 1.35, dmg: 1.3, cd: 0.75, acc: 1.2, spd: 1.1 },
  };
  const QS = ['auto', 'low', 'med', 'high']; // جودة الرسوميات: تلقائي حسب الجهاز أو يدوي
  // pr=نسبة البكسل · sh=الضلال (0 مقفول،1 عادي،2 ناعم) · ms=دقة خريطة الضلال · sr=نصف قطر الضلال بالمتر · aa=تنعيم الحواف
  // an=anisotropy · bm=bump على الأرضيات · ds=عدد ذرات الغبار · hl=لمبات الحظيرة · sf=معامل تفاصيل المجسمات · ct/dt=حجم تكستشر الأرضية/البقع
  const QP = {
    low: { pr: 1, sh: 0, ms: 512, sr: 40, aa: 0, an: 1, bm: 0, ds: 50, hl: 2, sf: 0.6, ct: 256, dt: 512 },
    med: { pr: 1.5, sh: 1, ms: 1024, sr: 32, aa: 1, an: 2, bm: 1, ds: 100, hl: 4, sf: 0.85, ct: 512, dt: 1024 },
    high: { pr: 2, sh: 2, ms: 2048, sr: 40, aa: 1, an: 4, bm: 1, ds: 140, hl: 99, sf: 1, ct: 512, dt: 1024 },
  };
  function autoQ() {
    if (typeof navigator === 'undefined') return 'high';
    const ua = navigator.userAgent || '',
      sc = typeof screen !== 'undefined' ? Math.min(screen.width, screen.height) : 9999;
    const mob = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (navigator.maxTouchPoints > 1 && sc < 900);
    if (!mob) return 'high';
    const mem = navigator.deviceMemory || 4,
      cr = navigator.hardwareConcurrency || 4;
    // الآيفون مش بيعرّف deviceMemory، فنعتبره متوسط-خفيف: ظلال خفيفة وpixelRatio 1
    if (/iPhone|iPad|iPod/i.test(ua) && !navigator.deviceMemory) return 'low';
    return mem <= 3 || cr <= 4 ? 'low' : 'med';
  }
  const c = {
    sens: 1,
    zs: 1,
    aim: 1,
    lh: 0,
    fj: 0,
    diff: 'normal',
    q: 'auto',
    vol: 0.8,
    mus: 1,
    mv: 0.7,
    eng: 1,
    soft: 1,
    act: 2,
  }; // zs = حساسية التقريب · aim = مساعدة التصويب (0 مقفول، 1 خفيفة، 2 قوية)
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (typeof s.sens === 'number' && s.sens >= 0.4 && s.sens <= 2.5) c.sens = s.sens;
    if (typeof s.zs === 'number' && s.zs >= 0.4 && s.zs <= 2.5) c.zs = s.zs;
    if (s.aim === 0 || s.aim === 1 || s.aim === 2) c.aim = s.aim;
    if (s.lh) c.lh = 1;
    if (s.fj) c.fj = 1;
    if (typeof s.vol === 'number' && s.vol >= 0 && s.vol <= 1) c.vol = s.vol;
    if (s.mus === 0) c.mus = 0;
    if (typeof s.mv === 'number' && s.mv >= 0 && s.mv <= 1) c.mv = s.mv;
    if (s.eng === 0 || s.eng === 1 || s.eng === 2) c.eng = s.eng;
    if (s.soft === 0) c.soft = 0;
    if (s.act === 0 || s.act === 1 || s.act === 2) c.act = s.act;
    if (DIFF[s.diff]) c.diff = s.diff;
    if (QS.indexOf(s.q) >= 0) c.q = s.q;
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(c));
    } catch (e) {}
  };
  const apply = () => document.body.classList.toggle('lh', !!c.lh);
  apply();
  return {
    get sens() {
      return c.sens;
    },
    get zs() {
      return c.zs;
    },
    get aim() {
      return c.aim;
    },
    get lh() {
      return c.lh;
    },
    get fj() {
      return c.fj;
    },
    get vol() {
      return c.vol;
    },
    get mus() {
      return c.mus;
    },
    get mv() {
      return c.mv;
    },
    get eng() {
      return c.eng;
    },
    get soft() {
      return c.soft;
    },
    get act() {
      return c.act;
    },
    get df() {
      return DIFF[c.diff];
    },
    get diff() {
      return c.diff;
    },
    get q() {
      return c.q;
    },
    get qk() {
      return c.q === 'auto' ? autoQ() : c.q;
    },
    get qp() {
      return QP[this.qk] || QP.med;
    },
    DIFF,
    set(k, v) {
      c[k] = v;
      save();
      apply();
    },
  };
})();

// اسم اللاعب: نفس مفتاح اسم اللعب على الشبكة (tu_name) عشان الاثنين يبقوا واحد.
const PName = (function () {
  const KEY = 'tu_name';
  const clean = (v) =>
    String(v || '')
      .replace(/[<>&"'`]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 14);
  let n = '';
  try {
    n = clean(localStorage.getItem(KEY));
  } catch (e) {}
  if (n === 'أنت') n = '';
  return {
    get() {
      return n;
    },
    set(v) {
      v = clean(v);
      n = v === 'أنت' ? '' : v;
      try {
        n ? localStorage.setItem(KEY, n) : localStorage.removeItem(KEY);
      } catch (e) {}
      return n;
    },
  };
})();

const Prog = (function () {
  const KEY = 'tu_stats_v1';
  const Z = { games: 0, wins: 0, losses: 0, draws: 0, kills: 0, deaths: 0, xp: 0, bestKills: 0, bestWave: 0 };
  let s = Object.assign({}, Z);
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k in Z) if (typeof o[k] === 'number' && isFinite(o[k]) && o[k] >= 0) s[k] = o[k];
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {}
  };
  const level = () => (typeof Shop != 'undefined' ? Shop.level(s.xp) : Math.floor(Math.sqrt(s.xp / 100)) + 1);
  // كل زيادة XP بتعدّي من هنا عشان المتجر يدّي العملات ومكافآت اللفلات
  const gain = (n) => {
    const o = s.xp;
    s.xp += n;
    if (typeof Shop != 'undefined') Shop.onGain(n, o, s.xp);
  };
  if (typeof Shop != 'undefined') Shop.init(s.xp);
  return {
    get s() {
      return s;
    },
    level,
    // نهاية جولة فرق/علم: A فريقي، B الخصم
    match(A, B, k, d, xp) {
      s.games++;
      s.kills += k;
      s.deaths += d;
      s.bestKills = Math.max(s.bestKills, k);
      if (A > B) {
        s.wins++;
        xp += 50;
      } else if (A < B) {
        s.losses++;
        xp += 15;
      } else {
        s.draws++;
        xp += 25;
      }
      gain(xp);
      save();
    },
    // نهاية وضع الموجات
    waves(wave, k, xp) {
      s.games++;
      s.kills += k;
      s.deaths++;
      s.bestWave = Math.max(s.bestWave, wave);
      s.bestKills = Math.max(s.bestKills, k);
      gain(xp + wave * 20);
      save();
    },
    addXp(n) {
      if (n > 0 && isFinite(n)) {
        gain(n);
        save();
      }
    }, // مكافآت الميداليات
    reset() {
      s = Object.assign({}, Z);
      save();
      if (typeof Shop != 'undefined') Shop.reset();
    },
  };
})();
if (typeof Shop != 'undefined') Shop.decorate(); // بعد ما Prog يجهز (اللفل بيتحسب منه)

(function () {
  const $ = (i) => document.getElementById(i);
  if (!$('cfg')) return;
  function render() {
    if (document.activeElement !== $('cfg-name')) $('cfg-name').value = PName.get();
    $('cfg-sens').value = CFG.sens;
    $('cfg-sens-v').textContent = '×' + CFG.sens.toFixed(1);
    if ($('cfg-zs')) {
      $('cfg-zs').value = CFG.zs;
      $('cfg-zs-v').textContent = '×' + CFG.zs.toFixed(1);
    }
    document.querySelectorAll('#cfg-aim [data-a]').forEach((b) => b.classList.toggle('on', +b.dataset.a === CFG.aim));
    $('cfg-vol').value = CFG.vol;
    $('cfg-vol-v').textContent = Math.round(CFG.vol * 100) + '%';
    $('cfg-mus').classList.toggle('on', !!CFG.mus);
    $('cfg-mus').textContent = CFG.mus ? 'شغّالة' : 'مقفولة';
    if ($('cfg-mv')) {
      $('cfg-mv').value = CFG.mv;
      $('cfg-mv-v').textContent = Math.round(CFG.mv * 100) + '%';
    }
    document.querySelectorAll('#cfg-eng [data-e]').forEach((b) => b.classList.toggle('on', +b.dataset.e === CFG.eng));
    document.querySelectorAll('#cfg-act [data-k]').forEach((b) => b.classList.toggle('on', +b.dataset.k === CFG.act));
    if ($('cfg-soft')) {
      $('cfg-soft').classList.toggle('on', !!CFG.soft);
      $('cfg-soft').textContent = CFG.soft ? 'شغّال: أصوات أهدى وأنعم' : 'مقفول: صوت كامل';
    }
    $('cfg-fj').classList.toggle('on', !!CFG.fj);
    $('cfg-fj').textContent = CFG.fj ? 'ثابتة: ظاهرة دايماً في مكان واحد' : 'متحركة: بتظهر مكان ما تلمس';
    $('cfg-lh').classList.toggle('on', !!CFG.lh);
    $('cfg-lh').textContent = CFG.lh ? 'شغّال: الحركة يمين والتصويب شمال' : 'مقفول';
    document.querySelectorAll('#cfg-diff [data-d]').forEach((b) => b.classList.toggle('on', b.dataset.d === CFG.diff));
    document.querySelectorAll('#cfg-q [data-q]').forEach((b) => b.classList.toggle('on', b.dataset.q === CFG.q));
    const s = Prog.s,
      kd = s.deaths ? (s.kills / s.deaths).toFixed(2) : s.kills.toFixed(0);
    $('cfg-stats').innerHTML = [
      ['المستوى', Prog.level()],
      ['نقاط الخبرة', s.xp],
      ['المعارك', s.games],
      ['فوز / تعادل / خسارة', s.wins + ' / ' + s.draws + ' / ' + s.losses],
      ['القتلى', s.kills],
      ['الموت', s.deaths],
      ['معدل القتل/الموت', kd],
      ['أكثر قتلى في جولة', s.bestKills],
      ['أعلى موجة', s.bestWave],
    ]
      .map((r) => '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>')
      .join('');
  }
  $('cfg-open').addEventListener('click', () => {
    render();
    $('cfg').classList.remove('hidden');
  });
  $('cfg-back').addEventListener('click', () => {
    PName.set($('cfg-name').value);
    $('cfg').classList.add('hidden');
  });
  $('cfg-name').addEventListener('input', (e) => {
    PName.set(e.target.value);
    if (typeof Shop != 'undefined') Shop.decorate();
  });
  $('cfg-name').addEventListener('change', () => {
    $('cfg-name').value = PName.get();
  });
  $('cfg-sens').addEventListener('input', (e) => {
    CFG.set('sens', Math.round(+e.target.value * 10) / 10);
    render();
  });
  if ($('cfg-zs'))
    $('cfg-zs').addEventListener('input', (e) => {
      CFG.set('zs', Math.round(+e.target.value * 10) / 10);
      render();
    });
  document.querySelectorAll('#cfg-aim [data-a]').forEach((b) =>
    b.addEventListener('click', () => {
      CFG.set('aim', +b.dataset.a);
      render();
    }),
  );
  $('cfg-vol').addEventListener('input', (e) => {
    CFG.set('vol', Math.round(+e.target.value * 20) / 20);
    if (window.SFX) SFX.setVol();
    render();
  });
  $('cfg-mus').addEventListener('click', () => {
    CFG.set('mus', CFG.mus ? 0 : 1);
    if (window.SFX) SFX.setMusic();
    render();
  });
  if ($('cfg-mv'))
    $('cfg-mv').addEventListener('input', (e) => {
      CFG.set('mv', Math.round(+e.target.value * 20) / 20);
      if (window.SFX) SFX.setMusic();
      render();
    });
  document.querySelectorAll('#cfg-eng [data-e]').forEach((b) =>
    b.addEventListener('click', () => {
      CFG.set('eng', +b.dataset.e);
      render();
    }),
  );
  document.querySelectorAll('#cfg-act [data-k]').forEach((b) =>
    b.addEventListener('click', () => {
      CFG.set('act', +b.dataset.k);
      render();
    }),
  );
  if ($('cfg-soft'))
    $('cfg-soft').addEventListener('click', () => {
      CFG.set('soft', CFG.soft ? 0 : 1);
      if (window.SFX) SFX.setSoft();
      render();
    });
  $('cfg-fj').addEventListener('click', () => {
    CFG.set('fj', CFG.fj ? 0 : 1);
    render();
  });
  $('cfg-lh').addEventListener('click', () => {
    CFG.set('lh', CFG.lh ? 0 : 1);
    render();
  });
  document.querySelectorAll('#cfg-diff [data-d]').forEach((b) =>
    b.addEventListener('click', () => {
      CFG.set('diff', b.dataset.d);
      render();
    }),
  );
  document.querySelectorAll('#cfg-q [data-q]').forEach((b) =>
    b.addEventListener('click', () => {
      CFG.set('q', b.dataset.q);
      if (window.applyQuality) window.applyQuality();
      render();
    }),
  );
  $('cfg-reset').addEventListener('click', () => {
    if (confirm('مسح كل الإحصائيات والتقدم؟')) {
      Prog.reset();
      render();
    }
  });
})();
