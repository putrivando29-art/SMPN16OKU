import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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
  writeFileSync(`dist/${situs}/_headers`, `/${folder}/*\n  Cache-Control: public, max-age=31536000, immutable\n  X-Content-Type-Options: nosniff\n`);
}
writeFileSync('src/shared/versi.ts', `export const VERSI = '${hash.digest('hex').slice(0, 10)}';\n`);
