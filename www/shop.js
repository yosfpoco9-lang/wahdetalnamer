/* shop.js — 100 لفل (بالـXP) + عملات + متجر أسلحة
   · اللفل بيعتمد على إجمالي الـXP (Prog.s.xp من settings.js). المنحنى: xpAt(L) = 50 × (L-1)^1.6 (لفل 2 = 50، لفل 10 ≈ 1,690، لفل 100 ≈ 77,300).
   · الذهب 🪙 مش من الـXP: بيتجمع من القتل (GOLD.kill لكل قتلة) ومن مكافآت الميداليات (medals.js) ومن العلم في وضع العلم: تاخد علم العدو GOLD.pick، توصّله GOLD.cap، ترجّع علمك GOLD.ret.
   · الأسلحة: كل سلاح ليه لفل مطلوب وسعر. لازم توصل اللفل وتدفع العملات (الرشاش والقناصة والمسدس مجانًا من أول لعبة). السكينة والقنبلة معاك دايمًا.
   · التخزين: localStorage (tu_shop_v1). بيتحمّل قبل menu.js وsettings.js، والتقدم بيجيله من Prog.
   · مفاتيح الكؤوس 🗝: كل كأس (medals.js) = مفتاح، والمفتاح بيفتح أي سلاح مقفول ببلاش (من غير عملات ولا لفل).
   · الشاشة: زرار "🛒 المتجر والمستويات" في القائمة الرئيسية. */
