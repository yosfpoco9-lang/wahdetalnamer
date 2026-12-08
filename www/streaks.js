/* streaks.js — سلاسل القتل (Killstreaks)
   بيتحمّل بعد game.js و sfx.js. بيشتغل في كل الأوضاع (موجات / فريقين / علم / أونلاين).
   السلسلة = عدد القتلى المتتالية من غير ما تموت. القتل بالضربة الجوية ما بيزوّدش السلسلة.

     3  قتلى → 🛡 درع      : بيقلّل الضرر 65% لمدة 12 ثانية
     5  قتلى → ✈️ ضربة جوية : قصف 8 قنابل على خط قدام الكروسهير
     8  قتلى → 📦 دعم       : صحة وذخيرة كاملة + قنابل + درع 15 ثانية
     وبعدها بيتكرر الدور (11 درع، 13 ضربة، 16 دعم ...)

   الربط مع game.js: KS.kill(wp) عند قتل اللاعب · KS.absorb(d) داخل hurt() · KS.tick(dt) كل فريم · KS.reset() عند الموت/بداية الجولة.
   اختصارات الكيبورد: Z درع · X ضربة جوية · B دعم. */
(function () {
  'use strict';
  const NAME = { shield: 'درع', strike: 'ضربة جوية', support: 'دعم' };
  const ICON = { shield: '🛡', strike: '✈️', support: '📦' };
  const AT = { 3: 'shield', 5: 'strike', 8: 'support' };         // مواضع الجوايز في الدور (كل 8 قتلى)
  const tierOf = (m) => AT[((m - 1) % 8) + 1];
  const SH_DUR = 12, SH_DUP = .35, SUP_SH = 15;                    // مدة الدرع / نسبة الضرر اللي بتعدّي / درع الدعم
  const BOMBS = 8, GAP = 5.5, DELAY = 2.1, STEP = .16;
  const SPLASH = { splash: 9, dmg: 9, nm: 'ضربة جوية', np: 1 };    // np: ما يضرّش اللاعب نفسه

  const K = { n: 0, shT: 0, q: { shield: 0, strike: 0, support: 0 }, bombs: [], mk: null, mkT: 0, sig: '', t: 0 };
  let el = null, ringG = null;

  /* ---------- الواجهة ---------- */
  function build() {
    if (el) return;
    const d = document.createElement('div');
    d.innerHTML =
      '<div id="ksc"><b>🔥 <span id="ksn">0</span></b><small id="ksx"></small></div>' +
      '<div id="ks">' + ['shield', 'strike', 'support'].map((k) =>
        '<div class="ksb" id="ks_' + k + '" data-k="' + k + '"><i>' + ICON[k] + '</i><small>' + NAME[k] + '</small><em></em></div>').join('') + '</div>' +
      '<div id="ksh"></div>';
    el = {
      c: d.querySelector('#ksc'), n: d.querySelector('#ksn'), x: d.querySelector('#ksx'),
      ks: d.querySelector('#ks'), h: d.querySelector('#ksh'),
      b: { shield: d.querySelector('#ks_shield'), strike: d.querySelector('#ks_strike'), support: d.querySelector('#ks_support') },
    };
    while (d.firstChild) document.body.appendChild(d.firstChild);
    for (const k of ['shield', 'strike', 'support']) btn('ks_' + k, () => use(k));
    addEventListener('keydown', (e) => { const k = { z: 'shield', x: 'strike', b: 'support' }[e.key && e.key.toLowerCase()]; if (k) use(k) });
    setInterval(() => { if (st != 'play') hide() }, 400);          // الجولة خلصت / وقفة → اخفي كل حاجة
  }
  function hide() { if (!el) return; el.c.style.display = 'none'; el.ks.style.display = 'none'; el.h.className = ''; K.sig = '' }

  function nextOf(n) { for (let m = n + 1; m < n + 9; m++) { const t = tierOf(m); if (t) return { m, t } } }

  function hud() {
    if (!el) return;
    const live = st == 'play' && !dead;
    const sig = [live, K.n, K.q.shield, K.q.strike, K.q.support, Math.ceil(K.shT), !!vm].join();
    if (sig === K.sig) return; K.sig = sig;
    el.c.style.display = live && K.n > 0 ? 'block' : 'none';
    el.n.textContent = K.n;
    const nx = nextOf(K.n);
    el.x.textContent = (K.shT > 0 ? '🛡 ' + Math.ceil(K.shT) + ' ث · ' : '') + (nx ? NAME[nx.t] + ' عند ' + nx.m : '');
    let any = 0;
    for (const k of ['shield', 'strike', 'support']) {
      const q = K.q[k], b = el.b[k], show = live && q > 0 && !(k == 'strike' && vm);
      b.style.display = show ? 'flex' : 'none'; b.querySelector('em').textContent = q > 1 ? '×' + q : ''; any |= show;
    }
    el.ks.style.display = any ? 'flex' : 'none';
    el.h.className = live && K.shT > 0 ? (K.shT < 3 ? 'on end' : 'on') : '';
  }

  /* ---------- القتل والسلسلة ---------- */
  function kill(wp) {
    if (wp == NAME.strike) return;                                  // قتل الضربة الجوية ما بيتحسبش
    K.n++;
    const t = tierOf(K.n);
    if (t) {
      K.q[t] = Math.min(2, K.q[t] + 1);
      if (typeof banner == 'function') banner('🔥 ' + K.n + ' قتلى متتالية — ' + NAME[t] + ' جاهز');
      window.SFX && SFX.streak && SFX.streak(t);
    }
    K.sig = ''; hud();
  }
  function reset(full) {
    K.n = 0; K.q.shield = K.q.strike = K.q.support = 0; K.shT = 0; K.sig = '';
    if (full) { K.bombs.length = 0; unmark() }
    hud();
  }

  /* ---------- الاستخدام ---------- */
  function use(k) {
    if (st != 'play' || dead || K.q[k] <= 0) return;
    if (k == 'strike' && vm) return;
    K.q[k]--;
    if (k == 'shield') shield(SH_DUR);
    else if (k == 'strike') strike();
    else support();
    K.sig = ''; hud();
  }
  function shield(s) {
    K.shT = Math.max(K.shT, s);
    window.SFX && SFX.power && SFX.power(1);
    if (typeof feed == 'function') feed('🛡 الدرع شغّال');
  }
  // بيتنادى من hurt(): بيرجّع الضرر بعد الدرع
  function absorb(d) {
    if (K.shT <= 0) return d;
    if (el) { el.h.classList.remove('hit'); void el.h.offsetWidth; el.h.classList.add('hit') }
    return d * SH_DUP;
  }
  function support() {
    hp = 100; ammo = W.map((x) => x.mag); res = W.map((x) => x.mag * 5); rl = 0; gn = Math.max(gn, 3);
    shield(SUP_SH);
    window.SFX && SFX.pickup && SFX.pickup();
    if (typeof feed == 'function') feed('📦 وصل الدعم: صحة وذخيرة كاملة');
    if (typeof xp == 'function') xp('+دعم');
  }
  function strike() {
    rc.setFromCamera({ x: 0, y: 0 }, C);
    const h = rc.intersectObjects(OM.concat(...E.map((e) => e.parts)))[0];
    const fw = C.getWorldDirection(new THREE.Vector3()); fw.y = 0; if (fw.lengthSq() < 1e-4) fw.set(0, 0, -1); fw.normalize();
    const p = h ? h.point.clone() : new THREE.Vector3(C.position.x + fw.x * 60, 0, C.position.z + fw.z * 60);
    const lim = (typeof MP == 'object' && MP && MP.b) || 1e9;
    for (let i = 0; i < BOMBS; i++) {
      const off = (i - (BOMBS - 1) / 2) * GAP, side = (Math.random() - .5) * 4;
      K.bombs.push({
        t: DELAY + i * STEP,
        x: Math.max(-lim, Math.min(lim, p.x + fw.x * off - fw.z * side)),
        z: Math.max(-lim, Math.min(lim, p.z + fw.z * off + fw.x * side)),
      });
    }
    mark(p.x, p.z);
    window.SFX && SFX.jet && SFX.jet();
    if (typeof feed == 'function') feed('✈️ ضربة جوية في الطريق');
  }
  function drop(b) {
    const p = new THREE.Vector3(b.x, .4, b.z);
    boom(p, SPLASH);
    const d = Math.hypot(pos.x - b.x, pos.z - b.z);
    shk = Math.min(1, shk + .35 * Math.max(0, 1 - d / 45));
  }

  /* ---------- علامة الهدف (حلقة حمرا على الأرض) ---------- */
  function mark(x, z) {
    unmark();
    ringG = ringG || new THREE.RingGeometry(6.6, 7.6, 40);
    const m = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xff3b2e, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .14, z); S.add(m);
    K.mk = m; K.mkT = DELAY + BOMBS * STEP + .3;
  }
  function unmark() { if (K.mk) { S.remove(K.mk); K.mk.material.dispose(); K.mk = null } }

  /* ---------- كل فريم ---------- */
  function tick(dt) {
    build();
    K.t += dt;
    if (K.shT > 0) { K.shT -= dt; if (K.shT <= 0) { K.shT = 0; window.SFX && SFX.power && SFX.power(0) } }
    for (let i = K.bombs.length - 1; i >= 0; i--) { const b = K.bombs[i]; b.t -= dt; if (b.t <= 0) { K.bombs.splice(i, 1); drop(b) } }
    if (K.mk) {
      K.mkT -= dt;
      if (K.mkT <= 0) unmark();
      else { const s = 1 + Math.sin(K.t * 12) * .07; K.mk.scale.set(s, s, s); K.mk.material.opacity = .45 + .35 * Math.abs(Math.sin(K.t * 6)) }
    }
    hud();
  }

  window.KS = { kill, reset, absorb, tick, use, _s: K };
  build();
})();
