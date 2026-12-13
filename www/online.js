// ناقل الأونلاين: WebSocket لسيرفر المباراة (Cloudflare Worker + Durable Object، الكلاس Match). نفس واجهة LanPlugin بالقدر اللي lan.js محتاجه.
// السيرفر هو المضيف: كل اللاعبين عملاء. رسائل اللعبة جاية ملفوفة {t:"msg", d} وبتتفك هنا وبتوصل لـlan.js كنص.
(function () {
  const L = {};
  let ws = null;
  const fire = (n, d) =>
    (L[n] || []).forEach((f) => {
      try {
        f(d);
      } catch (e) {}
    });
  // قايمة الريليات: ONLINE_URLS (حسابات Cloudflare كذا واحد). كل اللاعبين بيجرّبوها بنفس الترتيب، فبيتجمّعوا على أول واحد شغّال،
  // ولو حصّته اليومية خلصت بيروحوا للي بعده. الرقم المختار بيتحفظ لحد 00:00 UTC (وقت ما الحصة بتتصفّر).
  const urls = () => {
    let u = Array.isArray(window.ONLINE_URLS) && window.ONLINE_URLS.length ? window.ONLINE_URLS : [window.ONLINE_URL];
    if (!u[0])
      try {
        u = [localStorage.getItem('tu_relay')];
      } catch (e) {}
    return u.filter(Boolean).map((x) => String(x).replace(/\/+$/, ''));
  };
  const today = () => new Date().toISOString().slice(0, 10);
  let cur = 0;
  try {
    const sv = JSON.parse(localStorage.getItem('tu_relay_i') || 'null');
    if (sv && sv.d === today()) cur = sv.i | 0;
  } catch (e) {}
  const pick = (i) => {
    cur = i;
    try {
      localStorage.setItem('tu_relay_i', JSON.stringify({ d: today(), i }));
    } catch (e) {}
  };
  const base = (i) => urls()[(i === undefined ? cur : i) % Math.max(1, urls().length)] || '';

  // بيفتح اتصال ويستنى «hello» من السيرفر (أو «err»: full)
  function open(path, idx) {
    return new Promise((resolve, reject) => {
      const b = base(idx);
      if (!b) return reject(new Error('norelay'));
      let done = false,
        sock;
      try {
        sock = new WebSocket(b + path);
      } catch (e) {
        return reject(e);
      }
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          try {
            sock.close();
          } catch (e) {}
          reject(new Error('timeout'));
        }
      }, 8000);
      sock.onmessage = (e) => {
        let m;
        try {
          m = JSON.parse(e.data);
        } catch (x) {
          return;
        }
        if (!done) {
          if (m.t === 'err') {
            done = true;
            clearTimeout(timer);
            return reject(new Error(m.why));
          }
          if (m.t === 'hello') {
            done = true;
            clearTimeout(timer);
            ws = sock;
            resolve({ role: 'client' });
          }
          return;
        }
        if (sock !== ws) return;
        if (m.t === 'msg') fire('msg', { id: 0, data: m.d });
      };
      sock.onerror = () => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          reject(new Error('net'));
        }
      };
      sock.onclose = () => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          reject(new Error('net'));
          return;
        }
        if (sock === ws) {
          ws = null;
          fire('link', { state: 'closed' });
        }
      };
    });
  }

  window.OnlineNet = {
    configured: () => urls().length > 0,
    addListener(n, f) {
      (L[n] = L[n] || []).push(f);
    },
    SHARDS: 2,
    // قايمة السيرفرات: servers:[{m:خريطة, d:نوع, n:رقم, c:عدد اللاعبين}] و max
    async list() {
      const n = urls().length;
      let last = new Error('net');
      for (let k = 0; k < n; k++) {
        const i = (cur + k) % n;
        try {
          const ctl = typeof AbortController === 'function' ? new AbortController() : null;
          const t = ctl && setTimeout(() => ctl.abort(), 6000);
          const r = await fetch(base(i).replace(/^ws/, 'http') + '/list', { cache: 'no-store', signal: ctl ? ctl.signal : undefined });
          if (t) clearTimeout(t);
          if (!r.ok) throw new Error('net'); // الريلاي ده واقع أو حصّته خلصت: نجرّب اللي بعده
          const j = await r.json();
          if (i !== cur) pick(i);
          return j;
        } catch (e) {
          last = e;
        }
      }
      throw last;
    },
    // الدخول لسيرفر معيّن (خريطة + نوع tdm/ctf + رقم). بيرجّع {role:'client'}، وبعدها لازم تبعت {t:'join', name}
    async join(map, mode, n) {
      const c = urls().length;
      let last = new Error('net');
      for (let k = 0; k < c; k++) {
        const i = (cur + k) % c;
        try {
          const r = await open('/play/' + map + '/' + mode + '/' + n, i);
          if (i !== cur) pick(i);
          return r;
        } catch (e) {
          if (e.message === 'full') throw e; // السيرفر ممتلئ فعلًا: مش مشكلة ريلاي
          last = e; // مفيش اتصال / حصّة خلصت: جرّب الريلاي اللي بعده
        }
      }
      throw last;
    },
    // أول سيرفر مش ممتلئ للخريطة والنوع
    async quick(map, mode) {
      let last = new Error('net');
      for (let n = 1; n <= this.SHARDS; n++) {
        try {
          return await this.join(map, mode, n);
        } catch (e) {
          last = e;
          if (e.message !== 'full') throw e;
        }
      }
      throw last;
    },
    send(o) {
      if (ws && ws.readyState === 1) ws.send(o.data);
    },
    disconnect() {
      const s = ws;
      ws = null;
      if (s)
        try {
          s.close();
        } catch (e) {}
    },
  };
})();
