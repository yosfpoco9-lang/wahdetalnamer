/* layout.js — تخصيص أماكن وحجم أزرار الشاشة
   من الإعدادات > "تعديل شكل الأزرار": اسحب أي زرار لمكانه، وكبّر/صغّر الكل، وبيتحفظ على الجهاز.
   الأماكن بتتحفظ منفصلة لوضع اليد اليمين واليد الشمال. الأزرار: سكين/قنبلة/قفز/تقريب/إطلاق/انحناء/ركوب/تعمير + أزرار الستريك + تبديل الأسلحة.
   (عصا الحركة بتظهر مكان ما تلمس، فمش بتتنقل.) */
(function () {
  'use strict';
  const KEY = 'tu_layout_v1';
  const BTN = ['bk', 'bg', 'bj', 'bz', 'bh', 'bf', 'bc', 'bv', 'br']; // أزرار جوه #acts (بنزحها بـ left/top)
  const BOX = ['ks', 'ws']; // مجموعات (بنزحها بـ transform)
  const $ = (i) => document.getElementById(i);
  let L = { s: 1, r: {}, l: {} },
    on = false,
    drag = null;

  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (typeof o.s === 'number' && o.s >= 0.7 && o.s <= 1.5) L.s = o.s;
    for (const h of ['r', 'l'])
      if (o[h] && typeof o[h] == 'object')
        for (const id of BTN.concat(BOX)) {
          const v = o[h][id];
          if (Array.isArray(v) && v.length == 2 && isFinite(v[0]) && isFinite(v[1])) L[h][id] = [+v[0], +v[1]];
        }
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(L));
    } catch (e) {}
  };
  const hand = () => (typeof CFG != 'undefined' && CFG.lh ? 'l' : 'r');
  const off = (id) => L[hand()][id] || [0, 0];

  function apply() {
    document.documentElement.style.setProperty('--bs', L.s);
    for (const id of BTN) {
      const e = $(id);
      if (!e) continue;
      const o = off(id);
      e.style.left = o[0] + 'px';
      e.style.top = o[1] + 'px';
    }
    for (const id of BOX) {
      const e = $(id);
      if (!e) continue;
      const o = off(id);
      e.style.transform = 'translate(' + o[0] + 'px,' + o[1] + 'px) scale(' + L.s + ')';
    }
  }

  /* ---------- وضع التعديل ---------- */
  const bar = document.createElement('div');
  bar.id = 'le';
  bar.className = 'hide';
  bar.innerHTML =
    '<span>اسحب أي زرار لمكانه</span><button id="le-sm">➖</button><b id="le-sv"></b><button id="le-lg">➕</button><button id="le-rs">الافتراضي</button><button id="le-ok" class="main">تم ✓</button>';
  document.body.appendChild(bar);
  const sv = () => {
    $('le-sv').textContent = '×' + L.s.toFixed(1);
  };

  function setScale(v) {
    L.s = Math.max(0.7, Math.min(1.5, Math.round(v * 10) / 10));
    apply();
    sv();
    save();
  }
  function open() {
    on = true;
    document.body.classList.add('le');
    const ws = $('ws');
    if (ws && !ws.children.length)
      for (const n of ['سلاح 1', 'سلاح 2']) {
        const b = document.createElement('div');
        b.className = 'b wb';
        b.dataset.ph = 1;
        b.textContent = n;
        ws.appendChild(b);
      }
    ['main-menu', 'cfg'].forEach((i) => $(i) && $(i).classList.add('hidden'));
    bar.classList.remove('hide');
    sv();
    apply();
  }
  function close() {
    on = false;
    drag = null;
    document.body.classList.remove('le');
    bar.classList.add('hide');
    document.querySelectorAll('#ws [data-ph]').forEach((e) => e.remove());
    ['main-menu', 'cfg'].forEach((i) => $(i) && $(i).classList.remove('hidden'));
  }
  $('le-sm').onclick = () => setScale(L.s - 0.1);
  $('le-lg').onclick = () => setScale(L.s + 0.1);
  $('le-rs').onclick = () => {
    L = { s: 1, r: {}, l: {} };
    apply();
    sv();
    save();
  };
  $('le-ok').onclick = close;
  const open_ = $('cfg-layout');
  if (open_) open_.addEventListener('click', open);
  const lh = $('cfg-lh');
  if (lh) lh.addEventListener('click', () => setTimeout(apply, 0));

  /* ---------- السحب ---------- */
  const targetOf = (t) => {
    const e = t.closest && t.closest('#acts .b,#ks,#ws');
    return e ? e.id || null : null;
  };
  // وإحنا في وضع التعديل: ما نخلّيش أي مستمع تاني (القفز/الضرب...) يشتغل
  ['touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'click'].forEach((n) =>
    document.addEventListener(
      n,
      (e) => {
        if (on && !(e.target.closest && e.target.closest('#le'))) {
          e.stopPropagation();
          if (n == 'touchmove') e.preventDefault();
        }
      },
      { capture: true, passive: false },
    ),
  );
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!on) return;
      const id = targetOf(e.target);
      if (!id) return;
      const o = off(id);
      drag = { id, px: e.clientX, py: e.clientY, ox: o[0], oy: o[1], pid: e.pointerId };
      e.preventDefault();
    },
    true,
  );
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!on || !drag || e.pointerId != drag.pid) return;
      const lim = Math.max(innerWidth, innerHeight);
      const nx = Math.max(-lim, Math.min(lim, drag.ox + e.clientX - drag.px)),
        ny = Math.max(-lim, Math.min(lim, drag.oy + e.clientY - drag.py));
      L[hand()][drag.id] = [Math.round(nx), Math.round(ny)];
      apply();
    },
    true,
  );
  const up = () => {
    if (drag) {
      drag = null;
      save();
    }
  };
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);

  apply();
  window.LAYOUT = { apply, open, close, _s: () => L };
})();
