// Menyusun hasil build untuk Vercel (Build Output API v3): vercel.com/docs/build-output-api
import { build } from 'esbuild';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';

const KELUAR = '.vercel/output', FUNGSI = `${KELUAR}/functions/index.func`;
mkdirSync(FUNGSI, { recursive: true });
cpSync('dist/web/aset', `${KELUAR}/static/aset`, { recursive: true });
cpSync('dist/admin/aset-admin', `${KELUAR}/static/aset-admin`, { recursive: true });
await build({
  entryPoints: ['src/vercel/masuk.mjs'], outfile: `${FUNGSI}/index.mjs`, bundle: true, minify: true,
  platform: 'node', format: 'esm', target: 'node22', jsx: 'automatic', jsxImportSource: 'hono/jsx', loader: { '.sql': 'text' },
  // Pustaka database masih memakai require di dalamnya.
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" }, logLevel: 'warning',
});
const tulis = (berkas, isi) => writeFileSync(berkas, JSON.stringify(isi, null, 2));
tulis(`${FUNGSI}/.vc-config.json`, { runtime: 'nodejs24.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false, supportsResponseStreaming: true });
tulis(`${KELUAR}/config.json`, {
  version: 3,
  routes: [
    { src: '/aset(-admin)?/.*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' }, continue: true },
    { handle: 'filesystem' },
    { src: '/.*', dest: '/index' },
  ],
});
