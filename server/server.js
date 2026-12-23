// الخادم المحلي لنظام تسيير المؤسسة: يقدّم الصفحة ويزامن الأجهزة عبر WebSocket
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const FILE = path.join(__dirname, 'data.json');
const PAGE = path.join(__dirname, '..', 'src', 'index.html');
const CFG = ['slots', 'inst', 'orgData', 'tvOrg', 'tvHours', 'tvStud', 'tvInst', 'posters', 'tvPost', 'mods', 'att'];

let state = { events: [], cfg: {} };
try { state = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {}
let timer = null;
const persist = () => { clearTimeout(timer); timer = setTimeout(() => fs.writeFile(FILE, JSON.stringify(state), () => {}), 500); };

const server = http.createServer((req, res) => {
  if (req.url.split('?')[0] === '/health') { res.end('ok'); return; }
  fs.readFile(PAGE, 'utf8', (err, html) => {
    if (err) { res.writeHead(500); res.end('src/index.html غير موجود'); return; }
    html = html.replace('</head>', "<script>window.SERVER_URL='auto'</script></head>");
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 2 * 1024 * 1024 });
wss.on('connection', ws => {
  ws.send(JSON.stringify({ t: 'init', state }));
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.t === 'ev' && m.ev && typeof m.ev.text === 'string') {
      if (state.events.some(x => x.id === m.ev.id)) return;
      state.events.unshift(m.ev);
      state.events = state.events.slice(0, 200);
    } else if (m.t === 'cfg' && m.cfg && typeof m.cfg === 'object') {
      CFG.forEach(k => { if (k in m.cfg) { if (m.cfg[k] === null) delete state.cfg[k]; else state.cfg[k] = m.cfg[k]; } });
    } else return;
    persist();
    wss.clients.forEach(c => { if (c !== ws && c.readyState === 1) c.send(JSON.stringify(m)); });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('الخادم يعمل. افتح من أي جهاز على نفس الشبكة:');
  Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal)
    .forEach(i => console.log(`  http://${i.address}:${PORT}/#teacher    (ws://${i.address}:${PORT} للتطبيقات)`));
});
