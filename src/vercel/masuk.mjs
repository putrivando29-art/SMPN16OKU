// Pintu masuk di Vercel. Satu proyek melayani dua situs: alamat yang memuat kata "admin" membuka dashboard.
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import admin from '../admin/index.tsx';
import web from '../web/index.tsx';
import { VERSI } from '../shared/versi.ts';
import { sementara, turso } from './penyimpanan.mjs';

const cari = (akhiran) => Object.entries(process.env).find(([k, v]) => k.endsWith(akhiran) && v)?.[1];
const url = cari('TURSO_DATABASE_URL');
let simpanan;
const penyimpanan = () => (simpanan ??= (url ? turso(url, cari('TURSO_AUTH_TOKEN')) : sementara()).catch((e) => { simpanan = undefined; throw e; }));

const BELUM = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Database belum tersambung</title>
<link rel="icon" href="/aset-admin/ikon.svg?v=${VERSI}"><link rel="stylesheet" href="/aset-admin/gaya.css?v=${VERSI}"><body class="gerbang"><main><h1>Database belum tersambung</h1>
<p>Dashboard butuh database supaya isinya tidak hilang. Di Vercel, buka Storage, pilih Turso, sambungkan ke proyek ini, lalu Redeploy.</p></main></body></html>`;

export default async function masuk(req, res) {
  try {
    const host = req.headers['x-forwarded-host'] ?? req.headers.host;
    const kepala = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) kepala.set(k, String(v));
    // Header ini bisa dipalsukan pengunjung, jadi selalu ditimpa dengan alamat dari Vercel.
    kepala.set('cf-connecting-ip', String(req.headers['x-real-ip'] ?? 'lokal'));
    const berisi = !['GET', 'HEAD'].includes(req.method);
    const permintaan = new Request(new URL(req.url, `${req.headers['x-forwarded-proto'] ?? 'http'}://${host}`), {
      method: req.method, headers: kepala, ...(berisi && { body: Readable.toWeb(req), duplex: 'half' }),
    });
    const keAdmin = /(^|[-.])admin[-.]/.test(host);
    const jawab = keAdmin && !url
      ? new Response(BELUM, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
      : await (keAdmin ? admin : web).fetch(permintaan, {
        ...(await penyimpanan()),
        SETUP_TOKEN: process.env.SETUP_TOKEN,
        PUBLIC_URL: process.env.PUBLIC_URL ?? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? host}`,
      });
    res.statusCode = jawab.status;
    for (const [k, v] of jawab.headers) if (k !== 'set-cookie') res.setHeader(k, v);
    if (jawab.headers.getSetCookie().length) res.setHeader('set-cookie', jawab.headers.getSetCookie());
    res.setHeader('X-Robots-Tag', 'noindex'); // Versi uji coba tidak perlu masuk Google.
    if (jawab.body) await pipeline(Readable.fromWeb(jawab.body), res);
    else res.end();
  } catch (e) {
    console.error(e);
    if (!res.headersSent) { res.statusCode = 500; res.setHeader('Content-Type', 'text/plain; charset=utf-8'); }
    res.end('Situs sedang terganggu. Coba lagi beberapa saat lagi.');
  }
}
