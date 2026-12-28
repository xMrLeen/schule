// Bündelt die Oberfläche nach ui/bau/. Die exe bettet diese Dateien ein.
import { build } from 'esbuild';
import { copyFile, mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const p = (x) => fileURLToPath(new URL(x, import.meta.url));
const wurzel = '../../', nm = wurzel + 'node_modules/';
await mkdir(p('bau'), { recursive: true });
const gleich = { bundle: true, minify: true, format: 'esm', target: 'chrome120', legalComments: 'none', logLevel: 'warning' };
await Promise.all([
  build({ ...gleich, entryPoints: [p('app.js')], outfile: p('bau/app.js'), external: ['/pdf.js'] }),
  build({ ...gleich, entryPoints: [p('app.css')], outfile: p('bau/app.css'), external: ['/dm-sans*'] }),
  build({ ...gleich, stdin: { contents: "export { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';", resolveDir: p('.') }, outfile: p('bau/pdf.js') }),
  copyFile(p(nm + 'pdfjs-dist/build/pdf.worker.min.mjs'), p('bau/pdf.worker.js')),
  copyFile(p('index.html'), p('bau/index.html')),
  copyFile(p(wurzel + 'site/public/fonts/dm-sans-latin-opsz-normal.woff2'), p('bau/dm-sans.woff2')),
  copyFile(p(wurzel + 'site/public/fonts/dm-sans-latin-ext-opsz-normal.woff2'), p('bau/dm-sans-ext.woff2')),
  copyFile(p(wurzel + 'site/public/app-192.png'), p('bau/icon.png')),
]);
console.log('Oberfläche gebaut:', Math.round((await stat(p('bau/app.js'))).size / 1024), 'KB app.js');
