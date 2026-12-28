import type { Env } from './skema.ts';

type Benda = { body: BodyInit; httpEtag: string };
export type Gudang = {
  put(kunci: string, isi: Uint8Array | ArrayBuffer, opsi?: R2PutOptions): Promise<unknown>;
  delete(kunci: string[]): Promise<unknown>;
  get(kunci: string): Promise<Benda | null>;
};

/** Tempat foto: R2 bila binding FOTO ada, selain itu tabel `berkas` di D1. */
export function gudang({ FOTO, DB }: Env): Gudang {
  if (FOTO) return FOTO as unknown as Gudang;
  return {
    put: (kunci, isi) => DB.prepare('INSERT INTO berkas (kunci, isi) VALUES (?, ?)').bind(kunci, isi).run(),
    delete: (kunci) => DB.batch(kunci.map((k) => DB.prepare('DELETE FROM berkas WHERE kunci = ?').bind(k))),
    get: async (kunci) => {
      const b = await DB.prepare('SELECT isi FROM berkas WHERE kunci = ?').bind(kunci).first<{ isi: ArrayLike<number> }>();
      return b && { body: new Uint8Array(b.isi), httpEtag: `"${kunci}"` };
    },
  };
}
