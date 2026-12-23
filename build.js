// يولّد مجلد تطبيق مستقل لكل دور: apps/admin  apps/teacher  apps/tv
const fs = require('fs'), path = require('path');
const role = process.argv[2];
const server = process.argv[3] || process.env.SERVER || ''; // مثال: ws://192.168.1.10:3000
const names = {
  admin: 'تسيير المؤسسة - الإدارة',
  teacher: 'تسيير المؤسسة - الأستاذ',
  tv: 'تسيير المؤسسة - التلفاز'
};
if (!names[role]) { console.error('استعمل: node build.js admin|teacher|tv'); process.exit(1); }

let html = fs.readFileSync(path.join(__dirname, 'src', 'index.html'), 'utf8');
const start = "let view=(location.hash||'#admin').slice(1);";
if (!html.includes(start)) { console.error('تعذّر العثور على سطر الشاشة الابتدائية في src/index.html'); process.exit(1); }
html = html.replace(start, `let view='${role}';`);
if (server) html = html.replace('</head>', `<script>window.SERVER_URL=${JSON.stringify(server)}</script></head>`);
if (role !== 'admin') {
  // الأستاذ والتلفاز: شاشة كاملة بلا شريط التبويبات
  const css = role === 'tv'
    ? '<style>header{display:none}body{background:#050b11}main{padding:0;max-width:none}.tv{border:0;border-radius:0;height:100vh;aspect-ratio:auto}.hint{display:none}</style>'
    : '<style>header{display:none}main{padding:8px}.phone{border:0;border-radius:0;width:100%;min-height:100vh}</style>';
  html = html.replace('</head>', css + '</head>');
}

const dir = path.join(__dirname, 'apps', role);
fs.mkdirSync(path.join(dir, 'www'), { recursive: true });
fs.writeFileSync(path.join(dir, 'www', 'index.html'), html);
fs.writeFileSync(path.join(dir, 'capacitor.config.json'), JSON.stringify({
  appId: 'com.kahlalesh.school.' + role,
  appName: names[role],
  webDir: 'www',
  server: { androidScheme: 'http', cleartext: true }
}, null, 2));
fs.writeFileSync(path.join(dir, 'package.json'),
  fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
const link = path.join(dir, 'node_modules');
if (!fs.existsSync(link)) fs.symlinkSync(path.join('..', '..', 'node_modules'), link, 'junction');
console.log('تم تجهيز apps/' + role);
