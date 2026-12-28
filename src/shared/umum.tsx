import type { Context, MiddlewareHandler } from 'hono';
import { gudang } from './gudang.ts';
import type { Env } from './skema.ts';

export type Atur = Record<string, string>;
export const keAtur = (baris: { kunci: string; nilai: string }[]): Atur => Object.fromEntries(baris.map((b) => [b.kunci, b.nilai]));

export const tanggalPanjang = (t: string) =>
  new Date(`${t}T00:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
export const barisIsi = (t = '') => t.split('\n').map((b) => b.trim().replace(/^(?:[-*]|\d+[.)])\s+/, '')).filter(Boolean);

/** Teks admin tidak pernah dirender sebagai HTML mentah. JSX meloloskan semua karakter khusus. */
export function Teks({ isi }: { isi: string }) {
  return (
    <>
      {isi.replace(/\r/g, '').split(/\n{2,}/).map((blok) => {
        const baris = blok.split('\n').filter((b) => b.trim());
        if (!baris.length) return null;
        if (baris[0].startsWith('## ')) return <><h3>{baris[0].slice(3)}</h3>{baris.length > 1 && <Teks isi={baris.slice(1).join('\n')} />}</>;
        if (baris.every((b) => /^[-*] /.test(b))) return <ul>{baris.map((b) => <li>{b.slice(2)}</li>)}</ul>;
        return <p>{baris.map((b, i) => <>{i > 0 && <br />}{b}</>)}</p>;
      })}
    </>
  );
}

export const headerAman = (csp: string): MiddlewareHandler => async (c, next) => {
  await next();
  const h = c.res.headers;
  h.set('Content-Security-Policy', csp);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  h.set('Strict-Transport-Security', 'max-age=31536000');
};

const TIPE: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

export async function kirimFoto(c: Context<{ Bindings: Env }>) {
  const cocok = /^\/foto\/([ls]\/[a-f0-9]{32}\.(webp|jpg|png))$/.exec(c.req.path);
  if (!cocok) return c.notFound();
  // Cache API hanya ada di Cloudflare. Di Vercel, CDN memakai s-maxage.
  const cache = typeof caches === 'undefined' ? null : (caches as unknown as { default: Cache }).default;
  const kunci = new Request(new URL(c.req.path, c.req.url));
  const ada = await cache?.match(kunci);
  if (ada) return new Response(ada.body, ada);
  const obj = await gudang(c.env).get(cocok[1]);
  if (!obj) return c.notFound();
  const res = new Response(obj.body, {
    headers: { 'Content-Type': TIPE[cocok[2]], // Satu hari saja, supaya foto yang dihapus admin tidak lama tertinggal di cache.
      'Cache-Control': 'public, max-age=86400, s-maxage=86400', ETag: obj.httpEtag },
  });
  if (cache) c.executionCtx.waitUntil(cache.put(kunci, res.clone()));
  return res;
}
