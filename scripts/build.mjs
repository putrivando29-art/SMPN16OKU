import { build } from 'esbuild';
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const hash = createHash('sha256');
for (const situs of ['web', 'admin']) {
  // Nama folder berbeda supaya kedua situs bisa berbagi satu proyek di Vercel.
  const folder = situs === 'web' ? 'aset' : 'aset-admin';
  const aset = `dist/${situs}/${folder}`;
  mkdirSync(aset, { recursive: true });
  for (const berat of [400, 700, 800])
    cpSync(`node_modules/@fontsource/alegreya-sans/files/alegreya-sans-latin-${berat}-normal.woff2`, `${aset}/alegreya-sans-${berat}.woff2`);
  // Sumber: commons.wikimedia.org/wiki/File:Logo_of_Ministry_of_Education_and_Culture_of_Republic_of_Indonesia.svg
  cpSync('logo/tut-wuri-handayani.svg', `${aset}/logo.svg`);
  await build({
    entryPoints: [`src/${situs}/klien.ts`, `src/${situs}/gaya.css`],
    outdir: aset, bundle: true, minify: true, format: 'esm', target: 'es2022', external: ['*.woff2'], logLevel: 'warning',
  });
  for (const f of ['klien.js', 'gaya.css', 'logo.svg']) hash.update(readFileSync(`${aset}/${f}`));
  // Untuk Cloudflare, aset dikemas di dalam Worker. Wrangler membaca berkas .bin sebagai data mentah.
  const bin = `dist/${situs}/bin`;
  mkdirSync(bin, { recursive: true });
  const daftar = readdirSync(aset);
  for (const f of daftar) cpSync(`${aset}/${f}`, `${bin}/${f}.bin`);
  writeFileSync(`dist/${situs}/aset.ts`, `// @ts-nocheck Dibuat oleh scripts/build.mjs.
${daftar.map((f, i) => `import a${i} from './bin/${f}.bin';`).join('\n')}
export const ASET: Record<string, ArrayBuffer> = { ${daftar.map((f, i) => `'/${folder}/${f}': a${i}`).join(', ')} };\n`);
}
writeFileSync('src/shared/versi.ts', `export const VERSI = '${hash.digest('hex').slice(0, 10)}';\n`);
