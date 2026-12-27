// Meniru bagian D1 dan R2 yang dipakai aplikasi, supaya kode situs sama persis di Cloudflare dan Vercel.
import { createClient } from '@libsql/client/web';
import SKEMA from '../../migrations/0001_awal.sql';

const BERKAS = 'CREATE TABLE berkas (kunci TEXT PRIMARY KEY, isi BLOB NOT NULL);';
const ADA = "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'berkas'";

/** `jalankan` menerima daftar { sql, args } dan menjalankannya sebagai satu transaksi. */
function rakit(jalankan) {
  const siapkan = (sql, args = []) => ({
    sql, args,
    bind: (...a) => siapkan(sql, a),
    all: async () => (await jalankan([{ sql, args }]))[0],
    run: async () => (await jalankan([{ sql, args }]))[0],
    first: async () => (await jalankan([{ sql, args }]))[0].results[0] ?? null,
  });
  const DB = { prepare: (sql) => siapkan(sql), batch: (daftar) => jalankan(daftar.map(({ sql, args }) => ({ sql, args }))) };
  const FOTO = {
    put: (kunci, isi) => siapkan('INSERT INTO berkas (kunci, isi) VALUES (?, ?)', [kunci, isi]).run(),
    delete: (kunci) => jalankan([kunci].flat().map((k) => ({ sql: 'DELETE FROM berkas WHERE kunci = ?', args: [k] }))),
    get: async (kunci) => {
      const b = await siapkan('SELECT isi FROM berkas WHERE kunci = ?', [kunci]).first();
      return b && { body: new Uint8Array(b.isi), httpEtag: `"${kunci}"` };
    },
  };
  return { DB, FOTO };
}

/** Turso: database SQLite daring. Tabel dibuat sendiri saat pertama kali dipakai. */
export async function turso(url, authToken) {
  const klien = createClient({ url: url.replace(/^libsql:/, 'https:'), authToken });
  if (!(await klien.execute(ADA)).rows.length) {
    try { await klien.executeMultiple(`BEGIN IMMEDIATE;\n${SKEMA}\n${BERKAS}\nCOMMIT;`); }
    // Dua permintaan pertama bisa datang bersamaan. Yang kalah cukup memakai tabel buatan yang menang.
    catch (e) { if (!(await klien.execute(ADA)).rows.length) throw e; }
  }
  return rakit(async (daftar) => (await klien.batch(daftar, 'write')).map((h) => ({
    results: h.rows.map((b) => Object.fromEntries(h.columns.map((k) => [k, b[k]]))),
  })));
}

/** Tanpa database: isi awal saja, di memori. Hanya untuk melihat situs pengunjung. */
export async function sementara() {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:');
  db.exec(SKEMA + BERKAS);
  return rakit(async (daftar) => daftar.map(({ sql, args }) => ({ results: db.prepare(sql).all(...args) })));
}
