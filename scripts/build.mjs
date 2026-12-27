import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

rmSync('dist', { recursive: true, force: true });
const hash = createHash('sha256');
for (const situs of ['web', 'admin']) {
  const aset = `dist/${situs}/aset`;
  mkdirSync(aset, { recursive: true });
  cpSync(`static/${situs}`, `dist/${situs}`, { recursive: true });
  for (const berat of [400, 700, 800])
    cpSync(`node_modules/@fontsource/alegreya-sans/files/alegreya-sans-latin-${berat}-normal.woff2`, `${aset}/alegreya-sans-${berat}.woff2`);
  cpSync('logo/ikon-smpn16oku.svg', `${aset}/ikon.svg`);
  cpSync('logo/logo-smpn16oku.svg', `${aset}/logo.svg`);
  await build({
    entryPoints: [`src/${situs}/klien.ts`, `src/${situs}/gaya.css`],
    outdir: aset, bundle: true, minify: true, format: 'esm', target: 'es2022', external: ['*.woff2'], logLevel: 'warning',
  });
  for (const f of ['klien.js', 'gaya.css']) hash.update(readFileSync(`${aset}/${f}`));
  writeFileSync(`dist/${situs}/_headers`, '/aset/*\n  Cache-Control: public, max-age=31536000, immutable\n  X-Content-Type-Options: nosniff\n');
}
writeFileSync('src/shared/versi.ts', `export const VERSI = '${hash.digest('hex').slice(0, 10)}';\n`);
