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

  // بيفتح اتصال ويستنى «hello» من السيرفر (أو «err»: full)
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
    configured: () => !!base(),
    addListener(n, f) {
      (L[n] = L[n] || []).push(f);
    },
    SHARDS: 2,
    // قايمة السيرفرات: servers:[{m:خريطة, d:نوع, n:رقم, c:عدد اللاعبين}] و max
    async list() {
      const r = await fetch(base().replace(/^ws/, 'http') + '/list', { cache: 'no-store' });
      if (!r.ok) throw new Error('net');
      return r.json();
    },
    // الدخول لسيرفر معيّن (خريطة + نوع tdm/ctf + رقم). بيرجّع {role:'client'}، وبعدها لازم تبعت {t:'join', name}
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
