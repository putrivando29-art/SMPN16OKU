import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { Env } from '../shared/skema.ts';

type C = Context<{ Bindings: Env }>;
const KUKI = '__Host-sesi';
const UMUR = 8 * 3600;
const JENDELA = 15 * 60;
const MAKS_GAGAL = 5;
/** Batas untuk semua alamat sekaligus, supaya penyerang dengan banyak IP tetap tertahan. */
const MAKS_TOTAL = 60;
const kini = () => Math.floor(Date.now() / 1000);
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const acak = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async (t: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));

export async function samaAman(a: string, b: string) {
  const e = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', e.encode(a)), crypto.subtle.digest('SHA-256', e.encode(b))]);
  const p = new Uint8Array(x), q = new Uint8Array(y);
  return p.reduce((beda, n, i) => beda | (n ^ q[i]), 0) === 0;
}

/**
 * Browser menurunkan kunci 256 bit dari kata sandi (PBKDF2-SHA256, 600.000 putaran) dan hanya kunci itu yang dikirim.
 * Server menyimpan SHA-256 dari kunci tersebut. Cara ini dipakai karena PBKDF2 di Workers dibatasi 100.000 putaran
 * dan paket gratis membatasi waktu CPU.
 */
export const kunciSah = (k: unknown): k is string => typeof k === 'string' && /^[0-9a-f]{64}$/.test(k);
export const saltSah = (k: unknown): k is string => typeof k === 'string' && /^[0-9a-f]{32}$/.test(k);

export async function buatSesi(c: C) {
  const token = acak(32);
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM sesi WHERE kedaluwarsa < ?').bind(kini()),
    c.env.DB.prepare('INSERT INTO sesi (hash, kedaluwarsa) VALUES (?, ?)').bind(await sha256(token), kini() + UMUR),
  ]);
  setCookie(c, KUKI, token, { path: '/', secure: true, httpOnly: true, sameSite: 'Strict', maxAge: UMUR });
}
export async function sesiAktif(c: C) {
  const token = getCookie(c, KUKI);
  if (!token) return false;
  return !!(await c.env.DB.prepare('SELECT 1 FROM sesi WHERE hash = ? AND kedaluwarsa > ?').bind(await sha256(token), kini()).first());
}
export async function hapusSesi(c: C, semua = false) {
  const token = getCookie(c, KUKI) ?? '';
  await (semua ? c.env.DB.prepare('DELETE FROM sesi') : c.env.DB.prepare('DELETE FROM sesi WHERE hash = ?').bind(await sha256(token))).run();
  deleteCookie(c, KUKI, { path: '/', secure: true });
}

/** Satu pelanggan IPv6 memegang seluruh blok /64, jadi hanya empat kelompok pertama yang dihitung. */
const jaringan = (ip: string) => {
  if (!ip.includes(':')) return ip;
  const [awal, akhir = ''] = ip.split('::'), a = awal.split(':').filter(Boolean), z = akhir.split(':').filter(Boolean);
  return [...a, ...Array(Math.max(0, 8 - a.length - z.length)).fill('0'), ...z].slice(0, 4).join(':');
};
const alamatIp = (c: C) => sha256(`ip:${jaringan(c.req.header('cf-connecting-ip') ?? 'lokal')}`);
/** Percobaan dicatat sebelum diperiksa, jadi permintaan serentak tidak bisa melewati batas. */
export async function bolehCoba(c: C) {
  const ip = await alamatIp(c), sejak = kini() - JENDELA;
  const [, , r] = await c.env.DB.batch<{ n: number; total: number }>([
    c.env.DB.prepare('DELETE FROM percobaan WHERE waktu < ?').bind(sejak),
    c.env.DB.prepare('INSERT INTO percobaan (ip, waktu) VALUES (?, ?)').bind(ip, kini()),
    c.env.DB.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(ip = ?), 0) AS n FROM percobaan').bind(ip),
  ]);
  return r.results[0].n <= MAKS_GAGAL && r.results[0].total <= MAKS_TOTAL;
}
export const lupakanGagal = async (c: C) => c.env.DB.prepare('DELETE FROM percobaan WHERE ip = ?').bind(await alamatIp(c)).run();

/** Menolak permintaan ubah data yang tidak berasal dari situs admin sendiri (CSRF). */
export const asalSama: MiddlewareHandler = async (c, next) => {
  if (!['GET', 'HEAD'].includes(c.req.method) && c.req.header('origin') !== new URL(c.req.url).origin) return c.text('Permintaan ditolak.', 403);
  await next();
};