const Shop = (function () {
  'use strict';
  const KEY = 'tu_shop_v1';
  const MAXLV = 100;
  const xpAt = (L) => (L <= 1 ? 0 : Math.round((50 * Math.pow(Math.min(L, MAXLV) - 1, 1.6)) / 10) * 10); // إجمالي XP للوصول للفل L
  const levelOf = (xp) => {
    let L = 1;
    while (L < MAXLV && xp >= xpAt(L + 1)) L++;
    return L;
  };
  const GOLD = { kill: 1, pick: 20, cap: 30, ret: 20 }; // الذهب لكل حدث
  const RANKS = ['مجنّد', 'جندي', 'عريف', 'رقيب', 'ملازم', 'نقيب', 'رائد', 'مقدّم', 'عقيد', 'عميد']; // رتبة كل 10 لفلات
  const rank = (L) => (L >= MAXLV ? 'النمر الأسطوري' : RANKS[Math.min(9, Math.floor((L - 1) / 10))]);

  // k = مفتاح السلاح (زي WK في game.js) · lv = اللفل المطلوب · p = السعر بالعملات
  const CAT = [
    { k: 'rifle', n: 'الرشاش', lv: 1, p: 0 },
    { k: 'sniper', n: 'القناصة', lv: 1, p: 0 },
    { k: 'pistol', n: 'المسدس', lv: 1, p: 0 },
    { k: 'shotgun', n: 'الشوزن', lv: 10, p: 150 },
    { k: 'revolver', n: 'الريفولفر', lv: 20, p: 400 },
    { k: 'lmg', n: 'الرشاش الثقيل', lv: 30, p: 900 },
    { k: 'tesla', n: 'التسلا', lv: 45, p: 2000 },
    { k: 'rpg', n: 'آر بي جي', lv: 60, p: 3500 },
    { k: 'grav', n: 'مدفع الجاذبية', lv: 80, p: 4000 },
  ];
  const BYK = {};
  CAT.forEach((w) => (BYK[w.k] = w));
  const FREE = ['rifle', 'sniper', 'pistol'];

  /* ---------- الحالة ---------- */
  let st = { coins: 0, owned: {}, paid: 1, att: {}, agf: 0, keys: 0, kgf: 0 }; // paid = أعلى لفل اتدفعت مكافأته
  let fresh = true;
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && typeof o == 'object') {
      fresh = false;
      if (typeof o.coins == 'number' && isFinite(o.coins) && o.coins >= 0) st.coins = Math.floor(o.coins);
      if (typeof o.paid == 'number' && o.paid >= 1) st.paid = Math.min(MAXLV, Math.floor(o.paid));
      if (o.agf) st.agf = 1;
      if (o.kgf) st.kgf = 1;
      if (typeof o.keys == 'number' && isFinite(o.keys) && o.keys >= 0) st.keys = Math.floor(o.keys);
      if (o.att) for (const k in o.att) if (o.att[k]) st.att[k] = 1;
      if (o.owned) for (const k in BYK) if (o.owned[k]) st.owned[k] = 1;
    }
  } catch (e) {}
  FREE.forEach((k) => (st.owned[k] = 1));
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(st));
    } catch (e) {}
  };

  // كود الاسم السري: لو اسم اللاعب = ده، كل الأسلحة مفتوحة واللفل 100
  const CODE = '123456789';
  const cheat = () => {
    try {
      return localStorage.getItem('tu_name') === CODE;
    } catch (e) {
      return false;
    }
  };
  const level = (xp) => (cheat() ? MAXLV : levelOf(xp));
  const lvNow = () => (typeof Prog != 'undefined' ? Prog.level() : 1);
  const xpNow = () => (typeof Prog != 'undefined' ? Prog.s.xp : 0);

  // (متساب عشان settings.js) الذهب مفيش منه رجعي: بيتجمع من اللعب بس
  function init() {
    fresh = false;
  }

  // بيتنده من Prog كل ما XP يزيد: إشعار اللفل الجديد بس (من غير عملات)
  const lq = [];
  function onGain(n, oldXp, newXp) {
    if (!(n > 0)) return;
    const a = levelOf(oldXp),
      b = levelOf(newXp);
    for (let L = Math.max(a, st.paid) + 1; L <= b; L++) lq.push(L);
    if (b > st.paid) st.paid = b;
    save();
    pump();
  }

  // ملحقات الأسلحة (att.js): المفتاح 'سلاح:خانة:ملحق'
  const attOwned = (k) => cheat() || !!st.att[k];
  function buyAtt(k, price) {
    if (attOwned(k) || !(price >= 0) || st.coins < price) return false;
    st.coins -= price;
    st.att[k] = 1;
    save();
    const cb = typeof document != 'undefined' && document.getElementById('shop-coins');
    if (cb) cb.textContent = '🪙 ' + st.coins + ' · 🗝 ' + st.keys;
    return true;
  }
  // أول مرة بعد التحديث: اللي كان مركّبه اللاعب قبل كده يفضل ملكه
  function grandfather(keys) {
    if (st.agf) return;
    st.agf = 1;
    keys.forEach((k) => (st.att[k] = 1));
    save();
  }

  /* ---------- مفاتيح الكؤوس 🗝 ----------
     كل كأس (medals.js) بيدّيك مفتاح. المفتاح بيفتح أي سلاح مقفول في المتجر ببلاش: من غير عملات ومن غير لفل. */
  function addKey(n) {
    n = n === undefined ? 1 : n;
    if (!(n > 0) || !isFinite(n)) return 0;
    st.keys += Math.floor(n);
    save();
    refreshBadge();
    return Math.floor(n);
  }
  // أول مرة بعد التحديث: الكؤوس اللي اتفتحت قبل كده تتحسب مفاتيح (مرة واحدة بس)
  function grandfatherKeys(cups) {
    if (st.kgf) return 0;
    st.kgf = 1;
    if (cups > 0) st.keys += Math.floor(cups);
    save();
    refreshBadge();
    return cups > 0 ? Math.floor(cups) : 0;
  }
  const canKey = (k) => !!BYK[k] && !st.owned[k] && !cheat() && st.keys > 0;
  function useKey(k) {
    if (!canKey(k)) return false;
    st.keys--;
    st.owned[k] = 1;
    save();
    decorate();
    return true;
  }
  function refreshBadge() {
    const cb = typeof document != 'undefined' && document.getElementById('shop-coins');
    if (cb) cb.textContent = '🪙 ' + st.coins + ' · 🗝 ' + st.keys;
  }

  // ذهب بمبلغ معيّن (مكافآت الميداليات)
  function add(n) {
    if (!(n > 0) || !isFinite(n)) return 0;
    st.coins += Math.floor(n);
    save();
    const cb = typeof document != 'undefined' && document.getElementById('shop-coins');
    if (cb) cb.textContent = '🪙 ' + st.coins + ' · 🗝 ' + st.keys;
    return Math.floor(n);
  }

  // ذهب من حدث في اللعب (kill / pick / cap / ret) — بيرجّع المبلغ عشان يتعرض
  function earn(ev) {
    const n = GOLD[ev] || 0;
    if (!n) return 0;
    st.coins += n;
    save();
    const cb = typeof document != 'undefined' && document.getElementById('shop-coins');
    if (cb) cb.textContent = '🪙 ' + st.coins + ' · 🗝 ' + st.keys;
    return n;
  }

  /* ---------- الأسلحة ---------- */
  const owned = (k) => !BYK[k] || !!st.owned[k] || cheat();
  const can = (k) => {
    const w = BYK[k];
    return !!w && !st.owned[k] && lvNow() >= w.lv && st.coins >= w.p;
  };
  function buy(k) {
    if (!can(k)) return false;
    st.coins -= BYK[k].p;
    st.owned[k] = 1;
    save();
    decorate();
    return true;
  }
  // بيشيل الأسلحة اللي مش مملوكة من الاختيار (لو اتمسحت الإحصائيات مثلًا) ويكمّل من المجانية
  function sanitize(arr) {
    for (let i = arr.length - 1; i >= 0; i--) if (!owned(arr[i])) arr.splice(i, 1);
    for (const k of FREE) if (arr.length < 2 && arr.indexOf(k) < 0) arr.push(k);
    return arr;
  }

  /* ---------- إشعار اللفل ---------- */
  let toast = null,
    busy = false;
  function pump() {
    if (busy || !lq.length || typeof document == 'undefined' || !document.body) return;
    const L = lq.shift();
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'lvt';
      document.body.appendChild(toast);
    }
    const un = CAT.filter((w) => w.lv == L && w.p > 0).map((w) => w.n);
    toast.innerHTML =
      '<i>⭐</i><div><small>لفل جديد! · ' +
      rank(L) +
      '</small><b>لفل ' +
      L +
      '</b><em>' +
      (un.length ? 'اتفتح: ' + un.join('، ') : 'كمّل!') +
      '</em></div>';
    void toast.offsetWidth;
    toast.classList.add('show');
    busy = true;
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        busy = false;
        pump();
      }, 400);
    }, 2800);
  }

  /* ---------- كروت الأسلحة في القائمة ---------- */
  function decorate() {
    if (typeof document == 'undefined') return;
    document.querySelectorAll('.tu-weapon-card[data-weapon]').forEach((c) => {
      const k = c.dataset.weapon,
        w = BYK[k];
      if (!w) return;
      let tag = c.querySelector('.tu-lock');
      const ok = owned(k);
      c.classList.toggle('locked', !ok);
      if (ok) {
        if (tag) tag.remove();
        return;
      }
      if (!tag) {
        tag = document.createElement('span');
        tag.className = 'tu-lock';
        c.appendChild(tag);
      }
      tag.textContent = st.keys > 0 ? '🔒 🗝' : lvNow() >= w.lv ? '🔒 ' + w.p + ' 🪙' : '🔒 لفل ' + w.lv;
    });
    if (typeof refreshWeaponUI == 'function') refreshWeaponUI();
    const cb = document.getElementById('shop-coins');
    if (cb) cb.textContent = '🪙 ' + st.coins + ' · 🗝 ' + st.keys;
  }

  /* ---------- الشاشة ---------- */
  let tab = 'w',
    focus = null;
  function render() {
    const sec = document.getElementById('shop');
    if (!sec) return;
    const L = lvNow(),
      xp = xpNow(),
      a = xpAt(L),
      b = L >= MAXLV ? a : xpAt(L + 1),
      pct = L >= MAXLV ? 100 : Math.round(((xp - a) / (b - a)) * 100);
    sec.querySelector('#shop-coins').textContent = '🪙 ' + st.coins + ' · 🗝 ' + st.keys;
    sec.querySelector('#shop-lv').innerHTML =
      '<b>لفل ' +
      L +
      '</b> · ' +
      rank(L) +
      '<div class="medp"><u style="width:' +
      pct +
      '%;background:var(--tu-amber)"></u></div><span>' +
      (L >= MAXLV ? 'وصلت لأعلى لفل ✨' : xp + ' / ' + b + ' XP للفل ' + (L + 1)) +
      '</span>';
    sec.querySelector('#shop-tabs').innerHTML = [
      ['w', '🔫 الأسلحة'],
      ['l', '⭐ اللفلات (1–100)'],
    ]
      .map((t) => '<button type="button" class="lan-btn' + (tab == t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>')
      .join('');
    const list = sec.querySelector('#shop-list');
    if (tab == 'w') {
      list.innerHTML = CAT.map((w) => {
        const has = !!st.owned[w.k],
          lvOk = L >= w.lv,
          coinsOk = st.coins >= w.p;
        const rc = has ? 'g' : lvOk ? 'r' : 'c';
        let act;
        if (has) act = '<span>✓ مملوك' + (w.p ? '' : ' · مجاني') + '</span>';
        else {
          if (!lvOk) act = '<span>🔒 محتاج لفل ' + w.lv + ' (إنت لفل ' + L + ')</span>';
          else if (!coinsOk) act = '<span>ناقصك ' + (w.p - st.coins) + ' 🪙 · السعر ' + w.p + '</span>';
          else act = '<button type="button" class="lan-btn on" data-b="' + w.k + '">شراء ' + w.p + ' 🪙</button>';
          if (st.keys > 0) act += '<button type="button" class="lan-btn on" data-k="' + w.k + '">افتح بمفتاح 🗝 (معاك ' + st.keys + ')</button>';
        }
        return (
          '<div class="medc r-' +
          rc +
          (has ? ' ok' : '') +
          (focus == w.k ? ' focus' : '') +
          '"><i>🔫</i><div><b>' +
          w.n +
          '</b><small>لفل ' +
          w.lv +
          ' · ' +
          (w.p ? w.p + ' 🪙' : 'مجاني') +
          '</small>' +
          act +
          '</div></div>'
        );
      }).join('');
      list.querySelectorAll('[data-k]').forEach(
        (x) =>
          (x.onclick = () => {
            useKey(x.dataset.k);
            render();
          }),
      );
      list.querySelectorAll('[data-b]').forEach(
        (x) =>
          (x.onclick = () => {
            buy(x.dataset.b);
            render();
          }),
      );
    } else {
      let h = '';
      for (let i = 1; i <= MAXLV; i++) {
        const un = CAT.filter((w) => w.lv == i && w.p > 0).map((w) => w.n);
        const done = L >= i;
        h +=
          '<div class="medc r-' +
          (i % 10 == 0 ? 'l' : done ? 'g' : 'c') +
          (done ? ' ok' : '') +
          '"><i style="font-size:20px">' +
          i +
          '</i><div><b>' +
          rank(i) +
          '</b><small>' +
          xpAt(i) +
          ' XP' +
          '</small>' +
          (un.length ? '<span>🔓 ' + un.join('، ') + '</span>' : '') +
          '</div></div>';
      }
      list.innerHTML = h;
    }
    sec.querySelectorAll('#shop-tabs [data-t]').forEach(
      (x) =>
        (x.onclick = () => {
          tab = x.dataset.t;
          render();
        }),
    );
  }
  function open(k) {
    const s = document.getElementById('shop');
    if (!s) return;
    tab = 'w';
    focus = k || null;
    render();
    s.classList.remove('hidden');
    const f = s.querySelector('.focus');
    if (f && f.scrollIntoView) f.scrollIntoView({ block: 'center' });
  }
  function build() {
    if (typeof document == 'undefined' || !document.body || document.getElementById('shop')) return;
    const s = document.createElement('section');
    s.id = 'shop';
    s.className = 'tu-menu lan hidden';
    s.dir = 'rtl';
    s.innerHTML =
      '<div class="tu-bg-grid"></div><header class="lan-head"><button type="button" id="shop-back" class="lan-btn lan-ghost">رجوع</button><h2>المتجر والمستويات</h2><span class="lan-wifi" id="shop-coins"></span></header>' +
      '<div id="shop-lv"></div><div id="shop-tabs" class="lan-row"></div><div id="shop-list"></div>';
    document.body.appendChild(s);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'shop-open';
    btn.className = 'tu-lan-btn';
    btn.textContent = '🛒 المتجر والمستويات';
    const ref = document.getElementById('med-open') || document.getElementById('cfg-open');
    if (ref && ref.parentNode) ref.parentNode.insertBefore(btn, ref);
    else document.body.appendChild(btn);
    btn.onclick = () => open();
    s.querySelector('#shop-back').onclick = () => {
      s.classList.add('hidden');
      decorate();
    };
  }

  return {
    MAXLV,
    xpAt,
    levelOf,
    level,
    cheat,
    GOLD,
    earn,
    add,
    attOwned,
    buyAtt,
    grandfather,
    addKey,
    grandfatherKeys,
    canKey,
    useKey,
    rank,
    cat: CAT,
    owned,
    can,
    buy,
    sanitize,
    init,
    onGain,
    open,
    decorate,
    build,
    get coins() {
      return st.coins;
    },
    get keys() {
      return st.keys;
    },
    reset() {
      st = { coins: 0, owned: {}, paid: 1, att: {}, agf: 1, keys: 0, kgf: 1 };
      FREE.forEach((k) => (st.owned[k] = 1));
      fresh = true;
      save();
      decorate();
    },
    _lq: lq,
  };
})();

Shop.build();
