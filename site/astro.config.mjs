import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';

const inhalt = fileURLToPath(new URL('../inhalt', import.meta.url));

export default defineConfig({
  site: 'https://xmrleen.github.io',
  base: '/schule',
  outDir: '../dist',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  vite: {
    server: { fs: { allow: ['..'] } },
    // im Entwicklungsmodus: Seite neu laden, sobald sich in inhalt/ etwas ändert
    plugins: [{
      name: 'inhalt-beobachten',
      configureServer(server) {
        server.watcher.add(inhalt);
        server.watcher.on('all', (_e, datei) => { if (datei.startsWith(inhalt)) server.ws.send({ type: 'full-reload' }); });
      },
    }],
  },
});
