// Baut die fertige exe: Oberfläche bündeln, Rust bauen, nach editor/dist/ kopieren.
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const hier = fileURLToPath(new URL('.', import.meta.url));
await import('./ui/bauen.mjs');
const r = spawnSync('cargo', ['build', '--release', '-j', process.env.KSE_JOBS || '6'], { cwd: hier, stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status ?? 1);
mkdirSync(hier + 'dist', { recursive: true });
const ziel = hier + 'dist/Kite School Editor.exe';
copyFileSync(hier + 'target/release/KiteSchoolEditor.exe', ziel);
console.log(ziel, (statSync(ziel).size / 1e6).toFixed(1), 'MB');
