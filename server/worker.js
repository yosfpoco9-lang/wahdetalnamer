// ريلاي وحدة النمر أونلاين — Cloudflare Worker + Durable Object.
// كل غرفة = Durable Object واحد. المضيف هو المرجع (زي الواي فاي)، والريلاي بس بيوصّل الرسائل:
//   عميل -> المضيف  : {t:"msg", id, d}
//   المضيف -> عميل  : {to:id, d}  أو  {to:"*", d, x:exceptId}
//   أحداث للمضيف    : {t:"conn", id} / {t:"drop", id}
//   أحداث للعميل    : {t:"hello", id} / {t:"closed"}
const MAX = 12; // 6 ضد 6 (المضيف + 11)
const MAPS = ['airport', 'hangar', 'port', 'desert'];
const MODES = ['tdm', 'ctf'];
const SHARDS = 2; // عدد السيرفرات لكل (خريطة + نوع)، لازم يطابق SHARDS في online.js
let cache = { t: 0, v: '' }; // القايمة بتتخزّن 8 ثواني علشان ما نستهلكش طلبات Cloudflare المجانية

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/')
      return new Response('wahdat-alnimr relay ok', { headers: { 'access-control-allow-origin': '*' } });
    // قايمة السيرفرات: كل خريطة ليها SHARDS سيرفرات، وكل واحد بيرجّع عدد لاعبينه
    if (url.pathname === '/list') {
      const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*' };
      if (Date.now() - cache.t < 8000) return new Response(cache.v, { headers: H });
      const jobs = [];
      MAPS.forEach((m) =>
        MODES.forEach((d) => {
          for (let n = 1; n <= SHARDS; n++) jobs.push([m, d, n]);
        }),
      );
      const out = await Promise.all(
        jobs.map(async ([m, d, n]) => {
          try {
            const r = await env.ROOM.get(env.ROOM.idFromName('play-' + m + '-' + d + '-' + n)).fetch(
              'https://room/status',
            );
            return { m, d, n, c: (await r.json()).c | 0 };
          } catch (e) {
            return { m, d, n, c: 0 };
          }
        }),
      );
      cache = { t: Date.now(), v: JSON.stringify({ max: MAX, servers: out }) };
      return new Response(cache.v, { headers: H });
    }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
    // مباراة عامة: /play/<الخريطة>/<النوع tdm|ctf>/<رقم السيرفر> — أول واحد بيدخل بيبقى المضيف، والباقي بيدخلوا عليه
    const pm = url.pathname.match(/^\/play\/(airport|hangar|port|desert)\/(tdm|ctf)\/([1-9])$/);
    if (pm) return env.ROOM.get(env.ROOM.idFromName('play-' + pm[1] + '-' + pm[2] + '-' + pm[3])).fetch(req);
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9]{5})\/(host|join)$/);
    if (!m) return new Response('not found', { status: 404 });
    const code = m[1].toUpperCase();
    return env.ROOM.get(env.ROOM.idFromName(code)).fetch(req);
  },
};

export class Room {
  constructor(state) {
    this.state = state;
    this.host = null; // WebSocket المضيف
    this.peers = new Map(); // id -> WebSocket
    this.next = 1;
  }

  async fetch(req) {
    if (typeof req === 'string' || req.headers.get('Upgrade') !== 'websocket') {
      return new Response(JSON.stringify({ c: this.host ? this.peers.size + 1 : 0 }), {
        headers: { 'content-type': 'application/json' },
      });
    }
    const path = new URL(req.url).pathname;
    let role = path.endsWith('/host') ? 'host' : path.endsWith('/join') ? 'join' : this.host ? 'join' : 'host';
    const pair = new WebSocketPair();
    const [client, ws] = Object.values(pair);
    ws.accept();

    if (role === 'host') {
      if (this.host) {
        this.reject(ws, 'taken');
        return new Response(null, { status: 101, webSocket: client });
      }
      this.host = ws;
      ws.send(JSON.stringify({ t: 'hosted' }));
      ws.addEventListener('message', (e) => this.fromHost(e.data));
      const close = () => {
        if (this.host !== ws) return;
        this.host = null;
        for (const p of this.peers.values()) {
          safe(p, { t: 'closed' });
          try {
            p.close(1000, 'host left');
          } catch (e) {}
        }
        this.peers.clear();
        this.next = 1;
      };
      ws.addEventListener('close', close);
      ws.addEventListener('error', close);
    } else {
      if (!this.host) {
        this.reject(ws, 'nohost');
        return new Response(null, { status: 101, webSocket: client });
      }
      if (this.peers.size + 1 >= MAX) {
        this.reject(ws, 'full');
        return new Response(null, { status: 101, webSocket: client });
      }
      const id = this.next++;
      this.peers.set(id, ws);
      safe(ws, { t: 'hello', id });
      safe(this.host, { t: 'conn', id });
      ws.addEventListener('message', (e) => {
        if (typeof e.data === 'string' && e.data.length < 8192) safe(this.host, { t: 'msg', id, d: e.data });
      });
      const drop = () => {
        if (this.peers.get(id) !== ws) return;
        this.peers.delete(id);
        safe(this.host, { t: 'drop', id });
      };
      ws.addEventListener('close', drop);
      ws.addEventListener('error', drop);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  reject(ws, why) {
    safe(ws, { t: 'err', why });
    try {
      ws.close(1008, why);
    } catch (e) {}
  }

  fromHost(raw) {
    let m;
    try {
      m = JSON.parse(raw);
    } catch (e) {
      return;
    }
    if (!m || (typeof m.d !== 'string' && m.t !== 'kick')) return;
    if (m.t === 'kick') {
      const p = this.peers.get(m.id);
      if (p) {
        this.peers.delete(m.id);
        try {
          p.close(1000, 'kicked');
        } catch (e) {}
      }
      return;
    }
    const out = JSON.stringify({ t: 'msg', d: m.d });
    if (m.to === '*') {
      for (const [id, p] of this.peers)
        if (id !== m.x)
          try {
            p.send(out);
          } catch (e) {}
    } else {
      const p = this.peers.get(m.to);
      if (p)
        try {
          p.send(out);
        } catch (e) {}
    }
  }
}

function safe(ws, o) {
  try {
    ws && ws.send(JSON.stringify(o));
  } catch (e) {}
}
