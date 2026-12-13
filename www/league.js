/* league.js — دوري الأونلاين 🏆
   · كؤوس الدوري بتتحسب في آخر كل مباراة أونلاين بس (مش اللعب العادي ولا الواي فاي).
   · الفوز = +WIN_CUPS (10). الأداء بيزوّد لحد PERF_MAX (20). أقصى حاجة في المباراة الواحدة MAX_PER_MATCH (30).
   · الخسارة أو التعادل: مفيش مكافأة فوز، بس الأداء بيدّيك كؤوس. الكؤوس عمرها ما بتنقص.
   · الأداء = قتلات (نص كأس لكل قتلة لحد 10) + نضافة K/D (لحد 4) + أكتر قاتل في المباراة (4) + استيلاء على العلم (2 لكل واحد لحد 4).
   · مضاد للتحايل: لازم فيه لاعب في الفريق التاني، ولازم تكون لعبت MIN_SEC ثانية على الأقل من الجولة.
   · الدرجات (TIERS) بتتحدد بإجمالي الكؤوس. التخزين: localStorage (tu_league_v1) على الجهاز.
   ملاحظة: التخزين محلي، يعني مفيش لوحة صدارة عالمية (دي محتاجة سيرفر). */
const League = (function () {
  'use strict';
  const KEY = 'tu_league_v1';
  const WIN_CUPS = 10,
    PERF_MAX = 20,
    MAX_PER_MATCH = 30,
    MIN_SEC = 60;
  // [الاسم، الكؤوس المطلوبة]
  const TIERS = [
    ['برونز', 0],
    ['فضة', 100],
    ['ذهب', 300],
    ['بلاتين', 600],
    ['ماس', 1000],
    ['نخبة النمور', 1800],
    ['النمر الأسطوري', 3000],
  ];
  const tierIdx = (c) => {
    let i = 0;
    while (i + 1 < TIERS.length && c >= TIERS[i + 1][1]) i++;
    return i;
  };

  let S = { cups: 0, matches: 0, wins: 0, best: 0, last: null };
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && typeof o == 'object') {
      for (const k of ['cups', 'matches', 'wins', 'best']) if (typeof o[k] == 'number' && isFinite(o[k]) && o[k] >= 0) S[k] = Math.floor(o[k]);
      if (o.last && typeof o.last == 'object') S.last = o.last;
    }
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  };

  /* ---------- حساب كؤوس مباراة (دالة صافية) ----------
     m = { win:boolean, k:قتلات, d:موتات, top:هل أنا أكتر قاتل في المباراة, caps:استيلاءات العلم } */
  function calc(m) {
    const k = Math.max(0, m.k | 0),
      d = Math.max(0, m.d | 0),
      caps = Math.max(0, m.caps | 0);
    const parts = [];
    const kk = Math.min(10, Math.floor(k / 2));
    if (kk) parts.push(['قتلات', kk]);
    let kd = 0;
    if (k >= 3) kd = d === 0 ? 4 : k / d >= 2 ? 3 : k / d >= 1 ? 2 : 0;
    if (kd) parts.push(['نضافة', kd]);
    if (m.top && k >= 3) parts.push(['الأكتر قتلًا', 4]);
    const ob = Math.min(4, caps * 2);
    if (ob) parts.push(['علم', ob]);
    let perf = Math.min(PERF_MAX, parts.reduce((s, p) => s + p[1], 0));
    const win = m.win ? WIN_CUPS : 0;
    const total = Math.min(MAX_PER_MATCH, perf + win);
    return { perf, win, total, parts };
  }

  // بيتنده عند نهاية مباراة أونلاين. بيرجّع { ok, total, ... } للعرض
  function award(m) {
    if (m.opp === false) return { ok: false, why: 'مفيش خصم في الغرفة، مفيش كؤوس' };
    if (m.sec !== undefined && m.sec < MIN_SEC) return { ok: false, why: 'لازم تلعب دقيقة على الأقل من الجولة' };
    const r = calc(m);
    const before = S.cups,
      t0 = tierIdx(before);
    S.cups += r.total;
    S.matches++;
    if (m.win) S.wins++;
    if (r.total > S.best) S.best = r.total;
    S.last = { total: r.total, win: !!m.win, k: m.k | 0, d: m.d | 0, t: Date.now() };
    save();
    const t1 = tierIdx(S.cups);
    return Object.assign({ ok: true, cups: S.cups, tier: TIERS[t1][0], promoted: t1 > t0 }, r);
  }

  /* ---------- الجولة الحالية ---------- */
  let t0 = 0;
  const start = () => (t0 = Date.now());
  const secs = () => (t0 ? (Date.now() - t0) / 1000 : 0);

  /* ---------- الشاشة ---------- */
  function render() {
    const sec = document.getElementById('lg');
    if (!sec) return;
    const i = tierIdx(S.cups),
      nx = TIERS[i + 1];
    const pct = nx ? Math.round(((S.cups - TIERS[i][1]) / (nx[1] - TIERS[i][1])) * 100) : 100;
    sec.querySelector('#lg-sum').textContent = '🏆 ' + S.cups;
    sec.querySelector('#lg-body').innerHTML =
      '<div class="medc r-l ok"><i>🏆</i><div><b>' +
      TIERS[i][0] +
      '</b><small>' +
      S.cups +
      ' كأس</small><div class="medp"><u style="width:' +
      pct +
      '%"></u></div><span>' +
      (nx ? 'باقي ' + (nx[1] - S.cups) + ' كأس لدرجة ' + nx[0] : 'وصلت لأعلى درجة ✨') +
      '</span></div></div>' +
      '<div class="medc r-c"><i>📊</i><div><b>إحصائيات الدوري</b><small>' +
      S.matches +
      ' مباراة · ' +
      S.wins +
      ' فوز · أعلى مباراة ' +
      S.best +
      ' 🏆</small>' +
      (S.last ? '<span>آخر مباراة: ' + (S.last.win ? 'فوز' : 'مفيش فوز') + ' · ' + S.last.k + ' قتل / ' + S.last.d + ' موت · +' + S.last.total + ' 🏆</span>' : '') +
      '</div></div>' +
      '<div class="medc r-c"><i>ℹ️</i><div><b>إزاي تكسب كؤوس؟</b><small>أونلاين بس</small><span>فوز فريقك = +' +
      WIN_CUPS +
      ' · الأداء لحد +' +
      PERF_MAX +
      ' (قتلات، نضافة، الأكتر قتلًا، علم) · أقصى حاجة ' +
      MAX_PER_MATCH +
      ' كأس في المباراة</span></div></div>' +
      TIERS.map(
        (t, j) =>
          '<div class="medc r-' + (S.cups >= t[1] ? 'g ok' : 'c') + '"><i style="font-size:18px">' + (j + 1) + '</i><div><b>' + t[0] + '</b><small>' + t[1] + ' كأس</small></div></div>',
      ).join('');
  }
  function build() {
    if (typeof document == 'undefined' || !document.body || document.getElementById('lg')) return;
    const s = document.createElement('section');
    s.id = 'lg';
    s.className = 'tu-menu lan hidden';
    s.dir = 'rtl';
    s.innerHTML =
      '<div class="tu-bg-grid"></div><header class="lan-head"><button type="button" id="lg-back" class="lan-btn lan-ghost">رجوع</button><h2>دوري الأونلاين</h2><span class="lan-wifi" id="lg-sum"></span></header><div id="lg-body"></div>';
    document.body.appendChild(s);
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'lg-open';
    b.className = 'tu-lan-btn';
    b.textContent = '🏆 دوري الأونلاين';
    const ref = document.getElementById('shop-open') || document.getElementById('med-open') || document.getElementById('cfg-open');
    if (ref && ref.parentNode) ref.parentNode.insertBefore(b, ref);
    else document.body.appendChild(b);
    b.onclick = () => {
      render();
      s.classList.remove('hidden');
    };
    s.querySelector('#lg-back').onclick = () => s.classList.add('hidden');
  }
  build();

  return {
    WIN_CUPS,
    PERF_MAX,
    MAX_PER_MATCH,
    MIN_SEC,
    TIERS,
    tierIdx,
    calc,
    award,
    start,
    secs,
    render,
    get cups() {
      return S.cups;
    },
    get tier() {
      return TIERS[tierIdx(S.cups)][0];
    },
    get stats() {
      return Object.assign({}, S);
    },
    reset() {
      S = { cups: 0, matches: 0, wins: 0, best: 0, last: null };
      save();
    },
  };
})();
window.League = League;
