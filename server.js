// 화면 파일을 내주고, 방을 열고, 사람과 방을 이어 준다.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { Room } from './room.js';
import { T } from './public/config.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 7790;
const HOST = process.env.HOST || '0.0.0.0';   // HOST=127.0.0.1 이면 이 컴퓨터에서만 열린다
const PUBLIC_URL = process.env.PUBLIC_URL || ''; // 나중에 인터넷에 올리면 그 주소

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml',
};
const ROOTS = [
  ['/fonts/black-han-sans/', path.join(HERE, 'node_modules/@fontsource/black-han-sans')],
  ['/fonts/jua/', path.join(HERE, 'node_modules/@fontsource/jua')],
  ['/', path.join(HERE, 'public')],
];

// 같은 와이파이의 친구가 들어올 주소
function shareBase() {
  if (PUBLIC_URL) return PUBLIC_URL.replace(/\/$/, '');
  if (HOST === '127.0.0.1' || HOST === 'localhost') return '';
  const nets = Object.entries(os.networkInterfaces())
    .filter(([n]) => /^(en|eth|wlan|wi-?fi)/i.test(n))
    .flatMap(([, a]) => a).filter((a) => a.family === 'IPv4' && !a.internal);
  return nets[0] ? `http://${nets[0].address}:${PORT}` : '';
}

const rooms = new Map();
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/qr.svg') {
      const code = (url.searchParams.get('r') || '').toUpperCase();
      const base = shareBase();
      if (!rooms.has(code)) { res.writeHead(404).end(); return; }
      const svg = await QRCode.toString(`${base || 'http://127.0.0.1:'+PORT}/?r=${code}`, { type: 'svg', margin: 1, color: { dark: '#1d2b2a', light: '#ffffff' } });
      res.writeHead(200, { 'content-type': TYPES['.svg'], 'cache-control': 'no-store' }).end(svg);
      return;
    }
    const pathname = decodeURIComponent(url.pathname);
    const [prefix, root] = ROOTS.find(([p]) => pathname.startsWith(p));
    const rel = pathname.slice(prefix.length) || 'index.html';
    const file = path.resolve(root, rel);
    if (!file.startsWith(root + path.sep) || !TYPES[path.extname(file)]) { res.writeHead(404).end(); return; }
    const body = await readFile(file);
    res.writeHead(200, {
      'content-type': TYPES[path.extname(file)],
      'cache-control': prefix === '/' ? 'no-cache' : 'public, max-age=604800',
    }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});

const wss = new WebSocketServer({ server, maxPayload: 2048 });

const cleanName = (s) => [...(typeof s==='string'?s:'').replace(/[\p{C}<>]/gu, '').trim()].slice(0, 8).join('') ;

function newCode() {
  for (;;) {
    const code = Array.from(randomBytes(4), (b) => LETTERS[b % LETTERS.length]).join('');
    if (!rooms.has(code)) return code;
  }
}

wss.on('connection', (ws) => {
  let room = null, me = null, budget = 160;
  const send = (m) => { if (ws.readyState === 1 && ws.bufferedAmount < 256 * 1024) ws.send(JSON.stringify(m)); };
  const refill = setInterval(() => { budget = 160; }, 1000);
  const mine = () => room && me && me.send === send;
  const welcome = () => {
    const base = shareBase();
    send({ t: 'hi', code: room.code, token: me.token, link: `${base || 'http://127.0.0.1:'+PORT}/?r=${room.code}`, local: !base });
  };

  ws.on('message', (raw) => {
    if (--budget < 0) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;

    if (!room) {
      if (m.t === 'create') {
        if (rooms.size >= 200) return send({ t: 'err', text: '방이 너무 많습니다. 잠시 뒤에 다시 해 주세요.' });
        const r = new Room(newCode());
        rooms.set(r.code, r);
        room = r;
        me = r.add({ name: cleanName(m.name), token: randomBytes(9).toString('base64url'), send });
        for (let i=1;i<T.maxPlayers;i++) r.addBot();
        welcome();
        if (m.solo===true) r.start(); else r.sync();
      } else if (m.t === 'join') {
        const r = rooms.get((typeof m.code==='string'?m.code:'').toUpperCase());
        if (!r) return send({ t: 'err', gone: 1, text: '그런 방이 없습니다. 방 글자를 다시 확인해 주세요.' });
        const old = m.token && r.humans.find((p) => p.token === m.token);
        if (old) {
          if (old.on) old.send({t:'err',text:'다른 창에서 이어 하고 있어요.'});
          old.send = send; old.on = true; old.goneT = 0;
          if (!r.players.get(r.host)?.on) r.host = old.id;
          room = r; me = old;
        } else {
          const p = r.add({ name: cleanName(m.name), token: randomBytes(9).toString('base64url'), send });
          if (!p) return send({ t: 'err', text: r.phase==='lobby'?'여섯 자리가 다 찼어요.':'이미 시작했어요. 대기실에서 다시 만나요.' });
          room = r; me = p;
        }
        welcome(); r.sync();
      }
      return;
    }
    if (!mine()) return;
    const host = room.host === me.id;
    switch (m.t) {
      case 'i': case 'a': room.input(me,m); break;
      case 'p': if (Number.isFinite(m.c)) send({t:'p',c:m.c}); break;
      case 'start': if (host) room.start(); break;
      case 'lobby': if (host) room.lobby(); break;
      case 'bot':
        if (host && room.phase==='lobby' && (m.d===1?room.addBot():m.d===-1 && room.removeBot())) room.sync();
        break;
      case 'leave':
        room.remove(me); room=null; me=null; ws.close();
        break;
    }
  });

  ws.on('close', () => {
    clearInterval(refill);
    if (!mine()) return;
    me.on = false; me.goneT = 0; const q=room.game?.player(me.id);
    if (q) q.dir=q.alt=0;
    if (room.host === me.id) room.passHost();
    room.sync();
  });
  ws.on('error', () => {});
});

let last = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = Math.min(0.06, (now - last) / 1000);
  last = now;
  for (const [code, room] of rooms) {
    try { room.tick(dt); } catch (e) { console.error(`방 ${code} 오류`, e); rooms.delete(code); continue; }
    if (room.empty) rooms.delete(code);
  }
}, 1000 / T.tick);

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`${PORT} 번 자리를 다른 프로그램이 쓰고 있습니다. PORT=7800 npm start 처럼 다른 번호로 켜 주세요.`);
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  console.log(`\n  퐁당섬\n\n  이 컴퓨터에서   http://localhost:${PORT}`);
  const base = shareBase();
  console.log(base ? `  같은 와이파이   ${base}\n` : '  (지금은 이 컴퓨터에서만 열려 있습니다)\n');
});
