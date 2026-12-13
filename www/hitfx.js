/* hitfx.js — إحساس الضرب: أرقام ضرر طايرة فوق العدو + علامة الإصابة الملوّنة على الكروسهير
   (أبيض = عادي · أصفر = هيدشوت · أحمر كبير = قتل). الاهتزاز واتجاه الضرب الجاي عليك موجودين أصلًا في game.js.
   الربط: HF.hit(عدو, ضرر, هيدشوت, اتقتل؟) من dmgE() لما اللاعب هو اللي بيضرب. */
(function () {
  'use strict';
  const K = 20; // معامل العرض: ضرر اللعبة × 20 = الرقم اللي بيظهر
  let live = 0;
  function hit(o, d, hs, killed) {
    if (st != 'play' || !o || !o.g) return;
    const m = typeof $ == 'function' && $('hm');
    if (m) {
      m.style.color = killed ? '#ff3b2e' : hs ? '#ffd23f' : '';
      m.style.fontSize = killed ? '34px' : '';
    }
    if (live >= 10) return;
    try {
      const v = o.g.position.clone();
      v.y += 1.9;
      v.project(C);
      if (v.z > 1) return;
      const e = document.createElement('div');
      e.className = 'dmn' + (killed ? ' k' : hs ? ' h' : '');
      e.textContent = Math.max(1, Math.round(d * K));
      e.style.left = (v.x * 0.5 + 0.5) * innerWidth + (Math.random() - 0.5) * 28 + 'px';
      e.style.top = (-v.y * 0.5 + 0.5) * innerHeight + 'px';
      document.body.appendChild(e);
      live++;
      setTimeout(() => {
        e.remove();
        live--;
      }, 850);
    } catch (x) {}
  }
  window.HF = { hit };
})();
