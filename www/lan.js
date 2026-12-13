// ردهة اللعب مع الأصدقاء عبر الواي فاي المحلي (بدون إنترنت) — تعمل داخل تطبيق الأندرويد فقط.
// المضيف هو المرجع: يوزّع اللاعبين عشوائيًا على فريقين متساويين ويرسل القائمة للجميع.
(function () {
  const $ = (id) => document.getElementById(id);
  const MAX = 12;

  const Cap = window.Capacitor;
  const native = Cap && Cap.isNativePlatform && Cap.isNativePlatform();
  const LanBase =
    window.__LanMock ||
    (native ? (Cap.registerPlugin ? Cap.registerPlugin('Lan') : Cap.Plugins && Cap.Plugins.Lan) : null);
  const Online = window.OnlineNet || null; // ناقل الإنترنت (online.js)
  let Lan = LanBase; // الناقل الحالي: واي فاي محلي أو أونلاين
  let mode = 'lan'; // 'lan' | 'online'

  let role = null; // 'host' | 'client' | null
  let me = { id: 0, name: '' };
  let players = []; // [{id,name,team}]
  const rooms = new Map(); // ip:port -> {ip,port,n,c,m,seen}
  let pruneT = null,
    toastT = null;
  let busy = false; // المباراة شغالة: ممنوع انضمام جديد
  let lobbyEnd = 0, // أونلاين: وقت انتهاء عدّاد الردهة (0 = مفيش عدّاد)
    entering = false, // أونلاين: داس «ابدأ» وبيستنى السيرفر يدخّله
    cdT = null,
    live = false; // أونلاين: في مباراة شغالة (الزرار يبقى «دخول» بدل «ابدأ»)

  // ---------- أدوات ----------
  function toast(msg) {
    const t = $('lan-toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2600);
  }
  function show(screen) {
    ['lan-home', 'lan-srv', 'lan-scan', 'lan-room'].forEach((id) => $(id).classList.toggle('hide', id !== screen));
  }
  function getName() {
    let n = ($('lan-name').value || '').trim().slice(0, 14);
    if (!n || n === 'أنت') n = 'لاعب' + (100 + Math.floor(Math.random() * 900)); // «أنت» محجوزة لاسم اللاعب نفسه في الجدول
    $('lan-name').value = n;
    try {
      localStorage.setItem('tu_name', n);
    } catch (e) {}
    return n;
  }
  function parse(s) {
    try {
      return JSON.parse(s);
    } catch (e) {
      return null;
    }
  }
  function sendHost(id, obj) {
    Lan.send({ id, data: JSON.stringify(obj) });
  }

  // ---------- توزيع الفرق (عند المضيف) ----------
  const count = (t) => players.filter((p) => p.team === t).length;
  function uniqueName(n) {
    n =
      String(n || 'لاعب')
        .trim()
        .slice(0, 14) || 'لاعب';
    if (n === 'أنت') n = 'لاعب';
    let u = n,
      i = 2;
    while (players.some((p) => p.name === u)) u = n.slice(0, 12) + ' ' + i++;
    return u;
  }
  function pickTeam() {
    const a = count(0),
      b = count(1);
    return a < b ? 0 : b < a ? 1 : Math.random() < 0.5 ? 0 : 1;
  }
  function rebalance() {
    for (;;) {
      const a = count(0),
        b = count(1);
      if (Math.abs(a - b) <= 1) return;
      const from = a > b ? 0 : 1;
      const pool = players.filter((p) => p.team === from && p.id !== 0);
      const list = pool.length ? pool : players.filter((p) => p.team === from);
      list[Math.floor(Math.random() * list.length)].team = 1 - from;
    }
  }
  function shuffleTeams() {
    const arr = players.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const start = Math.random() < 0.5 ? 0 : 1;
    arr.forEach((p, i) => (p.team = (i + start) % 2));
  }
  function pushLobby() {
    renderRoom();
    if (role !== 'host') return;
    Lan.setInfo({ info: JSON.stringify({ n: me.name, c: players.length, m: MAX }) });
    players.forEach((p) => {
      if (p.id !== 0) sendHost(p.id, { t: 'lobby', players, you: p.id });
    });
  }

  // ---------- العرض ----------
  function renderRoom() {
    [0, 1].forEach((t) => {
      const ul = $(t ? 'lan-lb' : 'lan-la');
      ul.textContent = '';
      players
        .filter((p) => p.team === t)
        .forEach((p) => {
          const li = document.createElement('li');
          if (p.id === me.id) li.className = 'me';
          li.textContent = (p.id === 0 ? '👑 ' : '') + p.name + (p.id === me.id ? ' (أنت)' : '');
          ul.appendChild(li);
        });
      $(t ? 'lan-cb' : 'lan-ca').textContent = count(t);
    });
    $('lan-total').textContent = players.length + ' / ' + MAX;
    renderStart();
  }
  // زرار «ابدأ»: واي فاي = للمضيف بس وبعد ما يدخل لاعب تاني. أونلاين = ظاهر لكل اللي في الردهة دايمًا (وبيتحوّل لـ«دخول» لما المباراة تبدأ)،
  // ومعاه عدّاد الـ30 ثانية لما يبقى فيها لاعبين اتنين أو أكتر. اللي بيدوس بيدخل المباراة هو بس.
  function renderStart() {
    const st = $('lan-start');
    if (mode === 'online' && role === 'client') {
      $('lan-title').textContent = 'ردهة الانتظار — الباقي بوتات';
      $('lan-shuffle').style.display = 'none';
      st.style.display = '';
      st.disabled = entering;
      let txt = entering ? 'جاري الدخول…' : live ? 'دخول المباراة' : 'ابدأ المباراة';
      if (!entering && lobbyEnd) txt += ' (تلقائي بعد ' + Math.max(0, Math.ceil((lobbyEnd - Date.now()) / 1000)) + ' ث)';
      st.textContent = txt;
      return;
    }
    $('lan-title').textContent = role === 'host' ? 'غرفتك — في انتظار اللاعبين' : 'داخل الغرفة';
    $('lan-shuffle').style.display = role === 'host' ? '' : 'none';
    st.style.display = role === 'host' ? '' : 'none';
    st.disabled = players.length < 2;
    st.textContent = players.length < 2 ? 'ابدأ (محتاج لاعب تاني)' : 'ابدأ المباراة';
  }
  // عدّاد الردهة بيتحدّث محليًا كل نص ثانية من الوقت اللي السيرفر بعته
  function syncCd(cd) {
    lobbyEnd = typeof cd === 'number' && cd >= 0 ? Date.now() + cd * 1000 : 0;
    clearInterval(cdT);
    cdT = lobbyEnd ? setInterval(renderStart, 500) : null;
  }
  function renderRooms() {
    const box = $('lan-rooms');
    box.textContent = '';
    if (!rooms.size) {
      const p = document.createElement('p');
      p.className = 'lan-empty';
      p.textContent = 'جاري البحث عن غرف على نفس الواي فاي…';
      box.appendChild(p);
      return;
    }
    rooms.forEach((r) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lan-room-btn';
      const full = r.c >= r.m;
      b.textContent = '🎮 ' + r.n + ' — ' + r.c + ' / ' + r.m + (full ? ' (ممتلئة)' : '');
      b.disabled = full;
      b.onclick = () => join(r);
      box.appendChild(b);
    });
  }

  // ---------- الأفعال ----------
  async function createRoom() {
    me = { id: 0, name: getName() };
    players = [{ id: 0, name: me.name, team: pickTeam() }];
    try {
      await Lan.startHost({ info: JSON.stringify({ n: me.name, c: 1, m: MAX }) });
    } catch (e) {
      toast('تعذّر إنشاء الغرفة، تأكد من اتصال الواي فاي');
      return;
    }
    role = 'host';
    show('lan-room');
    renderRoom();
  }
  async function startFind() {
    me = { id: -1, name: getName() };
    rooms.clear();
    renderRooms();
    show('lan-scan');
    try {
      await Lan.startScan();
    } catch (e) {
      toast('تعذّر البحث، تأكد من اتصال الواي فاي');
      return;
    }
    clearInterval(pruneT);
    pruneT = setInterval(() => {
      const now = Date.now();
      let ch = false;
      rooms.forEach((r, k) => {
        if (now - r.seen > 4000) {
          rooms.delete(k);
          ch = true;
        }
      });
      if (ch) renderRooms();
    }, 1000);
  }
  function stopFind() {
    clearInterval(pruneT);
    pruneT = null;
    if (Lan && Lan.stopScan) Lan.stopScan();
  }
  async function join(r) {
    stopFind();
    try {
      await Lan.connect({ ip: r.ip, port: r.port });
    } catch (e) {
      toast('تعذّر الاتصال بالغرفة');
      startFind();
      return;
    }
    role = 'client';
    players = [];
    show('lan-room');
    renderRoom();
    Lan.send({ data: JSON.stringify({ t: 'join', name: me.name }) });
  }
  const MAPN = { airport: '✈️ المطار', hangar: '🏭 الحظيرة', port: '⚓ الميناء', desert: '🏜️ الصحرا' };
  // ---------- قايمة السيرفرات (أونلاين) ----------
  let srvList = [],
    srvT = null,
    lastSrv = null,
    quickT = null,
    joining = false;
  let omode = typeof selectedMode !== 'undefined' && selectedMode === 'ctf' ? 'ctf' : 'tdm'; // نوع المباراة المختار
  function stopSrv() {
    clearInterval(srvT);
    srvT = null;
  }
  function showSrv() {
    show('lan-srv');
    refreshSrv();
    stopSrv();
    srvT = setInterval(refreshSrv, 10000);
  }
  async function refreshSrv() {
    if (!Online || !Online.configured()) {
      $('srv-note').textContent =
        'الأونلاين لسه مش متفعّل: لازم تنشر الريلاي وتحط رابطه في online-config.js (شوف README).';
      return;
    }
    try {
      const r = await Online.list();
      srvList = r.servers || [];
      $('srv-note').textContent = '';
      renderSrv(r.max || MAX);
    } catch (e) {
      $('srv-note').textContent = 'تعذّر تحميل السيرفرات، تأكد من الإنترنت';
    }
  }
  const modeBtns = () => (document.querySelectorAll ? document.querySelectorAll('#srv-modes [data-om]') : []);
  // أربع خرائط بس: كل واحدة عليها عدد اللاعبين فيها، والضغط بيدخّلك أنسب سيرفر تلقائي
  function renderSrv(max) {
    const box = $('srv-list');
    box.textContent = '';
    modeBtns().forEach((x) => x.classList.toggle('on', x.dataset.om === omode));
    Object.keys(MAPN).forEach((m) => {
      const mine = srvList.filter((v) => v.m === m && v.d === omode);
      const total = mine.reduce((a, v) => a + v.c, 0);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lan-room-btn';
      b.textContent = MAPN[m] + ' — ' + (total ? total + ' لاعب' : 'فاضية');
      b.onclick = () => joinMap(m, max);
      box.appendChild(b);
    });
  }
  // أكتر سيرفر فيه لاعبين من الخريطة وغير ممتلئ (أو أول سيرفر فاضي لو مفيش حد)
  function joinMap(m, max) {
    const open = srvList.filter((v) => v.m === m && v.d === omode && v.c < max).sort((a, b) => b.c - a.c || a.n - b.n);
    if (!open.length) {
      toast('الخريطة دي ممتلئة دلوقتي');
      return;
    }
    joinServer(m, omode, open[0].n);
  }
  async function joinServer(map, mode, n) {
    if (joining || !Online || !Online.configured()) return;
    joining = true;
    me = { id: -1, name: getName() };
    stopSrv();
    try {
      await Online.join(map, mode, n);
    } catch (e) {
      joining = false;
      toast(e && e.message === 'full' ? 'السيرفر ممتلئ' : 'تعذّر الاتصال، تأكد من الإنترنت');
      showSrv();
      return;
    }
    joining = false;
    entering = false;
    live = false;
    syncCd(-1);
    lastSrv = { map, mode, n };
    if (typeof selectedMap !== 'undefined') selectedMap = map;
    if (typeof selectedMode !== 'undefined') selectedMode = mode; // السيرفر بيبعت الخريطة والنوع في «go»
    role = 'client'; // السيرفر هو المضيف: كل اللاعبين عملاء. السيرفر بيرد بـ«lobby» وبعدها «go»
    players = [];
    show('lan-room');
    renderRoom();
    Online.send({ data: JSON.stringify({ t: 'join', name: me.name }) });
  }
  function setMode(m) {
    mode = m;
    Lan = m === 'online' ? Online : LanBase;
    const on = m === 'online';
    $('lan-open-title').textContent = on ? '🌐 أونلاين' : '📶 واي فاي محلي';
    $('lan-note').textContent = on
      ? ''
      : LanBase
        ? 'كل الأجهزة لازم تكون على نفس شبكة الواي فاي (أو هوت سبوت أحدهم).'
        : 'هذه الميزة تعمل داخل تطبيق الأندرويد فقط، ولا تعمل في المتصفح.';
    $('lan-create').disabled = $('lan-find').disabled = !Lan || on;
    if (on) showSrv();
    else {
      stopSrv();
      show('lan-home');
    }
  }
  function leave(msg) {
    clearTimeout(quickT);
    if (window.NT && NT.on) NT.quit(true); // الخروج أثناء المباراة بسبب الشبكة: نرجع للقائمة
    busy = false;
    entering = false;
    live = false;
    syncCd(-1);
    if (Lan && role === 'host') Lan.stopHost();
    else if (Lan && role === 'client') Lan.disconnect();
    role = null;
    players = [];
    stopFind();
    if (mode === 'online') showSrv();
    else show('lan-home');
    if (msg) toast(msg);
  }
  function closeAll() {
    stopSrv();
    leave();
    stopSrv();
    $('lan').classList.add('hidden');
  }

  // ---------- أحداث الشبكة ----------
  function onMsg(e) {
    const m = parse(e.data);
    if (!m) return;
    if (role === 'host' && m.t === 'join') {
      if (players.some((p) => p.id === e.id)) return;
      if (busy) {
        sendHost(e.id, { t: 'busy' });
        Lan.kick({ id: e.id });
        return;
      }
      if (players.length >= MAX) {
        sendHost(e.id, { t: 'full' });
        Lan.kick({ id: e.id });
        return;
      }
      const np = { id: e.id, name: uniqueName(m.name), team: pickTeam() };
      players.push(np);
      pushLobby();
    } else if (role === 'client' && m.t === 'lobby') {
      players = m.players || [];
      me.id = m.you;
      if (mode === 'online') {
        live = !!m.live;
        syncCd(m.cd);
      }
      renderRoom();
    } else if (role === 'client' && m.t === 'full') {
      leave('الغرفة ممتلئة');
    } else if (role === 'client' && m.t === 'busy') {
      leave('المباراة بدأت بالفعل');
    } else if (role && window.NT) {
      NT.onMsg(m, role === 'host' ? e.id : -1); // رسائل المباراة
    }
  }
  function onDrop(e) {
    if (role !== 'host') return;
    const i = players.findIndex((p) => p.id === e.id);
    if (i < 0) return;
    players.splice(i, 1);
    if (busy) {
      if (window.NT) NT.onDrop(e.id);
      return;
    } // أثناء المباراة: ما نعيدش توزيع الفرق
    rebalance();
    pushLobby();
  }
  function onHost(e) {
    if (!pruneT) return; // لا نبحث الآن
    const info = parse(e.info);
    if (!info) return;
    rooms.set(e.ip + ':' + e.port, {
      ip: e.ip,
      port: e.port,
      n: String(info.n || 'غرفة').slice(0, 14),
      c: info.c | 0,
      m: info.m || MAX,
      seen: Date.now(),
    });
    renderRooms();
  }
  function onLink(e) {
    if (e.state === 'closed' && role) {
      const again = mode === 'online' && role === 'client'; // الأونلاين: لو الاتصال اتقطع بنحاول ندخل تاني
      leave(again ? 'انقطع الاتصال بالسيرفر، بندخل من جديد…' : 'انقطع الاتصال');
      if (again && lastSrv) {
        clearTimeout(quickT);
        quickT = setTimeout(() => joinServer(lastSrv.map, lastSrv.mode, lastSrv.n), 1200);
      }
    }
  }

  // ---------- واجهة الشبكة لمنطق المباراة (net.js) ----------
  window.LanNet = {
    get isHost() {
      return role === 'host';
    },
    get myId() {
      return me.id;
    },
    get players() {
      return players;
    },
    get online() {
      return mode === 'online';
    },
    sendHost(obj) {
      if (Lan) Lan.send({ data: JSON.stringify(obj) });
    },
    sendTo(id, obj) {
      if (Lan && role === 'host' && id !== 0) sendHost(id, obj);
    },
    sendAll(obj, exceptId) {
      if (!Lan || role !== 'host') return;
      const data = JSON.stringify(obj);
      if (Lan.broadcast) {
        Lan.broadcast({ data, except: exceptId });
        return;
      }
      players.forEach((p) => {
        if (p.id !== 0 && p.id !== exceptId) Lan.send({ id: p.id, data });
      });
    },
    // أثناء المباراة الغرفة بتظهر «ممتلئة» للي بيدور، وأي حد يحاول يدخل بيترفض
    setBusy(v) {
      busy = !!v;
      if (role === 'host' && Lan)
        Lan.setInfo({ info: JSON.stringify({ n: me.name, c: busy ? MAX : players.length, m: MAX }) });
    },
    leave() {
      leave();
    },
  };

  // ---------- ربط الواجهة ----------
  function openPanel(m) {
    try {
      $('lan-name').value = localStorage.getItem('tu_name') || '';
    } catch (e) {}
    $('lan').classList.remove('hidden');
    show('lan-home');
    setMode(m);
  }
  function init() {
    if (!$('lan')) return;
    $('lan-open').addEventListener('click', () => openPanel('lan'));
    const oo = $('online-open');
    if (oo) oo.addEventListener('click', () => openPanel('online'));
    $('lan-back').addEventListener('click', () => {
      if (!$('lan-room').classList.contains('hide') || !$('lan-scan').classList.contains('hide')) leave();
      else closeAll();
    });
    $('lan-create').addEventListener('click', () => {
      if (Lan) createRoom();
    });
    $('lan-find').addEventListener('click', () => {
      if (Lan) startFind();
    });
    modeBtns().forEach((b) =>
      b.addEventListener('click', () => {
        omode = b.dataset.om;
        renderSrv(MAX);
        refreshSrv();
      }),
    );
    $('lan-scan-back').addEventListener('click', () => {
      stopFind();
      show('lan-home');
    });
    $('lan-leave').addEventListener('click', () => leave());
    $('lan-shuffle').addEventListener('click', () => {
      if (role === 'host') {
        shuffleTeams();
        pushLobby();
      }
    });
    $('lan-start').addEventListener('click', () => {
      if (mode === 'online') {
        if (role === 'client' && !entering && Online) {
          entering = true; // السيرفر بيدخّلك المباراة فورًا، والباقيين يفضلوا في الردهة لحد ما يدوسوا «دخول» أو العدّاد يخلص
          Online.send({ data: JSON.stringify({ t: 'start' }) });
          renderStart();
        }
        return;
      }
      if (role === 'host' && players.length >= 2 && window.NT) NT.hostGo();
    });
    [LanBase, Online].forEach((T) => {
      if (!T) return;
      // الأحداث بتتعالج بس لو ده الناقل الحالي
      T.addListener('msg', (e) => {
        if (T === Lan) onMsg(e);
      });
      T.addListener('drop', (e) => {
        if (T === Lan) onDrop(e);
      });
      T.addListener('host', (e) => {
        if (T === Lan) onHost(e);
      });
      T.addListener('link', (e) => {
        if (T === Lan) onLink(e);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
