// ناقل الأونلاين: نفس واجهة LanPlugin (startHost/connect/send/kick/addListener) لكن عبر WebSocket لريلاي.
// المضيف لسه هو المرجع؛ الريلاي بيوصّل الرسائل بس. بيشتغل في المتصفح والتطبيق.
(function () {
  const L = {};
  let ws = null,
    role = null;
  const fire = (n, d) =>
    (L[n] || []).forEach((f) => {
      try {
        f(d);
      } catch (e) {}
    });
  const base = () =>
    String(
      window.ONLINE_URL ||
        (function () {
          try {
            return localStorage.getItem('tu_relay') || '';
          } catch (e) {
            return '';
          }
        })(),
    ).replace(/\/+$/, '');
  const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const newCode = () => Array.from({ length: 5 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');

  function open(path) {
    return new Promise((resolve, reject) => {
      const b = base();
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
          if (m.t === 'hosted' || m.t === 'hello') {
            done = true;
            clearTimeout(timer);
            ws = sock;
            role = m.t === 'hosted' ? 'host' : 'client';
            resolve({ role });
          }
        }
        if (!done || sock !== ws) return;
        if (m.t === 'conn') fire('conn', { id: m.id });
        else if (m.t === 'msg') fire('msg', { id: m.id === undefined ? 0 : m.id, data: m.d });
        else if (m.t === 'drop') fire('drop', { id: m.id });
        else if (m.t === 'closed') {
          const r = role;
          ws = null;
          role = null;
          if (r) fire('link', { state: 'closed' });
        }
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
          if (role === 'client') fire('link', { state: 'closed' });
        }
      };
    });
  }

  window.OnlineNet = {
    configured: () => !!base(),
    code: '',
    addListener(n, f) {
      (L[n] = L[n] || []).push(f);
    },
    async startHost() {
      for (let i = 0; i < 6; i++) {
        const c = newCode();
        try {
          await open('/room/' + c + '/host');
          this.code = c;
          return { code: c };
        } catch (e) {
          if (e.message !== 'taken') throw e;
        }
      }
      throw new Error('taken');
    },
    async connect(o) {
      await open('/room/' + String(o.code).toUpperCase() + '/join');
    },
    SHARDS: 2,
    // قايمة السيرفرات: servers:[{m:خريطة, d:نوع, n:رقم, c:عدد اللاعبين}] و max
    async list() {
      const r = await fetch(base().replace(/^ws/, 'http') + '/list', { cache: 'no-store' });
      if (!r.ok) throw new Error('net');
      return r.json();
    },
    // الدخول لسيرفر معيّن (خريطة + نوع tdm/ctf + رقم). بترجّع {role}: أول واحد مضيف
    join(map, mode, n) {
      return open('/play/' + map + '/' + mode + '/' + n);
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
    // المضيف: {id} لعميل واحد أو بدون id للكل. العميل: للمضيف
    send(o) {
      if (!ws || ws.readyState !== 1) return;
      if (role === 'host') ws.send(JSON.stringify({ to: o.id === undefined ? '*' : o.id, d: o.data, x: o.except }));
      else ws.send(o.data);
    },
    broadcast(o) {
      if (ws && ws.readyState === 1 && role === 'host') ws.send(JSON.stringify({ to: '*', d: o.data, x: o.except }));
    },
    kick(o) {
      if (ws && role === 'host') ws.send(JSON.stringify({ t: 'kick', id: o.id }));
    },
    setInfo() {},
    stopHost() {
      this.disconnect();
    },
    disconnect() {
      const s = ws;
      ws = null;
      role = null;
      this.code = '';
      if (s)
        try {
          s.close();
        } catch (e) {}
    },
    startScan() {},
    stopScan() {},
  };
})();
