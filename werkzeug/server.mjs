// Kleiner Server für dist/ unter /schule/, zum Ansehen und für die Tests.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ARTEN = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', ico: 'image/x-icon' };
export const starte = (port, ordner = 'dist') => new Promise((r) => { const s = http.createServer((q, a) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!p.startsWith('/schule/')) { a.writeHead(302, { Location: '/schule/' }).end(); return; }
  let d = path.join(path.resolve(ordner), path.normalize(p.slice(8))); if (d.startsWith(path.resolve(ordner)) && fs.existsSync(d) && fs.statSync(d).isDirectory()) d = path.join(d, 'index.html');
  const da = d.startsWith(path.resolve(ordner)) && fs.existsSync(d); if (!da) d = path.resolve(ordner, '404.html');
  a.writeHead(da ? 200 : 404, { 'Content-Type': ARTEN[path.extname(d).slice(1)] || 'application/octet-stream' }); fs.createReadStream(d).pipe(a);
}).listen(port, '127.0.0.1', () => r(s)); });
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const p = +process.argv[2] || 4400; await starte(p); console.log(`http://localhost:${p}/schule/`); }
